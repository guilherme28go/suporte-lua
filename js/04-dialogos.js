(function () {
    'use strict';
    var pilha = [];
    function el(t, c, x) {
        var n = document.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    function ic(nome) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
            u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        s.setAttribute('class', 'ic');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        u.setAttribute('href', '#i-' + nome);
        s.appendChild(u);
        return s;
    }
    var PERIGO =
        /^\s*(excluir|apagar|remover|descartar|restaurar|substituir|isso apaga|voltar (todas|ao)|dar o papel)/i;

    function abrir(cfg) {
        return new Promise(function (resolve) {
            var anterior = document.activeElement,
                ov = el('div', 'dlg-fundo'),
                box = el('div', 'dlg-caixa' + (cfg.perigo ? ' dlg-caixa--perigo' : '')),
                hd = el('div', 'dlg-topo'),
                x = el('button', 'dlg-x');
            ov.setAttribute('data-dlg', '1');
            box.setAttribute('role', cfg.alerta ? 'alertdialog' : 'dialog');
            box.setAttribute('aria-modal', 'true');
            box.setAttribute('aria-label', cfg.titulo);
            x.type = 'button';
            x.setAttribute('aria-label', 'Fechar');
            x.title = 'Fechar';
            x.appendChild(ic('x'));
            hd.appendChild(ic(cfg.icone));
            hd.appendChild(el('h3', null, cfg.titulo));
            hd.appendChild(x);
            var corpo = el('div', 'dlg-corpo'),
                campo = null;
            String(cfg.texto == null ? '' : cfg.texto)
                .split(/\n+/)
                .forEach(function (l) {
                    if (l.trim()) corpo.appendChild(el('p', 'dlg-texto', l));
                });
            if (cfg.pergunta) {
                campo = el(cfg.longo ? 'textarea' : 'input', 'login-input dlg-campo');
                if (!cfg.longo) campo.type = 'text';
                else campo.rows = 4;
                campo.value = cfg.valor || '';
                campo.maxLength = 2000;
                campo.setAttribute('aria-label', cfg.titulo);
                corpo.appendChild(campo);
            }
            var ac = el('div', 'dlg-acoes'),
                feito = false;
            function fim(v) {
                if (feito) return;
                feito = true;
                document.removeEventListener('keydown', tecla, true);
                var i = pilha.indexOf(ov);
                if (i >= 0) pilha.splice(i, 1);
                ov.remove();
                if (!pilha.length) document.documentElement.classList.remove('dlg-aberto');
                if (anterior && anterior.focus && document.contains(anterior)) {
                    try {
                        anterior.focus();
                    } catch (e) {}
                }
                resolve(v);
            }
            var cancelaV = cfg.pergunta ? null : false;
            var ok = el('button', 'dlg-btn ' + (cfg.perigo ? 'dlg-btn--perigo' : 'dlg-btn--ok'), cfg.ok);
            ok.type = 'button';
            ok.addEventListener('click', function () {
                fim(cfg.pergunta ? campo.value : true);
            });
            if (cfg.cancelar) {
                var no = el('button', 'dlg-btn dlg-btn--sec', cfg.cancelar);
                no.type = 'button';
                no.addEventListener('click', function () {
                    fim(cancelaV);
                });
                ac.appendChild(no);
            }
            ac.appendChild(ok);
            x.addEventListener('click', function () {
                fim(cfg.alerta ? undefined : cancelaV);
            });
            function tecla(e) {
                if (pilha[pilha.length - 1] !== ov) return;
                if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    fim(cfg.alerta ? undefined : cancelaV);
                } else if (e.key === 'Enter' && cfg.pergunta && !cfg.longo && e.target === campo) {
                    e.preventDefault();
                    fim(campo.value);
                } else if (e.key === 'Tab') {
                    var f = [].slice.call(box.querySelectorAll('button, input, textarea')).filter(function (n) {
                        return !n.disabled;
                    });
                    if (!f.length) return;
                    var i = f.indexOf(document.activeElement);
                    if (e.shiftKey && i <= 0) {
                        e.preventDefault();
                        f[f.length - 1].focus();
                    } else if (!e.shiftKey && i === f.length - 1) {
                        e.preventDefault();
                        f[0].focus();
                    }
                }
            }

            ['mousedown', 'click', 'touchstart'].forEach(function (ev) {
                ov.addEventListener(ev, function (e) {
                    if (e.target === ov) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                });
            });
            box.appendChild(hd);
            box.appendChild(corpo);
            box.appendChild(ac);
            ov.appendChild(box);
            document.body.appendChild(ov);
            pilha.push(ov);
            document.documentElement.classList.add('dlg-aberto');
            document.addEventListener('keydown', tecla, true);
            (campo || (cfg.perigo && cfg.cancelar ? ac.firstChild : ok)).focus();
            if (campo) campo.select();
        });
    }
    function pop() {
        var P = window.PortalPopDialogo;
        return P && P.dentro() ? P : null;
    }
    function confirmar(texto, opc) {
        opc = opc || {};
        var perigo = opc.perigo != null ? opc.perigo : PERIGO.test(String(texto));
        var P = pop();
        if (P)
            return P.confirmar(String(texto), null, {
                titulo: opc.titulo,
                ok: opc.ok,
                perigo: perigo,
                cancelar: opc.cancelar,
                _semFallback: true
            });
        return abrir({
            texto: texto,
            titulo: opc.titulo || (perigo ? 'Atenção' : 'Confirmar'),
            ok: opc.ok || (perigo ? 'Sim, continuar' : 'Confirmar'),
            cancelar: opc.cancelar || 'Cancelar',
            perigo: perigo,
            icone: perigo ? 'triangle-alert' : 'circle-alert'
        });
    }
    function avisar(texto, opc) {
        opc = opc || {};
        var P = pop();
        if (P && P.toast) {
            P.toast(String(texto), false);
            return Promise.resolve();
        }
        return abrir({
            texto: texto,
            titulo: opc.titulo || 'Aviso',
            ok: opc.ok || 'Entendi',
            alerta: true,
            icone: 'info'
        });
    }
    function perguntar(texto, valor, opc) {
        opc = opc || {};
        return abrir({
            texto: texto,
            titulo: opc.titulo || 'Informe',
            ok: opc.ok || 'Confirmar',
            cancelar: opc.cancelar || 'Cancelar',
            pergunta: true,
            valor: valor,
            longo: !!opc.longo,
            icone: 'circle-alert'
        });
    }
    window.PortalDialogo = { confirmar: confirmar, avisar: avisar, perguntar: perguntar };

    window.alert = function (m) {
        avisar(m);
    };
})();
