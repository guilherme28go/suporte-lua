(function () {
    'use strict';
    var CFG = { CONTEUDO_MS: 45000, VERSAO_MS: 300000, VOLTA_MIN_MS: 15000 };
    var ultimoConteudo = Date.now(),
        ultimaVersao = 0,
        oculto = 0,
        emVoo = false,
        base = null,
        aviso = null;

    function ocupado() {
        var a = document.activeElement,
            t = a && a.tagName;
        if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || (a && a.isContentEditable)) return true;
        return [].some.call(
            document.querySelectorAll('[role="dialog"][aria-modal="true"], .cm-modal, .ger-modal'),
            function (n) {
                return !n.hidden && !n.closest('[hidden]') && n.getClientRects().length > 0;
            }
        );
    }
    function online() {
        return navigator.onLine !== false;
    }

    async function atualizarConteudo(forcar) {
        if (emVoo || document.hidden || !online()) return;
        if (!forcar && ocupado()) return;
        var c = window.portalConteudo;
        if (!c || typeof c.atualizar !== 'function') return;
        emVoo = true;
        try {
            await c.atualizar();
            ultimoConteudo = Date.now();
            document.dispatchEvent(new CustomEvent('portal:atualizado'));
        } catch (e) {
        } finally {
            emVoo = false;
        }
    }

    function arquivos() {
        var u = [location.pathname || '/'],
            vistos = {};
        [].forEach.call(document.querySelectorAll('script[src], link[rel="stylesheet"][href]'), function (n) {
            var r = n.getAttribute('src') || n.getAttribute('href');
            if (!r || /^(https?:)?\/\//.test(r) || vistos[r]) return;
            vistos[r] = 1;
            u.push(r);
        });
        return u;
    }
    async function assinatura() {
        var l = arquivos(),
            partes = await Promise.all(
                l.map(function (u) {
                    return fetch(u, { method: 'HEAD', cache: 'no-store', credentials: 'omit' }).then(
                        function (r) {
                            return r.ok
                                ? (r.headers.get('etag') || r.headers.get('last-modified') || '') +
                                      '|' +
                                      (r.headers.get('content-length') || '')
                                : 'x';
                        },
                        function () {
                            return 'x';
                        }
                    );
                })
            );
        if (
            partes.every(function (p) {
                return p === 'x' || p === '|';
            })
        )
            return null;
        return partes.join(';');
    }
    function mostrarAviso() {
        if (aviso) return;
        if (!document.getElementById('aa-css')) {
            var st = document.createElement('style');
            st.id = 'aa-css';
            st.textContent =
                '.aa-aviso{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:10px 12px 10px 14px;border-radius:12px;background:#0F004D;color:#fff;font:600 13px/1.3 system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.3)}.aa-aviso button{border:0;border-radius:8px;padding:7px 12px;font:700 13px system-ui,sans-serif;cursor:pointer}.aa-ok{background:#E8114B;color:#fff}.aa-x{background:transparent;color:#fff;opacity:.8;padding:7px 8px!important}';
            document.head.appendChild(st);
        }
        aviso = document.createElement('div');
        aviso.className = 'aa-aviso';
        aviso.setAttribute('role', 'status');
        var t = document.createElement('span');
        t.textContent = 'Há uma versão nova do portal.';
        var ok = document.createElement('button');
        ok.type = 'button';
        ok.className = 'aa-ok';
        ok.textContent = 'Atualizar agora';
        ok.addEventListener('click', function () {
            location.reload();
        });
        var x = document.createElement('button');
        x.type = 'button';
        x.className = 'aa-x';
        x.setAttribute('aria-label', 'Dispensar');
        x.textContent = '×';
        x.addEventListener('click', function () {
            if (aviso && aviso.parentNode) aviso.parentNode.removeChild(aviso);
        });
        aviso.appendChild(t);
        aviso.appendChild(ok);
        aviso.appendChild(x);
        document.body.appendChild(aviso);
    }
    async function checarVersao() {
        if (document.hidden || !online()) return;
        ultimaVersao = Date.now();
        var s;
        try {
            s = await assinatura();
        } catch (e) {
            return;
        }
        if (!s) return;
        if (base === null) {
            base = s;
            return;
        }
        if (s !== base) {
            base = s;
            aviso = null;
            var velho = document.querySelector('.aa-aviso');
            if (velho) velho.remove();
            mostrarAviso();
        }
    }

    function ciclo() {
        if (document.hidden) return;
        var t = Date.now();
        if (t - ultimoConteudo >= CFG.CONTEUDO_MS) atualizarConteudo(false);
        if (t - ultimaVersao >= CFG.VERSAO_MS) checarVersao();
    }
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            oculto = Date.now();
            return;
        }
        if (oculto && Date.now() - oculto >= CFG.VOLTA_MIN_MS) {
            atualizarConteudo(false);
            checarVersao();
        }
    });
    window.addEventListener('online', function () {
        atualizarConteudo(false);
        checarVersao();
    });
    window.addEventListener('pageshow', function (e) {
        if (e.persisted) {
            atualizarConteudo(false);
            checarVersao();
        }
    });
    setInterval(ciclo, 5000);
    setTimeout(checarVersao, 4000);
    window.PortalAtualizacaoAuto = {
        agora: function () {
            return atualizarConteudo(true);
        },
        versao: checarVersao,
        _cfg: CFG
    };
})();
