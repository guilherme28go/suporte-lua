(function () {
    'use strict';
    var CFG = window.PORTAL_CONFIG || {},
        DOM = 'lounge.suportelua.app';
    var app = document.getElementById('app');
    var embutido = (function () {
            try {
                return window.parent && window.parent !== window;
            } catch (e) {
                return false;
            }
        })(),
        semSql = false,
        erroLista = '',
        sb = null,
        sbPortal = null,
        perfilPortal = null,
        perfil = null,
        config = {},
        slots = [],
        modoPiloto = false,
        filtroCat = '',
        busca = '',
        soFav = false,
        favs = {},
        uid = '';
    var IC = window.LoungeIcones || {};
    var ICONES = [
        'clapperboard',
        'popcorn',
        'tv',
        'film',
        'gamepad-2',
        'joystick',
        'mouse-pointer-2',
        'keyboard',
        'headphones',
        'music',
        'radio',
        'podcast',
        'puzzle',
        'zap',
        'wand-sparkles',
        'rocket',
        'palette',
        'paintbrush',
        'camera',
        'video',
        'book-open',
        'brain',
        'wrench',
        'shield',
        'globe',
        'gem',
        'target',
        'compass',
        'satellite',
        'cpu',
        'monitor',
        'laptop',
        'cloud',
        'download',
        'code',
        'terminal',
        'trophy',
        'flame',
        'ghost',
        'swords',
        'dices',
        'ticket',
        'heart',
        'map',
        'sparkles'
    ];
    function ico(nome, cls, sw) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('viewBox', '0 0 24 24');
        s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        s.setAttribute('fill', 'none');
        s.setAttribute('stroke', 'currentColor');
        s.setAttribute('stroke-width', String(sw || 2));
        s.setAttribute('stroke-linecap', 'round');
        s.setAttribute('stroke-linejoin', 'round');
        s.innerHTML = IC[nome] || IC.sparkles || '';
        return s;
    }
    function comIco(btn, nome, texto) {
        btn.textContent = '';
        btn.appendChild(ico(nome));
        if (texto) btn.appendChild(document.createTextNode(texto));
        return btn;
    }
    function emblema(tam) {
        var NS = 'http://www.w3.org/2000/svg',
            s = document.createElementNS(NS, 'svg');
        s.setAttribute('viewBox', '0 0 100 100');
        s.setAttribute('width', tam);
        s.setAttribute('height', tam);
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        s.setAttribute('class', 'emb');
        function pt(a, r) {
            var t = ((a - 90) * Math.PI) / 180;
            return (50 + r * Math.cos(t)).toFixed(2) + ' ' + (50 + r * Math.sin(t)).toFixed(2);
        }
        function estrela(pontas, rp, rv, desl) {
            var d = '';
            for (var i = 0; i < pontas * 2; i++) {
                var a = desl + (i * 180) / pontas;
                d += (i ? 'L' : 'M') + pt(a, i % 2 ? rv : rp);
            }
            return d + 'Z';
        }
        var h =
            '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="46" stroke-width="2.2"/><circle cx="50" cy="50" r="41" stroke-width="1" opacity=".55"/>';
        for (var k = 0; k < 24; k++) {
            var a = k * 15,
                big = k % 6 === 0;
            h +=
                '<path stroke-width="' +
                (big ? 2 : 1) +
                '" opacity="' +
                (big ? 1 : 0.6) +
                '" d="M' +
                pt(a, big ? 33 : 36) +
                'L' +
                pt(a, 40) +
                '"/>';
        }
        h +=
            '</g><path fill="currentColor" fill-opacity=".38" d="' +
            estrela(4, 24, 8, 45) +
            '"/><path fill="currentColor" d="' +
            estrela(4, 36, 7, 0) +
            '"/><circle cx="50" cy="50" r="3.2" fill="#0b0e1d"/>';
        s.innerHTML = h;
        return s;
    }
    var CORES = ['#d4af37', '#e8114b', '#7c5cff', '#22b8cf', '#2fbf71', '#ff8a3d', '#f06595', '#9aa5ff'];
    var CATS = ['Entretenimento', 'Personalização', 'Utilidades', 'Jogos', 'Produtividade', 'Música'];

    function el(t, c, x) {
        var n = document.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    function limpar() {
        app.textContent = '';
    }
    function urlOk(u) {
        try {
            var x = new URL(String(u || '').trim());
            return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : '';
        } catch (e) {
            return '';
        }
    }
    function emailDe(bp) {
        return (
            String(bp || '')
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9._-]/g, '') +
            '@' +
            DOM
        );
    }
    function campo(rot, id, tipo, extra) {
        var g = el('div', 'campo'),
            l = el('label', null, rot);
        l.htmlFor = id;
        var i = el(tipo === 'textarea' ? 'textarea' : 'input');
        i.id = id;
        if (tipo !== 'textarea') i.type = tipo;
        if (extra)
            Object.keys(extra).forEach(function (k) {
                i[k] = extra[k];
            });
        g.appendChild(l);
        g.appendChild(i);
        return { n: g, i: i };
    }
    function passe(titulo, sub) {
        limpar();
        var w = el('div', 'entrada'),
            p = el('div', 'passe'),
            t = el('div', 'passe-topo');
        var es = el('span', 'passe-estrela');
        es.appendChild(emblema(84));
        t.appendChild(es);
        t.appendChild(el('h1', null, titulo));
        t.appendChild(el('p', null, sub));
        p.appendChild(t);
        w.appendChild(p);
        app.appendChild(w);
        return p;
    }

    function navTopo(ativa) {
        var n = el('nav', 'lg-nav');
        n.setAttribute('aria-label', 'Portal Secreto');
        function b(t, ic, id, fn) {
            var x = el('button', 'chip');
            x.type = 'button';
            x.appendChild(ico(ic));
            x.appendChild(document.createTextNode(t));
            x.setAttribute('aria-pressed', String(ativa === id));
            x.addEventListener('click', fn);
            n.appendChild(x);
        }
        b('Desafio', 'route', 'desafio', telaDesafio);
        b('Entrar no Lounge', 'lock', 'login', function () {
            entrarLounge();
        });
        var vp = el('button', 'voltar');
        comIco(vp, 'arrow-left', ' Voltar ao portal');
        vp.type = 'button';
        vp.addEventListener('click', voltarPortal);
        n.appendChild(vp);
        return n;
    }
    function nivelDe(r) {
        return r === 'desenvolvedor' ? 3 : r === 'administrador' ? 2 : 1;
    }
    async function carregarPortal() {
        sbPortal = null;
        perfilPortal = null;
        try {
            if (window.parent && window.parent !== window && window.parent.suporteLuaSb)
                sbPortal = window.parent.suporteLuaSb;
        } catch (e) {}
        if (!sbPortal && window.supabase)
            sbPortal = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
                auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false }
            });
        if (!sbPortal) return;
        try {
            var s = await sbPortal.auth.getSession(),
                u = s && s.data && s.data.session && s.data.session.user;
            if (!u) return;
            var r = await sbPortal.from('perfis').select('bp,nome,role').eq('id', u.id).maybeSingle();
            if (r.data) perfilPortal = r.data;
        } catch (e) {}
    }
    async function telaDesafio() {
        limpar();
        var w = el('div', 'lg-desafio');
        w.appendChild(navTopo('desafio'));
        var host = el('div');
        host.id = 'desafio-app';
        w.appendChild(host);
        app.appendChild(w);
        host.appendChild(el('p', 'carga', 'Abrindo o passaporte…'));
        if (!perfilPortal) await carregarPortal();
        window.PortalDesafio.configurar({
            host: host,
            sb: sbPortal,
            perfil: perfilPortal,
            nivel: perfilPortal ? nivelDe(perfilPortal.role) : 0,
            leitura: false,
            hooks: {
                irLogin: function () {
                    entrarLounge();
                },
                entrar: function () {
                    voltarPortal();
                    try {
                        setTimeout(function () {
                            var b = window.parent.document.querySelector('[data-login-open]');
                            if (b) b.click();
                        }, 200);
                    } catch (e) {}
                }
            }
        });
    }
    function telaPerfil() {
        limpar();
        var w = el('div', 'lg-desafio'),
            n = el('nav', 'lg-nav');
        var vl = el('button', 'chip');
        vl.type = 'button';
        vl.appendChild(ico('arrow-left'));
        vl.appendChild(document.createTextNode('Voltar ao Lounge'));
        vl.addEventListener('click', desenharLobby);
        n.appendChild(vl);
        w.appendChild(n);
        var host = el('div');
        host.id = 'desafio-app';
        w.appendChild(host);
        app.appendChild(w);
        host.appendChild(el('p', 'carga', 'Abrindo o seu passaporte…'));
        window.PortalDesafio.configurar({
            host: host,
            sb: sb,
            perfil: { bp: perfil.bp, nome: perfil.nome },
            nivel: 0,
            leitura: true,
            hooks: {}
        });
    }

    function telaLogin(aviso) {
        var p = passe('LOUNGE ELITE', 'Embarque com o seu BP e a sua senha.'),
            f = el('form');
        f.autocomplete = 'off';
        var bp = campo('Seu BP', 'lgBp', 'text', { autocomplete: 'username', required: true, inputMode: 'numeric' }),
            sn = campo('Senha', 'lgSenha', 'password', { autocomplete: 'current-password', required: true });
        var msg = el('p', 'msg' + (aviso && aviso.ok ? ' msg--ok' : ''), aviso ? aviso.t : '');
        msg.setAttribute('role', 'alert');
        var b = el('button', 'btn btn--ouro', 'Entrar no Lounge');
        b.type = 'submit';
        f.appendChild(bp.n);
        f.appendChild(sn.n);
        f.appendChild(msg);
        f.appendChild(b);
        var vp = el('button', 'voltar');
        comIco(vp, 'arrow-left', ' Voltar ao portal');
        vp.type = 'button';
        vp.addEventListener('click', voltarPortal);
        f.appendChild(vp);
        f.addEventListener('submit', async function (e) {
            e.preventDefault();
            b.disabled = true;
            msg.className = 'msg';
            msg.textContent = '';
            var r = await sb.auth.signInWithPassword({ email: emailDe(bp.i.value), password: sn.i.value });
            if (r.error) {
                b.disabled = false;
                msg.textContent = 'BP ou senha incorretos.';
                return;
            }
            iniciar();
        });
        p.appendChild(f);
        app.insertBefore(navTopo('login'), app.firstChild);
        bp.i.focus();
    }
    async function entrarLounge() {
        var ok = false;
        try {
            ok = await ssoLounge();
        } catch (e) {}
        if (ok) {
            await iniciarTela();
            return;
        }
        telaLogin(
            perfilPortal
                ? {
                      t: 'Sua conta do portal ainda não tem acesso ao Lounge. Complete o desafio ou use a senha de uso único.'
                  }
                : { t: 'Entre no portal para abrir o Lounge com a mesma conta.' }
        );
    }
    function voltarPortal() {
        try {
            if (window.parent && window.parent !== window) {
                window.parent.postMessage('lounge:fechar', location.origin);
                return;
            }
        } catch (e) {}
        location.href = 'index.html';
    }
    async function sair() {
        try {
            await sb.auth.signOut();
        } catch (e) {}
        perfil = null;
        telaLogin({ ok: true, t: 'Você saiu do Lounge.' });
    }

    function telaTroca() {
        var p = passe('CRIE SUA SENHA', 'A senha de uso único já cumpriu o papel. Escolha a sua para continuar.'),
            f = el('form');
        var a = campo('Nova senha (mínimo 8 caracteres)', 'tcA', 'password', {
                autocomplete: 'new-password',
                required: true,
                minLength: 8
            }),
            b2 = campo('Repita a nova senha', 'tcB', 'password', {
                autocomplete: 'new-password',
                required: true,
                minLength: 8
            });
        var msg = el('p', 'msg');
        msg.setAttribute('role', 'alert');
        var b = el('button', 'btn btn--ouro', 'Salvar e entrar');
        b.type = 'submit';
        f.appendChild(a.n);
        f.appendChild(b2.n);
        f.appendChild(msg);
        f.appendChild(b);
        var s = el('button', 'voltar', 'Sair');
        s.type = 'button';
        s.addEventListener('click', sair);
        f.appendChild(s);
        f.addEventListener('submit', async function (e) {
            e.preventDefault();
            msg.textContent = '';
            if (a.i.value.length < 8) {
                msg.textContent = 'Use pelo menos 8 caracteres.';
                return;
            }
            if (a.i.value !== b2.i.value) {
                msg.textContent = 'As duas senhas precisam ser iguais.';
                return;
            }
            b.disabled = true;
            var r = await sb.auth.updateUser({ password: a.i.value });
            if (r.error) {
                b.disabled = false;
                msg.textContent = /same|different/i.test(r.error.message || '')
                    ? 'Escolha uma senha diferente da de uso único.'
                    : 'Não foi possível trocar a senha. Tente de novo.';
                return;
            }
            await sb.rpc('lounge_senha_trocada');
            perfil.troca_senha = false;
            abrirLobby();
        });
        p.appendChild(f);
        a.i.focus();
    }

    async function carregarTudo() {
        var c = await sb.from('lounge_config').select('chave,valor');
        config = {};
        (c.data || []).forEach(function (x) {
            config[x.chave] = x.valor;
        });
        var a = await sb.rpc('lounge_cabines_lista');
        semSql = !!a.error;
        erroLista = a.error ? a.error.message || '' : '';
        slots = Array.isArray(a.data) ? a.data : [];
        try {
            favs = JSON.parse(localStorage.getItem('lounge:fav:' + uid) || '{}') || {};
        } catch (e) {
            favs = {};
        }
    }
    function gravarFavs() {
        try {
            localStorage.setItem('lounge:fav:' + uid, JSON.stringify(favs));
        } catch (e) {}
    }
    function preenchido(s) {
        return !!(s.titulo && (s.bloqueada || urlOk(s.url)));
    }
    function eComandante() {
        return perfil && perfil.papel !== 'piloto';
    }
    function minhas() {
        return slots.filter(function (s) {
            return s.minha;
        });
    }
    function msgErro(e) {
        var m = (e && e.message) || '';
        return m && !/^(Failed|TypeError|NetworkError)/.test(m) ? m : 'Não foi possível concluir. Tente de novo.';
    }

    async function abrirLobby() {
        limpar();
        app.appendChild(el('p', 'carga', 'Abrindo o Lounge…'));
        await carregarTudo();
        desenharLobby();
    }
    function desenharLobby() {
        limpar();
        var piloto = perfil.papel === 'piloto',
            papelTxt = piloto ? 'Piloto' : 'Comandante';
        var barra = el('div', 'barra');
        var sp = el('span', 'selo-papel' + (piloto ? ' selo-papel--piloto' : ''));
        sp.appendChild(ico(piloto ? 'crown' : 'ticket'));
        sp.appendChild(document.createTextNode(papelTxt));
        barra.appendChild(sp);
        var bd = el('div', 'barra-d');
        var pf = el('button', 'btn btn--mini');
        comIco(pf, 'id-card', 'Perfil');
        pf.type = 'button';
        pf.addEventListener('click', telaPerfil);
        bd.appendChild(pf);
        if (piloto) {
            var mp = el('button', 'btn btn--mini');
            comIco(mp, 'wand-sparkles', modoPiloto ? 'Sair do modo piloto' : 'Modo piloto: personalizar');
            mp.type = 'button';
            mp.addEventListener('click', function () {
                modoPiloto = !modoPiloto;
                desenharLobby();
            });
            bd.appendChild(mp);
        }
        var vp = el('button', 'btn btn--mini');
        comIco(vp, 'arrow-left', 'Voltar ao portal');
        vp.type = 'button';
        vp.addEventListener('click', voltarPortal);
        bd.appendChild(vp);
        if (!embutido) {
            var so = el('button', 'btn btn--mini');
            comIco(so, 'log-out', 'Sair');
            so.type = 'button';
            so.addEventListener('click', sair);
            bd.appendChild(so);
        }
        barra.appendChild(bd);
        app.appendChild(barra);

        var h = el('section', 'heroi');
        h.appendChild(el('h1', null, config.titulo || 'Lounge Elite'));
        h.appendChild(el('p', 'sub', config.subtitulo || ''));
        h.appendChild(el('p', null, (perfil.nome ? 'Olá, ' + perfil.nome + '. ' : '') + (config.boas_vindas || '')));
        app.appendChild(h);
        if (semSql) {
            app.appendChild(
                el(
                    'p',
                    'aviso-piloto aviso-erro',
                    'Não foi possível carregar os lounges. ' +
                        (/lounge_cabines|function|schema cache/i.test(erroLista)
                            ? 'O banco ainda não tem as cabines: rode o saida_44.sql no Supabase.'
                            : 'Tente de novo em instantes.')
                )
            );
            return;
        }
        if (piloto && modoPiloto) {
            app.appendChild(
                el(
                    'p',
                    'aviso-piloto',
                    'Modo piloto: crie quantos lounges quiser, edite, exclua e bloqueie (com uma mensagem explicando o motivo) qualquer lounge ou cabine.'
                )
            );
            var ac = el('div', 'linha-acoes');
            var nv = el('button', 'btn btn--ouro btn--mini');
            comIco(nv, 'plus', 'Novo lounge');
            nv.type = 'button';
            nv.addEventListener('click', function () {
                dialogoApp(null);
            });
            ac.appendChild(nv);
            var et = el('button', 'btn btn--mini');
            comIco(et, 'pencil', 'Editar título e textos do Lounge');
            et.type = 'button';
            et.addEventListener('click', dialogoTextos);
            ac.appendChild(et);
            app.appendChild(ac);
        }
        if (eComandante()) app.appendChild(painelCabines());

        var cats = [];
        slots.forEach(function (s) {
            if (preenchido(s) && !s.bloqueada && s.categoria && cats.indexOf(s.categoria) < 0) cats.push(s.categoria);
        });
        var fl = el('div', 'filtros');
        var bs = el('input');
        bs.type = 'search';
        bs.placeholder = 'Buscar aplicativo';
        bs.setAttribute('aria-label', 'Buscar aplicativo');
        bs.value = busca;
        bs.addEventListener('input', function () {
            busca = bs.value;
            pintarGrade();
        });
        fl.appendChild(bs);
        function chip(t, ativo, fn, ic) {
            var c = el('button', 'chip');
            if (ic) c.appendChild(ico(ic));
            c.appendChild(document.createTextNode(t));
            c.type = 'button';
            c.setAttribute('aria-pressed', String(ativo));
            c.addEventListener('click', function () {
                fn();
                desenharLobby();
            });
            fl.appendChild(c);
        }
        chip('Todos', !filtroCat && !soFav, function () {
            filtroCat = '';
            soFav = false;
        });
        chip(
            'Favoritos',
            soFav,
            function () {
                soFav = !soFav;
                filtroCat = '';
            },
            'star'
        );
        cats.forEach(function (c) {
            chip(c, filtroCat === c, function () {
                filtroCat = filtroCat === c ? '' : c;
                soFav = false;
            });
        });
        app.appendChild(fl);
        var g = el('div', 'secoes');
        g.id = 'grade';
        app.appendChild(g);
        pintarGrade();
    }

    function painelCabines() {
        var w = el('section', 'cabines-meu'),
            t = el('h2', null, 'Suas cabines');
        w.appendChild(t);
        w.appendChild(
            el(
                'p',
                'cabines-ajuda',
                'Você pode ter até 4 cabines. A cabine 1 é sempre pública (todos veem); as cabines 2, 3 e 4 podem ser públicas ou privadas (só você vê).'
            )
        );
        var g = el('div', 'cabines-slots'),
            mias = minhas();
        for (var n = 1; n <= 4; n++)
            (function (n) {
                var s = mias.filter(function (x) {
                        return x.posicao === n;
                    })[0],
                    b = el('button', 'cabine-slot' + (s ? ' is-cheia' : '') + (s && s.bloqueada ? ' is-bloq' : ''));
                b.type = 'button';
                var ci = el('span', 'cadeado');
                ci.appendChild(ico(s ? (s.bloqueada ? 'lock' : s.icone) : 'plus'));
                b.appendChild(ci);
                b.appendChild(el('strong', null, s ? s.titulo : 'Cabine ' + n + (n === 1 ? ' · pública' : '')));
                b.appendChild(
                    el(
                        'span',
                        null,
                        s
                            ? s.bloqueada
                                ? 'Bloqueada por um piloto'
                                : (s.publica ? 'Pública' : 'Privada') + (s.ativo ? '' : ' · oculta')
                            : 'Livre · clique para criar'
                    )
                );
                b.addEventListener('click', function () {
                    dialogoApp(s || { novo: true, posicao: n });
                });
                g.appendChild(b);
            })(n);
        w.appendChild(g);
        return w;
    }
    function secao(g, titulo, sub, lista, piloto) {
        if (!lista.length) return;
        var s = el('section', 'secao');
        s.appendChild(el('h2', 'secao-t', titulo));
        if (sub) s.appendChild(el('p', 'secao-s', sub));
        var gr = el('div', 'grade');
        lista.forEach(function (x) {
            gr.appendChild(cartao(x, piloto));
        });
        s.appendChild(gr);
        g.appendChild(s);
    }
    function pintarGrade() {
        var g = document.getElementById('grade');
        if (!g) return;
        g.textContent = '';
        var piloto = perfil.papel === 'piloto' && modoPiloto,
            q = busca.trim().toLowerCase();
        var filtrando = !!(q || filtroCat || soFav);
        var vis = slots.filter(function (s) {
            if (!preenchido(s)) return false;
            if (!(perfil.papel === 'piloto' || s.minha || (s.ativo && !s.bloqueada))) return false;
            if (!s.bloqueada || perfil.papel === 'piloto' || s.minha) {
            }
            if (filtroCat && s.categoria !== filtroCat) return false;
            if (soFav && !favs[s.id]) return false;
            if (
                q &&
                (s.titulo + ' ' + s.descricao + ' ' + s.categoria + ' ' + (s.dono_nome || ''))
                    .toLowerCase()
                    .indexOf(q) < 0
            )
                return false;
            return true;
        });
        var ofic = vis.filter(function (s) {
                return !s.dono;
            }),
            outros = vis.filter(function (s) {
                return s.dono && !s.minha;
            }),
            meus = vis.filter(function (s) {
                return s.minha;
            });
        if (eComandante()) secao(g, 'Suas cabines', 'Cabines privadas só aparecem para você.', meus, piloto);
        secao(g, 'Lounges oficiais', 'Preparados pelos pilotos.', ofic, piloto);
        secao(g, 'Cabines dos comandantes', 'Criadas por outros comandantes.', outros, piloto);
        if (!vis.length)
            g.appendChild(
                el('p', 'semresultado', filtrando ? 'Nenhum aplicativo encontrado.' : 'Ainda não há lounges por aqui.')
            );
    }
    function cartao(s, piloto) {
        var c = el('article', 'app-card' + (s.bloqueada ? ' app-card--bloq' : ''));
        c.style.setProperty('--cor', /^#[0-9a-f]{6}$/i.test(s.cor) ? s.cor : '#d4af37');
        if (s.capa && /^data:image\/(jpeg|png|webp|gif);base64,/.test(s.capa)) {
            var im = el('img', 'app-capa');
            im.src = s.capa;
            im.alt = '';
            im.loading = 'lazy';
            im.decoding = 'async';
            c.appendChild(im);
            c.classList.add('app-card--capa');
        }
        var ai = el('div', 'app-ic');
        ai.appendChild(ico(s.bloqueada ? 'lock' : s.icone, null, 1.8));
        c.appendChild(ai);
        if (s.categoria) c.appendChild(el('span', 'app-cat', s.categoria));
        c.appendChild(el('h2', null, s.titulo));
        var origem = s.dono
            ? (s.minha ? 'Sua cabine' : 'Cabine de ' + (s.dono_nome || 'um comandante')) +
              (s.dono && !s.publica ? ' · privada' : '') +
              (s.dono && !s.ativo ? ' · oculta' : '')
            : s.ativo
              ? ''
              : 'Inativo (só pilotos veem)';
        if (origem) c.appendChild(el('span', 'app-origem', origem));
        if (s.bloqueada) {
            var bq = el('div', 'bloqueio');
            bq.appendChild(el('strong', null, 'Bloqueado por um piloto'));
            bq.appendChild(el('p', null, s.bloqueio_motivo || 'Sem motivo informado.'));
            c.appendChild(bq);
        } else c.appendChild(el('p', null, s.descricao || ''));
        var ac = el('div', 'app-acoes');
        if (!s.bloqueada) {
            var a = el('a', 'btn btn--ouro btn--mini');
            a.appendChild(ico('plane'));
            a.appendChild(document.createTextNode('Embarcar'));
            a.href = urlOk(s.url);
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            ac.appendChild(a);
            var f = el('button', 'fav');
            f.appendChild(ico('star'));
            f.type = 'button';
            f.setAttribute('aria-pressed', String(!!favs[s.id]));
            f.setAttribute('aria-label', 'Favoritar ' + s.titulo);
            f.addEventListener('click', function () {
                if (favs[s.id]) delete favs[s.id];
                else favs[s.id] = 1;
                gravarFavs();
                f.setAttribute('aria-pressed', String(!!favs[s.id]));
            });
            ac.appendChild(f);
        }
        c.appendChild(ac);
        var dono = el('div', 'app-gestao');
        if (s.minha) {
            var em = el('button', 'btn btn--mini');
            comIco(em, 'pencil', 'Alterar');
            em.type = 'button';
            em.addEventListener('click', function () {
                dialogoApp(s);
            });
            dono.appendChild(em);
            var xm = el('button', 'btn btn--mini btn--perigo');
            comIco(xm, 'trash-2', 'Excluir');
            xm.type = 'button';
            xm.addEventListener('click', function () {
                confirmarExcluir(s);
            });
            dono.appendChild(xm);
        }
        if (piloto) {
            if (!s.dono) {
                var e = el('button', 'btn btn--mini');
                comIco(e, 'pencil', 'Editar');
                e.type = 'button';
                e.addEventListener('click', function () {
                    dialogoApp(s);
                });
                dono.appendChild(e);
            }
            var bl = el('button', 'btn btn--mini');
            comIco(bl, s.bloqueada ? 'lock-open' : 'lock', s.bloqueada ? 'Desbloquear' : 'Bloquear');
            bl.type = 'button';
            bl.addEventListener('click', function () {
                if (s.bloqueada) desbloquear(s);
                else dialogoBloqueio(s);
            });
            dono.appendChild(bl);
            if (!s.minha) {
                var x = el('button', 'btn btn--mini btn--perigo');
                comIco(x, 'trash-2', 'Excluir');
                x.type = 'button';
                x.addEventListener('click', function () {
                    confirmarExcluir(s);
                });
                dono.appendChild(x);
            }
        }
        if (dono.children.length) c.appendChild(dono);
        return c;
    }
    async function desbloquear(s) {
        var r = await sb.rpc('lounge_cabine_desbloquear', { p_id: s.id });
        if (r.error) {
            avisoLounge(msgErro(r.error));
            return;
        }
        await carregarTudo();
        desenharLobby();
    }
    function confirmarExcluir(s) {
        dialogo('Excluir "' + s.titulo + '"?', function (f, d) {
            f.appendChild(
                el(
                    'p',
                    null,
                    s.dono && !s.minha
                        ? 'A cabine de ' + (s.dono_nome || 'um comandante') + ' será apagada de vez.'
                        : 'Esta ação apaga o lounge de vez e não pode ser desfeita.'
                )
            );
            var msg = el('p', 'msg');
            f.appendChild(msg);
            var lb = el('div', 'linha-btns'),
                ok = el('button', 'btn btn--perigo', 'Excluir'),
                cn = el('button', 'btn', 'Cancelar');
            ok.type = cn.type = 'button';
            cn.addEventListener('click', function () {
                d.close();
            });
            ok.addEventListener('click', async function () {
                ok.disabled = true;
                var r = await sb.rpc('lounge_cabine_excluir', { p_id: s.id });
                if (r.error) {
                    ok.disabled = false;
                    msg.textContent = msgErro(r.error);
                    return;
                }
                d.close();
                await carregarTudo();
                desenharLobby();
            });
            lb.appendChild(cn);
            lb.appendChild(ok);
            f.appendChild(lb);
        });
    }
    function dialogoBloqueio(s) {
        dialogo('Bloquear "' + s.titulo + '"', function (f, d) {
            f.appendChild(
                el(
                    'p',
                    null,
                    'O acesso será bloqueado para todos. O dono' +
                        (s.dono_nome ? ' (' + s.dono_nome + ')' : '') +
                        ' verá a mensagem abaixo explicando o motivo.'
                )
            );
            var m = campo('Motivo do bloqueio', 'bqM', 'textarea', {
                maxLength: 300,
                rows: 4,
                placeholder: 'Explique por que este lounge foi bloqueado.'
            });
            f.appendChild(m.n);
            var msg = el('p', 'msg');
            f.appendChild(msg);
            var lb = el('div', 'linha-btns'),
                ok = el('button', 'btn btn--perigo', 'Bloquear'),
                cn = el('button', 'btn', 'Cancelar');
            ok.type = 'submit';
            cn.type = 'button';
            cn.addEventListener('click', function () {
                d.close();
            });
            f.addEventListener('submit', async function (e) {
                e.preventDefault();
                if (m.i.value.trim().length < 3) {
                    msg.textContent = 'Escreva o motivo do bloqueio.';
                    return;
                }
                ok.disabled = true;
                var r = await sb.rpc('lounge_cabine_bloquear', { p_id: s.id, p_motivo: m.i.value.trim() });
                if (r.error) {
                    ok.disabled = false;
                    msg.textContent = msgErro(r.error);
                    return;
                }
                d.close();
                await carregarTudo();
                desenharLobby();
            });
            lb.appendChild(cn);
            lb.appendChild(ok);
            f.appendChild(lb);
            setTimeout(function () {
                m.i.focus();
            }, 30);
        });
    }

    function dialogo(titulo, montar) {
        var d = document.createElement('dialog'),
            f = el('form');
        f.method = 'dialog';
        f.appendChild(el('h2', null, titulo));
        montar(f, d);
        var x = el('button', 'dlg-x-l', '×');
        x.type = 'button';
        x.setAttribute('aria-label', 'Fechar');
        x.title = 'Fechar';
        x.addEventListener('click', function () {
            d.close();
        });
        d.appendChild(x);
        d.appendChild(f);
        document.body.appendChild(d);

        d.addEventListener('mousedown', function (e) {
            if (e.target === d) e.preventDefault();
        });
        d.addEventListener('click', function (e) {
            if (e.target === d) e.stopPropagation();
        });
        d.addEventListener('close', function () {
            d.remove();
        });
        d.showModal();
        return d;
    }
    function avisoLounge(msg) {
        return dialogo('Aviso', function (f, d) {
            f.appendChild(el('p', null, msg));
            var b = el('button', 'btn', 'Entendi');
            b.value = 'ok';
            f.appendChild(b);
        });
    }

    function lerImagem(file) {
        return new Promise(function (ok, erro) {
            if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return erro('Use uma imagem PNG, JPG, WEBP ou GIF.');
            if (file.size > 10 * 1024 * 1024) return erro('A imagem passa de 10 MB.');
            var fr = new FileReader();
            fr.onerror = function () {
                erro('Não foi possível ler a imagem.');
            };
            fr.onload = function () {
                var im = new Image();
                im.onerror = function () {
                    erro('Não foi possível abrir a imagem.');
                };
                im.onload = function () {
                    var W = 720,
                        H = 405,
                        cv = document.createElement('canvas');
                    cv.width = W;
                    cv.height = H;
                    var x = cv.getContext('2d');
                    var r = Math.max(W / im.width, H / im.height),
                        w = im.width * r,
                        h = im.height * r;
                    x.fillStyle = '#0b0e1d';
                    x.fillRect(0, 0, W, H);
                    x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
                    var q = 0.84,
                        out = cv.toDataURL('image/jpeg', q);
                    while (out.length > 200000 && q > 0.4) {
                        q -= 0.08;
                        out = cv.toDataURL('image/jpeg', q);
                    }
                    if (out.length > 280000) return erro('A imagem ficou pesada demais. Escolha outra.');
                    ok(out);
                };
                im.src = fr.result;
            };
            fr.readAsDataURL(file);
        });
    }
    function dialogoApp(s) {
        s = s || {};
        var novo = !s.id,
            cmd = eComandante(),
            pos = s.posicao || 0;
        dialogo(
            novo
                ? cmd
                    ? 'Nova cabine ' + pos
                    : 'Novo lounge'
                : cmd
                  ? 'Alterar cabine' + (pos ? ' ' + pos : '')
                  : 'Editar lounge',
            function (f, d) {
                var st = {
                    icone: IC[s.icone] ? s.icone : 'sparkles',
                    cor: s.cor || '#d4af37',
                    capa: s.capa || null,
                    capaMudou: false
                };
                var t = campo('Nome do aplicativo', 'eT', 'text', { maxLength: 40, value: s.titulo || '' }),
                    de = campo('Descrição curta', 'eD', 'textarea', { maxLength: 140, value: s.descricao || '' }),
                    u = campo('Link (https://…)', 'eU', 'url', { value: s.url || '', placeholder: 'https://' });
                var ct = campo('Categoria', 'eC', 'text', {
                    maxLength: 24,
                    value: s.categoria || '',
                    placeholder: 'Ex.: Entretenimento'
                });
                ct.i.setAttribute('list', 'cats');
                var dl = el('datalist');
                dl.id = 'cats';
                CATS.forEach(function (c) {
                    var o = el('option');
                    o.value = c;
                    dl.appendChild(o);
                });
                ct.n.appendChild(dl);
                [t, de, u, ct].forEach(function (x) {
                    f.appendChild(x.n);
                });
                var gp = el('div', 'campo');
                gp.appendChild(el('label', null, 'Imagem de capa (opcional)'));
                var pv = el('div', 'capa-prev'),
                    pi = el('img'),
                    arq = el('input'),
                    bar = el('div', 'capa-acoes'),
                    bs = el('button', 'btn btn--mini'),
                    br = el('button', 'btn btn--mini'),
                    pm = el('small', 'capa-dica', 'A imagem é recortada em formato 16:9 e otimizada automaticamente.');
                arq.type = 'file';
                arq.accept = 'image/png,image/jpeg,image/webp,image/gif';
                arq.hidden = true;
                bs.type = br.type = 'button';
                comIco(bs, 'image', 'Escolher imagem');
                comIco(br, 'trash-2', 'Remover imagem');
                function pintarCapa() {
                    pv.hidden = !st.capa;
                    if (st.capa) pi.src = st.capa;
                    br.hidden = !st.capa;
                }
                pi.alt = 'Prévia da capa';
                pv.appendChild(pi);
                bs.addEventListener('click', function () {
                    arq.click();
                });
                br.addEventListener('click', function () {
                    st.capa = null;
                    st.capaMudou = true;
                    pintarCapa();
                });
                arq.addEventListener('change', async function () {
                    if (!arq.files[0]) return;
                    pm.textContent = 'Preparando a imagem…';
                    try {
                        st.capa = await lerImagem(arq.files[0]);
                        st.capaMudou = true;
                        pm.textContent = 'Pronto. Clique em Salvar para aplicar.';
                    } catch (e) {
                        pm.textContent = String(e);
                    }
                    arq.value = '';
                    pintarCapa();
                });
                bar.appendChild(bs);
                bar.appendChild(br);
                gp.appendChild(pv);
                gp.appendChild(bar);
                gp.appendChild(arq);
                gp.appendChild(pm);
                f.appendChild(gp);
                pintarCapa();
                var gi = el('div', 'campo');
                gi.appendChild(el('label', null, 'Ícone'));
                var wi = el('div', 'icones');
                ICONES.forEach(function (ic) {
                    var b = el('button', 'ic-op');
                    b.appendChild(ico(ic));
                    b.type = 'button';
                    b.setAttribute('aria-pressed', String(st.icone === ic));
                    b.setAttribute('aria-label', 'Ícone ' + ic);
                    b.addEventListener('click', function () {
                        st.icone = ic;
                        [].forEach.call(wi.children, function (x) {
                            x.setAttribute('aria-pressed', String(x === b));
                        });
                    });
                    wi.appendChild(b);
                });
                gi.appendChild(wi);
                f.appendChild(gi);
                var gc = el('div', 'campo');
                gc.appendChild(el('label', null, 'Cor de destaque'));
                var wc = el('div', 'cores');
                CORES.forEach(function (c) {
                    var b = el('button', 'cor-op');
                    b.type = 'button';
                    b.style.setProperty('--c', c);
                    b.setAttribute('aria-pressed', String(st.cor.toLowerCase() === c));
                    b.setAttribute('aria-label', 'Cor ' + c);
                    b.addEventListener('click', function () {
                        st.cor = c;
                        [].forEach.call(wc.children, function (x) {
                            x.setAttribute('aria-pressed', String(x === b));
                        });
                    });
                    wc.appendChild(b);
                });
                gc.appendChild(wc);
                f.appendChild(gc);
                var ck = el('label', 'chk'),
                    ci = el('input');
                ci.type = 'checkbox';
                ci.checked = novo ? true : !!s.ativo;
                ck.appendChild(ci);
                ck.appendChild(el('span', null, cmd ? 'Mostrar esta cabine' : 'Visível para os comandantes'));
                f.appendChild(ck);
                var pub = true;
                if (cmd) {
                    var gv = el('div', 'campo');
                    gv.appendChild(el('label', null, 'Quem pode ver'));
                    var sel = el('select');
                    sel.id = 'eV';
                    [
                        ['1', 'Pública · todos os comandantes veem'],
                        ['0', 'Privada · só eu vejo']
                    ].forEach(function (o) {
                        var op = el('option', null, o[1]);
                        op.value = o[0];
                        sel.appendChild(op);
                    });
                    pub = novo ? true : s.publica !== false;
                    sel.value = pub ? '1' : '0';
                    if (pos === 1) {
                        sel.value = '1';
                        sel.disabled = true;
                    }
                    gv.appendChild(sel);
                    if (pos === 1) gv.appendChild(el('small', 'capa-dica', 'A cabine 1 é sempre pública.'));
                    f.appendChild(gv);
                    sel.addEventListener('change', function () {
                        pub = sel.value === '1';
                    });
                }
                var msg = el('p', 'msg');
                f.appendChild(msg);
                var lb = el('div', 'linha-btns'),
                    sv = el('button', 'btn btn--ouro', novo ? 'Criar' : 'Salvar'),
                    cn = el('button', 'btn', 'Cancelar');
                sv.type = 'submit';
                cn.type = 'button';
                cn.addEventListener('click', function () {
                    d.close();
                });
                f.addEventListener('submit', async function (e) {
                    e.preventDefault();
                    msg.textContent = '';
                    var url = urlOk(u.i.value);
                    if (!t.i.value.trim()) {
                        msg.textContent = 'Informe o nome.';
                        return;
                    }
                    if (!url) {
                        msg.textContent = 'O link precisa começar com https://';
                        return;
                    }
                    var obj = {
                        id: s.id || null,
                        titulo: t.i.value.trim(),
                        descricao: de.i.value.trim(),
                        url: url,
                        icone: st.icone,
                        categoria: ct.i.value.trim(),
                        cor: st.cor,
                        ativo: ci.checked,
                        publica: cmd ? (pos === 1 ? true : pub) : true
                    };
                    if (novo || st.capaMudou) obj.capa = st.capa;
                    sv.disabled = true;
                    var r = await sb.rpc('lounge_cabine_salvar', { p: obj });
                    if (r.error) {
                        sv.disabled = false;
                        msg.textContent = msgErro(r.error);
                        return;
                    }
                    d.close();
                    await carregarTudo();
                    desenharLobby();
                });
                lb.appendChild(cn);
                lb.appendChild(sv);
                f.appendChild(lb);
            }
        );
    }
    function dialogoTextos() {
        dialogo('Textos do Lounge', function (f, d) {
            var a = campo('Título', 'cfT', 'text', { maxLength: 40, value: config.titulo || '' }),
                b = campo('Subtítulo', 'cfS', 'text', { maxLength: 80, value: config.subtitulo || '' }),
                c = campo('Mensagem de boas-vindas', 'cfB', 'textarea', {
                    maxLength: 240,
                    value: config.boas_vindas || ''
                });
            [a, b, c].forEach(function (x) {
                f.appendChild(x.n);
            });
            var msg = el('p', 'msg');
            f.appendChild(msg);
            var lb = el('div', 'linha-btns'),
                sv = el('button', 'btn btn--ouro', 'Salvar'),
                cn = el('button', 'btn', 'Cancelar');
            sv.type = 'submit';
            cn.type = 'button';
            cn.addEventListener('click', function () {
                d.close();
            });
            f.addEventListener('submit', async function (e) {
                e.preventDefault();
                var r = await sb.from('lounge_config').upsert(
                    [
                        { chave: 'titulo', valor: a.i.value.trim() },
                        { chave: 'subtitulo', valor: b.i.value.trim() },
                        { chave: 'boas_vindas', valor: c.i.value.trim() }
                    ],
                    { onConflict: 'chave' }
                );
                if (r.error) {
                    msg.textContent = 'Não foi possível salvar.';
                    return;
                }
                d.close();
                await carregarTudo();
                desenharLobby();
            });
            lb.appendChild(cn);
            lb.appendChild(sv);
            f.appendChild(lb);
        });
    }

    async function ssoLounge() {
        await carregarPortal();
        if (!perfilPortal || !sbPortal) return false;
        var s = await sb.auth.getSession(),
            u = s && s.data && s.data.session && s.data.session.user,
            esperado = emailDe(perfilPortal.bp);
        if (u && String(u.email || '').toLowerCase() === esperado) return true;
        if (u) {
            try {
                await sb.auth.signOut({ scope: 'local' });
            } catch (e) {}
        }
        for (var i = 0; i < 2; i++) {
            var r = await sbPortal.rpc('lounge_sso');
            if (r.error || !r.data || !r.data.ok) return false;
            var l = await sb.auth.signInWithPassword({ email: r.data.email, password: r.data.senha });
            if (!l.error) return true;
        }
        return false;
    }
    async function iniciar() {
        try {
            await ssoLounge();
        } catch (e) {}
        try {
            await iniciarTela();
        } finally {
            fecharIntro();
        }
    }
    async function iniciarTela() {
        var s = await sb.auth.getSession();
        var u = s && s.data && s.data.session && s.data.session.user;
        if (!u) {
            if (!perfilPortal) await carregarPortal();
            return telaDesafio();
        }
        uid = u.id;
        var r = await sb.from('lounge_perfis').select('*').eq('user_id', uid).maybeSingle();
        if (r.error || !r.data) {
            await sb.auth.signOut();
            return telaLogin({ t: 'Esta conta não tem acesso ao Lounge.' });
        }
        perfil = r.data;
        if (perfil.papel === 'passageiro' && perfil.troca_senha) return telaTroca();
        abrirLobby();
    }

    var introT0 = Date.now(),
        introFeita = false;
    function fecharIntro() {
        if (introFeita) return;
        introFeita = true;
        var i = document.getElementById('lgIntro');
        if (!i) return;
        var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var nome = (perfil && perfil.nome) || (perfilPortal && perfilPortal.nome) || '';
        var st = document.getElementById('lgIntroS');
        if (st) st.textContent = nome ? 'Bem-vindo a bordo, ' + nome : 'Bem-vindo a bordo';
        i.classList.add('is-ok');
        setTimeout(
            function () {
                i.classList.add('is-saindo');
                setTimeout(function () {
                    i.remove();
                }, 700);
            },
            reduz ? 300 : Math.max(900, 2400 - (Date.now() - introT0))
        );
    }
    setTimeout(fecharIntro, 9000);
    function ligar() {
        if (!window.supabase || !CFG.SUPABASE_URL) {
            return setTimeout(ligar, 150);
        }
        sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
            auth: { storageKey: 'sb-lounge-auth', persistSession: true, autoRefreshToken: true }
        });
        iniciar();
    }
    ligar();
})();
