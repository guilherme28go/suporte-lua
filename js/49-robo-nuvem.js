/* Robô Lua na nuvem: perfil por conta (Supabase), estilo, permissões por papel, caixas editáveis por desenvolvedores,
   leitura completa do texto do portal e passo a passo "como fazer". Carrega depois de 45-robo.js.
   Tudo é opcional: se o SQL 59 ainda não foi rodado, o robô continua funcionando como antes (só no navegador). */
(function () {
    'use strict';
    var d = document;
    function R() {
        return window.Robo || null;
    }
    function banco() {
        return window.suporteLuaSb || null;
    }
    function nivel() {
        return Number(window.suporteLuaNivel) || 0;
    }
    function bp() {
        var p = window.suporteLuaPerfil;
        return p && p.bp ? String(p.bp) : '';
    }
    /* Economia de requisições do Supabase: listas do robô ficam 30 min no aparelho e só são buscadas quando o robô é usado */
    var TTL = 1800000;
    function quemE() {
        return bp() || 'anon';
    }
    function cacheKey(n) {
        return 'portal_rn_' + n + '_' + quemE();
    }
    function limparCache() {
        try {
            Object.keys(localStorage).forEach(function (k) {
                if (k.indexOf('portal_rn_') === 0) localStorage.removeItem(k);
            });
        } catch (e) {}
    }
    function rpcC(nome) {
        try {
            var o = JSON.parse(localStorage.getItem(cacheKey(nome)) || 'null');
            if (o && Array.isArray(o.d) && Date.now() - o.t < TTL) return Promise.resolve({ data: o.d, error: null });
        } catch (e) {}
        return rpc(nome).then(function (r) {
            if (r && !r.error && Array.isArray(r.data)) {
                try {
                    localStorage.setItem(cacheKey(nome), JSON.stringify({ t: Date.now(), d: r.data }));
                } catch (e) {}
            }
            return r;
        });
    }
    function rpc(nome, args) {
        var c = banco();
        if (!c) return Promise.resolve({ error: { message: 'sem banco' } });
        try {
            return Promise.resolve(c.rpc(nome, args || {})).then(
                function (r) {
                    if (r && !r.error && /_(salvar|remover)$/.test(nome) && nome !== 'robo_perfil_salvar') limparCache();
                    return r || { error: { message: 'sem resposta' } };
                },
                function (e) {
                    return { error: e || { message: 'erro' } };
                }
            );
        } catch (e) {
            return Promise.resolve({ error: { message: 'erro' } });
        }
    }
    function el(t, c, x) {
        var n = d.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    function norm(s) {
        return String(s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9 ]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }
    function ico(n) {
        return R() && R().ic ? R().ic(n) : d.createTextNode('');
    }
    function btn(icone, texto, fn, cls) {
        var b = el('button', 'rb-nv-bt' + (cls ? ' ' + cls : ''));
        b.type = 'button';
        if (icone) b.appendChild(ico(icone));
        b.appendChild(el('span', null, texto));
        b.addEventListener('click', fn);
        return b;
    }

    /* ------------------------------------------------------------------ PERMISSÕES */
    /* 1 = agente, 2 = administrador, 3 = desenvolvedor. Os desenvolvedores mudam isto no painel do robô. */
    var PADRAO = {
        buscar: 1,
        ensinar_portal: 1,
        dica_carimbo: 1,
        ia_perguntas: 1,
        melhorar_texto: 1,
        preencher_campos: 1,
        criar_script_ia: 2,
        enviar_ao_agente: 2,
        planilhas: 2,
        ver_funcoes_admin: 2,
        ensinar_robo: 3,
        editar_caixas: 3,
        editar_conhecimento: 3,
        manutencao_site: 3,
        ver_uso_ia: 3
    };
    var SO_DEV = { ensinar_robo: 1, editar_caixas: 1, editar_conhecimento: 1, manutencao_site: 1 };
    var PERM = { linhas: [], mapa: {} };
    function nivelMin(a) {
        garantir();
        if (SO_DEV[a]) return 3;
        var v = PERM.mapa[a];
        if (v == null) v = PADRAO[a];
        return v == null ? 3 : Number(v);
    }
    function carregarPerm() {
        return rpcC('robo_permissoes_ler').then(function (r) {
            if (r.error || !Array.isArray(r.data)) return;
            PERM.linhas = r.data;
            PERM.mapa = {};
            r.data.forEach(function (x) {
                PERM.mapa[x.acao] = x.nivel_min;
            });
        });
    }

    /* ------------------------------------------------------------------ PERFIL NA NUVEM */
    var CAMPOS = [
        'xp',
        'ajudas',
        'intro',
        'visitas',
        'bt',
        'ia',
        'iaOff',
        'iaAviso',
        'dicas',
        'diretas',
        'expl',
        'xpDia',
        'viol',
        'estilo',
        'perg',
        'dicaUlt',
        'rever'
    ];
    var sincronizado = false,
        sincBp = '',
        tmrEnvio = 0,
        sincEmCurso = null;
    function pacote() {
        var P = R() && R()._p ? R()._p() : null;
        if (!P) return null;
        var o = {};
        CAMPOS.forEach(function (k) {
            if (P[k] !== undefined) o[k] = P[k];
        });
        return o;
    }
    function agendar() {
        if (!sincronizado || !bp()) return;
        clearTimeout(tmrEnvio);
        tmrEnvio = setTimeout(enviar, 4000);
    }
    function enviar() {
        clearTimeout(tmrEnvio);
        if (!sincronizado || !bp() || bp() !== sincBp) return Promise.resolve();
        var p = pacote();
        if (!p) return Promise.resolve();
        return rpc('robo_perfil_salvar', { p: p });
    }
    function sincronizar() {
        if (!bp() || !banco()) {
            sincronizado = false;
            sincBp = '';
            return Promise.resolve();
        }
        if (sincronizado && sincBp === bp()) return Promise.resolve();
        if (sincEmCurso) return sincEmCurso;
        var meu = bp();
        sincEmCurso = rpc('robo_perfil_ler')
            .then(function (r) {
                if (bp() !== meu) return;
                if (r.error) return; /* SQL 59 ainda não rodou: segue só com o navegador */
                if (R() && R()._mesclar) R()._mesclar(r.data || {});
                sincronizado = true;
                sincBp = meu;
                return enviar();
            })
            .then(
                function () {
                    sincEmCurso = null;
                },
                function () {
                    sincEmCurso = null;
                }
            );
        return sincEmCurso;
    }

    /* ------------------------------------------------------------------ ESTILO DO AGENTE */
    var ESTILOS = [
        ['amigavel', 'Amigável', 'smile', 'Simpático, com abertura gentil (padrão).'],
        ['direto', 'Direto ao ponto', 'arrow-right', 'Respostas curtas; o resto fica em "Ver completo".'],
        ['detalhado', 'Detalhado', 'list-checks', 'Mais explicação e passos.'],
        ['professor', 'Professor', 'graduation-cap', 'Explica o porquê e confere se ficou claro.'],
        ['formal', 'Formal', 'briefcase', 'Tom profissional, sem gírias.']
    ];
    function estilo() {
        var P = R() && R()._p ? R()._p() : null;
        var e = P && P.estilo;
        return ESTILOS.some(function (x) {
            return x[0] === e;
        })
            ? e
            : 'amigavel';
    }
    function definirEstilo(e) {
        var P = R()._p();
        P.estilo = e;
        R()._salvar();
        var nome = ESTILOS.filter(function (x) {
            return x[0] === e;
        })[0][1];
        R().dizerCom('Pronto! A partir de agora eu falo no estilo "' + nome + '". Você pode trocar quando quiser.');
    }
    function escolherEstilo() {
        var bts = ESTILOS.map(function (x) {
            return {
                i: x[2],
                t: x[1] + (x[0] === estilo() ? ' (atual)' : ''),
                uma: true,
                f: function () {
                    definirEstilo(x[0]);
                }
            };
        });
        R().dizerCom(
            'Como você prefere que eu fale? ' +
                ESTILOS.map(function (x) {
                    return x[1] + ': ' + x[3];
                }).join(' ') +
                ' Isso fica salvo na sua conta.',
            bts
        );
    }
    var cheio = false;
    function moldar(texto, botoes, extra) {
        var e = estilo(),
            t = String(texto || ''),
            b = botoes;
        if (cheio) {
            cheio = false;
            return null;
        }
        if (extra || t.length < 40) return null;
        if (e === 'direto' && t.length > 260 && !/\n\s*[-•\d]/.test(t.slice(0, 120))) {
            var fr = t.split(/(?<=[.!?])\s+/),
                curto = '';
            for (var i = 0; i < fr.length && curto.length + fr[i].length <= 230; i++) curto += (curto ? ' ' : '') + fr[i];
            if (curto.length >= 40 && curto.length < t.length - 40) {
                b = (botoes || []).slice();
                b.unshift({
                    i: 'arrow-right',
                    t: 'Ver completo',
                    uma: true,
                    f: function () {
                        cheio = true;
                        R().dizerCom(t);
                    }
                });
                return { t: curto, b: b };
            }
        }
        if ((e === 'detalhado' || e === 'professor') && t.length > 80 && !/[?]\s*$/.test(t) && !/^Aviso|^Hoje/.test(t))
            return {
                t:
                    t +
                    (e === 'professor'
                        ? '\n\nFicou claro? Se quiser, peça "passo a passo" que eu explico com calma.'
                        : '\n\nSe quiser mais detalhes, peça "passo a passo".'),
                b: botoes
            };
        if (e === 'formal') {
            var f = t.replace(/^(Oi|Olá),? /, 'Olá, ').replace(/\bvaleu\b/gi, 'obrigado');
            if (f !== t) return { t: f, b: botoes };
        }
        return null;
    }

    /* ------------------------------------------------------------------ PERGUNTAS REPETIDAS (por agente) */
    function perguntou(ck) {
        var P = R() && R()._p ? R()._p() : null;
        if (!P || !ck) return 0;
        P.perg = P.perg || {};
        var agora = Date.now(),
            x = P.perg[ck];
        if (!x || agora - x.t > 86400000) x = { n: 0, t: agora };
        x.n++;
        x.t = agora;
        P.perg[ck] = x;
        var ks = Object.keys(P.perg);
        if (ks.length > 50) {
            ks.sort(function (a, b) {
                return P.perg[a].t - P.perg[b].t;
            })
                .slice(0, ks.length - 40)
                .forEach(function (k) {
                    delete P.perg[k];
                });
        }
        R()._salvar();
        return x.n;
    }

    /* ------------------------------------------------------------------ CAIXAS EDITÁVEIS */
    var CX = {};
    function chaveOk(s) {
        return String(s || '')
            .toLowerCase()
            .replace(/[^a-z0-9_.:-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 80);
    }
    function carregarCx() {
        return rpcC('robo_caixas_ler').then(function (r) {
            if (r.error || !Array.isArray(r.data)) return;
            CX = {};
            r.data.forEach(function (x) {
                CX[x.chave] = x;
            });
            d.querySelectorAll('.rb-box,.rb-rbox').forEach(function (c) {
                if (c._rbk) aplicarCx(c, c._rbk);
            });
        });
    }
    function iconeOk(n) {
        n = String(n || '').toLowerCase();
        return /^[a-z0-9-]{2,30}$/.test(n) && !!d.getElementById('i-' + n) ? n : '';
    }
    function cfgDe(chaves) {
        var o = {};
        chaves.forEach(function (k) {
            var x = CX[k];
            if (!x) return;
            ['icone', 'cor', 'titulo', 'texto'].forEach(function (f) {
                if (x[f]) o[f] = x[f];
            });
        });
        return o;
    }
    function aplicarCx(c, chaves) {
        var resp = !!c.classList.contains('rb-rbox'),
            h = c.querySelector(resp ? '.rb-rbox-ic' : '.rb-box-ico'),
            t = c.querySelector(resp ? '.rb-rbox-hd strong' : '.rb-box-tit strong'),
            tx = c.querySelector(resp ? '.rb-rbox-tx' : null);
        if (!c._rbo) {
            c._rbo = {
                ico: h && h.firstChild ? h.firstChild.cloneNode(true) : null,
                tit: t ? t.textContent : '',
                tx: tx ? tx.cloneNode(true) : null
            };
        }
        var o = cfgDe(chaves);
        if (o.cor && /^#[0-9a-f]{6}$/i.test(o.cor)) {
            c.style.setProperty('--rb-cx-cor', o.cor);
            c.classList.add('rb-cx-cor');
        } else {
            c.style.removeProperty('--rb-cx-cor');
            c.classList.remove('rb-cx-cor');
        }
        if (h) {
            h.textContent = '';
            var n = iconeOk(o.icone);
            if (n) h.appendChild(ico(n));
            else if (c._rbo.ico) h.appendChild(c._rbo.ico.cloneNode(true));
        }
        if (resp && t) t.textContent = o.titulo || c._rbo.tit;
        if (resp && tx && c._rbo.tx) {
            var novo = c._rbo.tx.cloneNode(true);
            if (o.texto) {
                novo.textContent = '';
                o.texto.split(/\n{2,}/).forEach(function (par) {
                    var p = el('p');
                    par.split('\n').forEach(function (ln, k) {
                        if (k) p.appendChild(d.createElement('br'));
                        p.appendChild(d.createTextNode(ln));
                    });
                    novo.appendChild(p);
                });
            }
            tx.replaceWith(novo);
        }
        var nota = c.querySelector('.rb-cx-nota');
        if (!resp && o.texto) {
            if (!nota) {
                nota = el('p', 'rb-cx-nota');
                var ac = c.querySelector('.rb-box-ac');
                c.insertBefore(nota, ac && ac.nextSibling ? ac.nextSibling : null);
            }
            nota.textContent = o.texto;
        } else if (nota) nota.remove();
    }

    var CORES = ['#1b0088', '#e8114b', '#0a8f5a', '#d98a00', '#1f6feb', '#5b6270'];
    function listaIcones() {
        var l = [];
        d.querySelectorAll('symbol[id^="i-"]').forEach(function (s) {
            l.push(s.id.slice(2));
        });
        return l.sort();
    }
    /* Formulário de edição. opcoes: [{chave, rotulo, titulo:boolean, texto:boolean}] */
    function editor(opcoes, aoSalvar) {
        var f = el('div', 'rb-cxed'),
            msg = el('p', 'rb-cxed-msg'),
            sel = el('select', 'rb-cxed-in');
        opcoes.forEach(function (o, i) {
            var op = el('option', null, o.rotulo);
            op.value = String(i);
            sel.appendChild(op);
        });
        var iconeSel = '',
            cor = '',
            grade = el('div', 'rb-cxed-grade'),
            inCor = el('input', 'rb-cxed-cor'),
            inTit = el('input', 'rb-cxed-in'),
            inTx = el('textarea', 'rb-cxed-in');
        inCor.type = 'color';
        inTit.maxLength = 100;
        inTit.placeholder = 'Título da caixa (vazio = original)';
        inTx.maxLength = 1200;
        inTx.rows = 4;
        function lab(t, n) {
            var l = el('label', 'rb-cxed-lab', t);
            l.appendChild(n);
            return l;
        }
        function marcar() {
            grade.querySelectorAll('button').forEach(function (b) {
                b.classList.toggle('is-on', b.getAttribute('data-ic') === iconeSel);
            });
        }
        listaIcones().forEach(function (n) {
            var b = el('button', 'rb-cxed-ic');
            b.type = 'button';
            b.title = n;
            b.setAttribute('aria-label', 'Ícone ' + n);
            b.setAttribute('data-ic', n);
            b.appendChild(ico(n));
            b.addEventListener('click', function () {
                iconeSel = iconeSel === n ? '' : n;
                marcar();
            });
            grade.appendChild(b);
        });
        var linhaCor = el('div', 'rb-cxed-linha');
        CORES.forEach(function (c) {
            var b = el('button', 'rb-cxed-sw');
            b.type = 'button';
            b.style.background = c;
            b.setAttribute('aria-label', 'Cor ' + c);
            b.addEventListener('click', function () {
                cor = c;
                inCor.value = c;
            });
            linhaCor.appendChild(b);
        });
        inCor.addEventListener('input', function () {
            cor = inCor.value;
        });
        linhaCor.appendChild(inCor);
        linhaCor.appendChild(
            btn(
                'x',
                'Sem cor',
                function () {
                    cor = '';
                },
                'rb-nv-bt--s'
            )
        );
        function carregarCampos() {
            var o = opcoes[Number(sel.value)] || opcoes[0],
                x = CX[o.chave] || {};
            iconeSel = x.icone || '';
            cor = x.cor || '';
            inCor.value = cor || '#1b0088';
            inTit.value = x.titulo || '';
            inTx.value = x.texto || '';
            tituloL.hidden = !o.titulo;
            txL.firstChild.textContent = o.texto === 'nota' ? 'Aviso extra abaixo da caixa' : 'Texto da resposta (vazio = original)';
            marcar();
        }
        var tituloL = lab('Título', inTit),
            txL = lab('Texto', inTx);
        if (opcoes.length > 1) f.appendChild(lab('O que editar', sel));
        f.appendChild(lab('Ícone', grade));
        f.appendChild(lab('Cor', linhaCor));
        f.appendChild(tituloL);
        f.appendChild(txL);
        sel.addEventListener('change', carregarCampos);
        var ac = el('div', 'rb-cxed-ac');
        ac.appendChild(
            btn(
                'check',
                'Salvar',
                function () {
                    var o = opcoes[Number(sel.value)] || opcoes[0];
                    msg.textContent = 'Salvando…';
                    rpc('robo_caixa_salvar', {
                        p_chave: o.chave,
                        p_icone: iconeSel,
                        p_cor: cor,
                        p_titulo: o.titulo ? inTit.value : '',
                        p_texto: inTx.value
                    }).then(function (r) {
                        if (r.error) {
                            msg.textContent = /so_desenvolvedor/.test(r.error.message || '')
                                ? 'Só desenvolvedores editam as caixas.'
                                : /function|schema|does not exist/i.test(r.error.message || '')
                                  ? 'Falta rodar o SQL 59 no Supabase.'
                                  : 'Não salvou: ' + (r.error.message || 'erro');
                            msg.className = 'rb-cxed-msg is-err';
                            return;
                        }
                        CX[o.chave] = {
                            chave: o.chave,
                            icone: iconeSel,
                            cor: cor,
                            titulo: o.titulo ? inTit.value : '',
                            texto: inTx.value
                        };
                        msg.className = 'rb-cxed-msg';
                        msg.textContent = 'Salvo. Todos os agentes veem em até alguns minutos.';
                        if (aoSalvar) aoSalvar();
                    });
                },
                'rb-nv-bt--p'
            )
        );
        ac.appendChild(
            btn(
                'trash-2',
                'Voltar ao original',
                function () {
                    var o = opcoes[Number(sel.value)] || opcoes[0];
                    rpc('robo_caixa_remover', { p_chave: o.chave }).then(function (r) {
                        if (r.error) {
                            msg.textContent = 'Não consegui remover.';
                            msg.className = 'rb-cxed-msg is-err';
                            return;
                        }
                        delete CX[o.chave];
                        carregarCampos();
                        msg.className = 'rb-cxed-msg';
                        msg.textContent = 'Voltou ao original.';
                        if (aoSalvar) aoSalvar();
                    });
                },
                'rb-nv-bt--s'
            )
        );
        f.appendChild(ac);
        f.appendChild(msg);
        carregarCampos();
        return f;
    }

    /* chamado pelo 45-robo.js depois de montar cada caixa */
    function caixa(c, chaves, info) {
        try {
            var ch = chaves.slice();
            if (info && info.slug) ch.push('resp:' + chaveOk(info.slug));
            c._rbk = ch;
            aplicarCx(c, ch);
            if (R() && R().pode && R().pode('editar_caixas')) {
                var cab = c.querySelector('.rb-box-cab,.rb-rbox-hd');
                if (cab && !cab.querySelector('.rb-cx-edit')) {
                    var b = el('button', 'rb-cx-edit');
                    b.type = 'button';
                    b.title = 'Editar esta caixa (desenvolvedores)';
                    b.setAttribute('aria-label', 'Editar esta caixa');
                    b.appendChild(ico('pencil'));
                    var aberto = null;
                    b.addEventListener('click', function () {
                        if (aberto) {
                            aberto.remove();
                            aberto = null;
                            return;
                        }
                        var ops = [];
                        if (info && info.slug)
                            ops.push({
                                chave: 'resp:' + chaveOk(info.slug),
                                rotulo: 'Só esta resposta',
                                titulo: true,
                                texto: 'resp'
                            });
                        ops.push({
                            chave: chaves[0],
                            rotulo: info && info.rotulo ? info.rotulo : 'Todas as caixas deste tipo',
                            titulo: false,
                            texto: 'nota'
                        });
                        aberto = editor(ops, function () {
                            aplicarCx(c, ch);
                        });
                        c.appendChild(aberto);
                    });
                    cab.appendChild(b);
                }
            }
        } catch (e) {}
        return c;
    }

    /* ------------------------------------------------------------------ BASE "COMO FAZER" */
    var BASE = [
        {
            titulo: 'Como criar a minha conta no portal',
            palavras: 'cadastrar cadastro registrar nova conta primeiro acesso',
            aba: '',
            abrir: ['[data-login-open]'],
            passos: [
                'Abra o portal e toque em "Entrar ou criar conta".',
                'Na janela, escolha a opção de criar conta.',
                'Digite o seu BP (só números), crie uma senha e repita a senha.',
                'Confirme. A conta nasce como agente e o perfil fica salvo para usar em qualquer computador.',
                'Guarde bem a senha: ela também protege os acessos que você salvar no seu perfil.'
            ]
        },
        {
            titulo: 'Como entrar no portal',
            palavras: 'login logar acessar entrar bp senha',
            aba: '',
            abrir: ['[data-login-open]'],
            passos: [
                'Toque em "Entrar ou criar conta".',
                'Digite o seu BP (só números) e a sua senha. É um único login para todo o portal.',
                'Use "Mostrar senha" para conferir o que digitou e toque em Entrar.'
            ]
        },
        {
            titulo: 'Como trocar a senha do portal',
            palavras: 'alterar mudar trocar senha login redefinir atualizar',
            aba: '',
            abrir: ['[data-login-open]', '[data-senha-open]'],
            passos: [
                'Entre no portal com o seu BP e a senha atual.',
                'Toque no seu nome (ou em "Editar meus dados") para abrir Meus dados.',
                'Toque em "Alterar senha".',
                'Digite a senha atual, a nova senha (mínimo de 8 caracteres) e repita a nova senha.',
                'Confirme. As suas senhas salvas continuam protegidas: o portal as recriptografa com a nova senha.'
            ]
        },
        {
            titulo: 'O que fazer se esqueci a senha do portal',
            palavras: 'esqueci senha recuperar redefinir nao lembro',
            aba: '',
            abrir: ['[data-login-open]'],
            passos: [
                'Na janela de login, toque em "Esqueci a senha".',
                'Digite o seu BP e o EPR que está salvo no seu perfil.',
                'Atenção: o portal não consegue validar a sua identidade de outra forma. Se o BP e o EPR baterem, a sua conta e os dados salvos são APAGADOS.',
                'Depois disso, crie a conta de novo, com uma senha nova.'
            ]
        }
    ];
    var KB = { linhas: [] };
    function carregarKb() {
        return rpcC('robo_conhecimento_ler').then(function (r) {
            if (r.error || !Array.isArray(r.data)) return;
            KB.linhas = r.data;
        });
    }
    function entradaKb(x) {
        var passos = Array.isArray(x.passos)
            ? x.passos
            : String(x.passos || '')
                  .split(/\n+/)
                  .map(function (s) {
                      return s.replace(/^\s*(\d+[.)]|[-•])\s*/, '').trim();
                  })
                  .filter(Boolean);
        return {
            tipo: 'guia',
            tab: x.aba || '',
            titulo: x.titulo,
            texto: passos.join(' '),
            ex: { passos: passos, abrir: x.abrir || [], extra: x.palavras || '', nuvem: true }
        };
    }
    function extrasKb() {
        var v = {},
            out = [];
        KB.linhas.forEach(function (x) {
            if (Number(x.nivel_min || 1) > nivel() && nivel() < 3) return;
            v[norm(x.titulo)] = 1;
            out.push(entradaKb(x));
        });
        BASE.forEach(function (x) {
            if (!v[norm(x.titulo)]) out.push(entradaKb(x));
        });
        return out;
    }
    /* desenha os passos dentro da caixa (chamado pelo 45-robo.js) */
    function passos(e, c) {
        if (!e || !e.passos || !e.passos.length) return null;
        var ol = el('ol', 'rb-cx-passos');
        e.passos.forEach(function (p) {
            ol.appendChild(el('li', null, p));
        });
        if (e.abrir && e.abrir.length) {
            var b = btn('mouse-pointer-click', 'Abrir agora', function () {
                var i = 0;
                (function prox() {
                    var s = e.abrir[i++];
                    if (!s) return;
                    var n = d.querySelector(s);
                    if (n) {
                        try {
                            n.click();
                        } catch (x) {}
                    }
                    if (i < e.abrir.length) setTimeout(prox, 350);
                })();
                try {
                    if (R() && R().ativo && R().ativo() && window.innerWidth <= 560) R().fechar();
                } catch (x) {}
            });
            ol.appendChild(el('li', 'rb-cx-passos-bt')).appendChild(b);
        }
        return ol;
    }

    /* ------------------------------------------------------------------ LEITURA COMPLETA DO PORTAL */
    var TXT = { t: 0, l: [] };
    var PAINEL_DADOS = { gerencia: 1, transparencia: 1, dev: 1, anotacoes: 1 };
    var JA_INDEXADO =
        '.card--system,.card--form,.card--slide,.script-card,#telefones tbody,textarea,input,select,[contenteditable],pre,code,script,style,svg,td,tr,[data-skel],.cm-off,#acessosOverlay,[id^="robo"],[class*="rb-"],.skeleton';
    var PERMITIDOS = 'h1,h2,h3,h4,h5,h6,p,label,legend,summary,th,caption,figcaption,small,li,button,a,[role=tab],dt,dd,blockquote';
    function limpo(s) {
        return String(s || '')
            .replace(/\s+/g, ' ')
            .trim();
    }
    function privado(s) {
        return /\d{6,}|@|\bcpf\b/i.test(s);
    }
    function dentroOculto(n, raiz) {
        for (var p = n; p && p !== raiz; p = p.parentElement) {
            if (p.hasAttribute && (p.hasAttribute('hidden') || p.getAttribute('aria-hidden') === 'true')) return true;
        }
        return false;
    }
    function varrerRaiz(raiz, tab, nomeRaiz, out, lim) {
        var cab = nomeRaiz,
            buf = [],
            qtd = 0;
        var dados = !!PAINEL_DADOS[tab];
        function fechar() {
            var tx = limpo(buf.join(' '));
            buf = [];
            if (tx.length < 25 || out.length >= lim) return;
            out.push({
                tipo: 'guia',
                tab: tab,
                titulo: cab || nomeRaiz,
                texto: tx.slice(0, 700),
                ex: { portal: true, extra: nomeRaiz }
            });
        }
        raiz.querySelectorAll(PERMITIDOS).forEach(function (n) {
            if (n.closest(JA_INDEXADO)) return;
            if (dentroOculto(n, raiz)) return;
            if (dados && /^(LI|TD|TH|A)$/.test(n.tagName)) return;
            if (n.matches('li') && n.querySelector('li')) return;
            if (n.matches('button,a,[role=tab]') && n.parentElement && n.parentElement.closest('p,li,label,summary')) return;
            var t = limpo(n.textContent);
            var desc = limpo(n.getAttribute('data-desc') || n.getAttribute('title') || '');
            if (n.matches('button,a,[role=tab]') && desc && t) t = t + ': ' + desc;
            if (!t || t.length > 400 || privado(t)) return;
            if (/^H[1-6]$/.test(n.tagName)) {
                if (buf.length) fechar();
                cab = t.slice(0, 100);
                return;
            }
            if (n.matches('button,a,[role=tab]') && t.length < 4) return;
            if (qtd++ > 600) return;
            buf.push(t.charAt(t.length - 1).match(/[.!?:]/) ? t : t + '.');
            if (buf.join(' ').length > 520) fechar();
        });
        fechar();
    }
    function varrerPortal() {
        if (Date.now() - TXT.t < 20000 && TXT.l.length) return TXT.l;
        var out = [],
            rot = (R() && R().abas) || {};
        try {
            d.querySelectorAll('main#conteudo > section.panel').forEach(function (s) {
                varrerRaiz(s, s.id, rot[s.id] || s.id, out, 500);
            });
            d.querySelectorAll('.fb-overlay[role=dialog]').forEach(function (s) {
                var h = s.querySelector('h2');
                varrerRaiz(s, '', h ? limpo(h.textContent) : 'Janela do portal', out, 500);
            });
        } catch (e) {}
        TXT = { t: Date.now(), l: out };
        return out;
    }
    function extras() {
        garantir();
        var l = [];
        try {
            l = l.concat(extrasKb(), varrerPortal());
        } catch (e) {}
        return l;
    }

    /* ------------------------------------------------------------------ PAINEL DOS DESENVOLVEDORES */
    var ROT_NIVEL = { 1: 'Agente', 2: 'Administrador', 3: 'Desenvolvedor' };
    function painelPermissoes(host) {
        host.textContent = '';
        var msg = el('p', 'rb-nv-msg');
        host.appendChild(
            el(
                'p',
                'rb-nv-dica',
                'Escolha o menor papel que pode usar cada ação do robô. Ações de desenvolvedor ficam travadas. Atenção: isto controla o robô; os dados continuam protegidos pelas regras do banco.'
            )
        );
        var linhas = PERM.linhas.length
            ? PERM.linhas
            : Object.keys(PADRAO).map(function (k) {
                  return { acao: k, nivel_min: PADRAO[k], descricao: k };
              });
        linhas.forEach(function (x) {
            var l = el('div', 'rb-nv-lin'),
                s = el('select', 'rb-cxed-in');
            [1, 2, 3].forEach(function (n) {
                var o = el('option', null, ROT_NIVEL[n]);
                o.value = String(n);
                if (Number(nivelMin(x.acao)) === n) o.selected = true;
                s.appendChild(o);
            });
            s.disabled = !!SO_DEV[x.acao];
            s.addEventListener('change', function () {
                msg.textContent = 'Salvando…';
                rpc('robo_permissao_salvar', { p_acao: x.acao, p_nivel: Number(s.value) }).then(function (r) {
                    if (r.error) {
                        msg.textContent = 'Não salvou: ' + (r.error.message || 'erro');
                        s.value = String(nivelMin(x.acao));
                        return;
                    }
                    PERM.mapa[x.acao] = Number(s.value);
                    msg.textContent = 'Salvo: ' + (x.descricao || x.acao) + ' agora é para ' + ROT_NIVEL[s.value] + ' ou acima.';
                });
            });
            var t = el('div', 'rb-nv-lin-t');
            t.appendChild(el('strong', null, x.descricao || x.acao));
            l.appendChild(t);
            l.appendChild(s);
            host.appendChild(l);
        });
        if (!PERM.linhas.length)
            host.appendChild(el('p', 'rb-nv-msg is-err', 'Falta rodar o SQL 59 no Supabase para salvar permissões.'));
        host.appendChild(msg);
    }
    function painelCaixas(host) {
        host.textContent = '';
        host.appendChild(
            el(
                'p',
                'rb-nv-dica',
                'Dica: em qualquer caixa do robô aparece um lápis (só para desenvolvedores) para editar ali mesmo. Aqui você edita o padrão de cada tipo de caixa.'
            )
        );
        var tipos = [
            ['tipo:sistema', 'Caixas de sistema'],
            ['tipo:form', 'Caixas de formulário'],
            ['tipo:slide', 'Caixas de slide'],
            ['tipo:script', 'Caixas de script'],
            ['tipo:telefone', 'Caixas de telefone'],
            ['tipo:guia', 'Caixas de explicação'],
            ['tipo:resposta', 'Respostas escritas pela equipe']
        ];
        host.appendChild(
            editor(
                tipos.map(function (t) {
                    return { chave: t[0], rotulo: t[1], titulo: false, texto: 'nota' };
                }),
                function () {
                    d.querySelectorAll('.rb-box,.rb-rbox').forEach(function (c) {
                        if (c._rbk) aplicarCx(c, c._rbk);
                    });
                    resumo();
                }
            )
        );
        var res = el('div', 'rb-nv-res');
        host.appendChild(res);
        function resumo() {
            res.textContent = '';
            var ks = Object.keys(CX);
            res.appendChild(el('h4', null, ks.length ? 'Personalizações ativas (' + ks.length + ')' : 'Nada personalizado ainda'));
            ks.forEach(function (k) {
                var l = el('div', 'rb-nv-lin');
                l.appendChild(el('span', 'rb-nv-lin-t', k.replace(/^tipo:/, 'Tipo ').replace(/^resp:/, 'Resposta ')));
                l.appendChild(
                    btn(
                        'trash-2',
                        'Remover',
                        function () {
                            rpc('robo_caixa_remover', { p_chave: k }).then(function (r) {
                                if (!r.error) {
                                    delete CX[k];
                                    resumo();
                                }
                            });
                        },
                        'rb-nv-bt--s'
                    )
                );
                res.appendChild(l);
            });
        }
        resumo();
    }
    function painelKb(host) {
        host.textContent = '';
        var msg = el('p', 'rb-nv-msg'),
            lista = el('div', 'rb-nv-res');
        host.appendChild(
            el(
                'p',
                'rb-nv-dica',
                'Ensine o robô a explicar procedimentos do portal. Escreva um passo por linha. As palavras extras ajudam o robô a achar (ex.: "alterar mudar redefinir").'
            )
        );
        var inT = el('input', 'rb-cxed-in'),
            inP = el('input', 'rb-cxed-in'),
            inS = el('textarea', 'rb-cxed-in'),
            inA = el('select', 'rb-cxed-in'),
            inN = el('select', 'rb-cxed-in'),
            idAtual = '';
        inT.placeholder = 'Título (ex.: Como trocar a senha)';
        inT.maxLength = 120;
        inP.placeholder = 'Palavras extras (opcional)';
        inP.maxLength = 600;
        inS.placeholder = 'Um passo por linha';
        inS.rows = 6;
        inS.maxLength = 3000;
        var o0 = el('option', null, 'Sem aba específica');
        o0.value = '';
        inA.appendChild(o0);
        var abas = (R() && R().abas) || {};
        Object.keys(abas).forEach(function (k) {
            var o = el('option', null, abas[k]);
            o.value = k;
            inA.appendChild(o);
        });
        [1, 2, 3].forEach(function (n) {
            var o = el('option', null, 'Visível para: ' + ROT_NIVEL[n] + (n > 1 ? ' ou acima' : 's e acima'));
            o.value = String(n);
            inN.appendChild(o);
        });
        [inT, inP, inS, inA, inN].forEach(function (n) {
            host.appendChild(n);
        });
        var ac = el('div', 'rb-cxed-ac');
        ac.appendChild(
            btn(
                'check',
                'Salvar passo a passo',
                function () {
                    if (inT.value.trim().length < 3 || inS.value.trim().length < 3) {
                        msg.textContent = 'Preencha o título e os passos.';
                        return;
                    }
                    rpc('robo_conhecimento_salvar', {
                        p_id: idAtual,
                        p_titulo: inT.value.trim(),
                        p_palavras: inP.value.trim(),
                        p_passos: inS.value.trim(),
                        p_aba: inA.value,
                        p_nivel: Number(inN.value)
                    }).then(function (r) {
                        if (r.error) {
                            msg.textContent = /function|schema|does not exist/i.test(r.error.message || '')
                                ? 'Falta rodar o SQL 59 no Supabase.'
                                : 'Não salvou: ' + (r.error.message || 'erro');
                            return;
                        }
                        msg.textContent = 'Salvo. O robô já usa nas próximas perguntas.';
                        idAtual = '';
                        inT.value = inP.value = inS.value = '';
                        TXT.t = 0;
                        carregarKb().then(desenhar);
                    });
                },
                'rb-nv-bt--p'
            )
        );
        host.appendChild(ac);
        host.appendChild(msg);
        host.appendChild(lista);
        function desenhar() {
            lista.textContent = '';
            lista.appendChild(el('h4', null, 'Passo a passo cadastrados (' + KB.linhas.length + ')'));
            KB.linhas.forEach(function (x) {
                var l = el('div', 'rb-nv-lin');
                l.appendChild(el('span', 'rb-nv-lin-t', x.titulo));
                l.appendChild(
                    btn(
                        'pencil',
                        'Editar',
                        function () {
                            idAtual = x.id;
                            inT.value = x.titulo;
                            inP.value = x.palavras || '';
                            inS.value = x.passos;
                            inA.value = x.aba || '';
                            inN.value = String(x.nivel_min || 1);
                            inT.scrollIntoView({ block: 'center' });
                        },
                        'rb-nv-bt--s'
                    )
                );
                l.appendChild(
                    btn(
                        'trash-2',
                        'Remover',
                        function () {
                            rpc('robo_conhecimento_remover', { p_id: x.id }).then(function (r) {
                                if (!r.error) {
                                    TXT.t = 0;
                                    carregarKb().then(desenhar);
                                }
                            });
                        },
                        'rb-nv-bt--s'
                    )
                );
                lista.appendChild(l);
            });
        }
        desenhar();
    }
    function painel() {
        if (!R() || !R().pode || !R().pode('editar_caixas')) {
            return R() && R().dizerCom('O painel do robô é só para desenvolvedores.');
        }
        var raiz = el('div', 'rb-nv'),
            abas = el('div', 'rb-nv-abas'),
            corpo = el('div', 'rb-nv-corpo');
        var secoes = [
            ['Permissões', painelPermissoes],
            ['Caixas', painelCaixas],
            ['Passo a passo', painelKb]
        ];
        function ir(i) {
            abas.querySelectorAll('button').forEach(function (b, j) {
                b.classList.toggle('is-on', i === j);
            });
            carregarPerm().then(function () {
                secoes[i][1](corpo);
            });
        }
        secoes.forEach(function (s, i) {
            var b = el('button', 'rb-nv-aba', s[0]);
            b.type = 'button';
            b.addEventListener('click', function () {
                ir(i);
            });
            abas.appendChild(b);
        });
        raiz.appendChild(abas);
        raiz.appendChild(corpo);
        R().dizerCom('', null, 'Painel do robô · desenvolvedores', raiz);
        ir(0);
    }

    /* ------------------------------------------------------------------ INÍCIO */
    var ultTudo = 0;
    function tudo() {
        ultTudo = Date.now();
        carregarPerm();
        carregarCx();
        carregarKb();
        sincronizar();
    }
    /* só busca quando o robô é usado (e no máximo a cada 30 minutos) */
    function garantir() {
        if (banco() && (!ultTudo || Date.now() - ultTudo > TTL)) tudo();
    }
    window.RoboNuvem = {
        agendar: agendar,
        enviar: enviar,
        sincronizar: sincronizar,
        nivelMin: nivelMin,
        estilo: estilo,
        escolherEstilo: escolherEstilo,
        moldar: moldar,
        perguntou: perguntou,
        caixa: caixa,
        passos: passos,
        extras: extras,
        painel: painel,
        recarregar: function () {
            limparCache();
            tudo();
        },
        garantir: garantir
    };
    d.addEventListener('suporteLua:auth', function () {
        sincronizado = false;
        sincBp = '';
        sincEmCurso = null;
        ultTudo = 0;
    });
    d.addEventListener('visibilitychange', function () {
        if (d.visibilityState === 'hidden') enviar();
    });
    window.addEventListener('pagehide', enviar);
})();
