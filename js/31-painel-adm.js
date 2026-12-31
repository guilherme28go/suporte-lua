(function () {
    'use strict';
    var alvo = document.getElementById('gerConteudo'),
        P = window.PortalPrefs;
    if (!alvo || !P) return;
    var SECOES = [
        ['checklist', 'Check-list', 'list-checks'],
        ['links', 'Links de gestão', 'link'],
        ['atalhos', 'Atalhos de sistemas', 'workflow'],
        ['uso', 'Uso do portal', 'chart-column']
    ];
    var montando = false,
        painelAberto = false;
    function hoje() {
        try {
            return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
        } catch (e) {
            return new Date().toISOString().slice(0, 10);
        }
    }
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
    function btn(txt, ico, fn, cls) {
        var b = el('button', cls || 'btn btn--outline btn--sm');
        b.type = 'button';
        if (ico) b.appendChild(ic(ico));
        if (txt) b.appendChild(el('span', null, txt));
        if (fn) b.addEventListener('click', fn);
        return b;
    }
    function iconBtn(ico, rot, fn) {
        var b = el('button', 'ger-ico-btn');
        b.type = 'button';
        b.title = rot;
        b.setAttribute('aria-label', rot);
        b.appendChild(ic(ico));
        b.addEventListener('click', fn);
        return b;
    }

    function cfgPainel() {
        var v = P.ler('gerPainel', null) || {};
        return {
            oculto: Array.isArray(v.oculto) ? v.oculto : [],
            ordem: Array.isArray(v.ordem) ? v.ordem : [],
            recolhidas: Array.isArray(v.recolhidas) ? v.recolhidas : []
        };
    }
    function gravarPainel(c) {
        P.salvar('gerPainel', { oculto: c.oculto, ordem: c.ordem, recolhidas: c.recolhidas });
    }
    function oculto() {
        return cfgPainel().oculto;
    }
    function salvarOculto(l) {
        var c = cfgPainel();
        c.oculto = l;
        gravarPainel(c);
    }

    function ordemSecoes() {
        var o = cfgPainel().ordem.filter(function (k) {
            return SECOES.some(function (s) {
                return s[0] === k;
            });
        });
        SECOES.forEach(function (s) {
            if (o.indexOf(s[0]) < 0) o.push(s[0]);
        });
        return o;
    }
    function mover(chave, d) {
        var o = ordemSecoes(),
            i = o.indexOf(chave),
            j = i + d;
        if (i < 0 || j < 0 || j >= o.length) return;
        o.splice(j, 0, o.splice(i, 1)[0]);
        var c = cfgPainel();
        c.ordem = o;
        gravarPainel(c);
        atualizar();
    }
    function alternarRecolher(chave) {
        var c = cfgPainel(),
            i = c.recolhidas.indexOf(chave);
        if (i >= 0) c.recolhidas.splice(i, 1);
        else c.recolhidas.push(chave);
        gravarPainel(c);
        aplicarOrdem();
    }
    function barra() {
        var wrap = el('div', 'gp-barra'),
            b = btn(
                'Personalizar painel',
                'sliders-horizontal',
                function () {
                    painelAberto = !painelAberto;
                    b.setAttribute('aria-expanded', String(painelAberto));
                    caixa.hidden = !painelAberto;
                },
                'btn btn--outline btn--sm'
            );
        b.setAttribute('aria-expanded', String(painelAberto));
        b.setAttribute('aria-controls', 'gpCaixa');
        var caixa = el('div', 'gp-caixa');
        caixa.id = 'gpCaixa';
        caixa.hidden = !painelAberto;
        caixa.appendChild(el('p', 'gp-ajuda', 'Escolha o que aparece no SEU painel. Isso só vale para a sua conta.'));
        var ocultos = oculto();
        caixa.appendChild(
            el(
                'p',
                'gp-ajuda gp-ajuda--sm',
                'Marque o que mostrar e use as setas para escolher o que aparece primeiro.'
            )
        );
        var ordem = ordemSecoes();
        ordem.forEach(function (chave, n) {
            var s = SECOES.filter(function (x) {
                    return x[0] === chave;
                })[0],
                li = el('div', 'gp-op');
            var l = el('label', 'gp-op-l'),
                i = el('input');
            i.type = 'checkbox';
            i.checked = ocultos.indexOf(s[0]) < 0;
            i.addEventListener('change', function () {
                var o = oculto().filter(function (k) {
                    return k !== s[0];
                });
                if (!i.checked) o.push(s[0]);
                salvarOculto(o);
                aplicarVisibilidade();
            });
            l.appendChild(i);
            l.appendChild(ic(s[2]));
            l.appendChild(el('span', null, s[1]));
            li.appendChild(l);
            var ac = el('span', 'gp-op-ac');
            var su = iconBtn('arrow-up', 'Subir ' + s[1], function () {
                    mover(chave, -1);
                }),
                de = iconBtn('arrow-down', 'Descer ' + s[1], function () {
                    mover(chave, 1);
                });
            su.disabled = n === 0;
            de.disabled = n === ordem.length - 1;
            ac.appendChild(su);
            ac.appendChild(de);
            li.appendChild(ac);
            caixa.appendChild(li);
        });
        if (window.suporteLuaVisaoUI && window.suporteLuaVisao && window.suporteLuaVisao.real()) {
            caixa.appendChild(el('p', 'gp-ajuda gp-visao-tit', 'Visão do portal'));
            window.suporteLuaVisaoUI.opcoes(caixa);
        }
        wrap.appendChild(b);
        wrap.appendChild(caixa);
        return wrap;
    }
    function resumoChecklist() {
        if (window.PortalChecklist) return window.PortalChecklist.resumo();
        var v = P.ler('gerChecklist', null),
            it = v && Array.isArray(v.itens) ? v.itens : [];
        return {
            total: it.length,
            feitos: it.filter(function (x) {
                return x && x.ok;
            }).length,
            topicos: v && Array.isArray(v.topicos) ? v.topicos.length : 0
        };
    }
    function secaoChecklist() {
        var sec = el('section', 'ger-sec gp-check');
        sec.setAttribute('data-sec', 'checklist');
        var r = resumoChecklist(),
            h = el('div', 'ger-sec-head'),
            t = el('h3');
        t.appendChild(ic('list-checks'));
        t.appendChild(el('span', null, 'Check-list'));
        t.appendChild(el('small', 'gp-cont', r.total ? r.feitos + '/' + r.total : ''));
        h.appendChild(t);
        sec.appendChild(h);
        var box = el('div', 'gp-check-cartao');
        box.appendChild(
            el(
                'p',
                'ger-hint',
                r.total
                    ? 'Seu check-list agora fica numa caixa flutuante: arraste, minimize e use tópicos para organizar. Você tem ' +
                          (r.total - r.feitos) +
                          ' pendente(s)' +
                          (r.topicos ? ' em ' + r.topicos + ' tópico(s).' : '.')
                    : 'Seu check-list agora fica numa caixa flutuante que acompanha você pelo portal. Abra, crie tópicos e adicione as tarefas que quer acompanhar.'
            )
        );
        box.appendChild(
            btn('Abrir caixa flutuante', 'list-checks', function () {
                if (window.PortalChecklist) window.PortalChecklist.abrir();
            }, 'btn btn--primary btn--sm')
        );
        sec.appendChild(box);
        return sec;
    }
    function secaoUso() {
        var sec = el('section', 'ger-sec');
        sec.setAttribute('data-sec', 'uso');
        var h = el('div', 'ger-sec-head'),
            t = el('h3');
        t.appendChild(ic('chart-column'));
        t.appendChild(el('span', null, 'Uso do portal'));
        h.appendChild(t);
        sec.appendChild(h);
        var host = el('div', 'uso-host');
        sec.appendChild(host);
        if (window.PortalUso) window.PortalUso.cartao(host);
        return sec;
    }
    function aplicarOrdem() {
        var nos = {};
        [].slice.call(alvo.children).forEach(function (n) {
            var k = n.getAttribute && n.getAttribute('data-sec');
            if (k) nos[k] = n;
        });
        var ordem = ordemSecoes().filter(function (k) {
            return nos[k];
        });
        if (!ordem.length) return;
        var marca = document.createComment('ordem');
        alvo.insertBefore(marca, nos[ordem[0]]);
        var rec = cfgPainel().recolhidas;
        ordem.forEach(function (k) {
            var n = nos[k];
            alvo.insertBefore(n, marca);
            var cab = n.querySelector('.ger-sec-head'),
                fechada = rec.indexOf(k) >= 0;
            n.classList.toggle('gp-recolhida', fechada);
            if (cab && !cab.querySelector('.gp-rec')) {
                var b = el('button', 'ger-ico-btn gp-rec');
                b.type = 'button';
                b.appendChild(ic('chevron-down'));
                cab.appendChild(b);
                b.addEventListener('click', function () {
                    alternarRecolher(k);
                });
            }
            var bt = cab && cab.querySelector('.gp-rec');
            if (bt) {
                bt.title = fechada ? 'Expandir seção' : 'Recolher seção';
                bt.setAttribute('aria-label', bt.title);
                bt.setAttribute('aria-expanded', String(!fechada));
            }
        });
        marca.remove();
    }
    function aplicarVisibilidade() {
        var o = oculto();
        alvo.querySelectorAll('[data-sec]').forEach(function (s) {
            s.hidden = o.indexOf(s.getAttribute('data-sec')) >= 0;
        });
    }

    var obs = null;
    function montar() {
        if (montando || alvo.hidden || !window.suporteLuaAdmin) return;
        montando = true;
        if (obs) obs.disconnect();
        try {
            alvo.querySelectorAll('.gp-barra, .gp-check, [data-sec="uso"]').forEach(function (n) {
                n.remove();
            });
            var secs = [].slice.call(alvo.children).filter(function (n) {
                return n.classList && n.classList.contains('ger-sec');
            });
            if (secs[0]) secs[0].setAttribute('data-sec', 'links');
            if (secs[1]) secs[1].setAttribute('data-sec', 'atalhos');
            alvo.insertBefore(secaoChecklist(), alvo.firstChild);
            alvo.insertBefore(barra(), alvo.firstChild);
            alvo.appendChild(secaoUso());
            aplicarOrdem();
            aplicarVisibilidade();
        } finally {
            montando = false;
            if (obs) obs.observe(alvo, { childList: true });
        }
    }
    function atualizar() {
        montar();
    }
    if (window.MutationObserver) {
        obs = new MutationObserver(function () {
            if (!montando && !alvo.querySelector('.gp-barra')) montar();
        });
        obs.observe(alvo, { childList: true });
    }
    document.addEventListener('portal:gerenciaPronta', function () {
        setTimeout(montar, 0);
    });
    P.aoMudar(function () {
        setTimeout(montar, 0);
    });
    document.addEventListener('suporteLua:auth', function () {
        setTimeout(montar, 50);
    });
    document.addEventListener('portal:checklist', function () {
        var sec = alvo.querySelector('.gp-check');
        if (!sec || montando || alvo.hidden) return;
        var r = resumoChecklist(),
            c = sec.querySelector('.gp-cont');
        if (c) c.textContent = r.total ? r.feitos + '/' + r.total : '';
    });
})();
