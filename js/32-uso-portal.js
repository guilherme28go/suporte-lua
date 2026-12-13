(function () {
    'use strict';
    var DIA_KEY = 'suporteLuaUsoDia',
        ultimoSabre = 0,
        cache = null,
        cacheTs = 0;
    function sb() {
        return window.suporteLuaSb || (window.PortalCore && window.PortalCore.sb && window.PortalCore.sb()) || null;
    }
    function hoje() {
        var d = new Date();
        try {
            return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
        } catch (e) {
            return d.toISOString().slice(0, 10);
        }
    }
    function registrar(tipo) {
        var c = sb();
        if (!c) return Promise.resolve(false);
        return Promise.resolve(c.rpc('registrar_uso', { p_tipo: tipo })).then(
            function (r) {
                cache = null;
                return !(r && r.error);
            },
            function () {
                return false;
            }
        );
    }

    function contarAcesso(tentativa) {
        var h = hoje(),
            ja = null;
        try {
            ja = localStorage.getItem(DIA_KEY);
        } catch (e) {
            return;
        }
        if (ja === h) return;
        if (!sb()) {
            if ((tentativa || 0) < 20)
                setTimeout(function () {
                    contarAcesso((tentativa || 0) + 1);
                }, 750);
            return;
        }
        registrar('acesso').then(function (ok) {
            if (ok) {
                try {
                    localStorage.setItem(DIA_KEY, h);
                } catch (e) {}
            }
        });
    }

    function vigiarSabre() {
        var r = document.getElementById('sbResumo');
        if (!r || !window.MutationObserver) return;
        new MutationObserver(function () {
            if (!r.firstElementChild && !r.textContent.trim()) return;
            var t = Date.now();
            if (t - ultimoSabre < 4000) return;
            ultimoSabre = t;
            registrar('sabre');
            cache = null;
        }).observe(r, { childList: true });
    }

    var anon = null;
    function anonimo() {
        try {
            var cfg = window.PORTAL_CONFIG || {},
                lib = window.supabase;
            if (!lib || !lib.createClient || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) return null;
            if (!anon)
                anon = lib.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
                    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
                });
            return anon;
        } catch (e) {
            return null;
        }
    }
    function chamar(c, dias) {
        return Promise.resolve()
            .then(function () {
                return c.rpc('uso_portal', { p_dias: dias });
            })
            .then(
                function (r) {
                    return r || { error: { message: 'sem resposta' } };
                },
                function (e) {
                    return { error: { message: String((e && e.message) || e || 'falha de rede') } };
                }
            );
    }
    function falha(r) {
        var er = (r && r.error) || {},
            msg = String(er.message || '');
        return {
            erro: true,
            semFuncao: /uso_portal|function|schema cache/i.test(msg),
            detalhe: (er.code ? er.code + ': ' : '') + msg.slice(0, 160)
        };
    }
    function buscar(dias) {
        if (cache && Date.now() - cacheTs < 60000) return Promise.resolve(cache);
        var c = sb() || anonimo();
        if (!c) return Promise.resolve({ erro: true, detalhe: 'sem conexão com o banco' });
        function ok(r) {
            cache = { linhas: r.data || [] };
            cacheTs = Date.now();
            return cache;
        }
        return chamar(c, dias || 30).then(function (r) {
            if (!r.error) return ok(r);
            var a = anonimo();
            if (!a || a === c) return falha(r);
            return chamar(a, dias || 30).then(function (r2) {
                return r2.error ? falha(r) : ok(r2);
            });
        });
    }
    function el(tag, cls, txt) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (txt != null) n.textContent = txt;
        return n;
    }
    function fmt(n) {
        return Number(n || 0).toLocaleString('pt-BR');
    }
    function dm(iso) {
        var p = iso.split('-');
        return p[2] + '/' + p[1];
    }

    function cartao(host, opts) {
        opts = opts || {};
        host.textContent = '';
        var corpo = el('div', 'uso-corpo');
        corpo.appendChild(el('p', 'uso-msg', 'Carregando números de uso…'));
        host.appendChild(corpo);
        buscar(30).then(function (d) {
            corpo.textContent = '';
            if (opts.depois) opts.depois(!d.erro);
            if (d.erro) {
                corpo.appendChild(
                    el(
                        'p',
                        'uso-msg',
                        d.semFuncao
                            ? 'Os contadores ainda não foram ativados neste portal (falta rodar o SQL 23, o SQL 43 e o SQL 51).'
                            : 'Não foi possível carregar os números de uso agora.'
                    )
                );
                if (d.detalhe && !d.semFuncao) corpo.appendChild(el('p', 'uso-msg', 'Detalhe técnico: ' + d.detalhe));
                return;
            }
            var por = { acesso: {}, sabre: {}, atestado: {}, robo: {}, robo_sofia: {}, robo_util: {}, robo_inutil: {} };
            d.linhas.forEach(function (l) {
                if (por[l.tipo]) por[l.tipo][l.dia] = Number(l.n);
            });
            var dias = [];
            var base = new Date(hoje() + 'T12:00:00');
            for (var i = 13; i >= 0; i--) {
                var x = new Date(base.getTime() - i * 86400000);
                dias.push(x.toISOString().slice(0, 10));
            }
            var soma = function (t, lista) {
                return lista.reduce(function (a, k) {
                    return a + (por[t][k] || 0);
                }, 0);
            };
            var todos30 = Object.keys(por.acesso).concat(
                Object.keys(por.sabre),
                Object.keys(por.atestado),
                Object.keys(por.robo),
                Object.keys(por.robo_sofia),
                Object.keys(por.robo_util),
                Object.keys(por.robo_inutil)
            );
            var a30 = Object.keys(por.atestado).reduce(function (a, k) {
                return a + por.atestado[k];
            }, 0);
            var h = hoje(),
                a14 = soma('acesso', dias),
                s14 = soma('sabre', dias),
                t14 = soma('atestado', dias),
                r14 = soma('robo', dias),
                f14 = soma('robo_sofia', dias),
                u14 = soma('robo_util', dias),
                n14 = soma('robo_inutil', dias);
            var tiles = el('div', 'uso-tiles');
            [
                ['Acessos hoje', fmt(por.acesso[h] || 0)],
                ['Média diária (14 dias)', fmt(Math.round(a14 / 14))],
                ['Acessos em 14 dias', fmt(a14)],
                ['Sabre hoje', fmt(por.sabre[h] || 0)],
                ['Sabre (14 dias)', fmt(s14)],
                ['Atestados hoje', fmt(por.atestado[h] || 0)],
                ['Atestados (14 dias)', fmt(t14)],
                ['Atestados (30 dias)', fmt(a30)],
                ['Robô hoje', fmt(por.robo[h] || 0)],
                ['Robô (14 dias)', fmt(r14)],
                ['Robô → Copilot Sofia hoje', fmt(por.robo_sofia[h] || 0)],
                ['Robô → Copilot Sofia (14 dias)', fmt(f14)],
                ['Robô: "ajudou" (14 dias)', fmt(u14)],
                ['Robô: "não ajudou" (14 dias)', fmt(n14)]
            ].forEach(function (t) {
                var c = el('div', 'uso-tile');
                c.appendChild(el('strong', null, t[1]));
                c.appendChild(el('span', null, t[0]));
                tiles.appendChild(c);
            });
            corpo.appendChild(tiles);
            var max = Math.max.apply(
                null,
                dias
                    .map(function (k) {
                        return por.acesso[k] || 0;
                    })
                    .concat([1])
            );
            var graf = el('div', 'uso-graf');
            graf.setAttribute('role', 'img');
            graf.setAttribute('aria-label', 'Acessos por dia nos últimos 14 dias');
            dias.forEach(function (k) {
                var v = por.acesso[k] || 0,
                    col = el('div', 'uso-col'),
                    barra = el('span', 'uso-barra' + (k === h ? ' is-hoje' : ''));
                barra.style.height = Math.max(v ? 6 : 2, Math.round((v / max) * 100)) + '%';
                barra.title = dm(k) + ': ' + fmt(v) + ' acessos';
                col.appendChild(el('em', 'uso-val', v ? fmt(v) : ''));
                col.appendChild(barra);
                col.appendChild(el('small', null, dm(k).slice(0, 2)));
                graf.appendChild(col);
            });
            corpo.appendChild(graf);
            if (!todos30.length)
                corpo.appendChild(
                    el(
                        'p',
                        'uso-msg',
                        'Os contadores começaram agora; os números vão aparecendo conforme o portal é usado.'
                    )
                );
            corpo.appendChild(
                el(
                    'p',
                    'uso-nota',
                    'Números reais e anônimos: cada navegador conta no máximo 1 acesso por dia (por isso é uma estimativa de pessoas, não de cliques), cada análise do Agente Sabre conta 1 e cada resultado do validador de atestados conta 1, cada pergunta feita ao Robô Lua conta 1 cada encaminhamento do robô ao Copilot Sofia conta 1 e cada "ajudou / não ajudou" no robô conta 1. As únicas frases guardadas são perguntas que o robô não soube responder (ou que o agente marcou como "não ajudou"), sem nome nem BP, numa fila que só os desenvolvedores veem. O texto das perguntas feitas à IA do robô não é guardado. Nenhum nome, BP, IP ou texto analisado é guardado.'
                )
            );
        });
    }
    window.PortalUso = { cartao: cartao, registrar: registrar };

    var tr = document.getElementById('trUso');
    if (tr) {
        var h2 = tr.querySelector('.uso-host');
        if (h2) {
            var painel = document.getElementById('transparencia'),
                ok = false,
                tent = 0,
                ult = 0,
                pintar = function () {
                    ult = Date.now();
                    cartao(h2, {
                        depois: function (certo) {
                            ok = certo;
                            if (!certo && tent++ < 6)
                                setTimeout(function () {
                                    if (visivel()) pintar();
                                }, 1500 * tent);
                        }
                    });
                },
                visivel = function () {
                    return !!painel && !painel.hidden;
                };
            if (painel)
                new MutationObserver(function () {
                    if (visivel() && (!ok || Date.now() - ult > 60000)) {
                        tent = 0;
                        pintar();
                    }
                }).observe(painel, { attributes: true, attributeFilter: ['hidden'] });
            ['portal:pronto', 'suporteLua:auth'].forEach(function (ev) {
                document.addEventListener(ev, function () {
                    if (!ok && visivel()) pintar();
                });
            });
            document.addEventListener('portal:aba', function (e) {
                if (e && e.detail === 'transparencia') pintar();
            });
            if (visivel()) pintar();
        }
    }
    contarAcesso(0);
    vigiarSabre();
})();
