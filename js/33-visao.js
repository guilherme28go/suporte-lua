(function () {
    'use strict';
    var V = window.suporteLuaVisao;
    if (!V) return;
    var NS = 'http://www.w3.org/2000/svg',
        host = null,
        aberto = false;
    var OPC = [
        [
            'normal',
            'Normal',
            'Tudo como administrador',
            'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z|M12 9a3 3 0 100 6 3 3 0 000-6z'
        ],
        [
            'agente',
            'Visão de agente',
            'Exatamente como o agente vê',
            'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2|M9 11a4 4 0 100-8 4 4 0 000 8z|M22 21v-2a4 4 0 00-3-3.9|M16 3.1a4 4 0 010 7.8'
        ],
        [
            'sem-edicao',
            'Sem edições',
            'Esconde os controles de edição',
            'M12 20h9|M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z|M3 3l18 18'
        ]
    ];
    function ic(paths) {
        var s = document.createElementNS(NS, 'svg');
        s.setAttribute('viewBox', '0 0 24 24');
        s.setAttribute('class', 'vz-ic');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('fill', 'none');
        s.setAttribute('stroke', 'currentColor');
        s.setAttribute('stroke-width', '2');
        s.setAttribute('stroke-linecap', 'round');
        s.setAttribute('stroke-linejoin', 'round');
        paths.split('|').forEach(function (d) {
            var p = document.createElementNS(NS, 'path');
            p.setAttribute('d', d);
            s.appendChild(p);
        });
        return s;
    }
    function el(t, c, x) {
        var n = document.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    function atual() {
        return (
            OPC.filter(function (o) {
                return o[0] === V.get();
            })[0] || OPC[0]
        );
    }

    function desenhar() {
        var papel = V.real();
        if (!papel || V.get() !== 'agente') {
            if (host) {
                host.remove();
                host = null;
            }
            aberto = false;
            return;
        }
        if (!host) {
            host = el('div', 'vz');
            document.body.appendChild(host);
        }
        host.textContent = '';
        var a = atual();
        host.setAttribute('data-visao', a[0]);
        var b = el('button', 'vz-btn');
        b.type = 'button';
        b.setAttribute('aria-expanded', aberto ? 'true' : 'false');
        b.setAttribute('aria-haspopup', 'true');
        b.appendChild(ic(a[3]));
        b.appendChild(el('span', null, a[0] === 'normal' ? 'Visão' : a[1]));
        b.addEventListener('click', function () {
            aberto = !aberto;
            desenhar();
        });
        host.appendChild(b);
        if (!aberto) return;
        var m = el('div', 'vz-menu');
        m.setAttribute('role', 'menu');
        m.appendChild(el('p', 'vz-tit', 'Como você quer ver o portal?'));
        OPC.forEach(function (o) {
            var i = el('button', 'vz-opc' + (o[0] === a[0] ? ' is-on' : ''));
            i.type = 'button';
            i.setAttribute('role', 'menuitemradio');
            i.setAttribute('aria-checked', o[0] === a[0] ? 'true' : 'false');
            i.appendChild(ic(o[3]));
            var t = el('span', 'vz-txt');
            t.appendChild(el('strong', null, o[1]));
            t.appendChild(el('small', null, o[2]));
            i.appendChild(t);
            i.addEventListener('click', function () {
                aberto = false;
                V.set(o[0]);
                desenhar();
            });
            m.appendChild(i);
        });
        host.appendChild(m);
    }

    function limparGer() {
        var g = document.getElementById('gerencia');
        if (!g) return;
        var sem = !!window.suporteLuaSemEdicao;
        g.querySelectorAll('button, form').forEach(function (n) {
            var t = n.tagName === 'FORM' ? (n.classList.contains('gp-add') ? 'x' : '') : n.textContent.trim();
            if (!t) return;
            var alvo = n.tagName === 'FORM' ? n : /^(Adicionar link|Editar atalhos|Adicionar)$/.test(t) ? n : null;
            if (!alvo) return;
            if (alvo.tagName === 'BUTTON' && alvo.type === 'submit') alvo = alvo.closest('form') || alvo;
            alvo.classList.toggle('vz-oculto', sem);
        });
    }
    var obs = null,
        gerEl = document.getElementById('gerencia');
    if (gerEl && window.MutationObserver) {
        obs = new MutationObserver(function () {
            obs.disconnect();
            limparGer();
            obs.observe(gerEl, { childList: true, subtree: true });
        });
        obs.observe(gerEl, { childList: true, subtree: true });
    }
    document.addEventListener('suporteLua:auth', function () {
        setTimeout(limparGer, 30);
    });

    function opcoes(host) {
        if (!V.real()) return;
        var a = atual(),
            g = el('div', 'vz-lista');
        g.setAttribute('role', 'radiogroup');
        g.setAttribute('aria-label', 'Como você quer ver o portal');
        OPC.forEach(function (o) {
            var i = el('button', 'vz-opc' + (o[0] === a[0] ? ' is-on' : ''));
            i.type = 'button';
            i.setAttribute('role', 'radio');
            i.setAttribute('aria-checked', o[0] === a[0] ? 'true' : 'false');
            i.appendChild(ic(o[3]));
            var t = el('span', 'vz-txt');
            t.appendChild(el('strong', null, o[1]));
            t.appendChild(el('small', null, o[2]));
            i.appendChild(t);
            i.addEventListener('click', function () {
                V.set(o[0]);
            });
            g.appendChild(i);
        });
        host.appendChild(g);
    }
    window.suporteLuaVisaoUI = { opcoes: opcoes };
    document.addEventListener('click', function (e) {
        if (aberto && host && e.composedPath().indexOf(host) < 0) {
            aberto = false;
            desenhar();
        }
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && aberto) {
            aberto = false;
            desenhar();
        }
    });
    document.addEventListener('suporteLua:auth', desenhar);
    desenhar();
})();
