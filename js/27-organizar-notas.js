(function () {
    'use strict';
    var painel = document.getElementById('anotacoes');
    if (!painel) return;
    var KEY = 'suporteLuaNotasAba';
    function $(t, c, x) {
        var e = document.createElement(t);
        if (c) e.className = c;
        if (x != null) e.textContent = x;
        return e;
    }
    function ic(n) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('class', 'ic ic--sm');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        u.setAttribute('href', '#i-' + n);
        s.appendChild(u);
        return s;
    }
    var ws = painel.querySelector('.ws-wrap'),
        grade = painel.querySelector('.notes-grid'),
        atalho = painel.querySelector('.notes-atalho');
    var cartoes = {};
    function atualizarCartoes() {
        painel.querySelectorAll('[data-ft]').forEach(function (c) {
            cartoes[c.dataset.ft] = c;
        });
    }
    atualizarCartoes();
    function disponivel(k) {
        var c = cartoes[k];
        return k === 'notas' || k === 'alarme' || (!!c && c.dataset.indisp !== '1');
    }
    var cron = window.PortalCronometro && window.PortalCronometro.card;
    if (!grade) return;

    if (atalho && atalho.parentNode) {
        var det = $('details', 'notes-dicas'),
            sum = $('summary', null, 'Dica: atalho do teclado para a janela flutuante');
        det.appendChild(sum);
        atalho.parentNode.insertBefore(det, atalho);
        det.appendChild(atalho);
    }

    var ABAS = [
        ['notas', 'Anotações', 'notebook-pen'],
        ['calc', 'Calculadora', 'calculator'],
        ['cal', 'Calendário', 'calendar-days'],
        ['horas', 'Horas', 'clock'],
        ['planilha', 'Planilha', 'file-spreadsheet'],
        ['alarme', 'Alarme', 'alarm-clock']
    ];
    var aba = 'notas';
    try {
        var s = localStorage.getItem(KEY);
        if (
            ABAS.some(function (a) {
                return a[0] === s;
            })
        )
            aba = s;
    } catch (e) {}
    var barra = $('div', 'np-abas-nav');
    barra.setAttribute('role', 'group');
    barra.setAttribute('aria-label', 'Seções do painel de anotações');
    var botoes = {};
    ABAS.forEach(function (a) {
        var b = $('button', 'np-aba-b');
        b.type = 'button';
        b.appendChild(ic(a[2]));
        b.appendChild($('span', null, a[1]));
        b.addEventListener('click', function () {
            mostrar(a[0]);
        });
        botoes[a[0]] = b;
        barra.appendChild(b);
    });
    var ancora = ws || grade;
    ancora.parentNode.insertBefore(barra, ancora);
    var aviso = $(
        'p',
        'ft-vazio',
        'Esta aba está aberta na janela flutuante. Troque de aba lá (ou feche a janela) para trazê-la de volta aqui.'
    );
    aviso.hidden = true;
    barra.parentNode.insertBefore(aviso, barra.nextSibling);

    function aqui(n) {
        return n && painel.contains(n);
    }
    function mostrar(a) {
        atualizarCartoes();
        aba = a;
        try {
            localStorage.setItem(KEY, a);
        } catch (e) {}
        var ef = disponivel(a) ? a : 'notas';
        ABAS.forEach(function (x) {
            botoes[x[0]].hidden = !disponivel(x[0]);
            botoes[x[0]].setAttribute('aria-pressed', String(x[0] === ef));
        });
        if (ws) ws.hidden = ef !== 'notas';
        grade.hidden = ef !== 'notas';
        var fora = false;
        Object.keys(cartoes).forEach(function (k) {
            var c = cartoes[k];
            if (!aqui(c)) {
                c.hidden = false;
                if (ef === k) fora = true;
            } else c.hidden = ef !== k || c.dataset.indisp === '1';
        });
        if (cron) {
            if (!aqui(cron)) {
                cron.hidden = false;
                if (ef === 'alarme') fora = true;
            } else cron.hidden = ef !== 'alarme';
        }
        aviso.hidden = !fora;
    }
    mostrar(aba);
    document.addEventListener('notas:abasmudou', function () {
        mostrar(aba);
    });

    if (window.PortalFerramentas && window.PortalFerramentas.sync) {
        var orig = window.PortalFerramentas.sync;
        window.PortalFerramentas.sync = function (v, o) {
            orig(v, o);
            mostrar(aba);
        };
    }

    document.addEventListener(
        'click',
        function (e) {
            if (e.target.closest && e.target.closest('.cr-chip-fixo')) mostrar('alarme');
        },
        true
    );
})();
