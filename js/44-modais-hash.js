(function () {
    'use strict';
    var JANELAS =
        '.ger-modal, .fb-overlay, .share-overlay, .pf-overlay, .dlg-fundo, .pd-fundo, #pfVis, .msg-janela-fundo, .msg-zoom, #loungeOverlay, [role="dialog"][aria-modal="true"]';
    var FORA = '.rb-painel, .rb-fab, .notes-pop';

    var ABRIR = {
        loginoverlay: function () {
            return clicar('[data-login-open]');
        },
        authoverlay: function () {
            return clicar('[data-login-open]');
        },
        senhaoverlay: function () {
            return clicar('[data-senha-open]');
        },
        fboverlay1: function () {
            if (typeof window.fbShow === 'function') {
                window.fbShow('fbOverlay1');
                return true;
            }
            return false;
        }
    };
    var base = null,
        ultimo = '';

    function clicar(sel) {
        var b = document.querySelector(sel);
        if (!b) return false;
        b.click();
        return true;
    }
    function slug(t) {
        return String(t || '')
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 50);
    }
    function visivel(n) {
        if (!n.isConnected || n.hidden || n.closest('[hidden]')) return false;
        var cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        return n.getClientRects().length > 0;
    }
    function titulo(n) {
        var l = n.getAttribute('aria-labelledby'),
            t = l && document.getElementById(l.split(' ')[0]);
        if (!t) t = n.querySelector('h1, h2, h3, h4, .dlg-tit, .ger-tit, strong');
        return (t && t.textContent) || n.getAttribute('aria-label') || '';
    }
    function nomeDe(n) {
        return n.getAttribute('data-modal')
            ? slug(n.getAttribute('data-modal'))
            : n.id
              ? n.id.toLowerCase()
              : slug(titulo(n)) || 'janela';
    }
    function todas() {
        return [].filter.call(document.querySelectorAll(JANELAS), function (n) {
            return !n.closest(FORA) || n.matches('.rb-modal');
        });
    }
    function abertas() {
        return todas().filter(visivel);
    }
    function hashDe(n) {
        return 'modal-' + nomeDe(n);
    }

    function atual() {
        return (location.hash || '').replace(/^#/, '');
    }
    function trocarHash(h) {
        try {
            history.replaceState(history.state, '', location.pathname + location.search + (h ? '#' + h : ''));
        } catch (e) {}
    }
    function sincronizar() {
        var a = abertas(),
            topo = a[a.length - 1],
            h = topo ? hashDe(topo) : '';
        if (h === ultimo) return;
        if (h) {
            if (base === null) base = atual();
            trocarHash(h);
        } else if (base !== null) {
            var volta = base;
            base = null;
            if (nomeDoHash(volta) && achar(nomeDoHash(volta))) volta = '';
            trocarHash(volta || (typeof currentTab !== 'undefined' && currentTab ? currentTab : ''));
        }
        ultimo = h;
    }

    function nomeDoHash(h) {
        try {
            h = decodeURIComponent(h);
        } catch (e) {}
        h = h
            .replace(/^#/, '')
            .replace(/^\/+/, '')
            .replace(/^(?:modal|janela|m)[-\/:]/i, '')
            .toLowerCase()
            .trim();
        return /^[a-z0-9][a-z0-9_-]{1,60}$/.test(h) ? h : '';
    }
    function achar(nome) {
        var l = todas();
        for (var i = 0; i < l.length; i++)
            if (nomeDe(l[i]) === nome || (l[i].id && l[i].id.toLowerCase() === nome)) return l[i];
        var e = document.getElementById(nome);
        if (e && e.matches(JANELAS)) return e;
        var ids = [].slice.call(document.querySelectorAll('[id]')).filter(function (x) {
            return x.id.toLowerCase() === nome && x.matches(JANELAS);
        });
        return ids[0] || null;
    }
    function abrir(nome) {
        if (!nome) return false;
        var n = achar(nome);
        if (n && visivel(n)) return true;
        var f = ABRIR[nome];
        if (f && f()) return true;
        return false;
    }
    function porHash() {
        var h = atual();
        if (!h || h === ultimo) return;
        var nome = nomeDoHash(h);
        if (nome && achar(nome)) {
            abrir(nome);
            return;
        }
        if (/^modal[-\/]/i.test(h) && ABRIR[nome]) abrir(nome);
    }

    document.addEventListener(
        'click',
        function (ev) {
            var a = ev.target && ev.target.closest && ev.target.closest('a[href^="#"]');
            if (!a) return;
            var nome = nomeDoHash(a.getAttribute('href'));
            if (!nome) return;
            if (document.getElementById(nome) && !achar(nome)) return;
            if (achar(nome) || ABRIR[nome]) {
                if (abrir(nome)) ev.preventDefault();
            }
        },
        false
    );

    var agenda = 0;
    new MutationObserver(function () {
        if (!agenda)
            agenda = requestAnimationFrame(function () {
                agenda = 0;
                sincronizar();
            });
    }).observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['hidden', 'class', 'style', 'open']
    });
    window.addEventListener('hashchange', porHash);
    window.addEventListener('load', function () {
        setTimeout(function () {
            porHash();
            sincronizar();
        }, 900);
    });
    window.PortalModais = {
        lista: function () {
            return todas().map(function (n) {
                return {
                    hash: '#' + hashDe(n),
                    id: n.id || '',
                    titulo: String(titulo(n)).replace(/\s+/g, ' ').trim().slice(0, 60),
                    aberta: visivel(n)
                };
            });
        },
        abrir: function (h) {
            return abrir(nomeDoHash(h));
        }
    };
})();
