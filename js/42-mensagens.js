(function () {
    'use strict';
    var C = window.PortalCore;
    if (!C) return;
    var el = C.el;
    function sb() {
        return C.sb();
    }
    function um(d) {
        return Array.isArray(d) ? d[0] : d;
    }
    function erro(e) {
        return C.erroBanco ? C.erroBanco(e) : 'Erro: ' + ((e && e.message) || e);
    }
    function btn(txt, ic, fn, cls) {
        var b = el('button', cls || 'btn btn--outline btn--sm');
        b.type = 'button';
        if (ic) b.appendChild(C.icon(ic, true));
        b.appendChild(el('span', null, txt));
        b.addEventListener('click', fn);
        return b;
    }

    var ESTILOS = [
        ['info', 'Informação (azul)'],
        ['sucesso', 'Boa notícia (verde)'],
        ['alerta', 'Atenção (âmbar)'],
        ['urgente', 'Urgente (vermelho)']
    ];
    var FORMATOS = [
        ['balao', 'Balão no canto da tela'],
        ['faixa', 'Faixa no topo da página'],
        ['janela', 'Janela no centro (exige "Entendi")']
    ];
    var DESTINOS = [
        ['todos', 'Todo mundo que abrir o portal (com ou sem login)'],
        ['agentes', 'Só quem tem o papel de agente'],
        ['bps', 'Só estes BPs…']
    ];
    var PRAZOS = [
        [5, '5 minutos'],
        [15, '15 minutos'],
        [30, '30 minutos'],
        [60, '1 hora'],
        [120, '2 horas'],
        [240, '4 horas'],
        [480, '8 horas'],
        [1440, '1 dia'],
        [2880, '2 dias'],
        [4320, '3 dias'],
        [10080, '7 dias'],
        [21600, '15 dias'],
        [44640, '31 dias (máximo)']
    ];
    var ESTILO_NOME = { info: 'Informação', sucesso: 'Boa notícia', alerta: 'Atenção', urgente: 'Urgente' },
        FORMATO_NOME = { balao: 'Balão', faixa: 'Faixa', janela: 'Janela' };

    function quando(iso) {
        var d = new Date(iso);
        return isNaN(d)
            ? ''
            : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    }
    function restante(iso) {
        var ms = new Date(iso) - Date.now();
        if (ms <= 0) return 'expirada';
        var m = Math.round(ms / 60000);
        if (m < 60) return 'some em ' + Math.max(1, m) + ' min';
        var h = Math.floor(m / 60);
        if (h < 48) return 'some em ' + h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
        return 'some em ' + Math.round(h / 24) + ' dias';
    }

    var ESPERA = 10;
    function segEspera(m) {
        var v = m && m.espera != null && m.espera !== '' ? Number(m.espera) : ESPERA;
        return isFinite(v) && v >= 0 ? v : ESPERA;
    }
    function iniciarEspera(no) {
        if (!no || no.getAttribute('data-esp')) return;
        no.setAttribute('data-esp', '1');
        var ok = no.querySelector('.msg-ok'),
            x = no.querySelector('.msg-x');
        if (!ok && !x) return;
        var ESP = Number(no.getAttribute('data-esp-s'));
        if (!(ESP > 0)) return;
        var dec = 0,
            txt = ok && ok.querySelector('.msg-ok-txt'),
            barra = ok && ok.querySelector('.msg-ok-barra');
        var t = setInterval(function () {
            if (!no.isConnected) {
                clearInterval(t);
                return;
            }
            if (document.hidden) return;
            dec += 0.1;
            var p = Math.min(1, dec / ESP);
            if (barra) barra.style.width = p * 100 + '%';
            if (txt) txt.textContent = p < 1 ? 'Entendi (' + Math.ceil(ESP - dec) + 's)' : 'Entendi';
            if (p >= 1) {
                clearInterval(t);
                [ok, x].forEach(function (b) {
                    if (b) {
                        b.disabled = false;
                        b.removeAttribute('data-espera');
                    }
                });
                if (ok) {
                    ok.classList.remove('msg-ok--espera');
                    if (barra) barra.remove();
                }
            }
        }, 100);
    }

    var IMG_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/,
        LINK_OK = /^(https?:\/\/[^\s<>"']+|#(form\/[a-z0-9][a-z0-9-]{1,58}|[a-z][a-z0-9-]{1,40}))$/i;

    function normalizarLink(u) {
        u = String(u || '').trim();
        if (!u) return '';
        var m = u.match(/^(?:https?:\/\/([^\/#?]*)\/?)?(#[^\s]+)$/i);
        if (m && (!m[1] || m[1].toLowerCase() === location.host.toLowerCase())) u = m[2];
        var f = u.match(/^#forms?[-\/]([a-z0-9][a-z0-9-]{1,58})$/i);
        if (f) return '#form/' + f[1].toLowerCase();
        return /^#/.test(u) ? u.toLowerCase() : u;
    }

    function ampliar(src) {
        var fundo = el('div', 'msg-zoom');
        fundo.setAttribute('role', 'dialog');
        fundo.setAttribute('aria-modal', 'true');
        fundo.setAttribute('aria-label', 'Imagem ampliada');
        var im = document.createElement('img');
        im.src = src;
        im.alt = 'Imagem ampliada';
        var x = el('button', 'msg-zoom-x');
        x.type = 'button';
        x.setAttribute('aria-label', 'Fechar');
        x.title = 'Fechar';
        x.appendChild(C.icon('x', true));
        function fim() {
            document.removeEventListener('keydown', tecla, true);
            fundo.remove();
        }
        function tecla(e) {
            if (e.key === 'Escape') {
                e.stopPropagation();
                fim();
            }
        }
        x.addEventListener('click', fim);
        document.addEventListener('keydown', tecla, true);
        fundo.appendChild(im);
        fundo.appendChild(x);
        document.body.appendChild(fundo);
        x.focus();
    }

    async function reduzir(file) {
        var bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () {
            return createImageBitmap(file);
        });
        var k = Math.min(1, 1100 / bmp.width),
            cv = document.createElement('canvas');
        cv.width = Math.round(bmp.width * k);
        cv.height = Math.round(bmp.height * k);
        var cx = cv.getContext('2d');
        cx.fillStyle = '#fff';
        cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(bmp, 0, 0, cv.width, cv.height);
        var q = 0.88,
            d = cv.toDataURL('image/jpeg', q);
        while (d.length > 600000 && q > 0.4) {
            q -= 0.1;
            d = cv.toDataURL('image/jpeg', q);
        }
        if (d.length > 600000) throw new Error('A imagem é grande demais, mesmo reduzida. Use uma imagem menor.');
        return d;
    }

    function seguirLink(u) {
        try {
            if (/^#form\//.test(u)) {
                var a = document.createElement('a');
                a.href = u;
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                a.remove();
            } else if (u.charAt(0) === '#') {
                if (typeof openTab === 'function') openTab(u.slice(1));
            } else window.open(u, '_blank', 'noopener,noreferrer');
        } catch (e) {}
    }
    function cartao(m, aoFechar) {
        var n = el('div', 'msg msg--' + m.estilo + ' msg--' + m.formato);
        n.setAttribute('role', m.estilo === 'urgente' ? 'alert' : 'status');
        if (m.formato === 'janela') n.setAttribute('aria-live', 'polite');
        var ic = el('span', 'msg-ic');
        ic.appendChild(C.icon(m.icone || 'megaphone'));
        n.appendChild(ic);
        var corpo = el('div', 'msg-corpo');
        if (m.titulo) corpo.appendChild(el('strong', 'msg-titulo', m.titulo));
        corpo.appendChild(el('p', 'msg-texto', m.texto));
        if (IMG_OK.test(m.imagem || '')) {
            var fig = el('button', 'msg-img-bt');
            fig.type = 'button';
            fig.title = 'Clique para ampliar';
            fig.setAttribute('aria-label', 'Ampliar a imagem da mensagem');
            var im = document.createElement('img');
            im.className = 'msg-img';
            im.alt = 'Imagem enviada junto com a mensagem';
            im.src = m.imagem;
            fig.appendChild(im);
            fig.addEventListener('click', function () {
                ampliar(m.imagem);
            });
            corpo.appendChild(fig);
            n.classList.add('msg--com-img');
        }
        if (LINK_OK.test(m.link_url || '') && !(m.ent_link && aoFechar && m.dispensavel)) {
            var la = document.createElement('a');
            la.className = 'msg-link';
            la.href = m.link_url;
            if (m.link_url.charAt(0) === '#') {
                la.addEventListener('click', function (e) {
                    if (/^#form\//.test(m.link_url)) return;
                    e.preventDefault();
                    try {
                        if (typeof openTab === 'function') openTab(m.link_url.slice(1));
                    } catch (x) {}
                });
            } else {
                la.target = '_blank';
                la.rel = 'noopener noreferrer';
            }
            la.appendChild(C.icon('external-link', true));
            la.appendChild(el('span', null, m.link_texto || 'Abrir'));
            corpo.appendChild(la);
        }
        var rod = el('div', 'msg-rodape');
        rod.appendChild(el('span', 'msg-prazo', 'Visível até ' + quando(m.expira_em)));
        if (aoFechar && m.dispensavel) {
            var ok = el('button', 'msg-ok', 'Entendi');
            ok.type = 'button';
            ok.addEventListener('click', function () {
                if (ok.disabled) return;
                var u = m.ent_link && LINK_OK.test(m.link_url || '') ? m.link_url : '';
                aoFechar();
                if (u) seguirLink(u);
            });
            if (segEspera(m) > 0) {
                ok.disabled = true;
                ok.setAttribute('data-espera', '1');
                ok.classList.add('msg-ok--espera');
                ok.textContent = '';
                ok.appendChild(el('span', 'msg-ok-barra'));
                ok.appendChild(el('span', 'msg-ok-txt', 'Entendi'));
            }
            rod.appendChild(ok);
            n.setAttribute('data-esp-s', String(segEspera(m)));
        }
        corpo.appendChild(rod);
        n.appendChild(corpo);
        if (aoFechar && m.dispensavel && m.formato !== 'janela') {
            var x = el('button', 'msg-x');
            x.type = 'button';
            x.setAttribute('aria-label', 'Fechar mensagem');
            x.title = 'Fechar';
            x.appendChild(C.icon('x', true));
            if (segEspera(m) > 0) {
                x.disabled = true;
                x.setAttribute('data-espera', '1');
            }
            x.addEventListener('click', function () {
                if (!x.disabled) aoFechar();
            });
            n.appendChild(x);
        }
        return n;
    }

    var ativos = {},
        hFaixas = null,
        hBaloes = null,
        hJanela = null,
        janelaAtual = null,
        buscando = false,
        foco = null;
    function hosts() {
        if (!hFaixas) {
            hFaixas = el('div', 'msg-faixas');
            hFaixas.id = 'msgFaixas';
            document.body.insertBefore(hFaixas, document.body.firstChild);
        }
        if (!hBaloes) {
            hBaloes = el('div', 'msg-baloes');
            hBaloes.id = 'msgBaloes';
            document.body.appendChild(hBaloes);
        }
        if (!hJanela) {
            hJanela = el('div', 'msg-janela-fundo');
            hJanela.id = 'msgJanela';
            hJanela.hidden = true;
            document.body.appendChild(hJanela);
        }
    }
    function tirar(id) {
        var a = ativos[id];
        if (!a) return;
        delete ativos[id];
        if (a.no && a.no.parentNode) a.no.parentNode.removeChild(a.no);
        if (janelaAtual === id) {
            janelaAtual = null;
            hJanela.hidden = true;
            hJanela.textContent = '';
            try {
                if (foco && foco.focus) foco.focus();
            } catch (e) {}
            foco = null;
            proximaJanela();
        }
    }
    var CHAVE_DISP = 'portal_msg_dispensadas';
    function lerDisp() {
        try {
            var v = JSON.parse(localStorage.getItem(CHAVE_DISP) || '[]');
            return Array.isArray(v) ? v : [];
        } catch (e) {
            return [];
        }
    }
    function gravarDisp(id) {
        try {
            var v = lerDisp().filter(function (k) {
                return k !== String(id);
            });
            v.push(String(id));
            localStorage.setItem(CHAVE_DISP, JSON.stringify(v.slice(-200)));
        } catch (e) {}
    }
    function publico() {
        return !(window.suporteLuaNivel | 0);
    }
    function fechar(id) {
        var anon = publico();
        tirar(id);
        if (anon) {
            gravarDisp(id);
            return;
        }
        sb()
            .rpc('mensagem_dispensar', { p_id: id })
            .then(
                function () {},
                function () {}
            );
    }
    function proximaJanela() {
        if (janelaAtual) return;
        var id = Object.keys(ativos)
            .filter(function (k) {
                return ativos[k].m.formato === 'janela';
            })
            .sort(function (a, b) {
                return ativos[a].ordem - ativos[b].ordem;
            })[0];
        if (!id) return;
        var a = ativos[id];
        janelaAtual = id;
        foco = document.activeElement;
        hJanela.textContent = '';
        hJanela.hidden = false;
        var caixa = el('div', 'msg-janela');
        caixa.setAttribute('role', 'dialog');
        caixa.setAttribute('aria-modal', 'true');
        caixa.setAttribute('aria-label', a.m.titulo || 'Mensagem');
        caixa.appendChild(a.no);
        hJanela.appendChild(caixa);
        iniciarEspera(a.no);
        var ok = a.no.querySelector('.msg-ok');
        if (ok && !ok.disabled) ok.focus();
    }
    function montar(m, ordem) {
        var a = { m: m, ordem: ordem, no: null };
        ativos[m.id] = a;
        a.no = cartao(m, function () {
            fechar(m.id);
        });
        if (m.formato === 'faixa') {
            hFaixas.appendChild(a.no);
            iniciarEspera(a.no);
        } else if (m.formato === 'balao') {
            hBaloes.appendChild(a.no);
            iniciarEspera(a.no);
        } else proximaJanela();
    }
    function limpar() {
        Object.keys(ativos).forEach(tirar);
    }
    function podarVencidas() {
        Object.keys(ativos).forEach(function (id) {
            if (new Date(ativos[id].m.expira_em) <= Date.now()) tirar(id);
        });
    }
    var ultimaBusca = 0;
    /* Economia de dados do Supabase: as imagens das mensagens (até 700 KB cada) eram baixadas de novo a cada
       consulta. Agora ficam guardadas no aparelho (IndexedDB) por 60 minutos enquanto a lista de mensagens
       não mudar. Se algo mudar, baixa de novo. */
    var ANX_MS = 3600000;
    function idb() {
        return new Promise(function (ok) {
            try {
                var q = indexedDB.open('portal_msg_cache', 1);
                q.onupgradeneeded = function () {
                    q.result.createObjectStore('anexos');
                };
                q.onsuccess = function () {
                    ok(q.result);
                };
                q.onerror = function () {
                    ok(null);
                };
            } catch (e) {
                ok(null);
            }
        });
    }
    function idbLer(chave) {
        return idb().then(function (db) {
            if (!db) return null;
            return new Promise(function (ok) {
                try {
                    var r = db.transaction('anexos').objectStore('anexos').get(chave);
                    r.onsuccess = function () {
                        ok(r.result || null);
                    };
                    r.onerror = function () {
                        ok(null);
                    };
                } catch (e) {
                    ok(null);
                }
            });
        });
    }
    function idbGravar(chave, valor) {
        return idb().then(function (db) {
            if (!db) return;
            try {
                db.transaction('anexos', 'readwrite').objectStore('anexos').put(valor, chave);
            } catch (e) {}
        });
    }
    function assinatura(lista) {
        var o = {};
        lista.forEach(function (m) {
            o[String(m.id)] = JSON.stringify([m.titulo, m.texto, m.icone, m.estilo, m.formato, m.expira_em]);
        });
        return o;
    }
    async function anexosCache(lista, anon) {
        var p = window.suporteLuaPerfil,
            chave = (anon ? 'anon' : 'u' + (p && p.bp ? p.bp : '')) + '_' + (anon ? 'p' : 'm'),
            sig = assinatura(lista),
            c = await idbLer(chave);
        if (
            c &&
            c.sig &&
            Date.now() - c.t < ANX_MS &&
            Array.isArray(c.data) &&
            Object.keys(sig).every(function (id) {
                return c.sig[id] === sig[id];
            })
        )
            return { data: c.data, error: null };
        var ra = await sb().rpc(anon ? 'mensagens_anexos_publicas' : 'mensagens_anexos_para_mim');
        if (!ra.error) idbGravar(chave, { sig: sig, t: Date.now(), data: ra.data || [] });
        return ra;
    }
    function buscarSeVelha(ms) {
        if (!document.hidden && Date.now() - ultimaBusca >= ms) buscar();
    }
    async function buscar() {
        ultimaBusca = Date.now();
        try {
            await buscarBase();
        } finally {
            document.dispatchEvent(new CustomEvent('portal:mensagensPronto'));
        }
    }
    async function buscarBase() {
        if (buscando) return;
        if (!sb()) return;
        var anon = publico();
        buscando = true;
        try {
            hosts();
            var r = await sb().rpc(anon ? 'mensagens_publicas' : 'mensagens_para_mim');
            if (r.error) return;
            var lista = r.data || [],
                vivos = {};
            if (anon) {
                var disp = lerDisp();
                lista = lista.filter(function (m) {
                    return disp.indexOf(String(m.id)) < 0;
                });
            }
            if (lista.length) {
                try {
                    var ra = await anexosCache(lista, anon);
                    if (!ra.error) {
                        var an = {};
                        (ra.data || []).forEach(function (x) {
                            an[String(x.mensagem_id)] = x;
                        });
                        lista.forEach(function (m) {
                            var x = an[String(m.id)];
                            if (x) {
                                m.imagem = x.imagem || '';
                                m.link_url = x.link_url || '';
                                m.link_texto = x.link_texto || '';
                                if (x.espera != null) m.espera = x.espera;
                                m.ent_link = !!x.ent_link;
                            }
                        });
                    }
                } catch (e) {}
            }
            lista.forEach(function (m, i) {
                vivos[m.id] = 1;
                if (!ativos[m.id]) montar(m, i);
                else if (JSON.stringify(ativos[m.id].m) !== JSON.stringify(m)) {
                    tirar(m.id);
                    montar(m, i);
                }
            });
            Object.keys(ativos).forEach(function (id) {
                if (!vivos[id]) tirar(id);
            });
        } catch (e) {
        } finally {
            buscando = false;
        }
    }
    document.addEventListener('suporteLua:auth', function () {
        limpar();
        buscar();
    });
    document.addEventListener('portal:mensagens', function () {
        setTimeout(buscar, 300);
    });
    document.addEventListener('visibilitychange', function () {
        buscarSeVelha(300000);
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && janelaAtual && ativos[janelaAtual] && ativos[janelaAtual].m.dispensavel)
            fechar(janelaAtual);
    });
    setInterval(podarVencidas, 15000);
    setInterval(function () {
        buscarSeVelha(600000);
    }, 60000);
    setTimeout(buscar, 1500);

    var abrirEditor = null;
    async function painel(host) {
        host.textContent = '';
        abrirEditor = function (m, re, pre) {
            editar(m, re, pre);
        };
        var aviso = el('p', 'bk-msg');
        aviso.hidden = true;
        aviso.setAttribute('role', 'status');
        host.appendChild(aviso);
        function dizer(t, ok) {
            aviso.hidden = !t;
            aviso.textContent = t || '';
            aviso.className = 'bk-msg ' + (ok ? 'bk-msg--ok' : 'bk-msg--err');
        }
        var intro = el(
            'p',
            'ger-hint',
            'Escreva um recado para os agentes. Ele aparece em até 10 minutos (para "Todo mundo", até em quem não tem conta) e some sozinho no fim do prazo. Quem fecha com "Entendi" não vê de novo.'
        );
        host.appendChild(intro);
        var topo = el('div', 'pf-topo');
        topo.appendChild(
            btn(
                'Nova mensagem',
                'plus',
                function () {
                    editar(null);
                },
                'btn btn--primary btn--sm'
            )
        );
        host.appendChild(topo);
        var sk = window.PortalSkeleton ? window.PortalSkeleton.painel('tabela') : null;
        if (sk) host.appendChild(sk);
        var r = await sb().from('portal_mensagens').select('*').order('criado_em', { ascending: false }).limit(100);
        if (sk && sk.parentNode) sk.parentNode.removeChild(sk);
        if (r.error) {
            host.appendChild(el('p', 'ger-msg', erro(r.error)));
            return;
        }
        var lista = r.data || [],
            leu = {};
        if (lista.length) {
            var rl = await sb()
                .from('portal_mensagens_lidas')
                .select('mensagem_id')
                .in(
                    'mensagem_id',
                    lista.map(function (m) {
                        return m.id;
                    })
                );
            (rl.data || []).forEach(function (x) {
                leu[x.mensagem_id] = (leu[x.mensagem_id] || 0) + 1;
            });
        }
        if (!lista.length) {
            host.appendChild(el('p', 'card-text', 'Nenhuma mensagem enviada ainda.'));
            return;
        }
        var t = el('div', 'table-card dev-table'),
            tb = el('table', 'dir-table'),
            th = el('thead'),
            tr = el('tr');
        ['Mensagem', 'Para', 'Visível até', 'Estado', 'Fecharam', ''].forEach(function (x) {
            var h = el('th', null, x);
            h.scope = 'col';
            tr.appendChild(h);
        });
        th.appendChild(tr);
        tb.appendChild(th);
        var b = el('tbody');
        lista.forEach(function (m) {
            var tr2 = el('tr'),
                vivo = m.ativo && new Date(m.expira_em) > Date.now();
            var c1 = el('td'),
                l1 = el('div', 'msg-lin'),
                ic = el('span', 'msg-mini msg-mini--' + m.estilo);
            ic.appendChild(C.icon(m.icone || 'megaphone', true));
            l1.appendChild(ic);
            var tx = el('div');
            tx.appendChild(
                el('strong', null, m.titulo || (m.texto.length > 50 ? m.texto.slice(0, 50) + '…' : m.texto))
            );
            tx.appendChild(
                el(
                    'div',
                    'ger-hint',
                    ESTILO_NOME[m.estilo] +
                        ' · ' +
                        FORMATO_NOME[m.formato] +
                        (m.titulo ? ' · ' + (m.texto.length > 70 ? m.texto.slice(0, 70) + '…' : m.texto) : '')
                )
            );
            l1.appendChild(tx);
            c1.appendChild(l1);
            tr2.appendChild(c1);
            tr2.appendChild(
                el(
                    'td',
                    null,
                    m.destino === 'todos'
                        ? 'Todos (com ou sem login)'
                        : m.destino === 'agentes'
                          ? 'Só agentes'
                          : m.bps.length + ' BP(s)'
                )
            );
            tr2.appendChild(el('td', null, quando(m.expira_em)));
            var st = el('td'),
                pill = el('span', 'pf-pill');
            pill.style.setProperty('--c', !m.ativo ? '#6b7280' : vivo ? '#16a34a' : '#d97706');
            pill.textContent = !m.ativo ? 'Desligada' : vivo ? 'No ar · ' + restante(m.expira_em) : 'Expirada';
            st.appendChild(pill);
            tr2.appendChild(st);
            tr2.appendChild(el('td', null, m.dispensavel ? String(leu[m.id] || 0) : '—'));
            var ac = el('td', 'cm-acoes');
            ac.appendChild(
                btn('Editar', 'pencil', function () {
                    editar(m);
                })
            );
            var ligavel = !m.ativo && new Date(m.expira_em) > Date.now();
            ac.appendChild(
                btn(vivo ? 'Tirar do ar' : ligavel ? 'Ligar' : 'Reenviar', vivo ? 'eye-off' : 'send', function () {
                    if (vivo || ligavel) alternar(m);
                    else editar(m, true);
                })
            );
            ac.appendChild(
                btn('Excluir', 'trash-2', async function () {
                    if (!(await window.PortalDialogo.confirmar('Excluir esta mensagem? Ela some para todos.'))) return;
                    var x = await sb().from('portal_mensagens').delete().eq('id', m.id);
                    if (x.error) {
                        dizer(erro(x.error));
                        return;
                    }
                    dizer('Mensagem excluída.', true);
                    document.dispatchEvent(new CustomEvent('portal:mensagens'));
                    painel(host);
                })
            );
            tr2.appendChild(ac);
            b.appendChild(tr2);
        });
        tb.appendChild(b);
        t.appendChild(tb);
        host.appendChild(t);
        async function alternar(m) {
            var x = await sb().from('portal_mensagens').update({ ativo: !m.ativo }).eq('id', m.id).select();
            if (x.error) {
                dizer(erro(x.error));
                return;
            }
            dizer(m.ativo ? 'Mensagem tirada do ar.' : 'Mensagem ligada.', true);
            document.dispatchEvent(new CustomEvent('portal:mensagens'));
            painel(host);
        }

        function editar(m, reenviar, pre) {
            var novo = !m || !!reenviar,
                w =
                    m ||
                    Object.assign(
                        {
                            titulo: '',
                            texto: '',
                            icone: 'megaphone',
                            estilo: 'info',
                            formato: 'balao',
                            destino: 'todos',
                            bps: [],
                            dispensavel: true
                        },
                        pre || {}
                    );
            var anexo = { imagem: w.imagem || '', link_url: w.link_url || '', link_texto: w.link_texto || '' };
            var box = el('div', 'pf-corpo'),
                lm = el('p', 'bk-msg');
            lm.hidden = true;
            var ico = C.seletorIcone('Ícone', w.icone || 'megaphone'),
                tit = C.campo('Título (opcional)', w.titulo, 80, 'ex.: Mudança no fluxo de reembolso'),
                txt = C.campo('Mensagem', w.texto, 1000, 'Escreva o recado para os agentes…', 5);
            var imSec = el('div', 'lf msg-imgsec'),
                imLb = el('label', null, 'Imagem (opcional) — escolha um arquivo ou cole com Ctrl+V'),
                imIn = el('input', 'login-input'),
                imPv = el('div', 'msg-imgprev'),
                imRm = btn('Remover imagem', 'trash-2', function () {
                    anexo.imagem = '';
                    imIn.value = '';
                    pintarImg();
                    atualizar();
                });
            imIn.type = 'file';
            imIn.accept = 'image/png,image/jpeg,image/webp';
            imIn.setAttribute('aria-label', 'Imagem da mensagem');
            imSec.appendChild(imLb);
            imSec.appendChild(imIn);
            imSec.appendChild(imPv);
            imSec.appendChild(imRm);
            function pintarImg() {
                imPv.textContent = '';
                imRm.hidden = !anexo.imagem;
                if (IMG_OK.test(anexo.imagem)) {
                    var pi = document.createElement('img');
                    pi.src = anexo.imagem;
                    pi.alt = 'Prévia da imagem';
                    imPv.appendChild(pi);
                }
            }
            async function receberImg(f) {
                if (!f) return;
                lm.hidden = true;
                try {
                    anexo.imagem = await reduzir(f);
                } catch (e) {
                    lm.textContent = (e && e.message) || 'Não consegui ler a imagem.';
                    lm.hidden = false;
                }
                pintarImg();
                atualizar();
            }
            imIn.addEventListener('change', function () {
                receberImg(imIn.files && imIn.files[0]);
            });
            box.addEventListener('paste', function (e) {
                var it = [].filter.call((e.clipboardData && e.clipboardData.items) || [], function (i) {
                    return /^image\//.test(i.type);
                })[0];
                if (it) {
                    e.preventDefault();
                    receberImg(it.getAsFile());
                }
            });
            var lkU = C.campo(
                    'Link (https://… ou atalho do portal, ex.: #form/cadastro)',
                    anexo.link_url,
                    300,
                    'https://… ou #form/nome-do-formulario'
                ),
                lkT = C.campo('Texto do botão do link', anexo.link_texto, 60, 'ex.: Abrir o validador de atestados');
            function campoDe(c) {
                return c.n.querySelector('input,textarea');
            }
            if ((m && m.id && !reenviar) || (reenviar && m && m.id)) {
                sb()
                    .rpc('mensagem_anexo_ler', { p_id: String(m.id) })
                    .then(
                        function (ra) {
                            var d = um(ra && ra.data);
                            if (!ra.error && d) {
                                anexo.imagem = d.imagem || '';
                                campoDe(lkU).value = d.link_url || '';
                                campoDe(lkT).value = d.link_texto || '';
                                if (d.espera != null) {
                                    var se = esp.n.querySelector('select');
                                    if (se) se.value = String(d.espera);
                                }
                                if (d.ent_link) {
                                    var ck = el_.n.querySelector('input');
                                    if (ck) ck.checked = true;
                                }
                                pintarImg();
                                atualizar();
                            }
                        },
                        function () {}
                    );
            }
            var es = C.seletor('Estilo', ESTILOS, w.estilo),
                fo = C.seletor('Como aparece', FORMATOS, w.formato),
                de = C.seletor('Quem recebe', DESTINOS, w.destino);
            var bpsC = C.campo(
                'BPs (um por linha ou separados por vírgula)',
                (w.bps || []).join('\n'),
                4000,
                '1234567\n7654321',
                4
            );
            var opsPrazo = (novo ? [] : [['keep', 'Manter o prazo atual (até ' + quando(m.expira_em) + ')']])
                .concat(
                    PRAZOS.map(function (p) {
                        return [String(p[0]), (novo ? '' : 'Contar de agora: ') + p[1]];
                    })
                )
                .concat([['custom', 'Outro tempo…']]);
            var pr = C.seletor('Por quanto tempo fica visível', opsPrazo, novo ? '1440' : 'keep');
            var cuN = el('input', 'login-input');
            cuN.type = 'number';
            cuN.min = '1';
            cuN.value = '3';
            cuN.setAttribute('aria-label', 'Quantidade');
            var cuU = el('select', 'login-input');
            cuU.setAttribute('aria-label', 'Unidade');
            [
                ['1', 'minutos'],
                ['60', 'horas'],
                ['1440', 'dias']
            ].forEach(function (u) {
                var o = el('option', null, u[1]);
                o.value = u[0];
                if (u[0] === '60') o.selected = true;
                cuU.appendChild(o);
            });
            var cu = el('div', 'lf msg-custom');
            cu.appendChild(el('label', null, 'Tempo'));
            var cl = el('div', 'msg-custom-lin');
            cl.appendChild(cuN);
            cl.appendChild(cuU);
            cu.appendChild(cl);
            var esp = C.seletor(
                    'Botão "Entendi"',
                    [
                        ['10', 'Libera depois de 10 segundos (com barra de leitura)'],
                        ['0', 'Libera na hora (sem tempo)'],
                        ['5', 'Libera depois de 5 segundos'],
                        ['15', 'Libera depois de 15 segundos'],
                        ['30', 'Libera depois de 30 segundos']
                    ],
                    String(w.espera != null ? w.espera : 10)
                ),
                di = C.caixa('Quem recebe pode fechar com "Entendi"', w.dispensavel !== false),
                el_ = C.caixa('O botão "Entendi" também leva ao link (fecha a mensagem e abre o link)', !!w.ent_link),
                dica = el('p', 'ger-hint');
            var g = el('div', 'cm-grid');
            g.appendChild(es.n);
            g.appendChild(fo.n);
            var previa = el('div', 'msg-previa'),
                prevT = el('p', 'ger-hint', 'Prévia (é assim que quem recebe vê):'),
                prevC = el('div', 'msg-previa-area');
            [
                ico.n,
                tit.n,
                txt.n,
                imSec,
                lkU.n,
                lkT.n,
                g,
                de.n,
                bpsC.n,
                pr.n,
                cu,
                esp.n,
                di.n,
                el_.n,
                dica,
                prevT,
                prevC
            ].forEach(function (n) {
                box.appendChild(n);
            });
            previa = prevC;
            function minutos() {
                var v = pr.get();
                if (v === 'keep') return null;
                if (v === 'custom') return Math.round((+cuN.value || 0) * +cuU.value);
                return +v;
            }
            function lerBps() {
                var s = {};
                (bpsC.get().match(/\d{3,12}/g) || []).forEach(function (x) {
                    s[x] = 1;
                });
                return Object.keys(s);
            }
            function atualizar() {
                bpsC.n.hidden = de.get() !== 'bps';
                cu.hidden = pr.get() !== 'custom';
                var jan = fo.get() === 'janela';
                var cb = di.n.querySelector('input');
                if (jan) {
                    cb.checked = true;
                    cb.disabled = true;
                } else cb.disabled = false;
                dica.textContent = jan
                    ? 'A janela bloqueia a tela até a pessoa clicar em "Entendi" (ou o prazo acabar), por isso ela sempre pode ser fechada.'
                    : cb.checked
                      ? ''
                      : 'Sem "Entendi", a mensagem fica na tela de todos até o prazo acabar. Use só quando for realmente necessário.';
                var min = minutos();
                previa.textContent = '';
                previa.appendChild(
                    cartao({
                        titulo: tit.get(),
                        texto: txt.get() || 'Sua mensagem aparece aqui.',
                        imagem: anexo.imagem,
                        link_url: normalizarLink(lkU.get()),
                        link_texto: lkT.get(),
                        espera: +esp.get(),
                        ent_link: !!el_.get(),
                        icone: ico.get() || 'megaphone',
                        estilo: es.get(),
                        formato: fo.get(),
                        dispensavel: cb.checked,
                        expira_em: new Date(min == null ? m.expira_em : Date.now() + (min || 0) * 60000).toISOString()
                    })
                );
            }
            box.addEventListener('input', atualizar);
            box.addEventListener('change', atualizar);
            box.addEventListener('click', function () {
                setTimeout(atualizar, 0);
            });
            pintarImg();
            atualizar();
            box.appendChild(lm);
            var ac = el('div', 'cm-acoes');
            ac.appendChild(
                btn(
                    novo ? 'Enviar mensagem' : 'Salvar',
                    'send',
                    async function () {
                        lm.hidden = true;
                        var er = '',
                            min = minutos(),
                            bps = lerBps();
                        if (!txt.get()) er = 'Escreva a mensagem.';
                        else if (de.get() === 'bps' && !bps.length) er = 'Informe ao menos um BP (só números).';
                        else if (min != null && (!(min >= 1) || min > 44640))
                            er = 'O tempo precisa ficar entre 1 minuto e 31 dias.';
                        else if (lkU.get() && !LINK_OK.test(normalizarLink(lkU.get())))
                            er =
                                'O link precisa começar com https:// ou ser um atalho do portal, como #form/cadastro (sem espaços).';
                        if (er) {
                            lm.textContent = er;
                            lm.hidden = false;
                            return;
                        }
                        var corpo = {
                            titulo: tit.get(),
                            texto: txt.get(),
                            icone: ico.get() || 'megaphone',
                            estilo: es.get(),
                            formato: fo.get(),
                            destino: de.get(),
                            bps: de.get() === 'bps' ? bps : [],
                            dispensavel: fo.get() === 'janela' ? true : di.get()
                        };
                        if (min != null) corpo.expira_em = new Date(Date.now() + min * 60000).toISOString();
                        var x = novo
                            ? await sb()
                                  .from('portal_mensagens')
                                  .insert(Object.assign({ ativo: true }, corpo))
                                  .select()
                            : await sb().from('portal_mensagens').update(corpo).eq('id', m.id).select();
                        if (x.error) {
                            lm.textContent = erro(x.error);
                            lm.hidden = false;
                            return;
                        }
                        var idMsg = (x.data && x.data[0] && x.data[0].id) || (m && m.id);
                        if (
                            idMsg != null &&
                            (anexo.imagem || normalizarLink(lkU.get()) || +esp.get() !== 10 || el_.get() || (m && m.id))
                        ) {
                            var pa = {
                                p_id: String(idMsg),
                                p_imagem: anexo.imagem || null,
                                p_link_url: normalizarLink(lkU.get()) || null,
                                p_link_texto: lkT.get() || null
                            };
                            if (+esp.get() !== 10) pa.p_espera = +esp.get();
                            if (el_.get() && pa.p_link_url) pa.p_ent_link = true;
                            var rs = await sb().rpc('mensagem_anexo_salvar', pa);
                            if (rs.error) {
                                if (novo && x.data && x.data[0]) {
                                    m = x.data[0];
                                    novo = false;
                                }
                                lm.textContent =
                                    'A mensagem foi salva, mas a imagem/link não: ' +
                                    erro(rs.error) +
                                    ' (rode os SQL 47, 48, 49 e 50 no Supabase).';
                                lm.hidden = false;
                                document.dispatchEvent(new CustomEvent('portal:mensagens'));
                                return;
                            }
                        }
                        C.fecharModal();
                        C.toast(novo ? 'Mensagem enviada!' : 'Mensagem atualizada.');
                        document.dispatchEvent(new CustomEvent('portal:mensagens'));
                        painel(host);
                    },
                    'btn btn--primary btn--sm'
                )
            );
            ac.appendChild(
                btn('Cancelar', 'x', function () {
                    C.fecharModal();
                })
            );
            box.appendChild(ac);
            C.abrirModal(
                reenviar ? 'Reenviar mensagem' : novo ? 'Nova mensagem' : 'Editar mensagem',
                'megaphone',
                box,
                true
            );
        }
    }

    async function novaComImagem(pre) {
        if (!abrirEditor) {
            var h = document.createElement('div');
            await painel(h);
        }
        if (abrirEditor) abrirEditor(null, false, pre || {});
    }
    window.PortalMensagens = { painel: painel, cartao: cartao, esperar: iniciarEspera, nova: novaComImagem };
})();
