(function () {
    'use strict';
    var painel = document.getElementById('anotacoes'),
        pop = document.getElementById('notasPop');
    if (!painel) return;

    function $(t, c, x) {
        var e = document.createElement(t);
        if (c) e.className = c;
        if (x != null) e.textContent = x;
        return e;
    }
    function ic(n, cls) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('class', cls || 'ic ic--sm');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        u.setAttribute('href', '#i-' + n);
        s.appendChild(u);
        return s;
    }
    function btn(txt, icone, fn, cls, rotulo) {
        var b = $('button', cls || 'btn btn--outline btn--sm');
        b.type = 'button';
        if (icone) b.appendChild(ic(icone));
        if (txt) b.appendChild($('span', null, txt));
        if (rotulo) {
            b.setAttribute('aria-label', rotulo);
            b.title = rotulo;
        }
        b.addEventListener('click', fn);
        return b;
    }
    function p2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function calcular(txt) {
        var s = String(txt)
            .replace(/\s+/g, '')
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/[−–]/g, '-')
            .replace(/\./g, function () {
                return '.';
            });
        if (!s) return { vazio: true };
        if (/[^0-9.,+\-*/()%]/.test(s)) return { erro: 'Use só números e + − × ÷ ( ) %' };
        var i = 0;
        function erro(m) {
            var e = new Error(m);
            e.msg = m;
            throw e;
        }
        function num() {
            var m = /^[0-9]*[.,]?[0-9]*/.exec(s.slice(i))[0];
            if (!m || m === '.' || m === ',') erro('Faltou um número');
            i += m.length;
            return parseFloat(m.replace(',', '.'));
        }
        function fator() {
            var c = s.charAt(i),
                r;
            if (c === '-') {
                i++;
                r = fator();
                return { v: -r.v, pct: r.pct };
            }
            if (c === '+') {
                i++;
                return fator();
            }
            if (c === '(') {
                i++;
                var v = soma();
                if (s.charAt(i) !== ')') erro('Faltou fechar o parêntese');
                i++;
                r = { v: v, pct: false };
            } else r = { v: num(), pct: false };
            if (s.charAt(i) === '%') {
                i++;
                r = { v: r.v / 100, pct: true, base: r.v };
            }
            return r;
        }
        function termo() {
            var a = fator();
            while (s.charAt(i) === '*' || s.charAt(i) === '/') {
                var op = s.charAt(i++),
                    b = fator();
                if (op === '/') {
                    if (b.v === 0) erro('Divisão por zero');
                    a = { v: a.v / b.v, pct: false };
                } else a = { v: a.v * b.v, pct: false };
            }
            return a;
        }
        function soma() {
            var a = termo().v,
                ini = true;
            while (s.charAt(i) === '+' || s.charAt(i) === '-') {
                var op = s.charAt(i++),
                    b = termo();
                var val = b.pct ? a * b.v : b.v;
                a = op === '+' ? a + val : a - val;
                ini = false;
            }
            return a;
        }
        try {
            var v = soma();
            if (i < s.length) erro('Expressão incompleta');
            if (!isFinite(v)) return { erro: 'Resultado inválido' };
            return { v: parseFloat(v.toPrecision(12)) };
        } catch (e) {
            return { erro: e.msg || 'Expressão inválida' };
        }
    }
    function fmtNum(v) {
        return v.toLocaleString('pt-BR', { maximumFractionDigits: 6 });
    }
    function montarCalc() {
        var raiz = $('div', 'ft-calc');
        var tela = $('input', 'login-input ft-calc-tela');
        tela.type = 'text';
        tela.autocomplete = 'off';
        tela.spellcheck = false;
        tela.inputMode = 'none';
        tela.placeholder = '0';
        tela.setAttribute('aria-label', 'Conta');
        var res = $('output', 'ft-calc-res', '');
        res.setAttribute('aria-live', 'polite');
        var ultimo = null;
        raiz.appendChild(tela);
        raiz.appendChild(res);
        function mostrar() {
            var r = calcular(tela.value);
            if (r.vazio) {
                res.textContent = ' ';
                ultimo = null;
            } else if (r.erro) {
                res.textContent = /[+\-*/×÷−(,.]$/.test(tela.value.trim()) ? ' ' : r.erro;
                ultimo = null;
            } else {
                ultimo = r.v;
                res.textContent = '= ' + fmtNum(r.v);
            }
            res.classList.toggle('is-erro', !!r.erro && res.textContent.trim() !== '');
        }
        function inserir(t) {
            var a = tela.selectionStart == null ? tela.value.length : tela.selectionStart,
                b = tela.selectionEnd == null ? a : tela.selectionEnd;
            tela.setRangeText(t, a, b, 'end');
            mostrar();
            try {
                tela.focus({ preventScroll: true });
            } catch (e) {}
        }
        function igual() {
            var r = calcular(tela.value);
            if (r.vazio) return;
            if (r.erro) {
                res.textContent = r.erro;
                return;
            }
            tela.value = String(r.v).replace('.', ',');
            mostrar();
        }
        tela.addEventListener('input', function () {
            tela.value = tela.value.replace(/[^0-9.,+\-*/()%×÷−\s]/g, '');
            mostrar();
        });
        tela.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                igual();
            } else if (e.key === 'Escape') {
                tela.value = '';
                mostrar();
            }
        });
        var teclas = [
            ['C', 'C'],
            ['(', '('],
            [')', ')'],
            ['⌫', 'DEL'],
            ['7'],
            ['8'],
            ['9'],
            ['÷'],
            ['4'],
            ['5'],
            ['6'],
            ['×'],
            ['1'],
            ['2'],
            ['3'],
            ['−'],
            ['0'],
            [','],
            ['%'],
            ['+']
        ];
        var gr = $('div', 'ft-calc-teclas');
        teclas.forEach(function (k) {
            var t = k[0],
                cod = k[1] || t,
                b = $(
                    'button',
                    'ft-tecla' + (/[÷×−+]/.test(t) ? ' is-op' : cod === 'C' || cod === 'DEL' ? ' is-ctl' : ''),
                    t
                );
            b.type = 'button';
            if (cod === 'DEL') b.setAttribute('aria-label', 'Apagar o último');
            if (cod === 'C') b.setAttribute('aria-label', 'Limpar tudo');
            b.addEventListener('click', function () {
                if (cod === 'C') {
                    tela.value = '';
                    mostrar();
                    try {
                        tela.focus({ preventScroll: true });
                    } catch (e) {}
                } else if (cod === 'DEL') {
                    var a = tela.selectionStart,
                        z = tela.selectionEnd;
                    if (a != null && a !== z) tela.setRangeText('', a, z, 'end');
                    else if (a != null && a > 0) tela.setRangeText('', a - 1, a, 'end');
                    mostrar();
                } else inserir(t);
            });
            gr.appendChild(b);
        });
        var eq = $('button', 'ft-tecla is-igual', '=');
        eq.type = 'button';
        eq.setAttribute('aria-label', 'Calcular');
        eq.addEventListener('click', igual);
        gr.appendChild(eq);
        raiz.appendChild(gr);

        return raiz;
    }

    var MESES = [
        'janeiro',
        'fevereiro',
        'março',
        'abril',
        'maio',
        'junho',
        'julho',
        'agosto',
        'setembro',
        'outubro',
        'novembro',
        'dezembro'
    ];
    var DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
    var DIAS_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    function dia(y, m, d) {
        return new Date(y, m, d, 12, 0, 0, 0);
    }
    function mesmo(a, b) {
        return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    }
    function longa(d) {
        return (
            DIAS[d.getDay()].replace(/^./, function (c) {
                return c.toUpperCase();
            }) +
            ', ' +
            d.getDate() +
            ' de ' +
            MESES[d.getMonth()] +
            ' de ' +
            d.getFullYear()
        );
    }

    function montarCal() {
        var hoje = new Date(),
            sel = dia(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()),
            vis = dia(sel.getFullYear(), sel.getMonth(), 1);
        var raiz = $('div', 'ft-cal');
        var topo = $('div', 'ft-cal-topo'),
            tit = $('strong', 'ft-cal-tit');
        tit.setAttribute('aria-live', 'polite');
        topo.appendChild(
            btn(
                '',
                'chevron-left',
                function () {
                    vis = dia(vis.getFullYear(), vis.getMonth() - 1, 1);
                    desenhar();
                },
                'btn btn--ghost btn--sm',
                'Mês anterior'
            )
        );
        topo.appendChild(tit);
        topo.appendChild(
            btn(
                '',
                'chevron-right',
                function () {
                    vis = dia(vis.getFullYear(), vis.getMonth() + 1, 1);
                    desenhar();
                },
                'btn btn--ghost btn--sm',
                'Próximo mês'
            )
        );
        topo.appendChild(
            btn(
                'Hoje',
                null,
                function () {
                    var h = new Date();
                    sel = dia(h.getFullYear(), h.getMonth(), h.getDate());
                    vis = dia(sel.getFullYear(), sel.getMonth(), 1);
                    desenhar();
                },
                'btn btn--outline btn--sm'
            )
        );
        raiz.appendChild(topo);
        var grade = $('div', 'ft-cal-grade');
        grade.setAttribute('role', 'grid');
        raiz.appendChild(grade);
        var info = $('p', 'ft-cal-info');
        info.setAttribute('aria-live', 'polite');
        raiz.appendChild(info);

        function desenhar() {
            tit.textContent =
                MESES[vis.getMonth()].replace(/^./, function (c) {
                    return c.toUpperCase();
                }) +
                ' de ' +
                vis.getFullYear();
            grade.textContent = '';
            DIAS_C.forEach(function (n) {
                var c = $('span', 'ft-cal-sem', n.charAt(0).toUpperCase() + n.slice(1));
                c.setAttribute('role', 'columnheader');
                grade.appendChild(c);
            });
            var ini = new Date(vis.getTime());
            ini.setDate(1 - vis.getDay());
            var h = new Date(),
                hj = dia(h.getFullYear(), h.getMonth(), h.getDate());
            for (var i = 0; i < 42; i++) {
                var d = new Date(ini.getTime());
                d.setDate(ini.getDate() + i);
                if (i >= 35 && d.getMonth() !== vis.getMonth()) break;
                var b = $(
                    'button',
                    'ft-cal-dia' +
                        (d.getMonth() !== vis.getMonth() ? ' is-fora' : '') +
                        (d.getDay() === 0 || d.getDay() === 6 ? ' is-fds' : '') +
                        (mesmo(d, hj) ? ' is-hoje' : '') +
                        (mesmo(d, sel) ? ' is-sel' : ''),
                    String(d.getDate())
                );
                b.type = 'button';
                b.setAttribute('aria-label', longa(d));
                if (mesmo(d, sel)) b.setAttribute('aria-pressed', 'true');
                (function (dd) {
                    b.addEventListener('click', function () {
                        sel = dd;
                        if (dd.getMonth() !== vis.getMonth()) vis = dia(dd.getFullYear(), dd.getMonth(), 1);
                        desenhar();
                    });
                })(d);
                grade.appendChild(b);
            }
            info.textContent = longa(sel);
        }
        desenhar();
        return raiz;
    }

    function lerDur(t) {
        t = String(t || '')
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '')
            .replace(/horas?/g, 'h')
            .replace(/minutos?|mins?/g, 'm');
        var m;
        if (!t) return null;
        if ((m = /^(\d{1,3}):([0-5]?\d)$/.exec(t))) return +m[1] * 60 + +m[2];
        if ((m = /^(\d{1,3})h([0-5]?\d)m?$/.exec(t))) return +m[1] * 60 + +m[2];
        if ((m = /^(\d+(?:[.,]\d+)?)h$/.exec(t))) return Math.round(parseFloat(m[1].replace(',', '.')) * 60);
        if ((m = /^(\d+(?:[.,]\d+)?)m$/.exec(t))) return Math.round(parseFloat(m[1].replace(',', '.')));
        if ((m = /^(\d+(?:[.,]\d+)?)$/.exec(t))) return Math.round(parseFloat(m[1].replace(',', '.')) * 60);
        return null;
    }
    function minDe(v) {
        var m = /^(\d{1,2}):(\d{2})$/.exec(v || '');
        return m ? +m[1] * 60 + +m[2] : null;
    }
    function montarHoras() {
        var raiz = $('div', 'ft-horas'),
            uid = Math.random().toString(36).slice(2, 6);
        var inE = $('input', 'login-input'),
            inL = $('input', 'login-input'),
            res = $('output', 'ft-horas-res', '');
        res.setAttribute('aria-live', 'polite');
        inE.type = 'time';
        inE.id = 'ftHe' + uid;
        inL.type = 'text';
        inL.id = 'ftHl' + uid;
        inL.placeholder = 'Ex.: 6h20 ou 8';
        inL.autocomplete = 'off';
        inL.inputMode = 'text';
        var l1 = $('label', null, 'Horário de entrada'),
            l2 = $('label', null, 'Horas de log (quanto tempo deve trabalhar)');
        l1.htmlFor = inE.id;
        l2.htmlFor = inL.id;
        raiz.appendChild(l1);
        raiz.appendChild(inE);
        raiz.appendChild(l2);
        raiz.appendChild(inL);
        raiz.appendChild(res);
        function calc() {
            var e = minDe(inE.value),
                d = lerDur(inL.value);
            res.classList.remove('is-erro');
            if (e == null || !inL.value.trim()) {
                res.textContent = '';
                return;
            }
            if (d == null) {
                res.textContent = 'Digite as horas assim: 6h20, 6:20 ou 8.';
                res.classList.add('is-erro');
                return;
            }
            var t = e + d,
                dias = Math.floor(t / 1440),
                r = t % 1440;
            res.textContent =
                'Saída às ' +
                p2(Math.floor(r / 60)) +
                ':' +
                p2(r % 60) +
                (dias === 1 ? ' (dia seguinte)' : dias > 1 ? ' (' + dias + ' dias depois)' : '');
        }
        inE.addEventListener('input', calc);
        inL.addEventListener('input', calc);
        return raiz;
    }

    var painel0 = painel,
        ancora = painel.querySelector('.notes-grid');
    function cartao(id, titulo, icone, ajuda, conteudo) {
        var c = $('section', 'notes-card ft-card');
        c.setAttribute('aria-labelledby', id);
        c.dataset.ft = id.replace('ftTit-', '');
        var h = $('h3', 'notes-title');
        h.id = id;
        h.appendChild(ic(icone, 'ic'));
        h.appendChild($('span', null, titulo));
        c.appendChild(h);
        if (ajuda) c.appendChild($('p', 'cr-ajuda', ajuda));
        var bl = $('div', 'ft-bloco');
        bl.appendChild(conteudo);
        c.appendChild(bl);
        if (ancora && ancora.parentNode) {
            ancora.parentNode.insertBefore(c, ultimoCartao ? ultimoCartao.nextSibling : ancora.nextSibling);
        } else painel0.appendChild(c);
        ultimoCartao = c;
        return c;
    }
    var ultimoCartao = null;
    cartao('ftTit-calc', 'Calculadora', 'calculator', null, montarCalc());
    cartao('ftTit-cal', 'Calendário', 'calendar-days', null, montarCal());
    cartao(
        'ftTit-horas',
        'Horas',
        'clock',
        'Informe o horário de entrada e quantas horas de log você precisa cumprir: o portal mostra a hora de sair.',
        montarHoras()
    );

    var cron = window.PortalCronometro && window.PortalCronometro.card,
        viajantes = [];
    function viajante(view, card, pane) {
        if (!card || !pane || !card.parentNode) return;
        var marca = document.createComment(view);
        card.parentNode.insertBefore(marca, card);
        viajantes.push({ view: view, card: card, pane: pane, marca: marca });
    }
    var paneCalc = document.getElementById('pp-calc'),
        paneCal = document.getElementById('pp-cal'),
        paneHoras = document.getElementById('pp-horas'),
        paneTimer = document.getElementById('pp-timer');
    if (paneCalc) {
        var cc = montarCalc();
        cc.classList.add('ft--mini');
        paneCalc.appendChild(cc);
    }
    if (paneCal) {
        var cl = montarCal();
        cl.classList.add('ft--mini');
        paneCal.appendChild(cl);
    }
    if (paneHoras) {
        var ch = montarHoras();
        ch.classList.add('ft--mini');
        paneHoras.appendChild(ch);
    }

    viajante('timer', cron, paneTimer);
    window.PortalFerramentas = {
        viajante: viajante,
        sync: function (view, popAberto) {
            viajantes.forEach(function (v) {
                if (!v.marca.parentNode) return;
                var quer = !!(popAberto && view === v.view);
                if (quer && v.card.parentNode !== v.pane) v.pane.appendChild(v.card);
                else if (!quer && v.card.parentNode === v.pane)
                    v.marca.parentNode.insertBefore(v.card, v.marca.nextSibling);
            });
        }
    };
    if (typeof window.__reaplicarPinNotas === 'function') window.__reaplicarPinNotas();
})();
