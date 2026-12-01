/* Login único portal + Lounge Elite (lado do portal).
   O Lounge abre a própria sessão sozinho a partir da sessão do portal (lounge.js + SQL 45).
   Aqui garantimos o outro lado: ao SAIR do portal ou TROCAR DE CONTA, a sessão do Lounge
   é apagada e o Lounge aberto em segundo plano é descartado, para nunca mostrar a conta anterior. */
(function () {
    'use strict';
    var KEY = 'sb-lounge-auth', ultimo = null;
    function limpar() {
        try { localStorage.removeItem(KEY); } catch (e) { /* ignora */ }
        var ov = document.getElementById('loungeOverlay'); if (!ov) return;
        var f = ov.querySelector('iframe'); if (f) f.removeAttribute('src'); ov.classList.remove('lounge-ov--pronto');
        if (!ov.hidden) { ov.hidden = true; document.documentElement.classList.remove('lounge-aberto'); }
    }
    document.addEventListener('suporteLua:auth', function () {
        var p = window.suporteLuaPerfil, bp = p && p.bp ? String(p.bp) : '';
        if (ultimo === null ? !bp : bp !== ultimo) limpar();
        ultimo = bp;
    });
})();
