/* Barra de pesquisa do topo ao rolar a página: descendo ela encolhe (só a lupa); subindo ou no topo ela volta ao normal. Ela nunca some.
   Se o agente clicar na lupa, usar o atalho "/" (funciona mesmo com ela encolhida) ou já houver texto na busca, ela abre inteira. Só mexe em classes do <body>.
   Leve: um único ouvinte de rolagem (por quadro) e só troca de estado depois de rolar uma distância mínima na mesma direção (evita piscar/travar). */
(function () {
    'use strict';
    var ultimo = window.scrollY, acum = 0, estado = '', pendente = false, PASSO = 48;
    function aplicar(novo) {
        if (novo === estado) return; estado = novo;
        var c = document.body.classList; c.toggle('busca-mini', novo === 'mini'); c.remove('busca-oculta');
    }
    function ler() {
        pendente = false; var y = window.scrollY, dy = y - ultimo; ultimo = y;
        if (y <= 80) { acum = 0; aplicar(''); return; }
        if (dy === 0) return;
        if ((dy > 0) !== (acum > 0)) acum = 0;      /* mudou de direção: recomeça a contar */
        acum += dy;
        if (acum > PASSO) aplicar('mini'); else if (acum < -PASSO) aplicar('');
    }
    window.addEventListener('scroll', function () { if (!pendente) { pendente = true; requestAnimationFrame(ler); } }, { passive: true });
    ler();
})();
