/* =====================================================================
   DESAFIO ADERÊNCIA — Passaporte Suporte Lua
   Painel no "Feedback e Avisos": o agente (logado) aceita o desafio, ganha o passaporte e
   coleta carimbos ao usar cada parte do portal. Quem completa resgata o acesso ao Lounge Elite.
   Banco: SQL 32 (funções desafio_*). Sem o SQL, o painel avisa e o portal segue normal.
   Não altera o js/02-app.js: observa o portal por eventos e pela interface.
   ===================================================================== */
(function () {
    'use strict';
    /* Dois modos: no PORTAL só há uma chamada pequena (e a detecção dos carimbos); no PORTAL SECRETO
       (lounge.html, window.DESAFIO_MODO = 'secreto') ficam o passaporte, o progresso, o prêmio e a aprovação. */
    var SECRETO = window.DESAFIO_MODO === 'secreto';
    var raiz = document.getElementById('desafio-app');
    /* no portal não há mais aba Aderência (nem #desafio-app): o script segue rodando para os carimbos e para abrir o Lounge */
    var G = { sb: null, perfil: null, nivel: 0, leitura: false, hooks: {} };   /* configuração do modo secreto */

    /* catálogo local (ícone/ordem); o banco é quem valida as chaves e o total */
    var CAT = [
        ['checkin', 'Check-in', '', 'Embarque', 'plane-takeoff'],
        ['nav_sistemas', 'Sistemas', '', 'Navegação', 'layout-grid'],
        ['nav_forms', 'Formulários', '', 'Navegação', 'file-text'],
        ['nav_fluxos', 'Fluxos de atendimento', '', 'Navegação', 'workflow'],
        ['nav_slides', 'Slides Oficiais', '', 'Navegação', 'presentation'],
        ['nav_sabre', 'Agente Sabre', '', 'Navegação', 'radar'],
        ['nav_atestados', 'Validação de Atestados', '', 'Navegação', 'stethoscope'],
        ['nav_telefones', 'Telefones', '', 'Navegação', 'phone'],
        ['nav_scripts', 'Scripts', '', 'Navegação', 'message-square-text'],
        ['nav_tradutor', 'Tradutor fonético', '', 'Navegação', 'languages'],
        ['nav_anotacoes', 'Anotações', '', 'Navegação', 'notebook-pen'],
        ['nav_feedback', 'Feedback e Avisos', '', 'Navegação', 'megaphone'],
        ['busca', 'Busca global', '', 'Ferramentas', 'search'],
        ['abrir_sistema', 'Abrir um sistema', '', 'Ferramentas', 'external-link'],
        ['abrir_form', 'Abrir um formulário', '', 'Ferramentas', 'clipboard-list'],
        ['abrir_slide', 'Abrir um slide', '', 'Ferramentas', 'presentation'],
        ['copiar_link', 'Copiar um link', '', 'Ferramentas', 'link'],
        ['copiar_script', 'Copiar um script', '', 'Ferramentas', 'copy'],
        ['fluxo_resultado', 'Consultar um fluxo', '', 'Ferramentas', 'route'],
        ['fluxograma', 'Abrir um fluxograma', '', 'Ferramentas', 'git-branch'],
        ['atestado', 'Validar um atestado', '', 'Ferramentas', 'stethoscope'],
        ['sabre_colar', 'Auditar uma reserva', '', 'Ferramentas', 'scan-search'],
        ['fonetico', 'Copiar o fonético', '', 'Ferramentas', 'audio-lines'],
        ['anotar', 'Fazer uma anotação', '', 'Ferramentas', 'pencil'],
        ['calculadora', 'Calculadora', '', 'Ferramentas', 'calculator'],
        ['calendario', 'Calendário', '', 'Ferramentas', 'calendar-days'],
        ['alarme', 'Alarme', '', 'Ferramentas', 'alarm-clock'],
        ['janela', 'Janela flutuante', '', 'Ferramentas', 'picture-in-picture-2'],
        ['telefone_uso', 'Contato direto', '', 'Ferramentas', 'phone-call'],
        ['ideia', 'Enviar um feedback', '', 'Ferramentas', 'lightbulb']
    ];
    var NIVEIS = [[0, 'Passageiro', 'Seu passaporte foi emitido.'], [5, 'Embarcado', 'Já passou pelo portão.'], [10, 'Tripulante', 'Conhece o caminho das cabines.'], [15, 'Comissário', 'Voa com segurança por todo o portal.'], [20, 'Primeiro oficial', 'Quase no comando.'], [25, 'Comandante', 'Falta pouco para a pista final.']];

    var st = { carregado: false, erro: '', participa: false, total: CAT.length, carimbos: {}, concluido: false, premio: false, aprov: '', aprovObs: '', linha: null, participantes: 0, concluidos: 0, conta: null, admin: [], adminAberto: false, ocupado: false };
    var fila = {};          /* carimbos já enviados nesta sessão */

    function sb() { return SECRETO ? G.sb : (window.suporteLuaSb || null); }
    function perfilAtual() { return SECRETO ? G.perfil : window.suporteLuaPerfil; }
    function logado() { return !!perfilAtual(); }
    function nivelAtual() { return SECRETO ? G.nivel : window.suporteLuaNivel; }
    function ehDev() { return nivelAtual() >= 3; }
    function ehAdmin() { return nivelAtual() >= 2; }
    function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    var NS = 'http://www.w3.org/2000/svg';
    var IC = window.PortalDesafioIcones || {};
    function sv(t, at) { var n = document.createElementNS(NS, t); if (at) Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); }); return n; }
    /* ícone Lucide embutido (sem emojis nem caracteres decorativos) */
    function ico(nome, cls) {
        var s = sv('svg', { 'class': 'ic' + (cls ? ' ' + cls : ''), viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
        s.innerHTML = IC[nome] || IC.sparkles || ''; return s;
    }
    function icoG(nome, x, y, tam, sw) {
        var g = sv('g', { transform: 'translate(' + (x - tam / 2) + ' ' + (y - tam / 2) + ') scale(' + (tam / 24) + ')', fill: 'none', stroke: 'currentColor', 'stroke-width': String(sw || 1.8), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
        g.innerHTML = IC[nome] || ''; return g;
    }
    function toast(m) {
        try { if (window.PortalCore && window.PortalCore.toast) return window.PortalCore.toast(m); } catch (e) { /* ignora */ }
        var t = el('div', 'dsf-toast', m); t.setAttribute('role', 'status'); document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3600);
    }
    function feitos() { return Object.keys(st.carimbos).filter(function (k) { return CAT.some(function (c) { return c[0] === k; }); }).length; }
    function nivel(n) { var r = NIVEIS[0]; NIVEIS.forEach(function (x) { if (n >= x[0]) r = x; }); return r; }
    function dataBr(iso) { try { var d = new Date(iso); return { d: String(d.getDate()).padStart(2, '0'), m: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase(), a: String(d.getFullYear()) }; } catch (e) { return { d: '', m: '', a: '' }; } }
    function iniciais(n) { var p = String(n || '').trim().split(/\s+/).filter(Boolean); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
    function semAcento(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }

    /* emblema do Portal: lua crescente com asas e estrela */
    function emblema(tam) {
        /* selo de navegação: dois anéis com marcas de bússola e uma rosa dos ventos de oito pontas */
        var s = sv('svg', { viewBox: '0 0 100 100', 'class': 'dsf-emb', width: tam, height: tam, 'aria-hidden': 'true', focusable: 'false' });
        function pt(a, r) { var t = (a - 90) * Math.PI / 180; return (50 + r * Math.cos(t)).toFixed(2) + ' ' + (50 + r * Math.sin(t)).toFixed(2); }
        function estrela(pontas, rp, rv, desl) { var d = ''; for (var i = 0; i < pontas * 2; i++) { d += (i ? 'L' : 'M') + pt(desl + i * 180 / pontas, i % 2 ? rv : rp); } return d + 'Z'; }
        var g = sv('g', { fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
        g.appendChild(sv('circle', { cx: 50, cy: 50, r: 46, 'stroke-width': 2.2 })); g.appendChild(sv('circle', { cx: 50, cy: 50, r: 41, 'stroke-width': 1, opacity: .55 }));
        for (var k = 0; k < 24; k++) { var big = k % 6 === 0; g.appendChild(sv('path', { 'stroke-width': big ? 2 : 1, opacity: big ? 1 : .6, d: 'M' + pt(k * 15, big ? 33 : 36) + 'L' + pt(k * 15, 40) })); }
        s.appendChild(g);
        s.appendChild(sv('path', { fill: 'currentColor', 'fill-opacity': '.38', d: estrela(4, 24, 8, 45) })); s.appendChild(sv('path', { fill: 'currentColor', d: estrela(4, 36, 7, 0) }));
        s.appendChild(sv('circle', { cx: 50, cy: 50, r: 3.2, fill: '#0b0e1d' })); return s;
    }

    /* ---------- carimbos: cada um com forma, tinta e textos próprios ---------- */
    var TINTAS = ['#f0c75e', '#8fb8ff', '#ff8fa8', '#62d9bd', '#ffab68', '#bba3ff'];
    function forma(c, i) { return c[3] === 'Embarque' ? 'selo' : c[3] === 'Navegação' ? 'hex' : (i % 2 ? 'ret' : 'dial'); }
    function poligono(n, r, cx, cy, rot) { var p = []; for (var k = 0; k < n; k++) { var a = rot + k * 2 * Math.PI / n; p.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1)); } return p.join(' '); }
    function contorno(f, g, bloqueado) {
        var at = { fill: 'none', 'stroke-linejoin': 'round' };
        if (f === 'selo') {
            var pts = []; for (var k = 0; k < 360; k += 3) { var a = k * Math.PI / 180, r = 70 + 3.2 * Math.cos(a * 24); pts.push((80 + r * Math.cos(a)).toFixed(1) + ' ' + (80 + r * Math.sin(a)).toFixed(1)); }
            g.appendChild(sv('path', Object.assign({ d: 'M' + pts.join('L') + 'Z', 'stroke-width': '2.2' }, at)));
            if (!bloqueado) { g.appendChild(sv('circle', Object.assign({ cx: 80, cy: 80, r: 62, 'stroke-width': '1.2' }, at))); g.appendChild(sv('circle', Object.assign({ cx: 80, cy: 80, r: 35, 'stroke-width': '1', 'stroke-dasharray': '2 3' }, at))); }
        } else if (f === 'hex') {
            g.appendChild(sv('polygon', Object.assign({ points: poligono(6, 72, 80, 80, Math.PI / 6), 'stroke-width': '3' }, at)));
            if (!bloqueado) { g.appendChild(sv('polygon', Object.assign({ points: poligono(6, 64, 80, 80, Math.PI / 6), 'stroke-width': '1' }, at))); g.appendChild(sv('circle', Object.assign({ cx: 80, cy: 80, r: 55, 'stroke-width': '1.1' }, at))); g.appendChild(sv('circle', Object.assign({ cx: 80, cy: 80, r: 33, 'stroke-width': '1', 'stroke-dasharray': '1 3' }, at))); }
        } else if (f === 'dial') {
            g.appendChild(sv('circle', Object.assign({ cx: 80, cy: 80, r: 71, 'stroke-width': '2.6' }, at)));
            if (!bloqueado) {
                for (var t = 0; t < 72; t++) { var q = t * 5 * Math.PI / 180, l = t % 6 === 0 ? 8 : 4, x1 = 80 + 62 * Math.cos(q), y1 = 80 + 62 * Math.sin(q), x2 = 80 + (62 + l) * Math.cos(q), y2 = 80 + (62 + l) * Math.sin(q); g.appendChild(sv('line', { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1), 'stroke-width': t % 6 === 0 ? '2' : '1', 'stroke-linecap': 'round' })); }
                g.appendChild(sv('circle', Object.assign({ cx: 80, cy: 80, r: 59, 'stroke-width': '1' }, at))); g.appendChild(sv('circle', Object.assign({ cx: 80, cy: 80, r: 34, 'stroke-width': '1', 'stroke-dasharray': '2 3' }, at)));
            }
        } else {
            g.appendChild(sv('rect', Object.assign({ x: 8, y: 26, width: 144, height: 108, rx: 14, 'stroke-width': '3' }, at)));
            if (!bloqueado) { g.appendChild(sv('rect', Object.assign({ x: 15, y: 33, width: 130, height: 94, rx: 9, 'stroke-width': '1' }, at))); g.appendChild(sv('line', { x1: 15, y1: 56, x2: 145, y2: 56, 'stroke-width': '1' })); g.appendChild(sv('line', { x1: 15, y1: 106, x2: 145, y2: 106, 'stroke-width': '1' })); }
        }
    }
    function textoArco(g, id, d, txt, fs, ls, bold) {
        g.appendChild(sv('path', { id: id, d: d, fill: 'none', stroke: 'none' }));
        var t = sv('text', { 'font-size': String(fs), 'font-weight': bold ? '800' : '700', 'letter-spacing': String(ls), 'text-anchor': 'middle', fill: 'currentColor', stroke: 'none', 'font-family': 'Figtree, system-ui, sans-serif' });
        var p = sv('textPath', { href: '#' + id, startOffset: '50%' }); p.textContent = txt; t.appendChild(p); g.appendChild(t);
    }
    function carimboSvg(c, feito, iso, i) {
        var f = forma(c, i), tinta = TINTAS[(i * 5 + 2) % TINTAS.length], s = sv('svg', { viewBox: '0 0 160 160', 'class': 'dsf-sv' + (feito ? ' dsf-sv--feito' : ''), role: 'img', 'aria-label': feito ? c[1] + ': carimbado' : 'Carimbo secreto, ainda não descoberto' });
        var uid = 'dsf' + i + c[0];
        if (!feito) {
            var g0 = sv('g', { stroke: 'currentColor', 'stroke-dasharray': '5 5', 'stroke-width': '2', fill: 'none' }); contorno(f, g0, true); s.appendChild(g0);
            s.appendChild(sv('circle', { cx: 80, cy: 80, r: 27, fill: 'rgba(255,255,255,.04)', stroke: 'none' })); var lk = icoG('lock', 80, 80, 26, 1.8); lk.setAttribute('class', 'dsf-sv-lock'); s.appendChild(lk); return s;
        }
        var g = sv('g', { filter: 'url(#dsf-tinta)', color: tinta, stroke: 'currentColor', fill: 'none' }); s.appendChild(g);
        var d = dataBr(iso), nome = semAcento(c[1]).toUpperCase();
        contorno(f, g, false);
        if (f === 'ret') {
            var fs = Math.min(15, 118 / (nome.length * .72));
            var t = sv('text', { x: 80, y: 49, 'text-anchor': 'middle', 'font-size': String(fs), 'font-weight': '800', 'letter-spacing': '1', fill: 'currentColor', stroke: 'none', 'font-family': 'Figtree, system-ui, sans-serif' }); t.textContent = nome; g.appendChild(t);
            g.appendChild(icoG(c[4], 46, 81, 40, 1.6));
            var l1 = sv('text', { x: 108, y: 72, 'text-anchor': 'middle', 'font-size': '8', 'font-weight': '700', 'letter-spacing': '2', fill: 'currentColor', stroke: 'none' }); l1.textContent = 'VISTO'; g.appendChild(l1);
            var l2 = sv('text', { x: 108, y: 90, 'text-anchor': 'middle', 'font-size': '19', 'font-weight': '800', fill: 'currentColor', stroke: 'none', 'font-family': 'Figtree, system-ui, sans-serif' }); l2.textContent = d.d + ' ' + d.m; g.appendChild(l2);
            var l3 = sv('text', { x: 80, y: 121, 'text-anchor': 'middle', 'font-size': '7.5', 'font-weight': '700', 'letter-spacing': '1.6', fill: 'currentColor', stroke: 'none' }); l3.textContent = 'SUPORTE LUA · ' + d.a; g.appendChild(l3);
        } else {
            var fsT = Math.min(11.5, 138 / (nome.length * .74));
            textoArco(g, uid + 'a', 'M 28,80 A 52,52 0 0 1 132,80', nome, fsT, 1.4, true);
            textoArco(g, uid + 'b', 'M 24,80 A 56,56 0 0 0 136,80', 'SUPORTE LUA', 8.5, 3, false);
            g.appendChild(icoG(c[4], 80, 72, 40, 1.6));
            var band = sv('g', { transform: 'rotate(-7 80 104)' });
            band.appendChild(sv('rect', { x: 36, y: 95, width: 88, height: 19, rx: 3, fill: 'rgba(5,7,15,.55)', 'stroke-width': '1.6' }));
            var tx = sv('text', { x: 80, y: 108.5, 'text-anchor': 'middle', 'font-size': '11', 'font-weight': '800', 'letter-spacing': '1.6', fill: 'currentColor', stroke: 'none', 'font-family': 'Figtree, system-ui, sans-serif' }); tx.textContent = d.d + ' ' + d.m + ' ' + d.a; band.appendChild(tx); g.appendChild(band);
        }
        return s;
    }
    function defs() {
        var s = sv('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false', style: 'position:absolute' });
        s.innerHTML = '<defs><filter id="dsf-tinta" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="o"/><feDisplacementMap in="SourceGraphic" in2="o" scale="3.2" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" result="r"/><feColorMatrix in="r" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 14 0 0 0 -4.6" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></defs>'; return s;
    }

    /* ---------- banco ---------- */
    async function rpc(nome, args) {
        var c = sb(); if (!c) return { erro: 'sem_conexao' };
        try { var r = await c.rpc(nome, args || {}); if (r.error) return { erro: /does not exist|schema cache|Could not find/i.test(r.error.message || '') ? 'sem_sql' : (r.error.message || 'erro') }; return r.data; }
        catch (e) { return { erro: 'sem_conexao' }; }
    }
    async function carregar() {
        if (!logado()) { st = Object.assign(st, { carregado: true, participa: false, carimbos: {}, erro: '' }); return desenhar(); }
        var d = await rpc(SECRETO && G.leitura ? 'lounge_desafio_perfil' : 'desafio_status');
        if (d && d.erro) { st.erro = d.erro; st.carregado = true; return desenhar(); }
        st.erro = ''; st.carregado = true; st.participa = !!d.participa; st.total = d.total || CAT.length; st.carimbos = d.carimbos || {};
        st.concluido = !!d.concluido_em; st.aceito = d.aceito_em || st.aceito; st.premio = !!d.premio_em; st.aprov = d.aprov_status || ''; st.aprovObs = d.aprov_obs || ''; st.participantes = d.participantes || 0; st.concluidos = d.concluidos || 0;
        desenhar();
        if (SECRETO && !G.leitura && ehAdmin()) carregarAdmin();
    }
    async function carregarAdmin() { var d = await rpc('desafio_admin_lista'); if (Array.isArray(d)) { st.admin = d; desenhar(); } }

    /* ---------- carimbar ---------- */
    /* dois grupos com bloqueio de 10 minutos entre um carimbo e o próximo do mesmo grupo:
       painéis (abas do portal) e portais (abrir um sistema, formulário ou slide) */
    var GRUPOS = { painel: { chaves: Object.keys(NAVS_ALL()).map(function (k) { return NAVS_ALL()[k]; }), ate: 0 }, portal: { chaves: ['abrir_sistema', 'abrir_form', 'abrir_slide'], ate: 0 } }, avisoEm = 0;
    function NAVS_ALL() { return { sistemas: 'nav_sistemas', forms: 'nav_forms', fluxos: 'nav_fluxos', slides: 'nav_slides', sabre: 'nav_sabre', atestados: 'nav_atestados', telefones: 'nav_telefones', scripts: 'nav_scripts', tradutor: 'nav_tradutor', anotacoes: 'nav_anotacoes', feedback: 'nav_feedback' }; }
    function grupoDe(chave) { return GRUPOS.painel.chaves.indexOf(chave) >= 0 ? GRUPOS.painel : GRUPOS.portal.chaves.indexOf(chave) >= 0 ? GRUPOS.portal : null; }
    async function carimbar(chave) {
        if (SECRETO || !st.participa || st.carimbos[chave] || fila[chave]) return;
        var g = grupoDe(chave);
        if (g && Date.now() < g.ate) return avisoEspera(g);
        fila[chave] = true;
        var d = await rpc('desafio_carimbar', { p_chave: chave });
        if (d && d.erro === 'espera') { delete fila[chave]; if (g) g.ate = Date.now() + (d.restante || 600) * 1000; return avisoEspera(g); }
        if (!d || d.erro) { delete fila[chave]; return; }
        if (g && d.novo) g.ate = Date.now() + 600000;
        st.carimbos[chave] = new Date().toISOString();
        var c = CAT.filter(function (x) { return x[0] === chave; })[0];
        if (d.novo) festejar(c, d.feitos, d.total, CAT.indexOf(c));
        if (d.concluido && !st.concluido) { st.concluido = true; setTimeout(festaFinal, 900); }
        desenhar(chave);
    }
    function avisoEspera(g) {
        if (!g || Date.now() - avisoEm < 60000) return; avisoEm = Date.now();
        var m = Math.max(1, Math.ceil((g.ate - Date.now()) / 60000)); toast('Um carimbo deste tipo acabou de ser conquistado. O próximo libera em cerca de ' + m + ' min.');
    }
    function festejar(c, f, t, idx) {
        var b = el('div', 'dsf-pop'); b.setAttribute('role', 'status');
        var s = el('div', 'dsf-pop-sel'); if (c) s.appendChild(carimboSvg(c, true, new Date().toISOString(), idx || 0)); b.appendChild(s);
        var tx = el('div'); tx.appendChild(el('strong', null, 'Carimbo conquistado!')); tx.appendChild(el('span', null, (c ? c[1] : 'Novo carimbo') + ' · ' + f + ' de ' + t)); b.appendChild(tx);
        document.body.appendChild(b); setTimeout(function () { b.classList.add('dsf-pop--sai'); setTimeout(function () { b.remove(); }, 500); }, 3800);
    }
    function festaFinal() {
        var o = el('div', 'dsf-final'); o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.appendChild(defs());
        for (var i = 0; i < 40; i++) { var c = el('i', 'dsf-conf'); c.style.left = (Math.random() * 100) + '%'; c.style.animationDelay = (Math.random() * 1.6) + 's'; c.style.setProperty('--h', String(Math.floor(Math.random() * 40) + 36)); o.appendChild(c); }
        var cx = el('div', 'dsf-final-cx'); var em = el('div', 'dsf-final-sel'); em.appendChild(emblema(96)); cx.appendChild(em);
        cx.appendChild(el('h3', null, 'Passaporte completo!')); cx.appendChild(el('p', null, 'Você usou o Portal Suporte Lua de ponta a ponta. O seu acesso ao Lounge Elite está liberado.'));
        var b = el('button', 'dsf-btn dsf-btn--ouro', SECRETO ? 'Ver meu prêmio' : 'Abrir o Portal Secreto'); b.type = 'button';
        b.addEventListener('click', function () { o.remove(); if (!SECRETO) abrirLounge(); }); cx.appendChild(b); o.appendChild(cx); document.body.appendChild(o); b.focus();
    }

    /* ---------- ações ---------- */
    async function aceitar(btn) {
        if (st.ocupado) return; st.ocupado = true; btn.disabled = true;
        var d = await rpc('desafio_aceitar'); st.ocupado = false;
        if (d && d.erro) { btn.disabled = false; st.erro = d.erro; return desenhar(); }
        st.participa = true; st.carimbos.checkin = new Date().toISOString(); st.aceito = st.carimbos.checkin; festejar(CAT[0], (d && d.feitos) || 1, (d && d.total) || st.total, 0); carregar();
    }
    async function resgatar(btn) {
        if (st.ocupado) return; st.ocupado = true; btn.disabled = true;
        var d = await rpc('desafio_resgatar_premio'); st.ocupado = false;
        if (!d || d.erro) { btn.disabled = false; st.conta = d || { erro: 'sem_conexao' }; return desenhar(); }
        st.conta = d; st.premio = true; desenhar();
    }
    async function solicitar(btn) {
        if (st.ocupado) return; st.ocupado = true; btn.disabled = true;
        var d = await rpc('desafio_solicitar_aprovacao'); st.ocupado = false;
        if (d && d.erro && d.erro !== 'ja_aprovado') { btn.disabled = false; toast('Não foi possível solicitar agora.'); return; }
        st.aprov = (d && d.aprov_status) || 'pendente'; desenhar();
    }
    async function decidir(bp, ok, btn) {
        var obs = ok ? '' : ((await window.PortalDialogo.perguntar('Motivo da recusa (o agente verá esta mensagem):', '')) || ''); if (!ok && obs === '') return;
        btn.disabled = true; var d = await rpc('desafio_admin_decidir', { p_bp: bp, p_aprovar: ok, p_obs: obs }); btn.disabled = false;
        if (d && d.ok) { toast(ok ? 'Prêmio aprovado.' : 'Pedido recusado.'); carregarAdmin(); } else toast(d && d.erro === 'nao_pode_aprovar_a_si' ? 'Você não pode aprovar o próprio pedido.' : 'Não foi possível registrar a decisão.');
    }
    async function verLinha(bp, btn) {
        btn.disabled = true; var d = await rpc('desafio_admin_linha_tempo', { p_bp: bp }); btn.disabled = false;
        st.linha = Array.isArray(d) ? { bp: bp, itens: d } : null; st.adminAberto = true; desenhar();
    }
    async function novaSenha(bp, btn) {
        btn.disabled = true; var d = await rpc('desafio_admin_nova_senha', { p_bp: bp }); btn.disabled = false;
        if (d && !d.erro) { st.conta = Object.assign({ admin: true }, d); st.adminAberto = true; desenhar(); } else toast('Não foi possível gerar a senha.');
    }
    /* Aderência não é uma aba: é um link fixo para o Lounge. O botão do Feedback e o endereço #aderencia abrem o Lounge direto. */
    document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('[data-ir-aderencia]'); if (a) { e.preventDefault(); abrirLounge(); } });
    function pedeLounge() { var h = ''; try { h = decodeURIComponent(location.hash.replace('#', '')); } catch (x) { h = ''; } return h.toLowerCase() === 'aderencia'; }
    function porHash() { if (!SECRETO && pedeLounge()) abrirLounge(); }
    function limparHash() {
        if (!pedeLounge()) return;
        try { history.replaceState(null, '', location.pathname + location.search + (typeof currentTab !== 'undefined' && currentTab ? '#' + currentTab : '')); } catch (x) { /* file:// ou iframe restrito: ignora */ }
    }
    if (!SECRETO) {
        window.addEventListener('hashchange', porHash);
        /* o overlay do Lounge vem depois dos scripts no HTML: espera a página montar */
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', porHash); else porHash();
        /* links antigos que ainda chamam a aba (avisos com link #aderencia) levam ao Lounge */
        if (typeof window.openTab === 'function') { var abrirAba = window.openTab; window.openTab = function (id) { if (String(id).toLowerCase() === 'aderencia') { abrirLounge(); return; } return abrirAba.apply(this, arguments); }; }
    }
    function abrirLounge() {
        if (SECRETO) { if (G.hooks.irLogin) G.hooks.irLogin(); return; }
        var ov = document.getElementById('loungeOverlay'); if (!ov) { window.location.href = 'lounge.html'; return; }
        var f = ov.querySelector('iframe'); if (!f.getAttribute('src')) { f.addEventListener('load', function () { ov.classList.add('lounge-ov--pronto'); }); f.setAttribute('src', 'lounge.html'); }
        ov.hidden = false; document.documentElement.classList.add('lounge-aberto'); var x = ov.querySelector('.lounge-ov-fechar'); if (x) x.focus();
    }
    function fecharLounge() { var ov = document.getElementById('loungeOverlay'); if (ov) { ov.hidden = true; document.documentElement.classList.remove('lounge-aberto'); } limparHash(); if (!SECRETO) carregar(); }
    /* o overlay vem depois dos scripts no HTML: nada de buscar o elemento agora; delegação no document */
    document.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('#loungeOverlay .lounge-ov-fechar')) fecharLounge(); });
    document.addEventListener('keydown', function (e) { var ov = document.getElementById('loungeOverlay'); if (e.key === 'Escape' && ov && !ov.hidden) fecharLounge(); });
    window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data === 'lounge:fechar') fecharLounge(); });

    /* ---------- desenho ---------- */
    function anel(f, t) {
        var p = t ? Math.round(f / t * 100) : 0, r = 46, circ = 2 * Math.PI * r, s = sv('svg', { viewBox: '0 0 110 110', 'class': 'dsf-anel', role: 'img', 'aria-label': p + '% do passaporte' });
        [['dsf-anel-fundo', circ], ['dsf-anel-vivo', circ * (1 - p / 100)]].forEach(function (a) { s.appendChild(sv('circle', { cx: 55, cy: 55, r: r, 'class': a[0], 'stroke-dasharray': circ, 'stroke-dashoffset': a[1] })); });
        var tx = sv('text', { x: 55, y: 60, 'text-anchor': 'middle', 'class': 'dsf-anel-txt' }); tx.textContent = p + '%'; s.appendChild(tx); return s;
    }
    function copiarTxt(txt, btn) {
        var ok = function () { var o = btn.textContent; btn.textContent = 'Copiado!'; setTimeout(function () { btn.textContent = o; }, 1400); };
        try { navigator.clipboard.writeText(txt).then(ok, function () { /* ignora */ }); } catch (e) { /* ignora */ }
    }
    function credenciais(c) {
        var b = el('div', 'dsf-cred'); b.setAttribute('role', 'alert');
        if (c.erro) {
            var msg = { ja_resgatado: 'O acesso deste passaporte já foi gerado. Se você perdeu a senha, peça a um desenvolvedor uma nova senha de uso único.', sem_aprovacao: 'O seu prêmio ainda não foi aprovado pela equipe de desenvolvimento.', nao_concluiu: 'Complete todos os carimbos antes de gerar o acesso.', sem_sql: 'A atualização do banco de dados ainda não foi aplicada (faltam os SQLs do desafio).' }[c.erro] || 'Não foi possível gerar o acesso agora. Tente de novo em instantes.';
            b.appendChild(el('p', null, msg));
            var det = c.detalhe || (c.erro && !/^(ja_resgatado|sem_aprovacao|nao_concluiu|sem_sql|sem_conexao|login|sem_bp)$/.test(c.erro) ? c.erro : '');
            if (det) b.appendChild(el('p', 'dsf-nota', 'Detalhe técnico: ' + det + (c.estado ? ' (' + c.estado + ')' : '')));
            return b;
        }
        b.appendChild(el('strong', null, c.admin ? 'Nova senha de uso único' : 'Seu acesso ao Lounge Elite foi gerado'));
        b.appendChild(el('p', 'dsf-cred-aviso', 'Anote agora: esta senha aparece apenas uma vez. No primeiro acesso o Lounge pede para você criar a sua senha.'));
        var g = el('div', 'dsf-cred-grade');
        [['Usuário (BP)', c.bp], ['Senha de uso único', c.senha]].forEach(function (p) {
            var l = el('div', 'dsf-cred-l'); l.appendChild(el('span', null, p[0])); l.appendChild(el('code', null, p[1]));
            var cb = el('button', 'dsf-btn dsf-btn--mini', 'Copiar'); cb.type = 'button'; cb.addEventListener('click', function () { copiarTxt(p[1], cb); }); l.appendChild(cb); g.appendChild(l);
        });
        b.appendChild(g); return b;
    }
    function mrz(nome, bp) {
        var a = ('P<LUA' + semAcento(nome).toUpperCase().replace(/[^A-Z ]/g, '').trim().replace(/\s+/g, '<<')).padEnd(34, '<').slice(0, 34);
        var b = (String(bp || '0') + '<LUA<PASSAPORTE<AGENTE').toUpperCase().padEnd(34, '<').slice(0, 34); return a + '\n' + b;
    }
    function capa(abrir) {
        var c = el('div', 'dsf-capa' + (abrir ? ' dsf-capa--g' : '')); c.appendChild(emblema(86)); c.appendChild(el('strong', null, 'PASSAPORTE')); c.appendChild(el('small', null, 'PORTAL SUPORTE LUA')); return c;
    }
    function paginaDados(f, t, nv) {
        var p = perfilAtual() || {}, pp = el('div', 'dsf-pass');
        pp.appendChild(el('div', 'dsf-pass-lombada'));
        /* página esquerda: identificação */
        var e = el('section', 'dsf-fl dsf-fl--e');
        var cab = el('header', 'dsf-fl-cab'); cab.appendChild(emblema(34)); var ct = el('div'); ct.appendChild(el('strong', null, 'PASSAPORTE')); ct.appendChild(el('small', null, 'PASSPORT · PASAPORTE')); cab.appendChild(ct); e.appendChild(cab);
        var corpo = el('div', 'dsf-fl-corpo');
        var foto = el('div', 'dsf-foto'); foto.appendChild(el('span', 'dsf-ini', iniciais(p.nome || p.bp))); ['a', 'b', 'c', 'd'].forEach(function (k) { foto.appendChild(el('i', 'dsf-cant dsf-cant--' + k)); }); corpo.appendChild(foto);
        var cp = el('dl', 'dsf-campos');
        function lin(k, v, l) { var d = el('div', l ? 'dsf-campo--l' : null); d.appendChild(el('dt', null, k)); d.appendChild(el('dd', null, v)); cp.appendChild(d); }
        lin('Titular / Holder', p.nome || 'Agente', true); lin('Código', 'LUA'); lin('BP', p.bp || '—'); lin('Emissão', st.aceito ? (function () { var d = dataBr(st.aceito); return d.d + ' ' + d.m + ' ' + d.a; })() : '—'); lin('Nacionalidade', 'Suporte Lua');
        corpo.appendChild(cp); e.appendChild(corpo); pp.appendChild(e);
        /* página direita: progresso */
        var d = el('section', 'dsf-fl dsf-fl--d');
        var anelBox = el('div', 'dsf-prog'); anelBox.appendChild(anel(f, t)); var num = el('div', 'dsf-prog-n'); num.appendChild(el('b', null, String(f))); num.appendChild(el('span', null, 'de ' + t)); anelBox.appendChild(num); d.appendChild(anelBox);
        var info = el('div', 'dsf-prog-i'); info.appendChild(el('small', null, 'PATENTE')); info.appendChild(el('strong', null, nv[1])); info.appendChild(el('p', null, nv[2]));
        var prox = NIVEIS.filter(function (x) { return x[0] > f; })[0];
        info.appendChild(el('p', 'dsf-prox', st.concluido ? 'Passaporte completo.' : prox ? 'Próxima patente: ' + prox[1] + ' com ' + prox[0] + ' carimbos.' : 'Falta pouco: ' + (t - f) + (t - f === 1 ? ' carimbo.' : ' carimbos.')));
        var bar = el('div', 'dsf-barra'); var pr = el('i'); pr.style.width = Math.round(f / t * 100) + '%'; bar.appendChild(pr); info.appendChild(bar); d.appendChild(info); pp.appendChild(d);
        pp.appendChild(el('pre', 'dsf-mrz', mrz(p.nome || 'AGENTE', p.bp))); return pp;
    }
    function pagina(titulo, lista, novo, ini) {
        var pg = el('section', 'dsf-pagina'), gf = lista.filter(function (c) { return st.carimbos[c[0]]; }).length;
        var h = el('header', 'dsf-pagina-h'); h.appendChild(el('span', null, 'Vistos')); h.appendChild(el('h4', null, titulo)); h.appendChild(el('em', null, gf + '/' + lista.length)); pg.appendChild(h);
        var ul = el('ul', 'dsf-selos');
        lista.forEach(function (c, j) {
            var i = CAT.indexOf(c), feito = !!st.carimbos[c[0]], li = el('li', 'dsf-selo' + (feito ? ' dsf-selo--feito' : '') + (novo === c[0] ? ' dsf-selo--novo' : '')); li.style.setProperty('--giro', ((i * 37) % 15 - 7) + 'deg');
            li.appendChild(carimboSvg(c, feito, st.carimbos[c[0]], i)); li.appendChild(el('strong', null, feito ? c[1] : 'Carimbo secreto')); li.appendChild(el('span', 'dsf-selo-dica', feito ? 'Carimbado' : 'Descubra como obtê-lo')); ul.appendChild(li);
        });
        pg.appendChild(ul); return pg;
    }
    /* chamada pequena do painel Feedback e Avisos */
    function desenharChamada() {
        if (!raiz) return;
        raiz.textContent = '';
        var c = el('div', 'dsf-chamada'), em = el('div', 'dsf-chamada-emb'); em.appendChild(emblema(46)); c.appendChild(em);
        var tx = el('div', 'dsf-chamada-tx'); tx.appendChild(el('p', 'dsf-eyebrow', 'Desafio Aderência'));
        var f = feitos(), t = st.total, linha;
        if (st.carregado && !st.erro && logado() && st.participa) {
            linha = st.concluido ? 'Passaporte completo! Veja o seu prêmio no Portal Secreto.' : f + ' de ' + t + ' carimbos · ' + nivel(f)[1];
        } else if (st.carregado && !st.erro && logado()) linha = 'Use o portal por inteiro, junte carimbos secretos e conquiste o acesso ao Portal Secreto.';
        else linha = 'Faça login, aceite o desafio e conquiste o acesso ao Portal Secreto.';
        tx.appendChild(el('strong', null, 'Use o portal 100% e abra o Portal Secreto')); tx.appendChild(el('span', null, linha));
        if (st.carregado && st.participa && logado()) { var bar = el('div', 'dsf-barra'); var pr = el('i'); pr.style.width = Math.round(f / t * 100) + '%'; bar.appendChild(pr); tx.appendChild(bar); }
        c.appendChild(tx);
        var b = el('button', 'dsf-btn dsf-btn--ouro', st.participa ? 'Abrir o Portal Secreto' : 'Conhecer o desafio'); b.type = 'button'; b.addEventListener('click', abrirLounge); c.appendChild(b);
        raiz.appendChild(c);
    }
    function desenhar(novo) {
        if (!SECRETO) return desenharChamada();
        if (!raiz) return;
        var scroll = window.scrollY; raiz.textContent = ''; raiz.appendChild(defs());
        var card = el('div', 'dsf'); raiz.appendChild(card);
        var topo = el('div', 'dsf-topo'); card.appendChild(topo);
        var tt = el('div', 'dsf-tt'); tt.appendChild(el('p', 'dsf-eyebrow', 'Desafio Aderência'));
        tt.appendChild(el('h3', null, G.leitura ? 'Meu passaporte' : 'Passaporte Suporte Lua')); tt.appendChild(el('p', 'dsf-lede', 'Use o portal 100%, junte ' + st.total + ' carimbos e conquiste itens incríveis: um acesso exclusivo ao Lounge Elite, com aplicativos secretos.'));
        topo.appendChild(tt); if (!st.participa) topo.appendChild(capa(false));

        if (!st.carregado) { card.appendChild(el('p', 'dsf-msg', 'Carregando o passaporte…')); return; }
        if (st.erro) { card.appendChild(el('p', 'dsf-msg dsf-msg--erro', st.erro === 'sem_sql' ? 'O desafio ainda não foi ativado no banco de dados (falta rodar o SQL 32).' : 'Não foi possível carregar o desafio agora. Atualize a página em instantes.')); return; }
        if (!logado()) {
            card.appendChild(regras());
            var b = el('button', 'dsf-btn dsf-btn--ouro', 'Voltar ao portal e entrar'); b.type = 'button'; b.addEventListener('click', function () { if (G.hooks.entrar) G.hooks.entrar(); }); card.appendChild(b);
            card.appendChild(el('p', 'dsf-nota', 'É preciso estar com o login do portal feito para participar: os carimbos ficam salvos na sua conta.')); card.appendChild(comunidade()); return;
        }
        if (!st.participa) {
            card.appendChild(regras());
            var a = el('button', 'dsf-btn dsf-btn--ouro', 'Aceitar o desafio e emitir meu passaporte'); a.type = 'button'; a.addEventListener('click', function () { aceitar(a); }); card.appendChild(a);
            card.appendChild(comunidade()); if (ehAdmin()) card.appendChild(painelAdmin()); return;
        }
        if (G.leitura && !st.participa) { card.appendChild(el('p', 'dsf-msg', 'Esta conta foi cadastrada diretamente no Lounge e não possui passaporte.')); return; }
        var f = feitos(), t = st.total, nv = nivel(f);
        card.appendChild(paginaDados(f, t, nv)); if (!G.leitura) card.appendChild(premio());
        var livro = el('div', 'dsf-livro'); card.appendChild(livro);
        [['Embarque', 'Embarque'], ['Navegação', 'Navegação'], ['Ferramentas', 'Ferramentas']].forEach(function (g) { var l = CAT.filter(function (c) { return c[3] === g[0]; }); if (l.length) livro.appendChild(pagina(g[1], l, novo)); });
        card.appendChild(comunidade()); if (!G.leitura && ehAdmin()) card.appendChild(painelAdmin());
        window.scrollTo(0, scroll);
    }
    function regras() {
        var d = el('div', 'dsf-regras'), ul = el('ol');
        [['plane-takeoff', 'Faça login e aceite o desafio: seu passaporte é emitido na hora.'],
         ['badge-check', 'Cada vez que usar uma parte do portal (abas, scripts, fluxos, calculadora, alarme, atestados…) você ganha um carimbo.'],
         ['route', 'São ' + st.total + ' carimbos secretos. Ninguém conta onde eles estão: explore o portal inteiro para descobrir cada um.'],
         ['gift', 'Quem completar o passaporte ganha itens incríveis: uma conta no Lounge Elite, com senha aleatória de uso único, e aplicativos secretos.']].forEach(function (x) { var li = el('li'); var i = el('span', 'dsf-regra-ic'); i.appendChild(ico(x[0])); li.appendChild(i); li.appendChild(el('span', null, x[1])); ul.appendChild(li); });
        d.appendChild(ul); return d;
    }
    function comunidade() {
        var d = el('p', 'dsf-com'); d.appendChild(ico('crown'));
        d.appendChild(el('span', null, !st.participantes ? 'Seja a primeira pessoa a completar o passaporte!' : st.participantes + (st.participantes === 1 ? ' agente já aceitou' : ' agentes já aceitaram') + ' o desafio · ' + st.concluidos + (st.concluidos === 1 ? ' completou' : ' completaram') + ' o passaporte.')); return d;
    }
    function premio() {
        var b = el('div', 'dsf-premio' + (st.concluido ? ' dsf-premio--livre' : '')), ic = el('div', 'dsf-premio-ic'); ic.appendChild(ico(st.concluido ? 'gift' : 'lock')); b.appendChild(ic);
        var tx = el('div', 'dsf-premio-tx'); tx.appendChild(el('strong', null, 'Prêmio: Lounge Elite'));
        if (!st.concluido) { tx.appendChild(el('p', null, 'Complete todos os carimbos para liberar a sua conta no Lounge: aplicativos secretos, só para quem usa o portal de ponta a ponta.')); b.appendChild(tx); return b; }
        if (st.conta) tx.appendChild(credenciais(st.conta));
        else if (st.premio) tx.appendChild(el('p', null, 'Seu acesso já foi gerado. Perdeu a senha? Peça a um desenvolvedor uma nova senha de uso único.'));
        else if (st.aprov === 'aprovado') tx.appendChild(el('p', null, 'Prêmio aprovado pela equipe de desenvolvimento! Gere agora o seu acesso: a senha é aleatória, aparece uma única vez e você a troca no primeiro login.'));
        else if (st.aprov === 'pendente') tx.appendChild(el('p', null, 'Passaporte completo! Seu pedido está em análise pela equipe de desenvolvimento. Assim que for aprovado, o botão para gerar o acesso aparece aqui.'));
        else if (st.aprov === 'recusado') tx.appendChild(el('p', null, 'Seu pedido não foi aprovado' + (st.aprovObs ? ': ' + st.aprovObs : '.') + ' Você pode solicitar uma nova análise.'));
        else tx.appendChild(el('p', null, 'Parabéns, passaporte completo! Solicite a aprovação da equipe de desenvolvimento para liberar o seu acesso ao Lounge.'));
        var ac = el('div', 'dsf-acoes');
        if (!st.premio && (!st.aprov || st.aprov === 'recusado')) { var sb = el('button', 'dsf-btn dsf-btn--ouro', 'Solicitar aprovação'); sb.type = 'button'; sb.addEventListener('click', function () { solicitar(sb); }); ac.appendChild(sb); }
        if (!st.premio && st.aprov === 'aprovado') { var g = el('button', 'dsf-btn dsf-btn--ouro', 'Gerar meu acesso ao Lounge'); g.type = 'button'; g.addEventListener('click', function () { resgatar(g); }); ac.appendChild(g); }
        if (st.premio) { var o = el('button', 'dsf-btn', 'Abrir o Lounge'); o.type = 'button'; o.addEventListener('click', abrirLounge); ac.appendChild(o); } tx.appendChild(ac); b.appendChild(tx); return b;
    }
    function painelAdmin() {
        var d = el('details', 'dsf-adm'); if (st.adminAberto) d.open = true; d.addEventListener('toggle', function () { st.adminAberto = d.open; });
        d.appendChild(el('summary', null, 'Acompanhamento do desafio (administradores)'));
        if (st.conta && st.conta.admin) d.appendChild(credenciais(st.conta));
        if (!st.admin.length) { d.appendChild(el('p', 'dsf-nota', 'Ninguém aceitou o desafio ainda.')); return d; }
        var tb = el('table', 'dsf-tab'), th = el('thead'), tr = el('tr'); ['BP', 'Nome', 'Carimbos', 'Situação', 'Ações'].forEach(function (x) { tr.appendChild(el('th', null, x)); }); th.appendChild(tr); tb.appendChild(th);
        var body = el('tbody');
        st.admin.forEach(function (p) {
            var r = el('tr'); r.appendChild(el('td', null, p.bp || '—')); r.appendChild(el('td', null, p.nome || '—')); r.appendChild(el('td', null, p.feitos + '/' + st.total));
            r.appendChild(el('td', null, !p.concluido_em ? 'Em andamento' : p.premio_em ? 'Acesso gerado' : p.aprov_status === 'aprovado' ? 'Aprovado · aguardando gerar' : p.aprov_status === 'recusado' ? 'Recusado' : p.aprov_status === 'pendente' ? 'Aguardando aprovação' : 'Completou · sem pedido'));
            var td = el('td', 'dsf-tab-ac');
            function bt(t, fn) { var b = el('button', 'dsf-btn dsf-btn--mini', t); b.type = 'button'; b.addEventListener('click', function () { fn(b); }); td.appendChild(b); }
            if (p.concluido_em) bt('Linha do tempo', function (b) { verLinha(p.bp, b); });
            if (ehDev() && p.concluido_em && !p.premio_em && p.aprov_status === 'pendente') { bt('Aprovar', function (b) { decidir(p.bp, true, b); }); bt('Recusar', function (b) { decidir(p.bp, false, b); }); }
            if (ehDev() && p.premio_em) bt('Nova senha', function (b) { novaSenha(p.bp, b); });
            r.appendChild(td); body.appendChild(r);
        });
        tb.appendChild(body); var w = el('div', 'dsf-tab-w'); w.appendChild(tb); d.appendChild(w);
        if (st.linha) {
            var lt = el('div', 'dsf-linha'); lt.appendChild(el('strong', null, 'Linha do tempo · BP ' + st.linha.bp));
            var ol = el('ol'); st.linha.itens.forEach(function (i) { var sec = i.segundos_desde_anterior; var li = el('li', sec !== null && sec < 15 ? 'dsf-rapido' : null, new Date(i.obtido_em).toLocaleString('pt-BR') + ' · ' + i.titulo + (sec !== null ? ' (+' + sec + ' s)' : '')); ol.appendChild(li); });
            lt.appendChild(ol); lt.appendChild(el('p', 'dsf-nota', 'Itens em destaque foram carimbados com menos de 15 segundos do anterior: confira antes de aprovar.')); d.appendChild(lt);
        }
        return d;
    }

    /* ---------- detecção do uso do portal (só no portal; o Portal Secreto não carimba) ---------- */
    var DETECTAR = !SECRETO;
    var NAVS = { sistemas: 'nav_sistemas', forms: 'nav_forms', fluxos: 'nav_fluxos', slides: 'nav_slides', sabre: 'nav_sabre', atestados: 'nav_atestados', telefones: 'nav_telefones', scripts: 'nav_scripts', tradutor: 'nav_tradutor', anotacoes: 'nav_anotacoes', feedback: 'nav_feedback' };
    function aba() { var p = document.querySelector('main .panel:not([hidden]), .panel:not([hidden])'); if (p && p.id) return p.id; var t = document.querySelector('.dock-tile[aria-selected="true"]'); return t ? t.getAttribute('data-tab') : ''; }
    var ultimaAba = '';
    function checarAba() { var a = aba(); if (!a || a === ultimaAba) return; ultimaAba = a; if (NAVS[a]) carimbar(NAVS[a]); }
    new MutationObserver(checarAba).observe(document.body, { attributes: true, attributeFilter: ['aria-selected', 'hidden'], subtree: true });
    window.addEventListener('hashchange', checarAba);

    document.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest || !st.participa) return;
        if (t.closest('.card--system a[href], .card--system [data-copy-link]') && t.closest('a[href]')) carimbar('abrir_sistema');
        if (t.closest('.card--form a[href]')) carimbar('abrir_form');
        if (t.closest('.card--slide a[href]')) carimbar('abrir_slide');
        if (t.closest('[data-copy-link]')) carimbar('copiar_link');
        if (t.closest('#scripts [data-copy-target], .script-card [data-copy-target]')) carimbar('copiar_script');
        if (t.closest('#btnCopiarFonetico')) carimbar('fonetico');
        if (t.closest('.ft-calc .ft-tecla')) carimbar('calculadora');
        if (t.closest('.ft-cal .ft-cal-dia')) carimbar('calendario');
        if (t.closest('#notasPipBtn, #notasPinBtn')) carimbar('janela');
    }, true);
    var SLUGS_FEEDBACK = /feedback|ideia|sugest|compartilh|erro|problema|melhoria|relat/i;
    document.addEventListener('portal:formEnviado', function (e) { var sl = e && e.detail && e.detail.slug; if (st.participa && sl && SLUGS_FEEDBACK.test(sl)) carimbar('ideia'); });
    document.addEventListener('click', function (e) { var t = e.target; if (st.participa && t && t.closest && t.closest('#telefones tbody tr:not([data-skel]) a, #telefones tbody tr:not([data-skel]) button, #telefones [data-copy-target], #telefones [data-copy-link]')) carimbar('telefone_uso'); }, true);
    document.addEventListener('submit', function (e) { if (e.target && e.target.classList && e.target.classList.contains('cr-form')) carimbar('alarme'); }, true);
    document.addEventListener('input', function (e) {
        var t = e.target; if (!t || !st.participa) return; var n = (t.value || '').trim().length;
        if (t.id === 'global-search' && n >= 2) carimbar('busca');
        if ((t.id === 'np-livre' || t.id === 'pp-livre') && n >= 3) carimbar('anotar');
        if (t.id === 'sbInput' && n >= 20) carimbar('sabre_colar');
    }, true);
    document.addEventListener('change', function (e) { if (e.target && e.target.id === 'fluxoTrat' && e.target.value && st.participa) carimbar('fluxo_resultado'); }, true);
    document.addEventListener('toggle', function (e) { if (e.target && e.target.matches && e.target.matches('details.flow-fc') && e.target.open && st.participa) carimbar('fluxograma'); }, true);
    var at = document.getElementById('atestados-app');
    if (at) new MutationObserver(function () { if (st.participa && at.querySelector('.at-res-topo')) carimbar('atestado'); }).observe(at, { childList: true, subtree: true });

    /* ---------- ciclo de vida ---------- */
    if (SECRETO) {
        /* o lounge.js entrega a sessão, o nome do agente e o ponto da tela onde o passaporte é desenhado */
        window.PortalDesafio = {
            configurar: function (o) {
                G.sb = o.sb; G.perfil = o.perfil || null; G.nivel = o.nivel || 0; G.leitura = !!o.leitura; G.hooks = o.hooks || {}; raiz = o.host;
                st = { carregado: false, erro: '', participa: false, total: CAT.length, carimbos: {}, concluido: false, premio: false, aprov: '', aprovObs: '', linha: null, participantes: 0, concluidos: 0, conta: null, admin: [], adminAberto: false, ocupado: false };
                fila = {}; desenhar(); carregar();
            },
            recarregar: carregar
        };
    } else {
        document.addEventListener('suporteLua:auth', function () { st.conta = null; st.admin = []; fila = {}; st.carregado = false; desenhar(); setTimeout(carregar, 300); });
        desenhar(); setTimeout(carregar, 800);
        window.PortalDesafio = {
            carimbar: carimbar, abrirLounge: abrirLounge, recarregar: carregar,
            /* leitura (só leitura) do passaporte, usada pelo Robô Lua para dar dicas só dos carimbos que faltam */
            estado: function () { return { carregado: !!st.carregado && !st.erro, participa: !!st.participa, concluido: !!st.concluido, total: st.total, carimbos: Object.assign({}, st.carimbos) }; }
        };
    }
})();
