/* Memória e histórico do Robô Lua — exclusivos de cada agente.
   - Histórico: as últimas mensagens da pessoa (e o que o robô mostrou), para a conversa continuar de onde parou.
   - Memória: o que a pessoa mais usa (sistemas, formulários, abas), como costuma perguntar e o que ela escolheu
     quando o robô ficou em dúvida entre itens parecidos.
   Tudo é guardado primeiro neste aparelho (por conta) e sincronizado com a nuvem quando o SQL 61 existe.
   Nunca guarda dados sensíveis (CPF, e-mail, senha, números longos) nem mensagens ofensivas.
   Se qualquer parte falhar, o robô segue funcionando sem memória (nada aqui pode derrubar o portal). */
(function () {
    'use strict';
    var MAX_HIST = 60,
        MAX_ITENS = 40,
        MAX_ESC = 12,
        SYNC_MS = 20000,
        VER = 1;
    var LS = 'suporteLuaRoboMem:';
    var estado = null, // { uid, hist:[{p,t,d}], mem:{...}, sujo, nuvem:'?'|'ok'|'off' }
        timer = 0,
        carregando = null;

    function uid() {
        var p = window.suporteLuaPerfil;
        return p && (p.id || p.user_id || p.bp) ? String(p.id || p.user_id || p.bp) : '';
    }
    function sb() {
        return window.suporteLuaSb || null;
    }
    function norm(s) {
        return String(s == null ? '' : s)
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9 ]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }
    function limpa(t, n) {
        t = String(t == null ? '' : t)
            .replace(/[\u0000-\u001f]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        /* mascara tudo que lembra dado pessoal antes de guardar */
        t = t
            .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[e-mail]')
            .replace(/(?:\d[ .-]?){7,}/g, '[número]');
        return t.slice(0, n || 200);
    }
    function vazia() {
        return { v: VER, itens: {}, abas: {}, tipos: {}, esc: [], per: { n: 0, c: 0, como: 0, tam: 0 }, hora: [0, 0, 0], desde: Date.now() };
    }
    function lerLocal(u) {
        try {
            var o = JSON.parse(localStorage.getItem(LS + u) || 'null');
            if (o && typeof o === 'object')
                return {
                    hist: Array.isArray(o.hist) ? o.hist.slice(-MAX_HIST) : [],
                    mem: o.mem && typeof o.mem === 'object' ? Object.assign(vazia(), o.mem) : vazia()
                };
        } catch (e) {}
        return { hist: [], mem: vazia() };
    }
    function gravarLocal() {
        if (!estado) return;
        try {
            localStorage.setItem(LS + estado.uid, JSON.stringify({ hist: estado.hist, mem: estado.mem }));
        } catch (e) {}
    }
    function pronto() {
        var u = uid();
        if (!u) {
            estado = null;
            return false;
        }
        if (!estado || estado.uid !== u) {
            var l = lerLocal(u);
            estado = { uid: u, hist: l.hist, mem: l.mem, sujo: false, nuvem: '?', carregou: false };
        }
        return true;
    }

    /* ---------- nuvem (opcional, lazy) ---------- */
    function rpc(nome, args) {
        var c = sb();
        if (!c || !c.rpc) return Promise.resolve({ error: { message: 'sem banco' } });
        try {
            return Promise.resolve(c.rpc(nome, args || {})).then(
                function (r) {
                    return r || { error: { message: 'sem resposta' } };
                },
                function (e) {
                    return { error: e || { message: 'falha' } };
                }
            );
        } catch (e) {
            return Promise.resolve({ error: { message: 'falha' } });
        }
    }
    function mescla(a, b) {
        /* a = local, b = nuvem: soma contagens maiores, mantém o mais recente */
        var m = vazia();
        [a, b].forEach(function (x) {
            if (!x || typeof x !== 'object') return;
            ['itens', 'abas', 'tipos'].forEach(function (k) {
                var o = x[k] || {};
                Object.keys(o).forEach(function (c) {
                    var v = o[c];
                    if (typeof v === 'number') m[k][c] = Math.max(m[k][c] || 0, v);
                    else if (v && typeof v === 'object') {
                        var at = m[k][c];
                        if (!at) m[k][c] = v;
                        else {
                            at.n = Math.max(at.n || 0, v.n || 0);
                            at.u = Math.max(at.u || 0, v.u || 0);
                        }
                    }
                });
            });
            if (Array.isArray(x.esc))
                x.esc.forEach(function (e) {
                    if (
                        e &&
                        e.q &&
                        !m.esc.some(function (z) {
                            return z.q === e.q && z.t === e.t;
                        })
                    )
                        m.esc.push(e);
                });
            if (x.per) ['n', 'c', 'como', 'tam'].forEach(function (k) {
                m.per[k] = Math.max(m.per[k] || 0, Number(x.per[k]) || 0);
            });
            if (Array.isArray(x.hora))
                for (var i = 0; i < 3; i++) m.hora[i] = Math.max(m.hora[i] || 0, Number(x.hora[i]) || 0);
            if (x.desde) m.desde = Math.min(m.desde, Number(x.desde) || m.desde);
        });
        m.esc = m.esc.slice(-MAX_ESC);
        enxuga(m);
        return m;
    }
    function enxuga(m) {
        var ks = Object.keys(m.itens);
        if (ks.length > MAX_ITENS) {
            ks.sort(function (a, b) {
                return (m.itens[b].n || 0) - (m.itens[a].n || 0);
            })
                .slice(MAX_ITENS)
                .forEach(function (k) {
                    delete m.itens[k];
                });
        }
    }
    function carregar() {
        if (!pronto()) return Promise.resolve(false);
        if (estado.carregou) return Promise.resolve(true);
        if (carregando) return carregando;
        var e0 = estado;
        carregando = Promise.all([rpc('robo_mem_ler'), rpc('robo_hist_ler', { p_limite: MAX_HIST })]).then(function (rs) {
            carregando = null;
            if (estado !== e0) return false;
            e0.carregou = true;
            var m = rs[0],
                h = rs[1];
            if (m.error && h.error) {
                e0.nuvem = 'off';
                return true;
            }
            e0.nuvem = 'ok';
            if (!m.error && m.data && typeof m.data === 'object' && Object.keys(m.data).length) {
                e0.mem = mescla(e0.mem, m.data);
                e0.sujo = true;
            }
            if (!h.error && Array.isArray(h.data) && h.data.length) {
                var nuv = h.data
                    .map(function (x) {
                        return { p: x.papel === 'robo' ? 'robo' : 'eu', t: limpa(x.texto, 240), d: Date.parse(x.criado_em) || 0 };
                    })
                    .filter(function (x) {
                        return x.t;
                    });
                var vistos = {};
                e0.hist = e0.hist
                    .concat(nuv)
                    .sort(function (a, b) {
                        return a.d - b.d;
                    })
                    .filter(function (x) {
                        var k = x.p + '|' + x.t + '|' + Math.floor(x.d / 60000);
                        if (vistos[k]) return false;
                        vistos[k] = 1;
                        return true;
                    })
                    .slice(-MAX_HIST);
            }
            gravarLocal();
            return true;
        });
        return carregando;
    }
    var pendHist = [];
    function agendar() {
        if (timer) return;
        timer = setTimeout(function () {
            timer = 0;
            sincronizar();
        }, SYNC_MS);
    }
    function sincronizar() {
        if (!estado || estado.nuvem === 'off' || !estado.carregou) return Promise.resolve();
        var e0 = estado,
            lote = pendHist.splice(0, pendHist.length),
            tarefas = [];
        if (lote.length)
            tarefas.push(
                rpc('robo_hist_gravar', {
                    p_itens: lote.map(function (x) {
                        return { papel: x.p, texto: x.t };
                    })
                }).then(function (r) {
                    if (r.error) e0.nuvem = 'off';
                })
            );
        if (e0.sujo) {
            e0.sujo = false;
            tarefas.push(
                rpc('robo_mem_salvar', { p_dados: e0.mem }).then(function (r) {
                    if (r.error) e0.nuvem = 'off';
                })
            );
        }
        return Promise.all(tarefas).catch(function () {});
    }
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) sincronizar();
    });
    window.addEventListener('pagehide', function () {
        sincronizar();
    });
    document.addEventListener('suporteLua:auth', function () {
        estado = null;
        pendHist = [];
        carregando = null;
    });

    /* ---------- registrar ---------- */
    function registrar(papel, texto) {
        try {
            if (!pronto()) return;
            var t = limpa(texto, papel === 'eu' ? 200 : 240);
            if (!t) return;
            var x = { p: papel === 'robo' ? 'robo' : 'eu', t: t, d: Date.now() };
            estado.hist.push(x);
            if (estado.hist.length > MAX_HIST) estado.hist.shift();
            pendHist.push(x);
            if (pendHist.length > 40) pendHist.shift();
            if (papel === 'eu') {
                var per = estado.mem.per,
                    n = norm(t);
                per.n++;
                per.tam += Math.min(120, n.length);
                if (/^(como|passo a passo|procedimento|o que fazer)\b|\bcomo (fazer|faco|faz|funciona|emitir|reemitir|cancelar|remarcar)\b/.test(n))
                    per.como++;
                var h = new Date().getHours();
                estado.mem.hora[h < 12 ? 0 : h < 18 ? 1 : 2]++;
            }
            estado.sujo = true;
            gravarLocal();
            agendar();
        } catch (e) {}
    }
    function chaveItem(e) {
        return norm(e.tipo + ' ' + e.titulo).slice(0, 80);
    }
    /* o robô mostrou/abriu este item para a pessoa */
    function uso(e, peso) {
        try {
            if (!e || !e.titulo || !pronto()) return;
            var m = estado.mem,
                k = chaveItem(e),
                it = m.itens[k] || (m.itens[k] = { t: String(e.titulo).slice(0, 80), tp: String(e.tipo || ''), ab: String(e.tab || ''), n: 0, u: 0 });
            it.n += peso || 1;
            it.u = Date.now();
            if (e.tab) m.abas[e.tab] = (m.abas[e.tab] || 0) + 1;
            if (e.tipo) m.tipos[e.tipo] = (m.tipos[e.tipo] || 0) + 1;
            enxuga(m);
            estado.sujo = true;
            gravarLocal();
            agendar();
        } catch (er) {}
    }
    /* a pessoa escolheu entre itens parecidos: guarda a escolha para desempatar da próxima vez */
    function escolha(pergunta, e) {
        try {
            if (!e || !pronto()) return;
            var q = limpa(norm(pergunta), 80);
            if (!q) return;
            var m = estado.mem;
            m.esc = m.esc.filter(function (z) {
                return z.q !== q;
            });
            m.esc.push({ q: q, t: String(e.titulo).slice(0, 80), tp: String(e.tipo || '') });
            if (m.esc.length > MAX_ESC) m.esc.shift();
            uso(e, 2);
        } catch (er) {}
    }
    /* escolha anterior para uma pergunta igual (mesmas palavras) */
    function escolhaAnterior(pergunta) {
        try {
            if (!pronto()) return null;
            var q = limpa(norm(pergunta), 80);
            for (var i = estado.mem.esc.length - 1; i >= 0; i--) if (estado.mem.esc[i].q === q) return estado.mem.esc[i];
        } catch (e) {}
        return null;
    }
    function peso(e) {
        try {
            if (!e || !pronto()) return 0;
            var it = estado.mem.itens[chaveItem(e)];
            return it ? it.n || 0 : 0;
        } catch (er) {
            return 0;
        }
    }

    /* ---------- resumo para a IA (curto, sem dados pessoais) ---------- */
    function topo(o, n) {
        return Object.keys(o)
            .sort(function (a, b) {
                return (o[b].n || o[b]) - (o[a].n || o[a]);
            })
            .slice(0, n);
    }
    function contexto() {
        try {
            if (!pronto()) return null;
            var m = estado.mem,
                ks = topo(m.itens, 6),
                out = {};
            if (ks.length)
                out.mais_usados = ks.map(function (k) {
                    return m.itens[k].t + ' (' + m.itens[k].tp + ', ' + m.itens[k].n + 'x)';
                });
            if (m.esc.length)
                out.escolhas = m.esc.slice(-4).map(function (z) {
                    return z.q + ' => ' + z.t;
                });
            var per = m.per;
            if (per.n >= 5) {
                out.estilo =
                    (per.como / per.n > 0.4 ? 'costuma pedir passo a passo' : 'costuma pedir direto o item') +
                    '; frases ' +
                    (per.tam / per.n < 28 ? 'curtas' : 'longas');
            }
            return Object.keys(out).length ? out : null;
        } catch (e) {
            return null;
        }
    }
    function historico(n) {
        return pronto() ? estado.hist.slice(-(n || 10)) : [];
    }
    function resumoTexto() {
        if (!pronto()) return 'Entre na sua conta para eu guardar uma memória só sua.';
        var m = estado.mem,
            per = m.per,
            ks = topo(m.itens, 5),
            ab = topo(m.abas, 3);
        if (!ks.length && per.n < 3) return 'Ainda estou conhecendo você. Quanto mais você me usa, melhor eu entendo o que você procura.';
        var l = [];
        if (ks.length)
            l.push(
                'Você mais usa: ' +
                    ks
                        .map(function (k) {
                            return m.itens[k].t + ' (' + m.itens[k].n + 'x)';
                        })
                        .join(', ') +
                    '.'
            );
        if (ab.length) l.push('Abas preferidas: ' + ab.join(', ') + '.');
        if (per.n >= 5)
            l.push(
                per.como / per.n > 0.4
                    ? 'Você costuma pedir o passo a passo.'
                    : 'Você costuma ir direto ao item que procura.'
            );
        if (m.esc.length) l.push('Lembro de ' + m.esc.length + ' escolhas suas para não confundir itens de nome parecido.');
        l.push('Isso fica só na sua conta. Você pode apagar quando quiser.');
        return l.join('\n');
    }
    function esquecer() {
        if (!pronto()) return Promise.resolve(false);
        estado.hist = [];
        estado.mem = vazia();
        estado.sujo = false;
        pendHist = [];
        gravarLocal();
        try {
            localStorage.removeItem(LS + estado.uid);
        } catch (e) {}
        return rpc('robo_mem_zerar').then(function () {
            return true;
        });
    }

    window.RoboMemoria = {
        carregar: carregar,
        registrar: registrar,
        uso: uso,
        escolha: escolha,
        escolhaAnterior: escolhaAnterior,
        peso: peso,
        contexto: contexto,
        historico: historico,
        resumo: resumoTexto,
        esquecer: esquecer,
        sincronizar: sincronizar
    };
})();
