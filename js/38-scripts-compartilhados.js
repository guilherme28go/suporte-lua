(function () {
    'use strict';
    var P = window.PortalPrefs,
        aba = document.getElementById('scripts');
    if (!P || !aba) return;
    var mount = aba.querySelector('[data-mount="scripts"]'),
        base = document.getElementById('meusScripts');
    if (!mount || !base) return;
    var NS = 'http://www.w3.org/2000/svg',
        MAX_MEUS = 40;

    function confirmaQuieto(texto, origem, titulo, ok) {
        var PD = window.PortalPopDialogo,
            opc = { titulo: titulo, ok: ok, perigo: false };
        return PD ? PD.confirmar(texto, origem, opc) : window.PortalDialogo.confirmar(texto, opc);
    }
    function el(t, c, x) {
        var n = document.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    function ic(nome, peq) {
        var s = document.createElementNS(NS, 'svg');
        s.setAttribute('class', 'ic' + (peq ? ' ic--sm' : ''));
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        var u = document.createElementNS(NS, 'use');
        u.setAttribute('href', '#i-' + nome);
        s.appendChild(u);
        return s;
    }
    function sb() {
        return window.suporteLuaSb || null;
    }
    function logado() {
        return !!(window.suporteLuaPerfil && P.logado());
    }
    function ehDev() {
        return window.suporteLuaNivel === 3;
    }
    function data(iso) {
        try {
            return new Date(iso).toLocaleDateString('pt-BR');
        } catch (e) {
            return '';
        }
    }
    function msgErro(e) {
        var m = (e && e.message) || '';
        return /scripts_pub_|does not exist|schema cache|function/i.test(m) &&
            !/Você|Somente|Preencha|Explique|Escreva/.test(m)
            ? 'Recurso ainda não ativado (falta rodar o SQL 46).'
            : m || 'Não foi possível concluir.';
    }
    async function rpc(nome, args) {
        var c = sb();
        if (!c) throw new Error('Sem conexão.');
        var r = await c.rpc(nome, args || {});
        if (r.error) throw r.error;
        return r.data;
    }

    var host = el('section', 'sp sp-outros');
    host.id = 'scriptsOutros';
    host.setAttribute('aria-label', 'Scripts de outros agentes');
    base.parentNode.insertBefore(host, base.nextSibling);
    var estado = { lista: [], meus: [], rev: [], erro: '', carregando: false, aviso: '' };

    async function carregar() {
        if (!logado()) {
            estado = { lista: [], meus: [], rev: [], erro: '', carregando: false, aviso: '' };
            desenhar();
            return;
        }
        estado.carregando = true;
        estado.erro = '';
        desenhar();
        try {
            var r = await Promise.all([
                rpc('scripts_pub_lista'),
                rpc('scripts_pub_meus'),
                ehDev() ? rpc('scripts_pub_revisao') : Promise.resolve([])
            ]);
            estado.lista = r[0] || [];
            estado.meus = r[1] || [];
            estado.rev = r[2] || [];
        } catch (e) {
            estado.erro = msgErro(e);
        }
        estado.carregando = false;
        desenhar();
    }

    function bloco(titulo, icone) {
        var b = el('div', 'sp-bloco'),
            h = el('h3', 'sp-h');
        h.appendChild(ic(icone));
        h.appendChild(document.createTextNode(' ' + titulo));
        b.appendChild(h);
        return b;
    }
    function rotuloStatus(s) {
        return (
            {
                pendente: 'Aguardando o desenvolvedor',
                aprovado: 'Aprovado',
                aprovado_auto: 'Aprovado automaticamente',
                bloqueado: 'Bloqueado'
            }[s] || s
        );
    }

    function cartaoOutro(x) {
        var a = el('article', 'script-card sp-meu sp-outro'),
            hd = el('header', 'script-head'),
            si = el('span', 'script-ico');
        si.appendChild(ic('users'));
        hd.appendChild(si);
        var tt = el('div', 'script-title');
        tt.appendChild(el('h4', null, x.titulo));
        tt.appendChild(
            el(
                'p',
                'script-timing sp-tag',
                x.autor_meu
                    ? 'Compartilhado por você'
                    : 'De ' + (x.autor_nome || 'outro agente') + (x.auto ? ' · aprovado automaticamente' : '')
            )
        );
        hd.appendChild(tt);
        var sv = el('button', 'btn btn--ghost btn--sm');
        sv.type = 'button';
        sv.title = 'Salvar nos meus scripts';
        sv.setAttribute('aria-label', 'Salvar nos meus scripts: ' + x.titulo);
        sv.appendChild(ic('plus', true));
        sv.addEventListener('click', function () {
            var l = P.ler('scriptsMeus', []);
            l = Array.isArray(l) ? l : [];
            if (l.length >= MAX_MEUS) {
                estado.aviso = 'Você chegou ao limite de ' + MAX_MEUS + ' scripts pessoais.';
                desenhar();
                return;
            }
            l.push({
                id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
                t: x.titulo.slice(0, 80),
                x: x.texto.slice(0, 3000)
            });
            P.salvar('scriptsMeus', l);
            estado.aviso = 'Salvo nos seus scripts: "' + x.titulo + '".';
            desenhar();
        });
        hd.appendChild(sv);
        var id = 'script-outro-' + x.id,
            cp = el('button', 'btn btn--indigo btn--sm btn-copy');
        cp.type = 'button';
        cp.setAttribute('data-copy-target', id);
        cp.appendChild(ic('copy'));
        cp.appendChild(el('span', 'btn-copy-label', 'Copiar Texto'));
        hd.appendChild(cp);
        a.appendChild(hd);
        var body = el('div', 'script-body'),
            tx = el('div', 'script-text');
        tx.id = id;
        tx.setAttribute('data-raw', x.texto);
        tx.textContent = x.texto;
        body.appendChild(tx);
        a.appendChild(body);
        return a;
    }

    function meusCompartilhados() {
        if (!estado.meus.length) return null;
        var b = bloco('Meus scripts compartilhados', 'send'),
            ul = el('ul', 'sp-meus-lista');
        estado.meus.forEach(function (m) {
            var li = el('li', 'sp-meu-st sp-st--' + m.status),
                l1 = el('div', 'sp-meu-st-l');
            l1.appendChild(el('strong', null, m.titulo));
            l1.appendChild(
                el(
                    'span',
                    'sp-badge',
                    rotuloStatus(m.status) +
                        (m.status === 'pendente'
                            ? ' (vira aprovado em ' + data(m.auto_em) + ' se não houver resposta)'
                            : '')
                )
            );
            li.appendChild(l1);
            if (m.msg_dev) {
                var mm = el('p', 'sp-msg-dev');
                mm.appendChild(el('strong', null, 'Mensagem do desenvolvedor: '));
                mm.appendChild(document.createTextNode(m.msg_dev));
                li.appendChild(mm);
            }
            var rt = el('button', 'btn btn--ghost btn--sm', 'Retirar');
            rt.type = 'button';
            rt.addEventListener('click', async function () {
                if (
                    !(await confirmaQuieto(
                        'Retirar "' + m.titulo + '" da lista dos outros agentes?',
                        rt,
                        'Retirar script',
                        'Retirar'
                    ))
                )
                    return;
                try {
                    await rpc('scripts_pub_retirar', { p_id: m.id });
                } catch (e) {
                    estado.aviso = msgErro(e);
                }
                carregar();
            });
            li.appendChild(rt);
            ul.appendChild(li);
        });
        b.appendChild(ul);
        return b;
    }

    function revisao() {
        var b = bloco('Revisão de scripts (desenvolvedor)', 'shield-check'),
            pend = estado.rev.filter(function (r) {
                return r.status === 'pendente';
            }).length;
        b.appendChild(
            el(
                'p',
                'sp-dica',
                pend +
                    (pend === 1 ? ' script aguarda' : ' scripts aguardam') +
                    ' decisão. Sem resposta em 3 dias, o script é aprovado automaticamente. Você pode bloquear a qualquer momento, explicando o motivo ao agente.'
            )
        );
        if (!estado.rev.length) {
            b.appendChild(el('p', 'sp-vazio', 'Nenhum script compartilhado ainda.'));
            return b;
        }
        estado.rev.forEach(function (r) {
            var c = el('article', 'sp-rev sp-st--' + r.status),
                h = el('div', 'sp-rev-h');
            h.appendChild(el('strong', null, r.titulo));
            h.appendChild(el('span', 'sp-badge', rotuloStatus(r.status)));
            c.appendChild(h);
            c.appendChild(
                el(
                    'p',
                    'sp-tag',
                    'Por ' +
                        (r.autor_nome || 'agente') +
                        ' · enviado em ' +
                        data(r.criado_em) +
                        (r.status === 'pendente' ? ' · aprovação automática em ' + data(r.auto_em) : '')
                )
            );
            c.appendChild(el('pre', 'sp-rev-tx', r.texto));
            var ta = el('textarea', 'login-input fm-area');
            ta.rows = 2;
            ta.maxLength = 500;
            ta.placeholder = 'Mensagem para o agente (obrigatória para bloquear)';
            ta.value = r.msg_dev || '';
            ta.setAttribute('aria-label', 'Mensagem para o agente sobre ' + r.titulo);
            c.appendChild(ta);
            var ac = el('div', 'cv-actions');
            [
                ['Aprovar', 'aprovar', 'btn btn--indigo btn--sm'],
                ['Só enviar mensagem', 'mensagem', 'btn btn--outline btn--sm'],
                ['Bloquear', 'bloquear', 'btn btn--outline btn--sm sp-bloquear']
            ].forEach(function (k) {
                var bt = el('button', k[2], k[0]);
                bt.type = 'button';
                if (
                    (k[1] === 'aprovar' && r.status === 'aprovado') ||
                    (k[1] === 'bloquear' && r.status === 'bloqueado')
                )
                    bt.disabled = true;
                bt.addEventListener('click', async function () {
                    if (k[1] !== 'aprovar' && !ta.value.trim()) {
                        estado.aviso = 'Escreva a mensagem para o agente.';
                        desenhar();
                        return;
                    }
                    try {
                        await rpc('scripts_pub_decidir', { p_id: r.id, p_acao: k[1], p_msg: ta.value.trim() || null });
                        estado.aviso = 'Pronto.';
                    } catch (e) {
                        estado.aviso = msgErro(e);
                    }
                    carregar();
                });
                ac.appendChild(bt);
            });
            c.appendChild(ac);
            b.appendChild(c);
        });
        return b;
    }

    function desenhar() {
        host.textContent = '';
        if (!logado()) return;
        if (estado.aviso) {
            var av = el('p', 'sp-msg');
            av.setAttribute('role', 'status');
            av.textContent = estado.aviso;
            host.appendChild(av);
        }
        if (ehDev()) host.appendChild(revisao());
        var mc = meusCompartilhados();
        if (mc) host.appendChild(mc);
        var b = bloco('Scripts de outros agentes', 'users');
        if (estado.erro) b.appendChild(el('p', 'sp-vazio', estado.erro));
        else if (estado.carregando && !estado.lista.length) b.appendChild(el('p', 'sp-vazio', 'Carregando...'));
        else if (!estado.lista.length)
            b.appendChild(
                el(
                    'p',
                    'sp-vazio',
                    'Ainda não há scripts compartilhados. Em "Meus scripts", use o botão de compartilhar para enviar o seu.'
                )
            );
        else {
            var lst = el('div', 'sp-lista');
            estado.lista.forEach(function (x) {
                lst.appendChild(cartaoOutro(x));
            });
            b.appendChild(lst);
        }
        host.appendChild(b);
        if (window.PortalScriptsFill) window.PortalScriptsFill.atualizar();
    }

    var decorando = false;
    function decorar() {
        if (decorando) return;
        decorando = true;
        try {
            base.querySelectorAll('.sp-meu').forEach(function (c) {
                if (c.querySelector('.sp-share')) return;
                var tx = c.querySelector('.script-text'),
                    h4 = c.querySelector('h4'),
                    hd = c.querySelector('.script-head');
                if (!tx || !h4 || !hd) return;
                var b = el('button', 'btn btn--ghost btn--sm sp-share');
                b.type = 'button';
                b.title = 'Compartilhar com os outros agentes';
                b.setAttribute('aria-label', 'Compartilhar: ' + h4.textContent);
                b.appendChild(ic('send', true));
                b.addEventListener('click', async function () {
                    if (
                        !(await confirmaQuieto(
                            'Compartilhar "' +
                                h4.textContent +
                                '" com todos os agentes?\n\nO desenvolvedor analisa antes. Se ele não responder em 3 dias, o script é aprovado automaticamente. Evite dados de clientes no texto.',
                            b,
                            'Compartilhar script',
                            'Compartilhar'
                        ))
                    )
                        return;
                    var M = window.RoboModeracao,
                        tit0 = h4.textContent,
                        txt0 = tx.getAttribute('data-raw') || tx.textContent;
                    if (M && (M.ofensivo(tit0) || M.ofensivo(txt0))) {
                        estado.aviso =
                            'Não enviei: o script tem xingamentos ou ofensas. Reescreva de forma respeitosa para compartilhar.';
                        carregar();
                        return;
                    }
                    if (M) {
                        tit0 = M.suavizar(tit0);
                        txt0 = M.suavizar(txt0);
                    }
                    try {
                        await rpc('scripts_pub_enviar', { p_titulo: tit0, p_texto: txt0 });
                        estado.aviso = 'Enviado! Acompanhe a situação em "Meus scripts compartilhados".';
                    } catch (e) {
                        estado.aviso = msgErro(e);
                    }
                    carregar();
                });
                hd.insertBefore(b, hd.querySelector('.btn-copy') || null);
            });
        } finally {
            decorando = false;
        }
    }
    new MutationObserver(decorar).observe(base, { childList: true });
    document.addEventListener('suporteLua:auth', function () {
        setTimeout(function () {
            carregar();
            decorar();
        }, 400);
    });
    P.aoMudar(function () {
        decorar();
    });
    decorar();
    carregar();
})();
