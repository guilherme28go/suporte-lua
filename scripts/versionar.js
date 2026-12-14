#!/usr/bin/env node
/* Carimba cada .js/.css local do index.html com ?v=<hash do conteúdo>.
   Rode SEMPRE antes de publicar:  node scripts/versionar.js
   Os arquivos pesados são servidos pelo Cloudflare (CDN abaixo); se ele falhar, o navegador usa a cópia local (Vercel).
   Para voltar tudo para a Vercel:  node scripts/versionar.js --local */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const CDN = 'https://suporte-lua.guilhermejesussantos28.workers.dev/';
const usarCdn = !process.argv.includes('--local');
const raiz = path.join(__dirname, '..');
/* Aumente SAL para forçar todos os navegadores a baixar tudo de novo (ex.: depois de um deploy feito na ordem errada) */
const SAL = '2';
const hash = f => crypto.createHash('sha1').update(fs.readFileSync(f)).update(SAL).digest('hex').slice(0, 8);
function local(u) { return u.startsWith(CDN) ? u.slice(CDN.length) : u; }
function remoto(u) { return /^(?:[a-z]+:)?\/\//i.test(u) || u.startsWith('data:'); }
let total = 0, mudou = 0;
function pagina(pg, comCdn) {
    const arq = path.join(raiz, pg);
    if (!fs.existsSync(arq)) return;
    const base = path.dirname(arq), antes = fs.readFileSync(arq, 'utf8'), semErro = antes.replace(/\s+onerror="[^"]*"/g, '');
    const html = semErro.replace(/<(script|link)\b([^>]*?)>(<\/script>)?/g, (tag, nome, attrs, fecha) => {
        const atr = nome === 'script' ? 'src' : 'href';
        const m = attrs.match(new RegExp('\\b' + atr + '="([^"]+)"'));
        if (!m) return tag;
        if (nome === 'link' && !/rel="stylesheet"/.test(attrs)) return tag;
        const url0 = local(m[1].replace(/\?v=[0-9a-f]+$/, ''));
        if (remoto(url0) || !/\.(js|css)$/.test(url0)) return tag;
        const f = path.resolve(base, url0);
        if (!fs.existsSync(f)) { console.warn('! não encontrado:', pg, url0); return tag; }
        total++;
        const rel = url0 + '?v=' + hash(f);
        const limpo = attrs.replace(/\s*\b(?:onerror|data-local)="[^"]*"/g, '').replace(new RegExp('\\s*\\b' + atr + '="[^"]+"'), '');
        const tipoLazy = /type="text\/plain"/.test(limpo);
        const ext = comCdn ? CDN + rel : rel;
        let resto = limpo.trimEnd();
        if (nome === 'script') {
            let extra = '';
            if (comCdn) extra = tipoLazy ? ' data-local="' + rel + '"' : ' onerror="document.write(\'<script src=\\\'' + rel + '\\\'><\\/script>\')"';
            return '<script' + resto + ' src="' + ext + '"' + extra + '></script>';
        }
        const extra = comCdn ? ' onerror="this.onerror=null;this.href=\'' + rel + '\'"' : '';
        return '<link' + resto + ' href="' + ext + '"' + extra + '>';
    });
    if (html !== antes) { fs.writeFileSync(arq, html); mudou++; }
}
pagina('index.html', usarCdn);
pagina('html/lounge.html', false);
console.log(total + ' referências carimbadas (' + (usarCdn ? 'Cloudflare + fallback local' : 'só Vercel') + '); ' + mudou + ' página(s) atualizada(s).');
