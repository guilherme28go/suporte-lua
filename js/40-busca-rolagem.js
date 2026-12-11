(function () {
    'use strict';
    var ultimo = window.scrollY,
        acum = 0,
        estado = '',
        pendente = false,
        PASSO = 48;
    function aplicar(novo) {
        if (novo === estado) return;
        estado = novo;
        var c = document.body.classList;
        c.toggle('busca-mini', novo === 'mini');
        c.remove('busca-oculta');
    }
    function ler() {
        pendente = false;
        var y = window.scrollY,
            dy = y - ultimo;
        ultimo = y;
        if (y <= 80) {
            acum = 0;
            aplicar('');
            return;
        }
        if (dy === 0) return;
        if (dy > 0 !== acum > 0) acum = 0;
        acum += dy;
        if (acum > PASSO) aplicar('mini');
        else if (acum < -PASSO) aplicar('');
    }
    window.addEventListener(
        'scroll',
        function () {
            if (!pendente) {
                pendente = true;
                requestAnimationFrame(ler);
            }
        },
        { passive: true }
    );
    ler();
})();
