(function () {
    'use strict';
    var FUNDOS =
        '.ger-modal, .fb-overlay, .share-overlay, .pf-overlay, .dlg-fundo, .pd-fundo, #pfVis, .msg-janela-fundo, .msg-zoom';
    var JA_TEM_X =
        '[data-mx-x], .dlg-x, .ger-ico-btn[aria-label="Fechar"], [data-auth-close], [data-login-close], [data-senha-close], [data-acessos-close], [aria-label^="Fechar"], [title^="Fechar"]';

    var PROPRIAS = '#loungeOverlay, .dsf-final, [data-sem-mx]';
    function liberar() {
        if (!document.querySelector('.dlg-fundo, #loungeOverlay:not([hidden])'))
            document.documentElement.classList.remove('dlg-aberto', 'lounge-aberto');
    }
    function bloquear(e) {
        var t = e.target;
        if (!t || t.nodeType !== 1 || !t.matches) return;
        if (t.matches(FUNDOS) || (t.parentNode && t.parentNode.id === 'msgJanelas' && !t.matches('.msg-janela'))) {
            e.stopImmediatePropagation();
            if (e.cancelable) e.preventDefault();
        }
    }
    ['mousedown', 'mouseup', 'click', 'pointerdown', 'touchstart'].forEach(function (ev) {
        document.addEventListener(ev, bloquear, true);
    });

    function icone() {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
            u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        s.setAttribute('class', 'ic');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        u.setAttribute('href', '#i-x');
        s.appendChild(u);
        return s;
    }
    function fechador(janela, caixa) {
        var alvo = caixa.querySelector(
            '[data-auth-close],[data-login-close],[data-senha-close],[data-acessos-close],[data-fb-close],[data-fechar]'
        );
        if (!alvo)
            alvo = [].slice.call(caixa.querySelectorAll('button')).filter(function (b) {
                return /^\s*(fechar|cancelar|voltar|entendi|ok|dispensar)\s*$/i.test(b.textContent);
            })[0];
        return function () {
            if (alvo && caixa.contains(alvo)) {
                alvo.click();
                return;
            }
            var raiz = janela.closest(FUNDOS) || janela;
            if (
                raiz.hasAttribute('hidden') === false &&
                'hidden' in raiz &&
                raiz.id &&
                !/^(pfVis|cmModal|gerModal)$/.test(raiz.id)
            )
                raiz.hidden = true;
            else raiz.remove();
            liberar();
        };
    }
    function tratar(j) {
        if (j.getAttribute('data-mx')) return;
        if (j.closest('.dlg-fundo, .pd-fundo, dialog')) return;
        var caixa = j.matches(FUNDOS) || j.matches('.share-overlay') ? j.firstElementChild : j;
        if (!caixa) return;
        j.setAttribute('data-mx', '1');
        if (j.matches(PROPRIAS) || caixa.querySelector(JA_TEM_X + ', [class*="fechar"], [class*="close"]')) return;
        var x = document.createElement('button');
        x.type = 'button';
        x.className = 'mx-x';
        x.setAttribute('data-mx-x', '1');
        x.setAttribute('aria-label', 'Fechar');
        x.title = 'Fechar';
        x.appendChild(icone());
        x.addEventListener('click', fechador(j, caixa));
        caixa.classList.add('mx-caixa');
        caixa.insertBefore(x, caixa.firstChild);
    }

    var ABERTAS =
        '.ger-modal, .fb-overlay, .share-overlay, .pf-overlay, .dlg-fundo, #pfVis, .msg-janela-fundo, .msg-zoom, .dsf-final, #loungeOverlay, .rb-modal--tela';

    function aberta(n) {
        if (!n.isConnected || n.hidden || n.closest('[hidden]')) return false;
        var cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        return n.getClientRects().length > 0;
    }
    function sincronizar() {
        var abertas = [].filter.call(document.querySelectorAll(ABERTAS), aberta);
        var filhos = [].slice.call(document.body.children),
            ligar = abertas.length > 0;
        filhos.forEach(function (c) {
            var tem = abertas.some(function (a) {
                return c === a || c.contains(a);
            });
            var ignora =
                /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(c.tagName) ||
                c.matches('.pn-toast, .dsf-toast, .dsf-pop, svg');
            if (ligar && !tem && !ignora) {
                if (!c.hasAttribute('inert')) {
                    c.setAttribute('inert', '');
                    c.setAttribute('data-mx-inert', '1');
                }
            } else if (c.getAttribute('data-mx-inert')) {
                c.removeAttribute('inert');
                c.removeAttribute('data-mx-inert');
            }
        });
        document.documentElement.classList.toggle('mx-travado', ligar);
    }
    function varrer() {
        sincronizar();
        [].forEach.call(document.querySelectorAll('[role="dialog"][aria-modal="true"]'), tratar);
    }
    var agenda = 0;
    new MutationObserver(function () {
        if (!agenda)
            agenda = requestAnimationFrame(function () {
                agenda = 0;
                varrer();
            });
    }).observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['hidden']
    });
    varrer();

    ['pointerdown', 'keydown', 'focusin', 'wheel', 'touchstart'].forEach(function (ev) {
        document.addEventListener(
            ev,
            function () {
                if (
                    document.querySelector('[data-mx-inert]') ||
                    document.documentElement.classList.contains('mx-travado')
                )
                    sincronizar();
                if (!document.querySelector(ABERTAS)) document.body.classList.remove('pf-vis-aberto');
            },
            true
        );
    });
    window.addEventListener('pageshow', sincronizar);
})();
