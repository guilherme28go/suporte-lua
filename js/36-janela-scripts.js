/* Scripts na janela flutuante das anotações.
   Nem todo agente usa chat, então a aba "Scripts" da janela fica DESLIGADA até a pessoa ligá-la no painel de anotações
   (cartão "Janela flutuante"). A opção é guardada em PortalPrefs ('popScripts') e acompanha a conta.
   A lista vem dos próprios cartões da aba Scripts (oficiais, meus e de outros agentes), então os textos já saem
   com {AGENTE}, {PAX} e os campos das anotações preenchidos. */
(function () {
    'use strict';
    var P = window.PortalPrefs, painel = document.getElementById('anotacoes'), pop = document.getElementById('notasPop');
    var aba = document.getElementById('scripts'), pane = document.getElementById('pp-scripts');
    if (!P || !painel || !pop || !pane) return;
    var tabBtn = pop.querySelector('[data-pop-view="scripts"]');
    function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    function ic(nome) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ic ic--sm'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + nome); s.appendChild(u); return s; }
    function cfg() { var c = P.ler('popScripts', null); return { on: !!(c && c.on), so: !!(c && c.so) }; }
    function gravar(c) { P.salvar('popScripts', { on: !!c.on, so: !!c.so }); aplicar(); }

    /* ---- cartão de configuração no painel de anotações ---- */
    var card = el('section', 'notes-card ft-card jp-card'); card.setAttribute('aria-labelledby', 'jpTit');
    var h = el('h3', 'notes-title'); h.id = 'jpTit'; h.appendChild(ic('message-square-text')); h.appendChild(el('span', null, 'Janela flutuante')); card.appendChild(h);
    card.appendChild(el('p', 'cr-ajuda', 'Nem todo atendimento usa chat. Ligue a opção abaixo para ter a aba Scripts na janela flutuante (e no quadro fixo), com busca e botão de copiar.'));
    function opcao(id, txt, ajuda, fn) {
        var l = el('label', 'jp-op'), i = el('input'); i.type = 'checkbox'; i.id = id; l.appendChild(i);
        var s = el('span', null); s.appendChild(el('strong', null, txt)); if (ajuda) s.appendChild(el('small', null, ajuda)); l.appendChild(s);
        i.addEventListener('change', function () { fn(i.checked); }); card.appendChild(l); return i;
    }
    var cbOn = opcao('jpOn', 'Mostrar scripts na janela flutuante', 'Aparece uma aba com o ícone de mensagem.', function (v) { var c = cfg(); c.on = v; gravar(c); });
    var cbSo = opcao('jpSo', 'Só favoritos e meus scripts', 'Deixa a lista curta: esconde os scripts oficiais que não foram favoritados.', function (v) { var c = cfg(); c.so = v; gravar(c); });
    var antes = painel.querySelector('.ft-card'); if (antes && antes.parentNode) antes.parentNode.insertBefore(card, antes.nextSibling); else painel.appendChild(card);

    /* ---- aba na janela ---- */
    var busca = null, lista = null, vazio = null;
    function copiar(t, doc) {
        var d = doc || document, w = d.defaultView || window;
        function velho() { try { var a = d.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; d.body.appendChild(a); a.select(); var ok = d.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; } }
        try { if (w.navigator && w.navigator.clipboard && w.isSecureContext) return w.navigator.clipboard.writeText(t).then(function () { return true; }, function () { return velho(); }); } catch (e) { }
        return Promise.resolve(velho());
    }
    function cartoes() {
        var out = []; if (!aba) return out;
        aba.querySelectorAll('.script-card').forEach(function (c) {
            var tx = c.querySelector('.script-text'), h4 = c.querySelector('h4'); if (!tx || !h4 || !tx.id) return;
            var fav = !!c.querySelector('.sp-fav[aria-pressed="true"]'), ou = c.classList.contains('sp-outro'), meu = c.classList.contains('sp-meu') && !ou;
            out.push({ id: tx.id, t: h4.textContent.replace(/^\s*[\d•]+\.\s*/, '').trim(), fav: fav, meu: meu, outro: ou });
        });
        return out;
    }
    function montar() {
        pane.textContent = '';
        busca = el('input', 'login-input jp-busca'); busca.type = 'search'; busca.placeholder = 'Buscar script...'; busca.setAttribute('aria-label', 'Buscar script'); busca.autocomplete = 'off';
        lista = el('ul', 'jp-lista'); vazio = el('p', 'jp-vazio'); vazio.hidden = true;
        pane.appendChild(busca); pane.appendChild(lista); pane.appendChild(vazio);
        busca.addEventListener('input', filtrar);
    }
    function desenhar() {
        if (!lista) montar();
        var c = cfg(), todos = cartoes();
        if (c.so) todos = todos.filter(function (x) { return x.fav || x.meu; });
        todos.sort(function (a, b) { return (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.meu ? 1 : 0) - (a.meu ? 1 : 0); });
        lista.textContent = '';
        todos.forEach(function (x) {
            var li = el('li', 'jp-item'); li.dataset.t = x.t.toLowerCase();
            var tt = el('span', 'jp-t'); if (x.fav) { var st = ic('star'); st.classList.add('jp-star'); tt.appendChild(st); } tt.appendChild(document.createTextNode(x.t)); if (x.meu) tt.appendChild(el('small', null, 'meu')); else if (x.outro) tt.appendChild(el('small', null, 'de outro agente'));
            var b = el('button', 'btn btn--outline btn--sm jp-cp'); b.type = 'button'; b.appendChild(ic('copy')); b.setAttribute('aria-label', 'Copiar: ' + x.t); b.title = 'Copiar';
            b.addEventListener('click', function () {
                var tx = document.getElementById(x.id); if (!tx) return;
                copiar(tx.textContent, b.ownerDocument).then(function (ok) { b.classList.toggle('is-ok', ok); b.classList.toggle('is-erro', !ok); var u = b.querySelector('use'); if (u) u.setAttribute('href', ok ? '#i-check' : '#i-x'); setTimeout(function () { b.classList.remove('is-ok', 'is-erro'); if (u) u.setAttribute('href', '#i-copy'); }, 1400); });
            });
            li.appendChild(tt); li.appendChild(b); lista.appendChild(li);
        });
        vazio.textContent = c.so ? 'Nenhum favorito ou script seu ainda. Favorite com a estrela na aba Scripts.' : 'Nenhum script encontrado.';
        filtrar();
    }
    function filtrar() {
        if (!lista) return; var q = (busca.value || '').trim().toLowerCase(), n = 0;
        lista.querySelectorAll('.jp-item').forEach(function (li) { var ok = !q || li.dataset.t.indexOf(q) >= 0; li.hidden = !ok; if (ok) n++; });
        vazio.hidden = n > 0;
    }
    function aplicar() {
        var c = cfg(); cbOn.checked = c.on; cbSo.checked = c.so; cbSo.disabled = !c.on;
        if (tabBtn) tabBtn.hidden = !c.on;
        if (typeof window.__reaplicarPinNotas === 'function') window.__reaplicarPinNotas();
        if (c.on && !pane.hidden) desenhar();
    }
    new MutationObserver(function () { if (!pane.hidden && cfg().on) desenhar(); }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('suporteLua:auth', function () { setTimeout(aplicar, 120); });
    P.aoMudar(aplicar);
    aplicar();
})();
