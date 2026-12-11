(function () {
    'use strict';
    var P = window.PortalPrefs,
        painel = document.getElementById('anotacoes'),
        pop = document.getElementById('notasPop');
    var aba = document.getElementById('scripts'),
        pane = document.getElementById('pp-scripts');
    if (!P || !painel || !pop || !pane) return;
    function el(t, c, x) {
        var n = document.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    function ic(nome) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('class', 'ic ic--sm');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        u.setAttribute('href', '#i-' + nome);
        s.appendChild(u);
        return s;
    }
    function cfg() {
        var c = P.ler('popScripts', null);
        return { on: !!(c && c.on), so: !!(c && c.so) };
    }
    function gravar(c) {
        P.salvar('popScripts', { on: !!c.on, so: !!c.so });
        aplicar();
    }

    var cfgPane = document.getElementById('pp-cfg'),
        cfgBtn = pop.querySelector('[data-pop-view="cfg"]');
    var ABAS = [
        ['livre', 'Bloco de notas livre', 'notebook-pen'],
        ['dados', 'Dados do cliente', 'user-round'],
        ['calc', 'Calculadora', 'calculator'],
        ['cal', 'Calendário', 'calendar-days'],
        ['horas', 'Horas de saída', 'clock'],
        ['planilha', 'Planilha das anotações', 'file-spreadsheet'],
        ['timer', 'Alarme e cronômetro', 'alarm-clock'],
        ['scripts', 'Scripts', 'message-square-text']
    ];
    function abasCfg() {
        var c = P.ler('popAbas', null) || {},
            sc = cfg(),
            o = {};
        ABAS.forEach(function (x) {
            o[x[0]] = x[0] === 'scripts' ? sc.on : c[x[0]] !== false;
        });
        return o;
    }
    function gravarAbas(o) {
        var g = {};
        ABAS.forEach(function (x) {
            if (x[0] !== 'scripts') g[x[0]] = !!o[x[0]];
        });
        P.salvar('popAbas', g);
        var sc = cfg();
        sc.on = !!o.scripts;
        gravar(sc);
    }
    var checks = {},
        cbSo = null,
        ultima = 'livre';
    function montarCfg() {
        if (!cfgPane || cfgPane.dataset.ok) return;
        cfgPane.dataset.ok = '1';
        cfgPane.appendChild(el('h4', 'jp-tit', 'O que aparece nesta janela'));
        cfgPane.appendChild(el('p', 'cr-ajuda', 'Marque só o que você usa. A escolha fica salva na sua conta.'));
        ABAS.forEach(function (x) {
            var l = el('label', 'jp-op'),
                i = el('input');
            i.type = 'checkbox';
            i.id = 'jpAba-' + x[0];
            l.appendChild(i);
            var sp = el('span', 'jp-opt');
            sp.appendChild(ic(x[2]));
            sp.appendChild(el('strong', null, x[1]));
            l.appendChild(sp);
            i.addEventListener('change', function () {
                var o = abasCfg();
                o[x[0]] = i.checked;
                if (
                    !ABAS.some(function (y) {
                        return (
                            o[y[0]] &&
                            (y[0] !== 'planilha' ||
                                (window.PortalNotasPlanilha && window.PortalNotasPlanilha.disponivel()))
                        );
                    })
                ) {
                    i.checked = true;
                    return;
                }
                gravarAbas(o);
            });
            checks[x[0]] = i;
            cfgPane.appendChild(l);
        });
        var ls = el('label', 'jp-op jp-op--sub');
        cbSo = el('input');
        cbSo.type = 'checkbox';
        cbSo.id = 'jpSo';
        ls.appendChild(cbSo);
        var ss = el('span', null);
        ss.appendChild(el('strong', null, 'Scripts: só favoritos e meus'));
        ss.appendChild(el('small', null, 'Esconde os oficiais que não foram favoritados.'));
        ls.appendChild(ss);
        cbSo.addEventListener('change', function () {
            var c = cfg();
            c.so = cbSo.checked;
            gravar(c);
        });
        cfgPane.appendChild(ls);
        var ok = el('button', 'btn btn--primary btn--sm jp-ok', 'Concluído');
        ok.type = 'button';
        ok.addEventListener('click', function () {
            var b =
                pop.querySelector('[data-pop-view="' + ultima + '"]:not([hidden])') ||
                pop.querySelector('[data-pop-view]:not([hidden]):not([data-pop-view="cfg"])');
            if (b) b.click();
        });
        cfgPane.appendChild(ok);
    }

    pop.addEventListener(
        'click',
        function (e) {
            var b = e.target.closest && e.target.closest('[data-pop-view]');
            if (b && b.dataset.popView !== 'cfg') ultima = b.dataset.popView;
        },
        true
    );

    var busca = null,
        lista = null,
        vazio = null;
    function copiar(t, doc) {
        var d = doc || document,
            w = d.defaultView || window;
        function velho() {
            try {
                var a = d.createElement('textarea');
                a.value = t;
                a.style.position = 'fixed';
                a.style.opacity = '0';
                d.body.appendChild(a);
                a.select();
                var ok = d.execCommand('copy');
                a.remove();
                return ok;
            } catch (e) {
                return false;
            }
        }
        try {
            if (w.navigator && w.navigator.clipboard && w.isSecureContext)
                return w.navigator.clipboard.writeText(t).then(
                    function () {
                        return true;
                    },
                    function () {
                        return velho();
                    }
                );
        } catch (e) {}
        return Promise.resolve(velho());
    }
    function cartoes() {
        var out = [];
        if (!aba) return out;
        aba.querySelectorAll('.script-card').forEach(function (c) {
            var tx = c.querySelector('.script-text'),
                h4 = c.querySelector('h4');
            if (!tx || !h4 || !tx.id) return;
            var fav = !!c.querySelector('.sp-fav[aria-pressed="true"]'),
                ou = c.classList.contains('sp-outro'),
                meu = c.classList.contains('sp-meu') && !ou;
            out.push({
                id: tx.id,
                t: h4.textContent.replace(/^\s*[\d•]+\.\s*/, '').trim(),
                fav: fav,
                meu: meu,
                outro: ou
            });
        });
        return out;
    }
    function montar() {
        pane.textContent = '';
        busca = el('input', 'login-input jp-busca');
        busca.type = 'search';
        busca.placeholder = 'Buscar script...';
        busca.setAttribute('aria-label', 'Buscar script');
        busca.autocomplete = 'off';
        lista = el('ul', 'jp-lista');
        vazio = el('p', 'jp-vazio');
        vazio.hidden = true;
        pane.appendChild(busca);
        pane.appendChild(lista);
        pane.appendChild(vazio);
        busca.addEventListener('input', filtrar);
    }
    function desenhar() {
        if (!lista) montar();
        var c = cfg(),
            todos = cartoes();
        if (c.so)
            todos = todos.filter(function (x) {
                return x.fav || x.meu;
            });
        todos.sort(function (a, b) {
            return (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.meu ? 1 : 0) - (a.meu ? 1 : 0);
        });
        lista.textContent = '';
        todos.forEach(function (x) {
            var li = el('li', 'jp-item');
            li.dataset.t = x.t.toLowerCase();
            var tt = el('span', 'jp-t');
            if (x.fav) {
                var st = ic('star');
                st.classList.add('jp-star');
                tt.appendChild(st);
            }
            tt.appendChild(document.createTextNode(x.t));
            if (x.meu) tt.appendChild(el('small', null, 'meu'));
            else if (x.outro) tt.appendChild(el('small', null, 'de outro agente'));
            var b = el('button', 'btn btn--outline btn--sm jp-cp');
            b.type = 'button';
            b.appendChild(ic('copy'));
            b.setAttribute('aria-label', 'Copiar: ' + x.t);
            b.title = 'Copiar';
            b.addEventListener('click', function () {
                var tx = document.getElementById(x.id);
                if (!tx) return;
                copiar(tx.textContent, b.ownerDocument).then(function (ok) {
                    b.classList.toggle('is-ok', ok);
                    b.classList.toggle('is-erro', !ok);
                    var u = b.querySelector('use');
                    if (u) u.setAttribute('href', ok ? '#i-check' : '#i-x');
                    setTimeout(function () {
                        b.classList.remove('is-ok', 'is-erro');
                        if (u) u.setAttribute('href', '#i-copy');
                    }, 1400);
                });
            });
            li.appendChild(tt);
            li.appendChild(b);
            lista.appendChild(li);
        });
        vazio.textContent = c.so
            ? 'Nenhum favorito ou script seu ainda. Favorite com a estrela na aba Scripts.'
            : 'Nenhum script encontrado.';
        filtrar();
    }
    function filtrar() {
        if (!lista) return;
        var q = (busca.value || '').trim().toLowerCase(),
            n = 0;
        lista.querySelectorAll('.jp-item').forEach(function (li) {
            var ok = !q || li.dataset.t.indexOf(q) >= 0;
            li.hidden = !ok;
            if (ok) n++;
        });
        vazio.hidden = n > 0;
    }
    function aplicar() {
        var c = cfg(),
            o = abasCfg();
        montarCfg();
        ABAS.forEach(function (x) {
            var b = pop.querySelector('[data-pop-view="' + x[0] + '"]');
            var ok = x[0] !== 'planilha' || (window.PortalNotasPlanilha && window.PortalNotasPlanilha.disponivel());
            if (b) b.hidden = !o[x[0]] || !ok;
            if (checks[x[0]]) {
                checks[x[0]].checked = o[x[0]];
                checks[x[0]].parentNode.hidden = !ok;
            }
        });
        if (cbSo) {
            cbSo.checked = c.so;
            cbSo.disabled = !c.on;
        }
        if (typeof window.__reaplicarPinNotas === 'function') window.__reaplicarPinNotas();
        if (c.on && !pane.hidden) desenhar();
    }
    new MutationObserver(function () {
        if (!pane.hidden && cfg().on) desenhar();
    }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('notas:abasmudou', aplicar);
    document.addEventListener('suporteLua:auth', function () {
        setTimeout(aplicar, 120);
    });
    P.aoMudar(aplicar);
    aplicar();
})();
