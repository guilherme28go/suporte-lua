(function () {
    'use strict';
    var P = window.PortalPrefs,
        aba = document.getElementById('scripts');
    if (!P || !aba) return;
    var mount = aba.querySelector('[data-mount="scripts"]');
    if (!mount) return;
    var NS = 'http://www.w3.org/2000/svg',
        MAX_MEUS = 40,
        editando = null,
        aberto = false;
    function el(t, c, x) {
        var n = document.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }

    function confirmaAqui(texto, origem, titulo, fazer) {
        var PD = window.PortalPopDialogo,
            opc = { titulo: titulo, ok: 'Excluir', perigo: true };
        (PD ? PD.confirmar(texto, origem, opc) : window.PortalDialogo.confirmar(texto, opc)).then(function (ok) {
            if (ok) fazer();
        });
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
    function logado() {
        return !!(window.suporteLuaPerfil && P.logado());
    }
    function favs() {
        var l = P.ler('scriptsFav', []);
        return Array.isArray(l)
            ? l.filter(function (x) {
                  return typeof x === 'string';
              })
            : [];
    }
    function meus() {
        var l = P.ler('scriptsMeus', []);
        return Array.isArray(l)
            ? l.filter(function (x) {
                  return x && typeof x.id === 'string';
              })
            : [];
    }
    function ehFav(id) {
        return favs().indexOf(id) >= 0;
    }
    function alternarFav(id) {
        var l = favs(),
            i = l.indexOf(id);
        if (i >= 0) l.splice(i, 1);
        else l.push(id);
        P.salvar('scriptsFav', l);
    }

    function norm(t) {
        return String(t || '')
            .trim()
            .toLowerCase();
    }
    function campos() {
        try {
            return window.PortalNotas ? window.PortalNotas.campos() : [];
        } catch (e) {
            return [];
        }
    }

    function preencher(txt) {
        var mapa = {};
        campos().forEach(function (c) {
            mapa[norm(c.rot)] = c;
        });
        return String(txt || '')
            .replace(/\{c:[a-z]+\}/g, '')
            .replace(/\{\/c\}/g, '')
            .replace(/\{([^{}\n]{1,60})\}/g, function (m, nome) {
                if (nome === 'AGENTE' || nome === 'PAX') return m;
                var c = mapa[norm(nome)];
                if (!c) return m;
                var v = String(c.valor || '').trim();
                return v ? v.replace(/[{}]/g, '') : '[' + c.rot + ']';
            });
    }
    var tmr = null;
    function atualizarTextos() {
        mount.parentNode.querySelectorAll('.script-text[data-raw]').forEach(function (t) {
            t.setAttribute('data-template', preencher(t.getAttribute('data-raw')));
        });
        if (typeof window.updateScripts === 'function') {
            try {
                window.updateScripts();
            } catch (e) {}
        }
    }
    document.addEventListener('notas:mudou', function () {
        clearTimeout(tmr);
        tmr = setTimeout(atualizarTextos, 200);
    });
    window.PortalScriptsFill = { preencher: preencher, atualizar: atualizarTextos, campos: campos };
    function novoId() {
        return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    function estrela(id, titulo) {
        var b = el('button', 'sp-fav');
        b.type = 'button';
        b.appendChild(ic('star'));
        b.setAttribute('data-fav', id);
        function pintar() {
            var on = ehFav(id);
            b.setAttribute('aria-pressed', String(on));
            b.title = on ? 'Tirar dos favoritos' : 'Favoritar';
            b.setAttribute('aria-label', (on ? 'Tirar dos favoritos: ' : 'Favoritar: ') + titulo);
        }
        b.addEventListener('click', function () {
            alternarFav(id);
            pintar();
            render();
        });
        pintar();
        return b;
    }
    var decorando = false;
    function decorar() {
        if (decorando) return;
        decorando = true;
        try {
            mount.querySelectorAll('.script-card[data-id]').forEach(function (c) {
                var tem = c.querySelector('.sp-fav');
                if (!logado()) {
                    if (tem) tem.remove();
                    return;
                }
                if (tem) return;
                var hd = c.querySelector('.script-head'),
                    cp = hd && hd.querySelector('.btn-copy');
                if (!hd) return;
                var h4 = c.querySelector('h4'),
                    tit = h4 ? h4.textContent.replace(/^\s*[\d•]+\.\s*/, '').trim() : 'script';
                hd.insertBefore(estrela('o:' + c.getAttribute('data-id'), tit), cp || null);
            });
        } finally {
            decorando = false;
        }
    }
    function tituloOficial(id) {
        var c = mount.querySelector('.script-card[data-id="' + id + '"]');
        var h4 = c && c.querySelector('h4');
        return h4 ? h4.textContent.replace(/^\s*[\d•]+\.\s*/, '').trim() : '';
    }

    var host = el('section', 'sp');
    host.id = 'meusScripts';
    host.setAttribute('aria-label', 'Favoritos e meus scripts');
    mount.parentNode.insertBefore(host, mount);
    function itemFav(id) {
        var oficial = id.indexOf('o:') === 0,
            rid = id.slice(2),
            alvo = oficial ? 'script-' + rid : 'script-meu-' + rid,
            tit = oficial
                ? tituloOficial(rid)
                : (
                      meus().filter(function (m) {
                          return m.id === rid;
                      })[0] || {}
                  ).t || '';
        if (!tit || !document.getElementById(alvo)) return null;
        var li = el('li', 'sp-fav-item');
        li.appendChild(el('span', 'sp-fav-t', tit));
        var cp = el('button', 'btn btn--indigo btn--sm btn-copy');
        cp.type = 'button';
        cp.setAttribute('data-copy-target', alvo);
        cp.appendChild(ic('copy'));
        cp.appendChild(el('span', 'btn-copy-label', 'Copiar'));
        li.appendChild(cp);
        var rm = el('button', 'btn btn--ghost btn--sm');
        rm.type = 'button';
        rm.title = 'Tirar dos favoritos';
        rm.setAttribute('aria-label', 'Tirar dos favoritos: ' + tit);
        rm.appendChild(ic('star', true));
        rm.classList.add('sp-rm');
        rm.addEventListener('click', function () {
            alternarFav(id);
            render();
            decorar();
            mount.querySelectorAll('.sp-fav').forEach(function (b) {
                b.setAttribute('aria-pressed', String(ehFav(b.getAttribute('data-fav'))));
            });
        });
        li.appendChild(rm);
        return li;
    }
    function cartaoMeu(m) {
        var a = el('article', 'script-card sp-meu'),
            hd = el('header', 'script-head'),
            si = el('span', 'script-ico');
        si.appendChild(ic('message-square-text'));
        hd.appendChild(si);
        var tt = el('div', 'script-title'),
            h4 = el('h4', null, m.t);
        tt.appendChild(h4);
        tt.appendChild(el('p', 'script-timing sp-tag', 'Meu script'));
        hd.appendChild(tt);
        hd.appendChild(estrela('m:' + m.id, m.t));
        var ed = el('button', 'btn btn--ghost btn--sm');
        ed.type = 'button';
        ed.title = 'Editar';
        ed.setAttribute('aria-label', 'Editar ' + m.t);
        ed.appendChild(ic('pencil', true));
        ed.addEventListener('click', function () {
            editando = m.id;
            aberto = true;
            render();
            var t = document.getElementById('spTit');
            if (t) t.focus();
        });
        hd.appendChild(ed);
        var ex = el('button', 'btn btn--ghost btn--sm');
        ex.type = 'button';
        ex.title = 'Excluir';
        ex.setAttribute('aria-label', 'Excluir ' + m.t);
        ex.appendChild(ic('trash-2', true));
        ex.addEventListener('click', function () {
            confirmaAqui('Excluir o script "' + m.t + '"?', ex, 'Excluir script', function () {
                P.salvar(
                    'scriptsMeus',
                    meus().filter(function (x) {
                        return x.id !== m.id;
                    })
                );
                P.salvar(
                    'scriptsFav',
                    favs().filter(function (x) {
                        return x !== 'm:' + m.id;
                    })
                );
                render();
            });
        });
        hd.appendChild(ex);
        var cp = el('button', 'btn btn--indigo btn--sm btn-copy');
        cp.type = 'button';
        cp.setAttribute('data-copy-target', 'script-meu-' + m.id);
        cp.appendChild(ic('copy'));
        cp.appendChild(el('span', 'btn-copy-label', 'Copiar Texto'));
        hd.appendChild(cp);
        a.appendChild(hd);
        var body = el('div', 'script-body'),
            tx = el('div', 'script-text');
        tx.id = 'script-meu-' + m.id;
        tx.setAttribute('data-raw', m.x);
        tx.setAttribute('data-template', preencher(m.x));
        tx.textContent = preencher(m.x);
        body.appendChild(tx);
        a.appendChild(body);
        return a;
    }
    function formulario() {
        var m = editando
                ? meus().filter(function (x) {
                      return x.id === editando;
                  })[0]
                : null,
            f = el('form', 'sp-form');
        f.autocomplete = 'off';
        var g1 = el('div', 'fm-campo'),
            l1 = el('label', null, 'Nome do script');
        l1.setAttribute('for', 'spTit');
        var t = el('input', 'login-input');
        t.id = 'spTit';
        t.type = 'text';
        t.maxLength = 80;
        t.required = true;
        t.value = m ? m.t : '';
        t.placeholder = 'Ex.: Encerramento do atendimento';
        g1.appendChild(l1);
        g1.appendChild(t);
        f.appendChild(g1);
        var g2 = el('div', 'fm-campo'),
            l2 = el('label', null, 'Texto');
        l2.setAttribute('for', 'spTxt');
        var x = el('textarea', 'login-input fm-area');
        x.id = 'spTxt';
        x.rows = 6;
        x.maxLength = 3000;
        x.required = true;
        x.value = m ? m.x : '';
        x.placeholder = 'Olá, {PAX}! Aqui é {AGENTE}...';
        g2.appendChild(l2);
        g2.appendChild(x);
        g2.appendChild(
            el(
                'small',
                'sp-dica',
                'Personalize: clique nos campos abaixo para inserir. {AGENTE} e {PAX} viram os nomes do Preenchimento Automático e os demais campos viram os dados do passageiro das anotações (se estiver vazio, aparece [Campo]).'
            )
        );
        f.appendChild(g2);
        var TC = window.PortalTextoChat;
        if (TC) {
            var fb = el('div', 'sp-fmt');
            [
                ['b', 'bold', 'Negrito'],
                ['i', 'italic', 'Itálico'],
                ['s', 'strikethrough', 'Tachado']
            ].forEach(function (k) {
                var b = el('button', 'btn btn--ghost btn--sm');
                b.type = 'button';
                b.title = k[2];
                b.setAttribute('aria-label', k[2]);
                b.appendChild(ic(k[1], true));
                b.addEventListener('mousedown', function (e) {
                    e.preventDefault();
                });
                b.addEventListener('click', function () {
                    TC.aplicar(x, k[0] === 's' ? 't' : k[0]);
                });
                fb.appendChild(b);
            });
            g2.insertBefore(fb, x);
        }
        var chips = el('div', 'sp-chips');
        chips.setAttribute('aria-label', 'Inserir campo no texto');
        function desenharChips() {
            chips.textContent = '';
            chips.appendChild(el('span', 'sp-chips-t', 'Inserir:'));
            ['AGENTE', 'PAX']
                .concat(
                    campos().map(function (c) {
                        return c.rot;
                    })
                )
                .forEach(function (r) {
                    var b = el('button', 'nf-chip', r);
                    b.type = 'button';
                    b.title = 'Inserir {' + r + '}';
                    b.addEventListener('mousedown', function (e) {
                        e.preventDefault();
                    });
                    b.addEventListener('click', function () {
                        if (TC) TC.inserir(x, '{' + r + '}');
                        else x.value += '{' + r + '}';
                    });
                    chips.appendChild(b);
                });
        }
        desenharChips();
        g2.appendChild(chips);
        var pv = el('div', 'sp-previa');
        pv.setAttribute('aria-live', 'polite');
        g2.appendChild(pv);
        function previa() {
            var t = preencher(x.value);
            if (!t.trim()) {
                pv.textContent = 'A prévia do texto aparece aqui.';
                pv.classList.add('is-vazia');
                return;
            }
            pv.classList.remove('is-vazia');
            if (TC) pv.innerHTML = TC.paraHtml(t, []);
            else pv.textContent = t;
        }
        x.addEventListener('input', previa);
        previa();
        document.addEventListener('notas:mudou', function eh() {
            if (!f.isConnected) {
                document.removeEventListener('notas:mudou', eh);
                return;
            }
            desenharChips();
            previa();
        });
        var msg = el('p', 'sp-msg');
        msg.setAttribute('role', 'alert');
        f.appendChild(msg);
        var bs = el('div', 'cv-actions'),
            sv = el('button', 'btn btn--indigo btn--sm', m ? 'Salvar alterações' : 'Criar script');
        sv.type = 'submit';
        var cn = el('button', 'btn btn--ghost btn--sm', 'Cancelar');
        cn.type = 'button';
        bs.appendChild(sv);
        bs.appendChild(cn);
        f.appendChild(bs);
        cn.addEventListener('click', function () {
            editando = null;
            aberto = false;
            render();
        });
        f.addEventListener('submit', function (e) {
            e.preventDefault();
            var tt = t.value.trim(),
                xx = x.value.trim();
            if (!tt || !xx) {
                msg.textContent = 'Preencha o nome e o texto.';
                return;
            }
            var l = meus();
            if (m) {
                l = l.map(function (o) {
                    return o.id === m.id ? { id: o.id, t: tt.slice(0, 80), x: xx.slice(0, 3000) } : o;
                });
            } else {
                if (l.length >= MAX_MEUS) {
                    msg.textContent =
                        'Você chegou ao limite de ' + MAX_MEUS + ' scripts. Exclua algum para criar outro.';
                    return;
                }
                l.push({ id: novoId(), t: tt.slice(0, 80), x: xx.slice(0, 3000) });
            }
            P.salvar('scriptsMeus', l);
            editando = null;
            aberto = false;
            render();
        });
        return f;
    }
    function render() {
        host.textContent = '';
        if (!logado()) {
            var n = el('div', 'sp-aviso');
            n.appendChild(ic('star'));
            var t = el('p');
            t.appendChild(el('strong', null, 'Favoritos e scripts pessoais. '));
            t.appendChild(
                document.createTextNode('Entre na sua conta para favoritar os scripts mais usados e criar os seus.')
            );
            n.appendChild(t);
            var b = el('button', 'btn btn--outline btn--sm', 'Entrar');
            b.type = 'button';
            b.setAttribute('data-login-open', '');
            n.appendChild(b);
            host.appendChild(n);
            return;
        }
        var sm = el('div', 'sp-bloco'),
            hh = el('div', 'sp-h-linha'),
            h2 = el('h3', 'sp-h');
        h2.appendChild(ic('message-square-text'));
        h2.appendChild(document.createTextNode(' Meus scripts'));
        hh.appendChild(h2);
        var nv = el('button', 'btn btn--outline btn--sm');
        nv.type = 'button';
        nv.appendChild(ic('plus', true));
        nv.appendChild(el('span', null, 'Novo script'));
        nv.addEventListener('click', function () {
            editando = null;
            aberto = !aberto;
            render();
            var t = document.getElementById('spTit');
            if (t) t.focus();
        });
        hh.appendChild(nv);
        sm.appendChild(hh);
        if (aberto) sm.appendChild(formulario());
        var l = meus();
        if (!l.length && !aberto)
            sm.appendChild(
                el(
                    'p',
                    'sp-vazio',
                    'Você ainda não criou nenhum script. Clique em "Novo script" para guardar os seus textos mais usados.'
                )
            );
        var lst = el('div', 'sp-lista');
        l.forEach(function (m) {
            lst.appendChild(cartaoMeu(m));
        });
        sm.appendChild(lst);
        host.appendChild(sm);
        var fl = favs().map(itemFav).filter(Boolean);
        if (fl.length) {
            var sf = el('div', 'sp-bloco'),
                h = el('h3', 'sp-h');
            h.appendChild(ic('star'));
            h.appendChild(document.createTextNode(' Favoritos'));
            sf.appendChild(h);
            var ul = el('ul', 'sp-fav-lista');
            fl.forEach(function (li) {
                ul.appendChild(li);
            });
            sf.appendChild(ul);
            host.insertBefore(sf, host.firstChild);
        }

        if (typeof window.updateScripts === 'function') {
            try {
                window.updateScripts();
            } catch (e) {}
        }
    }
    new MutationObserver(function () {
        decorar();
        render();
    }).observe(mount, { childList: true });
    document.addEventListener('suporteLua:auth', function () {
        setTimeout(function () {
            decorar();
            render();
        }, 80);
    });
    P.aoMudar(function () {
        decorar();
        render();
    });
    decorar();
    render();
})();
