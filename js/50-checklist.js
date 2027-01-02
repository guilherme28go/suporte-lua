/* Check-list flutuante (administradores/desenvolvedores).
   - Caixa flutuante que se arrasta pela tela, minimiza e lembra onde ficou (só neste aparelho).
   - Tópicos (grupos) com contagem, recolher, renomear, ordenar, "repetir todo dia" e "desmarcar tópico".
   - Itens com marcação de importante (estrela), mover entre tópicos, editar, ordenar e excluir.
   - Filtros (todos, pendentes, feitos, importantes), copiar a lista, limpar feitos.
   Os dados ficam na conta (PortalPrefs, chave "gerChecklist"), compatíveis com o check-list antigo. */
(function () {
    'use strict';
    var P = window.PortalPrefs;
    if (!P) return;
    var KEY = 'gerChecklist',
        UIKEY = 'suporteLuaCheckUI',
        MAX_ITENS = 150,
        MAX_TOP = 20;

    function el(tag, cls, txt) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (txt != null) n.textContent = txt;
        return n;
    }
    function ic(nome) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
            u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        s.setAttribute('class', 'ic ic--sm');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        u.setAttribute('href', '#i-' + nome);
        s.appendChild(u);
        return s;
    }
    function ibtn(nome, rot, fn, cls) {
        var b = el('button', cls || 'cl-ib');
        b.type = 'button';
        b.title = rot;
        b.setAttribute('aria-label', rot);
        b.appendChild(ic(nome));
        b.addEventListener('click', function (e) {
            e.stopPropagation();
            fn(e);
        });
        return b;
    }
    function novoId() {
        return Math.random().toString(36).slice(2, 9);
    }
    function hoje() {
        try {
            return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
        } catch (e) {
            return new Date().toISOString().slice(0, 10);
        }
    }
    function aviso(t) {
        if (typeof window.showToast === 'function') window.showToast(t);
        else if (window.PortalDialogo) window.PortalDialogo.avisar(t);
    }

    /* ---------- dados ---------- */
    function normalizar(v) {
        var c = { itens: [], topicos: [], diario: false, dia: hoje(), semRec: false };
        if (v && typeof v === 'object') {
            if (Array.isArray(v.topicos))
                c.topicos = v.topicos
                    .filter(function (t) {
                        return t && typeof t.nome === 'string' && t.nome.trim();
                    })
                    .slice(0, MAX_TOP)
                    .map(function (t) {
                        return {
                            id: String(t.id || novoId()),
                            nome: t.nome.trim().slice(0, 40),
                            rec: !!t.rec,
                            diario: !!t.diario
                        };
                    });
            var ids = {};
            c.topicos.forEach(function (t) {
                ids[t.id] = true;
            });
            if (Array.isArray(v.itens))
                c.itens = v.itens
                    .filter(function (i) {
                        return i && typeof i.t === 'string' && i.t.trim();
                    })
                    .slice(0, MAX_ITENS)
                    .map(function (i) {
                        return {
                            id: String(i.id || novoId()),
                            t: i.t.slice(0, 160),
                            ok: !!i.ok,
                            imp: !!i.imp,
                            top: i.top && ids[String(i.top)] ? String(i.top) : ''
                        };
                    });
            c.diario = !!v.diario;
            c.semRec = !!v.semRec;
            c.dia = typeof v.dia === 'string' ? v.dia : c.dia;
        }
        return c;
    }
    function zerarDoDia(c) {
        if (c.dia === hoje()) return false;
        var porId = {};
        c.topicos.forEach(function (t) {
            porId[t.id] = t;
        });
        c.itens.forEach(function (i) {
            if (c.diario || (i.top && porId[i.top] && porId[i.top].diario)) i.ok = false;
        });
        c.dia = hoje();
        return true;
    }
    function dados() {
        var c = normalizar(P.ler(KEY, null));
        if (zerarDoDia(c)) gravar(c, true);
        return c;
    }
    function gravar(c, quieto) {
        c.dia = c.dia || hoje();
        P.salvar(KEY, {
            v: 2,
            itens: c.itens,
            topicos: c.topicos,
            diario: c.diario,
            dia: c.dia,
            semRec: c.semRec
        });
        if (!quieto) {
            desenhar();
            avisarMudanca();
        }
    }
    function resumo() {
        var c = normalizar(P.ler(KEY, null));
        var feitos = c.itens.filter(function (i) {
            return i.ok;
        }).length;
        return { total: c.itens.length, feitos: feitos, topicos: c.topicos.length };
    }
    function avisarMudanca() {
        atualizarFab();
        document.dispatchEvent(new CustomEvent('portal:checklist'));
    }

    /* ---------- estado da tela (só neste aparelho) ---------- */
    var ui = { aberta: false, min: false, largo: false, fab: true, x: null, y: null, modo: 'janela' };
    function lerUI() {
        try {
            var o = JSON.parse(localStorage.getItem(UIKEY) || 'null');
            if (o && typeof o === 'object')
                ui = {
                    aberta: !!o.aberta,
                    min: !!o.min,
                    largo: !!o.largo,
                    fab: o.fab !== false,
                    x: typeof o.x === 'number' ? o.x : null,
                    y: typeof o.y === 'number' ? o.y : null,
                    modo: o.modo === 'painel' || o.modo === 'gerencia' ? o.modo : 'janela'
                };
        } catch (e) {}
    }
    function gravarUI() {
        try {
            localStorage.setItem(UIKEY, JSON.stringify(ui));
        } catch (e) {}
    }
    lerUI();

    var filtro = 'todos',
        selItem = '',
        selTop = '',
        win = null,
        corpo = null,
        lista = null,
        cont = null,
        barra = null,
        selTopAdd = null,
        inpAdd = null,
        chkDiario = null,
        filtrosEl = null,
        modosEl = null,
        hostP = null,
        hosts = [],
        ultimoTopAdd = '';

    var MODOS = [
        ['janela', 'Janela', 'monitor', 'Janela flutuante que acompanha você pelo portal'],
        ['painel', 'Anotações', 'notebook-pen', 'Cartão no painel de Anotações'],
        ['gerencia', 'Gerência', 'shield-check', 'Visualização no painel de Gerência']
    ];
    var NOME_MODO = { janela: 'janela flutuante', painel: 'painel de Anotações', gerencia: 'painel de Gerência' };
    function liberado() {
        return !!window.suporteLuaAdmin;
    }

    /* ---------- construção ---------- */
    function montar() {
        if (win) return;
        win = el('section', 'cl-win');
        win.setAttribute('role', 'dialog');
        win.setAttribute('aria-modal', 'false');
        win.setAttribute('aria-label', 'Check-list');
        win.hidden = true;

        var head = el('header', 'cl-head'),
            tit = el('span', 'cl-tit');
        tit.appendChild(ic('list-checks'));
        tit.appendChild(el('strong', null, 'Check-list'));
        cont = el('small', 'cl-cont');
        tit.appendChild(cont);
        head.appendChild(tit);
        var bLargo = ibtn(
            'expand',
            'Alargar a caixa',
            function () {
                ui.largo = !ui.largo;
                gravarUI();
                aplicarLayout();
            },
            'cl-hb cl-largo'
        );
        var bMin = ibtn(
            'minus',
            'Minimizar',
            function () {
                ui.min = !ui.min;
                gravarUI();
                aplicarLayout();
            },
            'cl-hb cl-min'
        );
        var bFecha = ibtn(
            'x',
            'Fechar o check-list',
            function () {
                fechar();
            },
            'cl-hb'
        );
        head.appendChild(bLargo);
        head.appendChild(bMin);
        head.appendChild(bFecha);
        win.appendChild(head);

        corpo = el('div', 'cl-body');
        modosEl = el('div', 'cl-modos');
        modosEl.setAttribute('role', 'group');
        modosEl.setAttribute('aria-label', 'Onde mostrar o check-list');
        MODOS.forEach(function (m) {
            var b = el('button', 'cl-modo');
            b.type = 'button';
            b.dataset.m = m[0];
            b.title = m[3];
            b.appendChild(ic(m[2]));
            b.appendChild(el('span', null, m[1]));
            b.addEventListener('click', function () {
                definirModo(m[0]);
            });
            modosEl.appendChild(b);
        });
        corpo.appendChild(modosEl);
        barra = el('div', 'cl-prog');
        barra.setAttribute('role', 'progressbar');
        barra.setAttribute('aria-valuemin', '0');
        barra.setAttribute('aria-valuemax', '100');
        barra.appendChild(el('span'));
        corpo.appendChild(barra);

        filtrosEl = el('div', 'cl-filtros');
        filtrosEl.setAttribute('role', 'group');
        filtrosEl.setAttribute('aria-label', 'Filtrar itens');
        [
            ['todos', 'Todos'],
            ['pend', 'Pendentes'],
            ['feitos', 'Feitos'],
            ['imp', 'Importantes']
        ].forEach(function (f) {
            var b = el('button', 'cl-filtro', f[1]);
            b.type = 'button';
            b.dataset.f = f[0];
            b.addEventListener('click', function () {
                filtro = f[0];
                desenhar();
            });
            filtrosEl.appendChild(b);
        });
        corpo.appendChild(filtrosEl);

        lista = el('div', 'cl-lista');
        corpo.appendChild(lista);

        var f = el('form', 'cl-add');
        inpAdd = el('input', 'cl-inp');
        inpAdd.type = 'text';
        inpAdd.maxLength = 160;
        inpAdd.placeholder = 'Nova tarefa…';
        inpAdd.setAttribute('aria-label', 'Nova tarefa do check-list');
        selTopAdd = el('select', 'cl-sel');
        selTopAdd.setAttribute('aria-label', 'Tópico da nova tarefa');
        selTopAdd.addEventListener('change', function () {
            ultimoTopAdd = selTopAdd.value;
        });
        var add = el('button', 'cl-btn cl-btn--p');
        add.type = 'submit';
        add.appendChild(ic('plus'));
        add.appendChild(el('span', null, 'Adicionar'));
        f.appendChild(inpAdd);
        f.appendChild(selTopAdd);
        f.appendChild(add);
        f.addEventListener('submit', function (e) {
            e.preventDefault();
            var v = inpAdd.value.trim();
            if (!v) return;
            var c = dados();
            if (c.itens.length >= MAX_ITENS) return aviso('Limite de ' + MAX_ITENS + ' itens. Limpe os feitos ou apague algum.');
            var top = selTopAdd.value;
            if (top && !c.topicos.some(function (t) {
                return t.id === top;
            }))
                top = '';
            c.itens.push({ id: novoId(), t: v.slice(0, 160), ok: false, imp: false, top: top });
            if (top) c.topicos.forEach(function (t) {
                if (t.id === top) t.rec = false;
            });
            else c.semRec = false;
            inpAdd.value = '';
            gravar(c);
        });
        corpo.appendChild(f);

        var rod = el('div', 'cl-rodape');
        rod.appendChild(
            textoBtn('Novo tópico', 'folder-plus', async function () {
                var c = dados();
                if (c.topicos.length >= MAX_TOP) return aviso('Limite de ' + MAX_TOP + ' tópicos.');
                var v = await window.PortalDialogo.perguntar('Nome do tópico:', '', { titulo: 'Novo tópico' });
                if (v == null || !v.trim()) return;
                c = dados();
                var t = { id: novoId(), nome: v.trim().slice(0, 40), rec: false, diario: false };
                c.topicos.push(t);
                ultimoTopAdd = t.id;
                gravar(c);
            })
        );
        rod.appendChild(
            textoBtn('Desmarcar tudo', 'rotate-ccw', function () {
                var c = dados();
                c.itens.forEach(function (i) {
                    i.ok = false;
                });
                gravar(c);
            })
        );
        rod.appendChild(
            textoBtn('Limpar feitos', 'eraser', async function () {
                var c = dados(),
                    n = c.itens.filter(function (i) {
                        return i.ok;
                    }).length;
                if (!n) return aviso('Nenhum item feito para limpar.');
                if (
                    !(await window.PortalDialogo.confirmar(
                        'Apagar ' + n + (n === 1 ? ' item feito' : ' itens feitos') + '?',
                        { perigo: true, ok: 'Apagar' }
                    ))
                )
                    return;
                c = dados();
                c.itens = c.itens.filter(function (i) {
                    return !i.ok;
                });
                gravar(c);
            })
        );
        rod.appendChild(textoBtn('Copiar lista', 'copy', copiar));
        var dl = el('label', 'cl-op'),
            d = el('input');
        d.type = 'checkbox';
        d.addEventListener('change', function () {
            var c = dados();
            c.diario = d.checked;
            c.dia = hoje();
            gravar(c);
        });
        chkDiario = d;
        dl.appendChild(d);
        dl.appendChild(el('span', null, 'Zerar as marcações todo dia'));
        rod.appendChild(dl);
        corpo.appendChild(rod);
        win.appendChild(corpo);
        document.body.appendChild(win);
        criarHostPainel();

        win.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !e.defaultPrevented) {
                e.stopPropagation();
                fechar();
            }
        });
        arrastar(head);
        window.addEventListener('resize', function () {
            aplicarLayout();
        });
    }
    /* ---------- onde o check-list aparece: janela, cartão em Anotações ou painel de Gerência ---------- */
    function criarHostPainel() {
        var pn = document.getElementById('anotacoes');
        if (!pn || hostP) return;
        hostP = el('section', 'notes-card cl-host-card');
        hostP.setAttribute('data-cl-host', '1');
        var h = el('h3', 'notes-title');
        h.appendChild(ic('list-checks'));
        h.appendChild(el('span', null, 'Check-list'));
        hostP.appendChild(h);
        var slot = el('div', 'cl-slot');
        hostP.appendChild(slot);
        var ant = [].slice.call(pn.querySelectorAll('.notes-card')).pop();
        if (ant && ant.parentNode === pn) pn.insertBefore(hostP, ant.nextSibling);
        else pn.appendChild(hostP);
        hosts.push({ nome: 'painel', node: slot });
    }
    function hospedar(nome, node) {
        if (!node) return;
        hosts = hosts.filter(function (h) {
            return h.node !== node && h.node.isConnected;
        });
        hosts.push({ nome: nome, node: node });
        if (!liberado()) {
            node.textContent = '';
            return;
        }
        montar();
        renderHosts();
        desenhar();
    }
    function stub(nome) {
        var d = el('div', 'cl-stub'),
            r = resumo();
        d.appendChild(
            el(
                'p',
                null,
                'O check-list está em ' + NOME_MODO[ui.modo] + '.' + (r.total ? ' ' + r.feitos + '/' + r.total + ' feitos.' : '')
            )
        );
        d.appendChild(
            textoBtn(nome === 'painel' ? 'Ver aqui, nas Anotações' : 'Ver aqui, na Gerência', 'list-checks', function () {
                definirModo(nome);
            })
        );
        if (ui.modo === 'janela')
            d.appendChild(
                textoBtn(ui.aberta ? 'Fechar a janela' : 'Abrir a janela', 'monitor', function () {
                    if (ui.aberta) fechar();
                    else abrir();
                })
            );
        return d;
    }
    function renderHosts() {
        if (!win || !corpo) return;
        hosts = hosts.filter(function (h) {
            return h.node.isConnected;
        });
        hosts.forEach(function (h) {
            h.node.textContent = '';
        });
        var alvo = ui.modo === 'janela' ? null : hosts.filter(function (h) {
            return h.nome === ui.modo;
        })[0];
        if (alvo) {
            alvo.node.appendChild(corpo);
            win.hidden = true;
        } else {
            win.appendChild(corpo);
            win.hidden = !(ui.modo === 'janela' && ui.aberta && liberado());
        }
        hosts.forEach(function (h) {
            if (!(alvo && alvo === h)) h.node.appendChild(stub(h.nome));
        });
        if (hostP) hostP.hidden = !liberado();
        aplicarLayout();
    }
    function irParaHost() {
        var id = ui.modo === 'painel' ? 'tab-anotacoes' : 'tab-gerencia',
            t = document.getElementById(id);
        if (!t) return false;
        try {
            t.click();
        } catch (e) {
            return false;
        }
        setTimeout(function () {
            var h = hosts.filter(function (x) {
                return x.nome === ui.modo;
            })[0];
            if (h && h.node.isConnected)
                try {
                    h.node.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } catch (e) {}
        }, 250);
        return true;
    }
    function definirModo(m) {
        if (m !== 'janela' && m !== 'painel' && m !== 'gerencia') return;
        montar();
        ui.modo = m;
        if (m === 'janela') {
            ui.aberta = true;
            ui.min = false;
        }
        gravarUI();
        renderHosts();
        desenhar();
        if (m !== 'janela') {
            var h = hosts.filter(function (x) {
                return x.nome === m;
            })[0];
            if (!h || !h.node.offsetParent) {
                if (!irParaHost()) definirModo('janela');
            }
        }
        atualizarFab();
    }
    function textoBtn(txt, ico, fn) {
        var b = el('button', 'cl-btn');
        b.type = 'button';
        b.appendChild(ic(ico));
        b.appendChild(el('span', null, txt));
        b.addEventListener('click', fn);
        return b;
    }

    /* ---------- aviso para o Robô (o botão fica dentro do painel do Robô) ---------- */
    function atualizarFab() {
        try {
            document.dispatchEvent(new CustomEvent('portal:checklist'));
        } catch (e) {}
    }

    /* ---------- abrir / fechar ---------- */
    function abrir() {
        if (!liberado()) return;
        montar();
        if (ui.modo !== 'janela') {
            renderHosts();
            desenhar();
            if (irParaHost()) return;
            ui.modo = 'janela';
            renderHosts();
        }
        ui.aberta = true;
        ui.min = false;
        gravarUI();
        renderHosts();
        desenhar();
        atualizarFab();
        try {
            inpAdd.focus({ preventScroll: true });
        } catch (e) {}
    }
    function fechar() {
        ui.aberta = false;
        gravarUI();
        if (win && ui.modo === 'janela') win.hidden = true;
        hosts.forEach(function (h) {
            if (h.node.isConnected && ui.modo === 'janela') {
                h.node.textContent = '';
                h.node.appendChild(stub(h.nome));
            }
        });
        atualizarFab();
    }
    function alternar() {
        if (ui.modo !== 'janela') abrir();
        else if (ui.aberta && !ui.min) fechar();
        else abrir();
    }

    /* ---------- posição, tamanho e arrastar ---------- */
    function estreito() {
        return window.innerWidth <= 560;
    }
    function aplicarLayout() {
        if (!win) return;
        win.classList.toggle('is-min', !!ui.min);
        win.classList.toggle('is-largo', !!ui.largo);
        var b = win.querySelector('.cl-min'),
            bl = win.querySelector('.cl-largo');
        if (b) {
            b.title = ui.min ? 'Restaurar' : 'Minimizar';
            b.setAttribute('aria-label', b.title);
            b.firstChild.firstChild.setAttribute('href', '#i-' + (ui.min ? 'chevron-up' : 'minus'));
        }
        if (bl) {
            bl.title = ui.largo ? 'Estreitar a caixa' : 'Alargar a caixa';
            bl.setAttribute('aria-label', bl.title);
            bl.firstChild.firstChild.setAttribute('href', '#i-' + (ui.largo ? 'shrink' : 'expand'));
        }
        if (corpo) corpo.hidden = ui.modo === 'janela' && !!ui.min;
        if (estreito() || ui.x == null || ui.y == null) {
            win.style.left = win.style.top = '';
            win.classList.remove('is-livre');
        } else {
            var w = win.offsetWidth || 340,
                h = win.offsetHeight || 200;
            var x = Math.min(Math.max(8, ui.x), Math.max(8, window.innerWidth - w - 8)),
                y = Math.min(Math.max(8, ui.y), Math.max(8, window.innerHeight - h - 8));
            win.style.left = x + 'px';
            win.style.top = y + 'px';
            win.classList.add('is-livre');
        }
        atualizarFab();
    }
    function arrastar(handle) {
        var ini = null;
        handle.addEventListener('pointerdown', function (e) {
            if (estreito() || e.button > 0 || e.target.closest('button')) return;
            var r = win.getBoundingClientRect();
            ini = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
            try {
                handle.setPointerCapture(e.pointerId);
            } catch (x) {}
            win.classList.add('is-arrastando');
            e.preventDefault();
        });
        handle.addEventListener('pointermove', function (e) {
            if (!ini || e.pointerId !== ini.id) return;
            var w = win.offsetWidth,
                h = win.offsetHeight;
            ui.x = Math.min(Math.max(8, e.clientX - ini.dx), Math.max(8, window.innerWidth - w - 8));
            ui.y = Math.min(Math.max(8, e.clientY - ini.dy), Math.max(8, window.innerHeight - h - 8));
            win.style.left = ui.x + 'px';
            win.style.top = ui.y + 'px';
            win.classList.add('is-livre');
        });
        function fim(e) {
            if (!ini || (e && e.pointerId !== ini.id)) return;
            ini = null;
            win.classList.remove('is-arrastando');
            gravarUI();
        }
        handle.addEventListener('pointerup', fim);
        handle.addEventListener('pointercancel', fim);
        handle.addEventListener('dblclick', function (e) {
            if (e.target.closest('button')) return;
            ui.x = ui.y = null;
            gravarUI();
            aplicarLayout();
        });
    }

    /* ---------- desenho da lista ---------- */
    function visivel(i) {
        return filtro === 'todos'
            ? true
            : filtro === 'pend'
              ? !i.ok
              : filtro === 'feitos'
                ? i.ok
                : !!i.imp;
    }
    function irmao(c, i, d) {
        var k = c.itens.indexOf(i),
            passo = d < 0 ? -1 : 1;
        for (var j = k + passo; j >= 0 && j < c.itens.length; j += passo) if (c.itens[j].top === i.top) return j;
        return -1;
    }
    function acharItem(c, id) {
        for (var k = 0; k < c.itens.length; k++) if (c.itens[k].id === id) return c.itens[k];
        return null;
    }
    function acharTop(c, id) {
        for (var k = 0; k < c.topicos.length; k++) if (c.topicos[k].id === id) return c.topicos[k];
        return null;
    }
    function opcoesTopico(sel, c, valor) {
        sel.textContent = '';
        var o0 = el('option', null, 'Sem tópico');
        o0.value = '';
        sel.appendChild(o0);
        c.topicos.forEach(function (t) {
            var o = el('option', null, t.nome);
            o.value = t.id;
            sel.appendChild(o);
        });
        sel.value = valor && acharTop(c, valor) ? valor : '';
    }
    function linhaItem(c, i) {
        var li = el('li', 'cl-item' + (i.ok ? ' is-ok' : '') + (selItem === i.id ? ' is-sel' : ''));
        var lb = el('label', 'cl-chk'),
            cb = el('input');
        cb.type = 'checkbox';
        cb.checked = i.ok;
        cb.setAttribute('aria-label', 'Marcar: ' + i.t);
        cb.addEventListener('change', function () {
            var c2 = dados(),
                it = acharItem(c2, i.id);
            if (!it) return;
            it.ok = cb.checked;
            gravar(c2);
        });
        lb.appendChild(cb);
        li.appendChild(lb);
        var tx = el('button', 'cl-txt');
        tx.type = 'button';
        tx.title = 'Toque para ver as opções';
        tx.setAttribute('aria-expanded', String(selItem === i.id));
        if (i.imp) {
            var st = ic('star');
            st.setAttribute('class', 'ic ic--sm cl-estrela');
            tx.appendChild(st);
        }
        tx.appendChild(el('span', null, i.t));
        tx.addEventListener('click', function () {
            selItem = selItem === i.id ? '' : i.id;
            desenhar();
        });
        li.appendChild(tx);
        if (selItem === i.id) {
            var ac = el('div', 'cl-ac');
            ac.appendChild(
                ibtn('pencil', 'Editar', async function () {
                    var v = await window.PortalDialogo.perguntar('Texto do item:', i.t, { titulo: 'Editar item' });
                    if (v == null || !v.trim()) return;
                    var c2 = dados(),
                        it = acharItem(c2, i.id);
                    if (!it) return;
                    it.t = v.trim().slice(0, 160);
                    gravar(c2);
                })
            );
            var bi = ibtn(i.imp ? 'star' : 'star', i.imp ? 'Tirar a estrela' : 'Marcar como importante', function () {
                var c2 = dados(),
                    it = acharItem(c2, i.id);
                if (!it) return;
                it.imp = !it.imp;
                gravar(c2);
            });
            bi.setAttribute('aria-pressed', String(!!i.imp));
            if (i.imp) bi.classList.add('is-on');
            ac.appendChild(bi);
            ac.appendChild(
                ibtn('arrow-up', 'Subir', function () {
                    var c2 = dados(),
                        it = acharItem(c2, i.id);
                    if (!it) return;
                    var j = irmao(c2, it, -1);
                    if (j < 0) return;
                    var k = c2.itens.indexOf(it);
                    c2.itens[k] = c2.itens[j];
                    c2.itens[j] = it;
                    gravar(c2);
                })
            );
            ac.appendChild(
                ibtn('arrow-down', 'Descer', function () {
                    var c2 = dados(),
                        it = acharItem(c2, i.id);
                    if (!it) return;
                    var j = irmao(c2, it, 1);
                    if (j < 0) return;
                    var k = c2.itens.indexOf(it);
                    c2.itens[k] = c2.itens[j];
                    c2.itens[j] = it;
                    gravar(c2);
                })
            );
            var mv = el('select', 'cl-sel cl-sel--mv');
            mv.setAttribute('aria-label', 'Mover para o tópico');
            opcoesTopico(mv, c, i.top);
            mv.addEventListener('change', function () {
                var c2 = dados(),
                    it = acharItem(c2, i.id);
                if (!it) return;
                it.top = mv.value;
                var t = acharTop(c2, it.top);
                if (t) t.rec = false;
                else c2.semRec = false;
                gravar(c2);
            });
            ac.appendChild(mv);
            ac.appendChild(
                ibtn(
                    'trash-2',
                    'Remover item',
                    function () {
                        var c2 = dados();
                        c2.itens = c2.itens.filter(function (x) {
                            return x.id !== i.id;
                        });
                        selItem = '';
                        gravar(c2);
                    },
                    'cl-ib cl-ib--del'
                )
            );
            li.appendChild(ac);
        }
        return li;
    }
    function grupo(c, t) {
        /* t = null → "Sem tópico" */
        var id = t ? t.id : '',
            nome = t ? t.nome : 'Sem tópico',
            todos = c.itens.filter(function (i) {
                return i.top === id;
            }),
            vis = todos.filter(visivel),
            feitos = todos.filter(function (i) {
                return i.ok;
            }).length,
            rec = t ? t.rec : c.semRec;
        if (!t && !todos.length && c.topicos.length) return null;
        if (filtro !== 'todos' && !vis.length) return null;
        var g = el('section', 'cl-grupo' + (rec ? ' is-rec' : '') + (t ? '' : ' cl-grupo--sem'));
        var h = el('div', 'cl-gh'),
            tg = el('button', 'cl-gt');
        tg.type = 'button';
        tg.setAttribute('aria-expanded', String(!rec));
        tg.appendChild(ic(rec ? 'chevron-right' : 'chevron-down'));
        tg.appendChild(el('strong', null, nome));
        var ct = el('small', 'cl-gc', feitos + '/' + todos.length);
        if (todos.length && feitos === todos.length) ct.classList.add('is-full');
        tg.appendChild(ct);
        if (t && t.diario) {
            var rp = ic('repeat');
            rp.setAttribute('class', 'ic ic--sm cl-rep');
            rp.setAttribute('aria-label', 'Zera todo dia');
            tg.appendChild(rp);
        }
        tg.addEventListener('click', function () {
            var c2 = dados();
            if (t) {
                var t2 = acharTop(c2, id);
                if (t2) t2.rec = !t2.rec;
            } else c2.semRec = !c2.semRec;
            gravar(c2);
        });
        h.appendChild(tg);
        if (t) {
            var cfg = ibtn('sliders-horizontal', 'Opções do tópico ' + nome, function () {
                selTop = selTop === id ? '' : id;
                desenhar();
            });
            cfg.setAttribute('aria-expanded', String(selTop === id));
            h.appendChild(cfg);
        }
        g.appendChild(h);
        if (t && selTop === id) {
            var ac = el('div', 'cl-gac');
            ac.appendChild(
                ibtn('pencil', 'Renomear o tópico', async function () {
                    var v = await window.PortalDialogo.perguntar('Nome do tópico:', t.nome, { titulo: 'Renomear tópico' });
                    if (v == null || !v.trim()) return;
                    var c2 = dados(),
                        t2 = acharTop(c2, id);
                    if (!t2) return;
                    t2.nome = v.trim().slice(0, 40);
                    gravar(c2);
                })
            );
            var k = c.topicos.indexOf(t);
            var su = ibtn('arrow-up', 'Subir o tópico', function () {
                    mover(id, -1);
                }),
                de = ibtn('arrow-down', 'Descer o tópico', function () {
                    mover(id, 1);
                });
            su.disabled = k <= 0;
            de.disabled = k >= c.topicos.length - 1;
            ac.appendChild(su);
            ac.appendChild(de);
            var dr = ibtn('repeat', t.diario ? 'Parar de zerar todo dia' : 'Zerar as marcações deste tópico todo dia', function () {
                var c2 = dados(),
                    t2 = acharTop(c2, id);
                if (!t2) return;
                t2.diario = !t2.diario;
                c2.dia = hoje();
                gravar(c2);
            });
            dr.setAttribute('aria-pressed', String(!!t.diario));
            if (t.diario) dr.classList.add('is-on');
            ac.appendChild(dr);
            ac.appendChild(
                ibtn('rotate-ccw', 'Desmarcar os itens do tópico', function () {
                    var c2 = dados();
                    c2.itens.forEach(function (x) {
                        if (x.top === id) x.ok = false;
                    });
                    gravar(c2);
                })
            );
            ac.appendChild(
                ibtn(
                    'trash-2',
                    'Excluir o tópico',
                    async function () {
                        var n = todos.length;
                        if (
                            !(await window.PortalDialogo.confirmar(
                                'Excluir o tópico "' +
                                    t.nome +
                                    '"?' +
                                    (n ? '\n\nOs ' + n + (n === 1 ? ' item volta' : ' itens voltam') + ' para "Sem tópico".' : ''),
                                { perigo: true, ok: 'Excluir' }
                            ))
                        )
                            return;
                        var c2 = dados();
                        c2.itens.forEach(function (x) {
                            if (x.top === id) x.top = '';
                        });
                        c2.topicos = c2.topicos.filter(function (x) {
                            return x.id !== id;
                        });
                        selTop = '';
                        gravar(c2);
                    },
                    'cl-ib cl-ib--del'
                )
            );
            g.appendChild(ac);
        }
        if (!rec) {
            if (vis.length) {
                var ul = el('ul', 'cl-ul');
                vis.forEach(function (i) {
                    ul.appendChild(linhaItem(c, i));
                });
                g.appendChild(ul);
            } else g.appendChild(el('p', 'cl-vazio', 'Nenhum item neste tópico ainda.'));
        }
        return g;
    }
    function mover(id, d) {
        var c = dados(),
            k = -1;
        c.topicos.forEach(function (t, n) {
            if (t.id === id) k = n;
        });
        var j = k + d;
        if (k < 0 || j < 0 || j >= c.topicos.length) return;
        c.topicos.splice(j, 0, c.topicos.splice(k, 1)[0]);
        gravar(c);
    }
    function desenhar() {
        if (!win || !corpo) return;
        [].forEach.call(modosEl.children, function (b) {
            var on = b.dataset.m === ui.modo;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', String(on));
        });
        var c = dados(),
            feitos = c.itens.filter(function (i) {
                return i.ok;
            }).length,
            pct = c.itens.length ? Math.round((feitos / c.itens.length) * 100) : 0;
        cont.textContent = c.itens.length ? feitos + '/' + c.itens.length : '';
        barra.firstChild.style.width = pct + '%';
        barra.setAttribute('aria-valuenow', String(pct));
        barra.hidden = !c.itens.length;
        barra.classList.toggle('is-full', c.itens.length > 0 && feitos === c.itens.length);
        chkDiario.checked = c.diario;
        [].forEach.call(filtrosEl.children, function (b) {
            var on = b.dataset.f === filtro;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', String(on));
        });
        filtrosEl.hidden = !c.itens.length;
        var antes = selTopAdd.value || ultimoTopAdd;
        opcoesTopico(selTopAdd, c, antes);
        selTopAdd.hidden = !c.topicos.length;

        lista.textContent = '';
        var algum = false;
        var gs = grupo(c, null);
        if (gs) {
            lista.appendChild(gs);
            algum = true;
        }
        c.topicos.forEach(function (t) {
            var g = grupo(c, t);
            if (g) {
                lista.appendChild(g);
                algum = true;
            }
        });
        if (!algum) {
            lista.appendChild(
                el(
                    'p',
                    'cl-vazio',
                    c.itens.length
                        ? 'Nada com este filtro.'
                        : 'Seu check-list está vazio. Crie um tópico (ex.: "Início do turno") e adicione as tarefas que você quer acompanhar.'
                )
            );
        }
    }

    /* ---------- copiar ---------- */
    function textoLista() {
        var c = dados(),
            out = [];
        var feitos = c.itens.filter(function (i) {
            return i.ok;
        }).length;
        out.push('Check-list (' + feitos + '/' + c.itens.length + ')');
        function bloco(nome, id) {
            var l = c.itens.filter(function (i) {
                return i.top === id;
            });
            if (!l.length) return;
            out.push('', nome);
            l.forEach(function (i) {
                out.push((i.ok ? '[x] ' : '[ ] ') + i.t + (i.imp ? ' ★' : ''));
            });
        }
        bloco('Sem tópico', '');
        c.topicos.forEach(function (t) {
            bloco(t.nome, t.id);
        });
        return out.join('\n');
    }
    async function copiar() {
        var t = textoLista();
        try {
            await navigator.clipboard.writeText(t);
        } catch (e) {
            var ta = el('textarea');
            ta.value = t;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try {
                document.execCommand('copy');
            } catch (e2) {}
            ta.remove();
        }
        aviso('Check-list copiado.');
    }

    /* ---------- ligações com o resto do portal ---------- */
    function sincronizar() {
        if (!liberado()) {
            if (win) win.hidden = true;
            if (hostP) hostP.hidden = true;
            hosts.forEach(function (h) {
                if (h.node.isConnected) h.node.textContent = '';
            });
            atualizarFab();
            return;
        }
        atualizarFab();
        montar();
        renderHosts();
        desenhar();
    }
    document.addEventListener('suporteLua:auth', function () {
        setTimeout(sincronizar, 60);
    });
    P.aoMudar(function () {
        setTimeout(function () {
            if (corpo && corpo.isConnected) desenhar();
            atualizarFab();
            document.dispatchEvent(new CustomEvent('portal:checklist'));
        }, 0);
    });
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden && corpo && corpo.isConnected) desenhar();
    });
    window.PortalChecklist = {
        abrir: abrir,
        fechar: fechar,
        alternar: alternar,
        resumo: resumo,
        liberado: liberado,
        hospedar: hospedar,
        modo: function () {
            return ui.modo;
        },
        definirModo: definirModo,
        aberta: function () {
            return !!(corpo && corpo.isConnected && (ui.modo !== 'janela' || (win && !win.hidden)));
        }
    };
    setTimeout(sincronizar, 0);
})();
