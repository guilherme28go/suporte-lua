#!/usr/bin/env node
/* Carimba cada .js/.css local do index.html e do lounge com ?v=<hash do conteúdo>.
   Rode SEMPRE antes de publicar:  node scripts/versionar.js
   Arquivo mudou -> carimbo muda -> o navegador baixa o novo; arquivo igual -> fica no cache (sem requisição). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const raiz = path.join(__dirname, '..');
const paginas = ['index.html', 'html/lounge.html'];
let mudou = 0, total = 0;
for (const pg of paginas) {
    const arq = path.join(raiz, pg);
    if (!fs.existsSync(arq)) continue;
    const base = path.dirname(arq);
    const html = fs.readFileSync(arq, 'utf8').replace(
        /(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^"?#]+\.(?:js|css))(?:\?v=[0-9a-f]+)?(")/g,
        (m, a, url, c) => {
            if (/^(?:[a-z]+:)?\/\//i.test(url) || url.startsWith('data:')) return m;
            const f = path.resolve(base, url);
            if (!fs.existsSync(f)) { console.warn('! não encontrado:', pg, url); return m; }
            total++;
            return a + url + '?v=' + crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8) + c;
        });
    if (html !== fs.readFileSync(arq, 'utf8')) { fs.writeFileSync(arq, html); mudou++; }
}
console.log(total + ' referências carimbadas; ' + mudou + ' página(s) atualizada(s).');
