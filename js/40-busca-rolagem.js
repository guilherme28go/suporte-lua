/* Barra de pesquisa do topo ao rolar a página: descendo ela encolhe (só a lupa); subindo ela some; no topo volta ao normal.
   Se o agente clicar na lupa, usar o atalho "/" ou já houver texto na busca, ela abre/aparece inteira. Só mexe em classes do <body>. */
(function () {
    'use strict';
    var ultimo = window.scrollY, estado = '', pendente = false;
    function aplicar(novo) {
        if (novo === estado) return; estado = novo;
        document.body.classList.toggle('busca-mini', novo === 'mini');
        document.body.classList.toggle('busca-oculta', novo === 'oculta');
    }
    function ler() {
        pendente = false; var y = window.scrollY, dy = y - ultimo;
        if (y <= 80) { aplicar(''); ultimo = y; return; }
        if (Math.abs(dy) < 6) return;
        aplicar(dy > 0 ? 'mini' : 'oculta'); ultimo = y;
    }
    window.addEventListener('scroll', function () { if (!pendente) { pendente = true; requestAnimationFrame(ler); } }, { passive: true });
    ler();
})();
