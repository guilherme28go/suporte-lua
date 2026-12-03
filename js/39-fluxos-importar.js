/* Importar de documento (Fluxos de Atendimento) — só para administradores.
   PDF/foto -> texto (PDF digital usa o texto; foto/escaneado usa OCR) -> o administrador corrige o texto -> IA local (WebLLM, WebGPU) extrai as tratativas
   -> as regras do portal (quem pode escalar/transferir para quem) são aplicadas por código -> valida com api.valido -> entra no editor como RASCUNHO.
   Nada é salvo aqui: só o botão "Salvar para todos" do editor grava.
   Tudo roda no navegador. Nenhum dado do documento sai do computador (só as bibliotecas e o modelo são baixados, e ficam no cache do navegador).
   Nada é carregado até o administrador clicar em "Importar de documento". */
(function () {
    'use strict';
    var C = window.PortalCore; if (!C) return;
    var el = C.el;
    var WEBLLM_URL = 'https://esm.run/@mlc-ai/web-llm';
    var MODELOS = [
        ['Qwen2.5-1.5B-Instruct-q4f16_1-MLC', 'Rápido e leve (≈ 1,1 GB de download, 1ª vez)'],
        ['Qwen2.5-3B-Instruct-q4f16_1-MLC', 'Mais preciso (≈ 2,3 GB de download, 1ª vez)']
    ];
    var TIPOS = ['fcr', 'own', 'esc', 'tr', 'nfcr', 'mix', 'info'];
    var ROT = {
        fcr: 'Resolução em linha (FCR)', own: 'Voz/WhatsApp/Caso Zendesk', esc: 'Resolução em linha com escalamento (FCR)', tr: 'Transferir com contexto',
        nfcr: 'Não Resolução em linha (NÃO FCR)', mix: 'Resolução em linha (FCR) | Não Resolução em linha (NÃO FCR)', info: ''
    };
    var TIPO_DESC = {
        fcr: 'o agente resolve sozinho na própria ligação/chat (Resolução em linha)', own: 'a equipe conduz o caso até o fim (voz, WhatsApp ou caso Zendesk)',
        esc: 'o agente resolve, mas antes consulta/escala a um suporte, sem transferir o passageiro', tr: 'o passageiro é transferido, com contexto, para outra equipe',
        nfcr: 'não se resolve na linha; o caso é encaminhado a outra equipe', mix: 'depende do caso (resolve ou encaminha)', info: 'apenas informativo, sem ação de transferência'
    };
    /* regras de quem pode receber escalação/transferência (espelham js/08-fluxos.js) */
    var SUPORTES = ['slua', 'shvc', 'sffp', 'field'];
    var DEST_MAT = { lua: ['dtffp', 'dtdev', 'bagagem', 'bko', 'field', 'slua', 'shvc'], dtdev: ['field'], bagagem: ['field'], dtffp: ['field', 'sffp'] };
    var ALIAS = { slua: ['suporte lua', 'sup lua', 'sup. lua'], shvc: ['suporte hvc', 'sup hvc', 'sup. hvc'], sffp: ['suporte ffp', 'sup ffp'], field: ['field support', 'field'], bko: ['bko', 'bo canais', 'bko canais', 'backoffice'], dtdev: ['dt dev', 'dream team devolucoes'], dtffp: ['dt ffp'], bagagem: ['cc bagagem', 'bagagem'] };

    function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function ic(n, p) { return C.icon(n, p); }
    function btn(txt, ico, fn, cls) { var b = el('button', cls || 'btn btn--outline btn--sm'); b.type = 'button'; if (ico) b.appendChild(ic(ico, true)); b.appendChild(el('span', null, txt)); if (fn) b.addEventListener('click', fn); return b; }

    /* ---------- regras (código, não IA) ---------- */
    function destinosPermitidos(mat, k) {
        var base = DEST_MAT[mat] || [];
        if (k === 'esc') return base.filter(function (x) { return SUPORTES.indexOf(x) >= 0; });
        if (k === 'tr' || k === 'nfcr') return base.filter(function (x) { return SUPORTES.indexOf(x) < 0; });
        if (k === 'mix') return base;
        return [];
    }
    function acharSags(txt, sags) {
        var t = ' ' + norm(txt) + ' ', ids = [];
        sags.forEach(function (s) {
            var nomes = [norm(s.nome)].concat(ALIAS[s.id] || []);
            if (nomes.some(function (n) { return n && (t.indexOf(' ' + n + ' ') >= 0 || t.indexOf(' ' + n + ',') >= 0 || t.indexOf(n) >= 0 && n.length > 5); })) ids.push(s.id);
        });
        /* "Suporte LUA" também contém "lua" etc.: o mais específico vence (field/slua/…); ignora front-ends que não recebem */
        return ids.filter(function (id) { return ['lua', 'hvc'].indexOf(id) < 0; });
    }
    function proximoId(W) { return W.itens.reduce(function (a, x) { return Math.max(a, +x.i || 0); }, -1) + 1; }

    /* converte a resposta da IA em tratativas do portal + avisos */
    function montarItens(brutos, W, mat) {
        var itens = [], avisos = [], id = proximoId(W), usados = {};
        W.itens.forEach(function (x) { usados[norm(x.t)] = 1; });
        (brutos || []).forEach(function (b) {
            if (!b || typeof b !== 'object') return;
            var t = String(b.titulo || '').replace(/\s+/g, ' ').trim().slice(0, 200); if (!t) return;
            var av = [], k = TIPOS.indexOf(b.tipo) >= 0 ? b.tipo : 'fcr';
            if (TIPOS.indexOf(b.tipo) < 0) av.push('Tipo não reconhecido; usei "fcr". Confira.');
            var dest = acharSags(b.destino || '', W.sags), perm = destinosPermitidos(mat, k);
            var ok = dest.filter(function (d) { return perm.indexOf(d) >= 0; }), fora = dest.filter(function (d) { return ok.indexOf(d) < 0; });
            if (fora.length) av.push('Destino não permitido pelas regras desta matriz e removido: ' + fora.map(function (d) { var s = W.sags.filter(function (z) { return z.id === d; })[0]; return s ? s.nome : d; }).join(', ') + '.');
            /* coerência tipo x destino */
            if (k === 'fcr' && ok.length) { k = 'esc'; av.push('Tinha destino, então virou "escalamento".'); }
            if (!ok.length && (k === 'esc' || k === 'tr' || k === 'nfcr')) av.push('Sem destino válido para este tipo. Escolha o destino no editor.');
            if (ok.length && (k === 'own' || k === 'info')) ok = [];
            var nomeDest = ok.map(function (d) { var s = W.sags.filter(function (z) { return z.id === d; })[0]; return s ? s.nome : d; }).join(' / ');
            var assunto = String(b.assunto || '').replace(/\s+/g, ' ').trim().slice(0, 60);
            var desc = String(b.descricao || '').replace(/\s+/g, ' ').trim().slice(0, 600);
            if (usados[norm(t)]) av.push('Já existe uma tratativa com este título (será criada outra; confira se é duplicada).');
            var l = [['Descrição', desc], ['Tipo de contato', ROT[k]]];
            if (nomeDest) l.push(['Para quem escala ou transfere', nomeDest]);
            l.push(['Fluxo', t]);
            var it = { m: mat, s: assunto, t: t, c: ROT[k], k: k, tx: nomeDest, to: ok, l: l, i: id++, sec: assunto };
            var passos = (Array.isArray(b.passos) ? b.passos : []).map(function (p) { return String(p || '').replace(/\s+/g, ' ').trim().slice(0, 300); }).filter(Boolean).slice(0, 15);
            if (passos.length) it.fcs = [{ sags: [], fc: { titulo: t, passos: [{ tipo: 'inicio', t: 'Início do atendimento' }].concat(passos.map(function (p) { return { tipo: 'passo', t: p }; })).concat([{ tipo: 'fim', t: 'Fim' }]) } }];
            usados[norm(t)] = 1; itens.push({ item: it, avisos: av });
        });
        return itens;
    }

    /* ---------- prompt e esquema ---------- */
    var ESQUEMA = {
        type: 'object', required: ['tratativas'], properties: {
            tratativas: {
                type: 'array', items: {
                    type: 'object', required: ['titulo', 'assunto', 'descricao', 'tipo', 'destino', 'passos'], properties: {
                        titulo: { type: 'string' }, assunto: { type: 'string' }, descricao: { type: 'string' }, tipo: { type: 'string', enum: TIPOS },
                        destino: { type: 'string' }, passos: { type: 'array', items: { type: 'string' } }
                    }
                }
            }
        }
    };
    function prompt(W, mat, trecho) {
        var nm = (W.mats.filter(function (m) { return m.id === mat; })[0] || {}).nome || mat;
        var sags = W.sags.filter(function (s) { return SUPORTES.indexOf(s.id) >= 0 || s.tipo !== 'front'; }).map(function (s) { return s.nome; }).join('; ');
        var assuntos = {}; W.itens.forEach(function (x) { if (x.m === mat && x.s) assuntos[x.s] = 1; });
        var tipos = TIPOS.map(function (k) { return '- ' + k + ': ' + TIPO_DESC[k]; }).join('\n');
        return [
            { role: 'system', content: 'Você organiza procedimentos de atendimento de uma companhia aérea em tratativas estruturadas. Responda SOMENTE com JSON válido, em português, sem inventar nada que não esteja no texto.' },
            { role: 'user', content: 'Matriz: ' + nm + '\nTipos de tratativa:\n' + tipos + '\nEquipes de destino conhecidas (use o nome exato; deixe "" se não houver): ' + sags +
                '\nAssuntos já usados (reaproveite quando fizer sentido): ' + Object.keys(assuntos).slice(0, 25).join('; ') +
                '\n\nRegras: cada situação distinta do documento vira uma tratativa. "titulo" curto; "assunto" é o grupo; "descricao" diz quando acontece, em 1 frase; "destino" só se o texto disser para quem escalar ou transferir; "passos" são as ações do agente em ordem (frases curtas). Se o texto disser "transferir", use tr; "escalar/consultar suporte", esc; "resolver", fcr.' +
                '\n\nExemplo de saída: {"tratativas":[{"titulo":"Bagagem violada em voo nacional","assunto":"Bagagem","descricao":"O cliente relata dano na bagagem após o recebimento.","tipo":"tr","destino":"CC Bagagem","passos":["Confirmar os dados do voo","Transferir com contexto"]}]}' +
                '\n\nTEXTO DO DOCUMENTO:\n"""\n' + trecho + '\n"""' }
        ];
    }
    function partir(texto, max) {
        var par = texto.split(/\n{2,}|\n(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9][^\n]{0,80}\n)/), partes = [], at = '';
        par.forEach(function (p) {
            if ((at + '\n' + p).length > max && at) { partes.push(at); at = ''; }
            while (p.length > max) { partes.push(p.slice(0, max)); p = p.slice(max); }
            at = at ? at + '\n' + p : p;
        });
        if (at.trim()) partes.push(at);
        return partes;
    }

    /* ---------- leitura do documento (reaproveita o OCR de js/30-atestados.js) ---------- */
    /* texto do OCR com a posição: de cima para baixo; a recuação mostra a coluna (ramos laterais); linha em branco separa blocos distantes */
    function textoComLayout(data, largura) {
        var ls = (data && data.lines) || [];
        if (!ls.length && data && data.blocks) data.blocks.forEach(function (b) { (b.paragraphs || []).forEach(function (pp) { (pp.lines || []).forEach(function (l) { ls.push(l); }); }); });
        ls = ls.filter(function (l) { return l && l.bbox && String(l.text || '').trim(); }); if (!ls.length) return (data && data.text) || '';
        ls.sort(function (a, b) { return (a.bbox.y0 + a.bbox.y1) / 2 - (b.bbox.y0 + b.bbox.y1) / 2 || a.bbox.x0 - b.bbox.x0; });
        var alt = ls.reduce(function (t, l) { return t + (l.bbox.y1 - l.bbox.y0); }, 0) / ls.length || 20, saida = [], ult = null;
        ls.forEach(function (l) {
            var cy = (l.bbox.y0 + l.bbox.y1) / 2, ind = Math.min(16, Math.round(l.bbox.x0 / Math.max(1, largura) * 10) * 2);
            if (ult !== null && cy - ult > alt * 1.9) saida.push('');
            saida.push(new Array(ind + 1).join(' ') + String(l.text).replace(/\s+/g, ' ').trim()); ult = cy;
        });
        return saida.join('\n');
    }
    function ampliar(c) {
        if (c.width >= 1500) return c; var f = Math.min(2.5, 1500 / c.width), n = document.createElement('canvas'); n.width = Math.round(c.width * f); n.height = Math.round(c.height * f);
        var x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n.width, n.height); return n;
    }
    async function lerArquivos(arqs, prog, layout) {
        var O = window.PortalOCR; if (!O) throw new Error('O leitor de documentos não está disponível nesta página.');
        var textos = [], telas = [];
        for (var i = 0; i < arqs.length; i++) {
            var f = arqs[i]; prog(0.02, 'Abrindo ' + f.name + '…');
            if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) {
                await O.script(O.PDFJS_URL); var lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = O.PDFJS_WORKER;
                var doc = await lib.getDocument({ data: await f.arrayBuffer() }).promise;
                for (var n = 1; n <= Math.min(doc.numPages, 30); n++) {
                    var pg = await doc.getPage(n), tc = await pg.getTextContent(), t = tc.items.map(function (x) { return x.str + (x.hasEOL ? '\n' : ' '); }).join('');
                    if (t.replace(/\s/g, '').length > 40) textos.push({ t: t, ordem: textos.length + telas.length });
                    else { var vp = pg.getViewport({ scale: 2 }), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; telas.push({ c: O.paraCanvas(cv, cv.width, cv.height), ordem: textos.length + telas.length }); }
                    prog(0.05 + 0.15 * (n / Math.min(doc.numPages, 30)), 'Lendo página ' + n + ' do PDF…');
                }
            } else if (/^image\//i.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name)) { var cvi = await O.imagemCanvas(f); telas.push({ c: layout ? ampliar(cvi) : cvi, ordem: textos.length + telas.length }); }
        }
        var saida = textos.map(function (x) { return [x.ordem, x.t]; });
        if (telas.length) {
            await O.script(O.TESS_URL); var cont = 0;
            var w = await window.Tesseract.createWorker('por', 1, { logger: function (m) { if (m && m.status === 'recognizing text') prog(0.2 + 0.8 * ((cont + (m.progress || 0)) / telas.length), 'Lendo imagem ' + (cont + 1) + ' de ' + telas.length + ' (OCR)…'); } });
            try { for (cont = 0; cont < telas.length; cont++) { var o = await w.recognize(telas[cont].c); saida.push([telas[cont].ordem, layout ? textoComLayout(o.data, telas[cont].c.width) : (o.data.text || '')]); } } finally { await w.terminate(); }
        }
        saida.sort(function (a, b) { return a[0] - b[0]; });
        return saida.map(function (x) { return layout ? x[1].replace(/\s+$/, '') : x[1].trim(); }).filter(Boolean).join('\n\n');
    }

    /* ---------- IA local ---------- */
    var motor = null, motorNome = '';
    async function webgpuOk() {
        if (!navigator.gpu) return false;
        try { return !!(await navigator.gpu.requestAdapter()); } catch (e) { return false; }
    }
    async function carregarMotor(modelo, prog) {
        if (motor && motorNome === modelo) return motor;
        prog(0.01, 'Carregando a biblioteca de IA…');
        var lib = await import(/* webpackIgnore: true */ WEBLLM_URL);
        var ids = ((lib.prebuiltAppConfig && lib.prebuiltAppConfig.model_list) || []).map(function (m) { return m.model_id; });
        if (ids.length && ids.indexOf(modelo) < 0) throw new Error('O modelo "' + modelo + '" não está disponível nesta versão da biblioteca.');
        var cb = function (r) { prog(Math.max(0.02, r.progress || 0), (r.text || 'Baixando o modelo…').replace(/\[[^\]]*\]\s*/, '')); };
        var opc = { initProgressCallback: cb };
        try {
            if (lib.CreateWebWorkerMLCEngine && window.Worker && window.Blob) {
                var src = 'import { WebWorkerMLCEngineHandler } from "' + WEBLLM_URL + '"; var h = new WebWorkerMLCEngineHandler(); self.onmessage = function (m) { h.onmessage(m); };';
                var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
                motor = await lib.CreateWebWorkerMLCEngine(new Worker(url, { type: 'module' }), modelo, opc);
            } else motor = await lib.CreateMLCEngine(modelo, opc);
        } catch (e) {
            console.debug('[importar] worker', e); motor = await lib.CreateMLCEngine(modelo, opc);
        }
        motorNome = modelo; return motor;
    }
    async function liberarMotor() { try { if (motor && motor.unload) await motor.unload(); } catch (e) { } motor = null; motorNome = ''; }

    async function gerar(W, mat, texto, modelo, prog, cancelado) {
        var eng = await carregarMotor(modelo, function (p, t) { prog(p * 0.5, t); });
        var partes = partir(texto, 3000), todos = [], falhas = 0;
        for (var i = 0; i < partes.length; i++) {
            if (cancelado()) throw new Error('cancelado');
            var base = 0.5 + 0.5 * (i / partes.length), fatia = 0.5 / partes.length, tokens = 0;
            prog(base, 'Gerando tratativas — parte ' + (i + 1) + ' de ' + partes.length + '…');
            var txt = '';
            try {
                var fluxo = await eng.chat.completions.create({
                    messages: prompt(W, mat, partes[i]), temperature: 0.1, max_tokens: 1800, stream: true,
                    response_format: { type: 'json_object', schema: JSON.stringify(ESQUEMA) }
                });
                for await (var ch of fluxo) {
                    if (cancelado()) { try { await eng.interruptGenerate(); } catch (e) { } throw new Error('cancelado'); }
                    var d = ch.choices && ch.choices[0] && ch.choices[0].delta && ch.choices[0].delta.content; if (d) { txt += d; tokens++; prog(base + fatia * Math.min(0.95, tokens / 700), 'Gerando tratativas — parte ' + (i + 1) + ' de ' + partes.length + '…'); }
                }
                var j = JSON.parse(txt); if (j && Array.isArray(j.tratativas)) todos = todos.concat(j.tratativas); else falhas++;
            } catch (e) { if (e && e.message === 'cancelado') throw e; falhas++; console.debug('[importar] parte', i, e); }
        }
        if (!todos.length) throw new Error('A IA não devolveu nenhuma tratativa utilizável' + (falhas ? ' (' + falhas + ' parte(s) com resposta inválida)' : '') + '. Tente de novo, use o modelo mais preciso ou edite o texto.');
        prog(1, 'Pronto.'); return todos;
    }

    /* ---------- interface ---------- */
    function barra() {
        var w = el('div', 'fxi-prog'), t = el('span', 'fxi-prog-t', ''), b = el('div', 'fxi-bar'), i = el('i'); b.appendChild(i); w.appendChild(t); w.appendChild(b);
        b.setAttribute('role', 'progressbar'); b.setAttribute('aria-valuemin', '0'); b.setAttribute('aria-valuemax', '100');
        return { n: w, set: function (p, txt) { var v = Math.round(Math.max(0, Math.min(1, p)) * 100); i.style.width = v + '%'; b.setAttribute('aria-valuenow', String(v)); t.textContent = (txt || '') + ' ' + v + '%'; } };
    }

    function abrir(ctx) {
        if ((window.suporteLuaNivel || 0) < 2) { ctx.api.msg('Só administradores podem importar fluxos de documentos.', false); return; }
        var corpo = el('div', 'cm-form fxi'), st = { texto: '', mat: '', modelo: MODELOS[0][0], cancel: false, ocupado: false };
        var W0 = ctx.dados();
        st.mat = (W0.mats.filter(function (m) { return DEST_MAT[m.id]; })[0] || W0.mats[0] || {}).id || '';
        C.abrirModal('Importar de documento', 'file-up', corpo, true);
        passoArquivo();

        function limpar() { corpo.textContent = ''; }
        function aviso(txt, tipo) { var p = el('p', 'fxi-aviso' + (tipo ? ' is-' + tipo : ''), txt); p.setAttribute('role', tipo === 'erro' ? 'alert' : 'status'); return p; }
        function cabecalho(n, t) { var h = el('h4', 'fxi-h'); h.appendChild(el('span', 'fxi-n', String(n))); h.appendChild(el('span', null, t)); return h; }

        /* 1) arquivo */
        function passoArquivo(msgErro) {
            limpar(); corpo.appendChild(cabecalho(1, 'Escolha o documento'));
            corpo.appendChild(el('p', 'ger-hint', 'PDF ou foto do fluxo. Tudo é lido aqui no seu computador: o documento não é enviado para a internet. Na primeira vez, as bibliotecas de leitura são baixadas.'));
            if (msgErro) corpo.appendChild(aviso(msgErro, 'erro'));
            var inp = el('input', 'login-input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'application/pdf,image/png,image/jpeg,image/webp,.pdf'; inp.setAttribute('aria-label', 'Documento do fluxo');
            var l = el('div', 'lf'); l.appendChild(el('label', null, 'Arquivo(s) — várias fotos viram um único texto, na ordem escolhida')); l.appendChild(inp); corpo.appendChild(l);
            var ms = C.seletor('Matriz das tratativas', W0.mats.map(function (m) { return [m.id, m.nome]; }), st.mat); corpo.appendChild(ms.n);
            var rod = el('div', 'dev-acoes dev-acoes--linha'), ir = btn('Ler documento', 'scan-text', go, 'btn btn--primary btn--sm');
            rod.appendChild(ir); rod.appendChild(btn('Colar o texto sem arquivo', 'clipboard-paste', function () { st.mat = ms.get(); passoTexto(); })); rod.appendChild(btn('Criar manualmente', 'plus', manual)); corpo.appendChild(rod);
            async function go() {
                st.mat = ms.get(); if (!inp.files.length) return passoArquivo('Escolha ao menos um arquivo.');
                var arqs = Array.prototype.slice.call(inp.files).slice(0, 10), pg = barra(); limpar(); corpo.appendChild(cabecalho(1, 'Lendo o documento')); corpo.appendChild(pg.n); pg.set(0, 'Preparando…');
                var cn = btn('Cancelar', 'x', function () { st.cancel = true; passoArquivo(); }); corpo.appendChild(cn); st.cancel = false;
                try { var t = await lerArquivos(arqs, function (p, x) { if (!st.cancel) pg.set(p, x); }); if (st.cancel) return; st.texto = t; passoTexto(t.trim() ? '' : 'Não consegui ler texto neste documento. Digite ou cole o conteúdo abaixo, ou tente uma foto mais nítida.'); }
                catch (e) { console.debug('[importar] leitura', e); if (!st.cancel) passoArquivo('Não foi possível ler o documento (' + (e && e.message ? e.message : 'erro') + '). Verifique a conexão para baixar as bibliotecas e tente de novo.'); }
            }
        }
        /* 2) texto editável */
        function passoTexto(msg) {
            limpar(); corpo.appendChild(cabecalho(2, 'Confira o texto lido'));
            corpo.appendChild(el('p', 'ger-hint', 'Corrija erros de leitura (OCR) antes de continuar: quanto melhor o texto, melhor a extração.'));
            if (msg) corpo.appendChild(aviso(msg, 'aviso'));
            var ta = el('textarea', 'login-input cm-area fxi-texto'); ta.rows = 14; ta.value = st.texto || ''; ta.setAttribute('aria-label', 'Texto transcrito do documento'); ta.maxLength = 60000; corpo.appendChild(ta);
            var sm = C.seletor('Modelo de IA (baixa só na 1ª vez e fica no cache do navegador)', MODELOS.map(function (m) { return [m[0], m[1]]; }), st.modelo); corpo.appendChild(sm.n);
            var gpuInfo = el('div'); corpo.appendChild(gpuInfo);
            var rod = el('div', 'dev-acoes dev-acoes--linha'), ir = btn('Gerar tratativas com IA', 'sparkles', async function () { st.texto = ta.value.trim(); st.modelo = sm.get(); if (st.texto.length < 30) return passoTexto('Texto curto demais para extrair tratativas.'); passoIA(); }, 'btn btn--primary btn--sm');
            rod.appendChild(ir); rod.appendChild(btn('Voltar', 'arrow-left', passoArquivo)); rod.appendChild(btn('Criar manualmente', 'plus', manual)); corpo.appendChild(rod);
            webgpuOk().then(function (ok) {
                if (ok) return;
                ir.disabled = true; sm.n.hidden = true;
                gpuInfo.appendChild(aviso('Este navegador/computador não tem WebGPU, que a IA local exige. Use um Chrome ou Edge atualizado em um computador com placa de vídeo compatível. Enquanto isso, você pode copiar o texto acima e criar a tratativa manualmente.', 'erro'));
            });
        }
        /* 3) IA */
        async function passoIA() {
            limpar(); corpo.appendChild(cabecalho(3, 'Gerando as tratativas')); var pg = barra(); corpo.appendChild(pg.n); pg.set(0, 'Preparando…');
            corpo.appendChild(el('p', 'ger-hint', 'Na primeira vez o modelo é baixado (pode levar alguns minutos); depois ele abre do cache. Nada do documento sai do seu computador.'));
            st.cancel = false; var cn = btn('Cancelar', 'x', function () { st.cancel = true; passoTexto(); }); corpo.appendChild(cn);
            try {
                var brutos = await gerar(ctx.dados(), st.mat, st.texto, st.modelo, function (p, x) { if (!st.cancel) pg.set(p, x); }, function () { return st.cancel; });
                if (st.cancel) return; passoRevisao(brutos);
            } catch (e) {
                if (st.cancel || (e && e.message === 'cancelado')) return;
                console.debug('[importar] ia', e); passoErro(e && e.message ? e.message : 'Falha na IA.');
            }
        }
        function passoErro(txt) {
            limpar(); corpo.appendChild(cabecalho(3, 'Não deu certo')); corpo.appendChild(aviso(txt, 'erro'));
            var rod = el('div', 'dev-acoes dev-acoes--linha'); rod.appendChild(btn('Tentar de novo', 'rotate-cw', passoIA, 'btn btn--primary btn--sm')); rod.appendChild(btn('Editar o texto', 'pencil', function () { passoTexto(); })); rod.appendChild(btn('Criar manualmente', 'plus', manual)); corpo.appendChild(rod);
        }
        /* 4) revisão antes de abrir no editor */
        function passoRevisao(brutos) {
            var W = ctx.dados(), lista = montarItens(brutos, W, st.mat);
            if (!lista.length) return passoErro('A IA respondeu, mas sem tratativas com título.');
            limpar(); corpo.appendChild(cabecalho(4, 'Revise o que a IA entendeu'));
            corpo.appendChild(el('p', 'ger-hint', 'Desmarque o que não serve. As tratativas entram no editor como rascunho: nada é salvo até você clicar em "Salvar para todos". Um modelo pequeno pode errar para quem escalar ou transferir — confira cada uma.'));
            var cks = [];
            lista.forEach(function (o) {
                var it = o.item, card = el('div', 'fxi-card'), cb = C.caixa(it.t, true); cks.push(cb); card.appendChild(cb.n);
                card.appendChild(el('p', 'fxi-sub', (it.s || 'Sem assunto') + ' · ' + (ROT[it.k] || 'Informativo') + (it.tx ? ' → ' + it.tx : '')));
                var d = (it.l[0] && it.l[0][1]) || ''; if (d) card.appendChild(el('p', 'fxi-desc', d));
                var np = it.fcs ? it.fcs[0].fc.passos.length - 2 : 0; if (np > 0) card.appendChild(el('p', 'fxi-sub', np + ' passo(s) no fluxograma'));
                o.avisos.forEach(function (a) { card.appendChild(aviso(a, 'aviso')); });
                corpo.appendChild(card);
            });
            var er = el('div'); corpo.appendChild(er);
            var rod = el('div', 'dev-acoes dev-acoes--linha');
            rod.appendChild(btn('Abrir no editor como rascunho', 'check', function () {
                var sel = lista.filter(function (o, i) { return cks[i].get(); }).map(function (o) { return o.item; });
                er.textContent = ''; if (!sel.length) return er.appendChild(aviso('Marque ao menos uma tratativa.', 'erro'));
                var teste = clone(ctx.dados()); teste.itens = teste.itens.concat(clone(sel));
                var msg = ctx.api.valido(teste);
                if (msg) { er.appendChild(aviso('Não passou na validação do portal: ' + msg + ' Você pode tentar de novo ou criar manualmente.', 'erro')); return; }
                C.fecharModal(); ctx.aplicar(sel);
            }, 'btn btn--primary btn--sm'));
            rod.appendChild(btn('Tentar de novo', 'rotate-cw', passoIA)); rod.appendChild(btn('Editar o texto', 'pencil', function () { passoTexto(); })); corpo.appendChild(rod);
        }
        function manual() { C.fecharModal(); if (ctx.novo) ctx.novo(); }
    }


    /* =====================================================================
       FLUXOGRAMA A PARTIR DE UM PRINT
       O desenvolvedor cola/escolhe o print do fluxograma; o OCR lê os textos com a posição; a IA local remonta no formato do portal
       ({titulo, passos:[{tipo:'inicio'|'passo'|'decisao'|'fim', t, nao:{t, fim}}]}); o resultado é desenhado no estilo do portal para conferência.
       ===================================================================== */
    var ESQ_FC = {
        type: 'object', required: ['titulo', 'passos'], properties: {
            titulo: { type: 'string' },
            passos: { type: 'array', items: { type: 'object', required: ['tipo', 'texto', 'nao_texto', 'nao_termina'], properties: { tipo: { type: 'string', enum: ['inicio', 'passo', 'decisao', 'fim'] }, texto: { type: 'string' }, nao_texto: { type: 'string' }, nao_termina: { type: 'boolean' } } } }
        }
    };
    function promptFc(texto, titulo) {
        return [
            { role: 'system', content: 'Você remonta fluxogramas de atendimento a partir do texto lido (OCR) de um print. Responda SOMENTE com JSON válido, em português, sem inventar passos que não estejam no texto.' },
            { role: 'user', content: 'O texto abaixo foi lido de um print de fluxograma, de cima para baixo. A recuação (espaços no início) indica a coluna: linhas mais à direita costumam ser o ramo lateral. Linhas em branco separam blocos.' +
                '\n\nFormato de saída: {"titulo": "...", "passos": [...]} onde cada passo tem: "tipo" (inicio = começo; passo = ação do agente; decisao = pergunta com resposta Sim/Não; fim = término), "texto" (frase curta do passo ou a pergunta), "nao_texto" (só para decisao: o que fazer se a resposta for NÃO; senão ""), "nao_termina" (true se o ramo NÃO termina o atendimento).' +
                '\nRegras: mantenha a ordem do fluxo; as palavras soltas "Sim" e "Não" são rótulos das setas, NÃO são passos; o caminho principal continua pelo SIM; o primeiro passo é "inicio" e o último é "fim".' +
                '\n\nExemplo: {"titulo":"Bagagem danificada","passos":[{"tipo":"inicio","texto":"Início do atendimento","nao_texto":"","nao_termina":false},{"tipo":"decisao","texto":"O voo foi doméstico?","nao_texto":"Orientar a abrir reclamação pelo site","nao_termina":true},{"tipo":"passo","texto":"Registrar o caso no Zendesk","nao_texto":"","nao_termina":false},{"tipo":"fim","texto":"Fim","nao_texto":"","nao_termina":false}]}' +
                (titulo ? '\n\nTítulo sugerido: ' + titulo : '') + '\n\nTEXTO DO PRINT:\n"""\n' + texto.slice(0, 6000) + '\n"""' }
        ];
    }
    function limpoFc(j, titulo) {
        var av = [], ps = [], lixo = /^(sim|nao|não|s|n|yes|no)[.:]?$/i;
        (Array.isArray(j && j.passos) ? j.passos : []).forEach(function (p) {
            if (!p || typeof p !== 'object') return; var t = String(p.texto || '').replace(/\s+/g, ' ').trim().slice(0, 220), tipo = ['inicio', 'passo', 'decisao', 'fim'].indexOf(p.tipo) >= 0 ? p.tipo : 'passo';
            if (!t || lixo.test(t)) return;
            var q = { tipo: tipo, t: t };
            if (tipo === 'decisao') {
                if (p.inv) q.inv = true;
                var nt = String(p.nao_texto || '').replace(/\s+/g, ' ').trim().slice(0, 220); q.nao = { t: nt }; if (p.nao_termina) q.nao.fim = true;
                if (!nt) av.push('A decisão "' + t.slice(0, 50) + '" ficou sem o texto do ramo NÃO. Complete no editor.');
            }
            if (ps.length && ps[ps.length - 1].t === q.t && ps[ps.length - 1].tipo === q.tipo) return; ps.push(q);
        });
        if (ps.length < 2) return { erro: 'A IA não conseguiu montar passos suficientes a partir do texto.' };
        if (ps[0].tipo !== 'inicio') { ps.unshift({ tipo: 'inicio', t: 'Início do atendimento' }); av.push('Adicionei o passo de início.'); }
        if (ps[ps.length - 1].tipo !== 'fim') { ps.push({ tipo: 'fim', t: 'Fim' }); av.push('Adicionei o passo de fim.'); }
        if (ps.length > 40) { ps = ps.slice(0, 40); av.push('O fluxo passou de 40 passos e foi cortado.'); }
        return { fc: { titulo: String((j && j.titulo) || titulo || '').replace(/\s+/g, ' ').trim().slice(0, 90), passos: ps }, avisos: av };
    }
    /* MODO SEM IA (regras): funciona em qualquer computador, sem WebGPU e sem baixar modelo.
       Lê o texto do print (de cima para baixo, com recuação = coluna): cada bloco vira um passo; frase com "?" vira decisão;
       o bloco deslocado para o lado logo depois de uma decisão vira o ramo "Não"; "Início" e "Fim" são reconhecidos pelo texto. */

    /* FORMATO DO PORTAL (texto da IA da empresa): "Início:", "Situação:", "Ações de verificação:", "Decisão N: pergunta?", "SIM:", "NÃO:",
       "(Fim do fluxo)", "Seguir para a próxima decisão". Lido por regras, sem IA no portal. */
    var FORMATO = /^\s*[-*•\d.)\s]*decis[aã]o\s*\d*\s*:/im;
    var INSTRUCOES = [
        'Monte o fluxograma do atendimento usando EXATAMENTE o formato de texto abaixo. Sem tabelas, sem markdown (nada de **, #, |, setas), sem texto antes ou depois, uma informação por linha e uma linha em branco entre os blocos.',
        '',
        'FORMATO:',
        'Início do Atendimento:',
        '',
        'Situação: uma frase com o que o cliente pede ou relata.',
        '',
        'Ações de verificação (Nota):',
        '',
        'Uma verificação por linha (cada linha vira uma caixa).',
        '',
        'Decisão 1: pergunta que possa ser respondida com SIM ou NÃO?',
        '',
        'SIM:',
        '',
        'O que fazer neste caminho (uma ação por linha).',
        '',
        '(Fim do fluxo)',
        '',
        'NÃO:',
        '',
        'O que fazer neste caminho.',
        '',
        'Seguir para a próxima decisão',
        '',
        'Decisão 2: próxima pergunta?',
        '(continue do mesmo jeito até o fim)',
        '',
        'REGRAS:',
        '- Toda decisão começa com "Decisão N:" e termina com "?".',
        '- Cada decisão tem os dois caminhos, escritos como "SIM:" e "NÃO:" (com dois-pontos, sozinhos na linha).',
        '- Todo caminho termina com "(Fim do fluxo)" quando o atendimento acaba ali, ou com "Seguir para a próxima decisão" quando continua.',
        '- Quando o atendimento segue em outro fluxo, escreva no fim da frase: (Continua em outro fluxo).',
        '- Cada linha com no máximo 200 caracteres. Não invente passos que não estejam no material.',
        '- Se houver mais de um assunto, monte um fluxograma separado para cada um.'
    ].join('\n');
    function copiar(txt) {
        try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(function () { return true; }, function () { return false; }); } catch (e) { /* cai no plano B */ }
        return new Promise(function (ok) { var t = document.createElement('textarea'); t.value = txt; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var r = false; try { r = document.execCommand('copy'); } catch (e) { /* ignora */ } t.remove(); ok(r); });
    }
    function estruturarPadrao(texto, titulo) {
        var ps = [], av = ['Lido pelo formato do portal (Início / Decisão / SIM / NÃO): confira a ordem e as decisões.'];
        var linhas = String(texto || '').split('\n').map(function (l) { return l.replace(/^\s*[-*•·]+\s+/, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(); }).filter(Boolean);
        var reIni = /^(in[ií]cio( do (atendimento|fluxo))?)\s*:?\s*$/i, reSit = /^(situa[cç][aã]o|contexto)\s*:\s*(.*)$/i, reAcoes = /^(a[cç][oõ]es? de verifica[cç][aã]o|verifica[cç][oõ]es|a[cç][oõ]es?)\b[^:]*:\s*$/i,
            reDec = /^decis[aã]o\s*\d*\s*:\s*(.*)$/i, reRam = /^(sim|n[aã]o)\s*:\s*(.*)$/i, reFim = /^\(?\s*fim( do (fluxo|atendimento))?\s*\)?\.?$/i,
            reSegue = /^\(?\s*(seguir|ir|continuar|passar|prosseguir)\s+(para|[aà]|ao)\s+(a\s+|o\s+)?(pr[oó]xim[ao]|decis)/i, reDica = /^(dica|observa[cç][aã]o|obs)\s*:/i, reOutro = /\(\s*continua\s+em\s+outro\s+fluxo[^)]*\)/i;
        var dec = null, ram = null;   /* decisão aberta e ramo aberto */
        function limparTxt(t) { return t.replace(reOutro, '').replace(/\s+/g, ' ').trim() || t; }
        function fecharDecisao() {
            if (!dec) return; var S = dec.sim, N = dec.nao, q = { tipo: 'decisao', texto: dec.q, nao_texto: '', nao_termina: false, duv: false };
            var termS = !S || S.fim, termN = !N || N.fim, junta = function (r) { return r ? r.tx.join(' → ') : ''; };
            if (!N && S && !S.fim) { N = { tx: [], fim: false }; }
            if (termN || !termS) {                    /* caminho de baixo = SIM; lado = NÃO */
                q.nao_texto = junta(N) || (N && N.fim ? 'Fim do atendimento' : ''); q.nao_termina = !!(N && N.fim);
                ps.push(q); (S ? S.tx : []).forEach(function (t) { ps.push({ tipo: 'passo', texto: t, nao_texto: '', nao_termina: false, duv: false }); });
                if (termS && !(dec.ultima === false)) { if (S && S.tx.length || termN) ps.push({ tipo: 'fim', texto: 'Fim', nao_texto: '', nao_termina: false, duv: false }); }
            } else {                                  /* SIM termina e o NÃO continua: o lado vira o SIM */
                q.inv = true; q.nao_texto = junta(S) || 'Fim do atendimento'; q.nao_termina = true; ps.push(q);
                (N ? N.tx : []).forEach(function (t) { ps.push({ tipo: 'passo', texto: t, nao_texto: '', nao_termina: false, duv: false }); });
            }
            dec = null; ram = null;
        }
        linhas.forEach(function (l) {
            var m;
            if (reDica.test(l)) return;
            if (reIni.test(l)) { ps.push({ tipo: 'inicio', texto: 'Início do atendimento', nao_texto: '', nao_termina: false, duv: false }); return; }
            if ((m = l.match(reDec))) { fecharDecisao(); dec = { q: m[1] || 'Decisão', sim: null, nao: null }; if (!/\?\s*$/.test(dec.q)) dec.q += '?'; return; }
            if ((m = l.match(reRam)) && dec) { var k = /^s/i.test(m[1]) ? 'sim' : 'nao'; ram = dec[k] = dec[k] || { tx: [], fim: false }; if (m[2]) { if (reFim.test(m[2])) ram.fim = true; else if (!reSegue.test(m[2])) ram.tx.push(limparTxt(m[2])); if (reOutro.test(m[2])) ram.fim = true; } return; }
            if (reFim.test(l)) { if (ram) { ram.fim = true; } else { ps.push({ tipo: 'fim', texto: 'Fim', nao_texto: '', nao_termina: false, duv: false }); } return; }
            if (reSegue.test(l)) return;
            if (reAcoes.test(l)) { fecharDecisao(); return; }
            if ((m = l.match(reSit))) { fecharDecisao(); ps.push({ tipo: 'passo', texto: 'Situação: ' + m[2], nao_texto: '', nao_termina: false, duv: false }); return; }
            if (ram) { ram.tx.push(limparTxt(l)); if (reOutro.test(l)) ram.fim = true; return; }
            if (dec) { dec.q += ' ' + l; return; }
            ps.push({ tipo: 'passo', texto: l, nao_texto: '', nao_termina: false, duv: false });
        });
        fecharDecisao();
        if (ps.length < 2) return { erro: 'Não encontrei passos suficientes no texto. Confira se ele segue o formato (Início, Decisão, SIM, NÃO).' };
        return { ps: ps, av: av, titulo: titulo };
    }
    function estruturar(texto, titulo) {
        if (FORMATO.test(texto)) return estruturarPadrao(texto, titulo);
        var linhas = String(texto || '').split('\n'), caixas = [], cur = null, rotulo = '', lixo = /^(sim|nao|não|s|n)[.:]?$/i;
        function fim() { if (cur) { caixas.push(cur); cur = null; } }
        linhas.forEach(function (raw) {
            var t = raw.replace(/\s+$/, ''); if (!t.trim()) { fim(); return; }
            var ind = t.length - t.replace(/^\s+/, '').length; t = t.trim();
            if (lixo.test(t)) { fim(); rotulo = /^n/i.test(t) && !/^s/i.test(t) ? 'nao' : 'sim'; return; }
            if (cur && Math.abs(ind - cur.ind) < 4) { cur.t += ' ' + t; return; }
            fim(); cur = { ind: ind, t: t, rot: rotulo }; rotulo = '';
        });
        fim();
        if (caixas.length < 2) return { erro: 'Não encontrei texto suficiente para montar o fluxograma. Confira o texto lido.' };
        var cont = {}, principal = 0, melhor = 0;
        caixas.forEach(function (c) { var k = Math.round(c.ind / 2) * 2; cont[k] = (cont[k] || 0) + 1; if (cont[k] > melhor) { melhor = cont[k]; principal = k; } });
        var ps = [], av = ['Montado por regras (sem IA): confira a ordem e as decisões.'], ignorados = [];
        var duvidosa = function (t) { return /^(verificar|conferir|checar|validar|confirmar|analisar|avaliar|identificar)\b.*\b(se|qual|quais|houve|possui|existe)\b/i.test(t) || /^(caso|quando|cliente\s+(j[aá]\s+)?(possui|tem|est[aá]|foi|solicitou)|(h[aá]|existe|possui|tem|est[aá]|[eé])\s)/i.test(t); };
        var dec = function (t) { return /\?\s*$/.test(t) || /^se\s/i.test(t); }, ehFim = function (t) { return /^(fim|encerr|finaliz|conclu|t[eé]rmino)/i.test(t); }, ehIni = function (t) { return /^(in[ií]cio|start|come[cç]o)/i.test(t); };
        caixas.forEach(function (c) {
            var t = c.t.replace(/\s+/g, ' ').trim(), lateral = Math.abs(c.ind - principal) >= 4, ult = ps[ps.length - 1];
            if (lateral) {
                /* um bloco ao lado logo depois de um passo mostra que aquele passo era uma decisão (mesmo sem "?") */
                if (ult && ult.tipo === 'passo' && !ult.nao_texto) { ult.tipo = 'decisao'; ult.duv = false; av.push('"' + ult.texto.slice(0, 50) + '" virou decisão porque há um bloco ao lado dele.'); }
                if (ult && ult.tipo === 'decisao' && !ult.nao_texto) { ult.nao_texto = t; ult.nao_termina = ehFim(t); }
                else ignorados.push(t);
                return;
            }
            var tp = dec(t) ? 'decisao' : ehFim(t) ? 'fim' : ehIni(t) ? 'inicio' : 'passo';
            ps.push({ tipo: tp, texto: t, nao_texto: '', nao_termina: false, duv: tp === 'passo' && duvidosa(t) });
        });
        if (ignorados.length) av.push('Texto ao lado que não consegui ligar a uma decisão (adicione à mão se for preciso): ' + ignorados.slice(0, 4).map(function (x) { return '"' + x.slice(0, 40) + '"'; }).join(', ') + '.');
        return { ps: ps, av: av, titulo: titulo };
    }
    function finalizar(e, titulo) {
        if (e.erro) return e; var r = limpoFc({ titulo: e.titulo || titulo || '', passos: e.ps }, titulo); if (r.erro) return r;
        r.avisos = e.av.concat(r.avisos); return r;
    }
    function montarSemIA(texto, titulo) { return finalizar(estruturar(texto, titulo), titulo); }

    /* ---------- IA leve (Transformers.js, roda em WASM: não precisa de WebGPU) só para as linhas duvidosas ---------- */
    var TJS_URL = 'https://esm.run/@huggingface/transformers', TJS_MODELO = 'Xenova/multilingual-e5-small';
    var PROTO = {
        decisao: ['verificar se o cliente possui protocolo aberto', 'o cliente já fez a solicitação anteriormente', 'caso o voo seja internacional', 'existe pendência no cadastro', 'checar se o prazo está dentro do limite', 'há autorização do titular'],
        passo: ['registrar o caso no sistema', 'informar o prazo ao cliente', 'abrir um chamado para a área responsável', 'enviar o formulário preenchido', 'orientar o cliente sobre o procedimento', 'solicitar os documentos ao cliente']
    };
    var extrator = null;
    async function carregarExtrator(prog) {
        if (extrator) return extrator;
        prog(0.02, 'Carregando a IA leve…');
        var lib = await import(/* webpackIgnore: true */ TJS_URL); if (lib.env) { lib.env.allowLocalModels = false; }
        var cb = function (d) { if (d && d.status === 'progress' && d.total) prog(Math.max(0.03, Math.min(0.9, d.loaded / d.total)), 'Baixando o modelo (' + Math.round(d.loaded / 1048576) + ' de ' + Math.round(d.total / 1048576) + ' MB)…'); };
        try { extrator = await lib.pipeline('feature-extraction', TJS_MODELO, { dtype: 'q8', device: 'wasm', progress_callback: cb }); }
        catch (e1) { console.debug('[importar] q8', e1); extrator = await lib.pipeline('feature-extraction', TJS_MODELO, { device: 'wasm', progress_callback: cb }); }
        return extrator;
    }
    function emb(ex, textos) { return ex(textos.map(function (t) { return 'query: ' + t; }), { pooling: 'mean', normalize: true }).then(function (o) { return o.tolist(); }); }
    function cos(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
    /* devolve quantas linhas mudaram; só muda quando a diferença é clara */
    async function classificarDuvidosas(ps, av, prog) {
        var alvo = ps.filter(function (p) { return p.duv; }); if (!alvo.length) return 0;
        var ex = await carregarExtrator(prog); prog(0.92, 'Classificando as linhas duvidosas…');
        var pd = await emb(ex, PROTO.decisao), pp = await emb(ex, PROTO.passo), ev = await emb(ex, alvo.map(function (p) { return p.texto; })), mudou = 0;
        alvo.forEach(function (p, i) {
            var d = Math.max.apply(null, pd.map(function (v) { return cos(ev[i], v); })), q = Math.max.apply(null, pp.map(function (v) { return cos(ev[i], v); }));
            if (d - q > 0.015) { p.tipo = 'decisao'; mudou++; av.push('A IA leve sugeriu que "' + p.texto.slice(0, 50) + '" é uma decisão. Confira e complete o ramo "Não".'); }
            else if (q - d <= 0.015) av.push('Fiquei em dúvida se "' + p.texto.slice(0, 50) + '" é passo ou decisão; deixei como passo.');
        });
        prog(1, 'Pronto.'); return mudou;
    }
    async function montarHibrido(texto, titulo, usarIA, prog) {
        var e = estruturar(texto, titulo); if (e.erro) return e;
        if (usarIA && e.ps.some(function (p) { return p.duv; })) {
            try { await classificarDuvidosas(e.ps, e.av, prog); }
            catch (err) { console.debug('[importar] ia leve', err); e.av.push('A IA leve não pôde ser carregada (rede ou bloqueio do computador). Usei só as regras; confira as decisões.'); }
        }
        return finalizar(e, titulo);
    }
    async function gerarFc(texto, titulo, modelo, prog, cancelado) {
        var eng = await carregarMotor(modelo, function (p, t) { prog(p * 0.6, t); }), txt = '', n = 0;
        if (cancelado()) throw new Error('cancelado');
        prog(0.6, 'Montando o fluxograma…');
        var fluxo = await eng.chat.completions.create({ messages: promptFc(texto, titulo), temperature: 0.1, max_tokens: 1800, stream: true, response_format: { type: 'json_object', schema: JSON.stringify(ESQ_FC) } });
        for await (var ch of fluxo) {
            if (cancelado()) { try { await eng.interruptGenerate(); } catch (e) { } throw new Error('cancelado'); }
            var d = ch.choices && ch.choices[0] && ch.choices[0].delta && ch.choices[0].delta.content; if (d) { txt += d; n++; prog(0.6 + 0.4 * Math.min(0.95, n / 500), 'Montando o fluxograma…'); }
        }
        var j; try { j = JSON.parse(txt); } catch (e) { throw new Error('A IA devolveu uma resposta inválida.'); }
        var r = limpoFc(j, titulo); if (r.erro) throw new Error(r.erro); prog(1, 'Pronto.'); return r;
    }

    /* ctx: { titulo, aplicar(fc), voltar() } — voltar é chamado ao cancelar/fechar para reabrir o formulário do fluxograma */
    function abrirFluxograma(ctx) {
        if ((window.suporteLuaNivel || 0) < 2) { ctx.erro('Só administradores podem usar a IA.'); return; }
        var corpo = el('div', 'cm-form fxi'), st = { texto: '', modelo: MODELOS[1][0], cancel: false, pegos: [] }, FCL = function () { return window.PortalFluxograma; };
        C.abrirModal('Montar fluxograma a partir de um print', 'image', corpo, true);
        function onPaste(e) {
            if (!document.getElementById('cmModal')) { document.removeEventListener('paste', onPaste, true); return; }
            var it = e.clipboardData && Array.prototype.filter.call(e.clipboardData.items || [], function (i) { return /^image\//.test(i.type); })[0]; if (!it) return;
            var f = it.getAsFile(); if (!f) return; e.preventDefault(); st.pegos.push(new File([f], 'print-colado-' + (st.pegos.length + 1) + '.png', { type: f.type })); if (st.refresh) st.refresh();
        }
        document.addEventListener('paste', onPaste, true);
        var fechar = function () { C.fecharModal(); if (ctx.voltar) ctx.voltar(); };
        passoArquivo();
        function limpar() { corpo.textContent = ''; st.refresh = null; }
        function aviso(txt, tipo) { var p = el('p', 'fxi-aviso' + (tipo ? ' is-' + tipo : ''), txt); p.setAttribute('role', tipo === 'erro' ? 'alert' : 'status'); return p; }
        function cab(n, t) { var h = el('h4', 'fxi-h'); h.appendChild(el('span', 'fxi-n', String(n))); h.appendChild(el('span', null, t)); return h; }
        function botCopiar() {
            var b = btn('Copiar instruções para a IA da empresa', 'copy', function () { copiar(INSTRUCOES).then(function (ok) { b.lastChild.textContent = ok ? 'Instruções copiadas!' : 'Não consegui copiar'; setTimeout(function () { b.lastChild.textContent = 'Copiar instruções para a IA da empresa'; }, 2500); }); });
            b.title = 'Cole estas instruções na IA da empresa junto com o material do fluxo: ela devolverá o texto no formato que o portal entende.'; return b;
        }
        function passoArquivo(msgErro) {
            limpar(); corpo.appendChild(cab(1, 'Print do fluxograma'));
            corpo.appendChild(el('p', 'ger-hint', 'Cole o print aqui com Ctrl+V (ou escolha o arquivo). A imagem é lida no seu computador e não é enviada para a internet. Prints nítidos, com o fluxo inteiro e letras legíveis, dão o melhor resultado.'));
            if (msgErro) corpo.appendChild(aviso(msgErro, 'erro'));
            var area = el('div', 'fxi-cola'); area.tabIndex = 0; area.setAttribute('aria-label', 'Área para colar o print'); corpo.appendChild(area);
            var inp = el('input', 'login-input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'image/png,image/jpeg,image/webp,application/pdf,.pdf'; inp.setAttribute('aria-label', 'Arquivo do print');
            var l = el('div', 'lf'); l.appendChild(el('label', null, 'Ou escolha o arquivo (se o fluxo for dividido em vários prints, escolha todos, na ordem)')); l.appendChild(inp); corpo.appendChild(l);
            function pintarCola() { area.textContent = ''; area.appendChild(el('span', null, st.pegos.length ? st.pegos.length + ' print(s) colado(s). Cole mais se precisar, ou clique em "Ler o print".' : 'Clique aqui e cole o print (Ctrl+V)')); }
            st.refresh = pintarCola; pintarCola();
            var tt = C.campo('Título do fluxograma (opcional)', ctx.titulo || '', 90, 'Ex.: Bagagem danificada'); corpo.appendChild(tt.n);
            var rod = el('div', 'dev-acoes dev-acoes--linha');
            rod.appendChild(btn('Ler o print', 'scan-text', async function () {
                var arqs = st.pegos.concat(Array.prototype.slice.call(inp.files)).slice(0, 6); st.titulo = tt.get(); if (!arqs.length) return passoArquivo('Cole ou escolha ao menos um print.');
                var pg = barra(); limpar(); corpo.appendChild(cab(1, 'Lendo o print')); corpo.appendChild(pg.n); pg.set(0, 'Preparando…'); st.cancel = false; corpo.appendChild(btn('Cancelar', 'x', function () { st.cancel = true; passoArquivo(); }));
                try { var t = await lerArquivos(arqs, function (p, x) { if (!st.cancel) pg.set(p, x); }, true); if (st.cancel) return; st.texto = t; st.pegos = []; passoTexto(t.trim() ? '' : 'Não consegui ler texto neste print. Tente um print mais nítido/maior.'); }
                catch (e) { console.debug('[importar-fc] leitura', e); if (!st.cancel) passoArquivo('Não foi possível ler o print (' + (e && e.message ? e.message : 'erro') + '). Verifique a conexão para baixar as bibliotecas e tente de novo.'); }
            }, 'btn btn--primary btn--sm'));
            rod.appendChild(btn('Colar só o texto', 'clipboard-paste', function () { st.titulo = tt.get(); passoTexto(); })); rod.appendChild(botCopiar()); rod.appendChild(btn('Voltar ao formulário', 'arrow-left', fechar)); corpo.appendChild(rod);
        }
        function passoTexto(msg) {
            limpar(); corpo.appendChild(cab(2, 'Confira o texto lido'));
            corpo.appendChild(el('p', 'ger-hint', 'Se a IA da empresa montou o texto (Início, Decisão, SIM, NÃO), cole aqui: o portal lê esse formato direto. Use "Copiar instruções para a IA da empresa" para ela seguir o formato. Para texto de print: uma linha por caixa do fluxograma, de cima para baixo. Corrija erros do OCR, apague lixo e junte/separe linhas se precisar. A recuação indica ramos laterais (ex.: o caminho do "Não").'));
            if (msg) corpo.appendChild(aviso(msg, 'aviso'));
            var ta = el('textarea', 'login-input cm-area fxi-texto'); ta.rows = 14; ta.value = st.texto || ''; ta.setAttribute('aria-label', 'Texto lido do print'); ta.maxLength = 8000; corpo.appendChild(ta);
            var sm = C.seletor('Modelo de IA (baixa só na 1ª vez; o maior entende melhor a estrutura)', MODELOS.map(function (m) { return [m[0], m[1]]; }), st.modelo); corpo.appendChild(sm.n);
            var info = el('div'); corpo.appendChild(info);
            var ck = C.caixa('Usar IA leve nas linhas duvidosas (baixa cerca de 120 MB na 1ª vez; só roda quando preciso)', st.leve !== false); corpo.appendChild(ck.n);
            var rod = el('div', 'dev-acoes dev-acoes--linha'), ir = btn('Montar fluxograma com IA', 'sparkles', function () { st.texto = ta.value.replace(/^(\s*\n)+/, '').replace(/\s+$/, ''); st.modelo = sm.get(); if (st.texto.length < 20) return passoTexto('Texto curto demais.'); passoIA(); }, 'btn btn--primary btn--sm');
            var rg = btn('Montar fluxograma', 'list-checks', function () { st.texto = ta.value.replace(/^(\s*\n)+/, '').replace(/\s+$/, ''); st.leve = ck.get(); if (st.texto.length < 20) return passoTexto('Texto curto demais.'); passoRegras(); }, 'btn btn--primary btn--sm');
            rg.title = 'Regras + IA leve só nas linhas duvidosas. Funciona em qualquer computador.'; ir.textContent = ''; ir.appendChild(ic('sparkles', true)); ir.appendChild(el('span', null, 'IA completa (precisa de WebGPU)')); ir.className = 'btn btn--outline btn--sm';
            rod.appendChild(rg); rod.appendChild(botCopiar()); rod.appendChild(ir); rod.appendChild(btn('Voltar', 'arrow-left', function () { passoArquivo(); })); rod.appendChild(btn('Voltar ao formulário (montar à mão)', 'pencil', fechar)); corpo.appendChild(rod);
            webgpuOk().then(function (ok) { if (ok) return; ir.disabled = true; sm.n.hidden = true; info.appendChild(aviso('Este computador não tem WebGPU, então a IA completa não roda aqui. "Montar fluxograma" funciona em qualquer computador: regras para a estrutura e uma IA leve só para as linhas duvidosas. Confira o resultado antes de usar.', 'aviso')); });
        }
        async function passoRegras() {
            var ex = estruturar(st.texto, st.titulo); if (ex.erro) return passoErro(ex.erro);
            if (!(st.leve && ex.ps.some(function (p) { return p.duv; }))) { var r0 = finalizar(ex, st.titulo); return r0.erro ? passoErro(r0.erro) : passoRevisao(r0); }
            limpar(); corpo.appendChild(cab(3, 'Conferindo linhas duvidosas')); var pg = barra(); corpo.appendChild(pg.n); pg.set(0, 'Preparando…'); st.cancel = false;
            corpo.appendChild(btn('Pular a IA leve', 'x', function () { st.cancel = true; var r1 = finalizar(estruturar(st.texto, st.titulo), st.titulo); r1.erro ? passoErro(r1.erro) : passoRevisao(r1); }));
            var r = await montarHibrido(st.texto, st.titulo, true, function (p, x) { if (!st.cancel) pg.set(p, x); });
            if (st.cancel) return; r.erro ? passoErro(r.erro) : passoRevisao(r);
        }
        async function passoIA() {
            limpar(); corpo.appendChild(cab(3, 'Montando o fluxograma')); var pg = barra(); corpo.appendChild(pg.n); pg.set(0, 'Preparando…');
            corpo.appendChild(el('p', 'ger-hint', 'Na primeira vez o modelo é baixado (pode levar alguns minutos); depois abre do cache. Nada sai do seu computador.'));
            st.cancel = false; corpo.appendChild(btn('Cancelar', 'x', function () { st.cancel = true; passoTexto(); }));
            try { var r = await gerarFc(st.texto, st.titulo, st.modelo, function (p, x) { if (!st.cancel) pg.set(p, x); }, function () { return st.cancel; }); if (st.cancel) return; passoRevisao(r); }
            catch (e) { if (st.cancel || (e && e.message === 'cancelado')) return; console.debug('[importar-fc] ia', e); passoErro(e && e.message ? e.message : 'Falha na IA.'); }
        }
        function passoErro(txt) {
            limpar(); corpo.appendChild(cab(3, 'Não deu certo')); corpo.appendChild(aviso(txt, 'erro'));
            var rod = el('div', 'dev-acoes dev-acoes--linha'); rod.appendChild(btn('Montar fluxograma', 'list-checks', passoRegras, 'btn btn--primary btn--sm')); rod.appendChild(btn('Tentar a IA de novo', 'rotate-cw', passoIA)); rod.appendChild(btn('Editar o texto', 'pencil', function () { passoTexto(); })); rod.appendChild(btn('Voltar ao formulário', 'arrow-left', fechar)); corpo.appendChild(rod);
        }
        function passoRevisao(r) {
            limpar(); corpo.appendChild(cab(4, 'Confira o fluxograma montado'));
            corpo.appendChild(el('p', 'ger-hint', 'Veja se a ordem e as decisões estão certas. Ao usar, ele entra no formulário do fluxograma para você ajustar qualquer passo. Nada é salvo até "Salvar para todos".'));
            r.avisos.forEach(function (a) { corpo.appendChild(aviso(a, 'aviso')); });
            var pv = el('div', 'fx-fc-prev'); corpo.appendChild(pv);
            try { var fcL = FCL() ? FCL().limpo(r.fc) : r.fc; pv.appendChild(FCL().desenhar(fcL)); r.fc = fcL; } catch (e) { pv.appendChild(aviso('Não consegui desenhar a prévia, mas os passos serão levados ao formulário.', 'aviso')); }
            var er = el('div'); corpo.appendChild(er);
            var rod = el('div', 'dev-acoes dev-acoes--linha');
            rod.appendChild(btn('Usar no formulário do fluxograma', 'check', function () {
                var fc = FCL() ? FCL().limpo(r.fc) : r.fc; if (!fc.passos || fc.passos.length < 2) { er.textContent = ''; er.appendChild(aviso('Fluxograma vazio. Tente de novo.', 'erro')); return; }
                C.fecharModal(); ctx.aplicar(fc);
            }, 'btn btn--primary btn--sm'));
            var porRegras = r.avisos.length && /^Montado por regras/.test(r.avisos[0] || '');
            rod.appendChild(btn(porRegras ? 'Tentar com a IA' : 'Tentar de novo', 'rotate-cw', function () { if (porRegras) passoTexto(); else passoIA(); })); rod.appendChild(btn('Editar o texto', 'pencil', function () { passoTexto(); })); corpo.appendChild(rod);
        }
    }

    window.PortalFluxosImportar = { abrirFluxograma: abrirFluxograma, _semIA: montarSemIA, _hibrido: montarHibrido, _limpoFc: limpoFc, _textoLayout: textoComLayout,  abrir: abrir, _montarItens: montarItens, _partir: partir, _liberar: liberarMotor, _destinos: destinosPermitidos };
})();
