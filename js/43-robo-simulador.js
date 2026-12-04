/* =====================================================================
   PORTAL SIMULADO — o "portal de mentirinha" onde o Robô Lua ensina.
   • Tudo aqui é fictício e vive só na tela: não chama o banco, não mexe no portal real,
     não salva nada do portal e NUNCA concede carimbos (o carimbo só vale no portal de verdade).
   • Uma missão para cada ação que rende carimbo, na mesma ordem em que o agente aprende.
   • O progresso do treino fica no robô do agente (js/42-robo.js).
   ===================================================================== */
(function () {
    'use strict';
    var R = window.Robo; if (!R) return;
    var d = document, h = R.el;
    var ABAS = R.abas, ORDEM = Object.keys(ABAS);
    /* [chave, aba (vazio = barra de abas), título, o que o robô diz, alvo] */
    var M = [
        ['nav_sistemas', '', 'Abrir Sistemas', 'Clique na aba "Sistemas e Logins".', '[data-aba="sistemas"]'],
        ['busca', 'sistemas', 'Usar a busca', 'Escreva 2 letras ou mais na busca do topo. Ela filtra os cartões na hora (no portal real o atalho é a tecla "/").', '#rsBusca'],
        ['abrir_sistema', 'sistemas', 'Abrir um sistema', 'Clique em "Abrir sistema" em qualquer cartão.', '[data-act="abrir_sistema"]'],
        ['copiar_link', 'sistemas', 'Copiar um link', 'Use "Copiar link" para gerar um endereço direto e mandar a um colega.', '[data-act="copiar_link"]'],
        ['nav_forms', '', 'Abrir Formulários', 'Agora abra a aba "Formulários".', '[data-aba="forms"]'],
        ['abrir_form', 'forms', 'Abrir um formulário', 'Clique em "Abrir formulário".', '[data-act="abrir_form"]'],
        ['nav_fluxos', '', 'Abrir Fluxos', 'Abra a aba "Fluxos".', '[data-aba="fluxos"]'],
        ['fluxo_resultado', 'fluxos', 'Descobrir se resolve ou transfere', 'Escolha uma tratativa na caixa. Verde = você resolve; azul = você transfere.', '#rsTrat'],
        ['fluxograma', 'fluxos', 'Abrir um fluxograma', 'Clique em "Ver fluxograma" para abrir o passo a passo.', '[data-act="fluxograma"]'],
        ['nav_slides', '', 'Abrir Slides', 'Abra a aba "Slides Oficiais".', '[data-aba="slides"]'],
        ['abrir_slide', 'slides', 'Abrir um slide', 'Clique em "Abrir slide".', '[data-act="abrir_slide"]'],
        ['nav_sabre', '', 'Abrir Agente Sabre', 'Abra a aba "Agente Sabre".', '[data-aba="sabre"]'],
        ['sabre_colar', 'sabre', 'Colar um histórico', 'Cole (ou escreva) qualquer texto de 20 letras ou mais na caixa. Aqui é treino: use só texto inventado.', '#rsSabre'],
        ['nav_atestados', '', 'Abrir Atestados', 'Abra a aba "Validação de Atestados".', '[data-aba="atestados"]'],
        ['atestado', 'atestados', 'Validar um atestado', 'Responda à pergunta para ver o resultado.', '[data-act="atestado"]'],
        ['nav_telefones', '', 'Abrir Telefones', 'Abra a aba "Telefones".', '[data-aba="telefones"]'],
        ['telefone_uso', 'telefones', 'Usar um contato', 'Use o botão de um dos contatos da tabela.', '[data-act="telefone_uso"]'],
        ['nav_scripts', '', 'Abrir Scripts', 'Abra a aba "Scripts".', '[data-aba="scripts"]'],
        ['copiar_script', 'scripts', 'Copiar um script', 'Aperte "Copiar script". Repare que o nome entra sozinho no texto.', '[data-act="copiar_script"]'],
        ['nav_tradutor', '', 'Abrir Tradutor fonético', 'Abra a aba "Tradutor fonético".', '[data-aba="tradutor"]'],
        ['fonetico', 'tradutor', 'Copiar o fonético', 'Digite um localizador de 6 caracteres (pode ser inventado) e aperte "Copiar fonético".', '[data-act="fonetico"]'],
        ['nav_anotacoes', '', 'Abrir Anotações', 'Abra a aba "Anotações".', '[data-aba="anotacoes"]'],
        ['anotar', 'anotacoes', 'Fazer uma anotação', 'Escreva 3 letras ou mais no bloco de notas.', '#rsNota'],
        ['calculadora', 'anotacoes', 'Usar a calculadora', 'Aperte uma tecla da calculadora.', '[data-act="calculadora"]'],
        ['calendario', 'anotacoes', 'Usar o calendário', 'Clique em um dia do calendário.', '[data-act="calendario"]'],
        ['alarme', 'anotacoes', 'Definir um alarme', 'Escolha os minutos e aperte "Definir alarme".', '[data-act="alarme"]'],
        ['janela', 'anotacoes', 'Abrir a janela flutuante', 'Aperte "Abrir janela flutuante": ela fica sempre à frente enquanto você usa outros sistemas.', '[data-act="janela"]'],
        ['nav_feedback', '', 'Abrir Feedback e Avisos', 'Por último, abra a aba "Feedback e Avisos".', '[data-aba="feedback"]'],
        ['ideia', 'feedback', 'Enviar uma ideia', 'Escreva uma ideia e aperte "Enviar ideia".', '[data-act="ideia"]']
    ];
    var NATO = { A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliet', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu', 0: 'Zero', 1: 'Um', 2: 'Dois', 3: 'Três', 4: 'Quatro', 5: 'Cinco', 6: 'Seis', 7: 'Sete', 8: 'Oito', 9: 'Nove' };
    var raiz, corpo, abasEl, guiaTx, guiaPos, busca, aba = '', foco = null, alvoAtual = null, aviso = null, anterior = null, introDita = false;

    function nomeAgente() { var p = window.suporteLuaPerfil; return p && p.nome ? String(p.nome).trim().split(/\s+/)[0] : 'seu agente'; }
    function bt(txt, cls, fn, act) { var b = h('button', cls || 'rs-btn', txt); b.type = 'button'; if (act) b.setAttribute('data-act', act); b.addEventListener('click', fn); return b; }
    function cab(t, l) { var w = h('div'); w.appendChild(h('h2', null, t)); w.appendChild(h('p', 'rs-lede', l)); return w; }
    function toast(t) { if (aviso) aviso.remove(); aviso = h('div', 'rs-aviso', t); aviso.setAttribute('role', 'status'); raiz.appendChild(aviso); var a = aviso; setTimeout(function () { a.remove(); }, 2600); }
    function carta(titulo, desc) { var c = h('article', 'rs-card'); c.appendChild(h('h4', null, titulo)); if (desc) c.appendChild(h('p', null, desc)); return c; }

    /* ---------- missões ---------- */
    function feito(k) {
        var novo = R.simFeito(k), m = M.filter(function (x) { return x[0] === k; })[0];
        if (novo && m) { var n = feitas(); toast('✅ ' + m[2] + ' (' + n + '/' + M.length + ')'); R.dizer(R.falar('missao', { n: n, t: M.length })); }
        if (foco === k) foco = null; guia();
    }
    function feitas() { var p = R.progresso().sim; return M.filter(function (x) { return p[x[0]]; }).length; }
    function proxima() { var p = R.progresso().sim; if (foco) { var f = M.filter(function (x) { return x[0] === foco; })[0]; if (f && !p[foco]) return f; } return M.filter(function (x) { return !p[x[0]]; })[0] || null; }
    function guia() {
        if (alvoAtual) { alvoAtual.classList.remove('rs-alvo'); alvoAtual = null; }
        var m = proxima(), n = feitas(), alvo = null, tx;
        guiaPos.textContent = 'Missão ' + Math.min(n + 1, M.length) + ' de ' + M.length + ' · ' + n + ' cumprida(s)';
        if (!m) { tx = 'Você cumpriu todas as missões do treino! 🏆 Agora é só repetir no portal de verdade, que eu te ajudo com as pistas dos carimbos.'; }
        else if (m[1] && aba !== m[1]) { tx = 'Primeiro abra a aba "' + R.nome(m[1]) + '". Depois: ' + m[3]; alvo = abasEl.querySelector('[data-aba="' + m[1] + '"]'); }
        else { tx = m[2] + ': ' + m[3]; alvo = raiz.querySelector(m[4]) || (m[4].indexOf('data-aba') > 0 ? abasEl.querySelector(m[4]) : null); }
        guiaTx.textContent = tx;
        if (alvo) { alvo.classList.add('rs-alvo'); alvoAtual = alvo; var r = alvo.getBoundingClientRect(); if (r.top < 100 || r.bottom > innerHeight - 180) alvo.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }

    /* ---------- as abas de mentirinha ---------- */
    var PAINEL = {
        sistemas: function () {
            var w = cab('Sistemas e Logins', 'Sistemas da operação e o login que cada um pede. (Tudo fictício.)'), g = h('div', 'rs-grid');
            [['Sistema Demo Reservas', 'Pede: BP + senha da máquina'], ['Sistema Demo Bagagem', 'Pede: e-mail corporativo'], ['Sistema Demo Reembolsos', 'Não pede login']].forEach(function (s, i) {
                var c = carta(s[0], s[1]), a = h('div', 'rs-acoes');
                a.appendChild(bt('Abrir sistema', 'rs-btn rs-btn--p', function () { toast('No portal real, o sistema abriria em outra aba.'); feito('abrir_sistema'); }, i ? '' : 'abrir_sistema'));
                a.appendChild(bt('Copiar link', 'rs-btn', function () { toast('Link copiado (de mentirinha) 🔗'); feito('copiar_link'); }, i ? '' : 'copiar_link'));
                c.appendChild(a); g.appendChild(c);
            }); w.appendChild(g); return w;
        },
        forms: function () { var w = cab('Formulários', 'Formulários de atendimento com acesso direto.'), c = carta('Formulário Demo de Ocorrência', 'Exemplo de formulário interno.'); c.appendChild(bt('Abrir formulário', 'rs-btn rs-btn--p', function () { toast('O formulário abriria aqui.'); feito('abrir_form'); }, 'abrir_form')); w.appendChild(c); return w; },
        fluxos: function () {
            var w = cab('Fluxos de Atendimento', 'Escolha a tratativa e veja se você resolve ou transfere.'), sel = h('select', 'rs-campo'); sel.id = 'rsTrat'; sel.setAttribute('aria-label', 'Tratativa');
            var T = [['', 'Escolha o assunto'], ['r', 'Reembolso de EMD (demo)'], ['t', 'Bagagem danificada (demo)']]; T.forEach(function (o) { var op = h('option', null, o[1]); op.value = o[0]; sel.appendChild(op); });
            var res = h('div'); sel.addEventListener('change', function () { res.textContent = ''; if (!sel.value) return; var v = sel.value === 'r'; res.appendChild(h('div', 'rs-res ' + (v ? 'rs-res--v' : 'rs-res--a'), v ? '🟢 Você resolve: confira o EMD e faça o reembolso.' : '🔵 Você transfere: encaminhe para o time de Bagagens.')); feito('fluxo_resultado'); });
            var dt = h('details', 'rs-card'); dt.style.marginTop = '14px'; var sm = h('summary', null, 'Ver fluxograma de Bagagem (demo)'); sm.setAttribute('data-act', 'fluxograma'); dt.appendChild(sm); dt.appendChild(h('p', null, '1) Confirmar o voo → 2) Registrar a ocorrência → 3) Transferir ao time de Bagagens.')); dt.addEventListener('toggle', function () { if (dt.open) feito('fluxograma'); });
            w.appendChild(sel); w.appendChild(res); w.appendChild(dt); return w;
        },
        slides: function () { var w = cab('Slides Oficiais', 'Materiais do Suporte Lua.'), c = carta('Slide Demo: Boas-vindas', 'Exemplo de slide oficial.'); c.appendChild(bt('Abrir slide', 'rs-btn rs-btn--p', function () { toast('O slide abriria aqui.'); feito('abrir_slide'); }, 'abrir_slide')); w.appendChild(c); return w; },
        sabre: function () {
            var w = cab('Agente Sabre (BETA)', 'Cole um histórico e veja a análise. Aqui, só texto inventado!'), t = h('textarea', 'rs-campo'); t.id = 'rsSabre'; t.rows = 4; t.placeholder = 'Cole aqui um histórico fictício…'; t.maxLength = 400; var res = h('div');
            t.addEventListener('input', function () { if (t.value.trim().length >= 20) { res.textContent = ''; res.appendChild(h('div', 'rs-res rs-res--a', '🤖 Análise de mentirinha: Resumo · Itinerário · Quem mexeu · Assentos · Pagamentos · Linha do tempo. Lembre-se: o Agente não é IA e pode errar, confirme sempre no Sabre.')); feito('sabre_colar'); } });
            w.appendChild(t); w.appendChild(res); return w;
        },
        atestados: function () {
            var w = cab('Validação de Atestados', 'Responda ao passo a passo e descubra o resultado.'), c = carta('O atestado traz o CRM do médico?'), res = h('div'), a = h('div', 'rs-acoes');
            [['Sim', 'rs-res--v', '🟢 Segue para a próxima pergunta (demo).'], ['Não', 'rs-res--n', '🔴 Atestado negado (demo): não informa o CRM do médico.']].forEach(function (o, i) { a.appendChild(bt(o[0], 'rs-btn', function () { res.textContent = ''; res.appendChild(h('div', 'rs-res ' + o[1], o[2])); feito('atestado'); }, i ? '' : 'atestado')); });
            c.appendChild(a); c.appendChild(res); w.appendChild(c); return w;
        },
        telefones: function () {
            var w = cab('Diretório de Telefones', 'Contatos e SACs. (Números fictícios.)'), t = h('table', 'rs-tab'), hd = h('tr'); ['Contato', 'Atendimento', ''].forEach(function (x) { hd.appendChild(h('th', null, x)); }); t.appendChild(hd);
            [['SAC Demo', '0000-0000'], ['Suporte Demo', '1111-1111']].forEach(function (c, i) { var r = h('tr'); r.appendChild(h('td', null, c[0])); r.appendChild(h('td', null, c[1])); var td = h('td'); td.appendChild(bt('Copiar número', 'rs-btn', function () { toast('Número copiado (de mentirinha) ☎️'); feito('telefone_uso'); }, i ? '' : 'telefone_uso')); r.appendChild(td); t.appendChild(r); });
            w.appendChild(t); return w;
        },
        scripts: function () { var w = cab('Scripts de Atendimento', 'Textos oficiais com preenchimento automático.'), c = carta('Script Demo: Saudação', 'Olá, Maria! Meu nome é ' + nomeAgente() + ', sou do Suporte Lua e vou ajudar você hoje.'); c.appendChild(bt('Copiar script', 'rs-btn rs-btn--p', function () { toast('Script copiado (de mentirinha) 💬'); feito('copiar_script'); }, 'copiar_script')); w.appendChild(c); return w; },
        tradutor: function () {
            var w = cab('Tradutor Fonético', 'Localizador de 6 caracteres para o alfabeto NATO.'), i = h('input', 'rs-campo'); i.id = 'rsLoc'; i.maxLength = 6; i.placeholder = 'Ex.: AB12CD'; i.setAttribute('aria-label', 'Localizador'); i.style.textTransform = 'uppercase'; var out = h('div', 'rs-fonetico');
            i.addEventListener('input', function () { out.textContent = ''; i.value.toUpperCase().split('').forEach(function (ch) { if (NATO[ch]) out.appendChild(h('span', null, ch + ' · ' + NATO[ch])); }); });
            w.appendChild(i); w.appendChild(out); w.appendChild(bt('Copiar fonético', 'rs-btn rs-btn--p', function () { if (!i.value.trim()) { toast('Digite um localizador primeiro 🙂'); return; } toast('Fonético copiado (de mentirinha) 🔤'); feito('fonetico'); }, 'fonetico')); return w;
        },
        anotacoes: function () {
            var w = cab('Anotações', 'Seu painel de atendimento e as ferramentas.'), g = h('div', 'rs-grid'), nota = carta('Bloco de notas'), t = h('textarea', 'rs-campo'); t.id = 'rsNota'; t.rows = 3; t.placeholder = 'Anote aqui…'; t.maxLength = 300; t.addEventListener('input', function () { if (t.value.trim().length >= 3) feito('anotar'); }); nota.appendChild(t); g.appendChild(nota);
            var calc = carta('Calculadora'), cg = h('div', 'rs-calc'), vis = h('div', 'rs-visor', '0'), exp = ''; cg.appendChild(vis);
            ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', 'C', '0', '=', '+'].forEach(function (k, i) {
                cg.appendChild(bt(k, 'rs-btn', function () { if (k === 'C') exp = ''; else if (k === '=') { var m = exp.match(/^(\d+(?:\.\d+)?)([+−×÷])(\d+(?:\.\d+)?)$/); if (m) { var a = +m[1], b = +m[3], r = m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : (b ? a / b : 0); exp = String(Math.round(r * 1e6) / 1e6); } } else if (exp.length < 14) exp += k; vis.textContent = exp || '0'; feito('calculadora'); }, i ? '' : 'calculadora'));
            }); calc.appendChild(cg); g.appendChild(calc);
            var cal = carta('Calendário'), cc = h('div', 'rs-cal'), ult = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
            for (var dia = 1; dia <= ult; dia++) (function (dd) { cc.appendChild(bt(String(dd), '', function (e) { cc.querySelectorAll('.is-sel').forEach(function (x) { x.classList.remove('is-sel'); }); e.currentTarget.classList.add('is-sel'); feito('calendario'); }, dd === 1 ? 'calendario' : '')); })(dia);
            cal.appendChild(cc); g.appendChild(cal);
            var al = carta('Cronômetro e alarme'), sel = h('select', 'rs-campo'); sel.setAttribute('aria-label', 'Minutos'); [5, 10, 15, 30].forEach(function (m) { var o = h('option', null, m + ' minutos'); o.value = m; sel.appendChild(o); }); var rs = h('p'); al.appendChild(sel);
            al.appendChild(bt('Definir alarme', 'rs-btn rs-btn--p', function () { rs.textContent = '⏰ Alarme de mentirinha para daqui a ' + sel.value + ' min.'; feito('alarme'); }, 'alarme')); al.appendChild(rs); g.appendChild(al);
            var jn = carta('Janela flutuante', 'Fica sempre à frente enquanto você usa outros sistemas.'); jn.appendChild(bt('Abrir janela flutuante', 'rs-btn rs-btn--p', function () { if (!raiz.querySelector('.rs-janela')) { var j = h('div', 'rs-janela'); j.appendChild(h('strong', null, '📌 Janela flutuante')); j.appendChild(h('p', null, 'Suas anotações e ferramentas ficam aqui, sempre à vista.')); j.appendChild(bt('Fechar', 'rs-btn', function () { j.remove(); })); raiz.appendChild(j); } feito('janela'); }, 'janela')); g.appendChild(jn);
            w.appendChild(g); return w;
        },
        feedback: function () {
            var w = cab('Feedback e Avisos', 'O mural do portal: avisos, ideias e novidades.'), c = carta('Mande sua ideia', 'Tem uma sugestão para melhorar o portal?'), t = h('textarea', 'rs-campo'); t.rows = 3; t.maxLength = 300; t.setAttribute('aria-label', 'Sua ideia'); c.appendChild(t);
            c.appendChild(bt('Enviar ideia', 'rs-btn rs-btn--p', function () { if (t.value.trim().length < 3) { toast('Escreva um pouquinho mais 🙂'); return; } t.value = ''; toast('Ideia enviada (de mentirinha) 💡'); feito('ideia'); }, 'ideia')); w.appendChild(c);
            var dc = carta('🏆 Desafio Aderência', 'No portal real, aqui fica o atalho para aceitar o desafio e juntar carimbos. No simulador nenhum carimbo é concedido: este é só o treino.'); w.appendChild(dc); return w;
        }
    };
    function inicio() { var w = cab('Bem-vindo ao portal de treino 🎮', 'Este portal é de mentirinha: dados fictícios, nada é salvo e nenhum carimbo é concedido. Clique nas abas e siga o robô lá embaixo.'); return w; }
    function mostrar(a) {
        aba = a; corpo.textContent = ''; corpo.appendChild(a ? PAINEL[a]() : inicio()); corpo.scrollTop = 0;
        abasEl.querySelectorAll('.rs-aba').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-aba') === a)); });
        if (a) feito('nav_' + a); else guia();
    }

    /* ---------- montagem ---------- */
    function montar() {
        raiz = h('div', 'rs-sim'); raiz.hidden = true; raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-label', 'Portal simulado de treino');
        var fx = h('div', 'rs-faixa'); fx.appendChild(h('span', null, '🧪 PORTAL SIMULADO · Treino sem risco: dados fictícios, nada é salvo e nenhum carimbo é concedido aqui.')); fx.appendChild(bt('Sair do simulador', 'rs-btn', fechar)); raiz.appendChild(fx);
        var tp = h('div', 'rs-topo'); tp.appendChild(h('strong', null, '🌙 Portal Suporte Lua (treino)')); busca = h('input', 'rs-busca'); busca.id = 'rsBusca'; busca.type = 'search'; busca.placeholder = 'Buscar no portal…'; busca.setAttribute('aria-label', 'Buscar no portal de treino');
        busca.addEventListener('input', function () { var q = R.norm(busca.value); corpo.querySelectorAll('.rs-card').forEach(function (c) { c.style.display = !q || R.norm(c.textContent).indexOf(q) >= 0 ? '' : 'none'; }); if (busca.value.trim().length >= 2) feito('busca'); }); tp.appendChild(busca); raiz.appendChild(tp);
        abasEl = h('div', 'rs-abas'); abasEl.setAttribute('role', 'tablist'); ORDEM.forEach(function (a) { var b = h('button', 'rs-aba', ABAS[a]); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('data-aba', a); b.setAttribute('aria-selected', 'false'); b.addEventListener('click', function () { mostrar(a); }); abasEl.appendChild(b); }); raiz.appendChild(abasEl);
        corpo = h('main', 'rs-corpo'); raiz.appendChild(corpo);
        var g = h('div', 'rs-guia'); g.appendChild(R.avatar()); var tx = h('div', 'rs-guia-tx'); guiaPos = h('small'); guiaTx = h('p'); guiaTx.setAttribute('aria-live', 'polite'); tx.appendChild(guiaPos); tx.appendChild(guiaTx); g.appendChild(tx);
        var bs = h('div', 'rs-guia-bts'); bs.appendChild(bt('Pular', 'rs-btn', function () { var m = proxima(); if (!m) return; var i = M.indexOf(m), n = M.slice(i + 1).filter(function (x) { return !R.progresso().sim[x[0]]; })[0]; foco = n ? n[0] : null; guia(); }));
        bs.appendChild(bt('💬 Perguntar ao robô', 'rs-btn rs-btn--p', function () { R.abrir(); })); g.appendChild(bs); raiz.appendChild(g);
        raiz.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !R.ativo()) fechar(); });
        d.body.appendChild(raiz);
    }
    function abrir(chave) {
        if (!raiz) montar(); anterior = d.activeElement; foco = chave || null; var m = chave && M.filter(function (x) { return x[0] === chave; })[0];
        raiz.hidden = false; d.documentElement.classList.add('rs-aberto'); busca.value = ''; mostrar(m && m[1] ? m[1] : ''); guia(); setTimeout(function () { var b = raiz.querySelector('.rs-faixa .rs-btn'); if (b) b.focus({ preventScroll: true }); }, 30);
        if (!introDita) { introDita = true; R.dizer('Cheguei no portal de mentirinha 🎮 Siga as dicas lá embaixo; quando quiser conversar, é só tocar em "Perguntar ao robô".'); }
    }
    function fechar() { if (!raiz) return; raiz.hidden = true; d.documentElement.classList.remove('rs-aberto'); if (alvoAtual) alvoAtual.classList.remove('rs-alvo'); if (anterior && anterior.focus) anterior.focus({ preventScroll: true }); }

    window.RoboSimulador = { abrir: abrir, fechar: fechar, total: M.length, missoes: M.map(function (m) { return m[0]; }) };
})();
