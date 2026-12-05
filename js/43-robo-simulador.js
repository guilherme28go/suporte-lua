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
        ['busca', 'sistemas', 'Usar a busca', 'Escreva 2 letras ou mais na busca do topo. Ela procura em todas as abas e mostra os resultados na hora (no portal real o atalho é a tecla "/").', '#rsBusca'],
        ['abrir_sistema', 'sistemas', 'Abrir um sistema', 'Clique em "Abrir sistema" em qualquer cartão.', '[data-act="abrir_sistema"]'],
        ['copiar_link', 'sistemas', 'Copiar um link', 'Use "Copiar link" para gerar um endereço direto e mandar a um colega.', '[data-act="copiar_link"]'],
        ['nav_forms', '', 'Abrir Formulários', 'Agora abra a aba "Formulários".', '[data-aba="forms"]'],
        ['abrir_form', 'forms', 'Abrir um formulário', 'Clique em "Abrir formulário".', '[data-act="abrir_form"]'],
        ['nav_fluxos', '', 'Abrir Fluxos', 'Abra a aba "Fluxos".', '[data-aba="fluxos"]'],
        ['fluxo_resultado', 'fluxos', 'Descobrir se resolve ou transfere', 'Escolha o ponto principal, o assunto e por fim a tratativa. Verde = você resolve; azul = você transfere.', '#rsArea, #rsAssunto, #rsTrat'],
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
        ['copiar_script', 'scripts', 'Copiar um script', 'Aperte "Copiar Texto". Repare que o nome entra sozinho no texto.', '[data-act="copiar_script"]'],
        ['nav_tradutor', '', 'Abrir Tradutor fonético', 'Abra a aba "Tradutor fonético".', '[data-aba="tradutor"]'],
        ['fonetico', 'tradutor', 'Copiar o fonético', 'Digite um localizador de 6 caracteres (pode ser inventado) e aperte "Copiar fonético".', '[data-act="fonetico"]'],
        ['nav_anotacoes', '', 'Abrir Anotações', 'Abra a aba "Anotações".', '[data-aba="anotacoes"]'],
        ['anotar', 'anotacoes', 'Fazer uma anotação', 'Escreva 3 letras ou mais no bloco de notas.', '#rsNota'],
        ['calculadora', 'anotacoes', 'Usar a calculadora', 'Aperte uma tecla da calculadora.', '[data-act="calculadora"]'],
        ['calendario', 'anotacoes', 'Usar o calendário', 'Clique em um dia do calendário.', '[data-act="calendario"]'],
        ['alarme', 'anotacoes', 'Definir um alarme', 'Escolha os minutos e aperte "Iniciar".', '[data-act="alarme"]'],
        ['janela', 'anotacoes', 'Abrir a janela flutuante', 'Aperte "Abrir janela flutuante": ela fica sempre à frente enquanto você usa outros sistemas.', '[data-act="janela"]'],
        ['nav_feedback', '', 'Abrir Feedback e Avisos', 'Por último, abra a aba "Feedback e Avisos".', '[data-aba="feedback"]'],
        ['ideia', 'feedback', 'Enviar uma ideia', 'Escreva uma ideia e aperte "Enviar ideia".', '[data-act="ideia"]']
    ];
    var NATO = { A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliet', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu', 0: 'Zero', 1: 'Um', 2: 'Dois', 3: 'Três', 4: 'Quatro', 5: 'Cinco', 6: 'Seis', 7: 'Sete', 8: 'Oito', 9: 'Nove' };
    /* a barra de abas segue a do portal real (mesmos rótulos e ícones) */
    var DOCK = {
        sistemas: ['monitor', 'Sistemas e Logins'], forms: ['file-text', 'Formulários'], fluxos: ['workflow', 'Fluxos de Atendimento'], slides: ['presentation', 'Slides Oficiais'],
        sabre: ['bot', 'Agente Sabre'], atestados: ['stethoscope', 'Validação de Atestados'], telefones: ['phone', 'Diretório de Telefones'], scripts: ['message-square-text', 'Scripts de Atendimento'],
        tradutor: ['languages', 'Tradutor Fonético'], anotacoes: ['notebook-pen', 'Anotações'], feedback: ['message-square-warning', 'Feedback e Avisos']
    };
    var CONTAGEM = { sistemas: '3', forms: '2', fluxos: '2', slides: '2', sabre: 'BETA', telefones: '3', scripts: '2' };
    var raiz, corpo, dockEl, guiaTx, guiaPos, busca, aba = '', foco = null, alvoAtual = null, aviso = null, anterior = null, introDita = false, relogio = null;

    /* ---------- peças (mesmas classes e mesma estrutura do portal real; ícones sempre do sprite do portal) ---------- */
    function ic(n, c) { return R.ic(n, c); }
    function nomeAgente() { var p = window.suporteLuaPerfil; return p && p.nome ? String(p.nome).trim().split(/\s+/)[0] : 'seu agente'; }
    function bt(txt, icone, cls, fn, act) {
        var b = h('button', 'btn ' + (cls || 'btn--outline') + ' btn--sm'); b.type = 'button'; if (act) b.setAttribute('data-act', act);
        if (icone && cls !== 'ic-depois') b.appendChild(ic(icone, 'ic--sm')); b.appendChild(h('span', null, txt)); b.addEventListener('click', fn); return b;
    }
    function btDepois(txt, icone, cls, fn, act) { var b = bt(txt, null, cls, fn, act); b.appendChild(ic(icone, 'ic--sm')); return b; }
    function cabeca(eyebrow, titulo, nomeNoun, total) {
        var s = h('header', 'section-head'), t = h('div', 'section-title');
        t.appendChild(h('p', 'eyebrow eyebrow--accent', eyebrow)); t.appendChild(h('h2', null, titulo)); s.appendChild(t);
        if (nomeNoun) {
            var p = h('p', 'count-pill'); p.setAttribute('data-total', total);
            p.appendChild(h('strong', 'count-now', String(total))); var of = h('span', 'count-of', ' de ' + total); of.hidden = true; p.appendChild(of);
            p.appendChild(document.createTextNode(' ')); p.appendChild(h('span', 'count-noun', nomeNoun)); s.appendChild(p);
        }
        return s;
    }
    function toast(t) {
        if (aviso) aviso.remove(); aviso = h('div', 'rs-aviso'); aviso.setAttribute('role', 'status'); aviso.appendChild(ic('circle-check')); aviso.appendChild(h('span', null, t)); raiz.appendChild(aviso);
        var a = aviso; setTimeout(function () { a.remove(); }, 2600);
    }
    function aviso2(t) { toast(t); }
    function cartao(tipo, icone, titulo, texto, extra) {
        var c = h('article', 'card card--' + tipo + ' rs-item'), hd = h('div', 'card-head'), i = h('span', 'card-icon'); i.appendChild(ic(icone)); hd.appendChild(i); hd.appendChild(h('h3', null, titulo)); c.appendChild(hd);
        if (texto) c.appendChild(h('p', 'card-text', texto)); if (extra) c.appendChild(extra); return c;
    }
    function acoes() { var a = h('div', 'card-actions'); [].slice.call(arguments).forEach(function (b) { a.appendChild(b); }); return a; }
    function campo(id, tipo, rotulo, ph) { var l = h('label', 'flow-area'), s = h('span', 'flow-lbl', rotulo), i = h(tipo === 'textarea' ? 'textarea' : 'input', 'login-input'); if (tipo !== 'textarea') i.type = tipo; i.id = id; if (ph) i.placeholder = ph; l.appendChild(s); l.appendChild(i); return l; }
    function selecionar(id, rotulo, vazio, desab) { var l = h('label', 'flow-area'), sel = h('select'); sel.id = id; sel.appendChild(opc('', vazio)); sel.disabled = !!desab; l.appendChild(h('span', 'flow-lbl', rotulo)); l.appendChild(sel); return [l, sel]; }
    function opc(v, t) { var o = h('option', null, t); o.value = v; return o; }
    function dica(icone, t) { var x = h('div', 'flow-hint'); x.appendChild(ic(icone)); x.appendChild(h('p', null, t)); return x; }

    /* ---------- missões ---------- */
    function feito(k) {
        var novo = R.simFeito(k), m = M.filter(function (x) { return x[0] === k; })[0];
        if (novo && m) { var n = feitas(); toast(m[2] + ' (' + n + '/' + M.length + ')'); R.dizer(R.falar('missao', { n: n, t: M.length })); }
        if (foco === k) foco = null; guia();
    }
    function feitas() { var p = R.progresso().sim; return M.filter(function (x) { return p[x[0]]; }).length; }
    function proxima() { var p = R.progresso().sim; if (foco) { var f = M.filter(function (x) { return x[0] === foco; })[0]; if (f && !p[foco]) return f; } return M.filter(function (x) { return !p[x[0]]; })[0] || null; }
    function achar(sel) {
        var l = [].slice.call(raiz.querySelectorAll(sel)).filter(function (x) { return !x.disabled; });
        return l.filter(function (x) { return !(x.tagName === 'SELECT' && x.value); })[0] || l[l.length - 1] || null;
    }
    function guia() {
        if (alvoAtual) { alvoAtual.classList.remove('rs-alvo'); alvoAtual = null; }
        var m = proxima(), n = feitas(), alvo = null, tx;
        guiaPos.textContent = 'Missão ' + Math.min(n + 1, M.length) + ' de ' + M.length + ' · ' + n + ' cumprida(s)';
        if (!m) { tx = 'Você cumpriu todas as missões do treino! Agora é só repetir no portal de verdade, que eu te ajudo com as pistas dos carimbos.'; }
        else if (m[1] && aba !== m[1]) { tx = 'Primeiro abra a aba "' + R.nome(m[1]) + '". Depois: ' + m[3]; alvo = dockEl.querySelector('[data-aba="' + m[1] + '"]'); }
        else { tx = m[2] + ': ' + m[3]; alvo = achar(m[4]); }
        guiaTx.textContent = tx;
        if (alvo) { alvo.classList.add('rs-alvo'); alvoAtual = alvo; var r = alvo.getBoundingClientRect(); if (r.top < 150 || r.bottom > innerHeight - 190) alvo.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }

    /* ---------- os painéis de mentirinha ---------- */
    var PAINEL = {
        sistemas: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Sistemas e Logins', 'Sistemas e Logins (Suporte Lua)', 'sistemas', 3));
            var lg = h('aside', 'auth-legend'), t = h('h3', 'auth-legend-title'); t.appendChild(ic('info')); t.appendChild(h('span', null, 'Como entrar em cada sistema')); lg.appendChild(t);
            var ul = h('ul', 'auth-legend-list');
            [['bp', 'BP', 'Entre com o seu BP e a sua senha de rede.'], ['pw', 'Senha própria', 'O sistema tem login separado, guardado por você.'], ['none', 'Sem login', 'Abre direto, sem pedir acesso.']].forEach(function (x) {
                var li = h('li'), c = h('span', 'auth-chip auth-chip--' + x[0], x[1]); li.appendChild(c); li.appendChild(h('p', null, x[2])); ul.appendChild(li);
            });
            lg.appendChild(ul); s.appendChild(lg);
            var g = h('div', 'grid');
            [['Sistema de Reservas (demo)', 'plane', 'Consulta e alteração de reservas. Dados inventados, só para treino.', 'bp', 'BP'], ['Painel de Bagagens (demo)', 'luggage', 'Acompanhamento de ocorrências de bagagem. Dados inventados.', 'pw', 'Senha própria'], ['Portal do Conhecimento (demo)', 'book-open', 'Regras e políticas da companhia. Conteúdo de exemplo.', 'none', 'Sem login']].forEach(function (x, n) {
                var au = h('div', 'auth'); au.appendChild(h('p', 'auth-label', 'Acesso')); var l = h('ul', 'auth-list'), li = h('li', 'auth-chip auth-chip--' + x[3], x[4]); l.appendChild(li); au.appendChild(l);
                var c = cartao('system', x[1], x[0], x[2], au);
                c.appendChild(acoes(
                    btDepois('Abrir sistema', 'arrow-up-right', 'btn--primary', function () { toast('No portal real isto abre o sistema em outra aba.'); feito('abrir_sistema'); }, n === 0 ? 'abrir_sistema' : 'abrir_sistema'),
                    bt('Copiar link', 'link', 'btn--outline', function () { toast('Link copiado (de mentirinha).'); feito('copiar_link'); }, 'copiar_link')));
                g.appendChild(c);
            });
            s.appendChild(g); return s;
        },
        forms: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Formulários', 'Formulários (Suporte Lua)', 'formulários', 2));
            var g = h('div', 'grid');
            [['Solicitação de reembolso (demo)', 'Use quando o cliente pedir o dinheiro de volta. Formulário de exemplo.'], ['Registro de ocorrência (demo)', 'Use para registrar um problema que precisa de outra equipe.']].forEach(function (x) {
                var c = cartao('form', 'file-text', x[0], x[1]);
                c.appendChild(acoes(btDepois('Abrir formulário', 'arrow-up-right', 'btn--primary', function () { toast('No portal real o formulário abre em outra aba.'); feito('abrir_form'); }, 'abrir_form'))); g.appendChild(c);
            });
            s.appendChild(g); return s;
        },
        fluxos: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Fluxos de Atendimento', 'Fluxos de Atendimento (Suporte Lua)', 'tratativas', 2));
            var ol = h('ol', 'flow-howto');
            [['Escolha a sua SAG.', ' Assim o painel sabe o que é seu e o que deve ser transferido.'], ['Escolha a tratativa', ' do cliente nas caixas: primeiro o ponto principal (ex.: reembolso), depois o assunto e a tratativa.'], ['Veja a resposta:', ' verde, você resolve; azul, você transfere e o título diz para onde.']].forEach(function (x, n) {
                var li = h('li'), p = h('p'); li.appendChild(h('span', 'flow-step', String(n + 1))); p.appendChild(h('strong', null, x[0])); p.appendChild(document.createTextNode(x[1])); li.appendChild(p); ol.appendChild(li);
            }); s.appendChild(ol);
            var fd = h('div', 'flow-finder'), b1 = h('div', 'flow-block'), t1 = h('h3', 'flow-block-title'); t1.appendChild(h('span', 'flow-step flow-step--sm', '1')); t1.appendChild(h('span', null, 'Qual é a sua SAG?')); b1.appendChild(t1);
            var sg = h('div', 'flow-sags'); sg.setAttribute('role', 'group');
            [['LUA', 'headset', 'SAG PRINCIPAL', 'Atendimento geral ao cliente'], ['Bagagens', 'luggage', '', 'Equipe de bagagem']].forEach(function (x, n) {
                var b = h('button', 'sag-btn' + (n === 0 ? ' sag-btn--main' : '')); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
                var i = h('span', 'sag-icon'); i.appendChild(ic(x[1])); b.appendChild(i); if (x[2]) b.appendChild(h('span', 'sag-tag', x[2])); b.appendChild(h('span', 'sag-name', x[0])); b.appendChild(h('span', 'sag-meta', x[3]));
                b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true'; [].forEach.call(sg.children, function (o) { o.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', String(on)); }); sg.appendChild(b);
            });
            b1.appendChild(sg); fd.appendChild(b1);
            var b2 = h('div', 'flow-block'), t2 = h('h3', 'flow-block-title'); t2.appendChild(h('span', 'flow-step flow-step--sm', '2')); t2.appendChild(h('span', null, 'Qual é a tratativa?')); b2.appendChild(t2);
            var ask = h('div', 'flow-ask'), a = selecionar('rsArea', 'Ponto principal', 'Escolha…'), as = selecionar('rsAssunto', 'Assunto', 'Escolha o ponto principal', true), tr = selecionar('rsTrat', 'Tratativa', 'Escolha o assunto', true);
            ask.appendChild(a[0]); ask.appendChild(as[0]); ask.appendChild(tr[0]); b2.appendChild(ask); fd.appendChild(b2); s.appendChild(fd);
            var DADOS = {
                reembolso: ['Reembolso', { emd: ['Reembolso de EMD', [['Pedido de reembolso de EMD (demo)', 'fcr']]], bil: ['Reembolso de passagem', [['Passagem não utilizada (demo)', 'tr']]] }],
                bagagem: ['Bagagem', { dano: ['Bagagem danificada', [['Registrar o dano da mala (demo)', 'tr']]] }]
            };
            Object.keys(DADOS).forEach(function (k) { a[1].appendChild(opc(k, DADOS[k][0])); });
            var out = h('div', 'flow-out'); s.appendChild(out);
            a[1].addEventListener('change', function () {
                as[1].textContent = ''; tr[1].textContent = ''; tr[1].appendChild(opc('', 'Escolha o assunto')); tr[1].disabled = true; out.textContent = '';
                if (!a[1].value) { as[1].appendChild(opc('', 'Escolha o ponto principal')); as[1].disabled = true; guia(); return; }
                as[1].appendChild(opc('', 'Escolha…')); as[1].disabled = false; var as0 = DADOS[a[1].value][1]; Object.keys(as0).forEach(function (k) { as[1].appendChild(opc(k, as0[k][0])); }); guia();
            });
            as[1].addEventListener('change', function () {
                tr[1].textContent = ''; out.textContent = '';
                if (!as[1].value) { tr[1].appendChild(opc('', 'Escolha o assunto')); tr[1].disabled = true; guia(); return; }
                tr[1].appendChild(opc('', 'Escolha…')); tr[1].disabled = false; DADOS[a[1].value][1][as[1].value][1].forEach(function (x, n) { tr[1].appendChild(opc(String(n), x[0])); }); guia();
            });
            tr[1].addEventListener('change', function () {
                out.textContent = ''; if (tr[1].value === '') { guia(); return; }
                var it = DADOS[a[1].value][1][as[1].value][1][+tr[1].value], res = it[1] === 'fcr';
                var ul = h('ul', 'flow-results'), li = h('li', 'flow-res flow-res--' + it[1]), chip = h('span', 'flow-chip'); chip.appendChild(h('span', null, 'Matriz LUA / HVC · demo')); li.appendChild(chip);
                li.appendChild(h('p', 'flow-res-text', it[0]));
                var vb = h('div', 'flow-verdict flow-verdict--' + it[1]), bd = h('span', 'flow-badge'); bd.appendChild(ic(res ? 'circle-check' : 'arrow-right-left', 'ic--sm')); bd.appendChild(h('span', null, res ? 'RESOLVER' : 'TRANSFERIR')); vb.appendChild(bd);
                vb.appendChild(h('strong', 'flow-verdict-text', res ? 'Resolva em linha, sem transferir' : 'Transfira para a equipe responsável, com contexto')); vb.appendChild(h('span', 'flow-verdict-sub', 'Exemplo de treino: não vale para atendimentos reais'));
                li.appendChild(vb);
                var fc = h('details', 'flow-fc'), sm = h('summary'); sm.setAttribute('data-act', 'fluxograma'); sm.appendChild(ic('workflow', 'ic--sm')); sm.appendChild(h('span', null, 'Ver fluxograma do passo a passo'));
                fc.appendChild(sm); var im = h('div', 'flow-fc-img'), ol2 = h('ol', 'flow-howto');
                ['Confirme os dados do cliente.', res ? 'Resolva e registre a nota.' : 'Transfira e registre a nota.', 'Encerre o atendimento.'].forEach(function (x, n) { var l = h('li'); l.appendChild(h('span', 'flow-step', String(n + 1))); l.appendChild(h('p', null, x)); ol2.appendChild(l); });
                im.appendChild(ol2); fc.appendChild(im); fc.addEventListener('toggle', function () { if (fc.open) feito('fluxograma'); }); li.appendChild(fc);
                ul.appendChild(li); out.appendChild(ul); feito('fluxo_resultado');
            });
            return s;
        },
        slides: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Slides Oficiais', 'Slides Oficiais (Suporte Lua)', 'slides', 2));
            var g = h('div', 'grid');
            [['Política de bagagem (demo)', 'Resumo visual das regras de bagagem. Slide de exemplo.'], ['Alterações de voo (demo)', 'Passo a passo de alteração. Slide de exemplo.']].forEach(function (x) {
                var c = cartao('slide', 'presentation', x[0], x[1]);
                c.appendChild(acoes(btDepois('Abrir slide', 'arrow-up-right', 'btn--primary', function () { toast('No portal real o slide abre em outra aba.'); feito('abrir_slide'); }, 'abrir_slide'))); g.appendChild(c);
            });
            s.appendChild(g); return s;
        },
        sabre: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Agente Sabre', 'Agente Sabre (Beta)'));
            s.appendChild(dica('triangle-alert', 'Cole só textos inventados aqui. Nada do que você escrever neste treino sai da tela.'));
            var c = h('section', 'sb-card'), hd = h('div', 'sb-card-head'); hd.appendChild(ic('bot')); hd.appendChild(h('h3', null, 'Histórico da reserva')); c.appendChild(hd);
            var bd = h('div', 'sb-card-body'), l = h('label', 'sb-label', 'Cole o histórico aqui'); l.htmlFor = 'rsSabre'; var ta = h('textarea', 'login-input sb-input'); ta.id = 'rsSabre'; ta.rows = 6; ta.placeholder = 'Ex.: 1.1 DEMO/CLIENTE  2 LA1234 10JAN ...';
            var out = h('div', 'flow-out');
            ta.addEventListener('input', function () {
                out.textContent = ''; if (ta.value.trim().length < 20) return;
                out.appendChild(dica('circle-check', 'Histórico lido (simulado): encontrei 1 reserva, 2 trechos e nenhuma pendência.')); feito('sabre_colar');
            });
            bd.appendChild(l); bd.appendChild(ta); c.appendChild(bd); s.appendChild(c); s.appendChild(out); return s;
        },
        atestados: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Validação de Atestados', 'Validação de Atestados'));
            var rg = h('div', 'at-regra'); rg.appendChild(h('p', null, 'Responda às perguntas para saber se o atestado vale. Exemplo de treino: as regras são inventadas.')); s.appendChild(rg);
            var card = h('section', 'at-card'), nav = h('ol', 'at-passos'); nav.setAttribute('aria-label', 'Etapas');
            ['Atestado', 'Paciente', 'Motivo', 'Dados do atestado', 'Datas', 'Resultado'].forEach(function (t, n) { var li = h('li', 'at-passo' + (n === 0 ? ' is-atual' : '')); li.appendChild(h('span', 'at-passo-n', String(n + 1))); li.appendChild(h('span', 'at-passo-t', t)); nav.appendChild(li); });
            card.appendChild(nav);
            var corpo2 = h('div'); card.appendChild(corpo2);
            function pergunta() {
                corpo2.textContent = ''; var q = h('h3', 'at-perg'); q.appendChild(h('span', 'at-perg-n', '1')); q.appendChild(h('span', null, 'O atestado está legível e tem carimbo e assinatura do médico?')); corpo2.appendChild(q);
                var g = h('div', 'at-sn'); g.setAttribute('role', 'group');
                [['sim', 'Sim', 'check'], ['nao', 'Não', 'x']].forEach(function (o) {
                    var b = h('button', 'at-sn-b at-sn-b--' + o[0]); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); if (o[0] === 'sim') b.setAttribute('data-act', 'atestado'); b.appendChild(ic(o[2])); b.appendChild(h('span', null, o[1]));
                    b.addEventListener('click', function () { resultado(o[0] === 'sim'); }); g.appendChild(b);
                }); corpo2.appendChild(g);
            }
            function resultado(ok) {
                corpo2.textContent = ''; var t = h('div', 'at-res-topo at-res-topo--' + (ok ? 'geral' : 'negado')); t.appendChild(ic(ok ? 'circle-check' : 'circle-x'));
                var tt = h('div'); tt.appendChild(h('small', null, 'Resultado')); tt.appendChild(h('strong', null, ok ? 'Atestado aceito (exemplo)' : 'Atestado não aceito (exemplo)')); t.appendChild(tt); corpo2.appendChild(t);
                var cp = h('div', 'at-res-corpo'), b = h('div', 'at-res-bloco'); b.appendChild(h('h4', null, ok ? 'Reembolso' : 'Orientação')); b.appendChild(h('p', null, ok ? 'Siga o reembolso conforme a regra do exemplo.' : 'Peça um novo documento legível, com carimbo e assinatura.')); cp.appendChild(b); corpo2.appendChild(cp);
                var f = h('div', 'at-rodape'); f.appendChild(bt('Recomeçar', 'rotate-ccw', 'btn--ghost', pergunta)); corpo2.appendChild(f); feito('atestado');
            }
            pergunta(); s.appendChild(card); return s;
        },
        telefones: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Diretório de Telefones', 'Diretório de Telefones', 'contatos', 3));
            var tc = h('div', 'table-card'), tb = h('table', 'dir-table'), th = h('thead'), tr0 = h('tr');
            ['Área', 'Descrição', 'Telefone'].forEach(function (t) { var c = h('th', null, t); c.scope = 'col'; tr0.appendChild(c); }); th.appendChild(tr0); tb.appendChild(th);
            var bo = h('tbody');
            [['Reservas (demo)', 'Dúvidas sobre reservas de exemplo', '0000-0001', 'plane'], ['Bagagens (demo)', 'Ocorrências de bagagem de exemplo', '0000-0002', 'luggage'], ['Atendimento ao cliente (demo)', 'Contato geral de exemplo', '0000-0003', 'headset']].forEach(function (x) {
                var r = h('tr', 'rs-item'), n = h('td', 'td-name'), nc = h('div', 'name-cell'), ri = h('span', 'row-ico'); ri.appendChild(ic(x[3])); nc.appendChild(ri); nc.appendChild(h('span', null, x[0])); n.appendChild(nc); r.appendChild(n);
                r.appendChild(h('td', 'td-desc', x[1])); var tp = h('td', 'td-phone'), ph = h('div', 'phones'), b = h('button', 'phone-chip'); b.type = 'button'; b.setAttribute('data-act', 'telefone_uso'); b.appendChild(ic('phone', 'ic--sm')); b.appendChild(h('span', null, x[2]));
                b.addEventListener('click', function () { toast('No portal real o número é copiado ou discado.'); feito('telefone_uso'); }); ph.appendChild(b); tp.appendChild(ph); r.appendChild(tp); bo.appendChild(r);
            });
            tb.appendChild(bo); tc.appendChild(tb); s.appendChild(tc); return s;
        },
        scripts: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Scripts de Atendimento', 'Scripts de Atendimento', 'scripts', 2));
            var af = h('div', 'autofill'), ah = h('div', 'autofill-head'), ai = h('span', 'autofill-ico'); ai.appendChild(ic('user-round')); ah.appendChild(ai);
            var at = h('div'); at.appendChild(h('h3', null, 'Preenchimento Automático')); at.appendChild(h('p', null, 'Insira o seu nome e o nome do passageiro abaixo. Todos os textos dos scripts serão atualizados imediatamente nos campos de texto correspondentes.')); ah.appendChild(at); af.appendChild(ah);
            var fl = h('div', 'autofill-fields'), ag = h('input', 'login-input'), cl = h('input', 'login-input');
            [[ag, 'headset', 'Seu Nome (Agente)'], [cl, 'user-round', 'Nome do Cliente']].forEach(function (x) { var l = h('label', 'field'); l.appendChild(ic(x[1])); x[0].type = 'text'; x[0].placeholder = x[2]; x[0].setAttribute('aria-label', x[2]); x[0].autocomplete = 'off'; l.appendChild(x[0]); fl.appendChild(l); });
            af.appendChild(fl); s.appendChild(af);
            var gr = h('section', 'script-group'), t = h('h3', 'group-title'); t.appendChild(ic('folder')); t.appendChild(h('span', null, 'Abertura e encerramento')); gr.appendChild(t);
            var ls = h('div', 'script-list'), txs = [];
            [['Saudação inicial', 'Olá, {cliente}! Meu nome é {agente}, vou te ajudar hoje. Pode me contar o que aconteceu?'], ['Encerramento', '{cliente}, ficou alguma dúvida? Foi um prazer atender, {agente} da LATAM agradece o contato.']].forEach(function (x, n) {
                var a = h('article', 'script-card rs-item'), hd = h('header', 'script-head'), si = h('span', 'script-ico'); si.appendChild(ic('message-square-text')); var tt = h('div', 'script-title'), h4 = h('h4');
                h4.appendChild(h('span', 'script-num', (n + 1) + '.')); h4.appendChild(document.createTextNode(' ' + x[0])); tt.appendChild(h4);
                var bc = h('button', 'btn btn--indigo btn--sm btn-copy'); bc.type = 'button'; bc.setAttribute('data-act', 'copiar_script'); bc.appendChild(ic('copy')); bc.appendChild(h('span', 'btn-copy-label', 'Copiar Texto'));
                hd.appendChild(si); hd.appendChild(tt); hd.appendChild(bc); a.appendChild(hd);
                var bd = h('div', 'script-body'), tx = h('div', 'script-text'); bd.appendChild(tx); a.appendChild(bd); ls.appendChild(a); txs.push([tx, x[1]]);
                bc.addEventListener('click', function () { toast('Texto copiado (de mentirinha).'); feito('copiar_script'); });
            });
            function pintar() { txs.forEach(function (p) { p[0].textContent = p[1].replace(/\{agente\}/g, ag.value.trim() || '[seu nome]').replace(/\{cliente\}/g, cl.value.trim() || '[nome do cliente]'); }); }
            ag.addEventListener('input', pintar); cl.addEventListener('input', pintar); ag.value = nomeAgente() === 'seu agente' ? '' : nomeAgente(); pintar();
            gr.appendChild(ls); s.appendChild(gr); return s;
        },
        tradutor: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Tradutor Fonético', 'Tradutor Fonético'));
            var pa = h('div', 'pass'), lr = h('div', 'loc-row'), cx = [];
            for (var i = 0; i < 6; i++) { var c = h('input', 'loc-box'); c.type = 'text'; c.maxLength = 1; c.setAttribute('aria-label', 'Caractere ' + (i + 1)); c.autocomplete = 'off'; lr.appendChild(c); cx.push(c); }
            var lb = h('label', 'flow-lbl', 'Localizador (6 caracteres)'); pa.appendChild(lb); pa.appendChild(lr);
            var res = h('div', 'nato-result'); pa.appendChild(res);
            var ac = h('div', 'card-actions'); var cp = bt('Copiar fonético', 'copy', 'btn--primary', function () { if (!txt()) { toast('Digite o localizador primeiro.'); return; } toast('Fonético copiado (de mentirinha).'); feito('fonetico'); }, 'fonetico'); ac.appendChild(cp); pa.appendChild(ac);
            function txt() { return cx.map(function (x) { return x.value.toUpperCase(); }).join(''); }
            cx.forEach(function (c, n) {
                c.addEventListener('input', function () { c.value = c.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 1); if (c.value && cx[n + 1]) cx[n + 1].focus(); pintar(); });
                c.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !c.value && cx[n - 1]) cx[n - 1].focus(); });
            });
            function pintar() { res.textContent = ''; cx.forEach(function (c) { var v = c.value.toUpperCase(); if (!v) return; var ch = h('span', 'nato-chip'); ch.appendChild(h('span', 'nato-n', v)); ch.appendChild(h('span', 'nato-word', NATO[v] || v)); res.appendChild(ch); }); }
            s.appendChild(pa); return s;
        },
        anotacoes: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Anotações', 'Anotações'));
            var ha = h('div', 'notes-head-actions');
            ha.appendChild(bt('Modo suporte', 'life-buoy', 'btn--outline', function () { toast('No portal real troca os campos para "Dados do agente".'); }));
            ha.appendChild(bt('Fixar no site', 'pin', 'btn--primary', function () { toast('No portal real o bloco de notas fica fixo na tela.'); }));
            ha.appendChild(bt('Abrir janela flutuante', 'arrow-up-right', 'btn--outline', janela, 'janela')); s.appendChild(ha);
            var wr = h('div', 'ws-wrap'), bar = h('div', 'ws-bar'), wt = h('button', 'ws-tab', 'Passageiro 1'); wt.type = 'button'; wt.setAttribute('aria-pressed', 'true'); bar.appendChild(wt); wr.appendChild(bar); s.appendChild(wr);
            var g = h('div', 'notes-grid'), c1 = h('section', 'notes-card'), t1 = h('h3', 'notes-title'); t1.appendChild(ic('user-round')); t1.appendChild(h('span', null, 'Dados do cliente')); c1.appendChild(t1);
            ['Nome', 'E-mail', 'CPF', 'Telefone'].forEach(function (n) {
                var f = h('div', 'notes-field'), l = h('label', null, n), r = h('div', 'notes-field-row'), i = h('input', 'login-input'); i.type = 'text'; i.autocomplete = 'off'; i.placeholder = 'Dado inventado'; var b = h('button', 'notes-icon-btn'); b.type = 'button'; b.setAttribute('aria-label', 'Copiar ' + n); b.appendChild(ic('copy')); b.addEventListener('click', function () { toast('Copiado (de mentirinha).'); });
                r.appendChild(i); r.appendChild(b); f.appendChild(l); f.appendChild(r); c1.appendChild(f);
            });
            var c2 = h('section', 'notes-card'), t2 = h('h3', 'notes-title'); t2.appendChild(ic('notebook-pen')); t2.appendChild(h('span', null, 'Bloco de notas')); c2.appendChild(t2);
            var ta = h('textarea', 'login-input'); ta.id = 'rsNota'; ta.rows = 7; ta.placeholder = 'Escreva a anotação do atendimento (texto inventado)'; ta.setAttribute('aria-label', 'Bloco de notas');
            ta.addEventListener('input', function () { if (ta.value.trim().length >= 3) feito('anotar'); }); c2.appendChild(ta);
            g.appendChild(c1); g.appendChild(c2); s.appendChild(g);
            s.appendChild(calc()); s.appendChild(calend()); s.appendChild(alarme()); return s;
        },
        feedback: function () {
            var s = h('section', 'panel'); s.appendChild(cabeca('Feedback e Avisos', 'Feedback e Avisos'));
            var ss = h('div', 'subsection'), sh = h('h3', 'subhead'); sh.appendChild(ic('bell')); sh.appendChild(h('span', null, 'Avisos atuais')); ss.appendChild(sh);
            var av = cartao('notice', 'megaphone', 'Aviso de exemplo', 'Os avisos da gerência aparecem aqui. Este é só um exemplo do treino.'); ss.appendChild(av); s.appendChild(ss);
            var s2 = h('div', 'subsection'), sh2 = h('h3', 'subhead'); sh2.appendChild(ic('lightbulb')); sh2.appendChild(h('span', null, 'Compartilhe uma ideia')); s2.appendChild(sh2);
            var ci = cartao('share', 'message-circle', 'Mande sua ideia', 'Tem uma sugestão para o portal ou para o atendimento? Escreva aqui (no treino nada é enviado).');
            var ta = h('textarea', 'login-input'); ta.rows = 3; ta.setAttribute('aria-label', 'Sua ideia'); ta.placeholder = 'Escreva uma ideia'; ci.appendChild(ta);
            ci.appendChild(acoes(bt('Enviar ideia', 'send', 'btn--primary', function () { if (ta.value.trim().length < 3) { toast('Escreva a ideia primeiro.'); return; } toast('Ideia "enviada" (de mentirinha).'); ta.value = ''; feito('ideia'); }, 'ideia')));
            s2.appendChild(ci); s.appendChild(s2); return s;
        }
    };

    /* ---------- ferramentas das anotações ---------- */
    function conta(e) {
        var t = e.replace(/\s/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.'); if (!/^[0-9+\-*/().]+$/.test(t)) return null; var i = 0;
        function exp() { var v = termo(); while (t[i] === '+' || t[i] === '-') { var o = t[i++], w = termo(); v = o === '+' ? v + w : v - w; } return v; }
        function termo() { var v = fat(); while (t[i] === '*' || t[i] === '/') { var o = t[i++], w = fat(); v = o === '*' ? v * w : v / w; } return v; }
        function fat() { if (t[i] === '-') { i++; return -fat(); } if (t[i] === '(') { i++; var v = exp(); i++; return v; } var m = /^[0-9]*\.?[0-9]+/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); }
        try { var r = exp(); return i === t.length && isFinite(r) ? r : null; } catch (x) { return null; }
    }
    function calc() {
        var card = h('section', 'notes-card ft-card'), t = h('h3', 'notes-title'); t.appendChild(ic('calculator')); t.appendChild(h('span', null, 'Calculadora e calendário')); card.appendChild(t);
        var gr = h('div', 'ft-grid'), bl = h('div', 'ft-bloco'), c = h('div', 'ft-calc'), tela = h('input', 'login-input ft-calc-tela'); tela.type = 'text'; tela.placeholder = '0'; tela.setAttribute('aria-label', 'Conta'); tela.autocomplete = 'off';
        var res = h('output', 'ft-calc-res'); c.appendChild(tela); c.appendChild(res);
        function mostrar() { var r = conta(tela.value); res.textContent = r == null || !tela.value ? '' : '= ' + String(Math.round(r * 1e8) / 1e8).replace('.', ','); }
        tela.addEventListener('input', mostrar);
        var tg = h('div', 'ft-calc-teclas');
        [['C'], ['('], [')'], ['÷'], ['7'], ['8'], ['9'], ['×'], ['4'], ['5'], ['6'], ['−'], ['1'], ['2'], ['3'], ['+'], ['0'], [','], ['DEL']].forEach(function (k) {
            var b = h('button', 'ft-tecla' + (/[÷×−+]/.test(k[0]) ? ' is-op' : (k[0] === 'C' || k[0] === 'DEL' ? ' is-ctl' : '')), k[0] === 'DEL' ? '' : k[0]); b.type = 'button';
            if (k[0] === 'DEL') { b.setAttribute('aria-label', 'Apagar o último'); b.appendChild(ic('delete')); }
            b.setAttribute('data-act', 'calculadora');
            b.addEventListener('click', function () { if (k[0] === 'C') tela.value = ''; else if (k[0] === 'DEL') tela.value = tela.value.slice(0, -1); else tela.value += k[0]; mostrar(); feito('calculadora'); }); tg.appendChild(b);
        });
        var eq = h('button', 'ft-tecla is-igual', '='); eq.type = 'button'; eq.setAttribute('aria-label', 'Calcular'); eq.setAttribute('data-act', 'calculadora'); eq.addEventListener('click', function () { mostrar(); feito('calculadora'); }); tg.appendChild(eq);
        c.appendChild(tg); bl.appendChild(c); gr.appendChild(bl); card.appendChild(gr); card.setAttribute('data-calc', '1'); return card;
    }
    function calend() {
        var card = h('section', 'notes-card ft-card'), t = h('h3', 'notes-title'); t.appendChild(ic('calendar-days')); t.appendChild(h('span', null, 'Calendário')); card.appendChild(t);
        var hoje = new Date(), vis = new Date(hoje.getFullYear(), hoje.getMonth(), 1), sel = null, raiz2 = h('div', 'ft-cal'), topo = h('div', 'ft-cal-topo'), tit = h('strong', 'ft-cal-tit'), grade = h('div', 'ft-cal-grade'), info = h('p', 'ft-cal-info');
        var MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        function nav(icone, rot, passo) { var b = h('button', 'btn btn--ghost btn--sm'); b.type = 'button'; b.setAttribute('aria-label', rot); b.appendChild(ic(icone, 'ic--sm')); b.addEventListener('click', function () { vis = new Date(vis.getFullYear(), vis.getMonth() + passo, 1); desenhar(); }); return b; }
        topo.appendChild(nav('chevron-left', 'Mês anterior', -1)); topo.appendChild(tit); topo.appendChild(nav('chevron-right', 'Próximo mês', 1));
        function desenhar() {
            tit.textContent = MES[vis.getMonth()] + ' de ' + vis.getFullYear(); grade.textContent = '';
            SEM.forEach(function (n) { grade.appendChild(h('span', 'ft-cal-sem', n)); });
            var ini = new Date(vis.getFullYear(), vis.getMonth(), 1 - vis.getDay());
            for (var i = 0; i < 42; i++) {
                (function (dt) {
                    var b = h('button', 'ft-cal-dia' + (dt.getMonth() !== vis.getMonth() ? ' is-fora' : '') + (dt.getDay() === 0 || dt.getDay() === 6 ? ' is-fds' : '') + (dt.toDateString() === hoje.toDateString() ? ' is-hoje' : '') + (sel && dt.toDateString() === sel.toDateString() ? ' is-sel' : ''), String(dt.getDate()));
                    b.type = 'button'; b.setAttribute('data-act', 'calendario');
                    b.addEventListener('click', function () { sel = dt; info.textContent = SEM[dt.getDay()] + ', ' + dt.getDate() + ' de ' + MES[dt.getMonth()] + ' de ' + dt.getFullYear(); desenhar(); feito('calendario'); }); grade.appendChild(b);
                })(new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + i));
            }
        }
        desenhar(); raiz2.appendChild(topo); raiz2.appendChild(grade); raiz2.appendChild(info); card.appendChild(raiz2); return card;
    }
    function alarme() {
        var card = h('section', 'notes-card cr-card'), t = h('h3', 'notes-title'); t.appendChild(ic('alarm-clock')); t.appendChild(h('span', null, 'Cronômetro e alarme')); card.appendChild(t);
        card.appendChild(h('p', 'cr-ajuda', 'Escolha em quantos minutos o alarme deve avisar. No portal real ele toca e aparece na janela flutuante.'));
        var f = h('form', 'cr-form'), g = h('div', 'cr-grupo'), l = h('label', null, 'Minutos'), n = h('input', 'login-input cr-num'); n.type = 'number'; n.min = '1'; n.value = '5'; n.id = 'rsMin'; l.htmlFor = 'rsMin'; g.appendChild(l); g.appendChild(n);
        var pre = h('div', 'cr-pre'); [['1 min', 1], ['5 min', 5], ['10 min', 10], ['15 min', 15]].forEach(function (x) { var c = h('button', 'cr-chip', x[0]); c.type = 'button'; c.addEventListener('click', function () { n.value = x[1]; }); pre.appendChild(c); }); g.appendChild(pre); f.appendChild(g);
        var go = h('button', 'btn btn--primary btn--sm cr-go'); go.type = 'submit'; go.setAttribute('data-act', 'alarme'); go.appendChild(ic('alarm-clock', 'ic--sm')); go.appendChild(h('span', null, 'Iniciar')); f.appendChild(go); card.appendChild(f);
        var ul = h('ul', 'cr-lista'), vz = h('p', 'cr-vazio', 'Nenhum alarme ativo.'); card.appendChild(ul); card.appendChild(vz);
        f.addEventListener('submit', function (e) { e.preventDefault(); var m = parseInt(n.value, 10); if (!(m > 0)) { toast('Escreva os minutos.'); return; } var li = h('li', null, 'Alarme de treino: ' + m + ' min (não vai tocar)'); ul.appendChild(li); vz.hidden = true; feito('alarme'); });
        return card;
    }
    function janela() {
        var j = raiz.querySelector('.rs-janela'); if (j) j.remove();
        j = h('div', 'card rs-janela'); j.setAttribute('role', 'dialog'); j.setAttribute('aria-label', 'Janela flutuante (exemplo)');
        var hd = h('div', 'card-head'), i = h('span', 'card-icon'); i.appendChild(ic('notebook-pen')); hd.appendChild(i); hd.appendChild(h('h3', null, 'Janela flutuante')); j.appendChild(hd);
        j.appendChild(h('p', 'card-text', 'No portal real ela fica sempre à frente dos outros sistemas, com as suas anotações.'));
        j.appendChild(acoes(bt('Fechar', 'x', 'btn--outline', function () { j.remove(); }))); raiz.appendChild(j); feito('janela');
    }

    /* ---------- cabeçalho, hero e abas (iguais ao portal) ---------- */
    function limpar(n) {
        n.removeAttribute('id'); n.removeAttribute('aria-labelledby');
        [].slice.call(n.attributes).forEach(function (a) { if (/^data-/.test(a.name)) n.removeAttribute(a.name); });
        if (n.tagName && n.tagName.toLowerCase() === 'a') n.removeAttribute('href');
        if (n.tagName && /^(svg|use|g|path|lineargradient|stop|defs)$/i.test(n.tagName)) { var i = n.getAttribute && n.getAttribute('id'); if (i) n.setAttribute('id', i); }
        [].forEach.call(n.children, limpar);
    }
    function montarTopo() {
        var hd = h('header', 'site-header'), ct = h('div', 'container header-inner'), br = h('a', 'brand'); br.tabIndex = 0; br.setAttribute('role', 'link');
        var bm = h('span'); bm.innerHTML = '<svg class="brand-mark" aria-hidden="true" focusable="false"><use href="#brand-mark"/></svg>'; br.appendChild(bm.firstChild);
        var bx = h('span', 'brand-text'); bx.appendChild(h('span', 'brand-name', 'Suporte Lua')); bx.appendChild(h('span', 'brand-sub', 'Portal simulado')); br.appendChild(bx);
        br.addEventListener('click', function () { mostrar(''); }); ct.appendChild(br);
        var bu = h('div', 'search'); bu.appendChild(ic('search', 'search-icon')); busca = h('input', 'search-input'); busca.type = 'search'; busca.id = 'rsBusca'; busca.placeholder = 'Buscar no portal…'; busca.setAttribute('aria-label', 'Buscar no portal'); busca.autocomplete = 'off';
        bu.appendChild(busca); ct.appendChild(bu); hd.appendChild(ct); return hd;
    }
    function montarHero() {
        var src = d.querySelector('section.hero:not([aria-hidden])') || d.querySelector('.hero:not([aria-hidden])'), hero;
        if (src) { hero = src.cloneNode(true); limpar(hero); hero.hidden = false; hero.removeAttribute('hidden'); [].forEach.call(hero.querySelectorAll('[hidden]'), function (x) { if (!x.querySelector('.clock-time')) x.hidden = true; }); }
        else { hero = h('section', 'hero'); var c = h('div', 'container'); c.appendChild(h('h1', null, 'Portal Suporte Lua')); hero.appendChild(c); }
        var us = hero.querySelector('.hero-user'); if (us) { us.textContent = ''; us.hidden = false; us.appendChild(bt('Entrar ou criar conta', 'log-in', 'btn--primary', function () { toast('No simulador não existe conta: você já está treinando.'); })); }
        [].forEach.call(hero.querySelectorAll('a, button'), function (x) { if (!x.closest('.hero-user')) x.addEventListener('click', function (e) { e.preventDefault(); }); });
        return hero;
    }
    function tique() {
        if (!raiz) return; var agora = new Date(), els = raiz.querySelectorAll('.clock-time');
        function f(tz) { try { return agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: tz }); } catch (e) { return agora.toLocaleTimeString('pt-BR'); } }
        if (els[0]) els[0].textContent = f('America/Sao_Paulo'); if (els[1]) els[1].textContent = f('America/Chicago');
        var dt = raiz.querySelector('.clock-date'); if (dt) dt.textContent = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    }
    function montarDock() {
        var w = h('section', 'dock-wrap'), c = h('div', 'container'); dockEl = h('nav', 'dock'); dockEl.setAttribute('role', 'tablist'); dockEl.setAttribute('aria-label', 'Áreas do portal');
        ORDEM.forEach(function (k) {
            if (!DOCK[k]) return; var b = h('button', 'dock-tile'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.setAttribute('data-aba', k);
            var i = h('span', 'dock-icon'); i.appendChild(ic(DOCK[k][0])); b.appendChild(i); b.appendChild(h('span', 'dock-label', DOCK[k][1])); if (CONTAGEM[k]) b.appendChild(h('span', 'dock-count', CONTAGEM[k]));
            b.addEventListener('click', function () { mostrar(k); if (M.some(function (x) { return x[0] === 'nav_' + k; })) feito('nav_' + k); }); dockEl.appendChild(b);
        });
        c.appendChild(dockEl); w.appendChild(c); return w;
    }

    function mostrar(k) {
        aba = k || ''; [].forEach.call(dockEl.querySelectorAll('.dock-tile'), function (b) { var on = b.getAttribute('data-aba') === aba; b.setAttribute('aria-selected', String(on)); b.classList.toggle('is-active', on); });
        corpo.textContent = ''; var j = raiz.querySelector('.rs-janela'); if (j) j.remove();
        if (aba && PAINEL[aba]) { var p = PAINEL[aba](); p.classList.add('is-active'); p.setAttribute('role', 'tabpanel'); corpo.appendChild(p); }
        else corpo.appendChild(dica('info', 'Escolha uma área no menu acima para começar o treino.'));
        if (aba) corpo.scrollIntoView({ block: 'start' });
        busca.value = ''; guia();
    }
    /* busca global: acha os itens de todas as abas e mostra como resultados clicáveis */
    var INDICE = null;
    function indice() {
        if (INDICE) return INDICE; INDICE = [];
        ['sistemas', 'forms', 'slides', 'telefones', 'scripts'].forEach(function (k) {
            var p = PAINEL[k](); [].forEach.call(p.querySelectorAll('.rs-item'), function (x) {
                var tt = x.querySelector('h3, h4, .name-cell, .td-name'); INDICE.push({ aba: k, titulo: tt ? tt.textContent.trim() : '', texto: x.textContent.replace(/\s+/g, ' ').trim() });
            });
        });
        return INDICE;
    }
    function filtrar() {
        var q = R.norm(busca.value.trim()), antigo = corpo.querySelector('.rs-resultados'); if (antigo) antigo.remove();
        [].forEach.call(corpo.children, function (x) { x.hidden = q.length >= 2; });
        if (q.length < 2) return;
        var ac = indice().filter(function (x) { return R.norm(x.texto).indexOf(q) >= 0; }), s = h('section', 'panel is-active rs-resultados');
        s.appendChild(cabeca('Busca', 'Resultados da busca', ac.length === 1 ? 'resultado' : 'resultados', ac.length));
        if (!ac.length) s.appendChild(dica('search', 'Nada encontrado para "' + busca.value.trim() + '". Tente outra palavra.'));
        else { var g = h('div', 'grid'); ac.forEach(function (x) { var c = cartao('system', DOCK[x.aba][0], x.titulo, DOCK[x.aba][1]); c.appendChild(acoes(btDepois('Abrir aba', 'arrow-up-right', 'btn--outline', function () { busca.value = ''; mostrar(x.aba); }))); g.appendChild(c); }); s.appendChild(g); }
        corpo.appendChild(s); s.scrollIntoView({ block: 'start' }); feito('busca');
    }

    function montar() {
        raiz = h('div', 'rs-sim'); raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-label', 'Portal simulado de treino'); raiz.hidden = true;
        var fx = h('div', 'maint-banner rs-faixa'), fi = h('div', 'container maint-inner'), mi = h('span', 'maint-icon'); mi.appendChild(ic('triangle-alert')); fi.appendChild(mi);
        var p = h('p'); p.appendChild(h('strong', null, 'Portal simulado. ')); p.appendChild(h('span', null, 'Treino sem risco: nada aqui é real, não salva dados e não vale carimbo.')); fi.appendChild(p);
        fi.appendChild(bt('Sair do simulador', 'log-out', 'btn--outline', fechar)); fx.appendChild(fi); raiz.appendChild(fx);
        raiz.appendChild(montarTopo()); raiz.appendChild(montarHero()); raiz.appendChild(montarDock());
        corpo = h('main', 'container panels rs-corpo'); raiz.appendChild(corpo);
        busca.addEventListener('input', filtrar);
        var g = h('div', 'rs-guia'); g.setAttribute('role', 'region'); g.setAttribute('aria-label', 'Guia do treino'); g.appendChild(R.avatar(54));
        var tx = h('div', 'rs-guia-tx'); guiaPos = h('small'); guiaTx = h('p'); guiaTx.setAttribute('aria-live', 'polite'); tx.appendChild(guiaPos); tx.appendChild(guiaTx); g.appendChild(tx);
        var bs = h('div', 'rs-guia-bts');
        bs.appendChild(bt('Pular', 'arrow-right', 'btn--outline', function () { var m = proxima(); if (!m) return; var i = M.indexOf(m), n = M.slice(i + 1).filter(function (x) { return !R.progresso().sim[x[0]]; })[0]; foco = n ? n[0] : null; guia(); }));
        bs.appendChild(bt('Perguntar ao robô', 'message-circle', 'btn--primary', function () { R.abrir(); })); g.appendChild(bs); raiz.appendChild(g);
        raiz.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !R.ativo()) fechar(); if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) { e.preventDefault(); busca.focus(); } });
        /* o simulador é uma ilha: nenhum clique, tecla ou campo daqui chega nos atalhos do portal de verdade */
        ['click', 'dblclick', 'keydown', 'keyup', 'input', 'change', 'submit', 'focusin'].forEach(function (ev) { raiz.addEventListener(ev, function (e) { e.stopPropagation(); }); });
        d.body.appendChild(raiz);
    }
    function ajustar() { var f = raiz && raiz.querySelector('.rs-faixa'); if (f) raiz.style.setProperty('--rs-fx', f.offsetHeight + 'px'); }
    window.addEventListener('resize', ajustar);
    function abrir(chave) {
        if (!raiz) montar(); anterior = d.activeElement; foco = chave || null; var m = chave && M.filter(function (x) { return x[0] === chave; })[0];
        raiz.hidden = false; d.documentElement.classList.add('rs-aberto'); ajustar(); mostrar(m && m[1] ? m[1] : ''); tique(); if (!relogio) relogio = setInterval(tique, 1000);
        setTimeout(function () { var b = raiz.querySelector('.rs-faixa .btn'); if (b) b.focus({ preventScroll: true }); }, 30);
        if (!introDita) { introDita = true; R.dizer('Cheguei no portal de mentirinha. Siga as dicas lá embaixo; quando quiser conversar, é só tocar em "Perguntar ao robô".'); }
    }
    function fechar() { if (!raiz) return; raiz.hidden = true; d.documentElement.classList.remove('rs-aberto'); if (relogio) { clearInterval(relogio); relogio = null; } if (alvoAtual) alvoAtual.classList.remove('rs-alvo'); if (anterior && anterior.focus) anterior.focus({ preventScroll: true }); }

    window.RoboSimulador = { abrir: abrir, fechar: fechar, total: M.length, missoes: M.map(function (m) { return m[0]; }) };
})();
