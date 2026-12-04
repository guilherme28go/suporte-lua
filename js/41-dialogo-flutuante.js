/* Confirmações e avisos dentro da janela flutuante das anotações.
   Quando a ação nasce na janela flutuante (ou no popup fixado), a pergunta ("Salvar na planilha?", "Excluir script?", etc.) e os avisos aparecem DENTRO dela,
   não no portal. Se a ação veio do painel de anotações ou de outra parte do portal, tudo continua como antes (janela do portal). */
(function () {
    'use strict';
    function el(d, t, c, x) { var n = d.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    /* o popup pode estar no documento do portal ou DENTRO da janela flutuante (outro documento): procura nos dois */
    function pop() {
        try { var w = window.documentPictureInPicture && window.documentPictureInPicture.window, p = w && w.document.getElementById('notasPop'); if (p) return p; } catch (e) { /* ignora */ }
        return document.getElementById('notasPop');
    }
    /* devolve o popup se a ação veio dele (ou se a janela flutuante é onde o agente está) */
    function dentro(origem) {
        var p = pop(); if (!p || p.hidden || !p.isConnected) return null;
        var d = p.ownerDocument, alvo = origem || d.activeElement, naPip = d !== document, veio = false;
        if (alvo && alvo.nodeType === 1 && p.contains(alvo)) veio = true;
        /* janela flutuante de verdade: vale se ela está em foco OU se o portal não está (o agente está trabalhando nela) */
        if (!veio && naPip) { try { veio = d.hasFocus() || !document.hasFocus(); } catch (e) { /* ignora */ } }
        if (!veio) return null;
        /* no modo discreto (tirinha) a caixa não cabe: abre a janela por inteiro antes */
        if (p.classList.contains('is-min')) { if (naPip && window.__pipExpandir) window.__pipExpandir(); else return null; }
        return p;
    }
    var atual = null;
    function fechar() { if (atual) { var a = atual; atual = null; a.fundo.remove(); a.doc.removeEventListener('keydown', a.tecla, true); if (a.aoFechar) a.aoFechar(); } }
    /* abre uma caixa dentro do popup; devolve { fechar } ou null se não há popup (aí quem chamou usa o modal do portal) */
    function abrir(titulo, corpo, origem, aoFechar) {
        var p = dentro(origem); if (!p) return null; fechar();
        var d = p.ownerDocument, fundo = el(d, 'div', 'pd-fundo'), caixa = el(d, 'div', 'pd-caixa');
        fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true'); fundo.setAttribute('aria-label', titulo);
        var cab = el(d, 'div', 'pd-cab'), xx = el(d, 'button', 'pd-x', '×'); xx.type = 'button'; xx.setAttribute('aria-label', 'Fechar'); xx.title = 'Fechar'; xx.addEventListener('click', function () { fechar(); });
        cab.appendChild(el(d, 'h4', 'pd-titulo', titulo)); cab.appendChild(xx); caixa.appendChild(cab); caixa.appendChild(corpo);
        /* o fundo escuro não fecha a caixa */
        ['mousedown', 'click'].forEach(function (ev) { fundo.addEventListener(ev, function (e) { if (e.target === fundo) { e.preventDefault(); e.stopPropagation(); } }); }); fundo.appendChild(caixa);
        var tecla = function (e) { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } };
        d.addEventListener('keydown', tecla, true); atual = { fundo: fundo, doc: d, tecla: tecla, aoFechar: aoFechar };
        p.appendChild(fundo);
        var f = caixa.querySelector('button.btn--primary, button.pd-ok') || caixa.querySelector('button'); if (f) f.focus();
        return { fechar: fechar };
    }
    /* Promise<boolean>; sem popup usa a pergunta do navegador, como antes */
    function confirmar(texto, origem, opc) {
        opc = opc || {};
        return new Promise(function (resolve) {
            var p = dentro(origem);
            if (!p) { resolve(window.PortalDialogo ? window.PortalDialogo.confirmar(texto, opc) : false); return; }
            var d = p.ownerDocument, corpo = el(d, 'div', 'pd-corpo'), feito = false;
            String(texto).split(/\n+/).forEach(function (l) { if (l.trim()) corpo.appendChild(el(d, 'p', 'pd-texto', l)); });
            var ac = el(d, 'div', 'pd-acoes');
            function fim(v) { if (feito) return; feito = true; fechar(); resolve(v); }
            var ok = el(d, 'button', 'btn btn--sm ' + (opc.perigo ? 'btn--danger pd-ok' : 'btn--primary'), opc.ok || 'Confirmar'); ok.type = 'button'; ok.addEventListener('click', function () { fim(true); });
            var no = el(d, 'button', 'btn btn--ghost btn--sm', opc.cancelar || 'Cancelar'); no.type = 'button'; no.addEventListener('click', function () { fim(false); });
            ac.appendChild(ok); ac.appendChild(no); corpo.appendChild(ac);
            if (!abrir(opc.titulo || 'Confirmar', corpo, origem, function () { fim(false); })) resolve(window.PortalDialogo ? window.PortalDialogo.confirmar(texto, opc) : false);
        });
    }
    /* aviso rápido dentro do popup (se a ação veio dele); senão devolve false e quem chamou mostra no portal */
    var toastT = null;
    function toast(txt, erro, origem) {
        var p = dentro(origem); if (!p) return false;
        var d = p.ownerDocument, t = p.querySelector('.pd-toast'); if (!t) { t = el(d, 'div', 'pd-toast'); t.setAttribute('role', 'status'); p.appendChild(t); }
        t.textContent = txt; t.classList.toggle('is-erro', !!erro); t.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('is-on'); }, 3800); return true;
    }
    window.PortalPopDialogo = { dentro: dentro, abrir: abrir, confirmar: confirmar, toast: toast, fechar: fechar };
})();
