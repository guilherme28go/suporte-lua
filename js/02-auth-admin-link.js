(function () {
    'use strict';
    var fila = null,
        carregando = false;
    function nivel() {
        return window.suporteLuaNivel | 0;
    }
    function carregar(no) {
        return new Promise(function (ok) {
            var s = document.createElement('script');
            s.src = no.getAttribute('src');
            s.onload = function () {
                ok(true);
            };
            s.onerror = function () {
                ok(false);
            };
            document.body.appendChild(s);
        });
    }
    async function verificar() {
        if (carregando) return;
        carregando = true;
        if (!fila)
            fila = [].slice
                .call(document.querySelectorAll('script[type="text/plain"][data-nivel]'))
                .sort(function (a, b) {
                    return a.getAttribute('data-nivel') - b.getAttribute('data-nivel');
                });
        var algum = false;
        try {
            while (fila.length && nivel() >= Number(fila[0].getAttribute('data-nivel'))) {
                var no = fila.shift();
                if (await carregar(no)) algum = true;
            }
        } finally {
            carregando = false;
        }
        if (algum) document.dispatchEvent(new CustomEvent('portal:conteudo'));
    }
    document.addEventListener('suporteLua:auth', verificar);
    document.addEventListener('portal:pronto', verificar);
    setTimeout(verificar, 1500);
})();
