(function () {
    'use strict';
    var P = window.PortalPrefs,
        C = window.PortalCore,
        painel = document.getElementById('anotacoes');
    if (!P || !C || !painel) return;
    var NUM = { numero: 1, moeda: 1, percentual: 1, avaliacao: 1, progresso: 1 };
    function el(t, c, x) {
        var n = document.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    function sb() {
        return window.suporteLuaSb || null;
    }
    function nivel() {
        return Number(window.suporteLuaNivel) || 0;
    }
    function norm(t) {
        return String(t || '')
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .trim()
            .toLowerCase();
    }
    function hojeIso() {
        var d = new Date();
        return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }
    function podeNa(p) {
        return nivel() >= (p && p.papel_editar === 'desenvolvedor' ? 3 : 2);
    }
    function cfg() {
        var c = P.ler('planNotas', null);
        if (!c || typeof c !== 'object') return { pid: '', nome: '', mapa: {}, perguntar: true };
        return {
            pid: String(c.pid || ''),
            nome: String(c.nome || ''),
            mapa: c.mapa && typeof c.mapa === 'object' ? c.mapa : {},
            perguntar: c.perguntar !== false
        };
    }
    function gravar(c) {
        P.salvar('planNotas', c);
        document.dispatchEvent(new CustomEvent('notasplanilha:mudou'));
    }
    function campos() {
        try {
            return window.PortalNotas ? window.PortalNotas.campos() : [];
        } catch (e) {
            return [];
        }
    }

    var cache = { pid: null, p: null, lista: null };
    async function listaPlanilhas() {
        if (cache.lista) return cache.lista;
        if (!sb()) return [];
        var r = await sb().from('pf_planilhas').select('id,nome,colunas,papel_editar').order('ordem').order('nome');
        if (r.error) throw r.error;
        cache.lista = (r.data || []).filter(podeNa);
        return cache.lista;
    }
    async function planilhaAtual(forca) {
        var c = cfg();
        if (!c.pid || !sb()) return null;
        if (!forca && cache.pid === c.pid && cache.p) return cache.p;
        var r = await sb().from('pf_planilhas').select('id,nome,colunas,papel_editar').eq('id', c.pid).maybeSingle();
        if (r.error) throw r.error;
        cache.pid = c.pid;
        cache.p = r.data && podeNa(r.data) ? r.data : null;
        return cache.p;
    }

    function ativo() {
        var c = cfg();
        return nivel() >= 2 && !!c.pid && Object.keys(c.mapa).length > 0 && !!sb();
    }
    function deveOferecer() {
        return ativo() && cfg().perguntar && !!(window.PortalNotas && window.PortalNotas.temDados());
    }

    function valorFonte(f) {
        if (!f || !f.k) return '';
        if (f.k === 'hoje') return hojeIso();
        if (f.k === 'agente') return (window.suporteLuaPerfil && window.suporteLuaPerfil.nome) || '';
        if (f.k === 'fixo') return String(f.t || '');
        if (f.k === 'livre') return window.PortalNotas ? String(window.PortalNotas.livre() || '').trim() : '';
        if (f.k === 'campo') {
            var c = campos().filter(function (x) {
                return x.id === f.id;
            })[0];
            return c ? String(c.valor || '').trim() : '';
        }
        return '';
    }
    function num(t) {
        var s = String(t).replace(/[^\d,.\-]/g, '');
        if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
        var n = Number(s);
        return s !== '' && isFinite(n) ? n : undefined;
    }
    function converter(col, bruto) {
        var t = String(bruto == null ? '' : bruto).trim();
        if (!t) return undefined;
        if (NUM[col.tipo]) return num(t);
        if (col.tipo === 'data') {
            var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
            if (m) return m[3] + '-' + m[2] + '-' + m[1];
            return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : undefined;
        }
        if (col.tipo === 'caixa') return /^(sim|s|true|1|x)$/i.test(t);
        var ops = (col.opcoes || []).map(function (o) {
            return typeof o === 'string' ? o : o.v;
        });
        function achar(x) {
            var k = norm(x);
            for (var i = 0; i < ops.length; i++) if (norm(ops[i]) === k) return ops[i];
            return x;
        }
        if (col.tipo === 'selecao') return achar(t);
        if (col.tipo === 'multipla')
            return t
                .split(/[,;]/)
                .map(function (x) {
                    return achar(x.trim());
                })
                .filter(Boolean);
        return t;
    }
    function montarDados(p) {
        var c = cfg(),
            d = {},
            preenchidos = 0;
        (p.colunas || []).forEach(function (col) {
            var f = c.mapa[col.id],
                v;
            if (f && f.k) {
                v = converter(col, valorFonte(f));
                if (v !== undefined) {
                    d[col.id] = v;
                    if (f.k !== 'hoje' && f.k !== 'agente' && f.k !== 'fixo') preenchidos++;
                    return;
                }
            }
            if (col.padrao != null && col.padrao !== '')
                d[col.id] =
                    col.tipo === 'caixa'
                        ? /^(sim|true|1)$/i.test(String(col.padrao))
                        : NUM[col.tipo]
                          ? Number(col.padrao)
                          : col.padrao;
        });
        return { dados: d, preenchidos: preenchidos };
    }

    var toastT = null;
    function toast(txt, erro) {
        if (window.PortalPopDialogo && window.PortalPopDialogo.toast(txt, erro)) return;
        var t = document.getElementById('pnToast');
        if (!t) {
            t = el('div', 'pn-toast');
            t.id = 'pnToast';
            t.setAttribute('role', 'status');
            document.body.appendChild(t);
        }
        t.textContent = txt;
        t.classList.toggle('is-erro', !!erro);
        t.classList.add('is-on');
        clearTimeout(toastT);
        toastT = setTimeout(function () {
            t.classList.remove('is-on');
        }, 3800);
    }
    var salvando = false;

    async function salvar() {
        if (salvando) return false;
        if (!ativo()) {
            toast('Escolha a planilha e as colunas no painel de anotações.', true);
            return false;
        }
        salvando = true;
        try {
            var p = await planilhaAtual(true);
            if (!p) {
                toast('A planilha escolhida não está mais disponível para o seu papel.', true);
                return false;
            }
            var r = montarDados(p);
            if (!r.preenchidos) {
                toast('Preencha ao menos um campo do passageiro antes de salvar.', true);
                return false;
            }
            var mx = await sb()
                .from('pf_planilha_linhas')
                .select('ordem')
                .eq('planilha_id', p.id)
                .order('ordem', { ascending: false })
                .limit(1);
            if (mx.error) throw mx.error;
            var ordem = ((mx.data && mx.data[0] && Number(mx.data[0].ordem)) || 0) + 1;
            var ins = await sb().from('pf_planilha_linhas').insert({ planilha_id: p.id, dados: r.dados, ordem: ordem });
            if (ins.error) throw ins.error;
            toast('Salvo na planilha "' + p.nome + '".');
            return true;
        } catch (e) {
            toast(C.erroBanco ? C.erroBanco(e) : 'Não foi possível salvar na planilha.', true);
            return false;
        } finally {
            salvando = false;
        }
    }

    function oferecer(prosseguir, cancelou) {
        var c = cfg(),
            corpo = el('div', 'pf-corpo pn-ask'),
            fecha = function () {
                if (window.PortalPopDialogo && window.PortalPopDialogo.dentro()) window.PortalPopDialogo.fechar();
                else C.fecharModal();
            };
        corpo.appendChild(
            el(
                'p',
                'card-text',
                'Você configurou a planilha "' +
                    (c.nome || 'das anotações') +
                    '". Quer salvar os dados deste passageiro nela antes de apagar?'
            )
        );
        var msg = el('p', 'bk-msg');
        msg.hidden = true;
        corpo.appendChild(msg);
        var ac = el('div', 'cv-actions');
        function b(txt, cls, fn) {
            var x = el('button', cls, txt);
            x.type = 'button';
            x.addEventListener('click', fn);
            ac.appendChild(x);
            return x;
        }
        var bs = b('Salvar e apagar', 'btn btn--primary btn--sm', async function () {
            bs.disabled = true;
            var ok = await salvar();
            bs.disabled = false;
            if (ok) {
                fecha();
                prosseguir();
            } else {
                msg.textContent = 'Não foi possível salvar na planilha. Os dados não foram apagados.';
                msg.hidden = false;
            }
        });
        b('Apagar sem salvar', 'btn btn--outline btn--sm', function () {
            fecha();
            prosseguir();
        });
        b('Cancelar', 'btn btn--ghost btn--sm', function () {
            fecha();
            if (cancelou) cancelou();
        });
        corpo.appendChild(ac);

        var PD = window.PortalPopDialogo,
            dentro = PD && PD.abrir('Salvar na planilha?', corpo);
        if (!dentro) C.abrirModal('Salvar na planilha?', 'file-spreadsheet', corpo);
        bs.focus();
    }
    window.PortalNotasPlanilha = {
        disponivel: function () {
            return card.dataset.indisp !== '1';
        },
        ativo: ativo,
        deveOferecer: deveOferecer,
        oferecer: oferecer,
        salvar: salvar
    };

    var card = el('section', 'notes-card ft-card pn-card');
    card.setAttribute('aria-labelledby', 'pnTit');
    card.dataset.ft = 'planilha';
    card.dataset.indisp = '1';
    card.hidden = true;
    var h = el('h3', 'notes-title');
    h.id = 'pnTit';
    h.appendChild(C.icon('file-spreadsheet'));
    h.appendChild(el('span', null, 'Planilha das anotações'));
    card.appendChild(h);
    card.appendChild(
        el(
            'p',
            'cr-ajuda',
            'Escolha uma planilha e o preenchimento automático de cada coluna. Depois, use "Salvar na planilha" em cada passageiro.'
        )
    );
    var selWrap = el('div', 'lf'),
        selL = el('label', null, 'Planilha'),
        sel = el('select', 'login-input');
    sel.id = 'pnPlan';
    selL.htmlFor = 'pnPlan';
    selWrap.appendChild(selL);
    selWrap.appendChild(sel);
    card.appendChild(selWrap);
    var mapaBox = el('div', 'pn-mapa');
    card.appendChild(mapaBox);
    var aviso = el('p', 'pn-aviso');
    aviso.setAttribute('role', 'status');
    card.appendChild(aviso);
    var antes = Array.prototype.slice.call(painel.querySelectorAll('[data-ft]')).pop();
    if (antes && antes.parentNode) antes.parentNode.insertBefore(card, antes.nextSibling);
    else painel.appendChild(card);
    if (window.PortalFerramentas && window.PortalFerramentas.viajante)
        window.PortalFerramentas.viajante('planilha', card, document.getElementById('pp-planilha'));

    function opcoesFonte(sl, f) {
        function o(v, t, g) {
            var x = el('option', null, t);
            x.value = v;
            (g || sl).appendChild(x);
        }
        o('', 'Não preencher');
        var g1 = el('optgroup');
        g1.label = 'Campos das anotações';
        campos().forEach(function (c) {
            o('campo:' + c.id, c.rot, g1);
        });
        o('livre', 'Anotações livres', g1);
        sl.appendChild(g1);
        var g2 = el('optgroup');
        g2.label = 'Automático';
        o('hoje', 'Data de hoje', g2);
        o('agente', 'Meu nome (agente)', g2);
        o('fixo', 'Texto fixo...', g2);
        sl.appendChild(g2);
        sl.value = !f || !f.k ? '' : f.k === 'campo' ? 'campo:' + f.id : f.k;
        if (sl.value !== (!f || !f.k ? '' : f.k === 'campo' ? 'campo:' + f.id : f.k)) sl.value = '';
    }
    function sugestao(col) {
        var k = norm(col.nome),
            c = campos().filter(function (x) {
                return norm(x.rot) === k;
            })[0];
        return c ? { k: 'campo', id: c.id } : null;
    }
    function desenharMapa(p) {
        mapaBox.textContent = '';
        if (!p) return;
        var c = cfg();
        (p.colunas || []).forEach(function (col) {
            var l = el('div', 'pn-linha'),
                n = el('label', 'pn-col', col.nome);
            n.appendChild(el('small', null, ' ' + col.tipo));
            var id = 'pnc-' + col.id;
            n.htmlFor = id;
            var s = el('select', 'login-input');
            s.id = id;
            opcoesFonte(s, c.mapa[col.id]);
            var fx = el('input', 'login-input');
            fx.type = 'text';
            fx.maxLength = 200;
            fx.placeholder = 'Texto fixo';
            fx.setAttribute('aria-label', 'Texto fixo para ' + col.nome);
            var f0 = c.mapa[col.id];
            fx.value = f0 && f0.k === 'fixo' ? f0.t || '' : '';
            fx.hidden = s.value !== 'fixo';
            function mudou() {
                var cc = cfg(),
                    v = s.value,
                    f = !v
                        ? null
                        : v.indexOf('campo:') === 0
                          ? { k: 'campo', id: v.slice(6) }
                          : v === 'fixo'
                            ? { k: 'fixo', t: fx.value }
                            : { k: v };
                fx.hidden = v !== 'fixo';
                if (f) cc.mapa[col.id] = f;
                else delete cc.mapa[col.id];
                gravar(cc);
                resumo();
            }
            s.addEventListener('change', mudou);
            fx.addEventListener('input', mudou);
            l.appendChild(n);
            l.appendChild(s);
            l.appendChild(fx);
            mapaBox.appendChild(l);
        });
        var lp = el('label', 'jp-op'),
            cb = el('input');
        cb.type = 'checkbox';
        cb.checked = c.perguntar;
        lp.appendChild(cb);
        var sp = el('span');
        sp.appendChild(el('strong', null, 'Perguntar se quero salvar antes de apagar'));
        sp.appendChild(
            el('small', null, 'Ao apagar ou limpar um passageiro com dados, o portal oferece salvar na planilha.')
        );
        lp.appendChild(sp);
        cb.addEventListener('change', function () {
            var cc = cfg();
            cc.perguntar = cb.checked;
            gravar(cc);
        });
        mapaBox.appendChild(lp);
        resumo();
    }
    function resumo() {
        var n = Object.keys(cfg().mapa).length;
        aviso.textContent = n
            ? n + ' coluna(s) com preenchimento automático. O botão "Salvar na planilha" aparece nos passageiros.'
            : 'Escolha de onde vem o dado de pelo menos uma coluna para ativar o botão.';
    }
    sel.addEventListener('change', async function () {
        var c = { pid: sel.value, nome: '', mapa: {}, perguntar: cfg().perguntar };
        if (!sel.value) {
            gravar(c);
            desenharMapa(null);
            aviso.textContent = 'Integração desligada.';
            return;
        }
        try {
            var lst = await listaPlanilhas(),
                p = lst.filter(function (x) {
                    return x.id === sel.value;
                })[0];
            if (!p) return;
            c.nome = p.nome;
            (p.colunas || []).forEach(function (col) {
                var s = sugestao(col);
                if (s) c.mapa[col.id] = s;
            });
            cache.pid = p.id;
            cache.p = p;
            gravar(c);
            desenharMapa(p);
        } catch (e) {
            aviso.textContent = C.erroBanco ? C.erroBanco(e) : 'Não foi possível carregar a planilha.';
        }
    });
    async function iniciar() {
        var pode = nivel() >= 2 && !!window.suporteLuaPerfil;
        card.dataset.indisp = pode ? '' : '1';
        document.dispatchEvent(new CustomEvent('notas:abasmudou'));
        if (!pode) {
            document.dispatchEvent(new CustomEvent('notasplanilha:mudou'));
            return;
        }
        try {
            var lst = await listaPlanilhas(),
                c = cfg();
            sel.textContent = '';
            var o0 = el('option', null, 'Nenhuma (desligado)');
            o0.value = '';
            sel.appendChild(o0);
            lst.forEach(function (p) {
                var o = el('option', null, p.nome);
                o.value = p.id;
                sel.appendChild(o);
            });
            sel.value = lst.some(function (p) {
                return p.id === c.pid;
            })
                ? c.pid
                : '';
            var p = sel.value ? await planilhaAtual(true) : null;
            desenharMapa(p);
            if (!sel.value) aviso.textContent = lst.length ? '' : 'Nenhuma planilha disponível para o seu papel.';
        } catch (e) {
            aviso.textContent = C.erroBanco ? C.erroBanco(e) : 'Não foi possível carregar as planilhas.';
        }
        document.dispatchEvent(new CustomEvent('notasplanilha:mudou'));
    }
    document.addEventListener('suporteLua:auth', function () {
        cache = { pid: null, p: null, lista: null };
        setTimeout(iniciar, 350);
    });
    document.addEventListener('notas:mudou', function () {
        if (!card.hidden && mapaBox.firstChild && document.activeElement && !card.contains(document.activeElement)) {
        }
    });
    P.aoMudar(function () {
        setTimeout(iniciar, 0);
    });
    setTimeout(iniciar, 600);
})();
