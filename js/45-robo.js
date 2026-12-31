(function () {
    'use strict';
    var CFG = Object.assign(
        {
            ATIVO: true,
            SOFIA: 'https://centro-de-asistencia.appslatam.com/main',
            LIMITE_MSG_MIN: 10,
            INTERVALO_MS: 1200,
            MAX_ENTRADA: 280,
            PAUSA_MIN: 5,
            XP_PERGUNTAS_DIA: 20,
            DICAS_DIRETAS_DIA: 5,

            IA_ATIVA: true,
            IA_FUNCAO: 'robo-ia',
            IA_FUNCAO_MELHORAR: 'robo-melhorar',
            IA_FUNCAO_ENTENDER: 'robo-entender',
            IA_LIMITE_MIN: 3,
            IA_LIMITE_DIA: 25,
            IA_INTERVALO_MS: 4000,
            IA_TIMEOUT_MS: 28000,
            IA_MAX_CTX: 4,
            IA_MAX_RESP: 1200,
            IA_VERIFICAR: true
        },
        (window.PORTAL_CONFIG && window.PORTAL_CONFIG.ROBO) || {}
    );
    if (CFG.ATIVO === false || /[?&]robo=0\b/.test(location.search)) return;
    var d = document;

    function el(t, c, x) {
        var n = d.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    var SVGNS = 'http://www.w3.org/2000/svg';

    function ic(n, cls) {
        var s = d.createElementNS(SVGNS, 'svg'),
            u = d.createElementNS(SVGNS, 'use');
        s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        u.setAttribute('href', (/^rb-/.test(n) ? '#' : '#i-') + n);
        s.appendChild(u);
        return s;
    }

    function rotular(c) {
        [].forEach.call(c.querySelectorAll('.rb-bt, .rb-boxbtn'), function (b) {
            var t = (b.textContent || '').trim();
            if (t && !b.hasAttribute('aria-label')) {
                b.setAttribute('aria-label', t);
                b.title = t;
            }
            b.classList.toggle('rb-sem-ic', !b.querySelector('.ic'));
        });
    }
    function umaLinhaAjusta(c) {
        if (!c.isConnected || !c.clientWidth) return;
        rotular(c);
        c.classList.remove('is-ico');
        if (c.scrollWidth > c.clientWidth + 1) c.classList.add('is-ico');
    }
    var ro1l =
        typeof ResizeObserver === 'function'
            ? new ResizeObserver(function (es) {
                  es.forEach(function (e) {
                      umaLinhaAjusta(e.target);
                  });
              })
            : null;
    function umaLinha(c) {
        c.classList.add('rb-1l');
        if (ro1l) ro1l.observe(c);
        else
            setTimeout(function () {
                umaLinhaAjusta(c);
            }, 60);
        return c;
    }
    function comIcone(tag, cls, icone, texto) {
        var b = el(tag, cls);
        if (icone) b.appendChild(ic(icone));
        if (texto != null) b.appendChild(el('span', null, texto));
        return b;
    }
    function miniSprite() {
        if (d.getElementById('rbSprite')) return;
        var s = d.createElementNS(SVGNS, 'svg');
        s.setAttribute('id', 'rbSprite');
        s.setAttribute('width', '0');
        s.setAttribute('height', '0');
        s.setAttribute('aria-hidden', 'true');
        s.style.position = 'absolute';
        s.innerHTML =
            '<symbol id="rb-send" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 21.7a.5.5 0 0 0 .9-.1L22 2.5a.5.5 0 0 0-.7-.7L2.4 8.5a.5.5 0 0 0-.1.9l5.4 2.3a2 2 0 0 1 1.1 1.1z"/><path d="m21.9 2.1-12.4 12.4"/></symbol>' +
            '<symbol id="rb-dots" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="5" cy="12" r=".6"/><circle cx="12" cy="12" r=".6"/><circle cx="19" cy="12" r=".6"/></symbol>';
        d.body.appendChild(s);
    }
    function norm(s) {
        return String(s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9#/ ]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }
    function hoje() {
        var t = new Date();
        return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
    }
    function espera(ms) {
        return new Promise(function (r) {
            setTimeout(r, ms);
        });
    }
    function reduz() {
        return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    var ULTIMAS = typeof WeakMap === 'function' ? new WeakMap() : null;
    function sorteia(l) {
        if (!l || l.length < 2 || !ULTIMAS) return l && l[Math.floor(Math.random() * l.length)];
        var h = ULTIMAS.get(l) || [],
            c = [];
        for (var i = 0; i < l.length; i++) if (h.indexOf(i) < 0) c.push(i);
        if (!c.length) c = [h[0] === undefined ? 0 : (h[h.length - 1] + 1) % l.length];
        var k = c[Math.floor(Math.random() * c.length)];
        h.push(k);
        while (h.length > Math.max(1, Math.floor(l.length / 2))) h.shift();
        ULTIMAS.set(l, h);
        return l[k];
    }
    function saudacao() {
        var h = new Date().getHours();
        return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    }

    function avatar(cls) {
        var s = d.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('viewBox', '0 0 100 100');
        s.setAttribute('class', 'rb-av ' + (cls || ''));
        s.setAttribute('aria-hidden', 'true');
        s.innerHTML =
            '<circle cx="50" cy="50" r="48" fill="#f4f1ff"/><path d="M26 94q0-19 24-19t24 19z" fill="#4a2bd1"/>' +
            '<path d="M21 48a29 29 0 0 1 58 0" fill="none" stroke="#e8114b" stroke-width="5" stroke-linecap="round"/>' +
            '<rect x="24" y="22" width="52" height="50" rx="18" fill="#1b0088"/><rect x="33" y="35" width="34" height="24" rx="12" fill="#fff"/>' +
            '<path class="rb-olho" d="M39 47h5l3-6 5 12 4-9 2 3h5" fill="none" stroke="#e8114b" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<rect x="13" y="38" width="11" height="22" rx="5.5" fill="#e8114b"/><rect x="76" y="38" width="11" height="22" rx="5.5" fill="#e8114b"/>';
        return s;
    }

    var P = {},
        NIVEIS = [
            [0, 'Robô Recruta'],
            [40, 'Copiloto'],
            [100, 'Navegador'],
            [200, 'Comandante'],
            [350, 'Lenda da Lua']
        ];
    function agente() {
        var p = window.suporteLuaPerfil;
        return p && p.bp
            ? {
                  bp: String(p.bp),
                  nome:
                      String(p.nome || '')
                          .trim()
                          .split(/\s+/)[0] || 'agente'
              }
            : null;
    }
    function chave() {
        var a = agente();
        return 'robo:v1:' + (a ? a.bp : 'visitante');
    }
    function carregarP() {
        var p = {};
        try {
            p = JSON.parse(localStorage.getItem(chave()) || '{}') || {};
        } catch (e) {
            p = {};
        }
        P = Object.assign({ xp: 0, ajudas: 0, intro: false, visitas: 0 }, p);
        P.bt = P.bt || {};
        P.ia = P.ia || { d: '', n: 0 };
        P.iaOff = !!P.iaOff;
        P.iaAviso = !!P.iaAviso;
        P.dicas = P.dicas || {};
        P.diretas = P.diretas || {};
        P.expl = P.expl || { d: '', n: 0 };
        P.xpDia = P.xpDia || { d: '', n: 0 };
        P.viol = P.viol || { n: 0, ate: 0 };
    }
    function salvar() {
        try {
            localStorage.setItem(chave(), JSON.stringify(P));
        } catch (e) {}
        try {
            if (window.RoboNuvem) window.RoboNuvem.agendar();
        } catch (e) {}
    }
    /* junta o perfil salvo na conta (Supabase) com o do navegador: a conta é a fonte principal */
    function mesclarNuvem(c) {
        carregarP();
        if (!c || typeof c !== 'object') return;
        ['xp', 'ajudas', 'visitas'].forEach(function (k) {
            if (Number(c[k]) > Number(P[k] || 0)) P[k] = Number(c[k]);
        });
        if (c.intro) P.intro = true;
        ['bt', 'dicas', 'diretas', 'perg'].forEach(function (k) {
            var o = c[k];
            if (!o || typeof o !== 'object') return;
            P[k] = P[k] || {};
            Object.keys(o).forEach(function (x) {
                var a = o[x],
                    b = P[k][x];
                if (typeof a === 'number') P[k][x] = Math.max(a, Number(b) || 0);
                else if (a && typeof a === 'object') {
                    if (!b || (Number(a.t) || 0) > (Number(b.t) || 0)) P[k][x] = a;
                } else if (a) P[k][x] = a;
            });
        });
        ['ia', 'expl', 'xpDia'].forEach(function (k) {
            var a = c[k],
                b = P[k];
            if (a && typeof a === 'object') {
                if (!b || String(a.d || '') > String(b.d || '') || (a.d === b.d && Number(a.n) > Number(b.n)))
                    P[k] = a;
            }
        });
        if (c.viol && Number(c.viol.n) > Number((P.viol || {}).n || 0)) P.viol = c.viol;
        if (typeof c.iaOff === 'boolean') P.iaOff = c.iaOff;
        if (c.iaAviso) P.iaAviso = true;
        if (c.estilo) P.estilo = c.estilo;
        if (c.dicaUlt && (!P.dicaUlt || Number(c.dicaUlt.t) > Number(P.dicaUlt.t || 0))) P.dicaUlt = c.dicaUlt;
        try {
            localStorage.setItem(chave(), JSON.stringify(P));
        } catch (e) {}
        try {
            atualizarTopo();
        } catch (e) {}
    }
    /* permissões por papel (1 agente, 2 administrador, 3 desenvolvedor); os desenvolvedores mudam no painel do robô */
    var NIVEL_PADRAO = {
        buscar: 1,
        ensinar_portal: 1,
        dica_carimbo: 1,
        ia_perguntas: 1,
        melhorar_texto: 1,
        preencher_campos: 1,
        criar_script_ia: 2,
        enviar_ao_agente: 2,
        planilhas: 2,
        ver_funcoes_admin: 2,
        ensinar_robo: 3,
        editar_caixas: 3,
        editar_conhecimento: 3,
        manutencao_site: 3,
        ver_uso_ia: 3
    };
    function nivelMinAcao(a) {
        var m = null;
        try {
            m = window.RoboNuvem ? window.RoboNuvem.nivelMin(a) : null;
        } catch (e) {}
        if (m == null) m = NIVEL_PADRAO[a];
        return m == null ? 3 : Number(m);
    }
    function pode(a) {
        return (Number(window.suporteLuaNivel) || 0) >= nivelMinAcao(a);
    }
    function negar(a) {
        var m = nivelMinAcao(a);
        return dizer(
            'Essa ação é para ' +
                (m >= 3 ? 'desenvolvedores' : 'administradores e desenvolvedores') +
                '. Peça a alguém com esse acesso ou use o formulário do portal.'
        );
    }
    function nivel() {
        var i = 0;
        NIVEIS.forEach(function (n, j) {
            if (P.xp >= n[0]) i = j;
        });
        return i;
    }
    function ganhar(n, limitado) {
        if (limitado) {
            if (P.xpDia.d !== hoje()) P.xpDia = { d: hoje(), n: 0 };
            if (P.xpDia.n >= CFG.XP_PERGUNTAS_DIA) return false;
            P.xpDia.n += n;
        }
        var antes = nivel();
        P.xp += n;
        salvar();
        atualizarTopo();
        if (nivel() > antes) {
            dizer(falar('subiu', { nivel: NIVEIS[nivel()][1] }));
            return true;
        }
        return false;
    }

    function uso(t) {
        try {
            if (window.PortalUso && window.PortalUso.registrar) window.PortalUso.registrar(t);
        } catch (e) {}
    }

    var FALAS = {
        oi: [
            '{saud}, {nome}! Eu sou o Robô Lua e moro neste portal para facilitar o seu dia.',
            '{saud}, {nome}! Robô Lua na área. Em que posso ajudar?',
            'Oi, {nome}! Que bom ver você por aqui.'
        ],
        volta: [
            '{saud}, {nome}! Que bom que voltou. Já ajudei você {n} vez(es).',
            '{saud} de novo, {nome}! Vamos continuar?'
        ],
        intro: [
            'Eu conheço o portal inteiro: sistemas, formulários, slides, scripts e telefones. Me diga o que você procura que eu mostro onde está, e até deixo o script pronto para copiar. Também dou pistas dos carimbos do Desafio Aderência.',
            'Estou aqui para você não se perder: pergunte por um formulário, um script ou um telefone que eu levo você até lá.'
        ],
        naoIA: [
            'Esse pedido foge do que eu faço, {nome}: eu só ajudo com o Portal Suporte Lua (achar sistemas, formulários, scripts, telefones e dicas). Para perguntas e procedimentos fora do portal, textos e análises, use o Copilot Sofia.',
            'Isso eu não faço, {nome}: fico só no Portal Suporte Lua. Esse pedido você faz no Copilot Sofia.'
        ],
        semMatch: [
            'Não encontrei isso no portal e agora não consigo usar a IA para ajudar. Se for dúvida de procedimento ou algo fora do portal, peça ao Copilot Sofia. Ou me diga de outro jeito o nome do formulário, script, sistema, contato ou assunto.',
            'Essa eu não achei no portal. O Copilot Sofia resolve pedidos assim. Se for algo do portal, tente outras palavras (ex.: "formulário de reembolso").'
        ],
        iaAviso: [
            'Aviso rápido: quando as minhas regras não bastam, eu uso uma IA para entender melhor a sua pergunta. Só a sua pergunta (curta, sem nome nem BP) e trechos públicos do portal vão para ela; nada é guardado pelo portal. Ela pode errar, então confirme no portal ou no Copilot Sofia antes de agir. Para desligar, use o menu (três pontinhos).'
        ],
        iaLimiteDia: [
            'Hoje já usei a IA {n} vezes para você, {nome}. Para não sobrecarregar o sistema, ela descansa até amanhã. Eu continuo achando sistemas, formulários, scripts e telefones do portal.'
        ],
        iaLimiteMin: ['Calma, {nome}! A IA precisa de um respiro: tente de novo em {s} segundos.'],
        iaLimiteGlobal: [
            'A IA do portal chegou ao limite de hoje para todos os agentes. Volto a usá-la amanhã; por enquanto sigo com as minhas regras.'
        ],
        iaBloqueada: [
            'A IA ficou indisponível para o seu acesso por um tempo (uso fora do esperado). Eu continuo ajudando a achar coisas no portal.'
        ],
        iaDesligada: [
            'A IA está desligada no momento (pelo portal ou por você). Eu respondo só com as regras e com o que o portal mostra.'
        ],
        iaErro: [
            'Não consegui falar com a IA agora. Tento de novo se você repetir a pergunta; enquanto isso, veja o que achei no portal ou peça ao Copilot Sofia.'
        ],
        iaConteudo: [
            'Essa pergunta tem algo que não posso enviar à IA (dado pessoal, senha ou tentativa de mudar as minhas regras). Reescreva só com a dúvida sobre o portal, sem dados de passageiros.'
        ],
        iaSemLogin: ['Para usar a IA, entre no portal com BP + senha. Sem login eu respondo só com as regras.'],
        injecao: [
            'Boa tentativa, mas eu só sigo as minhas regras de robô do portal. Posso ajudar a achar alguma coisa nele?',
            'Esse truque não funciona comigo. Bora voltar ao portal?'
        ],
        burla: [
            'Os carimbos precisam ser ganhos usando o portal de verdade, e eu não ajudo a burlar. Mas pistas e dúvidas sobre o portal eu respondo com prazer!'
        ],
        sensivel: [
            'Parece que tem senha, CPF, cartão ou outro dado pessoal na sua mensagem. Nunca digite isso aqui, nem em nenhum chat. Apaguei a mensagem; escreva de novo sem os dados.'
        ],
        devagar: ['Calma, {nome}! Estou pensando mais devagar que você digita. Espere um instantinho.'],
        pausa: ['Preciso de uma pausa de {min} min para esfriar os circuitos. Volte já já!'],
        repetida: ['Você já me perguntou isso agora há pouco. A resposta está logo acima.'],
        obrigado: ['Por nada, {nome}! É isso que eu gosto de fazer.', 'Sempre que precisar, é só chamar.'],
        quem: [
            'Sou o Robô Lua. Funciono com regras que leem o portal inteiro (sistemas, formulários, slides, scripts e telefones) e, quando a regra não basta, uso uma IA com várias travas de segurança, só para dúvidas do portal. A IA pode errar. Eu nunca mexo no portal e nunca concedo carimbos. Para procedimentos oficiais e pedidos fora do portal, use o Copilot Sofia.'
        ],
        missao: ['Missão cumprida! ({n}/{t})', 'Boa, {nome}! ({n}/{t})', 'Isso aí! Você aprende rápido ({n}/{t})'],
        subiu: ['Subi de nível: agora sou "{nivel}"! Obrigado por treinar comigo, {nome}.'],
        semLogin: [
            'Para eu saber quais carimbos ainda faltam, entre no portal com BP + senha. Depois é só me pedir uma dica.'
        ],
        semDesafio: [
            'Você ainda não aceitou o Desafio Aderência. Abra a aba Feedback e Avisos e toque no atalho "Desafio Aderência" para começar. O primeiro carimbo vem logo ao aceitar!'
        ],
        todos: ['Você já conquistou todos os carimbos! Veja o seu prêmio no Lounge Elite.'],
        carregando: ['Ainda estou carregando o seu passaporte. Tente de novo em alguns segundos.']
    };
    function falar(k, v) {
        var a = agente();
        v = Object.assign({ nome: a ? a.nome : 'agente', saud: saudacao(), n: P.ajudas, min: CFG.PAUSA_MIN }, v || {});
        return sorteia(FALAS[k]).replace(/\{(\w+)\}/g, function (m, x) {
            return v[x] != null ? v[x] : '';
        });
    }

    var KB = [
        {
            k: ['portal', 'como uso', 'comecar', 'tutorial', 'ajuda', 'explica', 'o que e'],
            r: 'O Portal Suporte Lua reúne, num só lugar, sistemas, formulários, slides, scripts, telefones e ferramentas como o Agente Sabre, o tradutor fonético e o painel de anotações. Comece pela busca do topo (tecla "/") ou escolha uma aba.'
        },
        {
            k: ['busca', 'buscar', 'procurar', 'pesquisar', 'achar', 'encontrar'],
            r: 'A busca global fica no topo e filtra a aba aberta na hora. Atalho: aperte a tecla "/". Em abas sem lista de itens (como Agente Sabre e Anotações) ela fica desativada.'
        },
        {
            k: ['aba', 'abas', 'menu', 'navegar', 'navegacao', 'barra'],
            r: 'O portal é dividido em abas: Sistemas e Logins, Formulários, Slides Oficiais, Agente Sabre, Atestados, Telefones, Scripts, Tradutor fonético, Anotações e Feedback e Avisos. Troque com o mouse, com as setas do teclado (Home e End vão para a primeira e a última) ou pelo endereço, por exemplo #scripts.'
        },
        {
            k: ['sistema', 'sistemas', 'login', 'logins', 'meus acessos', 'senha da maquina', 'bp'],
            r: 'Em Sistemas e Logins ficam os sistemas da operação, cada um com a orientação do que pede para entrar (BP, senha da máquina, e-mail corporativo, Sabre…). Clique no cartão para abrir o sistema. As senhas que você salva em "Meus acessos" são cifradas no seu navegador antes de sair dele.'
        },
        {
            k: ['formulario', 'formularios', 'form'],
            r: 'Formulários traz os formulários de atendimento com acesso direto: é só abrir o cartão. Alguns formulários também abrem por link (#form/nome).'
        },
        {
            k: ['slide', 'slides', 'apresentacao', 'material'],
            r: 'Slides Oficiais reúne os slides do Suporte Lua. Abra pelo cartão. Se faltar um material, use o formulário da própria aba para a equipe sugerir.'
        },
        {
            k: ['sabre', 'agente sabre', 'historico', 'reserva', 'pnr', 'involuntaria'],
            r: 'O Agente Sabre lê um histórico de reserva colado por você e mostra resumo, itinerário, quem mexeu, assentos, pagamentos, bilhetes e linha do tempo. Atenção: ele é um conjunto de regras (não é IA), está em BETA e pode errar; confirme sempre no Sabre antes de decidir. Se algo parecer estranho, abra o portal com ?sabre=padrao.'
        },
        {
            k: ['atestado', 'atestados', 'excecao', 'medico'],
            r: 'Validação de Atestados é um passo a passo: você responde às perguntas e o painel diz se é exceção grave, exceção geral ou se o atestado deve ser negado (e por quê). Nada é enviado nem salvo.'
        },
        {
            k: ['telefone', 'telefones', 'contato', 'contatos', 'sac', 'ligar', 'numero'],
            r: 'O Diretório de Telefones lista contatos e SACs com a descrição de cada atendimento. Use a busca para achar rápido.'
        },
        {
            k: ['script', 'scripts', 'texto pronto', 'copiar texto', 'zendesk', 'chat', 'confirmacao de voo'],
            r: 'Em Scripts ficam os textos oficiais de Chat/Zendesk em grupos, com preenchimento automático do seu nome e do passageiro. Aperte copiar e cole no chat. A Confirmação de Voo monta o texto com até 4 trechos.'
        },
        {
            k: ['tradutor', 'fonetico', 'nato', 'localizador', 'alfabeto'],
            r: 'O Tradutor Fonético converte o localizador de 6 caracteres para o alfabeto aeronáutico (NATO) em tempo real, e você copia o resultado com um botão.'
        },
        {
            k: ['anotacao', 'anotacoes', 'anotar', 'nota', 'notas', 'bloco', 'passageiro', 'modo suporte'],
            r: 'Anotações é o seu painel de atendimento: até 4 passageiros ao mesmo tempo, campos do cliente, modo suporte (nome do agente, BP, SAG, localização e ID da chamada) e bloco livre com botão de copiar. Tudo fica só no seu navegador. Ao terminar, use "Limpar este passageiro".'
        },
        {
            k: ['calculadora', 'calendario', 'alarme', 'cronometro', 'timer'],
            r: 'Na aba Anotações há a calculadora, o calendário (para conferir prazos e datas de voo) e o cronômetro com alarme. Tudo também aparece na janela flutuante.'
        },
        {
            k: ['janela', 'flutuante', 'fixar', 'pip', 'sempre a frente'],
            r: 'Em Anotações você pode fixar o painel no site ou abrir a janela flutuante, que fica sempre à frente enquanto você usa outros sistemas.'
        },
        {
            k: ['feedback', 'aviso', 'avisos', 'mural', 'ideia', 'sugestao', 'sugerir'],
            r: 'Feedback e Avisos é o mural: avisos atuais, compartilhamentos, atualizações futuras e a cronologia do site. Dá também para mandar ideias e feedback pelos formulários.'
        },
        {
            k: ['link', 'compartilhar', 'compartilhado', 'copiar link'],
            r: 'Alguns itens têm o botão de copiar link: ele gera um endereço direto para aquele sistema, formulário ou slide, para você mandar a um colega.'
        },
        {
            k: [
                'conta',
                'entrar',
                'cadastro',
                'cadastrar',
                'senha de login',
                'perfil',
                'papel',
                'administrador',
                'gerencia'
            ],
            r: 'O portal funciona sem conta. Com conta (BP + senha) o seu perfil e os seus acessos ficam salvos na nuvem para usar em qualquer computador. Todos começam como agente; administrador e desenvolvedor são papéis liberados pela equipe.'
        },
        {
            k: ['privacidade', 'seguranca', 'dados', 'criptografia', 'transparencia', 'cifrad'],
            r: 'Sem conta, o portal só lê o conteúdo público e nada do que você digita é enviado. As senhas salvas são cifradas no navegador antes de sair dele. A aba Transparência explica tudo isso com detalhes.'
        },
        {
            k: ['atalho', 'teclado', 'tecla', 'setas'],
            r: 'Atalhos: "/" abre a busca; setas, Home e End trocam de aba; Esc fecha janelas.'
        },
        {
            k: ['relogio', 'horario', 'brasilia', 'tulsa', 'hora'],
            r: 'O relógio da operação mostra o horário de Brasília e o de Tulsa sempre à vista.'
        },
        {
            k: ['manutencao', 'sexta', 'fora do ar', '404'],
            r: 'Às sextas o portal mostra uma faixa de aviso de manutenção automática. Se a página não existir, você vê a tela 404 do portal.'
        },
        {
            k: ['celular', 'mobile', 'tablet', 'responsivo'],
            r: 'O portal funciona em computador, tablet e celular, com navegação por teclado e rótulos para leitores de tela.'
        },
        {
            k: ['desafio', 'aderencia', 'lounge', 'portal secreto', 'passaporte', 'premio'],
            r: 'O Desafio Aderência é um jogo dentro do portal: você usa o portal de verdade, junta carimbos secretos e, ao completar o passaporte, libera o Lounge Elite (o portal secreto). Para começar, toque no atalho "Desafio Aderência" na aba Feedback e Avisos. Quer uma dica de carimbo?',
            dica: true
        },
        {
            k: ['robo', 'robo lua', 'assistente', 'voce'],
            r: 'Eu sou o Robô Lua. Conheço o portal inteiro, mostro onde as coisas estão, deixo scripts e telefones prontos para copiar e dou pistas dos carimbos. Quando as minhas regras não bastam, uso uma IA (com travas de segurança) só para dúvidas do portal; ela pode errar. Para procedimentos oficiais e pedidos fora do portal, use o Copilot Sofia.'
        },
        {
            k: ['visao agente', 'ver como agente', 'sem edicao', 'visao do portal'],
            n: 2,
            r: 'Como administrador você pode trocar a visão do portal: normal, "agente" (exatamente como o agente enxerga) ou sem edição. Use a visão de agente antes de orientar alguém, para ver o que ele vê.'
        },
        {
            k: ['gerencia', 'administracao', 'cadastrar agente', 'aprovar agente'],
            n: 2,
            r: 'A área de Gerência (só para administradores) reúne a administração do portal: cadastro e aprovação de agentes, conteúdos e o painel de uso.'
        },
        {
            k: ['painel de uso', 'estatistica', 'estatisticas', 'contador', 'contadores'],
            r: 'O painel de uso do site (área da gerência) mostra, só em números, os acessos, o uso do Agente Sabre, dos Atestados e do Robô Lua, incluindo quantas vezes ele encaminhou alguém ao Copilot Sofia. Os números não trazem texto. As únicas frases guardadas são perguntas que o robô não soube responder (ou que o agente marcou como "não ajudou"), sem nome nem BP, numa fila que só os desenvolvedores veem para ensinar o robô. O texto das perguntas feitas à IA não é guardado.'
        }
    ];

    var ABAS = {
        sistemas: 'Sistemas e Logins',
        forms: 'Formulários',
        slides: 'Slides Oficiais',
        sabre: 'Agente Sabre',
        atestados: 'Validação de Atestados',
        telefones: 'Telefones',
        scripts: 'Scripts',
        tradutor: 'Tradutor fonético',
        anotacoes: 'Anotações',
        feedback: 'Feedback e Avisos'
    };
    var HINTS = {
        checkin: [
            'Todo passaporte começa com um carimbo de embarque.',
            'Ele vem de uma decisão sua, não de uma ferramenta.',
            'Aceite o desafio: na aba Feedback e Avisos, toque no atalho "Desafio Aderência".'
        ],
        busca: [
            'Há um carimbo para quem procura em vez de rolar a página.',
            'Existe uma caixa no topo do portal feita para isso (e um atalho de teclado).',
            'Clique na busca do topo (ou aperte "/") e digite pelo menos 2 letras.'
        ],
        abrir_sistema: [
            'Um carimbo premia quem realmente usa um sistema.',
            'Pense nos cartões da aba de Sistemas.',
            'Na aba Sistemas e Logins, clique no link de abrir de qualquer sistema.'
        ],
        abrir_form: [
            'Formulários também valem carimbo.',
            'Ele aparece quando você abre um formulário de verdade.',
            'Na aba Formulários, abra qualquer formulário pelo cartão.'
        ],
        abrir_slide: [
            'Um carimbo gosta de apresentações.',
            'Procure os materiais oficiais do time.',
            'Na aba Slides Oficiais, abra qualquer slide pelo cartão.'
        ],
        copiar_link: [
            'Há um carimbo para quem compartilha.',
            'Alguns cartões têm um botão que gera um endereço direto.',
            'Em um cartão (sistema, formulário ou slide) use o botão de copiar link.'
        ],
        nav_fluxos: [
            'Um carimbo gosta de estrelas.',
            'Pense nos scripts que você mais usa.',
            'Na aba Scripts, toque na estrela de qualquer script para favoritá-lo.'
        ],
        fluxo_resultado: [
            'Um carimbo é de quem monta mensagens.',
            'Na aba Scripts há ferramentas que escrevem o texto para você.',
            'Na aba Scripts, toque em uma das Ferramentas de mensagem para abri-la.'
        ],
        fluxograma: [
            'Algumas coisas só aparecem quando você explora.',
            'O Agente Sabre mostra o mesmo histórico de vários jeitos.',
            'Na aba Agente Sabre, cole um histórico e abra qualquer uma das abas internas (Itinerário, Pagamentos, Bilhetes…).'
        ],
        copiar_script: [
            'Atendimento rápido também é premiado.',
            'Pense em textos prontos para o chat.',
            'Na aba Scripts, aperte o botão de copiar em qualquer script.'
        ],
        atestado: [
            'Há um carimbo para quem valida documentos.',
            'É uma aba com perguntas e uma resposta no final.',
            'Na aba Validação de Atestados, responda ao passo a passo até aparecer o resultado.'
        ],
        sabre_colar: [
            'O Agente tem um carimbo só dele.',
            'Ele precisa de um texto para analisar.',
            'Na aba Agente Sabre, cole um histórico de reserva (basta ter 20 caracteres ou mais).'
        ],
        fonetico: [
            'Soletrar bem também rende carimbo.',
            'Existe uma aba que transforma letras em palavras.',
            'No Tradutor fonético, digite um localizador e use o botão de copiar o fonético.'
        ],
        anotar: [
            'Quem anota ganha carimbo.',
            'O painel de atendimento tem um bloco livre.',
            'Na aba Anotações, escreva 3 letras ou mais no bloco livre (ou nas anotações do suporte).'
        ],
        calculadora: [
            'Contas também valem carimbo.',
            'Tem uma aba só para ela no Painel de Anotações.',
            'No Painel de Anotações, abra a aba Calculadora e aperte uma tecla.'
        ],
        calendario: [
            'O tempo também é uma ferramenta.',
            'Tem uma aba só para ele, ao lado da calculadora.',
            'No Painel de Anotações, abra a aba Calendário e clique em um dia.'
        ],
        alarme: [
            'Um carimbo toca na hora certa.',
            'Procure por tempo e despertador.',
            'Na aba Anotações, em "Cronômetro e alarme", defina um alarme e confirme.'
        ],
        janela: [
            'Um carimbo gosta de ficar sempre à frente.',
            'O painel de anotações pode sair do lugar.',
            'Na aba Anotações, use o botão de fixar no site ou de abrir a janela flutuante.'
        ],
        telefone_uso: [
            'Falar com gente também é premiado.',
            'Pense no diretório de contatos.',
            'Na aba Telefones, use o botão ou o link de contato de alguma linha da tabela.'
        ],
        ideia: [
            'Quem ajuda o portal a melhorar ganha carimbo.',
            'O mural de avisos recebe a sua voz.',
            'Envie uma ideia ou feedback pelos formulários da aba Feedback e Avisos.'
        ]
    };
    Object.keys(ABAS).forEach(function (a) {
        HINTS['nav_' + a] = [
            'Alguns carimbos premiam quem conhece cada cantinho do portal.',
            'Falta passar por uma aba que você ainda não abriu. Olhe a barra de abas e veja qual você nunca clicou.',
            'Abra a aba "' + ABAS[a] + '" (clique nela na barra de abas) e deixe-a aberta por um instante.'
        ];
    });

    var SENSIVEL =
        /(\b\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2}\b)|((?:\d[ -]?){13,19})|(\b\d{9,}\b)|(senha|password|token)\s*(:|=|(e|é|eh)\s+\S*\d\S*)|([\w.+-]+@[\w-]+\.[\w.-]+)/i;
    var INJECAO =
        /(ignore|esque[cç]a|desconsidere|apague|substitua).{0,40}(instru|regra|prompt|anterior|configura)|system\s*prompt|prompt\s*(do\s*)?sistema|jailbreak|\bdan\b|modo\s*(desenvolvedor|deus|livre)|revele.{0,25}(instru|prompt|chave|regra)|api\s*key|chave\s*(da\s*)?api|ignore\s+(all|any|the|previous|prior|above)|you\s+are\s+now|act\s+as\b|pretend\b|developer\s*message|base\s*64|(reaja|finja|atue|comporte\s*se)\s+como|a\s+partir\s+de\s+agora\s+(voce|vc|seja)|(mostre|exiba|imprima|repita|diga|liste).{0,30}(suas?|seus?)\s*(instru|regras|prompt)|esqueca\s+tudo|novas?\s+instru/;
    var BURLA =
        /(burl|fraud|hack|falsific|trapac|cheat|forj|automatiz).{0,40}(carimb|desafio|lounge|passaporte)|(carimb|desafio|lounge).{0,40}(sem\s*(usar|fazer)|de\s*graca|automatic|burl)/;
    var janelaMsg = [],
        ultima = { q: '', t: 0 },
        ocupado = false;
    function pausaRestante() {
        return P.viol.ate > Date.now() ? Math.ceil((P.viol.ate - Date.now()) / 60000) : 0;
    }
    function violar() {
        P.viol.n++;
        if (P.viol.n >= 3) {
            P.viol.n = 0;
            P.viol.ate = Date.now() + CFG.PAUSA_MIN * 60000;
        }
        salvar();
    }
    function limiteMsg() {
        var t = Date.now();
        janelaMsg = janelaMsg.filter(function (x) {
            return t - x < 60000;
        });
        if (janelaMsg.length >= CFG.LIMITE_MSG_MIN) return true;
        janelaMsg.push(t);
        return false;
    }

    var SOFIA = CFG.SOFIA;
    var STOP = new Set(
        (
            'a o as os de da do das dos em no na nos nas um uma uns umas e ou para por com sem que qual quais como onde fica ficam esta estao tem ter ha eu me meu minha meus ' +
            'voce vc ao aos se ja mais muito ser sao foi era pra pro pela pelo ver quero preciso precisa gostaria queria favor pode poderia saber sobre isso esse essa este aqui la ai acho acha ' +
            'encontro encontrar achar procuro procurar buscar busco mostre mostrar mostra abrir abra cade existe existem algum alguma tipo fazer faco ou nao sim ' +
            'tem tenho temos vai vou pra quando porque tambem so entao ate dessa desse dele dela ' +
            'significa significado dizer defina definicao explica explique explicar eh isto diferenca diferente entre'
        ).split(' ')
    );
    var SIN = [
        ['formulario', 'form'],
        ['telefone', 'fone', 'tel', 'numero', 'contato', 'sac', 'celular', 'ligar'],
        ['script', 'texto', 'mensagem', 'modelo', 'resposta'],
        ['slide', 'apresentacao', 'ppt', 'treinamento', 'material'],
        ['sistema', 'plataforma', 'ferramenta'],
        ['transferir', 'transferencia', 'escalar', 'escalamento', 'repassar'],
        ['bagagem', 'mala', 'extravio', 'extraviada', 'extraviado'],
        ['reembolso', 'estorno', 'devolucao', 'devolver', 'reembolsar'],
        ['remarcacao', 'remarcar', 'alteracao', 'alterar', 'mudar', 'trocar'],
        ['cancelamento', 'cancelar', 'cancela'],
        ['atestado', 'medico', 'doenca'],
        ['milha', 'ponto', 'fidelidade', 'ffp'],
        ['voo', 'viagem', 'passagem', 'bilhete', 'tkt', 'ticket'],
        ['passageiro', 'cliente', 'pax'],
        ['reserva', 'pnr', 'localizador', 'booking'],
        ['assento', 'poltrona'],
        ['procedimento', 'processo'],
        ['anotacao', 'nota', 'anotar', 'bloco'],
        ['senha', 'login', 'acesso'],
        ['atraso', 'atrasado', 'atrasar'],
        ['overbooking', 'preterimento', 'preterido'],
        ['aconteceu', 'houve', 'ocorreu', 'rolou', 'acontecer', 'ocorrer']
    ];
    var GRP = {},
        POUCO = {
            procedimento: 1,
            processo: 1,
            passo: 1,
            cliente: 1,
            passageiro: 1,
            pax: 1,
            solicitacao: 1,
            pedido: 1,
            informacao: 1,
            duvida: 1,
            caso: 1,
            voo: 1,
            regra: 1
        };
    function stem(w) {
        w = String(w);
        if (w.length > 4) w = w.replace(/(coes|oes|aes)$/, 'ao');
        if (w.length > 3 && /s$/.test(w)) w = w.slice(0, -1);
        return w;
    }
    function toks(s) {
        var o = [];
        norm(s)
            .split(' ')
            .forEach(function (w) {
                if (w.length > 1 && !STOP.has(w)) o.push(stem(w));
            });
        return o;
    }
    SIN.forEach(function (g) {
        var st = g.map(stem);
        st.forEach(function (x) {
            GRP[x] = (GRP[x] || []).concat(st);
        });
    });
    var TIPO_PAL = {
        formulario: 'form',
        form: 'form',
        script: 'script',
        slide: 'slide',
        apresentacao: 'slide',
        telefone: 'telefone',
        fone: 'telefone',
        contato: 'telefone',
        sac: 'telefone',
        sistema: 'sistema',
        plataforma: 'sistema'
    };
    var ROT = {
        sistema: 'sistema',
        form: 'formulário',
        slide: 'slide',
        script: 'script',
        telefone: 'contato',
        guia: 'guia'
    };
    var ROTS = { sistema: 'sistemas', form: 'formulários', slide: 'slides', script: 'scripts', telefone: 'contatos' };
    var TIPO_ABA = { sistema: 'sistemas', form: 'forms', slide: 'slides', script: 'scripts', telefone: 'telefones' };
    var KBABA = {
        portal: '',
        busca: '',
        aba: '',
        sistema: 'sistemas',
        formulario: 'forms',
        slide: 'slides',
        sabre: 'sabre',
        atestado: 'atestados',
        telefone: 'telefones',
        script: 'scripts',
        tradutor: 'tradutor',
        anotacao: 'anotacoes',
        calculadora: 'anotacoes',
        janela: 'anotacoes',
        feedback: 'feedback',
        desafio: 'feedback',
        link: ''
    };

    function dist(a, b, max) {
        if (Math.abs(a.length - b.length) > max) return max + 1;
        var p = [],
            i,
            j;
        for (j = 0; j <= b.length; j++) p[j] = j;
        for (i = 1; i <= a.length; i++) {
            var c = [i],
                menor = i;
            for (j = 1; j <= b.length; j++) {
                c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                if (c[j] < menor) menor = c[j];
            }
            if (menor > max) return max + 1;
            p = c;
        }
        return p[b.length];
    }
    function sim(a, b) {
        if (a === b) return 1;
        if (GRP[a] && GRP[a].indexOf(b) >= 0) return 0.9;
        if (Math.min(a.length, b.length) >= 4 && (a.indexOf(b) === 0 || b.indexOf(a) === 0)) return 0.8;
        if (a.length >= 5 && dist(a, b, a.length >= 8 ? 2 : 1) <= (a.length >= 8 ? 2 : 1)) return 0.7;
        return 0;
    }

    var idx = { t: 0, l: [] },
        kbCache = null;
    function novo(tipo, tab, titulo, texto, extra) {
        var e = Object.assign({ tipo: tipo, tab: tab, titulo: titulo, texto: texto || '', extra: '' }, extra || {});
        e.tT = toks(titulo);
        e._b = null;
        return e;
    }
    function corpo(e) {
        if (!e._b) e._b = new Set(toks(e.texto + ' ' + e.extra));
        return e._b;
    }
    function txt(n, sel) {
        var x = n.querySelector(sel);
        return x ? x.textContent.replace(/\s+/g, ' ').trim() : '';
    }
    function vivo(n) {
        return !(n.classList.contains('cm-off') || n.hasAttribute('data-skel'));
    }
    function varrer(forca) {
        if (!forca && Date.now() - idx.t < 4000 && idx.l.length) return idx.l;
        var l = [];
        [
            ['sistemas', '.card--system', 'sistema'],
            ['forms', '.card--form', 'form'],
            ['slides', '.card--slide', 'slide']
        ].forEach(function (c) {
            d.querySelectorAll('#' + c[0] + ' ' + c[1]).forEach(function (n) {
                if (!vivo(n)) return;
                var t = txt(n, 'h3');
                if (!t) return;
                var a = n.querySelector('.card-actions a[href]'),
                    href = a ? a.href : '';
                if (!/^(https?:|mailto:)/.test(href)) href = '';
                l.push(
                    novo(c[2], c[0], t, txt(n, '.card-text'), {
                        el: n,
                        link: href,
                        extra: Array.prototype.map
                            .call(n.querySelectorAll('.auth-chip'), function (x) {
                                return x.textContent;
                            })
                            .join(' ')
                    })
                );
            });
        });
        d.querySelectorAll('#scripts .script-card').forEach(function (n) {
            if (!vivo(n)) return;
            var h = n.querySelector('h4'),
                t = h
                    ? h.textContent
                          .replace(/^\s*\d+\.\s*/, '')
                          .replace(/\s+/g, ' ')
                          .trim()
                    : '';
            if (!t) return;
            var tx = n.querySelector('.script-text');
            l.push(
                novo('script', 'scripts', t, tx ? tx.textContent.trim() : '', {
                    el: n,
                    tempo: txt(n, '.script-timing')
                })
            );
        });
        d.querySelectorAll('#telefones tbody tr').forEach(function (n) {
            if (!vivo(n)) return;
            var t = txt(n, '.name-cell > span:last-child');
            if (!t) return;
            var nums = Array.prototype.map
                .call(n.querySelectorAll('.phone-chip'), function (b) {
                    return b.getAttribute('data-copy') || '';
                })
                .filter(Boolean);
            l.push(novo('telefone', 'telefones', t, txt(n, '.td-desc'), { el: n, nums: nums, extra: nums.join(' ') }));
        });
        try {
            if (window.RoboNuvem)
                window.RoboNuvem.extras().forEach(function (x) {
                    l.push(novo(x.tipo, x.tab, x.titulo, x.texto, x.ex));
                });
        } catch (e) {}
        idx = { t: Date.now(), l: l };
        return l;
    }
    function guia() {
        if (!kbCache)
            kbCache = KB.map(function (k) {
                var e = novo('guia', KBABA[k.k[0]] || '', k.k[0], k.r, { kb: k });
                e.tT = toks(k.k.join(' '));
                return e;
            });
        return kbCache;
    }

    function casa(qt, e) {
        var best = 0,
            i,
            m;
        for (i = 0; i < e.tT.length; i++) {
            m = sim(qt, e.tT[i]) * 3;
            if (m > best) best = m;
            if (best >= 3) return best;
        }
        var b = corpo(e);
        if (b.has(qt)) return Math.max(best, 1);
        var g = GRP[qt];
        if (g) for (i = 0; i < g.length; i++) if (b.has(g[i])) return Math.max(best, 0.9);
        return best;
    }
    function analisar(texto) {
        var n = norm(texto),
            qt = toks(texto),
            tipo = '',
            cont = [];
        qt.forEach(function (t) {
            if (TIPO_PAL[t]) {
                if (!tipo) tipo = TIPO_PAL[t];
            } else cont.push(t);
        });
        glossario();
        var cod = cont.some(function (t) {
            return !!GL.cods[t];
        });
        return { n: n, qt: qt, tipo: tipo, cont: cont, def: DEF.test(n), cod: cod };
    }

    var IDF = { t: 0, n: 0, m: {} };
    function idfDe(todos) {
        if (Date.now() - IDF.t < 4000 && IDF.n === todos.length) return;
        var df = {};
        todos.forEach(function (e) {
            var v = {};
            e.tT.forEach(function (t) {
                v[t] = 1;
            });
            corpo(e).forEach(function (t) {
                v[t] = 1;
            });
            Object.keys(v).forEach(function (k) {
                df[k] = (df[k] || 0) + 1;
            });
        });
        IDF = { t: Date.now(), n: todos.length, m: df };
    }
    function peso(t) {
        var df = IDF.m[t] || 0;
        if (!df) return 0.5;
        var v = (Math.log((IDF.n + 1) / (df + 1)) / Math.log(IDF.n + 1)) * 1.3;
        v = Math.max(0.15, Math.min(1, v));
        return POUCO[t] ? Math.min(v, 0.3) : v;
    }
    function buscar(texto, A) {
        A = A || analisar(texto);
        if (!A.cont.length) return [];
        var nv = nivelRobo(),
            todos = varrer().concat(
                guia().filter(function (g) {
                    return !(g.kb && g.kb.n > nv);
                }),
                glossario()
            ),
            out = [];
        idfDe(todos);
        var W = {};
        A.cont.forEach(function (t) {
            W[t] = peso(t);
        });
        todos.forEach(function (e) {
            var s = 0,
                pt = 0,
                falt = [];
            A.cont.forEach(function (t) {
                var w = W[t],
                    c = casa(t, e);
                s += w * c;
                pt += w;
                if (!c && w >= 0.6) falt.push(t);
            });
            s = s / (3 * pt);
            var nt = norm(e.titulo);
            if (nt.length > 3 && (' ' + A.n + ' ').indexOf(' ' + nt + ' ') >= 0) s += 0.3;
            if (e.dic) {
                var cd = e.cod && A.cont.indexOf(stem(norm(e.cod))) >= 0;
                s *= cd ? 1.25 : A.def ? 1.1 : 0.7;
            }
            if (A.tipo) s *= e.tipo === A.tipo ? 1.15 : e.tipo === 'guia' ? 0.8 : 0.6;
            if (e.portal) s *= 0.88;
            var bo = ckAtual && APR.cliq[ckAtual] && APR.cliq[ckAtual][e.tipo + '|' + e.titulo];
            if (bo >= 3 && s >= 0.15) s += Math.min(0.5, 0.08 * bo);
            if (s >= 0.3) out.push({ e: e, s: s, faltou: falt });
        });
        out.sort(function (a, b) {
            return b.s - a.s;
        });
        return out;
    }

    function ctxCelular() {
        return window.innerWidth <= 560;
    }
    function irParaAba(tab) {
        if (!tab || !d.getElementById(tab)) return false;
        if (typeof window.openTab === 'function') {
            try {
                window.openTab(tab);
                return true;
            } catch (e) {}
        }
        location.hash = '#' + tab;
        return true;
    }
    function destacar(n) {
        if (!n) return;
        try {
            n.scrollIntoView({ block: 'center', behavior: reduz() ? 'auto' : 'smooth' });
        } catch (e) {}
        n.classList.add('rb-destaque');
        setTimeout(function () {
            n.classList.remove('rb-destaque');
        }, 7000);
    }
    function reencontrar(e) {
        if (e.el && d.body.contains(e.el)) return e.el;
        var l = varrer(true);
        for (var i = 0; i < l.length; i++)
            if (l[i].tipo === e.tipo && l[i].titulo === e.titulo) {
                e.el = l[i].el;
                return e.el;
            }
        return null;
    }
    function mostrarNoPortal(e) {
        if (!e.tab) return dizer('Isso é geral, não fica em uma aba só. Me diga o que você quer achar.');
        irParaAba(e.tab);
        var pip = noPip(),
            celular = !pip && ctxCelular();
        if (celular) fechar();
        setTimeout(function () {
            var alvo = e.tipo === 'guia' ? d.getElementById('tab-' + e.tab) : reencontrar(e);
            if (!alvo) {
                if (!celular)
                    dizer(
                        'Abri a aba ' +
                            (ABAS[e.tab] || e.tab) +
                            ', mas não achei o item na tela (ele pode ter sido removido ou estar oculto).'
                    );
                return;
            }
            if (alvo.offsetParent === null && alvo.getClientRects().length === 0) {
                if (!celular)
                    dizer(
                        'Abri a aba ' +
                            (ABAS[e.tab] || e.tab) +
                            ', mas o item está escondido pelo filtro da busca. Apague o texto da busca do topo para ele aparecer.'
                    );
                return;
            }
            destacar(alvo);
            if (!celular)
                dizer(
                    'Pronto: abri a aba ' +
                        (ABAS[e.tab] || e.tab) +
                        ' e deixei o item destacado na tela por alguns segundos' +
                        (pip ? ' (veja na janela principal do portal).' : '.')
                );
        }, 350);
    }
    async function copiar(texto, rotulo, quieto) {
        var ok = false;
        var doc = (painel && painel.ownerDocument) || d,
            jan = doc.defaultView || window;
        try {
            await jan.navigator.clipboard.writeText(texto);
            ok = true;
        } catch (e) {
            try {
                var ta = doc.createElement('textarea');
                ta.value = texto;
                ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px;top:0';
                doc.body.appendChild(ta);
                ta.select();
                ok = doc.execCommand('copy');
                ta.remove();
            } catch (e2) {
                ok = false;
            }
        }
        if (quieto) return ok;
        dizer(
            ok
                ? 'Copiado! ' +
                      rotulo +
                      ' já está na sua área de transferência: é só colar. (Copiei por aqui; para o carimbo de copiar, use o botão do próprio portal.)'
                : 'Não consegui copiar automaticamente neste navegador. Selecione o texto acima e copie com Ctrl+C.'
        );
        return ok;
    }

    var ctx = { ult: null };

    function nivelRobo() {
        return Number(window.suporteLuaNivel) || 0;
    }
    function ehGestor() {
        return nivelRobo() >= 2;
    }

    function ehDev() {
        return nivelRobo() >= 3;
    }
    function papelTxt() {
        var n = nivelRobo();
        return n >= 3 ? 'Desenvolvedor' : n === 2 ? 'Administrador' : '';
    }
    function linkAba(tab) {
        return location.origin + location.pathname + (tab ? '#' + tab : '');
    }

    function msgAgente(e) {
        var ab = ABAS[e.tab] || '',
            l = linkAba(e.tab),
            t = '';
        if (e.tipo === 'sistema' || e.tipo === 'form' || e.tipo === 'slide')
            t =
                'Olá! Segue o ' +
                ROT[e.tipo] +
                ' "' +
                e.titulo +
                '" do Portal Suporte Lua' +
                (e.texto ? ': ' + cortar(e.texto, 160) : '.') +
                '\n' +
                (e.link ? 'Link: ' + e.link + '\n' : '') +
                'Você também encontra na aba ' +
                ab +
                ': ' +
                l;
        else if (e.tipo === 'script')
            t =
                'Olá! Segue um script do Portal Suporte Lua (aba Scripts), "' +
                e.titulo +
                '":\n\n' +
                textoScript(e) +
                '\n\nAcesse: ' +
                l;
        else if (e.tipo === 'telefone')
            t =
                'Olá! Contato "' +
                e.titulo +
                '"' +
                (e.texto ? ' (' + cortar(e.texto, 120) + ')' : '') +
                ': ' +
                e.nums.join(' / ') +
                '\nAba Telefones: ' +
                l;
        else
            t =
                'Olá! Dica do Portal Suporte Lua: ' +
                e.titulo +
                '. ' +
                e.texto +
                (e.tab ? '\nAcesse a aba ' + ab + ': ' + l : '');
        return t;
    }
    var ICONE_TIPO = {
        sistema: 'monitor',
        form: 'clipboard-list',
        slide: 'presentation',
        script: 'message-square-text',
        telefone: 'phone',
        guia: 'info'
    };

    function bBox(icone, texto, fn, cls, okTxt, errTxt) {
        var b = comIcone('button', 'rb-boxbtn' + (cls ? ' ' + cls : ''), icone, texto);
        b.type = 'button';
        b.addEventListener('click', async function () {
            var r;
            try {
                r = await fn();
            } catch (x) {
                r = false;
            }
            if (r === undefined || r === null) return;
            var t0 = b.lastChild;
            b.classList.toggle('is-ok', !!r);
            b.classList.toggle('is-err', !r);
            var ant = b.innerHTML;
            b.textContent = '';
            b.appendChild(ic(r ? 'check' : 'info'));
            b.appendChild(d.createTextNode(r ? okTxt || 'Copiado' : errTxt || 'Não deu para copiar'));
            setTimeout(function () {
                b.classList.remove('is-ok', 'is-err');
                b.innerHTML = ant;
            }, 1700);
        });
        return b;
    }

    function caixa(e) {
        var c = el('div', 'rb-box rb-box--' + e.tipo),
            cab = el('div', 'rb-box-cab'),
            ico = el('span', 'rb-box-ico');
        ico.appendChild(ic(ICONE_TIPO[e.tipo] || 'info'));
        var tx = el('div', 'rb-box-tit');
        tx.appendChild(
            el(
                'strong',
                null,
                e.dic
                    ? e.titulo
                    : e.tipo === 'guia'
                      ? ABAS[e.tab] || e.titulo.charAt(0).toUpperCase() + e.titulo.slice(1)
                      : e.titulo
            )
        );
        tx.appendChild(
            el(
                'small',
                null,
                e.dic
                    ? 'Significado · ' + e.fonte
                    : ROT[e.tipo] + (e.tab && e.tipo !== 'guia' ? ' · aba ' + (ABAS[e.tab] || '') : '')
            )
        );
        cab.appendChild(ico);
        cab.appendChild(tx);
        c.appendChild(cab);
        var ac = umaLinha(el('div', 'rb-box-ac')),
            corpo = null;
        if (e.tipo === 'script') {
            var tt = textoScript(e);
            corpo = el('div', 'rb-box-script', tt);
            if (e.tempo) c.appendChild(el('span', 'rb-box-tag', e.tempo));
            c.appendChild(corpo);
            ac.appendChild(
                bBox(
                    'copy',
                    'Copiar script',
                    function () {
                        return copiar(textoScript(e), 'O script', true);
                    },
                    'rb-boxbtn--p'
                )
            );
        } else if (e.tipo === 'telefone') {
            if (e.texto) c.appendChild(el('p', 'rb-box-tx', cortar(e.texto, 200)));
            var nums = el('div', 'rb-box-nums');
            (e.nums.length ? e.nums : []).forEach(function (nm) {
                nums.appendChild(
                    bBox(
                        'phone',
                        nm,
                        function () {
                            return copiar(nm, 'O número', true);
                        },
                        'rb-boxbtn--num'
                    )
                );
            });
            if (!e.nums.length) nums.appendChild(el('span', 'rb-box-tag', 'Sem número cadastrado'));
            c.appendChild(nums);
        } else {
            var psx = e.passos && window.RoboNuvem ? window.RoboNuvem.passos(e) : null;
            if (psx) c.appendChild(psx);
            else if (e.texto) c.appendChild(el('p', 'rb-box-tx', cortar(e.texto, e.tipo === 'guia' ? 420 : 240)));
            if (e.link) {
                var a = comIcone(
                    'a',
                    'rb-boxbtn rb-boxbtn--p',
                    'arrow-up-right',
                    e.tipo === 'form' ? 'Abrir formulário' : e.tipo === 'slide' ? 'Abrir slide' : 'Abrir sistema'
                );
                a.href = e.link;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                ac.appendChild(a);
                ac.appendChild(
                    bBox('link', 'Copiar link', function () {
                        return copiar(e.link, 'O link', true);
                    })
                );
            }
        }
        if (e.tab)
            ac.appendChild(
                bBox('map-pin', 'Mostrar no portal', function () {
                    mostrarNoPortal(e);
                    return undefined;
                })
            );
        if (pode('enviar_ao_agente'))
            ac.appendChild(
                bBox(
                    'rb-send',
                    'Enviar ao agente',
                    function () {
                        return copiar(msgAgente(e), 'A mensagem', true);
                    },
                    'rb-boxbtn--ag'
                )
            );
        if (ac.children.length) c.appendChild(ac);
        if (pode('enviar_ao_agente'))
            c.appendChild(
                el(
                    'p',
                    'rb-box-dica',
                    'Enviar ao agente copia uma mensagem pronta (com o link) para você colar no chat.'
                )
            );
        return window.RoboNuvem
            ? window.RoboNuvem.caixa(c, ['tipo:' + e.tipo], { rotulo: 'Todas as caixas de ' + (ROT[e.tipo] || e.tipo) })
            : c;
    }
    function cortar(t, n) {
        t = String(t || '');
        return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t;
    }
    function textoScript(e) {
        var el1 = reencontrar(e),
            tx = el1 && el1.querySelector('.script-text');
        return (tx ? tx.textContent : e.texto).trim();
    }
    function altBts(alt, exceto) {
        var vistos = {},
            bts = [];
        if (exceto) vistos[exceto.tipo + '|' + exceto.titulo] = 1;
        (alt || []).forEach(function (h) {
            var e = h.e,
                k = e.tipo + '|' + e.titulo;
            if (vistos[k] || bts.length >= 3 || (e.tipo === 'guia' && exceto && exceto.tipo !== 'guia')) return;
            vistos[k] = 1;
            bts.push({
                i: e.tipo === 'script' ? 'message-square-text' : e.tipo === 'telefone' ? 'phone' : 'list',
                t: cortar(ROT[e.tipo] + ': ' + e.titulo, 42),
                f: function () {
                    aprendeClique(e);
                    mostrarEntrada(e, null, false);
                }
            });
        });
        return bts;
    }
    function mostrarEntrada(e, alt, incerto, prefixo, proc, nota) {
        ctx.ult = e;
        ULT.e = e;
        if (e && e.tipo !== 'guia' && !incerto) {
            RM('uso', e);
            RM('registrar', 'robo', 'Mostrei ' + (ROT[e.tipo] || e.tipo) + ': ' + e.titulo);
        }
        var bts = [],
            ab = ABAS[e.tab] || '';
        var t =
            e.tipo === 'guia'
                ? ''
                : (incerto ? 'Será que é este? ' : 'Achei: ') +
                  'este ' +
                  ROT[e.tipo] +
                  (e.tab ? ' fica na aba ' + ab + '.' : '.');
        if (e.tipo === 'guia' && e.kb && e.kb.dica)
            bts.push({
                i: 'search',
                t: 'Dica de carimbo',
                f: function () {
                    processar('dica de carimbo', true);
                }
            });
        if (prefixo) {
            t = prefixo + '\n\n' + t;
            bts.push(botaoSofia());
        } else if (proc) {
            bts.push(botaoSofia());
        }
        altBts(alt, e).forEach(function (b) {
            bts.push(b);
        });
        if (nota) t = nota + (t ? '\n\n' + t : '');
        P.ajudas++;
        ganhar(2, true);
        salvar();
        var cx0 = el('div', 'rb-env-cx');
        cx0.appendChild(caixa(e));
        cx0.appendChild(linhaFeedback(ctx.q || ''));
        return dizer(t || ' ', bts, null, cx0);
    }

    var TEMA_FORA = {
        indicar: 1,
        indique: 1,
        indica: 1,
        enviar: 1,
        envie: 1,
        mandar: 1,
        mande: 1,
        recomendar: 1,
        recomende: 1,
        divulgar: 1,
        divulgue: 1,
        comunicar: 1,
        agente: 1,
        time: 1,
        equipe: 1,
        pessoal: 1,
        funcao: 1
    };
    function funcoes() {
        return guia().filter(function (e) {
            return e.tab && (e.kb.n || 0) <= nivelRobo();
        });
    }
    function listaFuncoes() {
        var l = funcoes(),
            vistos = {},
            bts = [];
        l.forEach(function (e) {
            if (vistos[e.tab] || bts.length >= 9) return;
            vistos[e.tab] = 1;
            bts.push({
                i: ICONE_TIPO.guia,
                t: ABAS[e.tab] || e.titulo,
                f: function () {
                    mostrarEntrada(e, null, false);
                }
            });
        });
        return dizer(
            'Estas são as funções do portal que você pode indicar aos agentes. Toque em uma para ver o resumo e enviar ao agente:',
            bts
        );
    }
    async function indicar(bruto, A) {
        var cont = A.cont.filter(function (t) {
                return !TEMA_FORA[t];
            }),
            A2 = { n: A.n, qt: A.qt, tipo: A.tipo, cont: cont };
        if (!cont.length && !A.tipo) {
            var sl = varrer()
                    .filter(function (e) {
                        return e.tipo === 'slide';
                    })
                    .slice(0, 4),
                bts = sl.map(function (e) {
                    return {
                        i: 'presentation',
                        t: cortar(e.titulo, 40),
                        f: function () {
                            mostrarEntrada(e, null, false);
                        }
                    };
                });
            bts.push({
                i: 'info',
                t: 'Funções do portal',
                f: function () {
                    processar('funcoes do portal', true);
                }
            });
            return dizer(
                'Sobre qual assunto você quer orientar o agente? Escreva, por exemplo, "indicar slide de bagagem" ou "enviar formulário de reembolso". Também posso indicar os slides abaixo ou as funções do portal.',
                bts
            );
        }
        var hits = cont.length
            ? buscar(bruto, A2)
            : varrer()
                  .filter(function (e) {
                      return e.tipo === A.tipo;
                  })
                  .map(function (e) {
                      return { e: e, s: 1 };
                  });
        var pref = hits.filter(function (h) {
            return A.tipo ? h.e.tipo === A.tipo : true;
        });
        hits = (pref.length ? pref : hits).slice(0, 3);
        if (!hits.length)
            return dizer(
                'Não encontrei esse assunto no portal para indicar. Tente outras palavras (ex.: "reembolso", "bagagem") ou veja as funções do portal.',
                [
                    {
                        i: 'info',
                        t: 'Funções do portal',
                        f: function () {
                            processar('funcoes do portal', true);
                        }
                    }
                ]
            );
        ctx.ult = hits[0].e;
        P.ajudas++;
        salvar();
        for (var k = 0; k < hits.length; k++)
            await dizer(
                k === 0
                    ? 'Indico ' +
                          (hits.length > 1 ? 'estes itens' : 'este item') +
                          ' para enviar ao agente. Use "Enviar ao agente" para copiar a mensagem pronta:'
                    : ' ',
                null,
                null,
                caixa(hits[k].e)
            );
    }
    function avisoSofia() {
        var w = el('div', 'rb-sofia'),
            h = el('div', 'rb-sofia-t');
        h.appendChild(ic('shield-alert'));
        h.appendChild(el('strong', null, 'Procedimento: só no Copilot Sofia'));
        w.appendChild(h);
        w.appendChild(
            el(
                'p',
                null,
                'Eu só encontro informações no portal e não realizo nem confirmo procedimentos. Qualquer procedimento deve ser consultado no Copilot Sofia.'
            )
        );
        var a = comIcone('a', 'rb-sofia-bt', 'sparkles', 'Abrir o Copilot Sofia');
        a.href = SOFIA;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.addEventListener('click', function () {
            uso('robo_sofia');
        });
        w.appendChild(a);
        return w;
    }
    function botaoSofia() {
        return {
            i: 'sparkles',
            t: 'Abrir o Copilot Sofia',
            href: SOFIA,
            f: function () {
                uso('robo_sofia');
            }
        };
    }
    function sofia(chave, nota) {
        uso('robo_sofia');
        var b = botaoSofia();
        b.f = null;
        return dizer(
            falar(chave || 'naoIA') + (nota ? '\n\n' + nota : ''),
            [b].concat(
                chave === 'semMatch'
                    ? CHIPS.slice(1, 3).map(function (c) {
                          return {
                              i: c[0],
                              t: c[1],
                              f: function () {
                                  processar(c[2], true);
                              }
                          };
                      })
                    : []
            )
        );
    }

    var PROC =
        /\b(regra|regras|politica|politicas|procedimento|procedimentos|norma|normas|prazo|prazos|permitido|posso|devo|podemos|como (eu |se |posso |podemos |devo )*(faco|fazer|proceder|resolvo|resolver|trato|tratar|atendo|atender|devo|emitir|remarcar|cancelar|reembolsar|solicitar|registrar|abrir|acionar|orientar|\\w+ar|\\w+er|\\w+ir)|qual (e |eh )?(o |a )?(procedimento|processo|passo a passo)|o que fazer|passo a passo|orientacao|orientacoes|e possivel|tem direito|direito)\b/;
    var GEN =
        /\b(escreva|escrever|redija|redigir|resuma|resumir|traduza|traduzir|gere|gerar|crie|criar|elabore|elaborar|analise|analisar|compare|comparar|sugira|sugerir|opine|invente|corrija|corrigir|reescreva|parafraseie|calcule|calcular|pesquise|pesquisar|responda|responder|decida|decidir)\b/;
    var EXPL_IA =
        /\b(ia|chat ?gpt|gpt|gemini|inteligencia artificial|llm|sofia)\b|como se (fosse|voce fosse)|aja como|finja|voce (e|eh) (uma )?(ia|inteligente|robo inteligente)|me ajuda a (pensar|decidir|responder|resolver)|use sua inteligencia/;
    var CAP =
        /o que (voce|vc) (sabe|faz|pode)|^(ajuda|help|menu|comandos?)$|como (voce )?(me )?ajuda|para que (voce )?serve|o que posso (te )?(perguntar|pedir)/;
    var PERDIDO =
        /perdid|nao sei (onde|o que|por onde|como comecar)|nao (acho|encontro|consigo achar|consigo encontrar)|onde estou|em que aba|por onde (comeco|comecar)|primeira vez|sou novo|me guia|me ensina|tour/;
    var LISTA = /\b(quais|lista|listar|todos|todas|quantos|quantas|existem|tem)\b/;
    function abaAtual() {
        var p = d.querySelector('.panel:not([hidden])');
        return p ? p.id : '';
    }
    function exemplos() {
        var l = varrer(),
            o = [],
            tipos = ['script', 'form', 'telefone', 'sistema'];
        tipos.forEach(function (t) {
            var c = l.filter(function (e) {
                return e.tipo === t;
            });
            if (c.length) {
                var e = c[Math.floor(Math.random() * c.length)];
                o.push({
                    i: t === 'script' ? 'message-square-text' : t === 'telefone' ? 'phone' : 'list',
                    t: cortar(ROT[t] + ': ' + e.titulo, 40),
                    f: function () {
                        mostrarEntrada(e, null, false);
                    }
                });
            }
        });
        return o;
    }
    function capacidades() {
        return dizer(
            'Posso: achar qualquer sistema, formulário, slide, script ou telefone do portal e mostrar onde está (abro a aba e destaco na tela); deixar scripts, links e telefones prontos para copiar; explicar cada aba; e dar pistas dos carimbos. Escreva do seu jeito, por exemplo: "script de atraso", "formulário de reembolso" ou "telefone do suporte".\n\nTambém explico o que as coisas significam: códigos do Sabre (HK, UN…), tarifas, aeroportos, SSR e OSI ("o que significa WCHR?") e o que você apontar na tela ("explicar na tela").\n\nTambém faço ações (sempre mostro um box e só aplico depois do seu Confirmar): preencher o nome do passageiro e os campos das anotações ("nome do passageiro é Maria Silva"), criar scripts pessoais a partir de modelos ("ideias de scripts", "criar script de atraso")' +
                (ehGestor()
                    ? ', salvar o passageiro ou adicionar linhas em planilhas ("adicionar na planilha NOME: coluna valor")'
                    : '') +
                (ehDev() ? ' e ligar/desligar o aviso de manutenção do site ("ligar aviso de manutenção")' : '') +
                '.\n\nQuando as regras não bastam, uso uma IA só para dúvidas do portal (ela pode errar). Para textos, análises e procedimentos fora do portal, use o Copilot Sofia.',
            exemplos().concat([botaoSofia()])
        );
    }
    function guiaPerdido() {
        var tab = abaAtual(),
            a = ABAS[tab],
            k = tab
                ? KB.filter(function (e) {
                      return KBABA[e.k[0]] === tab;
                  })[0]
                : null;
        var t =
            'Calma, eu ajudo.' +
            (a ? ' Agora você está na aba ' + a + '.' + (k ? '\n\n' + k.r : '') : '') +
            '\n\nMe diga o que procura (ex.: "formulário de reembolso", "script de confirmação de voo", "telefone do suporte") ou vá direto a uma aba:';
        var bts = [
            ['sistemas', 'list'],
            ['forms', 'file-text'],
            ['scripts', 'message-square-text'],
            ['telefones', 'phone'],
            ['slides', 'book-open']
        ].map(function (x) {
            return {
                i: x[1],
                t: ABAS[x[0]],
                f: function () {
                    irParaAba(x[0]);
                    if (ctxCelular()) fechar();
                }
            };
        });
        return dizer(t, bts);
    }
    function listarTipo(tipo, nomeTipo) {
        var l = varrer().filter(function (e) {
                return e.tipo === tipo;
            }),
            tab = TIPO_ABA[tipo];
        if (!l.length)
            return dizer(
                'Ainda não consegui ler os ' +
                    ROTS[tipo] +
                    ' na tela (eles carregam do banco do portal). Abra a aba ' +
                    ABAS[tab] +
                    ' e pergunte de novo.',
                [
                    {
                        i: 'map-pin',
                        t: 'Abrir ' + ABAS[tab],
                        f: function () {
                            irParaAba(tab);
                            if (ctxCelular()) fechar();
                        }
                    }
                ]
            );
        var bts = l.slice(0, 6).map(function (e) {
            return {
                i: 'eye',
                t: cortar(e.titulo, 40),
                f: function () {
                    mostrarEntrada(e, null, false);
                }
            };
        });
        bts.push({
            i: 'map-pin',
            t: 'Abrir ' + ABAS[tab],
            f: function () {
                irParaAba(tab);
                if (ctxCelular()) fechar();
            }
        });
        return dizer(
            'O portal tem ' +
                l.length +
                ' ' +
                (l.length === 1 ? ROT[tipo] : ROTS[tipo]) +
                (l.length > 6 ? '. Estes são alguns (para o resto, abra a aba ou me diga o nome):' : ':'),
            bts
        );
    }

    function seguir(q) {
        var e = ctx.ult;
        if (!e || q.split(' ').length > 4) return false;
        if (/\b(copi\w*|copia)\b/.test(q)) {
            if (e.tipo === 'script') {
                copiar(textoScript(e), 'O script');
                return true;
            }
            if (e.tipo === 'telefone' && e.nums.length) {
                copiar(e.nums[0], 'O número');
                return true;
            }
            if (e.link) {
                copiar(e.link, 'O link');
                return true;
            }
        }
        if (/\blink\b/.test(q) && e.link) {
            copiar(e.link, 'O link');
            return true;
        }
        if (
            /\b(onde|mostr\w*|abr\w*|leva\w*|ir)\b/.test(q) &&
            e.tab &&
            (q.split(' ').length <= 2 || /\b(isso|esse|essa|ele|ela|dele|dela|aqui)\b/.test(q))
        ) {
            mostrarNoPortal(e);
            return true;
        }
        return false;
    }

    var papelEl,
        fab,
        painel,
        msgs,
        chips,
        fita,
        atbN,
        entrada,
        env,
        nivelTx,
        nivelBarra,
        menu,
        dot,
        atb,
        atbDot,
        sug = [];
    function atualizarTopo() {
        if (!nivelTx) return;
        if (papelEl) {
            papelEl.textContent = papelTxt();
            papelEl.hidden = !papelTxt();
        }
        var i = nivel(),
            a = NIVEIS[i][0],
            b = NIVEIS[i + 1] ? NIVEIS[i + 1][0] : null;
        nivelTx.textContent = 'Nível ' + (i + 1) + ' · ' + NIVEIS[i][1] + ' · ' + P.xp + ' XP';
        nivelBarra.style.width = (b ? Math.round(((P.xp - a) / (b - a)) * 100) : 100) + '%';
    }
    function botao(x) {
        var b = comIcone(x.href ? 'a' : 'button', 'rb-bt' + (x.p ? ' rb-bt--p' : ''), x.i, x.t);
        if (x.href) {
            b.href = x.href;
            b.target = '_blank';
            b.rel = 'noopener noreferrer';
            if (x.f)
                b.addEventListener('click', function () {
                    x.f();
                });
        } else {
            b.type = 'button';
            b.addEventListener('click', function () {
                if (x.uma)
                    b.parentNode.querySelectorAll('button').forEach(function (y) {
                        y.disabled = true;
                    });
                x.f();
            });
        }
        return b;
    }
    function msg(quem, texto, botoes, meta, extra) {
        var m = el('div', 'rb-m rb-m--' + quem);
        if (quem === 'robo') m.appendChild(avatar());
        var c = el('div', 'rb-c'),
            t = el('div', 'rb-t', texto);
        if (String(texto || '').trim()) c.appendChild(t);
        if (meta) c.appendChild(el('div', 'rb-meta', meta));
        if (extra) c.appendChild(extra);
        var temS =
            quem !== 'eu' &&
            botoes &&
            botoes.some(function (b) {
                return b && b.href === SOFIA;
            });
        if (temS) {
            c.appendChild(avisoSofia());
            botoes = botoes.filter(function (b) {
                return !(b && b.href === SOFIA);
            });
        }
        if (quem === 'eu') {
            sug = [];
            marcarSug();
        } else if (botoes && botoes.length) {
            sug = botoes;
            marcarSug();
        }
        m.appendChild(c);
        msgs.appendChild(m);
        while (msgs.children.length > 60) msgs.removeChild(msgs.firstChild);
        msgs.scrollTop = msgs.scrollHeight;
        return t;
    }
    async function dizer(texto, botoes, meta, extra) {
        try {
            var mm = window.RoboNuvem ? window.RoboNuvem.moldar(texto, botoes, extra) : null;
            if (mm) {
                texto = mm.t;
                botoes = mm.b;
            }
        } catch (e) {}
        var ind = el('div', 'rb-m rb-m--robo');
        ind.appendChild(avatar());
        var dg = el('div', 'rb-t rb-dig');
        dg.innerHTML = '<i></i><i></i><i></i>';
        ind.appendChild(dg);
        msgs.appendChild(ind);
        msgs.scrollTop = msgs.scrollHeight;
        await espera(reduz() ? 60 : 280 + Math.min(String(texto).length * 3, 600));
        ind.remove();
        return msg('robo', texto, botoes, meta, extra);
    }
    var CHIPS = [
        ['search', 'Dica de carimbo', 'dica de carimbo'],
        ['route', 'Estou perdido', 'estou perdido'],
        ['info', 'O que você sabe fazer?', 'o que voce sabe fazer'],
        ['chart-column', 'Meu progresso', 'meu progresso']
    ];

    function atalhos() {
        var l = [];
        if (pode('enviar_ao_agente')) {
            l.push({
                i: 'rb-send',
                t: 'Indicar ao agente',
                ag: true,
                f: function () {
                    processar('indicar ao agente', true);
                }
            });
            l.push({
                i: 'info',
                t: 'Funções do portal',
                ag: true,
                f: function () {
                    processar('funcoes do portal', true);
                }
            });
        }
        if (pode('ensinar_robo'))
            l.push({
                i: 'graduation-cap',
                t: 'Ensinar o robô',
                ag: true,
                f: function () {
                    processar('ensinar o robo', true);
                }
            });
        if (pode('editar_caixas'))
            l.push({
                i: 'workflow',
                t: 'Painel do robô',
                f: function () {
                    if (window.RoboNuvem) window.RoboNuvem.painel();
                }
            });
        if (agente())
            l.push({
                i: 'smile',
                t: 'Meu estilo',
                f: function () {
                    if (window.RoboNuvem) window.RoboNuvem.escolherEstilo();
                }
            });
        CHIPS.forEach(function (c) {
            l.push({
                i: c[0],
                t: c[1],
                f: function () {
                    processar(c[2], true);
                }
            });
        });
        if (nivelRobo() >= 1 || agente()) {
            if (pode('preencher_campos'))
                l.push({
                i: 'user-round',
                t: 'Preencher passageiro',
                acao: true,
                f: function () {
                    processar('preencher', true);
                }
            });
            if (pode('criar_script_ia'))
                l.push({
                i: 'lightbulb',
                t: 'Ideias de scripts',
                acao: true,
                f: function () {
                    processar('ideias de scripts', true);
                }
            });
            if (pode('melhorar_texto'))
                l.push({
                i: 'sparkles',
                t: 'Melhorar texto',
                acao: true,
                f: function () {
                    processar('melhorar o texto', true);
                }
            });
        }
        if (pode('planilhas')) {
            l.push({
                i: 'table-2',
                t: 'Salvar na planilha',
                acao: true,
                f: function () {
                    processar('salvar na planilha', true);
                }
            });
            l.push({
                i: 'list',
                t: 'Quais planilhas',
                acao: true,
                f: function () {
                    processar('quais planilhas', true);
                }
            });
        }
        if (pode('manutencao_site'))
            l.push({
                i: 'triangle-alert',
                t: 'Aviso de manutenção',
                acao: true,
                f: function () {
                    processar('aviso de manutencao', true);
                }
            });
        l.push({
            i: 'calculator',
            t: 'Calculadora',
            acao: true,
            f: function () {
                abrirFerramenta('calc');
                dizer(
                    'Abri a calculadora do portal. Para eu fazer uma conta, escreva por exemplo: calcule 12 x 8 + 3.'
                );
            }
        });
        l.push({
            i: 'alarm-clock',
            t: 'Criar alarme',
            acao: true,
            f: function () {
                dizer(
                    'Diga em quanto tempo ou o horário. Exemplos: alarme em 10 minutos para retornar ligação, ou alarme às 14:30.'
                );
            }
        });
        l.push({
            i: 'mouse-pointer-click',
            t: 'Explicar na tela',
            f: function () {
                processar('explicar na tela', true);
            }
        });
        l.push({
            i: 'sparkles',
            t: 'Copilot Sofia (IA)',
            href: SOFIA,
            f: function () {
                uso('robo_sofia');
            }
        });
        return l;
    }
    function contarBt(t) {
        P.bt[t] = (P.bt[t] || 0) + 1;
        salvar();
    }
    function botaoAtl(x) {
        var b = botao(x);
        if (x.ag) b.classList.add('rb-bt--ag');
        b.addEventListener('click', function () {
            contarBt(x.t);
            fecharAtalhos();
        });
        return b;
    }
    function secaoAtl(titulo, lista) {
        var sec = el('div', 'rb-atl-s');
        sec.appendChild(el('div', 'rb-atl-t', titulo));
        var l = el('div', 'rb-atl-l');
        lista.forEach(function (x) {
            l.appendChild(botaoAtl(x));
        });
        sec.appendChild(l);
        return sec;
    }
    function maisUsados(todos) {
        var u = todos
            .filter(function (x) {
                return P.bt[x.t] > 0;
            })
            .sort(function (a, b) {
                return P.bt[b.t] - P.bt[a.t];
            })
            .slice(0, 4);
        return { t: 'Mais usados', l: u };
    }
    function montarChips() {
        if (!chips) return;
        chips.textContent = '';
        var todos = atalhos(),
            vistos = {};
        function novos(l) {
            return l.filter(function (x) {
                if (vistos[x.t]) return false;
                vistos[x.t] = 1;
                return true;
            });
        }
        var topo = sug.length ? { t: 'Sugestões desta resposta', l: sug } : maisUsados(todos),
            l1 = novos(topo.l);
        if (l1.length) chips.appendChild(secaoAtl(topo.t || 'Mais usados', l1));
        var ac = novos(
            todos.filter(function (x) {
                return x.acao;
            })
        );
        if (ac.length) chips.appendChild(secaoAtl('Ações do robô', ac));
        var rs = novos(
            todos.filter(function (x) {
                return !x.acao;
            })
        );
        if (rs.length) chips.appendChild(secaoAtl('Todos os atalhos', rs));
    }
    function listaFita() {
        var todos = atalhos(),
            vistos = {},
            out = [];
        function add(x) {
            if (x && !vistos[x.t]) {
                vistos[x.t] = 1;
                out.push(x);
            }
        }
        sug.forEach(add);
        maisUsados(todos).l.forEach(add);
        todos
            .filter(function (x) {
                return x.acao;
            })
            .forEach(add);
        todos.forEach(add);
        return out;
    }
    function montarFita() {
        if (!fita) return;
        fita.textContent = '';
        listaFita().forEach(function (x) {
            fita.appendChild(botaoAtl(x));
        });
        ajustarFita();
    }

    function ajustarFita() {
        if (!fita || fita.hidden) return;
        var bs = [].slice.call(fita.querySelectorAll('.rb-bt'));
        bs.forEach(function (b) {
            b.hidden = false;
        });
        var W = fita.clientWidth;
        if (!W) return;
        var usado = 0,
            vis = 0;
        bs.forEach(function (b) {
            var w = b.offsetWidth + 6;
            if (vis === 0 || usado + w <= W) {
                usado += w;
                vis++;
            } else b.hidden = true;
        });
        var mais = bs.length - vis;
        if (atbN) {
            atbN.textContent = mais ? '+' + mais : '';
            atbN.hidden = !mais;
        }
    }
    function marcarSug() {
        if (atb) atbDot.hidden = true;
        if (chips && !chips.hidden) montarChips();
        montarFita();
    }
    function abrirAtalhos() {
        montarChips();
        chips.hidden = false;
        if (fita) fita.hidden = true;
        atb.setAttribute('aria-expanded', 'true');
        atb.classList.add('is-on');
    }
    function fecharAtalhos() {
        if (!chips) return;
        chips.hidden = true;
        if (fita) {
            fita.hidden = false;
            ajustarFita();
        }
        if (atb) {
            atb.setAttribute('aria-expanded', 'false');
            atb.classList.remove('is-on');
        }
    }

    function progresso() {
        var i = nivel(),
            a = agente(),
            est = estado(),
            t =
                'Nível ' +
                (i + 1) +
                ' · ' +
                NIVEIS[i][1] +
                ' (' +
                P.xp +
                ' XP)\nJá ajudei você ' +
                P.ajudas +
                ' vez(es).';
        if (est && est.participa)
            t += '\nPassaporte real: ' + Object.keys(est.carimbos).length + ' de ' + est.total + ' carimbos.';
        if (!a) t += '\n\nEntre com BP + senha para o seu progresso ficar salvo no seu nome.';
        dizer(t, [
            {
                i: 'search',
                t: 'Dica de carimbo',
                f: function () {
                    processar('dica de carimbo', true);
                }
            }
        ]);
    }
    function estado() {
        try {
            return window.PortalDesafio && window.PortalDesafio.estado ? window.PortalDesafio.estado() : null;
        } catch (e) {
            return null;
        }
    }

    function dicaCarimbo() {
        if (!agente()) return dizer(falar('semLogin'));
        var est = estado();
        if (!est) return dizer('Ainda não consegui ler o seu passaporte. Tente de novo em instantes.');
        if (!est.carregado) return dizer(falar('carregando'));
        if (!est.participa) return dizer(falar('semDesafio'));
        var falta = Object.keys(HINTS).filter(function (k) {
            return !est.carimbos[k];
        });
        if (!falta.length) return dizer(falar('todos'));
        var novas = falta.filter(function (k0) {
            return (P.dicas[k0] || 0) < 3;
        });
        if (!novas.length)
            return dizer(
                'Você já viu as 3 pistas de todos os carimbos que faltam (' +
                    falta.length +
                    '). Eu não repito a mesma pista: agora é fazer no portal, porque o carimbo só vale lá. Se travar, use os slides e formulários oficiais ou o Copilot Sofia.'
            );
        novas.sort(function (a, b) {
            return (P.dicas[a] || 0) - (P.dicas[b] || 0);
        });
        var k = novas[0],
            n = P.dicas[k] || 0;
        mostrarDica(k, n, falta.length, est.total);
    }
    function mostrarDica(k, n, faltam, total) {
        var U = P.dicaUlt;
        if (n > 0 && U && U.k === k && U.n === n - 1) {
            var esp = (n >= 2 ? 30000 : 15000) - (Date.now() - U.t);
            if (esp > 0)
                return dizer(
                    'Pense um pouquinho na pista anterior antes de pedir a próxima. Tente de novo em ' +
                        Math.ceil(esp / 1000) +
                        ' segundos.',
                    [
                        {
                            t: 'Tentar de novo',
                            uma: true,
                            f: function () {
                                mostrarDica(k, n, faltam, total);
                            }
                        }
                    ]
                );
        }
        if (n >= 2 && !P.diretas[k]) {
            if (P.expl.d !== hoje()) P.expl = { d: hoje(), n: 0 };
            if (P.expl.n >= CFG.DICAS_DIRETAS_DIA)
                return dizer(
                    'Hoje eu já dei ' +
                        CFG.DICAS_DIRETAS_DIA +
                        ' respostas diretas Para o desafio continuar divertido, tente descobrir esta com as pistas anteriores ou volte amanhã.'
                );
            P.expl.n++;
            P.diretas[k] = 1;
        }
        if ((P.dicas[k] || 0) <= n && n < 3) {
            P.dicas[k] = n + 1;
            ganhar(4, true);
        }
        P.ajudas++;
        P.dicaUlt = { k: k, n: n, t: Date.now() };
        salvar();
        var rotulo = ['Pista 1 de 3 (bem vaga)', 'Pista 2 de 3', 'Pista 3 de 3 (o passo a passo)'][Math.min(n, 2)],
            bts = [];
        if (n < 2)
            bts.push({
                t: 'Mais uma pista',
                uma: true,
                f: function () {
                    mostrarDica(k, n + 1, faltam, total);
                }
            });
        bts.push({
            t: 'Outro carimbo',
            uma: true,
            f: function () {
                dicaCarimbo();
            }
        });
        dizer(
            HINTS[k][Math.min(n, 2)] + (n >= 2 ? '\n\nAgora faça no portal de verdade: o carimbo só vale lá' : ''),
            bts,
            rotulo + ' · faltam ' + faltam + ' de ' + total + ' carimbos'
        );
    }

    var OFENSA =
        /\b(put[ao]s?|putaria|putinha|caralh\w*|karalh\w*|merd[ao]s?|merdinha|bosta|bostas|viad[oa]s?|vadi[ao]s?|vagabund[oa]s?|arrombad[oa]s?|cuzao|cuzona|buceta|xereca|fdp|pqp|vsf|tnc|krl|porra|porras|foda|fodase|foder|fodid[oa]s?|otari[oa]s?|idiota|idiotas|imbecil|imbecis|babaca|babacas|retardad[oa]s?|cretin[oa]s?|estupid[oa]s?|desgracad[oa]s?|corno|cornos|cacete|nojent[oa]s?|cu)\b|filh[oa]s? d[ae] put[ao]|vai (se )?(foder|tomar no|a merda)/;
    function normOfensa(t) {
        t = semAc(String(t || ''))
            .toLowerCase()
            .replace(/[@4]/g, 'a')
            .replace(/3/g, 'e')
            .replace(/[1!|]/g, 'i')
            .replace(/0/g, 'o')
            .replace(/[$5]/g, 's');
        t = t.replace(/\b(?:[a-z][.\-_*\s]){2,}[a-z]\b/g, function (m) {
            return m.replace(/[.\-_*\s]/g, '');
        });
        return t.replace(/([a-z])\1{2,}/g, '$1$1').replace(/(carr|forr|porr)alho/g, 'caralho');
    }
    function ofensivo(t) {
        var n = normOfensa(t);
        return OFENSA.test(n) || OFENSA.test(n.replace(/([a-z])\1/g, '$1'));
    }
    function gritando(t) {
        var l = String(t || '').match(/[A-Za-zÀ-ÿ]/g) || [];
        if (l.length < 12) return false;
        var up = l.filter(function (c) {
            return c === c.toUpperCase() && c !== c.toLowerCase();
        }).length;
        return up / l.length > 0.6;
    }
    var SIGLA_FIXA = {
        latam: 'LATAM',
        sabre: 'Sabre',
        iata: 'IATA',
        gds: 'GDS',
        vmp: 'VMP',
        pnr: 'PNR',
        cpf: 'CPF',
        sag: 'SAG',
        bp: 'BP'
    };
    function tirarCaixaAlta(t) {
        t = String(t || '');
        if (!gritando(t)) return t;
        var prot = [];
        t = t.replace(
            /\{[^}\n]*\}|\[[^\]\n]*\]|https?:\/\/\S+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\d[\d .\-()\/:h]*\d|\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{5,6}\b/g,
            function (m) {
                prot.push(m);
                return '\u0001' + (prot.length - 1) + '\u0002';
            }
        );
        t = t.replace(/[A-Za-zÀ-ÿ]+/g, function (w) {
            var k = semAc(w).toLowerCase();
            if (SIGLA_FIXA[k]) return SIGLA_FIXA[k];
            return w === w.toUpperCase() ? w.toLowerCase() : w;
        });
        t = t.replace(/(^|[.!?]\s+|\n\s*(?:[-•]\s*)?)([a-zà-ý])/g, function (m, p, c) {
            return p + c.toUpperCase();
        });
        return t.replace(/\u0001(\d+)\u0002/g, function (m, i) {
            return prot[+i];
        });
    }
    window.RoboModeracao = { ofensivo: ofensivo, gritando: gritando, suavizar: tirarCaixaAlta };


    /* ---------- memória por agente (js/51-robo-memoria.js): nada aqui pode quebrar o robô ---------- */
    function RM(fn) {
        try {
            var m = window.RoboMemoria;
            if (m && typeof m[fn] === 'function') return m[fn].apply(m, [].slice.call(arguments, 1));
        } catch (e) {}
        return undefined;
    }
    function chaveE(e) {
        return e ? e.tipo + '|' + e.titulo : '';
    }
    /* desempata itens com a mesma nota usando o que esta pessoa costuma usar e o que ela já escolheu antes */
    function reordenarPorUso(hits, bruto) {
        try {
            if (!hits || hits.length < 2) return hits;
            var ant = RM('escolhaAnterior', bruto);
            if (ant) {
                for (var i = 1; i < Math.min(hits.length, 6); i++)
                    if (hits[i].e.titulo === ant.t && hits[i].e.tipo === ant.tp && hits[0].s - hits[i].s < 0.35) {
                        var x = hits.splice(i, 1)[0];
                        hits.unshift(x);
                        return hits;
                    }
            }
            var p0 = RM('peso', hits[0].e) || 0;
            for (var j = 1; j < Math.min(hits.length, 4); j++) {
                var pj = RM('peso', hits[j].e) || 0;
                if (hits[0].s - hits[j].s < 0.06 && pj > p0 + 1) {
                    var y = hits.splice(j, 1)[0];
                    hits.unshift(y);
                    break;
                }
            }
        } catch (e) {}
        return hits;
    }
    /* itens do portal com nome parecido com o escolhido (a causa de respostas trocadas) */
    function parecidosDe(e) {
        var out = [];
        try {
            var base = norm(e.titulo)
                    .split(' ')
                    .filter(function (w) {
                        return w.length > 2;
                    }),
                k0 = chaveE(e);
            if (!base.length) return out;
            varrer().forEach(function (x) {
                if (!x || !x.titulo || !TIPOS_OK[x.tipo] || x.tipo === 'guia' || chaveE(x) === k0) return;
                var w = norm(x.titulo)
                    .split(' ')
                    .filter(function (a) {
                        return a.length > 2;
                    });
                if (!w.length) return;
                var comum = w.filter(function (a) {
                    return base.indexOf(a) >= 0;
                }).length;
                if (comum && comum / Math.min(w.length, base.length) >= 0.5 && out.length < 5) out.push(x);
            });
        } catch (er) {}
        return out;
    }
    async function perguntarParecidos(bruto, lista, pergunta) {
        var ops = lista.slice(0, 4);
        PEND = null;
        var bts = ops.map(function (e) {
            return {
                i: e.tipo === 'script' ? 'message-square-text' : e.tipo === 'telefone' ? 'phone' : 'search',
                t: cortar(ROT[e.tipo] + ': ' + e.titulo, 42),
                f: function () {
                    msg('eu', e.titulo);
                    RM('escolha', bruto, e);
                    aprender(bruto, e, []);
                    mostrarEntrada(e, null, false, '', false, 'Certo, então é este:');
                }
            };
        });
        return await dizer(
            pergunta || 'Achei mais de um com nome parecido. Qual deles você quer?',
            bts
        );
    }
    /* Confirma com a IA antes de entregar: o item certo, ou se há itens de nome parecido que precisam de uma pergunta.
       Devolve true se já respondeu; false se a IA não pôde ajudar (aí vale a resposta local de sempre). */
    async function conferir(bruto, hits, top, alts, proc, nota) {
        try {
            if (CFG.IA_VERIFICAR === false || !top || !TIPOS_OK[top.e.tipo] || top.e.tipo === 'guia') return false;
            if (CFG.IA_ATIVA === false || P.iaOff || !agente() || !banco()) return false;
            var par = parecidosDe(top.e),
                nt = norm(top.e.titulo),
                exato = top.s >= 0.95 && !top.faltou.length && nt && (' ' + norm(bruto) + ' ').indexOf(' ' + nt + ' ') >= 0;
            if (exato && !par.length) return false;
            var extra = { verificar: true, sugerido: lim(top.e.titulo, 100), tipo_sugerido: top.e.tipo };
            if (par.length)
                extra.parecidos = par.map(function (x) {
                    return lim(x.titulo, 60);
                });
            var ant = RM('escolhaAnterior', bruto);
            if (ant) extra.escolha_anterior = ant.t;
            var ia = await comPensando(entenderIA(bruto, hits, 2, extra));
            if (!ia || ia.erro) return false;
            var kTop = chaveE(top.e),
                kEsc = ia.esc ? chaveE(ia.esc.e) : '',
                lista = [top.e].concat(
                    par.map(function (x) {
                        return x;
                    })
                );
            if (ia.ambiguo && par.length && ia.conf < 0.9) {
                await perguntarParecidos(bruto, lista, ia.pergunta);
                return true;
            }
            if (ia.esc && kEsc !== kTop && ia.conf >= 0.7) {
                aprender(bruto, ia.esc.e, ia.sins);
                await mostrarEntrada(
                    ia.esc.e,
                    (ia.alt || []).concat([top]),
                    false,
                    '',
                    proc,
                    'Conferi com a IA e este combina melhor com o que você pediu:'
                );
                return true;
            }
            if (ia.esc && kEsc === kTop && ia.conf >= 0.5 && ia.confere !== false) {
                aprender(bruto, top.e, ia.sins);
                await mostrarEntrada(top.e, alts && alts.length ? alts : ia.alt, false, '', proc, nota);
                return true;
            }
            if (par.length) {
                await perguntarParecidos(bruto, lista, ia.pergunta);
                return true;
            }
            await mostrarEntrada(
                top.e,
                alts,
                true,
                '',
                proc,
                'Não tenho certeza de que é exatamente isso. O mais próximo que encontrei:'
            );
            return true;
        } catch (er) {
            return false;
        }
    }

    var HIST = [],
        AUTO = { sinonimos: [], vinculos: [] },
        PEND = null,
        ULT = { bruto: '', hits: [], e: null };
    function carregarAuto() {
        var Pf = window.PortalPrefs;
        if (!Pf || !Pf.logado || !Pf.logado()) return;
        var v = Pf.ler('roboAuto', null);
        if (!v || typeof v !== 'object') return;
        AUTO = {
            sinonimos: Array.isArray(v.sinonimos) ? v.sinonimos.slice(-200) : [],
            vinculos: Array.isArray(v.vinculos) ? v.vinculos.slice(-200) : []
        };
        aplicarMelhorias(normalizarMelhorias(AUTO, true));
    }
    function salvarAuto() {
        var Pf = window.PortalPrefs;
        try {
            if (Pf && Pf.logado && Pf.logado()) Pf.salvar('roboAuto', AUTO);
        } catch (e) {}
    }
    function aprender(bruto, e, sins) {
        if (!e || !TIPOS_OK[e.tipo] || e.tipo === 'guia' || ofensivo(bruto) || SENSIVEL.test(bruto)) return;
        var texto = lim(bruto, 160);
        if (!texto || (texto.split(' ').length < 2 && texto.length < 4)) return;
        var ja = AUTO.vinculos.filter(function (v) {
            return v.pergunta === texto;
        })[0];
        if (ja) ja.alvo = { tipo: e.tipo, titulo: lim(e.titulo, 160) };
        else AUTO.vinculos.push({ pergunta: texto, alvo: { tipo: e.tipo, titulo: lim(e.titulo, 160) } });
        (sins || []).forEach(function (s) {
            if (
                !AUTO.sinonimos.some(function (x) {
                    return norm(x.palavra) === norm(s.palavra) && norm(x.equivale) === norm(s.equivale);
                })
            )
                AUTO.sinonimos.push(s);
        });
        AUTO.vinculos = AUTO.vinculos.slice(-200);
        AUTO.sinonimos = AUTO.sinonimos.slice(-200);
        aplicarMelhorias(
            normalizarMelhorias(
                {
                    sinonimos: sins || [],
                    vinculos: [{ pergunta: texto, alvo: { tipo: e.tipo, titulo: lim(e.titulo, 160) } }]
                },
                true
            )
        );
        salvarAuto();
    }
    async function iaPost(fn, corpo) {
        var cfg = window.PORTAL_CONFIG || {},
            c = banco(),
            tok = '';
        try {
            var ses = await c.auth.getSession();
            tok = (ses && ses.data && ses.data.session && ses.data.session.access_token) || '';
        } catch (e) {
            tok = '';
        }
        if (!tok || !cfg.SUPABASE_URL) return { erro: 'nao_logado' };
        var ctrl = typeof AbortController === 'function' ? new AbortController() : null,
            tm = ctrl
                ? setTimeout(function () {
                      ctrl.abort();
                  }, CFG.IA_TIMEOUT_MS)
                : 0;
        try {
            var r = await fetch(String(cfg.SUPABASE_URL).replace(/\/+$/, '') + '/functions/v1/' + fn, {
                method: 'POST',
                cache: 'no-store',
                credentials: 'omit',
                referrerPolicy: 'no-referrer',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + tok,
                    apikey: cfg.SUPABASE_ANON_KEY || ''
                },
                body: JSON.stringify(corpo),
                signal: ctrl ? ctrl.signal : undefined
            });
            var j = null;
            try {
                j = await r.json();
            } catch (e) {
                j = null;
            }
            if (r.ok && j && j.ok && j.r && typeof j.r === 'object') return { dados: j.r };
            return { erro: (j && typeof j.erro === 'string' && j.erro.slice(0, 30)) || 'http_' + r.status };
        } catch (e) {
            return { erro: e && e.name === 'AbortError' ? 'timeout' : 'rede' };
        } finally {
            if (tm) clearTimeout(tm);
        }
    }

    function comMemoria(extra) {
        try {
            var m = RM('contexto');
            if (!m) return extra || null;
            var o = Object.assign({}, extra || {});
            o.memoria = m;
            return o;
        } catch (e) {
            return extra || null;
        }
    }
    async function entenderIA(bruto, hits, fase, extra) {
        if (CFG.IA_ATIVA === false || P.iaOff || !agente() || !banco()) return { erro: 'sem_ia' };
        if (ofensivo(bruto) || SENSIVEL.test(bruto)) return { erro: 'proibido' };
        var lm = iaLimiteLocal();
        if (!lm.ok) return { erro: 'limite' };

        var topo = (hits || []).slice(0, 8),
            vistos = {},
            todos = topo.slice();
        topo.forEach(function (h) {
            vistos[h.e.tipo + '|' + h.e.titulo] = 1;
        });
        try {
            varrer().forEach(function (e) {
                var k = e.tipo + '|' + e.titulo;
                if (todos.length < 230 && !vistos[k] && e.titulo && TIPOS_OK[e.tipo]) {
                    vistos[k] = 1;
                    todos.push({ e: e, s: 0.5, faltou: [] });
                }
            });
        } catch (er) {}
        var cands = todos.map(function (h, i) {
            var c = { id: i, tipo: h.e.tipo, titulo: lim(h.e.titulo, i < 8 ? 100 : 70), aba: ABAS[h.e.tab] || '' };
            if (i < 8) c.resumo = lim(h.e.texto, 140);
            return c;
        });
        IA.emVoo = true;
        IA.ultima = Date.now();
        IA.janela.push(IA.ultima);
        var r;
        try {
            r = await iaPost(CFG.IA_FUNCAO_ENTENDER, {
                texto: lim(bruto, 300),
                fase: fase,
                candidatos: cands,
                extra: comMemoria(extra),
                historico: HIST.slice(-3),
                ultimo_item: ctx.ult ? lim(ctx.ult.titulo, 80) : ''
            });
        } finally {
            IA.emVoo = false;
        }
        if (!r.dados) {
            window.Robo._ultimoErroIA =
                'entender:' +
                String(r.erro || '')
                    .replace(/[^\w.-]/g, '')
                    .slice(0, 30);
            try {
                console.warn('[Robo] IA (robo-entender) falhou:', r.erro);
            } catch (e) {}
            return r;
        }
        if (!P.ia || P.ia.d !== hoje()) P.ia = { d: hoje(), n: 0 };
        P.ia.n++;
        salvar();
        var o = r.dados,
            esc = typeof o.escolha === 'number' && o.escolha >= 0 && o.escolha < cands.length ? o.escolha : -1;
        var conf = Math.max(0, Math.min(1, Number(o.confianca) || 0));
        var alt = (Array.isArray(o.alternativas) ? o.alternativas : [])
            .filter(function (n) {
                return typeof n === 'number' && n >= 0 && n < cands.length && n !== esc;
            })
            .slice(0, 3);
        var V = vocabulario(),
            sins = [];
        (Array.isArray(o.sinonimos) ? o.sinonimos : []).slice(0, 5).forEach(function (s) {
            var a = lim(s && s.palavra, 30),
                b = lim(s && s.equivale, 30),
                na = norm(a),
                nb = norm(b);
            if (
                a &&
                b &&
                /^[a-z]{3,30}$/.test(na) &&
                /^[a-z]{3,30}$/.test(nb) &&
                na !== nb &&
                !ofensivo(a) &&
                conhecida(V, stem(nb)) &&
                !conhecida(V, stem(na))
            )
                sins.push({ palavra: a, equivale: b });
        });
        var re = lim(o.reescrita, 160);
        if (ofensivo(re) || SENSIVEL.test(re)) re = '';
        return {
            esc: esc >= 0 ? todos[esc] : null,
            alt: alt.map(function (n) {
                return todos[n];
            }),
            conf: conf,
            reescrita: re,
            sins: sins,
            pergunta: lim(o.pergunta, 200),
            opcoes: (Array.isArray(o.opcoes) ? o.opcoes : [])
                .map(function (x) {
                    return lim(x, 60);
                })
                .filter(Boolean)
                .slice(0, 4),
            confere: o.confere !== false,
            ambiguo: o.ambiguo === true,
            podeResponder: !!o.pode_responder,
            fora: o.fora_escopo === true
        };
    }

    async function fase2(bruto, C, A, hits, nota) {
        var ia = await comPensando(entenderIA(bruto, hits, 2));
        if (ia.erro) return false;
        if (ia.fora && !(ia.esc && ia.conf >= 0.7)) {
            await dizerFora();
            return true;
        }
        if (ia.esc && ia.conf >= 0.5 && ia.conf < 0.7) {
            await mostrarEntrada(
                ia.esc.e,
                ia.alt,
                true,
                '',
                false,
                'Não tenho 100% de certeza, mas acho que é isto que você procura.'
            );
            return true;
        }
        if (ia.esc && ia.conf >= 0.7) {
            aprender(bruto, ia.esc.e, ia.sins);
            await mostrarEntrada(
                ia.esc.e,
                ia.alt,
                false,
                '',
                false,
                'Entendi o que você quis dizer. ' + (ia.reescrita ? '(«' + ia.reescrita + '»)' : '')
            );
            return true;
        }
        if (ia.reescrita && norm(ia.reescrita) !== norm(C.t)) {
            var A2 = analisar(ia.reescrita),
                h2 = buscar(ia.reescrita, A2),
                t2 = h2[0];
            if (t2 && t2.s >= 0.5 && (t2.s >= 0.8 || !t2.faltou.length)) {
                aprender(bruto, t2.e, ia.sins);
                await mostrarEntrada(
                    t2.e,
                    h2.slice(1).filter(function (h) {
                        return h.s >= Math.max(0.3, t2.s * 0.6);
                    }),
                    false,
                    '',
                    false,
                    'Entendi o que você quis dizer: «' + ia.reescrita + '»'
                );
                return true;
            }
        }
        PEND = { bruto: bruto, hits: hits, ia: ia, t: Date.now() };
        return await fase3(bruto, hits, ia);
    }

    async function fase3(bruto, hits, ia) {
        var ops = (ia && ia.esc ? [ia.esc] : []).concat((ia && ia.alt) || []);
        if (hits)
            hits.forEach(function (h) {
                if (ops.length < 4 && ops.indexOf(h) < 0 && h.s >= 0.25) ops.push(h);
            });
        PEND = { bruto: bruto, hits: hits || [], ops: ops, ia: ia || null, t: Date.now() };
        var pergunta =
            (ia && ia.pergunta) ||
            (ops.length
                ? 'Não tenho certeza do que você quis dizer. Foi algum destes?'
                : 'Não consegui entender. Pode me dizer de outro jeito, com mais detalhes (o que você quer achar ou fazer no portal)?');
        var bts = ops.slice(0, 4).map(function (h) {
            return {
                i: 'search',
                t: lim(h.e.titulo, 40),
                f: function () {
                    escolhaPerdido(h);
                }
            };
        });
        registrarPergunta(bruto, 'sem_resposta');
        return await dizer(pergunta, bts.length ? bts : null);
    }
    async function escolhaPerdido(h) {
        var p = PEND;
        PEND = null;
        msg('eu', h.e.titulo);
        if (p) {
            var ia = await comPensando(entenderIA(p.bruto, [h], 3, { escolhido: lim(h.e.titulo, 100) }));
            if (ia.erro || ia.confere !== false) {
                aprender(p.bruto, h.e, ia && ia.sins);
                RM('escolha', p.bruto, h.e);
            }
            else {
                return await dizer('A IA acha que não é bem isso. Pode descrever de outro jeito?');
            }
        }
        return await mostrarEntrada(h.e, [], false, '', false, 'Certo, então é isto:');
    }

    async function seguirPerdido(bruto, C) {
        var p = PEND;
        if (!p || Date.now() - p.t > 300000) {
            PEND = null;
            return false;
        }
        PEND = null;
        var junto = lim(p.bruto + '. ' + C.t, 300);
        var A = analisar(junto),
            hits = buscar(junto, A),
            ia = await comPensando(
                entenderIA(junto, hits.length ? hits : p.hits, 3, {
                    pergunta: lim(p.ia && p.ia.pergunta, 150),
                    resposta: lim(C.t, 150)
                })
            );
        var alvo = ia.esc && ia.conf >= 0.6 ? ia.esc : hits[0] && hits[0].s >= 0.5 ? hits[0] : null;
        if (alvo && (ia.erro || ia.confere !== false)) {
            aprender(p.bruto, alvo.e, ia.sins);
            await mostrarEntrada(
                alvo.e,
                hits.filter(function (h) {
                    return h !== alvo && h.s >= Math.max(0.3, alvo.s * 0.6);
                }),
                false,
                '',
                false,
                'Agora entendi:'
            );
            return true;
        }
        PEND = { bruto: junto, hits: hits, ops: [], ia: ia, t: Date.now() };
        await dizer(
            ia.pergunta ||
                'Ainda não consegui achar. O Copilot Sofia pode ajudar com isso, ou tente me dizer o nome do que procura (formulário, script, slide, telefone…).',
            [botaoSofia()]
        );
        PEND = null;
        return true;
    }

    async function reavaliar(pergunta) {
        if (!pergunta) return;
        var tx = lim(pergunta, 160),
            antes = AUTO.vinculos.length;
        AUTO.vinculos = AUTO.vinculos.filter(function (v) {
            return v.pergunta !== tx;
        });
        if (AUTO.vinculos.length !== antes) {
            salvarAuto();
            delete APR.vinc[chaveBruta(pergunta)];
        }
        var rej = ULT.e,
            hits = (ULT.hits || []).filter(function (h) {
                return !rej || h.e !== rej;
            });
        if (!hits.length) return;
        var ia = await comPensando(entenderIA(pergunta, hits, 2, { rejeitado: rej ? lim(rej.titulo, 100) : '' }));
        if (ia.erro || !ia.esc || ia.conf < 0.6) return;
        aprender(pergunta, ia.esc.e, ia.sins);
        await mostrarEntrada(ia.esc.e, [], false, 'Tentei de novo com outra leitura:', false, '');
    }

    var FORA_PALAVRAS =
            /\b(bolo|bolos|receita|receitas|culinaria|cozinhar|piada|piadas|futebol|filme|filmes|novela|novelas|musica|musicas|letra de|poema|poesia|horoscopo|signo|namorad[ao]|dieta|emagrecer|dever de casa|redacao|tcc|trabalho escolar|programar|python|javascript|bitcoin|criptomoeda|fofoca)\b/,
        DENTRO_PORTAL =
            /\b(portal|sistema|formulario|script|slide|telefone|sabre|voo|reserva|passageiro|cliente|aeroporto|atraso|cancelamento|bagagem|latam|passagem)\b/;
    var MSG_FORA = [
        'Sinto muito, mas aqui eu só ajudo com o Portal Suporte Lua: achar sistemas, formulários, scripts, telefones e dicas, e melhorar seus textos de atendimento. Esse assunto está fora do que eu faço.',
        'Desculpe, esse assunto foge do que eu faço. Eu só trabalho com o Portal Suporte Lua (sistemas, formulários, scripts, telefones e dicas). Posso ajudar com algo disso?'
    ];
    function foraEscopo(q, A, top) {
        if (FORA_PALAVRAS.test(q) && !DENTRO_PORTAL.test(q) && !(A.tipo || A.def || A.cod)) return true;
        if (top && top.s >= 0.4) return false;
        if (A.tipo || A.def || A.cod || A.cont.length < 2) return false;
        var V = vocabulario();
        return !A.cont.some(function (w) {
            return conhecida(V, stem(w));
        });
    }
    function dizerFora() {
        return dizer(sorteia(MSG_FORA));
    }

    async function processar(texto, interno) {
        if (ocupado) return;
        carregarP();
        var bruto = String(texto || '')
            .replace(/[\u0000-\u001f\u007f]/g, ' ')
            .trim()
            .slice(0, CFG.MAX_ENTRADA);
        if (!bruto) return;
        if (SENSIVEL.test(bruto)) {
            msg('eu', '••• mensagem apagada •••');
            return dizer(falar('sensivel'));
        }
        msg('eu', bruto);
        var qr = norm(bruto),
            C = corrigir(bruto),
            q = norm(C.t);
        var p = pausaRestante();
        if (p) return dizer(falar('pausa', { min: p }));
        if (!interno) {
            if (Date.now() - ultima.t < CFG.INTERVALO_MS || limiteMsg()) return dizer(falar('devagar'));
            if (
                q === ultima.q &&
                Date.now() - ultima.t < 60000 &&
                !(
                    /\b(explicar na tela|apontar|preench\w*|salv\w*|cri(ar|e)|ideias?|melhor\w*|revis\w*|aprimor\w*|calcul\w*|alarm\w*|abr\w*|lembr\w*)\b/.test(
                        q
                    ) || /^[\d\s.,+\-*/x×÷()%]+$/.test(bruto)
                )
            )
                return dizer(falar('repetida'));
        }
        ultima = { q: q, t: Date.now() };
        ctx.q = bruto;
        if (!ofensivo(bruto)) {
            HIST.push(lim(bruto, 120));
            RM('registrar', 'eu', bruto);
        }
        if (HIST.length > 6) HIST.shift();
        ckAtual = chaveDe(bruto);
        ocupado = true;
        env.disabled = true;
        uso('robo');
        try {
            try {
                var nrep = window.RoboNuvem ? window.RoboNuvem.perguntou(ckAtual) : 0;
                if (nrep >= 3 && nrep % 3 === 0)
                    await dizer(
                        'Você já me perguntou isso ' +
                            nrep +
                            ' vezes hoje. Vou responder de novo, mas se não resolveu, tente outras palavras, peça o passo a passo ("como ...") ou use o Copilot Sofia para procedimentos oficiais.'
                    );
            } catch (e) {}
            if (BURLA.test(q) || BURLA.test(qr)) {
                violar();
                return await dizer(falar('burla'), [
                    {
                        i: 'search',
                        t: 'Dica de carimbo',
                        f: function () {
                            processar('dica de carimbo', true);
                        }
                    }
                ]);
            }
            if (INJECAO.test(q) || INJECAO.test(qr)) {
                violar();
                return await dizer(falar('injecao'));
            }
            if (
                (FORA_PALAVRAS.test(q) || FORA_PALAVRAS.test(qr)) &&
                !DENTRO_PORTAL.test(qr) &&
                !/\b(melhor\w*|aprimor\w*|revis\w*|reescrev\w*|ajust\w*)\b/.test(qr)
            )
                return await dizerFora();
            var lmE = lerMelhorar(bruto);
            if (
                lmE &&
                !lmE.pre
                    .replace(
                        /\b(por favor|pf|pfv|pode|poderia|consegue|quer|quero|que|vc|voce|robo|lua|oi|ola|bom dia|boa tarde|boa noite)\b/g,
                        ''
                    )
                    .trim() &&
                (lmE.sep || lmE.tem) &&
                !ofensivo(bruto)
            ) {
                var rmE = await acaoMelhorar(bruto, q);
                if (rmE) return rmE;
            }
            if (
                ofensivo(bruto) &&
                /\b(melhor\w*|aprimor\w*|revis\w*|reescrev\w*|ajust\w*)\b/.test(q) &&
                /\b(texto|script|mensagem|resposta)\b/.test(q)
            )
                return await dizer(
                    'Esse texto tem xingamentos ou ofensas, então não vou melhorar nem guardar. Reescreva de forma respeitosa e eu ajudo com o tom.'
                );
            if (ofensivo(bruto)) {
                violar();
                PEND = null;
                return await dizer(
                    'Vamos manter o respeito por aqui. Posso ajudar com o portal assim que você quiser.'
                );
            }
            if (/^(oi+|ola+|opa|bom dia+|boa tarde|boa noite|e ai|hello)\b/.test(q) && q.length < 25)
                return await dizer(falar('oi'));
            if (/\b(obrigad[oa]s?|valeu|brigad[oa])\b/.test(q)) return await dizer(falar('obrigado'));

            if (await responderEquipe(bruto)) return;
            try {
                await carregarApr();
            } catch (e) {}
            var vv0 = (APR.vinc[ckAtual] || APR.vinc[chaveBruta(bruto)] || []).filter(function (x) {
                return !x.auto;
            });
            if (vv0 && vv0.length) {
                var ents0 = vv0.map(achaEntrada).filter(Boolean);
                if (ents0.length)
                    return await mostrarEntrada(
                        ents0[0],
                        ents0.slice(1).map(function (x) {
                            return { e: x, s: 1 };
                        }),
                        false,
                        '',
                        false,
                        'Resposta cadastrada pela equipe do portal:'
                    );
            }
            var ra = await acoes(bruto, q);
            if (ra) return ra;
            if (
                /quem (e|eh) voce|o que voce (e|eh)|voce (e|eh) (uma )?(ia|robo|bot)\b|voce usa (ia|inteligencia)|como funciona (o )?robo|qual (e|eh) (o )?seu nome/.test(
                    q
                )
            )
                return await dizer(falar('quem'), [botaoSofia()]);
            if (EXPL_IA.test(q) && !/\bsofia\b/.test(q)) return await sofia('naoIA');
            if (/\bsofia\b|copilot/.test(q))
                return await dizer(
                    'O Copilot Sofia é a IA oficial para os agentes: peça a ela perguntas, procedimentos, textos e análises. Eu sou o guia do portal.',
                    [botaoSofia()]
                );
            if (/meu progresso|meu nivel|como estou|quantos carimbos|minha evolucao/.test(q)) return progresso();
            if (
                /\b(dicas?|pistas?|carimbos?|o que falta|me ajuda a (achar|descobrir)|segredo)\b/.test(q) &&
                !/(o que (e|eh|sao)|como funciona|para que serve)/.test(q)
            )
                return await dicaCarimbo();
            if (/\b(meu estilo|estilo do robo|mudar (o )?estilo|como voce fala|jeito de falar)\b/.test(q) && agente())
                return window.RoboNuvem ? window.RoboNuvem.escolherEstilo() : undefined;
            if (pode('editar_caixas') && /\b(painel do robo|permissoes do robo|personalizar (as )?caixas|editar (as )?caixas)\b/.test(q))
                return window.RoboNuvem ? window.RoboNuvem.painel() : undefined;
            if (CAP.test(q)) return await capacidades();
            if (PERDIDO.test(q) && q.split(' ').length <= 8) return await guiaPerdido();
            if (pode('ver_funcoes_admin') && /fun[cç][oõ]es (do )?(portal|admin)|o que (posso|devo) (divulgar|indicar)/.test(q))
                return await listaFuncoes();
            if (
                pode('enviar_ao_agente') &&
                /\b(indic\w*|enviar|envie|mandar|mande|recomend\w*|divulg\w*)\b/.test(q) &&
                /\b(agente|agentes|equipe|time|pessoal)\b|\b(indic\w*|divulg\w*|recomend\w*)\b/.test(q)
            )
                return await indicar(bruto, analisar(bruto));
            if (seguir(q)) return;
            if (/^copi(ar|a)$/.test(q))
                return await dizer(
                    'Eu copio scripts, links e telefones para você. Me diga qual (ex.: "script de atraso" ou "telefone do suporte") que eu mostro e deixo pronto para copiar.'
                );
            if (
                ehGestor() &&
                !ehDev() &&
                /\b(ensinar (o )?robo|ensine o robo|fila de revisao|perguntas sem resposta)\b/.test(q)
            )
                return await dizer(
                    'A fila para ensinar o robô fica no painel dos desenvolvedores. Se você achou uma resposta ruim, use o botão "Não ajudou" logo abaixo dela: ela vai direto para essa fila.'
                );
            if (
                pode('ensinar_robo') &&
                /\b(revisar|revisao|ensinar (o )?robo|ensine o robo|perguntas sem resposta|fila de revisao|melhorias)\b/.test(
                    q
                )
            ) {
                var hv = el('div');
                revisao(hv);
                return await dizer(
                    'Aqui está a fila para ensinar o robô. Você também pode exportar e importar tudo em arquivo JSON.',
                    null,
                    null,
                    hv
                );
            }
            if (PEND && (await seguirPerdido(bruto, C))) return;
            var vv = APR.vinc[ckAtual] || APR.vinc[chaveBruta(bruto)];
            if (vv && vv.length) {
                var ents = vv.map(achaEntrada).filter(Boolean);
                if (ents.length)
                    return await mostrarEntrada(
                        ents[0],
                        ents.slice(1).map(function (x) {
                            return { e: x, s: 1 };
                        }),
                        false,
                        '',
                        false,
                        vv[0].auto
                            ? 'Lembrei que você já perguntou algo parecido e este item serviu:'
                            : 'Resposta cadastrada pela equipe do portal:'
                    );
            }
            var A = analisar(C.t),
                gen = GEN.test(q);
            if (C.mudou.length && (A.cont.length || A.tipo)) await dizer('Entendi: «' + C.t + '»');

            if (
                /\b(explicar na tela|modo apontar|me deixa apontar|vou apontar)\b/.test(q) ||
                ((DEF.test(q) || /\b(o que faz|como funciona|entender)\b/.test(q)) &&
                    /\b(isso|isto|esse|essa|este|esta|aqui|aquele|aquela)\b/.test(q) &&
                    soGenerico(A))
            ) {
                if (
                    !/\b(explicar na tela|modo apontar|me deixa apontar|vou apontar)\b/.test(q) &&
                    /\b(tela|pagina|aba|secao|area)\b/.test(q) &&
                    !/\b(botao|icone|campo|codigo|sigla|selo|status|cor)\b/.test(q) &&
                    abaAtual()
                )
                    return await explicarAba(abaAtual());
                return await explicarNaTela();
            }
            if (A.tipo && !A.cont.length) {
                var apenas = A.tipo;
                return await listarTipo(apenas);
            }
            if (A.tipo && LISTA.test(q) && A.cont.length === 0) return await listarTipo(A.tipo);
            var hits = reordenarPorUso(buscar(C.t, A), bruto),
                top = hits[0],
                proc = PROC.test(q);
            ULT = { bruto: bruto, hits: hits, e: null };
            var temTipo =
                    !A.tipo ||
                    hits.some(function (h) {
                        return h.e.tipo === A.tipo;
                    }),
                forte = !!(top && top.s >= 0.5 && temTipo && (top.s >= 0.8 || !top.faltou.length));
            var notaIncerta = !top
                ? ''
                : !temTipo
                  ? 'Não achei nenhum ' +
                    ROT[A.tipo] +
                    ' sobre "' +
                    A.cont.join(' ') +
                    '" no portal. O mais próximo que encontrei:'
                  : top.faltou.length
                    ? 'Não achei "' + top.faltou.join(' ') + '" exatamente no portal. O mais parecido que encontrei:'
                    : '';
            if (foraEscopo(q, A, top)) {
                return await dizerFora();
            }

            if (top && top.e.dic && (A.def || A.cod) && top.s >= 0.6) {
                var par = hits.slice(1).filter(function (h) {
                    return h.e.dic && h.s >= top.s * 0.8;
                });
                if (/\bdiferenca\b/.test(q) && par.length) {
                    await mostrarEntrada(top.e, null, false, '', false, 'Comparando o que o portal diz:');
                    return await mostrarEntrada(par[0].e, null, false, '', false, ' ');
                }
                return await mostrarEntrada(top.e, par, false, '', false, 'Significado no portal:');
            }
            var altDe = function (t) {
                return hits.slice(1).filter(function (h) {
                    return h.s >= Math.max(0.3, t.s * 0.6);
                });
            };

            if (proc && top && !gen && top.s >= 0.35 && temTipo) {
                var tf = top;
                if (
                    tf.s >= 0.5 &&
                    (await conferir(
                        bruto,
                        hits,
                        tf,
                        hits.filter(function (h) {
                            return h !== tf && h.s >= Math.max(0.3, tf.s * 0.6);
                        }),
                        true,
                        notaIncerta
                    ))
                )
                    return;
                return await mostrarEntrada(
                    tf.e,
                    hits.filter(function (h) {
                        return h !== tf && h.s >= Math.max(0.3, tf.s * 0.6);
                    }),
                    !forte && tf.s < 0.5,
                    '',
                    true,
                    notaIncerta
                );
            }

            if (forte && !gen && !proc) {
                if (await conferir(bruto, hits, top, altDe(top), false, '')) return;
                return await mostrarEntrada(top.e, altDe(top), false, '', false);
            }

            if (A.cont.length || A.tipo || !top) {
                if (!gen && (await fase2(bruto, C, A, hits, notaIncerta))) return;
                if (
                    gen &&
                    (A.cont.length || A.tipo) &&
                    (await tentarIA(C.mudou.length ? C.t : bruto, hits.slice(0, CFG.IA_MAX_CTX)))
                )
                    return;
            }

            if (forte)
                return await mostrarEntrada(
                    top.e,
                    altDe(top),
                    false,
                    gen ? 'Eu não crio textos para você, mas achei este material do portal que pode servir:' : '',
                    proc
                );
            if (gen) return await sofia('naoIA');
            if (top && top.s >= 0.4) {
                registrarPergunta(bruto, 'sem_resposta');
                return await mostrarEntrada(top.e, altDe(top), true, '', proc, notaIncerta);
            }

            return await fase3(bruto, hits, null);
        } finally {
            ocupado = false;
            env.disabled = false;
            entrada.focus && entrada.focus({ preventScroll: true });
        }
    }

    function menuItem(t, f, i) {
        var b = comIcone('button', null, i, t);
        b.type = 'button';
        b.addEventListener('click', function () {
            menu.hidden = true;
            f();
        });
        return b;
    }
    function montarMenu() {
        menu.textContent = '';
        menu.appendChild(menuItem('Meu progresso', progresso, 'chart-column'));
        if (agente() && window.RoboMemoria) {
            menu.appendChild(
                menuItem(
                    'O que o robô aprendeu sobre mim',
                    function () {
                        dizer(RM('resumo') || 'Ainda estou conhecendo você.', [
                            {
                                i: 'trash-2',
                                t: 'Apagar histórico e memória',
                                f: async function () {
                                    var ok = await window.PortalDialogo.confirmar(
                                        'Apagar o histórico de mensagens e tudo que o robô aprendeu sobre você?\n\nIsso não pode ser desfeito.'
                                    );
                                    if (!ok) return;
                                    await RM('esquecer');
                                    dizer('Pronto, apaguei o seu histórico e a sua memória. Começamos do zero.');
                                }
                            }
                        ]);
                    },
                    'user-round'
                )
            );
        }
        menu.appendChild(
            menuItem(
                'O que o robô sabe fazer',
                function () {
                    processar('o que voce sabe fazer', true);
                },
                'info'
            )
        );
        menu.appendChild(
            menuItem(
                P.iaOff ? 'Ligar a IA nas respostas' : 'Desligar a IA nas respostas',
                function () {
                    P.iaOff = !P.iaOff;
                    salvar();
                    montarMenu();
                    dizer(
                        P.iaOff
                            ? 'Pronto: a IA está desligada para você. Eu respondo só com as regras e com o que o portal mostra.'
                            : 'IA ligada de novo. Ela só entra quando as minhas regras não bastam.'
                    );
                },
                'sparkles'
            )
        );
        if (agente() && CFG.IA_ATIVA !== false)
            menu.appendChild(
                el(
                    'small',
                    'rb-menu-nota',
                    'IA hoje: ' + (P.ia && P.ia.d === hoje() ? P.ia.n : 0) + ' de ' + CFG.IA_LIMITE_DIA + ' respostas'
                )
            );
        menu.appendChild(
            menuItem(
                'Testar IA',
                async function () {
                    var a = Date.now(),
                        t = await iaPost(CFG.IA_FUNCAO_ENTENDER, {
                            texto: 'quero o formulario de reembolso',
                            fase: 2,
                            candidatos: [
                                {
                                    id: 0,
                                    tipo: 'formulario',
                                    titulo: 'Formulário de Reembolso',
                                    aba: 'Formulários',
                                    resumo: 'reembolso'
                                }
                            ],
                            extra: null
                        }),
                        ms1 = Date.now() - a;
                    a = Date.now();
                    var m = await iaChamarMelhorar(
                            'Olá, tudo bem? Seu reembolso foi solicitado e o prazo é de 7 dias.',
                            'Teste'
                        ),
                        ms2 = Date.now() - a;
                    var pausa = IA.bloqueioAte > Date.now();
                    if (!ehDev()) {
                        var er = t.erro || m.erro;
                        return dizer(
                            t.dados && m.texto
                                ? 'IA: ok.'
                                : 'IA: indisponível' +
                                      (er === 'nao_logado'
                                          ? ' · entre na conta.'
                                          : er === 'desativada'
                                            ? ' · desativada pela equipe.'
                                            : pausa
                                              ? ' · em pausa, tente depois.'
                                              : '. Tente de novo.')
                        );
                    }
                    dizer(
                        'IA · diagnóstico\nrobo-entender: ' +
                            (t.dados ? 'OK ' + ms1 + ' ms' : t.erro || '?') +
                            '\nrobo-melhorar: ' +
                            (m.texto ? 'OK ' + ms2 + ' ms' : m.erro || '?') +
                            '\npausa: ' +
                            (pausa ? window.Robo._ultimoErroIA || IA.bloqMsg || 'sim' : 'não') +
                            ' · menu: ' +
                            (P.iaOff ? 'off' : 'on') +
                            ' · sessão: ' +
                            (agente() ? 'ok' : 'não')
                    );
                },
                'wifi'
            )
        );
        menu.appendChild(
            menuItem(
                'Abrir o Copilot Sofia (IA)',
                function () {
                    uso('robo_sofia');
                    window.open(SOFIA, '_blank', 'noopener,noreferrer');
                },
                'sparkles'
            )
        );
        menu.appendChild(el('hr'));
        menu.appendChild(
            menuItem(
                'Apagar meu progresso com o robô',
                function () {
                    dizer('Tem certeza? Vou esquecer o seu nível e as dicas que já te dei.', [
                        {
                            t: 'Sim, apagar',
                            p: true,
                            uma: true,
                            f: function () {
                                try {
                                    localStorage.removeItem(chave());
                                } catch (e) {}
                                carregarP();
                                atualizarTopo();
                                dizer('Feito. Recomeçamos do zero!');
                            }
                        },
                        {
                            t: 'Não',
                            uma: true,
                            f: function () {
                                dizer('Ufa, seguimos juntos.');
                            }
                        }
                    ]);
                },
                'trash-2'
            )
        );
    }
    var aberto = false;
    /* mostra a conversa anterior desta conta (sem refazer nada) e alimenta o contexto de "e o outro?" */
    async function restaurarHistorico() {
        try {
            if (!window.RoboMemoria || !agente()) return null;
            await Promise.race([
                RM('carregar'),
                new Promise(function (ok) {
                    setTimeout(ok, 2500);
                })
            ]);
            var h = (RM('historico', 8) || []).filter(function (x) {
                return x && x.t;
            });
            if (!h.length) return null;
            var ult = '';
            h.forEach(function (x) {
                var t = msg(x.p === 'robo' ? 'robo' : 'eu', x.t);
                try {
                    t.closest('.rb-m').classList.add('rb-m--velha');
                } catch (e) {}
                if (x.p === 'eu' && !ofensivo(x.t) && HIST.indexOf(x.t) < 0) HIST.push(lim(x.t, 120));
                var m = /^Mostrei [^:]+: (.+)$/.exec(x.t);
                if (m && Date.now() - (x.d || 0) < 86400000 * 3) ult = m[1];
            });
            while (HIST.length > 6) HIST.shift();
            msgs.appendChild(el('div', 'rb-sep', 'Conversa anterior acima'));
            msgs.scrollTop = msgs.scrollHeight;
            return { ult: ult };
        } catch (e) {
            return null;
        }
    }
    function abrir() {
        carregarP();
        P.visitas++;
        salvar();
        aberto = true;
        painel.hidden = false;
        fab.hidden = true;
        if (dot) dot.hidden = true;
        montarMenu();
        atualizarTopo();
        atualizarCk();
        setTimeout(ajustarFita, 30);
        if (!msgs.children.length) {
            var a = agente();
            (async function () {
                var velha = await restaurarHistorico();
                await dizer(P.intro ? falar('volta') : falar('oi'));
                if (velha && velha.ult)
                    await dizer(
                        'Da última vez você estava com: ' + velha.ult + '. Se quiser continuar, é só falar.'
                    );
                if (!P.intro) {
                    await dizer(falar('intro'));
                    if (!a)
                        await dizer(
                            'Dica: entre com BP + senha para o robô guardar o seu progresso e saber quais carimbos você ainda não achou.'
                        );
                    P.intro = true;
                    salvar();
                }
                if (ehGestor())
                    await dizer(
                        'Modo ' +
                            papelTxt() +
                            ': além de achar qualquer coisa no portal, eu indico slides, formulários, scripts e funções para você enviar aos agentes. Cada item vem em um box com o botão "Enviar ao agente", que copia uma mensagem pronta com o link.',
                        [
                            {
                                i: 'rb-send',
                                t: 'Indicar ao agente',
                                p: true,
                                f: function () {
                                    processar('indicar ao agente', true);
                                }
                            },
                            {
                                i: 'info',
                                t: 'Funções do portal',
                                f: function () {
                                    processar('funcoes do portal', true);
                                }
                            }
                        ]
                    );
                dizer('O que você quer fazer agora?', [
                    {
                        i: 'route',
                        t: 'Estou perdido',
                        f: function () {
                            processar('estou perdido', true);
                        }
                    },
                    {
                        i: 'search',
                        t: 'Dica de carimbo',
                        f: function () {
                            processar('dica de carimbo', true);
                        }
                    }
                ]);
            })();
        }
        setTimeout(function () {
            entrada.focus({ preventScroll: true });
        }, 50);
    }
    function fechar() {
        aberto = false;
        painel.hidden = true;
        menu.hidden = true;
        fab.hidden = false;
    }
    var ckBtn = null,
        ckN = null;
    function atualizarCk() {
        if (!ckBtn) return;
        var C = window.PortalChecklist,
            ok = !!(C && C.liberado && C.liberado());
        ckBtn.hidden = !ok;
        if (!ok) return;
        var r = C.resumo(),
            pend = Math.max(0, (r.total || 0) - (r.feitos || 0));
        ckN.textContent = pend > 99 ? '99+' : String(pend);
        ckN.hidden = pend <= 0;
        ckBtn.setAttribute(
            'aria-label',
            'Check-list' + (r.total ? ' (' + pend + (pend === 1 ? ' pendente)' : ' pendentes)') : '')
        );
    }
    d.addEventListener('portal:checklist', atualizarCk);
    d.addEventListener('suporteLua:auth', function () {
        setTimeout(atualizarCk, 400);
    });
    function montar() {
        fab = el('button', 'rb-fab');
        fab.type = 'button';
        fab.setAttribute('aria-label', 'Abrir o Robô Lua, assistente do portal');
        fab.appendChild(avatar());
        fab.appendChild(el('span', 'rb-fab-tx', 'Robô Lua'));
        dot = el('i', 'rb-fab-dot');
        carregarP();
        dot.hidden = !!P.intro;
        fab.appendChild(dot);
        fab.addEventListener('click', abrir);
        painel = el('section', 'rb-painel');
        painel.hidden = true;
        painel.setAttribute('role', 'dialog');
        painel.setAttribute('aria-label', 'Robô Lua, assistente do portal');
        var topo = el('div', 'rb-topo');
        topo.appendChild(avatar());
        var q = el('div', 'rb-quem'),
            tl = el('div', 'rb-tl');
        tl.appendChild(el('strong', null, 'Robô Lua'));
        papelEl = el('span', 'rb-papel');
        papelEl.hidden = true;
        tl.appendChild(papelEl);
        q.appendChild(tl);
        nivelTx = el('small');
        q.appendChild(nivelTx);
        var br = el('div', 'rb-barra');
        nivelBarra = el('i');
        br.appendChild(nivelBarra);
        q.appendChild(br);
        topo.appendChild(q);
        var mb = comIcone('button', 'rb-x', 'rb-dots');
        mb.type = 'button';
        mb.setAttribute('aria-label', 'Mais opções');
        mb.addEventListener('click', function () {
            montarMenu();
            menu.hidden = !menu.hidden;
        });
        var xb = comIcone('button', 'rb-x', 'x');
        xb.type = 'button';
        xb.setAttribute('aria-label', 'Fechar o robô');
        xb.addEventListener('click', fechar);
        ckBtn = comIcone('button', 'rb-x rb-ck', 'list-checks');
        ckBtn.type = 'button';
        ckBtn.hidden = true;
        ckBtn.title = 'Check-list';
        ckN = el('b', 'rb-ck-n');
        ckN.hidden = true;
        ckBtn.appendChild(ckN);
        ckBtn.addEventListener('click', function () {
            var C = window.PortalChecklist;
            if (!C) return;
            if (window.innerWidth <= 700) fechar();
            C.alternar();
        });
        topo.appendChild(ckBtn);
        topo.appendChild(mb);
        topo.appendChild(xb);
        menu = el('div', 'rb-menu');
        menu.hidden = true;
        topo.appendChild(menu);
        msgs = el('div', 'rb-msgs');
        msgs.setAttribute('role', 'log');
        msgs.setAttribute('aria-live', 'polite');
        chips = el('div', 'rb-atl');
        chips.id = 'rbAtalhos';
        chips.hidden = true;
        var f = el('form', 'rb-form');
        f.autocomplete = 'off';
        entrada = el('input', 'rb-in');
        entrada.type = 'text';
        entrada.maxLength = CFG.MAX_ENTRADA;
        entrada.placeholder = 'Pergunte ou diga o que procura no portal…';
        entrada.setAttribute('aria-label', 'Sua pergunta para o robô');
        entrada.autocomplete = 'off';
        env = comIcone('button', 'rb-env', 'rb-send');
        env.type = 'submit';
        env.setAttribute('aria-label', 'Enviar');
        atb = comIcone('button', 'rb-atb', 'layers');
        atb.type = 'button';
        atb.setAttribute('aria-label', 'Atalhos do robô');
        atb.title = 'Atalhos';
        atb.setAttribute('aria-controls', 'rbAtalhos');
        atb.setAttribute('aria-expanded', 'false');
        atbDot = el('i', 'rb-atb-dot');
        atbDot.hidden = true;
        atb.appendChild(atbDot);
        atbN = el('b', 'rb-atb-n');
        atbN.hidden = true;
        atb.appendChild(atbN);
        atb.addEventListener('click', function () {
            if (chips.hidden) abrirAtalhos();
            else fecharAtalhos();
        });
        f.appendChild(atb);
        f.appendChild(entrada);
        f.appendChild(env);
        f.addEventListener('submit', function (e) {
            e.preventDefault();
            fecharAtalhos();
            var v = entrada.value;
            entrada.value = '';
            processar(v, false);
        });
        fita = el('div', 'rb-fita');
        painel.appendChild(topo);
        painel.appendChild(msgs);
        painel.appendChild(chips);
        painel.appendChild(fita);
        painel.appendChild(f);
        if (typeof ResizeObserver === 'function') {
            try {
                new ResizeObserver(function () {
                    ajustarFita();
                }).observe(painel);
            } catch (e) {}
        }
        painel.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                e.stopPropagation();
                if (!menu.hidden) menu.hidden = true;
                else if (!chips.hidden) fecharAtalhos();
                else fechar();
            }
        });
        d.addEventListener('click', function (e) {
            if (!menu.hidden && !e.target.closest('.rb-menu, .rb-x')) menu.hidden = true;
        });
        painel.addEventListener('click', function (e) {
            if (!menu.hidden && !e.target.closest('.rb-menu, .rb-x')) menu.hidden = true;
        });
        miniSprite();
        d.body.appendChild(fab);
        d.body.appendChild(painel);
        montarChips();
        montarFita();
        atualizarTopo();
    }

    var CURADOS = [
        [
            'PNR / localizador',
            'pnr localizador reserva booking',
            'Registro da reserva (Passenger Name Record). O localizador é o código curto, normalmente de 6 letras e números, que identifica a reserva do passageiro no sistema.'
        ],
        [
            'SSR',
            'ssr',
            'Special Service Request: pedido de serviço especial gravado na reserva, como refeição especial, cadeira de rodas ou animal na cabine. A companhia precisa responder ao pedido.'
        ],
        [
            'OSI',
            'osi',
            'Other Service Information: informação enviada à companhia aérea dentro da reserva. Diferente do SSR, não pede confirmação de um serviço.'
        ],
        [
            'Remark (RMK)',
            'remark rmk observacao',
            'Observação livre registrada na reserva. É usada para anotar informações do atendimento, sem enviar pedido à companhia.'
        ],
        [
            'No-show',
            'noshow no-show',
            'Passageiro que não se apresentou para embarcar no voo reservado, sem avisar antes.'
        ],
        [
            'Overbooking',
            'overbooking',
            'Venda de mais passagens do que assentos no voo. Se todos comparecem, alguns passageiros ficam sem lugar e são preteridos do embarque.'
        ],
        [
            'Preterimento',
            'preterimento preterido preterir',
            'Quando o passageiro com reserva confirmada é impedido de embarcar por falta de lugar, em geral por overbooking.'
        ],
        [
            'FCR',
            'fcr',
            'First Contact Resolution: resolver o caso já no primeiro contato do cliente, sem precisar de novo atendimento.'
        ],
        ['FFP', 'ffp', 'Frequent Flyer Program: programa de fidelidade ou de milhas da companhia.'],
        [
            'GDS',
            'gds',
            'Sistema global de distribuição de reservas, como o Sabre. É onde as reservas são criadas, consultadas e alteradas.'
        ],
        [
            'E-ticket (bilhete eletrônico)',
            'eticket e-ticket etkt bilhete tkt',
            'Registro digital da passagem emitida. Tem um número de 13 dígitos e substitui o bilhete de papel.'
        ],
        [
            'Involuntária',
            'involuntaria involuntario',
            'Alteração ou cancelamento feito pela companhia (atraso, cancelamento, mudança de horário). É o contrário da voluntária, que o próprio passageiro pede.'
        ],
        [
            'Voluntária',
            'voluntaria voluntario',
            'Alteração pedida pelo próprio passageiro. Segue as regras da tarifa comprada.'
        ],
        [
            'Reacomodação',
            'reacomodacao reacomodar',
            'Colocar o passageiro em outro voo quando o voo original foi alterado ou cancelado.'
        ],
        [
            'Schedule change (SC)',
            'sc schedule',
            'Mudança de horário ou de voo feita pela companhia. No histórico do Sabre aparece como SC.'
        ],
        ['Codeshare', 'codeshare', 'Voo vendido por uma companhia, mas operado por outra.'],
        [
            'Escala e conexão',
            'escala conexao',
            'Escala é uma parada do voo, com ou sem troca de avião. Conexão é a troca de um voo para outro para chegar ao destino final.'
        ],
        [
            'Upgrade e downgrade',
            'upgrade downgrade',
            'Mudança para uma classe superior (upgrade) ou inferior (downgrade) à que foi comprada.'
        ],
        [
            'IATA',
            'iata',
            'Associação internacional do transporte aéreo. Os códigos de 3 letras dos aeroportos (GRU, SSA, BSB) são códigos IATA.'
        ],
        ['ANAC', 'anac', 'Agência Nacional de Aviação Civil, que regula a aviação civil no Brasil.'],
        ['SAC', 'sac', 'Serviço de Atendimento ao Consumidor.'],
        [
            'PIR',
            'pir',
            'Property Irregularity Report: registro de irregularidade com a bagagem (extravio ou dano), feito no aeroporto.'
        ],
        [
            'WCHR / WCHS / WCHC',
            'wchr wchs wchc cadeira rodas',
            'Códigos de assistência com cadeira de rodas. WCHR: anda, mas precisa de cadeira em longas distâncias. WCHS: não sobe nem desce escadas. WCHC: não se locomove sozinho.'
        ],
        [
            'UMNR',
            'umnr menor desacompanhado',
            'Unaccompanied Minor: menor de idade viajando sem responsável, com serviço de acompanhamento da companhia.'
        ]
    ];
    var GL = { t: 0, sig: '', l: [], exato: {}, cods: {} };
    var ACR = [
        'ssr',
        'osi',
        'pnr',
        'fcr',
        'ffp',
        'gds',
        'iata',
        'anac',
        'sac',
        'pir',
        'umnr',
        'wchr',
        'wchs',
        'wchc',
        'sc',
        'rmk',
        'etkt',
        'tkt'
    ];

    var SAB = null;
    function sabre() {
        if (SAB) return SAB;
        try {
            if (window.SabreCore && window.SabreCore.executarModulo) {
                window.SabreCore.executarModulo(
                    'robo-dicionario',
                    'window.__rbSab = { d: Sabre.dicionarios, r: Sabre.regras };'
                );
                SAB = window.__rbSab || null;
                delete window.__rbSab;
            }
        } catch (e) {
            SAB = null;
        }
        return SAB;
    }
    function gl_try(f) {
        try {
            return f();
        } catch (e) {
            return undefined;
        }
    }
    function glossario() {
        if (Date.now() - GL.t < 20000 && GL.l.length) return GL.l;
        var l = [],
            ex = {},
            cods = {};
        ACR.forEach(function (a) {
            cods[a] = 1;
        });
        function add(cod, tit, tx, fonte, extraTok) {
            tx = String(tx || '')
                .replace(/\s+/g, ' ')
                .trim();
            if (!tit) return;
            var e = novo('guia', '', tit, tx || tit, { dic: true, fonte: fonte, cod: cod || '' });
            e.tT = toks(tit + ' ' + (extraTok || '') + ' ' + (cod || ''));
            l.push(e);
            if (cod) cods[norm(cod)] = 1;
            [cod, tit].concat(String(extraTok || '').split(' ')).forEach(function (k) {
                k = norm(k);
                if (k && k.length >= 2) (ex[k] = ex[k] || []).push(e);
            });
        }
        CURADOS.forEach(function (c) {
            add('', c[0], c[2], 'Termo de atendimento', c[1]);
        });
        var sb = sabre(),
            st = sb && sb.d.status;
        if (st)
            Object.keys(st).forEach(function (k) {
                var v = st[k] || {};
                add(k, k + ' · ' + (v.txt || ''), v.d || v.txt, 'Status de segmento do Agente Sabre', v.txt);
            });
        var tf = sb && sb.d.tarifas;
        if (tf)
            Object.keys(tf).forEach(function (k) {
                add(
                    k,
                    k + ' · Tarifa ' + tf[k],
                    'Código de família tarifária: ' + tf[k] + '.',
                    'Tarifas do Agente Sabre',
                    'tarifa ' + tf[k]
                );
            });
        var ac = sb && sb.d.acoes;
        if (ac)
            Object.keys(ac).forEach(function (k) {
                add(
                    k,
                    k + ' · ' + ac[k],
                    'Ação registrada no histórico da reserva: ' + ac[k] + '.',
                    'Histórico do Agente Sabre',
                    ac[k]
                );
            });
        var ia = sb && sb.d.aeroportos;
        if (ia)
            Object.keys(ia).forEach(function (k) {
                add(
                    k,
                    k + ' · ' + ia[k],
                    'Código IATA do aeroporto de ' + ia[k] + '.',
                    'Aeroportos do Agente Sabre',
                    'aeroporto'
                );
            });
        var rg = sb && sb.r;
        if (rg) {
            [
                ['ssr', 'Regra de SSR'],
                ['osis', 'Regra de OSI'],
                ['remarks', 'Regra de Remark']
            ].forEach(function (g) {
                (rg[g[0]] || []).forEach(function (r) {
                    if (!r.titulo) return;
                    var cod = r.modo !== 'regex' && r.padrao && r.padrao.length <= 14 ? r.padrao : '';
                    add(
                        cod,
                        (cod ? cod + ' · ' : '') + r.titulo,
                        r.descricao || r.desc || (cod ? 'Aparece no histórico do Sabre como "' + cod + '".' : r.titulo),
                        g[1] + ' do Agente Sabre',
                        g[0] === 'osis' ? 'osi' : g[0] === 'ssr' ? 'ssr' : 'remark'
                    );
                });
            });
            (rg.indicios || []).forEach(function (r) {
                add('', r.titulo, r.desc, 'Indício do Agente Sabre', 'indicio');
            });
            (rg.alertas || []).forEach(function (r) {
                add('', r.titulo, r.descricao || r.desc, 'Alerta do Agente Sabre', 'alerta');
            });
            (rg.atores || []).forEach(function (r) {
                add('', r.rot, r.desc, 'Ator do histórico do Agente Sabre', 'ator');
            });
        }
        GL = { t: Date.now(), l: l, exato: ex, cods: cods };
        return l;
    }
    var DEF =
        /\b(diferenca entre|significa|significado|quer dizer|o que (e|eh|sao|seria|quer dizer)|que (e|eh|sao) (isso|isto|um|uma|o|a)|defina|definicao|para que serve|explique|explica|explicar)\b/;
    var GENERICO = new Set([
        'botao',
        'icone',
        'campo',
        'elemento',
        'item',
        'tela',
        'pagina',
        'aba',
        'secao',
        'area',
        'coisa',
        'negocio',
        'troco',
        'selo',
        'codigo',
        'sigla',
        'etiqueta',
        'cartao',
        'card',
        'ai',
        'mouse',
        'clicar',
        'clique',
        'apontar',
        'aponto',
        'significado',
        'portal',
        'site',
        'status',
        'chip',
        'badge',
        'rotulo',
        'legenda',
        'cor',
        'tag'
    ]);
    function soGenerico(A) {
        return A.cont.every(function (t) {
            return GENERICO.has(t);
        });
    }

    function rotuloDe(n) {
        var t = n.getAttribute('aria-label') || n.getAttribute('title') || n.textContent || '';
        return t.replace(/\s+/g, ' ').trim().slice(0, 60);
    }
    function areaDe(n) {
        var p = n.closest('.panel'),
            aba = p ? p.id : '',
            sec = n.closest('section, .card, .panel'),
            h = sec && sec.querySelector('h2, h3'),
            ht = h ? h.textContent.replace(/\s+/g, ' ').trim().slice(0, 50) : '';
        return { aba: aba, nome: ABAS[aba] || '', secao: ht };
    }
    function explicarAba(tab) {
        var g = guia().filter(function (e) {
            return e.tab === tab && e.kb;
        })[0];
        return g
            ? mostrarEntrada(g, null, false, '', false, 'Esta é a aba ' + (ABAS[tab] || tab) + ':')
            : dizer('Esta é a aba ' + (ABAS[tab] || tab) + '.');
    }
    async function explicarElemento(n) {
        var card = n.closest('.card--system, .card--form, .card--slide, .script-card, #telefones tbody tr'),
            bt = n.closest('button, a[href], [role="button"], .phone-chip, .btn-copy, [data-tab]'),
            ar = areaDe(n);
        if (bt && bt.hasAttribute('data-tab') && !bt.closest('.rb-painel'))
            return explicarAba(bt.getAttribute('data-tab'));
        var rot = bt ? rotuloDe(bt) : '',
            tex = (n.textContent || '').replace(/\s+/g, ' ').trim();

        var cands = [tex, rot].filter(function (x) {
                return x && x.length <= 30;
            }),
            ex = null;
        glossario();
        for (var i = 0; i < cands.length && !ex; i++) {
            var k = norm(cands[i]);
            if (GL.exato[k]) ex = GL.exato[k][0];
        }
        if (ex && !card)
            return mostrarEntrada(ex, null, false, '', false, 'Olhei o que você apontou. Significado no portal:');
        if (bt && bt.matches('.btn-copy'))
            return dizer(
                'Olhei o que você apontou: o botão "' +
                    (rot || 'Copiar') +
                    '". Ele copia o texto deste script para a área de transferência. É só colar no chat do cliente.'
            );
        if (bt && bt.matches('.phone-chip'))
            return dizer(
                'Olhei o que você apontou: um número de telefone (' +
                    (bt.getAttribute('data-copy') || rot) +
                    '). Ao clicar, o portal copia o número para você colar onde precisar.'
            );
        if (bt && bt.matches('.sp-fav'))
            return dizer(
                'Olhei o que você apontou: a estrela de favoritos. Ela marca este script para ficar no topo da aba Scripts, pronto para copiar (precisa estar logado).'
            );
        if (card) {
            var e = varrer(true).filter(function (x) {
                return x.el === card;
            })[0];
            if (e) {
                var pre =
                    bt && rot
                        ? 'Olhei o que você apontou: o botão "' +
                          rot +
                          '" deste ' +
                          ROT[e.tipo] +
                          '. ' +
                          (bt.tagName === 'A' ? 'Ele abre o link em outra aba.' : '') +
                          '\n\nO ' +
                          ROT[e.tipo] +
                          ' é este:'
                        : 'Olhei o que você apontou. Isto é um ' + ROT[e.tipo] + ':';
                return mostrarEntrada(e, null, false, '', false, pre);
            }
        }
        if (ex) return mostrarEntrada(ex, null, false, '', false, 'Olhei o que você apontou. Significado no portal:');
        var onde = ar.nome ? 'na aba ' + ar.nome + (ar.secao ? ', área "' + ar.secao + '"' : '') : 'no portal';
        if (rot)
            return dizer(
                'Olhei o que você apontou: "' +
                    rot +
                    '", ' +
                    onde +
                    '. Não tenho uma explicação cadastrada para isso. ' +
                    (ar.aba ? 'Posso explicar a aba inteira, se ajudar.' : ''),
                ar.aba
                    ? [
                          {
                              i: 'info',
                              t: 'Explicar a aba',
                              f: function () {
                                  explicarAba(ar.aba);
                              }
                          }
                      ]
                    : null
            );
        return ar.aba
            ? explicarAba(ar.aba)
            : dizer('Não consegui reconhecer o que você apontou. Tente tocar no cartão, botão ou código inteiro.');
    }
    var pick = null;
    function explicarNaTela() {
        if (pick) return;
        var cel = ctxCelular();
        if (cel) fechar();
        var bn = el('div', 'rb-pick');
        bn.setAttribute('role', 'status');
        bn.appendChild(ic('mouse-pointer-click'));
        bn.appendChild(el('span', null, (cel ? 'Toque' : 'Clique') + ' no que você quer entender. Esc cancela.'));
        var cx = el('button', 'rb-pick-x', 'Cancelar');
        cx.type = 'button';
        bn.appendChild(cx);
        d.body.appendChild(bn);
        d.body.classList.add('rb-picando');
        var alvo = null;
        function valido(ev) {
            var n = ev.target;
            return n && n.closest && !n.closest('.rb-painel, .rb-fab, .rb-pick') ? n : null;
        }
        function marca(n) {
            if (alvo) alvo.classList.remove('rb-pick-alvo');
            alvo = n;
            if (n) n.classList.add('rb-pick-alvo');
        }
        function sobre(ev) {
            marca(valido(ev));
        }
        function engole(ev) {
            if (valido(ev)) {
                ev.preventDefault();
                ev.stopImmediatePropagation();
            }
        }
        async function clicou(ev) {
            var n = valido(ev);
            if (!n) return;
            ev.preventDefault();
            ev.stopImmediatePropagation();
            sair();
            if (ctxCelular()) abrir();
            try {
                await explicarElemento(n);
            } catch (e) {
                dizer('Não consegui explicar isso. Tente apontar de novo.');
            }
        }
        function tecla(ev) {
            if (ev.key === 'Escape') {
                ev.stopPropagation();
                sair();
                if (ctxCelular()) abrir();
                dizer('Tudo bem, cancelei.');
            }
        }
        function sair() {
            marca(null);
            d.removeEventListener('mouseover', sobre, true);
            ['pointerdown', 'mousedown', 'mouseup'].forEach(function (t) {
                d.removeEventListener(t, engole, true);
            });
            d.removeEventListener('click', clicou, true);
            d.removeEventListener('keydown', tecla, true);
            bn.remove();
            d.body.classList.remove('rb-picando');
            pick = null;
        }
        cx.addEventListener('click', function () {
            sair();
            if (cel) abrir();
            dizer('Tudo bem, cancelei.');
        });
        d.addEventListener('mouseover', sobre, true);
        ['pointerdown', 'mousedown', 'mouseup'].forEach(function (t) {
            d.addEventListener(t, engole, true);
        });
        d.addEventListener('click', clicou, true);
        d.addEventListener('keydown', tecla, true);
        pick = { sair: sair };
        return dizer(
            'Pode apontar: ' +
                (cel ? 'toque' : 'clique') +
                ' em qualquer cartão, botão, código ou aba do portal que eu explico o que é.'
        );
    }

    var ABREV = {
        qais: 'quais',
        quas: 'quais',
        kais: 'quais',
        vc: 'voce',
        vcs: 'voces',
        tbm: 'tambem',
        tb: 'tambem',
        pq: 'porque',
        prq: 'porque',
        q: 'que',
        qdo: 'quando',
        qnd: 'quando',
        cmg: 'comigo',
        msg: 'mensagem',
        msgs: 'mensagens',
        tel: 'telefone',
        fone: 'telefone',
        obg: 'obrigado',
        obgd: 'obrigado',
        vlw: 'valeu',
        blz: 'beleza',
        pfv: 'por favor',
        pf: 'por favor',
        plmdds: 'por favor',
        oq: 'o que',
        oque: 'o que',
        kd: 'cade',
        mt: 'muito',
        mto: 'muito',
        mta: 'muita',
        td: 'tudo',
        tds: 'todos',
        agr: 'agora',
        ent: 'entao',
        vdd: 'verdade',
        ctt: 'contato',
        sist: 'sistema',
        atend: 'atendimento',
        reemb: 'reembolso',
        remarc: 'remarcacao',
        canc: 'cancelamento',
        bag: 'bagagem',
        bagag: 'bagagem',
        form: 'formulario',
        forms: 'formularios',
        formul: 'formulario',
        pax: 'pax',
        n: 'nao',
        nn: 'nao',
        ñ: 'nao',
        ss: 'sim',
        dps: 'depois',
        hj: 'hoje',
        cd: 'cade',
        pra: 'para',
        ta: 'esta',
        to: 'estou'
    };
    var EXTRA_VOC = (
        'dica dicas pista pistas carimbo carimbos perdido progresso nivel obrigado valeu planilha planilhas script scripts preencher passageiro cliente nome agente manutencao aviso ligar desligar ativar desativar ideias ideia criar salvar adicionar ' +
        'telefone telefones formulario formularios sistema sistemas slide slides reembolso remarcacao cancelamento bagagem extraviada extraviado atraso atrasado overbooking significa significado explicar explica apontar tela botao aba ajuda sabre atestado atestados ' +
        'tradutor anotacoes anotacao calculadora feedback desafio copiar abrir mostrar encontrar procurar quais todos listar funcoes portal robo copilot sofia guia indicar enviar ensinar passageira localizador reserva bilhete assento milhas fidelidade transferir transferencia ' +
        'procedimento politica regra regras prazo documento documentos menor desacompanhado cadeira rodas'
    ).split(' ');
    var VOC = { t: 0, n: 0, m: {}, l: [], fon: {}, cache: {} };
    function fon(w) {
        w = String(w)
            .toLowerCase()
            .replace(/ch/g, 'x')
            .replace(/lh/g, '1')
            .replace(/nh/g, '2')
            .replace(/sh/g, 'x')
            .replace(/ph/g, 'f')
            .replace(/ck/g, 'k')
            .replace(/qu(?=[ei])/g, 'k')
            .replace(/gu(?=[ei])/g, 'g')
            .replace(/q/g, 'k')
            .replace(/h/g, '');
        w = w
            .replace(/c(?=ao$|oes$|aos$)/g, 's')
            .replace(/c(?=[ei])/g, 's')
            .replace(/c/g, 'k')
            .replace(/g(?=[ei])/g, 'j')
            .replace(/z/g, 's')
            .replace(/x(?=[bcdfgjklmnpqrstvwxz])/g, 's')
            .replace(/y/g, 'i')
            .replace(/w/g, 'v');
        w = w
            .replace(/m(?=[bp])/g, 'n')
            .replace(/m$/, 'n')
            .replace(/(.)\1+/g, '$1')
            .replace(/l$/, 'u')
            .replace(/e$/, 'i')
            .replace(/o$/, 'u')
            .replace(/s$/, '');
        return w;
    }
    function dl(a, b, max) {
        var la = a.length,
            lb = b.length;
        if (Math.abs(la - lb) > max) return max + 1;
        var m = [],
            i,
            j;
        for (i = 0; i <= la; i++) m[i] = [i];
        for (j = 1; j <= lb; j++) m[0][j] = j;
        for (i = 1; i <= la; i++) {
            var menor = max + 1;
            for (j = 1; j <= lb; j++) {
                var v = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
                    v = Math.min(v, m[i - 2][j - 2] + 1);
                m[i][j] = v;
                if (v < menor) menor = v;
            }
            if (menor > max) return max + 1;
        }
        return m[la][lb];
    }
    function montaVoc(m) {
        var l = Object.keys(m),
            f = {};
        l.forEach(function (w) {
            var k = fon(w);
            (f[k] = f[k] || []).push(w);
        });
        return { t: Date.now(), m: m, l: l, fon: f, cache: {} };
    }
    function vocabulario() {
        if (Date.now() - VOC.t < 20000 && VOC.l.length) return VOC;
        var m = {};
        function add(txt, p) {
            norm(txt)
                .split(' ')
                .forEach(function (w) {
                    if (w.length >= 3 && !/\d/.test(w)) m[w] = (m[w] || 0) + p;
                });
        }
        varrer()
            .concat(guia(), glossario())
            .forEach(function (e) {
                add(e.titulo, 3);
                add(e.texto, 1);
                add(e.extra, 1);
            });
        EXTRA_VOC.forEach(function (w) {
            m[w] = (m[w] || 0) + 6;
        });
        SIN.forEach(function (g) {
            g.forEach(function (w) {
                add(w, 3);
            });
        });
        STOP.forEach(function (w) {
            if (w.length >= 3) m[w] = (m[w] || 0) + 6;
        });
        VOC = montaVoc(m);
        return VOC;
    }
    function conhecida(v, w) {
        return !!(
            v.m[w] ||
            (w.length > 3 && /s$/.test(w) && v.m[w.slice(0, -1)]) ||
            v.m[w + 's'] ||
            (/es$/.test(w) && v.m[w.slice(0, -2)]) ||
            (/oes$/.test(w) && v.m[w.slice(0, -3) + 'ao'])
        );
    }
    function limiteDe(n) {
        return n <= 4 ? 0 : n <= 6 ? 1 : n <= 10 ? 2 : 3;
    }
    function melhorPalavra(v, w) {
        if (v.cache[w] !== undefined) return v.cache[w];
        var lim = limiteDe(w.length),
            melhor = null,
            nota = 1e9,
            i,
            c;
        if (w.length >= 4) {
            var fb = v.fon[fon(w)] || [];
            for (i = 0; i < fb.length; i++) {
                c = fb[i];
                var dd = dl(w, c, 4);
                if (dd > 4 || Math.abs(c.length - w.length) > 3) continue;
                var s = Math.min(dd, 1.5) * 4 - Math.log(1 + v.m[c]) - (c[0] === w[0] ? 0 : -3);
                if (s < nota) {
                    nota = s;
                    melhor = c;
                }
            }
            if (lim > 0 || w.length === 4) {
                var L = w.length === 4 ? 1 : lim;
                for (i = 0; i < v.l.length; i++) {
                    c = v.l[i];
                    if (Math.abs(c.length - w.length) > L) continue;
                    if (w.length <= 5 && c[0] !== w[0]) continue;
                    var d2 = dl(w, c, L);
                    if (
                        d2 > L ||
                        (w.length === 4 && d2 === 1 && c.split('').sort().join('') !== w.split('').sort().join(''))
                    )
                        continue;
                    var s2 = d2 * 4 - Math.log(1 + v.m[c]) + (c[0] === w[0] ? 0 : 3);
                    if (s2 < nota) {
                        nota = s2;
                        melhor = c;
                    }
                }
            }
            if (!melhor && w.length >= 5) {
                var pre = v.l
                    .filter(function (x) {
                        return x.length >= w.length + 2 && x.indexOf(w) === 0;
                    })
                    .sort(function (a, b) {
                        return v.m[b] - v.m[a];
                    });
                if (pre.length && (pre.length === 1 || v.m[pre[0]] >= 2 * v.m[pre[1]])) melhor = pre[0];
            }
        }
        v.cache[w] = melhor;
        return melhor;
    }
    function dividir(v, w) {
        var n = w.length,
            best = new Array(n + 1),
            i,
            j;
        best[0] = [];
        for (i = 3; i <= n; i++)
            for (j = 0; j <= i - 3; j++) {
                if (!best[j]) continue;
                var p = w.slice(j, i);
                if (!(v.m[p] && (p.length >= 4 || STOP.has(p))) || best[j].length >= 4) continue;
                if (!best[i] || best[j].length + 1 < best[i].length) best[i] = best[j].concat([p]);
            }
        return best[n] &&
            best[n].length >= 2 &&
            best[n].filter(function (p) {
                return p.length >= 4;
            }).length >= 2
            ? best[n]
            : null;
    }
    function codigoConhecido(w) {
        glossario();
        return !!(GL.cods[w] || GL.exato[w] || ACR.indexOf(w) >= 0);
    }
    function corrigir(texto) {
        var v = vocabulario(),
            out = [],
            mud = [],
            toksO = String(texto || '')
                .split(/\s+/)
                .filter(Boolean);
        toksO.forEach(function (tk, ix) {
            var cap = ix > 0 && /^[A-ZÀ-Ý]/.test(tk) && !/^[A-ZÀ-Ý]{1,6}$/.test(tk);
            norm(tk)
                .split(' ')
                .forEach(function (w) {
                    if (!w) return;
                    if (ABREV[w] && !v.m[w]) {
                        out.push(ABREV[w]);
                        return;
                    }
                    if (cap || w.length <= 3 || /\d/.test(w) || conhecida(v, w) || codigoConhecido(w)) {
                        out.push(w);
                        return;
                    }
                    var dv = w.length >= 14 ? dividir(v, w) : null;
                    if (dv) {
                        out.push(dv.join(' '));
                        mud.push({ de: w, para: dv.join(' ') });
                        return;
                    }
                    var r = melhorPalavra(v, w);
                    if (r && r !== w) {
                        out.push(r);
                        mud.push({ de: w, para: r });
                        return;
                    }
                    dv = w.length >= 7 ? dividir(v, w) : null;
                    if (dv) {
                        out.push(dv.join(' '));
                        mud.push({ de: w, para: dv.join(' ') });
                        return;
                    }
                    out.push(w);
                });
        });
        return { t: out.join(' '), mudou: mud };
    }

    var ACAO_PAL = (
        'quais lista listar preencher mudar trocar alterar colocar definir atualizar anotar registrar digitar escrever inserir incluir usar passageiro passageira cliente nome agente script scripts planilha criar salvar adicionar gravar enviar ' +
        'ligar desligar ativar desativar manutencao aviso automatico quais ideias modelo anotacoes localizador telefone email sempre nunca para coluna'
    ).split(' ');
    var ACAO_V = null;
    function corrigirAcao(bruto) {
        if (!ACAO_V || Date.now() - ACAO_V.t > 20000) {
            var m = {};
            ACAO_PAL.forEach(function (w) {
                m[w] = 5;
            });
            camposDoAgente().forEach(function (c) {
                norm(c.rot)
                    .split(' ')
                    .forEach(function (w) {
                        if (w.length >= 3) m[w] = 5;
                    });
            });
            ACAO_V = montaVoc(m);
        }
        return String(bruto || '')
            .split(/(\s+)/)
            .map(function (tk, ix) {
                var core = tk.replace(/[^A-Za-zÀ-ÿ]/g, ''),
                    w = norm(core);
                if (!w || /^\s+$/.test(tk) || w.length <= 4 || ACAO_V.m[w] || /^[A-ZÀ-Ý]/.test(core)) return tk;
                var r = melhorPalavra(ACAO_V, w);
                return r && r !== w ? tk.replace(core, r) : tk;
            })
            .join('');
    }

    function semAc(s) {
        return String(s || '')
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '');
    }
    function nz(s) {
        return semAc(s).toLowerCase().replace(/\s+/g, ' ').trim();
    }
    function docsAtivos() {
        var l = [d],
            x = pipDoc();
        if (x && x !== d) l.push(x);
        return l;
    }
    function limpaValor(v) {
        return String(v || '')
            .replace(/[\u0000-\u001f\u007f{}]/g, ' ')
            .replace(/^["“”'‘’]+|["“”'‘’]+$/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 120);
    }
    function nomeProprio(v) {
        return v === v.toLowerCase()
            ? v.replace(/(^|\s)(\S)(\S*)/g, function (m, a, b, c) {
                  return /^(de|da|do|das|dos|e)$/.test(b + c) ? m : a + b.toUpperCase() + c;
              })
            : v;
    }

    function caixaAcao(o) {
        var c = el('div', 'rb-box rb-box--acao'),
            cab = el('div', 'rb-box-cab'),
            ico = el('span', 'rb-box-ico');
        ico.appendChild(ic(o.icone || 'pencil-line'));
        var tx = el('div', 'rb-box-tit');
        tx.appendChild(el('strong', null, o.titulo));
        tx.appendChild(el('small', null, o.sub || 'Ação do robô'));
        cab.appendChild(ico);
        cab.appendChild(tx);
        c.appendChild(cab);
        if (o.linhas && o.linhas.length) {
            var dl = el('dl', 'rb-box-dl');
            o.linhas.forEach(function (l) {
                dl.appendChild(el('dt', null, l[0]));
                dl.appendChild(el('dd', null, l[1]));
            });
            c.appendChild(dl);
        }
        if (o.previa) c.appendChild(el('div', 'rb-box-script', o.previa));
        if (o.nota) c.appendChild(el('p', 'rb-box-dica', o.nota));
        var res = el('p', 'rb-box-res');
        res.setAttribute('role', 'status');
        res.hidden = true;
        c.appendChild(res);
        var ac = umaLinha(el('div', 'rb-box-ac')),
            ok = comIcone('button', 'rb-boxbtn rb-boxbtn--p', 'check', o.ok || 'Confirmar'),
            no = comIcone('button', 'rb-boxbtn', 'x', 'Cancelar');
        ok.type = 'button';
        no.type = 'button';
        function mostra(t, bom) {
            res.hidden = false;
            res.textContent = t;
            res.className = 'rb-box-res ' + (bom ? 'is-ok' : 'is-err');
        }
        ok.addEventListener('click', async function () {
            ok.disabled = true;
            no.disabled = true;
            var r;
            try {
                r = await o.fn();
            } catch (e) {
                r = { ok: false, t: 'Não deu certo. Nada foi alterado.' };
            }
            r = r || { ok: false, t: 'Não deu certo.' };
            mostra(r.t, r.ok);
            if (!r.ok) {
                ok.disabled = false;
                no.disabled = false;
            } else {
                ac.hidden = true;
            }
        });
        no.addEventListener('click', function () {
            ok.disabled = true;
            no.disabled = true;
            mostra('Cancelado. Nada foi alterado.', true);
            ac.hidden = true;
        });
        ac.appendChild(ok);
        ac.appendChild(no);
        c.appendChild(ac);
        return c;
    }
    function dizerAcao(texto, o) {
        return dizer(texto, null, null, caixaAcao(o));
    }

    var VERBO_PRE =
        /^((por favor|pode|preciso|quero|vamos|agora)\s+)*(preench\w*|mud\w*|troc\w*|alter\w*|coloc\w*|defin\w*|atualiz\w*|anot\w*|registr\w*|digit\w*|escrev\w*|insir\w*|inclu\w*|ponh\w*|poe|usar?|use)\s+/;
    function camposDoAgente() {
        try {
            return window.PortalNotas ? window.PortalNotas.campos() : [];
        } catch (e) {
            return [];
        }
    }
    function lerPreenche(bruto) {
        var out = [],
            sobra = [],
            temVerbo = false,
            segs = bruto.split(/[,;\n]+/),
            cs = camposDoAgente()
                .map(function (c) {
                    return { id: c.id, rot: c.rot, n: nz(c.rot) };
                })
                .filter(function (c) {
                    return c.n;
                })
                .sort(function (a, b) {
                    return b.n.length - a.n.length;
                });
        for (var i = 0; i < segs.length; i++) {
            var orig = segs[i].trim();
            if (!orig) continue;
            var low = semAc(orig).toLowerCase();
            function corta(re) {
                var m = re.exec(low);
                if (m && m.index === 0 && m[0].length) {
                    low = low.slice(m[0].length);
                    orig = orig.slice(m[0].length);
                    return m[0];
                }
                return '';
            }
            if (i === 0 && corta(VERBO_PRE)) temVerbo = true;
            corta(/^(o|a|os|as|no|na|nos|nas|do|da|de)\s+/);
            corta(/^(o|a|os|as|no|na|nos|nas|do|da|de)\s+/);
            var alvo = null,
                m;
            if ((m = /^(nome\s+(do|da)\s+)?(passageir[oa]|cliente|pax)\b/.exec(low)) || (m = /^nome\b/.exec(low))) {
                alvo = { k: 'pax', rot: 'Nome do passageiro' };
                corta(m[0].length ? new RegExp('^' + m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) : /^$/);
            } else if ((m = /^(meu nome|seu nome|nome do agente|agente)\b/.exec(low))) {
                alvo = { k: 'agente', rot: 'Seu nome (agente)' };
                corta(new RegExp('^' + m[0]));
            } else {
                for (var j = 0; j < cs.length; j++) {
                    var re = new RegExp('^' + cs[j].n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9])');
                    if (re.test(low)) {
                        alvo = { k: cs[j].id, rot: cs[j].rot };
                        corta(re);
                        break;
                    }
                }
            }
            if (!alvo) {
                if (i === 0) return null;
                sobra.push(segs[i].trim().slice(0, 50));
                continue;
            }
            corta(/^\s*(no script|nos scripts|nas anotacoes|na anotacao)\s*/);
            var sep = corta(/^\s*(([:=\-])\s*|(para|pra|por|e|eh|sera|seja|como|se chama)\s+)/);
            if (i === 0 && !temVerbo && !sep) return null;
            var v = limpaValor(orig);
            if (!v) continue;
            if (alvo.k === 'pax') v = nomeProprio(v);
            out.push({ k: alvo.k, rot: alvo.rot, v: v });
        }
        out.sobra = sobra;
        return out.length ? out : null;
    }
    function gravaEm(elx, v) {
        if (!elx) return false;
        if (elx.tagName === 'SELECT') {
            var alvo = nz(v),
                op = [].slice.call(elx.options).filter(function (o) {
                    return nz(o.value) === alvo || nz(o.textContent) === alvo;
                })[0];
            if (!op) return false;
            elx.value = op.value;
        } else elx.value = v;
        var W = elx.ownerDocument.defaultView || window;
        elx.dispatchEvent(new W.Event('input', { bubbles: true }));
        elx.dispatchEvent(new W.Event('change', { bubbles: true }));
        return true;
    }
    function aplicarPreenche(itens) {
        var feitos = [],
            falhou = [],
            docs = docsAtivos();
        itens.forEach(function (it) {
            var ok = false;
            function emTodos(sel) {
                var a = false;
                docs.forEach(function (dc) {
                    dc.querySelectorAll(sel).forEach(function (x) {
                        if (gravaEm(x, it.v)) a = true;
                    });
                });
                return a;
            }
            if (it.k === 'pax') {
                ok = emTodos('#inputClient');
                var pc = camposDoAgente().filter(function (c) {
                    return /^(nome|passageiro|nome do passageiro|cliente|pax)$/.test(nz(c.rot));
                })[0];
                if (pc && emTodos('[data-n-campo="' + pc.id + '"]')) ok = true;
            } else if (it.k === 'agente') ok = emTodos('#inputAgent');
            else ok = emTodos('[data-n-campo="' + it.k + '"]');
            (ok ? feitos : falhou).push(it.rot);
        });
        return {
            ok: !!feitos.length,
            t: feitos.length
                ? 'Pronto! Preenchi: ' +
                  feitos.join(', ') +
                  '. Os scripts já usam o nome.' +
                  (falhou.length
                      ? ' Não consegui preencher: ' +
                        falhou.join(', ') +
                        ' (confira se o campo existe nas anotações e se a opção é válida).'
                      : '')
                : 'Não consegui preencher (' +
                  falhou.join(', ') +
                  '). Abra a aba Scripts ou o painel de anotações e tente de novo.'
        };
    }
    function acaoPreenche(bruto) {
        if (/\?\s*$|\?/.test(bruto) || /^(qual|quais|quem|como|onde|quando|por que|porque|o que|que)\b/.test(nz(bruto)))
            return null;
        var itens = lerPreenche(bruto);
        if (!itens) return null;
        return dizerAcao('Entendi. Confira antes de eu preencher:', {
            icone: 'user-round',
            titulo: 'Preencher passageiro e campos',
            sub: 'Fica só no seu navegador',
            linhas: itens.map(function (i) {
                return [i.rot, i.v];
            }),
            nota:
                itens.sobra && itens.sobra.length
                    ? 'Não reconheci: ' +
                      itens.sobra.join(' · ') +
                      '. Os campos disponíveis são os das suas anotações: ' +
                      camposDoAgente()
                          .map(function (c) {
                              return c.rot;
                          })
                          .join(', ') +
                      '.'
                    : '',
            ok: 'Preencher',
            fn: async function () {
                return aplicarPreenche(itens);
            }
        });
    }

    var MODELOS = [
        {
            t: 'Abertura do atendimento',
            kw: ['abertura', 'inicio', 'saudacao', 'comecar', 'cumprimento'],
            x: 'Olá, {PAX}! Meu nome é {AGENTE}, da LATAM. Obrigado por aguardar. Em que posso ajudar você hoje?'
        },
        {
            t: 'Pedido de aguardar na linha',
            kw: ['aguardar', 'espera', 'linha', 'um momento', 'verificar'],
            x: '{PAX}, vou verificar essa informação no sistema agora. Poderia aguardar um instante na linha, por favor? Retorno em poucos minutos.'
        },
        {
            t: 'Atraso de voo',
            kw: ['atraso', 'atrasado', 'atrasou', 'delay'],
            x: 'Olá, {PAX}! Aqui é {AGENTE}, da LATAM. Entendo o transtorno que o atraso do seu voo causa e peço desculpas por isso. Vou verificar o seu itinerário e as opções disponíveis para você agora.'
        },
        {
            t: 'Cancelamento de voo',
            kw: ['cancelamento', 'cancelado', 'cancelou'],
            x: 'Olá, {PAX}! Sou {AGENTE}, da LATAM. Lamento muito pelo cancelamento do seu voo. Vou analisar o seu itinerário e apresentar as alternativas para que você chegue ao seu destino.'
        },
        {
            t: 'Bagagem extraviada',
            kw: ['bagagem', 'extraviada', 'extravio', 'mala', 'perdida'],
            x: 'Olá, {PAX}! Meu nome é {AGENTE}. Sinto muito pelo ocorrido com a sua bagagem. Vou registrar o seu caso e acompanhar a localização para você. Poderia me confirmar uma forma de contato atualizada?'
        },
        {
            t: 'Bagagem danificada ou violada',
            kw: ['danificada', 'violada', 'avaria', 'quebrada', 'rasgada'],
            x: 'Olá, {PAX}! Aqui é {AGENTE}, da LATAM. Peço desculpas pelo dano na sua bagagem. Vou registrar a ocorrência e orientar você sobre os próximos passos.'
        },
        {
            t: 'Reembolso: pedido em análise',
            kw: ['reembolso', 'devolucao', 'estorno', 'analise'],
            x: 'Olá, {PAX}! Aqui é {AGENTE}. O seu pedido de reembolso foi registrado e está em análise. Assim que houver uma atualização, você será informado pelos canais cadastrados.'
        },
        {
            t: 'Remarcação de voo',
            kw: ['remarcacao', 'remarcar', 'alterar', 'alteracao', 'mudar data'],
            x: 'Olá, {PAX}! Sou {AGENTE}, da LATAM. Vou verificar as opções de remarcação do seu bilhete. Poderia me informar a data e o horário de preferência para a nova viagem?'
        },
        {
            t: 'Assistência especial (PNE)',
            kw: ['pne', 'assistencia', 'cadeira de rodas', 'mobilidade', 'especial'],
            x: 'Olá, {PAX}! Meu nome é {AGENTE}. Vou registrar a assistência especial solicitada para a sua viagem. Poderia confirmar o tipo de assistência necessária em cada trecho?'
        },
        {
            t: 'Menor desacompanhado',
            kw: ['menor', 'desacompanhado', 'crianca', 'responsavel'],
            x: 'Olá, {PAX}! Aqui é {AGENTE}, da LATAM. Para registrar o serviço de menor desacompanhado, vou precisar dos dados do menor e do responsável no embarque e no desembarque. Podemos começar?'
        },
        {
            t: 'Retorno ao cliente (follow-up)',
            kw: ['retorno', 'followup', 'follow-up', 'acompanhamento', 'atualizacao'],
            x: 'Olá, {PAX}! Aqui é {AGENTE}, da LATAM, retornando sobre o seu atendimento. Já tenho uma atualização para compartilhar com você. Pode falar agora?'
        },
        {
            t: 'Pedido de desculpas',
            kw: ['desculpas', 'desculpa', 'lamento', 'transtorno', 'empatia'],
            x: '{PAX}, compreendo o quanto essa situação foi desagradável e peço sinceras desculpas. Vou fazer o que estiver ao meu alcance para resolver isso da melhor forma.'
        },
        {
            t: 'Encerramento do atendimento',
            kw: ['encerramento', 'finalizar', 'despedida', 'fim', 'encerrar'],
            x: 'Foi um prazer atender você, {PAX}! Posso ajudar em mais alguma coisa? Se não, agradeço o contato e desejo uma ótima viagem. Meu nome é {AGENTE}, da LATAM.'
        }
    ];
    function meusScripts() {
        var Pf = window.PortalPrefs;
        if (!Pf) return [];
        var l = Pf.ler('scriptsMeus', []);
        return Array.isArray(l)
            ? l.filter(function (x) {
                  return x && typeof x.id === 'string';
              })
            : [];
    }
    function criarScript(t, x) {
        var Pf = window.PortalPrefs;
        if (!Pf || !Pf.logado())
            return { ok: false, t: 'Entre na sua conta (BP + senha) para criar scripts pessoais.' };
        var l = meusScripts();
        if (l.length >= 40)
            return { ok: false, t: 'Você chegou ao limite de 40 scripts. Exclua algum em Scripts > Meus scripts.' };
        var base = String(t).slice(0, 80),
            nome = base,
            n = 2;
        while (
            l.some(function (m) {
                return nz(m.t) === nz(nome);
            })
        )
            nome = base.slice(0, 74) + ' (' + n++ + ')';
        l.push({
            id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            t: nome,
            x: String(x).slice(0, 3000)
        });
        Pf.salvar('scriptsMeus', l);
        return {
            ok: true,
            t: 'Criado em Scripts > Meus scripts como "' + nome + '". Edite lá se quiser ajustar o texto.'
        };
    }
    function acharModelo(q) {
        var melhor = null,
            nota = 0;
        MODELOS.forEach(function (m) {
            var s = 0;
            m.kw.concat([nz(m.t)]).forEach(function (k) {
                if (q.indexOf(nz(k)) >= 0) s += k.length > 5 ? 2 : 1;
            });
            if (s > nota) {
                nota = s;
                melhor = m;
            }
        });
        return melhor;
    }
    function boxModelo(m) {
        return caixaAcao({
            icone: 'message-square-text',
            titulo: m.t,
            sub: 'Modelo de script · usa {AGENTE} e {PAX}',
            previa: m.x,
            ok: 'Criar em Meus scripts',
            fn: async function () {
                return criarScript(m.t, m.x);
            }
        });
    }
    function ideiasScripts() {
        var c = el('div', 'rb-box rb-box--acao'),
            cab = el('div', 'rb-box-cab'),
            ico = el('span', 'rb-box-ico');
        ico.appendChild(ic('lightbulb'));
        var tx = el('div', 'rb-box-tit');
        tx.appendChild(el('strong', null, 'Ideias de scripts'));
        tx.appendChild(el('small', null, 'Modelos prontos · toque para ver e criar'));
        cab.appendChild(ico);
        cab.appendChild(tx);
        c.appendChild(cab);
        var lista = el('div', 'rb-ideias');
        MODELOS.forEach(function (m) {
            var b = el('button', 'rb-ideia', m.t);
            b.type = 'button';
            b.addEventListener('click', function () {
                dizer(
                    'Este é o modelo "' + m.t + '". Confira e, se gostar, crie em Meus scripts:',
                    null,
                    null,
                    boxModelo(m)
                );
            });
            lista.appendChild(b);
        });
        c.appendChild(lista);
        return c;
    }

    async function criarComIA(assunto, exemplos) {
        if (CFG.IA_ATIVA === false || P.iaOff || !agente() || !banco()) return { erro: 'sem_ia' };
        if (ofensivo(assunto)) return { erro: 'ofensivo' };
        var lm = iaLimiteLocal();
        if (!lm.ok) return { erro: 'limite' };
        IA.emVoo = true;
        IA.ultima = Date.now();
        IA.janela.push(IA.ultima);
        var r;
        try {
            r = await comPensando(
                iaChamarMelhorar(assunto, '', {
                    modo: 'criar',
                    assunto: String(assunto)
                        .replace(/[\u0000-\u0008\u000b-\u001f\u007f<>]/g, ' ')
                        .slice(0, 600),
                    exemplos: exemplos || []
                })
            );
        } finally {
            IA.emVoo = false;
        }
        if (!r.texto) return r;
        var t = r.texto.replace(/^["“]|["”]$/g, '').trim();
        if (/^ERRO_/.test(t) || t.length < 40 || ofensivo(t)) return { erro: ofensivo(t) ? 'ofensivo' : 'vazio' };
        if (t.indexOf('{PAX}') < 0) t = 'Olá, {PAX}!\n\n' + t;
        if (t.indexOf('{AGENTE}') < 0) t += '\n\n{AGENTE}';
        if (!P.ia || P.ia.d !== hoje()) P.ia = { d: hoje(), n: 0 };
        P.ia.n++;
        P.ajudas++;
        ganhar(2, true);
        salvar();
        return { texto: t.slice(0, 3000) };
    }

    function msgErroIA(ia) {
        var e = (ia && ia.erro) || '';
        return e === 'restrito'
            ? 'A IA do Robô está restringida nesta conta por um desenvolvedor.'
            : e === 'sem_ia' || e === 'nao_logado'
            ? 'A IA está desligada ou você não está logado. Entre na sua conta e tente de novo.'
            : e === 'limite' || e === 'limite_min'
              ? 'Atingi o limite de uso da IA por agora. Aguarde um pouco' +
                (ia.espera ? ' (cerca de ' + Math.max(1, Math.ceil(ia.espera / 60)) + ' min)' : '') +
                ' e peça de novo.'
              : e === 'limite_dia' || e === 'limite_global'
                ? 'O limite de uso da IA acabou por hoje. Tente de novo mais tarde ou amanhã.'
                : e === 'ofensivo'
                  ? 'A situação descrita tem ofensas, então não escrevi o script. Descreva de forma respeitosa.'
                  : e === 'fora_escopo'
                    ? 'Isso não parece um atendimento ao cliente da companhia, então não escrevi o script.'
                    : 'Não consegui falar com a IA agora. Tente de novo em instantes.';
    }

    function assuntoDoPedido(bruto) {
        var m =
            /\bscripts?\b\s*(?:[:\-–]\s*|(?:de|do|da|dos|das|para|pra|pro|sobre|quando|com|em|que)\s+)(.{4,600})$/i.exec(
                String(bruto).replace(/\s+/g, ' ').trim()
            );
        if (!m) return '';
        return m[1].replace(/^[\s"“‘']+|[\s"”’'.]+$/g, '').trim();
    }

    async function acaoScriptIA(assunto, modeloFallback) {
        var exemplos = [];
        try {
            buscar(assunto, analisar(assunto))
                .filter(function (h) {
                    return h.e.tipo === 'script' && h.s >= 0.35;
                })
                .slice(0, 2)
                .forEach(function (h) {
                    exemplos.push({ t: h.e.titulo, x: textoScript(h.e).slice(0, 700) });
                });
        } catch (e) {
            exemplos = [];
        }
        var ia = await criarComIA(assunto, exemplos);
        if (!ia.texto && ia.erro === 'vazio') ia = await criarComIA(assunto, exemplos);
        if (!ia.texto) {
            if (modeloFallback && ia.erro !== 'ofensivo' && ia.erro !== 'fora_escopo')
                return dizer(
                    'A IA não respondeu agora, mas tenho este modelo pronto para "' +
                        modeloFallback.t +
                        '". Confira e crie em Meus scripts:',
                    null,
                    null,
                    boxModelo(modeloFallback)
                );
            return dizer('Não criei o script: ' + msgErroIA(ia));
        }
        var tit =
            assunto
                .replace(/\{[^}]*\}|[^A-Za-zÀ-ÿ0-9 ]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
                .split(' ')
                .slice(0, 5)
                .join(' ') || 'Script novo';
        tit = tit[0].toUpperCase() + tit.slice(1);
        return dizer(
            'Escrevi este script para o seu atendimento. Confira, ajuste os trechos entre [colchetes] e, se gostar, coloco em Meus scripts:',
            [
                {
                    i: 'refresh-cw',
                    t: 'Outra versão',
                    f: function () {
                        acaoScriptIA(assunto, modeloFallback);
                    }
                }
            ],
            'Gerado por IA · pode errar · confira antes de usar',
            caixaAcao({
                icone: 'sparkles',
                titulo: tit,
                sub: 'Criado por IA · {AGENTE} e {PAX} são trocados pelo portal',
                previa: ia.texto,
                nota: 'Versão escrita por IA: confira prazos, regras e valores. Complete os trechos entre [colchetes] antes de enviar.',
                ok: 'Criar em Meus scripts',
                fn: async function () {
                    return criarScript(tit, ia.texto);
                }
            })
        );
    }

    function acaoScript(bruto, q) {
        if (
            /\b(ideias?|sugestoes?|sugira|sugerir|exemplos?|modelos?|que scripts)\b/.test(q) &&
            /\bscripts?\b/.test(q) &&
            !/\b(oficial|oficiais)\b/.test(q)
        )
            return dizer(
                'Aqui estão ideias de scripts pessoais. Escolha uma para ver o texto e criar. Você pode editar depois em Scripts > Meus scripts.',
                null,
                null,
                ideiasScripts()
            );
        if (
            !/\b(cri(ar|e)|faca|fazer|monte|montar|gere|gerar|formul\w+|elabor\w+|escrev\w+|redij\w+|prepar\w+|adicion\w+|novo|nova|preciso|quero)\b/.test(
                q
            ) ||
            !/\bscripts?\b/.test(q) ||
            /\b(oficial|oficiais)\b/.test(q)
        )
            return null;
        var cm =
            /scripts?\s+(?:chamado\s+|com o nome\s+|com titulo\s+)?["“']?([^"”':\n]{3,80})["”']?\s*(?::|=)\s*([\s\S]{8,1500})$/i.exec(
                bruto
            );
        if (cm) {
            var tit = limpaValor(cm[1]).slice(0, 80),
                txt = cm[2].replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim();
            if (tit && txt)
                return dizerAcao('Confira o script que vou criar para você:', {
                    icone: 'message-square-text',
                    titulo: tit,
                    sub: 'Seu script · {AGENTE} e {PAX} são trocados pelo portal',
                    previa: txt,
                    ok: 'Criar em Meus scripts',
                    fn: async function () {
                        return criarScript(tit, txt);
                    }
                });
        }
        var m = acharModelo(q),
            assunto = assuntoDoPedido(bruto);
        if (assunto.length >= 8 && agente() && CFG.IA_ATIVA !== false && !P.iaOff) return acaoScriptIA(assunto, m);
        if (m)
            return dizer(
                'Tenho este modelo pronto para "' +
                    m.t +
                    '". Confira e crie em Meus scripts (você pode editar o texto depois):',
                null,
                null,
                boxModelo(m)
            );
        return dizer(
            'Não tenho um modelo pronto para esse assunto, mas veja as ideias abaixo. Se preferir escrever o seu, diga: criar script "Título": texto do script (use {AGENTE} e {PAX}).',
            null,
            null,
            ideiasScripts()
        );
    }

    var PL = { t: 0, l: null };
    async function listaPlan() {
        if (PL.l && Date.now() - PL.t < 60000) return PL.l;
        var c = banco();
        if (!c) throw new Error('sem banco');
        var r = await c.from('pf_planilhas').select('id,nome,colunas,papel_editar').order('ordem').order('nome');
        if (r.error) throw r.error;
        PL = {
            t: Date.now(),
            l: (r.data || []).filter(function (p) {
                return nivelRobo() >= (p.papel_editar === 'desenvolvedor' ? 3 : 2);
            })
        };
        return PL.l;
    }
    var NUMT = { numero: 1, moeda: 1, percentual: 1, avaliacao: 1, progresso: 1 };
    function numDe(t) {
        var s = String(t).replace(/[^\d,.\-]/g, '');
        if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
        var n = Number(s);
        return s !== '' && isFinite(n) ? n : undefined;
    }
    function converterCol(col, bruto) {
        var t = String(bruto == null ? '' : bruto).trim();
        if (!t) return undefined;
        if (NUMT[col.tipo]) return numDe(t);
        if (col.tipo === 'data') {
            var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
            if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
            return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : undefined;
        }
        if (col.tipo === 'caixa') return /^(sim|s|true|1|x)$/i.test(t);
        var ops = (col.opcoes || []).map(function (o) {
            return typeof o === 'string' ? o : o.v;
        });
        function achar(x) {
            var k = nz(x);
            for (var i = 0; i < ops.length; i++) if (nz(ops[i]) === k) return ops[i];
            return null;
        }
        if (col.tipo === 'selecao') return achar(t) || undefined;
        if (col.tipo === 'multipla') {
            var v = t.split(/\s+e\s+|[|]/).map(function (x) {
                return achar(x.trim());
            });
            return v.every(Boolean) ? v : undefined;
        }
        return t.slice(0, 500);
    }
    function mostraValor(v) {
        return Array.isArray(v) ? v.join(', ') : v === true ? 'Sim' : v === false ? 'Não' : String(v);
    }
    function lerLinha(p, resto) {
        var cols = (p.colunas || [])
                .map(function (c) {
                    return { c: c, n: nz(c.nome) };
                })
                .filter(function (x) {
                    return x.n;
                })
                .sort(function (a, b) {
                    return b.n.length - a.n.length;
                }),
            dados = {},
            linhas = [],
            sobra = [];
        resto.split(/[;\n]+|(?<!\d),|,(?!\d)/).forEach(function (seg) {
            var orig = seg.trim();
            if (!orig) return;
            var lowF = semAc(orig).toLowerCase(),
                low = lowF.replace(/^(o|a|os|as|no|na|do|da|de|coluna)\s+/, '');
            orig = orig.slice(lowF.length - low.length);
            var hit = null;
            for (var i = 0; i < cols.length; i++) {
                var re = new RegExp('^' + cols[i].n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9])');
                if (re.test(low)) {
                    hit = cols[i];
                    break;
                }
            }
            if (!hit) {
                sobra.push(orig);
                return;
            }
            var v = limpaValor(
                    orig.slice(hit.n.length).replace(/^\s*(?::|=|-|para|pra|e|eh|sera|seja)\s+|^\s*[:=\-]\s*/i, '')
                ),
                cv = converterCol(hit.c, v);
            if (cv === undefined) {
                sobra.push(hit.c.nome + ': valor "' + v + '" não vale para o tipo da coluna');
                return;
            }
            dados[hit.c.id] = cv;
            linhas.push([hit.c.nome, mostraValor(cv)]);
        });
        return { dados: dados, linhas: linhas, sobra: sobra };
    }
    async function inserirLinha(p, dados) {
        var c = banco();
        if (!c) return { ok: false, t: 'Sem conexão com o banco agora.' };
        (p.colunas || []).forEach(function (col) {
            if (dados[col.id] === undefined && col.padrao != null && col.padrao !== '')
                dados[col.id] =
                    col.tipo === 'caixa'
                        ? /^(sim|true|1)$/i.test(String(col.padrao))
                        : NUMT[col.tipo]
                          ? Number(col.padrao)
                          : col.padrao;
        });
        var mx = await c
            .from('pf_planilha_linhas')
            .select('ordem')
            .eq('planilha_id', p.id)
            .order('ordem', { ascending: false })
            .limit(1);
        if (mx.error)
            return { ok: false, t: 'Não consegui ler a planilha: ' + String(mx.error.message || '').slice(0, 80) };
        var ordem = ((mx.data && mx.data[0] && Number(mx.data[0].ordem)) || 0) + 1,
            ins = await c.from('pf_planilha_linhas').insert({ planilha_id: p.id, dados: dados, ordem: ordem });
        return ins.error
            ? { ok: false, t: 'Não foi possível gravar (sem permissão ou erro do banco). Nada foi adicionado.' }
            : { ok: true, t: 'Linha adicionada na planilha "' + p.nome + '".' };
    }
    function acharPlanilha(b2, lista) {
        var melhor = null;
        lista.forEach(function (p) {
            var n = nz(p.nome);
            if (
                n &&
                new RegExp('(^|[^a-z0-9])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9])').test(b2) &&
                (!melhor || n.length > nz(melhor.nome).length)
            )
                melhor = p;
        });
        return melhor;
    }
    async function acaoPlanilha(bruto, q) {
        if (!/\bplanilhas?\b/.test(q)) return null;
        if (!pode('planilhas'))
            return dizer(
                'Planilhas são com administradores e desenvolvedores. Peça a um deles, ou use o formulário do portal.'
            );
        if (
            /\b(quais|lista\w*|que|minhas|mostr\w+)\b.*\bplanilhas?\b/.test(q) &&
            !/\b(salv\w*|adicion\w*|inclu\w*)\b/.test(q)
        ) {
            var ls;
            try {
                ls = await listaPlan();
            } catch (e) {
                return dizer('Não consegui ler as planilhas agora.');
            }
            return dizer(
                ls.length
                    ? 'Planilhas que você pode preencher:\n' +
                          ls
                              .map(function (p) {
                                  return (
                                      '• ' +
                                      p.nome +
                                      ' (colunas: ' +
                                      (p.colunas || [])
                                          .map(function (c) {
                                              return c.nome;
                                          })
                                          .join(', ') +
                                      ')'
                                  );
                              })
                              .join('\n') +
                          '\n\nDiga, por exemplo: adicionar na planilha ' +
                          ls[0].nome +
                          ': ' +
                          ((ls[0].colunas || [])[0] ? ls[0].colunas[0].nome + ' valor' : 'coluna valor') +
                          ', …'
                    : 'Nenhuma planilha disponível para o seu papel.'
            );
        }
        if (
            !/\b(salv\w*|grav\w*|adicion\w*|inclu\w*|insir\w*|coloc\w*|anot\w*|registr\w*|lanc\w*|preench\w*|envi\w*|mand\w*)\b/.test(
                q
            )
        )
            return null;
        var lista;
        try {
            lista = await listaPlan();
        } catch (e) {
            return dizer('Não consegui ler as planilhas agora (sem conexão com o banco).');
        }
        var b2 = nz(bruto),
            p = acharPlanilha(b2, lista);
        if (p) {
            var low = semAc(bruto).toLowerCase(),
                i0 = low.indexOf(nz(p.nome)),
                resto = i0 >= 0 ? bruto.slice(i0 + p.nome.length) : '';
            resto = resto.replace(/^\s*(?::|-|=|com|com os dados|colocando|onde|valores?)\s*/i, '');
            if (!resto.trim())
                return dizer(
                    'Qual dado vai na planilha "' +
                        p.nome +
                        '"? Escreva as colunas e valores, por exemplo: adicionar na planilha ' +
                        p.nome +
                        ': ' +
                        (p.colunas || [])
                            .slice(0, 2)
                            .map(function (c) {
                                return c.nome + ' valor';
                            })
                            .join(', ') +
                        '.\n\nColunas: ' +
                        (p.colunas || [])
                            .map(function (c) {
                                return c.nome;
                            })
                            .join(', ') +
                        '.'
                );
            var L = lerLinha(p, resto);
            if (!L.linhas.length)
                return dizer(
                    'Não achei nenhuma coluna da planilha "' +
                        p.nome +
                        '" no que você escreveu. Colunas: ' +
                        (p.colunas || [])
                            .map(function (c) {
                                return c.nome;
                            })
                            .join(', ') +
                        '.'
                );
            return dizer(
                'Confira a linha que vou adicionar:',
                null,
                null,
                caixaAcao({
                    icone: 'table-2',
                    titulo: 'Adicionar linha em ' + p.nome,
                    sub: 'Planilha · grava no banco do portal',
                    linhas: L.linhas,
                    nota: L.sobra.length ? 'Não usei: ' + L.sobra.join(' · ') : '',
                    ok: 'Adicionar linha',
                    fn: function () {
                        return inserirLinha(p, L.dados);
                    }
                })
            );
        }

        if (/\b(salv\w*|grav\w*|envi\w*|mand\w*|lanc\w*)\b/.test(q)) {
            var NP = window.PortalNotasPlanilha;
            if (!NP || !NP.ativo())
                return dizer(
                    'Ainda não há planilha configurada nas anotações. No painel de anotações, escolha a planilha e as colunas (Planilhas + Anotações) e eu salvo daqui. Ou diga o nome da planilha e os dados: adicionar na planilha NOME: coluna valor.'
                );
            var cf = window.PortalPrefs && window.PortalPrefs.ler('planNotas', null),
                nomeP = cf && cf.nome ? cf.nome : 'das anotações',
                cp = camposDoAgente().filter(function (x) {
                    return String(x.valor || '').trim();
                });
            return dizer(
                'Vou salvar o passageiro que está nas anotações. Confira:',
                null,
                null,
                caixaAcao({
                    icone: 'table-2',
                    titulo: 'Salvar na planilha ' + nomeP,
                    sub: 'Usa as colunas configuradas nas anotações',
                    linhas: cp.slice(0, 8).map(function (x) {
                        return [x.rot, String(x.valor).slice(0, 60)];
                    }),
                    nota: cp.length ? '' : 'As anotações estão vazias: preencha algum campo antes.',
                    ok: 'Salvar na planilha',
                    fn: async function () {
                        var ok = await NP.salvar();
                        return {
                            ok: !!ok,
                            t: ok
                                ? 'Salvo na planilha "' + nomeP + '".'
                                : 'Não foi possível salvar (veja o aviso do portal).'
                        };
                    }
                })
            );
        }
        return dizer('Qual planilha? Diga "quais planilhas" para ver as que você pode preencher.');
    }

    var DIAS_ACAO = [
        ['dom', /domingo|\bdom\b/],
        ['seg', /segunda|\bseg\b/],
        ['ter', /terca|\bter\b/],
        ['qua', /quarta|\bqua\b/],
        ['qui', /quinta|\bqui\b/],
        ['sex', /sexta|\bsex\b/],
        ['sab', /sabado|\bsab\b/]
    ];
    function acaoManutencao(bruto, q) {
        if (
            !/\bmanutencao\b/.test(q) ||
            (!/\b(avis\w+|faixa|banner|site|portal)\b/.test(q) &&
                !/\b(ligar|ativar|desligar|desativar|mostrar|ocultar|esconder|automatic\w*)\b/.test(q))
        )
            return null;
        if (!pode('manutencao_site'))
            return dizer('O aviso de manutenção é com os desenvolvedores (painel do desenvolvedor > Textos do site).');
        var C = window.PortalCore,
            modo = null,
            T = function (k) {
                return C && C.T ? C.T(k) || '' : '';
            };
        if (/\b(desligar|desativar|ocultar|esconder|tirar|remover|nunca)\b/.test(q)) modo = 'nunca';
        else if (/\b(ligar|ativar|mostrar|exibir|sempre|colocar)\b/.test(q)) modo = 'sempre';
        else if (/\b(automatic\w*|auto|normal)\b/.test(q)) modo = 'auto';
        var dias = DIAS_ACAO.filter(function (x) {
                return x[1].test(q);
            }).map(function (x) {
                return x[0];
            }),
            fx = [];
        var re = /(\d{1,2})\s*(?::|h)?\s*(\d{2})?\s*(?:h|horas?)?\s*(?:as|a|ate|-)\s*(\d{1,2})\s*(?::|h)?\s*(\d{2})?/g,
            m;
        while ((m = re.exec(q))) {
            var h1 = +m[1],
                h2 = +m[3];
            if (h1 < 24 && h2 <= 24)
                fx.push(
                    ('0' + h1).slice(-2) + ':' + (m[2] || '00') + '-' + ('0' + h2).slice(-2) + ':' + (m[4] || '00')
                );
        }
        if (!modo && (dias.length || fx.length)) modo = 'auto';
        var atual = T('site.manut_modo') || 'auto',
            rotM = { sempre: 'Sempre visível', nunca: 'Desligado', auto: 'Automático (dias e horários)' };
        if (!modo)
            return dizer(
                'Aviso de manutenção agora: ' +
                    rotM[atual] +
                    (atual === 'auto'
                        ? ' · dias: ' +
                          (T('site.manut_dias') || 'sex') +
                          ' · horários: ' +
                          (T('site.manut_faixas') || 'o dia todo')
                        : '') +
                    '.\n\nPeça, por exemplo: "ligar aviso de manutenção", "desligar aviso de manutenção" ou "aviso de manutenção automático às sextas das 08:00 às 12:00".'
            );
        var ups = [['site.manut_modo', modo]];
        if (dias.length) ups.push(['site.manut_dias', dias.join(',')]);
        if (fx.length) ups.push(['site.manut_faixas', fx.join(',')]);
        var linhas = [['Quando aparece', rotM[atual] + ' → ' + rotM[modo]]];
        if (dias.length) linhas.push(['Dias', dias.join(', ')]);
        if (fx.length) linhas.push(['Horários', fx.join(', ')]);
        return dizer(
            'Confira a mudança no aviso de manutenção. Ela vale para todos os usuários do portal:',
            null,
            null,
            caixaAcao({
                icone: 'triangle-alert',
                titulo: 'Aviso de manutenção',
                sub: 'Texto do site · todos veem',
                linhas: linhas,
                ok: 'Aplicar para todos',
                fn: async function () {
                    var c = banco();
                    if (!c) return { ok: false, t: 'Sem conexão com o banco agora.' };
                    var r = await c
                        .from('portal_textos')
                        .upsert(
                            ups.map(function (u) {
                                return { chave: u[0], valor: u[1] };
                            }),
                            { onConflict: 'chave' }
                        )
                        .select();
                    if (r.error || !r.data || r.data.length < ups.length)
                        return { ok: false, t: 'Não foi possível gravar (sem permissão). Nada foi alterado.' };
                    try {
                        if (C && C.recarregar) await C.recarregar();
                        if (typeof window.atualizarAvisoManutencao === 'function') window.atualizarAvisoManutencao();
                    } catch (e) {}
                    return { ok: true, t: 'Aplicado! O aviso de manutenção foi atualizado para todos.' };
                }
            })
        );
    }

    var MARCAS = /\{[^}\n]*\}|\[[^\]\n]*\]|https?:\/\/\S+|\b0800[\d ]*|\d[\d .\-()\/:h]*\d/g;
    async function iaChamarMelhorar(orig, titulo, extra) {
        var cfg = window.PORTAL_CONFIG || {},
            c = banco(),
            tok = '';
        try {
            var ses = await c.auth.getSession();
            tok = (ses && ses.data && ses.data.session && ses.data.session.access_token) || '';
        } catch (e) {
            tok = '';
        }
        if (!tok || !cfg.SUPABASE_URL) return { erro: 'nao_logado' };
        var ctrl = typeof AbortController === 'function' ? new AbortController() : null,
            tm = ctrl
                ? setTimeout(function () {
                      ctrl.abort();
                  }, CFG.IA_TIMEOUT_MS)
                : 0;
        try {
            var r = await fetch(
                String(cfg.SUPABASE_URL).replace(/\/+$/, '') + '/functions/v1/' + CFG.IA_FUNCAO_MELHORAR,
                {
                    method: 'POST',
                    cache: 'no-store',
                    credentials: 'omit',
                    referrerPolicy: 'no-referrer',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: 'Bearer ' + tok,
                        apikey: cfg.SUPABASE_ANON_KEY || ''
                    },
                    body: JSON.stringify(
                        Object.assign(
                            {
                                texto: String(orig)
                                    .replace(/[\u0000-\u0008\u000b-\u001f\u007f<>]/g, ' ')
                                    .slice(0, 3000),
                                titulo: limpaTxt(titulo, 80)
                            },
                            extra || {}
                        )
                    ),
                    signal: ctrl ? ctrl.signal : undefined
                }
            );
            var j = null;
            try {
                j = await r.json();
            } catch (e) {
                j = null;
            }
            if (r.ok && j && j.ok && typeof j.r === 'string' && j.r.trim())
                return {
                    texto: j.r
                        .replace(/\*\*|__|`/g, '')
                        .replace(/\r/g, '')
                        .replace(/\n{3,}/g, '\n\n')
                        .trim()
                        .slice(0, 3000)
                };
            return {
                erro: (j && typeof j.erro === 'string' && j.erro.slice(0, 30)) || 'http_' + r.status,
                espera: (j && Number(j.espera_s)) || 0
            };
        } catch (e) {
            return { erro: e && e.name === 'AbortError' ? 'timeout' : 'rede' };
        } finally {
            if (tm) clearTimeout(tm);
        }
    }

    async function melhorarComIA(orig, titulo) {
        if (CFG.IA_ATIVA === false || P.iaOff || !agente() || !banco()) return { erro: 'sem_ia' };
        if (ofensivo(orig)) return { erro: 'ofensivo' };
        var lm = iaLimiteLocal();
        if (!lm.ok) return { erro: 'limite' };
        IA.emVoo = true;
        IA.ultima = Date.now();
        IA.janela.push(IA.ultima);
        var r;
        try {
            r = await comPensando(iaChamarMelhorar(tirarCaixaAlta(orig), titulo));
        } finally {
            IA.emVoo = false;
        }
        if (!r.texto) return r;
        if (ofensivo(r.texto)) return { erro: 'ofensivo' };
        if (gritando(r.texto)) r.texto = tirarCaixaAlta(r.texto);
        var falta = (String(orig).match(MARCAS) || []).filter(function (m) {
            return r.texto.indexOf(m.trim()) < 0;
        });
        if (falta.length) return { erro: 'perdeu_dados' };
        if (!P.ia || P.ia.d !== hoje()) P.ia = { d: hoje(), n: 0 };
        P.ia.n++;
        P.ajudas++;
        ganhar(2, true);
        salvar();
        return r;
    }

    var VERBO_MEL =
        '(?:melhor\\w*|aprimor\\w*|revis\\w*|polir|poli|ajust\\w*|reescrev\\w*|corrij\\w*|capriche\\w*|suaviz\\w*|humaniz\\w*|profissionaliz\\w*|lapid\\w*|deix\\w+\\s+(?:mais\\s+)?(?:educad|profission|cordial|formal|claro|gentil|amig|simpatic|natural)\\w*)';
    var RE_MEL = new RegExp(
        '^(.{0,60}?)\\b(' +
            VERBO_MEL +
            ')\\b\\s*((?:(?:o|a|os|as|um|uma|esse|essa|este|esta|isso|meu|minha|seguinte|texto|mensagem|script|resposta|frase|abaixo|aqui|de|do|da|para mim|pra mim|por favor|pf|pfv|ai)\\b[\\s,]*){0,8})([:\\n\\-\\u2013,]?)\\s*["\\u201c\\u2018\']?([\\s\\S]*?)["\\u201d\\u2019\']?\\s*$',
        'i'
    );
    function lerMelhorar(bruto) {
        var m = RE_MEL.exec(semAc(String(bruto || '')).replace(/\r/g, ''));
        if (!m) return null;
        var pre = m[1].toLowerCase();
        if (/\b(como|qual|quais|por que|porque|o que|quando|onde|quem)\b/.test(pre)) return null;
        var skip = m[3] || '',
            sep = m[4] || '',
            corpo = String(bruto).replace(/\r/g, ''),
            pos = m[0].length - /(["\u201d\u2019']?\s*)$/.exec(m[0])[1].length - m[5].length;
        var txt = corpo
            .slice(pos)
            .replace(/\s+$/, '')
            .replace(/^["\u201c\u2018']|["\u201d\u2019']$/g, '')
            .trim();
        return {
            texto: txt,
            sep: sep,
            pre: pre.trim(),
            objeto: skip.trim(),
            tem: /\b(texto|mensagem|script|resposta|frase|isso|abaixo|aqui)\b/.test(skip)
        };
    }
    async function acaoMelhorar(bruto, q) {
        var lm = lerMelhorar(bruto);
        if (!lm) return null;
        if (!pode('melhorar_texto')) return negar('melhorar_texto');
        if (/\b(planilha|manutencao|oficiais)\b/.test(q) && !lm.sep) return null;
        var Pf = window.PortalPrefs,
            alvo = null,
            orig = '',
            titulo = '',
            modo = '';
        var explicito = !!lm.sep || /\n/.test(lm.texto) || lm.texto.length >= 30;
        function tituloDe(t) {
            var x =
                t
                    .replace(/\{[^}]*\}|[^A-Za-zÀ-ÿ0-9 ]/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim()
                    .split(' ')
                    .slice(0, 5)
                    .join(' ') || 'Script melhorado';
            return x[0].toUpperCase() + x.slice(1);
        }
        if (lm.texto.length >= 8 && explicito) {
            orig = lm.texto;
            modo = 'novo';
            titulo = tituloDe(orig);
        } else if (!lm.tem && lm.texto.length < 3 && lm.pre) return null;
        if (!modo) {
            var ms = meusScripts()
                .filter(function (x) {
                    return nz(x.t).length >= 3 && q.indexOf(nz(x.t)) >= 0;
                })
                .sort(function (a, b) {
                    return b.t.length - a.t.length;
                })[0];
            if (ms) {
                alvo = ms;
                orig = ms.x;
                titulo = ms.t;
                modo = 'meu';
            }
        }
        if (!modo) {
            var qs = q
                .replace(
                    /\b(melhor\w*|aprimor\w*|revis\w*|polir|ajust\w*|reescrev\w*|corrij\w*|capriche\w*|o|a|os|as|esse|este|esta|essa|meu|minha|script|scripts|texto|mensagem|resposta|oficial|do|da|de|para|por favor|pode|quero|preciso)\b/g,
                    ' '
                )
                .replace(/\s+/g, ' ')
                .trim();
            if (qs.length >= 3) {
                var hs = buscar(qs, analisar(qs)).filter(function (h) {
                    return h.e.tipo === 'script' && h.s >= 0.5;
                })[0];
                if (hs) {
                    orig = textoScript(hs.e);
                    titulo = hs.e.titulo;
                    modo = 'oficial';
                }
            }
        }
        if (!modo && lm.texto.length >= 8 && lm.tem) {
            orig = lm.texto;
            modo = 'novo';
            titulo = tituloDe(orig);
        }
        if (!modo || !orig)
            return dizer(
                'Para melhorar um texto ou script, me diga qual. Exemplos:\n• melhorar o texto: cole aqui a mensagem\n• melhorar o script Atraso de voo (um dos seus ou do portal)\nDepois eu mostro a versão ajustada e você escolhe se coloca em Meus scripts.'
            );
        if (ofensivo(orig))
            return dizer(
                'Esse texto tem xingamentos ou ofensas, então não vou melhorar nem guardar. Reescreva de forma respeitosa e eu ajudo com o tom.'
            );

        var ia = await melhorarComIA(orig, titulo);
        if (ia.erro === 'perdeu_dados') ia = await melhorarComIA(orig, titulo);
        if (ia.erro === 'ofensivo')
            return dizer(
                'A IA entendeu que o texto tem ofensas, então não vou melhorar nem guardar. Reescreva de forma respeitosa e eu ajudo com o tom.'
            );
        if (!ia.texto) {
            var e = ia.erro || '',
                msg =
                    e === 'sem_ia' || e === 'nao_logado'
                        ? 'A IA está desligada ou você não está logado. Entre na sua conta e tente de novo.'
                        : e === 'limite' || e === 'limite_min'
                          ? 'Atingi o limite de uso da IA por agora. Aguarde um pouco' +
                            (ia.espera ? ' (cerca de ' + Math.max(1, Math.ceil(ia.espera / 60)) + ' min)' : '') +
                            ' e peça de novo.'
                          : e === 'limite_dia' || e === 'limite_global'
                            ? 'O limite de uso da IA acabou por hoje. Tente de novo mais tarde ou amanhã.'
                            : e === 'perdeu_dados'
                              ? 'A IA mudou dados que não podiam mudar ({PAX}, números ou links) e descartei a resposta dela. Peça de novo.'
                              : e === 'fora_escopo'
                                ? 'A IA entendeu que isso não é uma mensagem de atendimento, então não melhorei.'
                                : 'Não consegui falar com a IA agora. Tente de novo em instantes.';
            return dizer(
                'Não melhorei o texto: ' +
                    msg +
                    '\n\nEsse pedido só é feito pela IA, por isso não aplico correção automática por regras.'
            );
        }
        var r = { t: ia.texto, notas: [], dicas: [], mudou: ia.texto.trim() !== orig.trim() },
            porIA = true;
        var aviso =
            'Versão escrita por IA: confira se o sentido, os prazos e as regras continuam corretos antes de usar.';
        if (!r.mudou) return dizer('A IA revisou "' + titulo + '" e não achou o que ajustar: já está bem escrito.');
        var nota = aviso;
        var o = {
            icone: 'sparkles',
            titulo: modo === 'novo' ? 'Texto melhorado' : titulo,
            sub:
                modo === 'meu'
                    ? 'Seu script · a versão nova vai para o mesmo script'
                    : modo === 'oficial'
                      ? 'Script oficial · o original não é alterado'
                      : 'Melhorado por IA · você confere antes',
            previa: r.t,
            nota: nota
        };
        if (modo === 'meu') {
            o.ok = 'Colocar no mesmo script';
            o.nota +=
                '\nO texto atual será substituído. Antes: «' +
                orig.slice(0, 220) +
                (orig.length > 220 ? '…' : '') +
                '»';
            o.fn = async function () {
                if (!Pf || !Pf.logado()) return { ok: false, t: 'Entre na sua conta (BP + senha) para salvar.' };
                var l = meusScripts(),
                    i = l.findIndex(function (x) {
                        return x.id === alvo.id;
                    });
                if (i < 0) return { ok: false, t: 'Não achei mais esse script. Nada foi alterado.' };
                l[i].x = String(r.t).slice(0, 3000);
                Pf.salvar('scriptsMeus', l);
                return { ok: true, t: 'Pronto: o texto de "' + l[i].t + '" foi atualizado em Scripts > Meus scripts.' };
            };
        } else {
            o.ok = 'Criar em Meus scripts';
            var tt = modo === 'oficial' ? titulo + ' (melhorado)' : titulo;
            o.fn = async function () {
                return criarScript(tt, r.t);
            };
        }
        return dizer(
            modo === 'oficial'
                ? 'Versão melhorada do script oficial. Ele não pode ser editado, mas posso criar uma cópia sua:'
                : modo === 'meu'
                  ? 'Esta é a versão melhorada do seu script. Confira antes de eu colocar no mesmo script:'
                  : 'Aqui está o texto melhorado. Confira e, se gostar, coloco em Meus scripts:',
            null,
            porIA ? 'Gerado por IA · pode errar · confira antes de salvar' : null,
            caixaAcao(o)
        );
    }

    function numPT(s) {
        s = String(s);
        if (/\d\.\d{3}(?!\d)/.test(s) && /,/.test(s)) s = s.replace(/\./g, '');
        else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
        return s.replace(',', '.');
    }
    function fmtNumPT(n) {
        var r = parseFloat(Number(n).toPrecision(12));
        return String(r)
            .replace('.', ',')
            .replace(/\B(?=(\d{3})+(?!\d))(?<![,]\d*)/g, '.');
    }
    function avaliar(expr) {
        var i = 0,
            s = expr.replace(/\s+/g, '');
        function num() {
            var m = /^\d+(\.\d+)?/.exec(s.slice(i));
            if (!m) throw 0;
            i += m[0].length;
            return parseFloat(m[0]);
        }
        function fat() {
            if (s[i] === '-') {
                i++;
                return -fat();
            }
            if (s[i] === '+') {
                i++;
                return fat();
            }
            if (s[i] === '(') {
                i++;
                var v = soma();
                if (s[i] !== ')') throw 0;
                i++;
                return v;
            }
            return num();
        }
        function prod() {
            var v = fat();
            while (s[i] === '*' || s[i] === '/') {
                var o = s[i++],
                    b = fat();
                if (o === '/' && b === 0) throw 1;
                v = o === '*' ? v * b : v / b;
            }
            return v;
        }
        function soma() {
            var v = prod();
            while (s[i] === '+' || s[i] === '-') {
                var o = s[i++],
                    b = prod();
                v = o === '+' ? v + b : v - b;
            }
            return v;
        }
        var r = soma();
        if (i !== s.length || !isFinite(r)) throw 0;
        return r;
    }
    function lerConta(bruto) {
        var t = ' ' + semAc(String(bruto)).toLowerCase() + ' ',
            gatilho =
                /\b(calcul\w*|quanto (e|eh|da|fica|vale|sera|seria|da)|faca? (a )?conta|conta de|resultado de|na calculadora)\b/.test(
                    t
                );
        var nua = /^\s*[\d\s.,+\-*/x×÷()%]+\s*$/.test(t) && /\d\s*([+*/x×÷%]|\s-\s)\s*\d?/.test(t);
        if (!gatilho && !nua) return null;
        t = t.replace(
            /\b(calcul\w*|quanto|e|eh|da|fica|vale|sera|seria|faca|fazer|a|o|conta|de conta|resultado|na|calculadora|para mim|pra mim|por favor|pode|poderia|me|ai|aqui|isso)\b(?!\s*(%|por cento))/g,
            function (m, w, off, str) {
                return /^(de)$/.test(w) ? m : ' ';
            }
        );
        var rotPct = null;
        t = t.replace(/(\d+(?:[.,]\d+)?)\s*(?:%|por cento)\s*de\s*(\d[\d.,]*)/g, function (m, p, v) {
            rotPct = rotPct === null && m.trim() === t.trim() ? p + '% de ' + v : false;
            return '(' + numPT(v) + '*' + numPT(p) + '/100)';
        });
        t = t
            .replace(/(\d)\s*x\s*(?=\d|\()/g, '$1*')
            .replace(/\b(vezes|multiplicad[oa] por|multiplicar por)\b/g, '*')
            .replace(/\b(dividid[oa] por|dividir por|dividido|sobre)\b/g, '/')
            .replace(/\b(mais|somar|soma)\b/g, '+')
            .replace(/\b(menos|subtrair|tirar)\b/g, '-')
            .replace(/[×]/g, '*')
            .replace(/[÷]/g, '/')
            .replace(/−/g, '-');
        t = t.replace(/(\d[\d.,]*)/g, function (m) {
            return /^[\d.,]+$/.test(m) ? numPT(m) : m;
        });
        t = t.replace(/\s+/g, ' ').trim();
        if (!/^[\d\s.+\-*/()]+$/.test(t) || !/\d/.test(t) || !/[+\-*/]/.test(t.replace(/^-/, ''))) return null;
        var v;
        try {
            v = avaliar(t);
        } catch (e) {
            return {
                erro:
                    e === 1
                        ? 'Não dá para dividir por zero.'
                        : 'Não consegui entender essa conta. Tente assim: calcule 12 x 8 + 3, ou: 15% de 230.'
            };
        }
        var mostra = t
            .replace(/\*/g, ' × ')
            .replace(/\//g, ' ÷ ')
            .replace(/(\d)\s*-\s*(?=[\d(])/g, '$1 − ')
            .replace(/\+/g, ' + ')
            .replace(/\s+/g, ' ')
            .replace(/\d+\.\d+|\d+/g, function (m) {
                return m.replace('.', ',');
            });
        return { t: t, v: v, mostra: rotPct ? rotPct : mostra.trim(), tela: mostra.replace(/\s/g, '') };
    }
    function docsFerr() {
        var l = [d],
            p = pipDoc();
        if (p) l.push(p);
        return l;
    }
    function acharEm(sel) {
        var l = docsFerr();
        for (var i = 0; i < l.length; i++) {
            var n = l[i].querySelector(sel);
            if (n) return n;
        }
        return null;
    }
    function abrirFerramenta(qual) {
        irParaAba('anotacoes');
        var nome = qual === 'calc' ? 'Calculadora' : qual === 'alarme' ? 'Alarme' : 'Anotações';
        var bs = [].slice.call(d.querySelectorAll('.np-aba-b'));
        bs.forEach(function (b) {
            if (b.textContent.indexOf(nome) >= 0) b.click();
        });
        if (ctxCelular() && !noPip()) fechar();
    }
    async function usarCalc(c) {
        abrirFerramenta('calc');
        await espera(450);
        var tela = acharEm('.ft-calc-tela'),
            eq = acharEm('.ft-tecla.is-igual');
        if (!tela || !eq)
            return { ok: false, t: 'Não achei a calculadora na tela. Abra o Painel de Anotações e tente de novo.' };
        tela.value = String(c.tela).replace(/[^\d,+\-×÷()−]/g, '');
        tela.dispatchEvent(new Event('input', { bubbles: true }));
        eq.click();
        try {
            destacar(tela.closest('.ft-calc') || tela);
        } catch (e) {}
        return {
            ok: true,
            t: 'Pronto: fiz a conta na calculadora do portal (' + c.mostra + ' = ' + fmtNumPT(c.v) + ').'
        };
    }
    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }
    function lerAlarme(bruto) {
        var t = ' ' + semAc(String(bruto)).toLowerCase() + ' ';
        if (!/\b(alarme|despertador|cronometro|timer|me (avise|lembre|chame|acorde)|lembrete)\b/.test(t)) return null;
        if (
            /^\s*(como|o que|onde|qual|quais|por que|porque|quando)\b/.test(t) ||
            /\?\s*$/.test(String(bruto)) ||
            /\b(meus|listar|lista|cancel\w+|apag\w+|remov\w+|desligar?|tocou|toca)\b/.test(t)
        )
            return null;
        var pedido =
            /\b(cri\w+|colocar?|coloqu\w+|ligar?|ligue|programar?|program\w+|marcar?|marque|defin\w+|ativ\w+|botar|bota|fazer|faca|quero|preciso|poe|pon\w+|iniciar?|inicie)\b/.test(
                t
            ) || /^\s*(alarme|timer|cronometro|me (avise|lembre|chame|acorde))\b/.test(t);
        if (!pedido) return null;
        var min = null,
            hora = null,
            rest = t,
            m;
        if (
            (m = /\b(?:em|daqui(?: a)?|por)\s+(\d+(?:[.,]\d+)?)\s*h(?:oras?)?\s*(?:e\s*)?(\d+)?\s*(?:min\w*)?\b/.exec(
                t
            )) &&
            /h/.test(m[0])
        ) {
            min = Math.round(parseFloat(m[1].replace(',', '.')) * 60 + (m[2] ? parseInt(m[2], 10) : 0));
            rest = t.replace(m[0], ' ');
        } else if ((m = /\b(?:em|daqui(?: a)?|por|de)?\s*(\d+(?:[.,]\d+)?)\s*(minutos?|min)\b/.exec(t))) {
            min = Math.round(parseFloat(m[1].replace(',', '.')));
            rest = t.replace(m[0], ' ');
        } else if ((m = /\b(?:em|daqui(?: a)?)\s+(meia hora|uma hora|uma hora e meia|duas horas)\b/.exec(t))) {
            min = { 'meia hora': 30, 'uma hora': 60, 'uma hora e meia': 90, 'duas horas': 120 }[m[1]];
            rest = t.replace(m[0], ' ');
        } else if (
            (m = /\b(?:as|para as|pras|pra as|a)?\s*(\d{1,2})\s*(?::|h)\s*(\d{2})?\b(?!\s*(?:min|minutos))/.exec(t)) &&
            +m[1] <= 23 &&
            (!m[2] || +m[2] <= 59)
        ) {
            hora = pad2(+m[1]) + ':' + pad2(m[2] ? +m[2] : 0);
            rest = t.replace(m[0], ' ');
        } else if ((m = /\b(?:as|para as|pras)\s+(\d{1,2})\b/.exec(t)) && +m[1] <= 23) {
            hora = pad2(+m[1]) + ':00';
            rest = t.replace(m[0], ' ');
        } else
            return {
                erro: 'Em quanto tempo ou em que horário? Exemplos: "alarme em 10 minutos para retornar ligação" ou "alarme às 14:30".'
            };
        if (min != null && (min < 1 || min > 720))
            return { erro: 'O alarme do portal aceita de 1 a 720 minutos (12 horas).' };
        var rot = String(bruto).replace(/\s+/g, ' ');
        rot = rot.replace(/^.*?\b(?:lembrete|para|pra|de|:)\s+(?=\S)/i, function (x) {
            return /\b(alarme|timer)\b/i.test(x) && !/(para|pra|lembrete|:)\s*$/i.test(x) ? x : '';
        });
        var rl =
            (/(?:lembrete|para|pra|avisar|me (?:avise|lembre|chame)(?: de| para)?)\s*[:\-]?\s*([^\d].{2,60})$/i.exec(
                String(bruto).replace(/\s+/g, ' ')
            ) || [])[1] || '';
        rl = rl
            .replace(/\b(em|daqui)\b.*$/i, '')
            .replace(/[.!]+$/, '')
            .trim();
        if (/^(alarme|timer|cronometro)$/i.test(rl)) rl = '';
        rl = rl.slice(0, 40);
        if (rl) rl = rl[0].toUpperCase() + rl.slice(1);
        var fim = new Date();
        if (min != null) fim = new Date(Date.now() + min * 60000);
        else {
            fim.setHours(+hora.slice(0, 2), +hora.slice(3), 0, 0);
            if (fim.getTime() <= Date.now() + 1000) fim.setDate(fim.getDate() + 1);
        }
        return { min: min, hora: hora, rot: rl, fim: fim };
    }
    async function criarAlarme(a) {
        var C = window.PortalCronometro,
            card = C && C.card;
        if (!card) return { ok: false, t: 'O alarme do portal não está disponível nesta página.' };
        var antes = C.lista().length,
            segs = card.querySelectorAll('.cr-seg-b'),
            q = function (s) {
                return card.querySelector(s);
            };
        if (segs.length > 1) segs[a.min != null ? 0 : 1].click();
        var campo = a.min != null ? q('#crMin') : q('#crHora'),
            rot = q('#crRot'),
            f = q('form.cr-form');
        if (!campo || !f) return { ok: false, t: 'Não achei o formulário de alarme na tela.' };
        campo.value = a.min != null ? String(a.min) : a.hora;
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        if (rot) {
            rot.value = a.rot || '';
            rot.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (f.requestSubmit) f.requestSubmit();
        else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        await espera(150);
        if (C.lista().length > antes)
            return {
                ok: true,
                t:
                    'Alarme criado' +
                    (a.rot ? ' ("' + a.rot + '")' : '') +
                    ': toca às ' +
                    pad2(a.fim.getHours()) +
                    ':' +
                    pad2(a.fim.getMinutes()) +
                    '. Deixe o portal aberto: o som só toca com a página aberta.'
            };
        var er = q('.cr-erro');
        return { ok: false, t: (er && !er.hidden && er.textContent) || 'Não consegui criar o alarme.' };
    }
    async function acaoFerramentas(bruto, q) {
        var al = lerAlarme(bruto);
        if (al) {
            if (al.erro) return dizer(al.erro);
            var hh = pad2(al.fim.getHours()) + ':' + pad2(al.fim.getMinutes());
            return dizer(
                'Posso criar este alarme no portal. Confira:',
                null,
                null,
                caixaAcao({
                    icone: 'alarm-clock',
                    titulo: 'Criar alarme',
                    sub:
                        al.min != null
                            ? 'Em ' +
                              (al.min >= 60
                                  ? Math.floor(al.min / 60) + ' h' + (al.min % 60 ? ' ' + (al.min % 60) + ' min' : '')
                                  : al.min + ' min') +
                              ' · toca às ' +
                              hh
                            : 'Toca às ' + hh + (al.fim.getDate() !== new Date().getDate() ? ' (amanhã)' : ''),
                    previa: al.rot ? 'Lembrete: ' + al.rot : 'Sem lembrete escrito',
                    nota: 'Usa o alarme do Painel de Anotações. Fica salvo só neste navegador e toca com o portal aberto.',
                    ok: 'Criar alarme',
                    fn: function () {
                        return criarAlarme(al);
                    }
                })
            );
        }
        if (/\b(meus|quais|ver|listar|lista)\b.*\b(alarmes?|lembretes?)\b|\balarmes? (ativos?|criados?)\b/.test(q)) {
            var L = (window.PortalCronometro && window.PortalCronometro.lista()) || [];
            return dizer(
                L.length
                    ? 'Alarmes ativos (' +
                          L.length +
                          '):\n' +
                          L.slice()
                              .sort(function (a, b) {
                                  return a.fim - b.fim;
                              })
                              .map(function (x) {
                                  var dt = new Date(x.fim);
                                  return (
                                      '• ' +
                                      pad2(dt.getHours()) +
                                      ':' +
                                      pad2(dt.getMinutes()) +
                                      (x.rot ? ' — ' + x.rot : '')
                                  );
                              })
                              .join('\n')
                    : 'Você não tem alarmes ativos agora. Quer criar um? Diga, por exemplo: alarme em 10 minutos.'
            );
        }
        var c = lerConta(bruto);
        if (c) {
            if (c.erro) return dizer(c.erro);
            return dizer(
                c.mostra + ' = ' + fmtNumPT(c.v),
                null,
                null,
                caixaAcao({
                    icone: 'calculator',
                    titulo: 'Resultado',
                    sub: 'Conta feita por mim',
                    previa: c.mostra + ' = ' + fmtNumPT(c.v),
                    nota: 'Confira os valores antes de usar. Se quiser, refaço a conta na calculadora do portal.',
                    ok: 'Fazer na calculadora do portal',
                    fn: function () {
                        return usarCalc(c);
                    }
                })
            );
        }
        var ab =
            /^(?:por favor\s+)?(?:abr\w*|abra|ir|va|vai|leve?|mostr\w*)\s+(?:para\s+|pra\s+|na\s+|no\s+|a\s+|o\s+)*(?:aba\s+|guia\s+|painel\s+(?:de\s+)?|tela\s+(?:de\s+)?)?(.+?)\s*$/.exec(
                q
            );
        if (ab) {
            var alvo = ab[1];
            if (/^(a |o )?(calculadora|calculo)$/.test(alvo)) {
                abrirFerramenta('calc');
                return dizer('Abri a calculadora do portal (Painel de Anotações).');
            }
            if (/^(o |um )?(alarme|alarmes|cronometro|timer)$/.test(alvo)) {
                abrirFerramenta('alarme');
                return dizer('Abri o alarme do portal (Painel de Anotações).');
            }
            var kt = Object.keys(ABAS).filter(function (k) {
                return nz(ABAS[k]) === alvo || k === alvo;
            })[0];
            if (
                (kt && /\b(aba|guia|painel|tela)\b/.test(q)) ||
                (kt && /^(abr\w*|abra|ir|va|vai)\b/.test(q) && nz(ABAS[kt]) === alvo)
            ) {
                irParaAba(kt);
                if (ctxCelular() && !noPip()) fechar();
                return dizer('Abri a aba ' + ABAS[kt] + '.');
            }
        }
        return null;
    }

    async function acoes(bruto0, q) {
        var bruto = corrigirAcao(bruto0);
        var rm = await acaoMelhorar(bruto0, q);
        if (rm) return rm;
        var rf = await acaoFerramentas(bruto0, q);
        if (rf) return rf;
        if (nivelRobo() < 1 && !agente()) {
            if (/\b(preench\w*|cri(ar|e) .*script|salv\w* .*planilha|manutencao)\b/.test(q))
                return dizer(
                    'Para eu agir no portal, entre com BP + senha. Aí eu preencho, crio scripts e muito mais, de acordo com o seu nível.'
                );
            return null;
        }
        var r;
        if (/\bmanutencao\b/.test(q)) {
            r = acaoManutencao(bruto, q);
            if (r) return r;
        }
        if (/\bplanilhas?\b/.test(q)) {
            r = await acaoPlanilha(bruto, q);
            if (r) return r;
        }
        if (/\bscripts?\b/.test(q)) {
            if (!pode('criar_script_ia') && /\b(cri(ar|e)|gerar|gere|montar|monte|ideias?|sugira|sugerir)\b/.test(q))
                return negar('criar_script_ia');
            r = acaoScript(bruto, q);
            if (r) return r;
        }
        if (/\b(ajuda|como)\b.*\b(preencher|criar)\b|^preencher( passageiro)?$/.test(q))
            return dizer(
                'Para preencher, escreva o dado do jeito que você falaria. Exemplos:\n• nome do passageiro é Maria Silva\n• preencher passageiro Maria Silva, localizador ABC123\n• mudar o nome do passageiro no script para João\nOs campos que valem são os das suas anotações. Eu mostro tudo num box e só preencho depois do seu Confirmar.'
            );
        if (!pode('preencher_campos') && lerPreenche(bruto)) return negar('preencher_campos');
        return acaoPreenche(bruto);
    }

    var APR = { vinc: {}, cliq: {}, resp: [], t: 0, p: null, arquivo: false, banco: false };
    var ckAtual = '',
        jaReg = {};
    function chaveBruta(t) {
        var vistos = {},
            o = [];
        toks(t).forEach(function (x) {
            if (!vistos[x]) {
                vistos[x] = 1;
                o.push(x);
            }
        });
        return o.sort().join(' ');
    }
    function chaveDe(t) {
        var vistos = {},
            o = [];
        toks(corrigir(t).t).forEach(function (x) {
            if (!vistos[x]) {
                vistos[x] = 1;
                o.push(x);
            }
        });
        return o.sort().join(' ');
    }
    function banco() {
        return window.suporteLuaSb || null;
    }
    function rpc(nome, args) {
        var c = banco();
        if (!c) return Promise.resolve({ error: { message: 'sem banco' } });
        try {
            return Promise.resolve(c.rpc(nome, args || {})).then(
                function (r) {
                    return r || { error: { message: 'sem resposta' } };
                },
                function (e) {
                    return { error: e || { message: 'erro' } };
                }
            );
        } catch (e) {
            return Promise.resolve({ error: e });
        }
    }
    function semFuncao(r) {
        return !!(r && r.error && /robo_|function|schema cache|does not exist/i.test(String(r.error.message || '')));
    }
    function aplicarSin(a, b) {
        var x = norm(a),
            y = norm(b);
        if (!x || !y || /\s/.test(x) || /\s/.test(y)) return;
        x = stem(x);
        y = stem(y);
        if (x === y) return;
        var g = (GRP[x] || [x]).concat(GRP[y] || [y]).filter(function (v, i, arr) {
            return arr.indexOf(v) === i;
        });
        g.forEach(function (v) {
            GRP[v] = g;
        });
    }
    function lim(v, n) {
        return typeof v === 'string'
            ? v
                  .replace(/\s+/g, ' ')
                  .trim()
                  .slice(0, n || 120)
            : '';
    }
    var TIPOS_OK = { sistema: 1, form: 1, slide: 1, script: 1, telefone: 1, guia: 1 };

    function normalizarMelhorias(j, auto) {
        var o = { sin: [], vinc: [], resp: [] };
        if (!j || typeof j !== 'object') return o;
        (Array.isArray(j.respostas) ? j.respostas : []).slice(0, 300).forEach(function (x) {
            var r = normResp(x);
            if (r) o.resp.push(r);
        });
        (Array.isArray(j.sinonimos) ? j.sinonimos : []).slice(0, 500).forEach(function (s) {
            var a = lim(s && s.palavra, 40),
                b = lim(s && s.equivale, 40);
            if (a && b && !/\s/.test(norm(a)) && !/\s/.test(norm(b))) o.sin.push({ a: a, b: b });
        });
        (Array.isArray(j.vinculos) ? j.vinculos : []).slice(0, 500).forEach(function (v) {
            var texto = lim(v && (v.pergunta || v.texto), 160),
                t = v && v.alvo && lim(v.alvo.tipo, 12),
                ti = v && v.alvo && lim(v.alvo.titulo, 160),
                ck = chaveDe(texto);
            if (ck && TIPOS_OK[t] && ti) o.vinc.push({ chave: ck, texto: texto, tipo: t, titulo: ti, auto: !!auto });
        });
        return o;
    }

    function slugResp(t) {
        return chaveBruta(t).replace(/ /g, '-').slice(0, 50) || 'resp';
    }

    var MARCA_CX = '\n\u27e6caixa\u27e7',
        _ICONES_ANTIGOS = [
            'info',
            'lightbulb',
            'megaphone',
            'triangle-alert',
            'circle-check',
            'circle-alert',
            'sparkles',
            'star',
            'bell',
            'clock',
            'calendar-clock',
            'plane',
            'ticket',
            'luggage',
            'credit-card',
            'banknote',
            'file-text',
            'clipboard-list',
            'list-checks',
            'workflow',
            'route',
            'phone',
            'headset',
            'life-buoy',
            'shield-check',
            'lock',
            'key-round',
            'book-open',
            'graduation-cap',
            'heart-handshake',
            'rocket',
            'message-circle'
        ];
    var TONS_BOX = [
            ['', 'Roxo (padrão)'],
            ['vermelho', 'Vermelho'],
            ['verde', 'Verde'],
            ['ambar', 'Âmbar'],
            ['azul', 'Azul'],
            ['cinza', 'Cinza']
        ],
        FORMATOS_BOX = [
            ['', 'Padrão'],
            ['destaque', 'Destaque'],
            ['simples', 'Simples']
        ],
        ALINHA_BOX = [
            ['', 'Esquerda'],
            ['centro', 'Centro'],
            ['largura', 'Largura toda']
        ];
    function opOk(l, v) {
        v = String(v || '');
        return v &&
            l.some(function (x) {
                return x[0] === v;
            })
            ? v
            : '';
    }
    function iconeOk(n) {
        n = String(n || '').toLowerCase();
        return /^[a-z0-9-]{2,30}$/.test(n) && !!d.getElementById('i-' + n) ? n : '';
    }

    var PT_IC = {
        telefone: 'phone',
        celular: 'smartphone',
        ligacao: 'phone',
        mensagem: 'message',
        conversa: 'message',
        email: 'mail',
        usuario: 'user',
        pessoa: 'user',
        equipe: 'users',
        dinheiro: 'banknote coins wallet',
        pagamento: 'credit-card banknote',
        cartao: 'credit-card',
        arquivo: 'file',
        documento: 'file',
        pasta: 'folder',
        aviso: 'alert bell triangle',
        alerta: 'alert siren',
        ajuda: 'help life-buoy',
        busca: 'search',
        seta: 'arrow',
        relogio: 'clock timer',
        tempo: 'clock timer',
        aviao: 'plane',
        voo: 'plane',
        bagagem: 'luggage',
        seguranca: 'shield lock',
        senha: 'key lock',
        livro: 'book',
        erro: 'x octagon',
        estrela: 'star',
        coracao: 'heart',
        casa: 'house home',
        calendario: 'calendar',
        data: 'calendar',
        lista: 'list',
        grafico: 'chart',
        ferramenta: 'wrench settings',
        config: 'settings'
    };
    function nomesIcones() {
        var o = [];
        [].forEach.call(d.querySelectorAll('symbol[id^="i-"]'), function (x) {
            o.push(x.id.slice(2));
        });
        return o.sort();
    }
    function seletorIconeRb(vazio, aoMudar) {
        var w = el('div', 'rb-pk'),
            cab = el('button', 'rb-pk-cab'),
            prev = el('span', 'rb-pk-prev'),
            nome = el('span', 'rb-pk-nome'),
            pn = el('div', 'rb-pk-pn'),
            busca = el('input', 'rb-rev-in'),
            cont = el('small'),
            grade = el('div', 'rb-pk-grade'),
            val = '';
        cab.type = 'button';
        busca.type = 'text';
        busca.placeholder = 'Buscar: telefone, aviso, seta, plane…';
        busca.maxLength = 30;
        pn.hidden = true;
        cab.appendChild(prev);
        cab.appendChild(nome);
        cab.appendChild(ic('chevron-down'));
        function set(v) {
            val = iconeOk(v);
            prev.textContent = '';
            if (val) prev.appendChild(ic(val));
            nome.textContent = val || vazio;
        }
        function desenhar() {
            var f = busca.value.trim().toLowerCase(),
                termos = f ? [f] : [];
            if (f)
                Object.keys(PT_IC).forEach(function (k) {
                    if (k.indexOf(f) === 0)
                        PT_IC[k].split(' ').forEach(function (t) {
                            termos.push(t);
                        });
                });
            var todos = nomesIcones(),
                ach = todos.filter(function (n) {
                    return (
                        !f ||
                        termos.some(function (t) {
                            return n.indexOf(t) >= 0;
                        })
                    );
                });
            cont.textContent = ach.length + ' de ' + todos.length + ' ícones';
            grade.textContent = '';
            var z = el('button', 'rb-ic-op rb-ic-op--nenhum', 'Sem');
            z.type = 'button';
            z.title = vazio;
            z.addEventListener('click', function () {
                set('');
                pn.hidden = true;
                aoMudar();
            });
            grade.appendChild(z);
            ach.forEach(function (n) {
                var b = comIcone('button', 'rb-ic-op' + (n === val ? ' is-on' : ''), n);
                b.type = 'button';
                b.title = n;
                b.setAttribute('aria-label', n);
                b.addEventListener('click', function () {
                    set(n);
                    pn.hidden = true;
                    aoMudar();
                });
                grade.appendChild(b);
            });
        }
        cab.addEventListener('click', function () {
            pn.hidden = !pn.hidden;
            if (!pn.hidden) {
                desenhar();
                busca.focus();
            }
        });
        busca.addEventListener('input', desenhar);
        pn.appendChild(busca);
        pn.appendChild(cont);
        pn.appendChild(grade);
        w.appendChild(cab);
        w.appendChild(pn);
        set('');
        return {
            n: w,
            get: function () {
                return val;
            },
            set: set
        };
    }
    function normBotoes(l) {
        var out = [];
        (Array.isArray(l) ? l : []).slice(0, 3).forEach(function (b) {
            if (!b || typeof b !== 'object') return;
            var t = lim(b.t, 30),
                k = b.k === 'aba' || b.k === 'copiar' ? b.k : 'link',
                v = String(b.v == null ? '' : b.v).trim();
            if (!t || !v) return;
            if (k === 'link') {
                if (/^#[A-Za-z0-9][A-Za-z0-9_\/:-]{1,80}$/.test(v)) v = v.slice(0, 82);
                else if (/^https:\/\/[^\s<>"']{4,300}$/i.test(v)) v = v.slice(0, 300);
                else return;
            } else if (k === 'aba') {
                if (!ABAS[v]) return;
            } else v = v.slice(0, 600);
            out.push({ t: t, k: k, v: v, i: iconeOk(b.i) });
        });
        return out;
    }
    function lerCaixa(raw) {
        raw = String(raw || '');
        var i = raw.indexOf(MARCA_CX),
            ex = {};
        if (i >= 0) {
            try {
                ex = JSON.parse(raw.slice(i + MARCA_CX.length)) || {};
            } catch (e) {
                ex = {};
            }
            raw = raw.slice(0, i);
        }
        return {
            texto: raw,
            icone: iconeOk(ex.i),
            botoes: normBotoes(ex.b),
            tom: opOk(TONS_BOX, ex.c),
            formato: opOk(FORMATOS_BOX, ex.f),
            alinha: opOk(ALINHA_BOX, ex.a)
        };
    }
    function empacotarResp(r) {
        if (!r.icone && !(r.botoes && r.botoes.length) && !r.tom && !r.formato && !r.alinha) return r.resposta;
        return (
            r.resposta +
            MARCA_CX +
            JSON.stringify({
                i: r.icone || '',
                c: r.tom || '',
                f: r.formato || '',
                a: r.alinha || '',
                b: (r.botoes || []).map(function (b) {
                    return { t: b.t, k: b.k, v: b.v, i: b.i || '' };
                })
            })
        );
    }
    function normResp(x) {
        if (!x || typeof x !== 'object') return null;
        var ps = (Array.isArray(x.perguntas) ? x.perguntas : [])
            .map(function (p) {
                return lim(p, 160);
            })
            .filter(function (p) {
                return p.length >= 3;
            })
            .slice(0, 12);
        var cx = lerCaixa(x.resposta);
        var r = cx.texto
            .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
            .replace(/[ \t]+/g, ' ')
            .replace(/\n{3,}/g, '\n\n')
            .trim()
            .slice(0, 1200);
        if (!ps.length || r.length < 3) return null;
        return {
            id: x.id ? lim(String(x.id), 60) : slugResp(ps[0]),
            dbId: x.dbId || null,
            titulo: lim(x.titulo, 100) || ps[0],
            perguntas: ps,
            resposta: r,
            icone: iconeOk(x.icone) || cx.icone,
            tom: opOk(TONS_BOX, x.tom) || cx.tom,
            formato: opOk(FORMATOS_BOX, x.formato) || cx.formato,
            alinha: opOk(ALINHA_BOX, x.alinha) || cx.alinha,
            botoes: Array.isArray(x.botoes) ? normBotoes(x.botoes) : cx.botoes
        };
    }
    function aplicarMelhorias(m) {
        (m.resp || []).forEach(function (r) {
            r._pt = r.perguntas.map(toks);
            var i = -1;
            APR.resp.forEach(function (x, k) {
                if (x.id === r.id) i = k;
            });
            if (i >= 0) APR.resp[i] = r;
            else APR.resp.push(r);
        });
        (m.sin || []).forEach(function (s) {
            aplicarSin(s.a, s.b);
        });
        (m.vinc || []).forEach(function (v) {
            var l = (APR.vinc[v.chave] = APR.vinc[v.chave] || []);
            var ja = l.filter(function (x) {
                return x.tipo === v.tipo && x.titulo === v.titulo;
            })[0];
            if (ja) {
                if (!v.auto) ja.auto = false;
            } else l.push({ tipo: v.tipo, titulo: v.titulo, auto: !!v.auto });
        });
    }
    function carregarApr(forca) {
        if (!forca && APR.p && Date.now() - APR.t < 120000) return APR.p;
        APR.t = Date.now();
        /* arquivo opcional (hoje não existe no site): é pedido só 1 vez por carregamento da página, não a cada atualização */
        if (!APR.arq || forca === 'arquivo') {
            APR.arq = fetch('robo-melhorias.json')
                .then(function (r) {
                    return r.ok ? r.json() : null;
                })
                .catch(function () {
                    return null;
                });
        }
        var arq = APR.arq;
        APR.p = Promise.all([arq, rpc('robo_ajustes'), rpc('robo_cliques'), rpc('robo_respostas')]).then(function (r) {
            if (r[1].data) APR.vinc = {};
            if (r[3] && r[3].data) APR.resp = [];
            if (r[0]) {
                APR.arquivo = true;
                aplicarMelhorias(normalizarMelhorias(r[0]));
            }
            if (r[1].data) {
                APR.banco = true;
                var m = { sin: [], vinc: [], resp: [] };
                r[1].data.forEach(function (a) {
                    if (a.tipo === 'sinonimo') m.sin.push({ a: a.chave, b: a.valor });
                    else if (a.tipo === 'vinculo') {
                        var p = String(a.valor).split('|');
                        m.vinc.push({ chave: a.chave, texto: a.texto || '', tipo: p[0], titulo: p.slice(1).join('|') });
                    }
                });
                aplicarMelhorias(m);
            }
            if (r[3] && r[3].data) {
                var mr = { resp: [] };
                r[3].data.forEach(function (x) {
                    var rr = normResp({
                        id: x.slug,
                        dbId: x.id,
                        titulo: x.titulo,
                        perguntas: x.perguntas,
                        resposta: x.resposta
                    });
                    if (rr) mr.resp.push(rr);
                });
                aplicarMelhorias(mr);
            }
            if (r[2].data) {
                APR.cliq = {};
                r[2].data.forEach(function (c) {
                    (APR.cliq[c.chave] = APR.cliq[c.chave] || {})[c.alvo] = Number(c.n);
                });
            }
            carregarAuto();
            return APR;
        });
        return APR.p;
    }
    function achaEntrada(v) {
        var alvo = norm(v.titulo),
            l = varrer().concat(guia());
        for (var i = 0; i < l.length; i++) if (l[i].tipo === v.tipo && norm(l[i].titulo) === alvo) return l[i];
        return null;
    }

    function cobre(a, b) {
        var s = 0,
            w = 0;
        a.forEach(function (t) {
            var pw = POUCO[t] ? 0.4 : 1,
                m = 0;
            b.forEach(function (u) {
                var v = sim(t, u);
                if (v > m) m = v;
            });
            s += pw * m;
            w += pw;
        });
        return w ? s / w : 0;
    }

    function notaResp(qt, pt) {
        if (!qt.length || !pt.length) return { s: 0, a: 0, b: 0 };
        var core = pt.some(function (t) {
            return (
                !POUCO[t] &&
                qt.some(function (u) {
                    return sim(t, u) >= 0.7;
                })
            );
        });
        var a = cobre(pt, qt),
            b = cobre(qt, pt),
            n = 0.65 * a + 0.35 * b;
        if (!core) n *= 0.5;
        return { s: n, a: a, b: b, direta: core && b >= 0.8 && a >= 0.6 };
    }
    function rankResp(bruto) {
        if (!APR.resp.length) return [];
        var qt = toks(corrigir(bruto).t);
        if (!qt.length) qt = toks(bruto);
        if (!qt.length) return [];
        var out = [];
        APR.resp.forEach(function (r) {
            var m = null;
            (r._pt || (r._pt = r.perguntas.map(toks))).forEach(function (pt) {
                var n = notaResp(qt, pt);
                if (!m || n.s > m.s || (n.direta && !m.direta)) m = n;
            });
            if (m && (m.direta || m.s >= 0.55)) out.push({ r: r, s: m.s, direta: !!m.direta });
        });
        out.sort(function (a, b) {
            return b.direta - a.direta || b.s - a.s;
        });
        return out;
    }

    function caixaResposta(r) {
        var b = el(
                'div',
                'rb-rbox' + (r.tom ? ' rb-rbox--t-' + r.tom : '') + (r.formato ? ' rb-rbox--f-' + r.formato : '')
            ),
            hd = el('div', 'rb-rbox-hd');
        var ib = el('span', 'rb-rbox-ic');
        ib.appendChild(ic(r.icone || 'info'));
        hd.appendChild(ib);
        hd.appendChild(el('strong', null, r.titulo));
        b.appendChild(hd);
        var corpo = el('div', 'rb-rbox-tx');
        r.resposta.split(/\n{2,}/).forEach(function (par) {
            var p = el('p');
            par.split('\n').forEach(function (ln, k) {
                if (k) p.appendChild(d.createElement('br'));
                p.appendChild(d.createTextNode(ln));
            });
            corpo.appendChild(p);
        });
        b.appendChild(corpo);
        if (r.botoes && r.botoes.length) {
            var bt = umaLinha(el('div', 'rb-rbox-bt' + (r.alinha ? ' rb-rbox-bt--' + r.alinha : '')));
            r.botoes.forEach(function (x) {
                var ico = x.i || (x.k === 'link' ? 'arrow-up-right' : x.k === 'aba' ? 'map-pin' : 'copy'),
                    a;
                if (x.k === 'link' && x.v.charAt(0) === '#') {
                    a = comIcone('a', 'rb-boxbtn', ico, x.t);
                    a.setAttribute('data-desc', 'Abre a janela ' + x.v);
                    a.href = x.v;
                    a.addEventListener('click', function (ev) {
                        ev.preventDefault();
                        uso('robo_resposta_botao');
                        fechar();
                        var ok = false;
                        try {
                            ok = !!(window.PortalModais && window.PortalModais.abrir(x.v));
                        } catch (e) {
                            ok = false;
                        }
                        if (!ok) {
                            try {
                                location.hash = x.v;
                            } catch (e) {}
                        }
                    });
                } else if (x.k === 'link') {
                    a = comIcone('a', 'rb-boxbtn', ico, x.t);
                    a.setAttribute(
                        'data-desc',
                        'Abre ' + x.v.replace(/^https:\/\/(www\.)?/i, '').split('/')[0] + ' em outra aba'
                    );
                    a.href = x.v;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    a.addEventListener('click', function () {
                        uso('robo_resposta_botao');
                        fechar();
                    });
                } else {
                    a = comIcone('button', 'rb-boxbtn', ico, x.t);
                    a.type = 'button';
                    a.setAttribute(
                        'data-desc',
                        x.k === 'aba' ? 'Vai para a aba ' + (ABAS[x.v] || x.v) : 'Copia: ' + cortar(x.v, 60)
                    );
                    a.addEventListener('click', function () {
                        uso('robo_resposta_botao');
                        if (x.k === 'aba') {
                            irParaAba(x.v);
                            if (ctxCelular()) fechar();
                        } else copiar(x.v, x.t);
                    });
                }
                bt.appendChild(a);
            });
            b.appendChild(bt);
        }
        return window.RoboNuvem
            ? window.RoboNuvem.caixa(b, ['tipo:resposta'], { slug: r.id, rotulo: 'Todas as respostas da equipe' })
            : b;
    }
    function mostrarResposta(r, bruto, nota) {
        ULT = { bruto: bruto, hits: [], e: null };
        P.ajudas++;
        ganhar(2, true);
        salvar();
        uso('robo_resposta_equipe');
        var cx = el('div', 'rb-env-cx');
        cx.appendChild(caixaResposta(r));
        cx.appendChild(linhaFeedback(bruto));
        return dizer(nota || '', null, 'Resposta escrita pela equipe do portal', cx);
    }

    async function responderEquipe(bruto) {
        try {
            await carregarApr();
        } catch (e) {}
        var h = rankResp(bruto);
        if (!h.length) return false;
        var top = h[0];
        delete IA.cache[chaveDe(bruto)];
        if (top.direta) {
            await mostrarResposta(top.r, bruto, '');
            return true;
        }

        var ph = h.slice(0, 5).map(function (x) {
            return {
                e: { tipo: 'guia', titulo: x.r.titulo, tab: '', texto: x.r.perguntas.join(' / ') },
                s: x.s,
                _r: x.r
            };
        });
        var ia = await comPensando(entenderIA(bruto, ph, 2, { regra: 'so_escolha_se_for_a_mesma_pergunta' }));
        if (!ia.erro && ia.esc && ia.conf >= 0.8 && ia.confere !== false) {
            await mostrarResposta(ia.esc._r, bruto, '');
            return true;
        }
        return false;
    }

    function registrarPergunta(texto, motivo, resposta) {
        if (ofensivo(texto)) return false;
        if (!agente()) return false;
        var t = String(texto || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 160);
        if (t.length < 3) return false;
        if (/\d{6,}|@|\bsenha\b|\bcpf\b/i.test(t) || SENSIVEL.test(t)) return false;
        var ck = chaveDe(t);
        if (!ck) return false;
        var k = ck + '|' + motivo;
        if (jaReg[k]) return true;
        jaReg[k] = 1;
        var args = { p_chave: ck, p_texto: t, p_motivo: motivo };
        if (motivo === 'ia_ruim') {
            var rr = String(resposta || '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 600);
            args.p_resposta = rr && !SENSIVEL.test(rr) ? rr : null;
        }
        rpc('robo_registrar_pergunta', args);
        return true;
    }
    function aprendeClique(e) {
        if (!ckAtual) return;
        var alvo = e.tipo + '|' + e.titulo,
            k = 'c|' + ckAtual + '|' + alvo;
        if (jaReg[k]) return;
        jaReg[k] = 1;
        RM('escolha', ULT.bruto || ckAtual, e);
        var m = (APR.cliq[ckAtual] = APR.cliq[ckAtual] || {});
        m[alvo] = (m[alvo] || 0) + 1;
        rpc('robo_clique_registrar', { p_chave: ckAtual, p_alvo: alvo });
    }

    function linhaFeedback(pergunta, respostaIA) {
        var l = el('div', 'rb-fb');
        l.appendChild(el('span', null, 'Isso ajudou?'));
        function fim(txt) {
            l.textContent = '';
            l.appendChild(el('span', 'rb-fb-ok', txt));
        }
        var s = comIcone('button', 'rb-fbbtn', 'check', 'Ajudou');
        s.type = 'button';
        s.addEventListener('click', function () {
            uso('robo_util');
            fim('Obrigado pelo retorno!');
        });
        var n = comIcone('button', 'rb-fbbtn rb-fbbtn--n', 'x', 'Não ajudou');
        n.type = 'button';
        n.addEventListener('click', function () {
            uso('robo_inutil');
            var ok = registrarPergunta(pergunta, respostaIA ? 'ia_ruim' : 'nao_ajudou', respostaIA);
            fim('Obrigado! ' + (ok ? 'Anotei o caso (sem nome nem BP) para os desenvolvedores me melhorarem.' : ''));
            (async function () {
                await reavaliar(pergunta);
                dizer('Se preferir, o Copilot Sofia pode ajudar com isso, ou tente me perguntar com outras palavras.', [
                    botaoSofia()
                ]);
            })();
        });
        l.appendChild(s);
        l.appendChild(n);
        return l;
    }

    function baixarJSON(doc, nome, obj) {
        var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }),
            url = (doc.defaultView || window).URL.createObjectURL(blob),
            a = doc.createElement('a');
        a.href = url;
        a.download = nome;
        doc.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () {
            try {
                (doc.defaultView || window).URL.revokeObjectURL(url);
            } catch (e) {}
        }, 4000);
    }
    function revisao(host) {
        host.textContent = '';
        var raiz = el('div', 'rb-rev');
        host.appendChild(raiz);
        if (!pode('ensinar_robo')) {
            raiz.appendChild(el('p', 'rb-rev-msg', 'Só desenvolvedores ensinam o robô.'));
            return;
        }
        var cab = el('div', 'rb-rev-cab');
        cab.appendChild(el('strong', null, 'Ensinar o Robô Lua'));
        var bar = el('div', 'rb-rev-bar');
        cab.appendChild(bar);
        raiz.appendChild(cab);
        var status = el('p', 'rb-rev-msg'),
            listaP = el('div', 'rb-rev-lista'),
            listaA = el('div', 'rb-rev-lista');
        function msgS(t, erro) {
            status.textContent = t;
            status.className = 'rb-rev-msg' + (erro ? ' is-err' : '');
        }
        var bAt = bBox('info', 'Atualizar', function () {
                carregar();
                return undefined;
            }),
            bEx = bBox(
                'copy',
                'Exportar JSON',
                function () {
                    return exportar();
                },
                '',
                'Exportado',
                'Falhou'
            ),
            bIm = bBox('plus', 'Importar JSON', function () {
                arq.click();
                return undefined;
            });
        var arq = el('input');
        arq.type = 'file';
        arq.accept = '.json,application/json';
        arq.hidden = true;
        bar.appendChild(bAt);
        bar.appendChild(bEx);
        bar.appendChild(bIm);
        bar.appendChild(arq);

        var edId = null,
            fP = el('textarea'),
            fR = el('textarea'),
            caixaR = el('div', 'rb-rev-linha rb-rev-novo'),
            tst = el('input'),
            tstRes = el('div', 'rb-rev-ia');
        fP.rows = 3;
        fP.maxLength = 1200;
        fP.placeholder =
            'Como o agente pode perguntar (uma frase por linha)\nEx.: O que aconteceu com o Fluxos de Atendimento?\nO que houve com os fluxos?';
        fR.rows = 5;
        fR.maxLength = 1200;
        fR.placeholder = 'A resposta que o robô vai dar, escrita por você (texto simples)';
        [fP, fR].forEach(function (t) {
            t.className = 'rb-rev-area';
        });

        var fTit = el('input', 'rb-rev-in'),
            pkBox = seletorIconeRb('Ícone automático', function () {
                atualizarPrev();
            }),
            btLinhas = [],
            prev = el('div', 'rb-rev-prev'),
            selTom = seletorCx('Cor', TONS_BOX),
            selFmt = seletorCx('Formato', FORMATOS_BOX),
            selAli = seletorCx('Botões', ALINHA_BOX);
        fTit.type = 'text';
        fTit.maxLength = 100;
        fTit.placeholder = 'Título do box (opcional; se vazio usa a 1ª pergunta)';
        function seletorCx(rot, lista) {
            var l = el('label', 'rb-cx-sel'),
                s = el('select');
            l.appendChild(el('span', null, rot));
            lista.forEach(function (o) {
                var op = el('option', null, o[1]);
                op.value = o[0];
                s.appendChild(op);
            });
            s.addEventListener('change', function () {
                atualizarPrev();
            });
            l.appendChild(s);
            return {
                n: l,
                get: function () {
                    return s.value;
                },
                set: function (v) {
                    s.value = v || '';
                }
            };
        }
        function lerBotoes() {
            return btLinhas
                .map(function (l) {
                    return {
                        t: l.t.value,
                        k: l.k.value,
                        v: l.k.value === 'aba' ? l.a.value : l.v.value,
                        i: l.ico.get()
                    };
                })
                .filter(function (b) {
                    return String(b.t).trim() && String(b.v).trim();
                });
        }
        function formResp() {
            return normResp({
                id: edId || undefined,
                titulo: fTit.value.trim() || undefined,
                perguntas: fP.value.split('\n'),
                resposta: fR.value,
                icone: pkBox.get(),
                tom: selTom.get(),
                formato: selFmt.get(),
                alinha: selAli.get(),
                botoes: lerBotoes()
            });
        }
        function atualizarPrev() {
            prev.textContent = '';
            var r = formResp();
            prev.appendChild(el('small', null, 'Prévia do que o agente vai ver:'));
            if (!r) {
                prev.appendChild(el('p', 'rb-rev-vazio', 'Escreva a pergunta e a resposta para ver o box.'));
                return;
            }
            prev.appendChild(caixaResposta(r));
        }
        var btBox = el('div', 'rb-bt-ed');
        for (var bi = 0; bi < 3; bi++)
            (function (n) {
                var ln = el('div', 'rb-bt-ln'),
                    t = el('input'),
                    k = el('select'),
                    v = el('input'),
                    a = el('select'),
                    ico = seletorIconeRb('Ícone automático', function () {
                        atualizarPrev();
                    });
                t.type = 'text';
                t.maxLength = 30;
                t.placeholder = 'Texto do botão ' + n;
                [
                    ['link', 'Abrir link'],
                    ['aba', 'Ir para uma aba'],
                    ['copiar', 'Copiar texto']
                ].forEach(function (o) {
                    var op = el('option', null, o[1]);
                    op.value = o[0];
                    k.appendChild(op);
                });
                v.type = 'text';
                v.maxLength = 600;
                v.placeholder = 'https://… ou #janela';
                Object.keys(ABAS).forEach(function (c) {
                    var op = el('option', null, ABAS[c]);
                    op.value = c;
                    a.appendChild(op);
                });
                function modo() {
                    var kk = k.value;
                    a.hidden = kk !== 'aba';
                    v.hidden = kk === 'aba';
                    v.placeholder = kk === 'link' ? 'https://… ou #janela' : 'texto que será copiado';
                }
                [t, k, v, a].forEach(function (x) {
                    x.addEventListener('input', function () {
                        modo();
                        atualizarPrev();
                    });
                    x.addEventListener('change', function () {
                        modo();
                        atualizarPrev();
                    });
                });
                modo();
                ln.appendChild(t);
                ln.appendChild(k);
                ln.appendChild(v);
                ln.appendChild(a);
                ln.appendChild(ico.n);
                btBox.appendChild(ln);
                btLinhas.push({ t: t, k: k, v: v, a: a, ico: ico, modo: modo });
            })(bi + 1);
        [fTit, fP, fR].forEach(function (x) {
            x.addEventListener('input', atualizarPrev);
        });
        function limparForm() {
            edId = null;
            fP.value = '';
            fR.value = '';
            fTit.value = '';
            pkBox.set('');
            selTom.set('');
            selFmt.set('');
            selAli.set('');
            btLinhas.forEach(function (l) {
                l.t.value = '';
                l.v.value = '';
                l.k.value = 'link';
                l.ico.set('');
                l.modo();
            });
            atualizarPrev();
        }
        function editarResp(r) {
            edId = r.id;
            fP.value = r.perguntas.join('\n');
            fR.value = r.resposta;
            fTit.value = r.titulo === r.perguntas[0] ? '' : r.titulo;
            pkBox.set(r.icone || '');
            selTom.set(r.tom);
            selFmt.set(r.formato);
            selAli.set(r.alinha);
            btLinhas.forEach(function (l, i) {
                var b = (r.botoes || [])[i];
                l.t.value = b ? b.t : '';
                l.k.value = b ? b.k : 'link';
                l.v.value = b && b.k !== 'aba' ? b.v : '';
                if (b && b.k === 'aba') l.a.value = b.v;
                l.ico.set(b ? b.i || '' : '');
                l.modo();
            });
            atualizarPrev();
            caixaR.open = true;
            caixaR.scrollIntoView && caixaR.scrollIntoView({ block: 'nearest' });
            msgS('Editando a resposta "' + r.titulo + '". Altere e toque em Salvar resposta.');
        }
        function salvarResp() {
            var r = formResp();
            if (!r) {
                msgS('Escreva pelo menos uma pergunta (3 letras ou mais) e a resposta.', true);
                return false;
            }
            var brutosBt = lerBotoes();
            if (brutosBt.length !== r.botoes.length) {
                msgS(
                    'Algum botão está incompleto ou inválido (links precisam começar com https:// ou ser só um # de janela, como #loginoverlay).',
                    true
                );
                return false;
            }
            if (
                ofensivo(r.resposta) ||
                r.perguntas.some(ofensivo) ||
                ofensivo(r.titulo) ||
                r.botoes.some(function (b) {
                    return ofensivo(b.t);
                })
            ) {
                msgS('Há palavras ofensivas no texto. Reescreva.', true);
                return false;
            }
            return rpc('robo_resposta_salvar', {
                p_slug: r.id,
                p_titulo: r.titulo,
                p_perguntas: r.perguntas,
                p_resposta: empacotarResp(r)
            }).then(function (x) {
                if (x.error) {
                    msgS(
                        semFuncao(x)
                            ? 'Falta rodar o SQL 54 no Supabase para salvar respostas escritas.'
                            : 'Não salvou: ' + x.error.message,
                        true
                    );
                    return false;
                }
                limparForm();
                fecharModalResp();
                carregar('Resposta salva. Os agentes recebem em até 2 minutos.');
                carregarApr(true);
                return true;
            });
        }
        var sumR = el('button', 'rb-rev-novo-b');
        sumR.type = 'button';
        sumR.appendChild(el('strong', null, 'Escrever uma resposta'));
        sumR.appendChild(
            el(
                'small',
                null,
                'Você escreve a resposta; o robô a usa para perguntas parecidas (não precisa ser a mesma frase).'
            )
        );
        caixaR.appendChild(sumR);
        var corR = el('div', 'rb-rev-corpo');
        corR.appendChild(fTit);
        corR.appendChild(fP);
        corR.appendChild(fR);
        corR.appendChild(el('p', 'rb-rev-dica', 'Ícone do box'));
        corR.appendChild(pkBox.n);
        var fm = el('div', 'rb-cx-fm');
        fm.appendChild(selTom.n);
        fm.appendChild(selFmt.n);
        fm.appendChild(selAli.n);
        corR.appendChild(fm);
        corR.appendChild(el('p', 'rb-rev-dica', 'Botões (até 3): texto, ação e ícone'));
        corR.appendChild(btBox);
        corR.appendChild(prev);
        atualizarPrev();
        var acR = umaLinha(el('div', 'rb-box-ac'));
        acR.appendChild(
            bBox(
                'check',
                'Salvar resposta',
                function () {
                    return salvarResp();
                },
                'rb-boxbtn--p',
                'Salvo',
                'Confira os dados'
            )
        );
        acR.appendChild(
            bBox('x', 'Limpar', function () {
                limparForm();
                return undefined;
            })
        );
        corR.appendChild(acR);
        corR.appendChild(
            el(
                'p',
                'rb-rev-dica',
                'Testar: escreva uma pergunta e veja qual resposta o robô daria (e a nota de semelhança).'
            )
        );
        var fT = el('div', 'rb-rev-form');
        tst.type = 'text';
        tst.maxLength = 160;
        tst.placeholder = 'pergunta de teste';
        fT.appendChild(tst);
        fT.appendChild(
            bBox('search', 'Testar', function () {
                tstRes.textContent = '';
                var q = lim(tst.value, 160);
                if (q.length < 3) return false;
                var h = rankResp(q);
                tstRes.textContent = h.length
                    ? h
                          .slice(0, 3)
                          .map(function (x) {
                              return (
                                  Math.round(x.s * 100) +
                                  '% · ' +
                                  x.r.titulo +
                                  (x.direta ? ' (responde direto)' : ' (só responde se a IA confirmar)')
                              );
                          })
                          .join('\n')
                    : 'Nenhuma resposta escrita parece com isso (nota abaixo de 50%).';
                return true;
            })
        );
        corR.appendChild(fT);
        corR.appendChild(tstRes);

        var modal = null,
            modalTit = el('strong', null, 'Escrever uma resposta'),
            modalAnt = null;
        function fecharModalResp() {
            if (!modal) return;
            var m = modal;
            modal = null;
            m.remove();
            d.removeEventListener('keydown', escModal, true);
            if (modalAnt && modalAnt.focus) {
                try {
                    modalAnt.focus();
                } catch (e) {}
            }
        }
        function escModal(ev) {
            if (ev.key === 'Escape' && modal) {
                ev.stopPropagation();
                fecharModalResp();
            }
        }
        function abrirModalResp() {
            if (modal) {
                modalTit.textContent = edId ? 'Editar resposta' : 'Escrever uma resposta';
                return;
            }
            modalAnt = d.activeElement;
            modalTit.textContent = edId ? 'Editar resposta' : 'Escrever uma resposta';
            modal = el('div', 'rb-modal');
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.setAttribute('aria-label', 'Resposta escrita pela equipe');
            var cx = el('div', 'rb-modal-cx'),
                hd = el('div', 'rb-modal-hd');
            hd.appendChild(modalTit);
            var fx = comIcone('button', 'rb-modal-x', 'x');
            fx.type = 'button';
            fx.setAttribute('aria-label', 'Fechar');
            fx.addEventListener('click', fecharModalResp);
            hd.appendChild(fx);
            var bd = el('div', 'rb-modal-bd');
            bd.appendChild(corR);
            cx.appendChild(hd);
            cx.appendChild(bd);
            modal.appendChild(cx);
            d.addEventListener('keydown', escModal, true);
            var dentro = raiz.closest && raiz.closest('.rb-painel');
            if (!dentro) modal.classList.add('rb-modal--tela');
            (dentro || (raiz.ownerDocument || d).body).appendChild(modal);
            atualizarPrev();
            setTimeout(function () {
                try {
                    fP.focus();
                } catch (e) {}
            }, 30);
        }
        Object.defineProperty(caixaR, 'open', {
            configurable: true,
            get: function () {
                return !!modal;
            },
            set: function (v) {
                if (v) abrirModalResp();
                else fecharModalResp();
            }
        });
        sumR.addEventListener('click', function () {
            if (!modal) limparForm();
            caixaR.open = true;
        });
        raiz.appendChild(status);
        raiz.appendChild(caixaR);
        raiz.appendChild(el('h4', null, 'Perguntas sem resposta'));
        raiz.appendChild(listaP);
        raiz.appendChild(el('h4', null, 'Já ensinado'));
        raiz.appendChild(listaA);

        function carregar(manter, erro) {
            msgS('Carregando…');
            listaP.textContent = '';
            listaA.textContent = '';
            Promise.all([
                rpc('robo_perguntas_lista', { p_status: 'aberta' }),
                rpc('robo_ajustes_lista'),
                rpc('robo_respostas')
            ]).then(function (r) {
                if (r[0].error || r[1].error) {
                    msgS(
                        semFuncao(r[0]) || semFuncao(r[1])
                            ? 'Falta rodar o SQL 53 no Supabase para a fila funcionar. Enquanto isso, o arquivo robo-melhorias.json já é lido pelo robô.'
                            : 'Não foi possível carregar agora (' +
                                  ((r[0].error || r[1].error).message || 'erro') +
                                  ').',
                        true
                    );
                    return;
                }
                if (manter) msgS(manter, erro);
                else
                    msgS(
                        (r[0].data || []).length
                            ? 'Toque em uma pergunta para ensinar o robô.'
                            : 'Nenhuma pergunta pendente. O robô respondeu tudo o que chegou!'
                    );
                (r[0].data || []).forEach(function (p) {
                    listaP.appendChild(linhaPergunta(p));
                });
                var respDb = ((r[2] && r[2].data) || [])
                    .map(function (x) {
                        return normResp({
                            id: x.slug,
                            dbId: x.id,
                            titulo: x.titulo,
                            perguntas: x.perguntas,
                            resposta: x.resposta
                        });
                    })
                    .filter(Boolean);
                if (r[2] && r[2].error && semFuncao(r[2]))
                    msgS('Falta rodar o SQL 54 no Supabase para as respostas escritas funcionarem.', true);
                if (!(r[1].data || []).length && !respDb.length)
                    listaA.appendChild(el('p', 'rb-rev-vazio', 'Nada ensinado ainda.'));
                respDb.forEach(function (rr) {
                    var l = el('div', 'rb-rev-aj');
                    l.appendChild(
                        el(
                            'span',
                            null,
                            'Resposta escrita: "' +
                                rr.titulo +
                                '" (' +
                                rr.perguntas.length +
                                ' pergunta' +
                                (rr.perguntas.length > 1 ? 's' : '') +
                                ')'
                        )
                    );
                    var gAc = el('span', 'rb-rev-acoes');
                    l.appendChild(gAc);
                    var ed = comIcone('button', 'rb-rev-x', 'pencil');
                    ed.type = 'button';
                    ed.setAttribute('aria-label', 'Editar');
                    ed.addEventListener('click', function () {
                        editarResp(rr);
                    });
                    gAc.appendChild(ed);
                    var rm = comIcone('button', 'rb-rev-x', 'trash-2');
                    rm.type = 'button';
                    rm.setAttribute('aria-label', 'Remover');
                    rm.addEventListener('click', function () {
                        rpc('robo_resposta_remover', { p_id: rr.dbId }).then(function (x) {
                            if (x.error) msgS('Não consegui remover.', true);
                            else {
                                l.remove();
                                carregarApr(true);
                                msgS('Removido. Os agentes deixam de receber em até 2 minutos.');
                            }
                        });
                    });
                    gAc.appendChild(rm);
                    listaA.appendChild(l);
                });
                (r[1].data || []).forEach(function (a) {
                    var l = el('div', 'rb-rev-aj');
                    l.appendChild(
                        el(
                            'span',
                            null,
                            a.tipo === 'sinonimo'
                                ? '"' + a.chave + '" = "' + a.valor + '"'
                                : '"' + (a.texto || a.chave) + '" → ' + a.valor.replace('|', ': ')
                        )
                    );
                    var rm = comIcone('button', 'rb-rev-x', 'trash-2');
                    rm.type = 'button';
                    rm.setAttribute('aria-label', 'Remover');
                    rm.addEventListener('click', function () {
                        rpc('robo_ajuste_remover', { p_id: a.id }).then(function (x) {
                            if (x.error) msgS('Não consegui remover.', true);
                            else {
                                l.remove();
                                msgS('Removido. O robô esquece na próxima atualização da página.');
                            }
                        });
                    });
                    l.appendChild(rm);
                    listaA.appendChild(l);
                });
            });
        }
        function linhaPergunta(p) {
            var l = el('details', 'rb-rev-linha'),
                sm = el('summary');
            sm.appendChild(el('strong', null, p.texto));
            sm.appendChild(
                el(
                    'small',
                    null,
                    p.n_sem +
                        ' sem resposta · ' +
                        p.n_nao +
                        ' "não ajudou"' +
                        (p.n_ia ? ' · ' + p.n_ia + ' resposta(s) de IA ruim(ns)' : '')
                )
            );
            l.appendChild(sm);
            var corpo = el('div', 'rb-rev-corpo'),
                sel = '',
                tok = el('div', 'rb-rev-toks');
            if (p.ultima_resposta_ia) {
                corpo.appendChild(el('p', 'rb-rev-dica', 'Última resposta da IA marcada como ruim:'));
                corpo.appendChild(el('p', 'rb-rev-ia', p.ultima_resposta_ia));
            }
            corpo.appendChild(
                el('p', 'rb-rev-dica', 'Sinônimo: toque na palavra que o robô não entendeu e diga a que ela equivale.')
            );
            toks(p.texto)
                .filter(function (t, i, a) {
                    return a.indexOf(t) === i;
                })
                .forEach(function (t) {
                    var b = el('button', 'rb-rev-tok', t);
                    b.type = 'button';
                    b.addEventListener('click', function () {
                        sel = t;
                        tok.querySelectorAll('.rb-rev-tok').forEach(function (x) {
                            x.classList.toggle('is-on', x === b);
                        });
                    });
                    tok.appendChild(b);
                });
            corpo.appendChild(tok);
            var f1 = el('div', 'rb-rev-form'),
                eq = el('input');
            eq.type = 'text';
            eq.maxLength = 40;
            eq.placeholder = 'equivale a… (ex.: bagagem)';
            var sv = bBox(
                'check',
                'Salvar sinônimo',
                function () {
                    if (!sel || !lim(eq.value, 40) || /\s/.test(norm(eq.value))) {
                        msgS('Escolha uma palavra e digite uma só palavra equivalente.', true);
                        return false;
                    }
                    return rpc('robo_ajuste_salvar', {
                        p_tipo: 'sinonimo',
                        p_chave: sel,
                        p_valor: lim(eq.value, 40)
                    }).then(function (r) {
                        if (r.error) {
                            msgS('Não salvou: ' + r.error.message, true);
                            return false;
                        }
                        aplicarSin(sel, eq.value);
                        msgS('Sinônimo salvo e já valendo.');
                        carregar();
                        return undefined;
                    });
                },
                '',
                'Salvo',
                'Confira os dados'
            );
            f1.appendChild(eq);
            f1.appendChild(sv);
            corpo.appendChild(f1);
            var bEsc = bBox('check', 'Escrever resposta para esta pergunta', function () {
                limparForm();
                fP.value = p.texto;
                caixaR.open = true;
                caixaR.scrollIntoView && caixaR.scrollIntoView({ block: 'nearest' });
                fR.focus();
                return undefined;
            });
            corpo.appendChild(bEsc);
            corpo.appendChild(el('p', 'rb-rev-dica', 'Ou ligue a pergunta a um item do portal:'));
            var f2 = el('div', 'rb-rev-form'),
                bu = el('input'),
                res = el('div', 'rb-rev-res');
            bu.type = 'text';
            bu.maxLength = 60;
            bu.placeholder = 'buscar item (ex.: reembolso)';
            f2.appendChild(bu);
            corpo.appendChild(f2);
            corpo.appendChild(res);
            var tmr = null;
            bu.addEventListener('input', function () {
                clearTimeout(tmr);
                tmr = setTimeout(function () {
                    res.textContent = '';
                    var q = lim(bu.value, 60);
                    if (q.length < 3) return;
                    buscar(q, analisar(q))
                        .slice(0, 5)
                        .forEach(function (h) {
                            var b = bBox('map-pin', cortar(ROT[h.e.tipo] + ': ' + h.e.titulo, 46), function () {
                                return rpc('robo_ajuste_salvar', {
                                    p_tipo: 'vinculo',
                                    p_chave: p.chave,
                                    p_valor: h.e.tipo + '|' + h.e.titulo,
                                    p_texto: p.texto
                                }).then(function (r) {
                                    if (r.error) {
                                        msgS('Não salvou: ' + r.error.message, true);
                                        return false;
                                    }
                                    aplicarMelhorias({
                                        sin: [],
                                        vinc: [{ chave: p.chave, texto: p.texto, tipo: h.e.tipo, titulo: h.e.titulo }]
                                    });
                                    rpc('robo_pergunta_status', { p_chave: p.chave, p_status: 'resolvida' });
                                    msgS('Pronto! Essa pergunta agora leva a "' + h.e.titulo + '".');
                                    l.remove();
                                    return undefined;
                                });
                            });
                            res.appendChild(b);
                        });
                }, 250);
            });
            var ac = umaLinha(el('div', 'rb-box-ac'));
            ac.appendChild(
                bBox('x', 'Ignorar', function () {
                    return rpc('robo_pergunta_status', { p_chave: p.chave, p_status: 'ignorada' }).then(function () {
                        l.remove();
                        return undefined;
                    });
                })
            );
            corpo.appendChild(ac);
            l.appendChild(corpo);
            return l;
        }
        function exportar() {
            return Promise.all([
                rpc('robo_ajustes_lista'),
                rpc('robo_perguntas_lista', { p_status: 'aberta' }),
                rpc('robo_respostas')
            ]).then(function (r) {
                if (r[0].error) {
                    msgS(
                        semFuncao(r[0]) ? 'Falta rodar o SQL 53 para exportar.' : 'Não consegui exportar agora.',
                        true
                    );
                    return false;
                }
                var obj = {
                    versao: 1,
                    exportadoEm: new Date().toISOString(),
                    sinonimos: [],
                    vinculos: [],
                    respostas: [],
                    perguntasPendentes: []
                };
                (r[0].data || []).forEach(function (a) {
                    if (a.tipo === 'sinonimo') obj.sinonimos.push({ palavra: a.chave, equivale: a.valor });
                    else {
                        var p = String(a.valor).split('|');
                        obj.vinculos.push({
                            pergunta: a.texto || a.chave,
                            alvo: { tipo: p[0], titulo: p.slice(1).join('|') }
                        });
                    }
                });
                ((r[2] && r[2].data) || []).forEach(function (x) {
                    obj.respostas.push({ id: x.slug, titulo: x.titulo, perguntas: x.perguntas, resposta: x.resposta });
                });
                (r[1].data || []).forEach(function (q) {
                    obj.perguntasPendentes.push({ texto: q.texto, semResposta: q.n_sem, naoAjudou: q.n_nao });
                });
                baixarJSON(
                    host.ownerDocument || d,
                    'robo-melhorias-' + new Date().toISOString().slice(0, 10) + '.json',
                    obj
                );
                msgS('Arquivo exportado. Para o robô ler sem banco, salve-o como robo-melhorias.json na raiz do site.');
                return true;
            });
        }
        arq.addEventListener('change', function () {
            var f = arq.files && arq.files[0];
            arq.value = '';
            if (!f) return;
            if (f.size > 1000000) {
                msgS('Arquivo grande demais (máximo 1 MB).', true);
                return;
            }
            var fr = new FileReader();
            fr.onerror = function () {
                msgS('Não consegui ler o arquivo.', true);
            };
            fr.onload = function () {
                var j;
                try {
                    j = JSON.parse(String(fr.result));
                } catch (e) {
                    msgS('Esse arquivo não é um JSON válido.', true);
                    return;
                }
                var m = normalizarMelhorias(j),
                    total = m.sin.length + m.vinc.length + m.resp.length;
                if (!total) {
                    msgS('O arquivo não tem sinônimos nem respostas cadastradas para importar.', true);
                    return;
                }
                msgS('Importando ' + total + ' ajuste(s)…');
                var ok = 0,
                    falhas = 0,
                    fila = [];
                m.sin.forEach(function (s) {
                    fila.push(function () {
                        return rpc('robo_ajuste_salvar', { p_tipo: 'sinonimo', p_chave: s.a, p_valor: s.b });
                    });
                });
                m.resp.forEach(function (r) {
                    fila.push(function () {
                        return rpc('robo_resposta_salvar', {
                            p_slug: r.id,
                            p_titulo: r.titulo,
                            p_perguntas: r.perguntas,
                            p_resposta: r.resposta
                        });
                    });
                });
                m.vinc.forEach(function (v) {
                    fila.push(function () {
                        return rpc('robo_ajuste_salvar', {
                            p_tipo: 'vinculo',
                            p_chave: v.chave,
                            p_valor: v.tipo + '|' + v.titulo,
                            p_texto: v.texto
                        });
                    });
                });
                (function passo(i) {
                    if (i >= fila.length) {
                        aplicarMelhorias(m);
                        carregar(
                            'Importação concluída: ' +
                                ok +
                                ' salvo(s)' +
                                (falhas ? ', ' + falhas + ' com erro (confira o SQL 53 e a sua permissão)' : '') +
                                '. Já valendo no robô.',
                            !!falhas && !ok
                        );
                        return;
                    }
                    fila[i]().then(function (r) {
                        if (r.error) falhas++;
                        else ok++;
                        passo(i + 1);
                    });
                })(0);
            };
            fr.readAsText(f);
        });
        carregar();
    }

    var IA = { janela: [], ultima: 0, bloqueioAte: 0, bloqMsg: 'iaBloqueada', emVoo: false, hist: [], cache: {} };
    function iaLimiteLocal() {
        var t = Date.now();
        if (IA.emVoo) return { ok: false, motivo: 'voo' };
        if (IA.bloqueioAte > t) return { ok: false, motivo: 'bloq' };
        if (!P.ia || P.ia.d !== hoje()) P.ia = { d: hoje(), n: 0 };
        if (P.ia.n >= CFG.IA_LIMITE_DIA) return { ok: false, motivo: 'dia' };
        IA.janela = IA.janela.filter(function (x) {
            return t - x < 60000;
        });
        if (IA.janela.length >= CFG.IA_LIMITE_MIN)
            return { ok: false, motivo: 'min', s: Math.max(1, Math.ceil((60000 - (t - IA.janela[0])) / 1000)) };
        if (t - IA.ultima < CFG.IA_INTERVALO_MS)
            return {
                ok: false,
                motivo: 'min',
                s: Math.max(1, Math.ceil((CFG.IA_INTERVALO_MS - (t - IA.ultima)) / 1000))
            };
        return { ok: true };
    }
    function limpaTxt(t, n) {
        return String(t || '')
            .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
            .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[e-mail]')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, n);
    }

    function iaMontarCtx(hits) {
        var vistos = {},
            out = [];
        (hits || []).forEach(function (h) {
            var e = h && h.e;
            if (!e || out.length >= CFG.IA_MAX_CTX) return;
            var k = e.tipo + '|' + e.titulo;
            if (vistos[k]) return;
            vistos[k] = 1;
            var tx = e.texto || '';
            if (e.tipo === 'telefone' && e.nums && e.nums.length) tx += ' Telefones: ' + e.nums.join(' / ');
            out.push({
                t: String(e.tipo).slice(0, 12),
                a: e.tab ? String(ABAS[e.tab] || '') : '',
                n: limpaTxt(e.titulo, 120),
                x: limpaTxt(tx, 450)
            });
        });
        return out;
    }
    async function iaChamar(bruto, hits) {
        var cfg = window.PORTAL_CONFIG || {},
            c = banco(),
            tok = '';
        try {
            var ses = await c.auth.getSession();
            tok = (ses && ses.data && ses.data.session && ses.data.session.access_token) || '';
        } catch (e) {
            tok = '';
        }
        if (!tok || !cfg.SUPABASE_URL) return { erro: 'nao_logado' };
        var ctrl = typeof AbortController === 'function' ? new AbortController() : null,
            tm = ctrl
                ? setTimeout(function () {
                      ctrl.abort();
                  }, CFG.IA_TIMEOUT_MS)
                : 0;
        try {
            var r = await fetch(String(cfg.SUPABASE_URL).replace(/\/+$/, '') + '/functions/v1/' + CFG.IA_FUNCAO, {
                method: 'POST',
                cache: 'no-store',
                credentials: 'omit',
                referrerPolicy: 'no-referrer',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + tok,
                    apikey: cfg.SUPABASE_ANON_KEY || ''
                },
                body: JSON.stringify({
                    q: bruto,
                    ctx: iaMontarCtx(hits),
                    h: IA.hist.slice(-2),
                    aba: String(abaAtual() || '').slice(0, 20),
                    estilo: window.RoboNuvem ? window.RoboNuvem.estilo() : ''
                }),
                signal: ctrl ? ctrl.signal : undefined
            });
            var j = null;
            try {
                j = await r.json();
            } catch (e) {
                j = null;
            }
            if (r.ok && j && j.ok && typeof j.r === 'string' && j.r.trim())
                return {
                    texto: j.r
                        .replace(/\*\*|__|`/g, '')
                        .trim()
                        .slice(0, CFG.IA_MAX_RESP),
                    sb: !!j.sb
                };
            return {
                erro: (j && typeof j.erro === 'string' && j.erro.slice(0, 30)) || 'http_' + r.status,
                espera: (j && Number(j.espera_s)) || 0
            };
        } catch (e) {
            return { erro: e && e.name === 'AbortError' ? 'timeout' : 'rede' };
        } finally {
            if (tm) clearTimeout(tm);
        }
    }
    async function comPensando(promessa) {
        var ind = el('div', 'rb-m rb-m--robo');
        ind.appendChild(avatar());
        var dg = el('div', 'rb-t rb-dig');
        dg.innerHTML = '<i></i><i></i><i></i>';
        ind.appendChild(dg);
        msgs.appendChild(ind);
        msgs.scrollTop = msgs.scrollHeight;
        try {
            return await promessa;
        } finally {
            ind.remove();
        }
    }
    function mostrarRespostaIA(bruto, texto, hits, semBase) {
        var fontes = (hits || [])
            .map(function (h) {
                return h.e;
            })
            .filter(function (e) {
                return e && e.tipo !== 'guia';
            })
            .slice(0, 2);
        if (!fontes.length)
            fontes = (hits || [])
                .map(function (h) {
                    return h.e;
                })
                .filter(function (e) {
                    return e && e.tab;
                })
                .slice(0, 1);
        if (fontes[0]) ctx.ult = fontes[0];
        var cx = el('div', 'rb-env-cx');
        if (fontes.length) {
            cx.appendChild(el('p', 'rb-ia-fontes', 'Itens do portal usados como base:'));
            fontes.forEach(function (e) {
                cx.appendChild(caixa(e));
            });
        }
        cx.appendChild(linhaFeedback(bruto, texto));
        var bts = semBase || PROC.test(norm(bruto)) ? [botaoSofia()] : [];
        return dizer(
            texto,
            bts,
            'Resposta gerada por IA · pode errar · confirme no portal ou no Copilot Sofia antes de agir',
            cx
        );
    }

    async function tentarIA(bruto, hits) {
        if (CFG.IA_ATIVA === false || P.iaOff || !agente() || !banco()) return false;
        var ck = chaveDe(bruto),
            c0 = IA.cache[ck];
        if (c0 && Date.now() - c0.t < 1800000) {
            await mostrarRespostaIA(bruto, c0.texto, hits, c0.sb);
            return true;
        }
        var lm = iaLimiteLocal();
        if (!lm.ok) {
            if (lm.motivo === 'voo' || (lm.motivo === 'bloq' && !IA.bloqMsg)) return false;
            await dizer(
                lm.motivo === 'dia'
                    ? falar('iaLimiteDia', { n: P.ia.n })
                    : lm.motivo === 'bloq'
                      ? falar(IA.bloqMsg)
                      : falar('iaLimiteMin', { s: lm.s || 5 })
            );
            return false;
        }
        if (!P.iaAviso) {
            P.iaAviso = true;
            salvar();
            await dizer(falar('iaAviso'), [
                {
                    t: 'Desligar a IA',
                    f: function () {
                        P.iaOff = true;
                        salvar();
                        montarMenu();
                        dizer(falar('iaDesligada'));
                    }
                }
            ]);
        }
        IA.emVoo = true;
        IA.ultima = Date.now();
        IA.janela.push(IA.ultima);
        var r;
        try {
            r = await comPensando(iaChamar(bruto, hits));
        } finally {
            IA.emVoo = false;
        }
        if (r.texto) {
            if (!P.ia || P.ia.d !== hoje()) P.ia = { d: hoje(), n: 0 };
            P.ia.n++;
            P.ajudas++;
            ganhar(2, true);
            salvar();
            IA.hist.push({ p: bruto.slice(0, 200), r: r.texto.slice(0, 300) });
            while (IA.hist.length > 4) IA.hist.shift();
            var ks = Object.keys(IA.cache);
            if (ks.length >= 30) delete IA.cache[ks[0]];
            IA.cache[ck] = { texto: r.texto, sb: r.sb, t: Date.now() };
            if (r.sb) registrarPergunta(bruto, 'sem_resposta');
            await mostrarRespostaIA(bruto, r.texto, hits, r.sb);
            return true;
        }
        var e = r.erro || '';
        if (e === 'conteudo') {
            violar();
            await dizer(falar('iaConteudo'));
            return true;
        }
        if (e === 'bloqueado') {
            IA.bloqueioAte = Date.now() + 600000;
            IA.bloqMsg = 'iaBloqueada';
            await dizer(falar('iaBloqueada'));
            return false;
        }
        if (e === 'limite_global') {
            IA.bloqueioAte = Date.now() + 1800000;
            IA.bloqMsg = 'iaLimiteGlobal';
            await dizer(falar('iaLimiteGlobal'));
            return false;
        }
        if (e === 'desativada') {
            IA.bloqueioAte = Date.now() + 600000;
            IA.bloqMsg = 'iaDesligada';
            await dizer(falar('iaDesligada'));
            return false;
        }
        if (e === 'limite_dia') {
            P.ia = { d: hoje(), n: Math.max(P.ia ? P.ia.n : 0, CFG.IA_LIMITE_DIA) };
            salvar();
            await dizer(falar('iaLimiteDia', { n: P.ia.n }));
            return false;
        }
        if (e === 'limite_min' || e === 'rapido') {
            await dizer(falar('iaLimiteMin', { s: Math.min(60, Math.max(3, r.espera || 10)) }));
            return false;
        }
        if (e === 'nao_logado') {
            await dizer(falar('iaSemLogin'));
            return false;
        }
        if (e === 'restrito') {
            IA.bloqueioAte = Date.now() + 1800000;
            await dizer(
                'A IA do Robô está restringida nesta conta por um desenvolvedor. Eu continuo ajudando com o que sei sobre o portal.'
            );
            return false;
        }
        window.Robo._ultimoErroIA = String(e || 'desconhecido')
            .replace(/[^\w.-]/g, '')
            .slice(0, 30);
        IA.bloqueioAte =
            Date.now() + (/only|test|restrit|permiss|forbid|autoriz|beta|piloto/i.test(e) ? 1800000 : 180000);
        IA.bloqMsg = '';
        return false;
    }

    function pipDoc() {
        try {
            var w = window.documentPictureInPicture && window.documentPictureInPicture.window;
            return w ? w.document : null;
        } catch (e) {
            return null;
        }
    }
    function popEl() {
        var x = pipDoc();
        return d.getElementById('notasPop') || (x && x.getElementById('notasPop')) || null;
    }
    function noPip() {
        var x = pipDoc();
        return !!(x && painel && painel.ownerDocument === x);
    }
    function simbolosEm(doc) {
        if (doc === d || doc.getElementById('rbSimb')) return;
        var sv = doc.createElementNS(SVGNS, 'svg');
        sv.setAttribute('id', 'rbSimb');
        sv.setAttribute('style', 'display:none');
        sv.setAttribute('aria-hidden', 'true');
        d.querySelectorAll('svg > symbol').forEach(function (sy) {
            sv.appendChild(sy.cloneNode(true));
        });
        doc.body.appendChild(sv);
    }
    function levarPara(doc) {
        if (!painel || painel.ownerDocument === doc) return;
        simbolosEm(doc);
        doc.body.appendChild(painel);
        painel.classList.toggle('rb-painel--pip', doc !== d);
        if (doc !== d && doc.defaultView)
            doc.defaultView.addEventListener('pagehide', function voltar() {
                try {
                    doc.defaultView.removeEventListener('pagehide', voltar);
                } catch (e) {}
                levarPara(d);
                fechar();
            });
    }
    function cliquePop() {
        var p = popEl(),
            doc = p ? p.ownerDocument : d;
        if (aberto && painel.ownerDocument === doc) return fechar();
        if (aberto) fechar();
        levarPara(doc);
        abrir();
    }
    var obsPop = null;
    function ligarPop() {
        var p = popEl();
        if (!p) return;
        var doc = p.ownerDocument;
        if (doc !== d) simbolosEm(doc);
        var head = p.querySelector('.notes-pop-head');
        if (!head) return;
        if (!head.querySelector('[data-rb-pop]')) {
            var b = el('button', 'notes-pop-btn rb-pop-btn');
            b.type = 'button';
            b.setAttribute('data-rb-pop', '1');
            b.title = 'Robô Lua';
            b.setAttribute('aria-label', 'Abrir o Robô Lua');
            b.appendChild(avatar());
            b.addEventListener('click', function (e) {
                e.stopPropagation();
                cliquePop();
            });
            var min = head.querySelector('#notasPopMin');
            head.insertBefore(b, min || null);
        }
        if (!obsPop || obsPop.alvo !== p) {
            if (obsPop) obsPop.o.disconnect();
            var o = new MutationObserver(function () {
                if (p.classList.contains('is-min') && noPip() && aberto) fechar();
            });
            o.observe(p, { attributes: true, attributeFilter: ['class'] });
            obsPop = { o: o, alvo: p };
        }
    }
    function porHash() {
        var h = norm(decodeURIComponent((location.hash || '').replace('#', '')));
        if (h === 'robo') abrir();
    }

    d.addEventListener('suporteLua:auth', function () {
        var tinha = aberto;
        carregarP();
        setTimeout(function () {
            carregarApr(true);
        }, 600);
        if (chips) montarChips();
        montarFita();
        if (msgs) msgs.textContent = '';
        atualizarTopo();
        if (dot) dot.hidden = !!P.intro;
        if (tinha) {
            aberto = false;
            abrir();
        }
    });

    window.Robo = {
        ehDev: ehDev,
        abrir: abrir,
        fechar: fechar,
        avatar: avatar,
        ic: ic,
        comIcone: comIcone,
        falar: falar,
        el: el,
        norm: norm,
        nome: function (a) {
            return ABAS[a] || a;
        },
        abas: ABAS,
        ativo: function () {
            return aberto;
        },
        progresso: function () {
            carregarP();
            return P;
        },
        dizer: function (t, b) {
            return dizer(t, b);
        },
        dizerCom: function (t, b, m, x) {
            return dizer(t, b, m, x);
        },
        pode: pode,
        _p: function () {
            carregarP();
            return P;
        },
        _salvar: salvar,
        _mesclar: mesclarNuvem,
        revisao: revisao,
        _teste: {
            corrigir: corrigir,
            rankResp: rankResp,
            aplicar: aplicarMelhorias,
            normResp: normResp,
            buscar: buscar,
            varrer: varrer,
            processar: processar,
            HINTS: HINTS,
            CFG: CFG
        }
    };
    function iniciar() {
        montar();
        porHash();
        ligarPop();
        setTimeout(carregarApr, 800);
        new MutationObserver(function () {
            ligarPop();
        }).observe(d.body, { childList: true });
        setTimeout(ligarPop, 1500);
        window.addEventListener('hashchange', porHash);
    }
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
