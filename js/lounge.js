/* Lounge Elite — passageiros veem e abrem os aplicativos secretos; pilotos personalizam os espaços.
   Conta própria (BP@lounge.suportelua.app), sessão separada da do portal (storageKey próprio). Banco: SQL 32. */
(function () {
    'use strict';
    var CFG = window.PORTAL_CONFIG || {}, DOM = 'lounge.suportelua.app';
    var app = document.getElementById('app');
    var sb = null, sbPortal = null, perfilPortal = null, perfil = null, config = {}, slots = [], modoPiloto = false, filtroCat = '', busca = '', soFav = false, favs = {}, uid = '';
    var IC = window.LoungeIcones || {};
    var ICONES = ['clapperboard', 'popcorn', 'tv', 'film', 'gamepad-2', 'joystick', 'mouse-pointer-2', 'keyboard', 'headphones', 'music', 'radio', 'podcast', 'puzzle', 'zap', 'wand-sparkles', 'rocket', 'palette', 'paintbrush', 'camera', 'video', 'book-open', 'brain', 'wrench', 'shield', 'globe', 'gem', 'target', 'compass', 'satellite', 'cpu', 'monitor', 'laptop', 'cloud', 'download', 'code', 'terminal', 'trophy', 'flame', 'ghost', 'swords', 'dices', 'ticket', 'heart', 'map', 'sparkles'];
    function ico(nome, cls, sw) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
        s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', String(sw || 2)); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.innerHTML = IC[nome] || IC.sparkles || ''; return s;
    }
    function comIco(btn, nome, texto) { btn.textContent = ''; btn.appendChild(ico(nome)); if (texto) btn.appendChild(document.createTextNode(texto)); return btn; }
    function emblema(tam) {
        /* selo de navegação: dois anéis com marcas de bússola e uma rosa dos ventos de oito pontas */
        var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('width', tam); s.setAttribute('height', tam); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); s.setAttribute('class', 'emb');
        function pt(a, r) { var t = (a - 90) * Math.PI / 180; return (50 + r * Math.cos(t)).toFixed(2) + ' ' + (50 + r * Math.sin(t)).toFixed(2); }
        function estrela(pontas, rp, rv, desl) { var d = ''; for (var i = 0; i < pontas * 2; i++) { var a = desl + i * 180 / pontas; d += (i ? 'L' : 'M') + pt(a, i % 2 ? rv : rp); } return d + 'Z'; }
        var h = '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="46" stroke-width="2.2"/><circle cx="50" cy="50" r="41" stroke-width="1" opacity=".55"/>';
        for (var k = 0; k < 24; k++) { var a = k * 15, big = k % 6 === 0; h += '<path stroke-width="' + (big ? 2 : 1) + '" opacity="' + (big ? 1 : .6) + '" d="M' + pt(a, big ? 33 : 36) + 'L' + pt(a, 40) + '"/>'; }
        h += '</g><path fill="currentColor" fill-opacity=".38" d="' + estrela(4, 24, 8, 45) + '"/><path fill="currentColor" d="' + estrela(4, 36, 7, 0) + '"/><circle cx="50" cy="50" r="3.2" fill="#0b0e1d"/>';
        s.innerHTML = h; return s;
    }
    var CORES = ['#d4af37', '#e8114b', '#7c5cff', '#22b8cf', '#2fbf71', '#ff8a3d', '#f06595', '#9aa5ff'];
    var CATS = ['Entretenimento', 'Personalização', 'Utilidades', 'Jogos', 'Produtividade', 'Música'];

    function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    function limpar() { app.textContent = ''; }
    function urlOk(u) { try { var x = new URL(String(u || '').trim()); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : ''; } catch (e) { return ''; } }
    function emailDe(bp) { return String(bp || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '') + '@' + DOM; }
    function campo(rot, id, tipo, extra) {
        var g = el('div', 'campo'), l = el('label', null, rot); l.htmlFor = id; var i = el(tipo === 'textarea' ? 'textarea' : 'input'); i.id = id; if (tipo !== 'textarea') i.type = tipo;
        if (extra) Object.keys(extra).forEach(function (k) { i[k] = extra[k]; }); g.appendChild(l); g.appendChild(i); return { n: g, i: i };
    }
    function passe(titulo, sub) {
        limpar(); var w = el('div', 'entrada'), p = el('div', 'passe'), t = el('div', 'passe-topo');
        var es = el('span', 'passe-estrela'); es.appendChild(emblema(84)); t.appendChild(es); t.appendChild(el('h1', null, titulo)); t.appendChild(el('p', null, sub)); p.appendChild(t); w.appendChild(p); app.appendChild(w); return p;
    }

    /* ---------- portal secreto: desafio (sessão do portal) e perfil (sessão do Lounge) ---------- */
    function navTopo(ativa) {
        var n = el('nav', 'lg-nav'); n.setAttribute('aria-label', 'Portal Secreto');
        function b(t, ic, id, fn) { var x = el('button', 'chip'); x.type = 'button'; x.appendChild(ico(ic)); x.appendChild(document.createTextNode(t)); x.setAttribute('aria-pressed', String(ativa === id)); x.addEventListener('click', fn); n.appendChild(x); }
        b('Desafio', 'route', 'desafio', telaDesafio); b('Entrar no Lounge', 'lock', 'login', function () { telaLogin(); });
        var vp = el('button', 'voltar'); comIco(vp, 'arrow-left', ' Voltar ao portal'); vp.type = 'button'; vp.addEventListener('click', voltarPortal); n.appendChild(vp);
        return n;
    }
    function nivelDe(r) { return r === 'desenvolvedor' ? 3 : r === 'administrador' ? 2 : 1; }
    async function carregarPortal() {
        sbPortal = null; perfilPortal = null;
        try { if (window.parent && window.parent !== window && window.parent.suporteLuaSb) sbPortal = window.parent.suporteLuaSb; } catch (e) { /* ignora */ }
        if (!sbPortal && window.supabase) sbPortal = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false } });
        if (!sbPortal) return;
        try {
            var s = await sbPortal.auth.getSession(), u = s && s.data && s.data.session && s.data.session.user; if (!u) return;
            var r = await sbPortal.from('perfis').select('bp,nome,role').eq('id', u.id).maybeSingle();
            if (r.data) perfilPortal = r.data;
        } catch (e) { /* ignora */ }
    }
    async function telaDesafio() {
        limpar(); var w = el('div', 'lg-desafio'); w.appendChild(navTopo('desafio')); var host = el('div'); host.id = 'desafio-app'; w.appendChild(host); app.appendChild(w);
        host.appendChild(el('p', 'carga', 'Abrindo o passaporte…'));
        if (!perfilPortal) await carregarPortal();
        window.PortalDesafio.configurar({ host: host, sb: sbPortal, perfil: perfilPortal, nivel: perfilPortal ? nivelDe(perfilPortal.role) : 0, leitura: false,
            hooks: { irLogin: function () { telaLogin(perfilPortal ? { ok: true, t: 'Entre com o seu BP e a senha de uso único gerada.' } : null); },
                     entrar: function () { voltarPortal(); try { setTimeout(function () { var b = window.parent.document.querySelector('[data-login-open]'); if (b) b.click(); }, 200); } catch (e) { /* ignora */ } } } });
    }
    function telaPerfil() {
        limpar(); var w = el('div', 'lg-desafio'), n = el('nav', 'lg-nav'); var vl = el('button', 'chip'); vl.type = 'button'; vl.appendChild(ico('arrow-left')); vl.appendChild(document.createTextNode('Voltar ao Lounge')); vl.addEventListener('click', desenharLobby); n.appendChild(vl); w.appendChild(n);
        var host = el('div'); host.id = 'desafio-app'; w.appendChild(host); app.appendChild(w); host.appendChild(el('p', 'carga', 'Abrindo o seu passaporte…'));
        window.PortalDesafio.configurar({ host: host, sb: sb, perfil: { bp: perfil.bp, nome: perfil.nome }, nivel: 0, leitura: true, hooks: {} });
    }

    /* ---------- entrar ---------- */
    function telaLogin(aviso) {
        var p = passe('LOUNGE ELITE', 'Embarque com o seu BP e a sua senha.'), f = el('form'); f.autocomplete = 'off';
        var bp = campo('Seu BP', 'lgBp', 'text', { autocomplete: 'username', required: true, inputMode: 'numeric' }), sn = campo('Senha', 'lgSenha', 'password', { autocomplete: 'current-password', required: true });
        var msg = el('p', 'msg' + (aviso && aviso.ok ? ' msg--ok' : ''), aviso ? aviso.t : ''); msg.setAttribute('role', 'alert');
        var b = el('button', 'btn btn--ouro', 'Entrar no Lounge'); b.type = 'submit';
        f.appendChild(bp.n); f.appendChild(sn.n); f.appendChild(msg); f.appendChild(b);
        var vp = el('button', 'voltar'); comIco(vp, 'arrow-left', ' Voltar ao portal'); vp.type = 'button'; vp.addEventListener('click', voltarPortal); f.appendChild(vp);
        f.addEventListener('submit', async function (e) {
            e.preventDefault(); b.disabled = true; msg.className = 'msg'; msg.textContent = '';
            var r = await sb.auth.signInWithPassword({ email: emailDe(bp.i.value), password: sn.i.value });
            if (r.error) { b.disabled = false; msg.textContent = 'BP ou senha incorretos.'; return; }
            iniciar();
        });
        p.appendChild(f); app.insertBefore(navTopo('login'), app.firstChild); bp.i.focus();
    }
    function voltarPortal() { try { if (window.parent && window.parent !== window) { window.parent.postMessage('lounge:fechar', location.origin); return; } } catch (e) { /* ignora */ } location.href = 'index.html'; }
    async function sair() { try { await sb.auth.signOut(); } catch (e) { /* ignora */ } perfil = null; telaLogin({ ok: true, t: 'Você saiu do Lounge.' }); }

    /* ---------- troca obrigatória da senha de uso único ---------- */
    function telaTroca() {
        var p = passe('CRIE SUA SENHA', 'A senha de uso único já cumpriu o papel. Escolha a sua para continuar.'), f = el('form');
        var a = campo('Nova senha (mínimo 8 caracteres)', 'tcA', 'password', { autocomplete: 'new-password', required: true, minLength: 8 }), b2 = campo('Repita a nova senha', 'tcB', 'password', { autocomplete: 'new-password', required: true, minLength: 8 });
        var msg = el('p', 'msg'); msg.setAttribute('role', 'alert'); var b = el('button', 'btn btn--ouro', 'Salvar e entrar'); b.type = 'submit';
        f.appendChild(a.n); f.appendChild(b2.n); f.appendChild(msg); f.appendChild(b);
        var s = el('button', 'voltar', 'Sair'); s.type = 'button'; s.addEventListener('click', sair); f.appendChild(s);
        f.addEventListener('submit', async function (e) {
            e.preventDefault(); msg.textContent = '';
            if (a.i.value.length < 8) { msg.textContent = 'Use pelo menos 8 caracteres.'; return; }
            if (a.i.value !== b2.i.value) { msg.textContent = 'As duas senhas precisam ser iguais.'; return; }
            b.disabled = true;
            var r = await sb.auth.updateUser({ password: a.i.value });
            if (r.error) { b.disabled = false; msg.textContent = /same|different/i.test(r.error.message || '') ? 'Escolha uma senha diferente da de uso único.' : 'Não foi possível trocar a senha. Tente de novo.'; return; }
            await sb.rpc('lounge_senha_trocada'); perfil.troca_senha = false; abrirLobby();
        });
        p.appendChild(f); a.i.focus();
    }

    /* ---------- dados ---------- */
    async function carregarTudo() {
        var c = await sb.from('lounge_config').select('chave,valor'); config = {}; (c.data || []).forEach(function (x) { config[x.chave] = x.valor; });
        var a = await sb.from('lounge_apps').select('*').order('slot'); slots = a.data || [];
        try { favs = JSON.parse(localStorage.getItem('lounge:fav:' + uid) || '{}') || {}; } catch (e) { favs = {}; }
    }
    function gravarFavs() { try { localStorage.setItem('lounge:fav:' + uid, JSON.stringify(favs)); } catch (e) { /* ignora */ } }
    function preenchido(s) { return s.ativo && s.titulo && urlOk(s.url); }

    /* ---------- lobby ---------- */
    async function abrirLobby() { limpar(); app.appendChild(el('p', 'carga', 'Abrindo o Lounge…')); await carregarTudo(); desenharLobby(); }
    function desenharLobby() {
        limpar(); var piloto = perfil.papel === 'piloto';
        var barra = el('div', 'barra'); var sp = el('span', 'selo-papel' + (piloto ? ' selo-papel--piloto' : '')); sp.appendChild(ico(piloto ? 'crown' : 'ticket')); sp.appendChild(document.createTextNode(piloto ? 'Piloto' : 'Passageiro')); barra.appendChild(sp);
        var bd = el('div', 'barra-d');
        var pf = el('button', 'btn btn--mini'); comIco(pf, 'id-card', 'Perfil'); pf.type = 'button'; pf.addEventListener('click', telaPerfil); bd.appendChild(pf);
        if (piloto) { var mp = el('button', 'btn btn--mini'); comIco(mp, 'wand-sparkles', modoPiloto ? 'Sair do modo piloto' : 'Modo piloto: personalizar'); mp.type = 'button'; mp.addEventListener('click', function () { modoPiloto = !modoPiloto; desenharLobby(); }); bd.appendChild(mp); }
        var vp = el('button', 'btn btn--mini'); comIco(vp, 'arrow-left', 'Voltar ao portal'); vp.type = 'button'; vp.addEventListener('click', voltarPortal); bd.appendChild(vp);
        var so = el('button', 'btn btn--mini'); comIco(so, 'log-out', 'Sair'); so.type = 'button'; so.addEventListener('click', sair); bd.appendChild(so); barra.appendChild(bd); app.appendChild(barra);

        var h = el('section', 'heroi'); h.appendChild(el('h1', null, config.titulo || 'Lounge Elite')); h.appendChild(el('p', 'sub', config.subtitulo || ''));
        h.appendChild(el('p', null, (perfil.nome ? 'Olá, ' + perfil.nome + '. ' : '') + (config.boas_vindas || ''))); app.appendChild(h);
        if (piloto && modoPiloto) {
            app.appendChild(el('p', 'aviso-piloto', 'Modo piloto: clique em qualquer espaço para personalizar. Passageiros só veem os espaços ativos.'));
            var et = el('button', 'btn btn--mini'); comIco(et, 'pencil', 'Editar título e textos do Lounge'); et.type = 'button'; et.style.marginBottom = '16px'; et.addEventListener('click', dialogoTextos); app.appendChild(et);
        }

        var cats = []; slots.forEach(function (s) { if (preenchido(s) && s.categoria && cats.indexOf(s.categoria) < 0) cats.push(s.categoria); });
        var fl = el('div', 'filtros'); var bs = el('input'); bs.type = 'search'; bs.placeholder = 'Buscar aplicativo'; bs.setAttribute('aria-label', 'Buscar aplicativo'); bs.value = busca;
        bs.addEventListener('input', function () { busca = bs.value; pintarGrade(); }); fl.appendChild(bs);
        function chip(t, ativo, fn, ic) { var c = el('button', 'chip'); if (ic) c.appendChild(ico(ic)); c.appendChild(document.createTextNode(t)); c.type = 'button'; c.setAttribute('aria-pressed', String(ativo)); c.addEventListener('click', function () { fn(); desenharLobby(); }); fl.appendChild(c); }
        chip('Todos', !filtroCat && !soFav, function () { filtroCat = ''; soFav = false; });
        chip('Favoritos', soFav, function () { soFav = !soFav; filtroCat = ''; }, 'star');
        cats.forEach(function (c) { chip(c, filtroCat === c, function () { filtroCat = filtroCat === c ? '' : c; soFav = false; }); });
        app.appendChild(fl);
        var g = el('div', 'grade'); g.id = 'grade'; app.appendChild(g); pintarGrade();
    }
    function pintarGrade() {
        var g = document.getElementById('grade'); if (!g) return; g.textContent = ''; var piloto = perfil.papel === 'piloto' && modoPiloto, q = busca.trim().toLowerCase(), mostrou = 0;
        var filtrando = !!(q || filtroCat || soFav);
        slots.forEach(function (s) {
            if (preenchido(s)) {
                if (filtroCat && s.categoria !== filtroCat) return; if (soFav && !favs[s.slot]) return;
                if (q && (s.titulo + ' ' + s.descricao + ' ' + s.categoria).toLowerCase().indexOf(q) < 0) return;
                g.appendChild(cartao(s, piloto)); mostrou++;
            } else if (!filtrando) {
                if (piloto) { var b = el('button', 'vazio-card vazio-card--edit'); b.type = 'button'; var ci0 = el('span', 'cadeado'); ci0.appendChild(ico('plus')); b.appendChild(ci0); b.appendChild(el('strong', null, 'Espaço ' + s.slot)); b.appendChild(el('span', null, s.titulo ? 'Inativo: ' + s.titulo : 'Vazio · clique para personalizar')); b.addEventListener('click', function () { dialogoApp(s); }); g.appendChild(b); }
                else { var v = el('div', 'vazio-card'); var cv = el('span', 'cadeado'); cv.appendChild(ico('lock')); v.appendChild(cv); v.appendChild(el('strong', null, 'Cabine reservada')); v.appendChild(el('span', null, 'Um piloto ainda vai preparar este espaço.')); g.appendChild(v); }
            }
        });
        if (filtrando && !mostrou) g.appendChild(el('p', 'semresultado', 'Nenhum aplicativo encontrado.'));
    }
    function cartao(s, piloto) {
        var c = el('article', 'app-card'); c.style.setProperty('--cor', /^#[0-9a-f]{6}$/i.test(s.cor) ? s.cor : '#d4af37');
        if (s.capa && /^data:image\/(jpeg|png|webp|gif);base64,/.test(s.capa)) { var im = el('img', 'app-capa'); im.src = s.capa; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; c.appendChild(im); c.classList.add('app-card--capa'); }
        var ai = el('div', 'app-ic'); ai.appendChild(ico(s.icone, null, 1.8)); c.appendChild(ai); if (s.categoria) c.appendChild(el('span', 'app-cat', s.categoria));
        c.appendChild(el('h2', null, s.titulo)); c.appendChild(el('p', null, s.descricao || ''));
        var ac = el('div', 'app-acoes'), a = el('a', 'btn btn--ouro btn--mini'); a.appendChild(ico('plane')); a.appendChild(document.createTextNode('Embarcar')); a.href = urlOk(s.url); a.target = '_blank'; a.rel = 'noopener noreferrer'; ac.appendChild(a);
        var f = el('button', 'fav'); f.appendChild(ico('star')); f.type = 'button'; f.setAttribute('aria-pressed', String(!!favs[s.slot])); f.setAttribute('aria-label', 'Favoritar ' + s.titulo);
        f.addEventListener('click', function () { if (favs[s.slot]) delete favs[s.slot]; else favs[s.slot] = 1; gravarFavs(); f.setAttribute('aria-pressed', String(!!favs[s.slot])); }); ac.appendChild(f); c.appendChild(ac);
        if (piloto) { var e = el('button', 'btn btn--mini editar'); comIco(e, 'pencil', 'Editar'); e.type = 'button'; e.addEventListener('click', function () { dialogoApp(s); }); c.appendChild(e); }
        return c;
    }

    /* ---------- edição (pilotos) ---------- */
    function dialogo(titulo, montar) {
        var d = document.createElement('dialog'), f = el('form'); f.method = 'dialog'; f.appendChild(el('h2', null, titulo)); montar(f, d); d.appendChild(f); document.body.appendChild(d);
        d.addEventListener('close', function () { d.remove(); }); d.showModal(); return d;
    }
    /* capa opcional: a imagem é recortada em 16:9 e comprimida aqui mesmo, sem precisar de armazenamento externo */
    function lerImagem(file) {
        return new Promise(function (ok, erro) {
            if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return erro('Use uma imagem PNG, JPG, WEBP ou GIF.');
            if (file.size > 10 * 1024 * 1024) return erro('A imagem passa de 10 MB.');
            var fr = new FileReader();
            fr.onerror = function () { erro('Não foi possível ler a imagem.'); };
            fr.onload = function () {
                var im = new Image(); im.onerror = function () { erro('Não foi possível abrir a imagem.'); };
                im.onload = function () {
                    var W = 720, H = 405, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
                    var r = Math.max(W / im.width, H / im.height), w = im.width * r, h = im.height * r; x.fillStyle = '#0b0e1d'; x.fillRect(0, 0, W, H); x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
                    var q = .84, out = cv.toDataURL('image/jpeg', q); while (out.length > 200000 && q > .4) { q -= .08; out = cv.toDataURL('image/jpeg', q); }
                    if (out.length > 280000) return erro('A imagem ficou pesada demais. Escolha outra.'); ok(out);
                };
                im.src = fr.result;
            };
            fr.readAsDataURL(file);
        });
    }
    function dialogoApp(s) {
        dialogo('Espaço ' + s.slot, function (f, d) {
            var st = { icone: IC[s.icone] ? s.icone : 'sparkles', cor: s.cor || '#d4af37', capa: s.capa || null, capaMudou: false };
            var t = campo('Nome do aplicativo', 'eT', 'text', { maxLength: 40, value: s.titulo || '' }), de = campo('Descrição curta', 'eD', 'textarea', { maxLength: 140, value: s.descricao || '' }), u = campo('Link (https://…)', 'eU', 'url', { value: s.url || '', placeholder: 'https://' });
            var ct = campo('Categoria', 'eC', 'text', { maxLength: 24, value: s.categoria || '', placeholder: 'Ex.: Entretenimento' }); ct.i.setAttribute('list', 'cats');
            var dl = el('datalist'); dl.id = 'cats'; CATS.forEach(function (c) { var o = el('option'); o.value = c; dl.appendChild(o); }); ct.n.appendChild(dl);
            [t, de, u, ct].forEach(function (x) { f.appendChild(x.n); });
            var gp = el('div', 'campo'); gp.appendChild(el('label', null, 'Imagem de capa (opcional)'));
            var pv = el('div', 'capa-prev'), pi = el('img'), arq = el('input'), bar = el('div', 'capa-acoes'), bs = el('button', 'btn btn--mini'), br = el('button', 'btn btn--mini'), pm = el('small', 'capa-dica', 'A imagem é recortada em formato 16:9 e otimizada automaticamente.');
            arq.type = 'file'; arq.accept = 'image/png,image/jpeg,image/webp,image/gif'; arq.hidden = true; bs.type = br.type = 'button'; comIco(bs, 'image', 'Escolher imagem'); comIco(br, 'trash-2', 'Remover imagem');
            function pintarCapa() { pv.hidden = !st.capa; if (st.capa) pi.src = st.capa; br.hidden = !st.capa; } pi.alt = 'Prévia da capa'; pv.appendChild(pi);
            bs.addEventListener('click', function () { arq.click(); }); br.addEventListener('click', function () { st.capa = null; st.capaMudou = true; pintarCapa(); });
            arq.addEventListener('change', async function () { if (!arq.files[0]) return; pm.textContent = 'Preparando a imagem…'; try { st.capa = await lerImagem(arq.files[0]); st.capaMudou = true; pm.textContent = 'Pronto. Clique em Salvar para aplicar.'; } catch (e) { pm.textContent = String(e); } arq.value = ''; pintarCapa(); });
            bar.appendChild(bs); bar.appendChild(br); gp.appendChild(pv); gp.appendChild(bar); gp.appendChild(arq); gp.appendChild(pm); f.appendChild(gp); pintarCapa();
            var gi = el('div', 'campo'); gi.appendChild(el('label', null, 'Ícone')); var wi = el('div', 'icones'); ICONES.forEach(function (ic) { var b = el('button', 'ic-op'); b.appendChild(ico(ic)); b.type = 'button'; b.setAttribute('aria-pressed', String(st.icone === ic)); b.setAttribute('aria-label', 'Ícone ' + ic); b.addEventListener('click', function () { st.icone = ic; [].forEach.call(wi.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }); wi.appendChild(b); }); gi.appendChild(wi); f.appendChild(gi);
            var gc = el('div', 'campo'); gc.appendChild(el('label', null, 'Cor de destaque')); var wc = el('div', 'cores'); CORES.forEach(function (c) { var b = el('button', 'cor-op'); b.type = 'button'; b.style.setProperty('--c', c); b.setAttribute('aria-pressed', String(st.cor.toLowerCase() === c)); b.setAttribute('aria-label', 'Cor ' + c); b.addEventListener('click', function () { st.cor = c; [].forEach.call(wc.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }); wc.appendChild(b); }); gc.appendChild(wc); f.appendChild(gc);
            var ck = el('label', 'chk'), ci = el('input'); ci.type = 'checkbox'; ci.checked = !!s.ativo; ck.appendChild(ci); ck.appendChild(el('span', null, 'Visível para os passageiros')); f.appendChild(ck);
            var msg = el('p', 'msg'); f.appendChild(msg);
            var lb = el('div', 'linha-btns'), sv = el('button', 'btn btn--ouro', 'Salvar'), lp = el('button', 'btn btn--perigo', 'Esvaziar espaço'), cn = el('button', 'btn', 'Cancelar'); sv.type = 'submit'; lp.type = cn.type = 'button';
            cn.addEventListener('click', function () { d.close(); });
            async function gravar(obj) { obj.slot = s.slot; obj.atualizado_em = new Date().toISOString(); obj.atualizado_por = uid; var r = await sb.from('lounge_apps').upsert([obj], { onConflict: 'slot' }); if (r.error) { msg.textContent = 'Não foi possível salvar (' + (r.error.message || 'erro') + ').'; return false; } return true; }
            lp.addEventListener('click', async function () { var vazio = { titulo: '', descricao: '', url: '', icone: 'sparkles', categoria: '', cor: '#d4af37', ativo: false }; if (s.capa) vazio.capa = null; if (await gravar(vazio)) { d.close(); await carregarTudo(); desenharLobby(); } });
            f.addEventListener('submit', async function (e) {
                e.preventDefault(); msg.textContent = ''; var url = u.i.value.trim() ? urlOk(u.i.value) : '';
                if (u.i.value.trim() && !url) { msg.textContent = 'O link precisa começar com https://'; return; }
                if (ci.checked && (!t.i.value.trim() || !url)) { msg.textContent = 'Para ficar visível, informe o nome e o link.'; return; }
                var obj = { titulo: t.i.value.trim(), descricao: de.i.value.trim(), url: url, icone: st.icone, categoria: ct.i.value.trim(), cor: st.cor, ativo: ci.checked }; if (st.capaMudou) obj.capa = st.capa; if (await gravar(obj)) { d.close(); await carregarTudo(); desenharLobby(); }
            });
            lb.appendChild(cn); lb.appendChild(lp); lb.appendChild(sv); f.appendChild(lb);
        });
    }
    function dialogoTextos() {
        dialogo('Textos do Lounge', function (f, d) {
            var a = campo('Título', 'cfT', 'text', { maxLength: 40, value: config.titulo || '' }), b = campo('Subtítulo', 'cfS', 'text', { maxLength: 80, value: config.subtitulo || '' }), c = campo('Mensagem de boas-vindas', 'cfB', 'textarea', { maxLength: 240, value: config.boas_vindas || '' });
            [a, b, c].forEach(function (x) { f.appendChild(x.n); }); var msg = el('p', 'msg'); f.appendChild(msg);
            var lb = el('div', 'linha-btns'), sv = el('button', 'btn btn--ouro', 'Salvar'), cn = el('button', 'btn', 'Cancelar'); sv.type = 'submit'; cn.type = 'button'; cn.addEventListener('click', function () { d.close(); });
            f.addEventListener('submit', async function (e) {
                e.preventDefault(); var r = await sb.from('lounge_config').upsert([{ chave: 'titulo', valor: a.i.value.trim() }, { chave: 'subtitulo', valor: b.i.value.trim() }, { chave: 'boas_vindas', valor: c.i.value.trim() }], { onConflict: 'chave' });
                if (r.error) { msg.textContent = 'Não foi possível salvar.'; return; } d.close(); await carregarTudo(); desenharLobby();
            });
            lb.appendChild(cn); lb.appendChild(sv); f.appendChild(lb);
        });
    }

    /* ---------- início ---------- */
    async function iniciar() {
        var s = await sb.auth.getSession(); var u = s && s.data && s.data.session && s.data.session.user;
        if (!u) { await carregarPortal(); return telaDesafio(); }
        uid = u.id; var r = await sb.from('lounge_perfis').select('*').eq('user_id', uid).maybeSingle();
        if (r.error || !r.data) { await sb.auth.signOut(); return telaLogin({ t: 'Esta conta não tem acesso ao Lounge.' }); }
        perfil = r.data;
        if (perfil.papel === 'passageiro' && perfil.troca_senha) return telaTroca();
        abrirLobby();
    }
    function ligar() {
        if (!window.supabase || !CFG.SUPABASE_URL) { return setTimeout(ligar, 150); }
        sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { storageKey: 'sb-lounge-auth', persistSession: true, autoRefreshToken: true } });
        iniciar();
    }
    ligar();
})();
