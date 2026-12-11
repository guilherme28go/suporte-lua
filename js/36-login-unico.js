(function () {
    'use strict';
    var KEY = 'sb-lounge-auth',
        ultimo = null;
    function limpar() {
        try {
            localStorage.removeItem(KEY);
        } catch (e) {}
        var ov = document.getElementById('loungeOverlay');
        if (!ov) return;
        var f = ov.querySelector('iframe');
        if (f) f.removeAttribute('src');
        ov.classList.remove('lounge-ov--pronto');
        if (!ov.hidden) {
            ov.hidden = true;
            document.documentElement.classList.remove('lounge-aberto');
        }
    }
    document.addEventListener('suporteLua:auth', function () {
        var p = window.suporteLuaPerfil,
            bp = p && p.bp ? String(p.bp) : '';
        if (ultimo === null ? !bp : bp !== ultimo) limpar();
        ultimo = bp;
    });
})();
