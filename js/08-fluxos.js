/* Fluxos de atendimento */
(function () {
    'use strict';
    var root = document.getElementById('fluxos');
    var dataEl = document.getElementById('fluxosData');
    if (!root || !dataEl) return;
    var D = JSON.parse(dataEl.textContent);
    var KEY = 'suporteLuaSag';
    var sag = '';
    try { sag = localStorage.getItem(KEY) || ''; } catch (e) { sag = ''; }
    var $ = function (id) { return document.getElementById(id); };
    var sagDe = {}, matDe = {};
    function indexar() {
        sagDe = {}; matDe = {};
        D.sags.forEach(function (s) { sagDe[s.id] = s; });
        D.mats.forEach(function (m) { matDe[m.id] = m; });
        if (!sagDe[sag]) sag = '';
    }
    indexar();
    var REF = ['agencia', 'ato', 'info'];

    function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
    function icon(n, small) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('class', small ? 'ic ic--sm' : 'ic'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
        var u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + n);
        s.appendChild(u); return s;
    }
    function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
    function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
    function tipoDe(id) { return id && sagDe[id] ? sagDe[id].tipo : ''; }
    function matsDe(id) { return id && sagDe[id] ? (sagDe[id].mat || []) : []; }
    function temMatriz(id) { return matsDe(id).length > 0; }
    /* Quem pode transferir/escalar para quem (regras do Portal):
       LUA: transfere para DT FFP, DT DEV e CC Bagagem; escala para Field e Suporte LUA. Nunca transfere para a HVC (o fluxo não sabe se o passageiro é Elite).
       HVC: não transfere; escala para Field e Suporte HVC.
       DT DEV e CC Bagagem: transferem/escalam só ao Field Suporte. DT FFP: só ao Suporte FFP e ao Field.
       Suportes (LUA, HVC, FFP, Field) só recebem escalamentos. ATO, Aeroporto e Agência não são SAGs. */
    var PODE = {
        lua: ['dtffp', 'dtdev', 'bagagem', 'field', 'slua'],
        hvc: ['field', 'shvc'],
        dtdev: ['field'],
        bagagem: ['field'],
        dtffp: ['field', 'sffp']
    };
    function unico(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
    function destinos(it, id) {
        var d = (id && it.p && it.p[id]) ? it.p[id] : it.to;
        if (id === 'lua') d = d.map(function (x) { return x === 'shvc' ? 'slua' : x === 'sffp' ? 'dtffp' : x; });
        else if (id === 'hvc') {
            if (it.k === 'tr' || it.k === 'nfcr') return d.length ? ['shvc'] : [];
            d = d.map(function (x) { return x === 'slua' ? 'shvc' : x === 'sffp' ? 'dtffp' : x; });
        } else if (PODE[id]) {
            if (id !== 'lua' && id !== 'hvc') d = d.map(function (x) { return x === 'slua' || x === 'shvc' ? 'field' : x; });
        } else return d;
        var r = unico(d).filter(function (x) { return PODE[id].indexOf(x) >= 0 && x !== id; });
        if (!r.length && d.length && it.k === 'esc') r = [id === 'lua' ? 'slua' : id === 'hvc' ? 'shvc' : id === 'dtffp' ? 'sffp' : 'field'];
        return r;
    }
    /* o que a matriz manda fazer mas esta SAG não pode: não transferir, informar que não é possível */
    function barrado(it, id) {
        id = id || sag; if (!id || !PODE[id] || ehRef(it)) return false;
        if (id !== 'lua' && id !== 'hvc' && matsDe(id).indexOf(it.m) >= 0) return false;
        var d = (id && it.p && it.p[id]) ? it.p[id] : it.to; if (!d.length) return false;
        return destinos(it, id).length === 0;
    }
    function nomes(ids) { return ids.map(function (x) { return sagDe[x].nome; }).join(' ou '); }
    function destinoTxt(it, id) { var d = destinos(it, id); if (d.length) return nomes(d); var raw = (id && it.p && it.p[id]) ? it.p[id] : it.to; return id && PODE[id] && raw.length ? '' : (it.tx || ''); }
    /* HVC não transfere para nenhum setor: o que seria transferência vira escalamento ao Suporte HVC */
    /* tipo de contato visto da perspectiva atual: alguns itens (Serviços Especiais e Necessidades Médicas) a LUA trata em linha (it.kl), sem escalar ao Suporte LUA */
    /* orientações específicas dos agentes LUA (it.ov.lua): só valem quando a SAG escolhida é a LUA */
    function ovL(it) { return sag === 'lua' && it.ov && it.ov.lua ? it.ov.lua : null; }
    function kp(it) { var o = ovL(it); if (o && o.k) return o.k; return it.kl && (sag === 'lua' || sag === 'slua') ? it.kl : it.k; }
    function kd(it) { return sag === 'hvc' && (it.k === 'tr' || it.k === 'nfcr') ? 'esc' : kp(it); }
    /* perspectiva: LUA e Suporte LUA enxergam só o lado LUA; HVC e Suporte HVC só o lado HVC */
    function persp() { return (sag === 'lua' || sag === 'slua') ? 'lua' : (sag === 'hvc' || sag === 'shvc') ? 'hvc' : ''; }
    function matNome(it) { var p = persp(); return it.m === 'lua' && p ? 'Matriz ' + p.toUpperCase() : matDe[it.m].nome; }
    function acaoPara(it, p) {
        if (p === 'lua' && it.ov && it.ov.lua && it.ov.lua.acao) return it.ov.lua.acao;
        var salva = sag; sag = p; var k = kd(it), d = destinoTxt(it, p); sag = salva;
        if (k === 'fcr' || k === 'own') return 'resolve em linha';
        if (k === 'esc') return 'resolve e escala' + (d ? ' para ' + d : '');
        if (k === 'tr') return 'transfere' + (d ? ' para ' + d : '');
        if (k === 'nfcr') return 'não resolve em linha' + (d ? ': encaminha para ' + d : '');
        if (k === 'mix') return 'depende do caso';
        return 'sem transferência na matriz';
    }
    function ladoDetalhe(it, rot, val) {
        var o = ovL(it);
        if (o) {
            if (/^Tipo de contato/i.test(rot) && o.c) return [rot, o.c];
            if (/^Para quem/i.test(rot) && o.para != null) return o.para === '' ? null : [rot, o.para];
        }
        var p = persp(); if (!p || it.m !== 'lua') return [rot, val];
        if (p === 'hvc') {
            val = val.replace(/Suporte LUA|Soporte LUA/g, 'Suporte HVC');
            if (it.k === 'tr' || it.k === 'nfcr') {
                if (/^Tipo de contato/i.test(rot)) val = 'Escalar ao Suporte HVC (a HVC não transfere)';
                if (/^Para quem/i.test(rot)) val = 'Suporte HVC';
            }
            rot = rot.replace('escala ou transfere', 'escala');
        } else {
            val = val.replace(/Suporte HVC|Soporte HVC/g, 'Suporte LUA');
            if (it.kl === 'fcr' && it.k !== 'fcr') {
                if (/^Tipo de contato/i.test(rot)) val = 'Resolução em linha (FCR)';
                if (/^Para quem/i.test(rot)) return null;
            }
        }
        val = val.replace(/BO LATAM ?PASS CC BR/ig, 'DT FFP');
        return [rot, val];
    }
    function ehRef(it) { return REF.indexOf(it.m) >= 0; }
    function daMinhaMatriz(it) { return matsDe(sag).indexOf(it.m) >= 0; }
    function meu(it) {
        if (!sag) return false;
        if (sag === 'slua') return it.m === 'lua' && destinos(it, 'lua').indexOf('slua') >= 0;
        if (sag === 'sffp') return it.m === 'dtffp' && destinos(it, 'dtffp').indexOf('sffp') >= 0;
        if (sag === 'shvc') return it.m === 'lua' && destinos(it, 'hvc').indexOf('shvc') >= 0;
        return destinos(it, sag).indexOf(sag) >= 0;
    }

    /* quais linhas esta SAG enxerga */
    function soHvc(it) { return /\(HVC\)/.test(it.s || ''); }
    function visiveis(id) {
        var v = visiveis0(id);
        return (id === 'lua' || id === 'slua') ? v.filter(function (i) { return !soHvc(i); }) : v;
    }
    function visiveis0(id) {
        if (!id) return D.itens;
        var t = tipoDe(id);
        if (t === 'info') return D.itens.filter(function (i) { return matsDe(id).indexOf(i.m) >= 0; });
        if (temMatriz(id)) return D.itens.filter(function (i) { return matsDe(id).indexOf(i.m) >= 0 || REF.indexOf(i.m) >= 0; });
        if (id === 'slua' || id === 'shvc') return D.itens.filter(function (i) { return i.m === 'lua'; });
        if (id === 'sffp') return D.itens.filter(function (i) { return i.m === 'dtffp'; });
        return D.itens.filter(function (i) { return !ehRef(i); });
    }

    /* ---- veredito ---- */
    function quemTrata(it) {
        if (kd(it) === 'fcr') return 'Quem trata: o agente, resolvendo em linha';
        var d = destinoTxt(it, persp());
        return d ? 'Quem trata: ' + d : 'Veja a matriz de origem para o caminho correto';
    }
    function vRef(it) {
        if (it.k === 'ag') {
            if (sag === 'agencias') return it.ag === 'enc' ? { cls: 'own', label: 'FAZ', ic: 'circle-check', texto: 'Isto fica com a agência de viagem', sub: 'O agente LATAM só encaminha o cliente' }
                : it.ag === 'ate' ? { cls: 'no', label: 'NÃO FAZ', ic: 'circle-x', texto: 'Isto a LATAM atende, não a agência', sub: 'Atender sempre, para qualquer tipo de passageiro' }
                : { cls: 'esc', label: 'EM PARTE', ic: 'info', texto: 'Depende do tipo de passageiro e do mercado', sub: 'Veja os detalhes abaixo' };
            return it.ag === 'ate' ? { cls: 'fcr', label: 'ATENDER', ic: 'circle-check', texto: 'Passagem de agência: a LATAM atende, para qualquer passageiro', sub: 'Matriz Passageiros da Agência' }
                : it.ag === 'enc' ? { cls: 'tr', label: 'ENCAMINHAR', ic: 'arrow-right-left', texto: 'Passagem de agência: encaminhe para a agência', sub: 'Matriz Passageiros da Agência' }
                : { cls: 'esc', label: 'DEPENDE', ic: 'info', texto: 'Passagem de agência: depende do tipo de passageiro e do mercado', sub: 'Veja os detalhes abaixo' };
        }
        if (it.k === 'ato') {
            var faz = it.ato === 'sim';
            if (sag === 'aero') return faz ? { cls: 'own', label: 'FAZ', ic: 'circle-check', texto: 'Este serviço é prestado no ATO / Counter Misto', sub: 'Veja as condições abaixo' } : { cls: 'no', label: 'NÃO FAZ', ic: 'circle-x', texto: 'Este serviço não é prestado no aeroporto', sub: 'É feito pelo Contact Center ou pelo LATAM.com' };
            return faz ? { cls: 'tr', label: 'DERIVAR AO ATO', ic: 'arrow-right-left', texto: 'O ATO presta este serviço. Antes, tente resolver pelo Contact Center ou LATAM.com', sub: 'Veja as condições abaixo' }
                : { cls: 'fcr', label: 'RESOLVER', ic: 'circle-check', texto: 'O aeroporto não presta este serviço: resolva pelo Contact Center ou LATAM.com', sub: 'Serviços ATO' };
        }
        return { cls: 'ref', label: 'INFORMAR', ic: 'info', texto: 'Verifique no PIC e oriente o cliente a verificar as informações no site LATAM.com', sub: 'Matriz de Informação de Viagem' };
    }
    function vMatriz(it) {
        if (!sag && it.m === 'lua') {
            var al = acaoPara(it, 'lua'), ah = acaoPara(it, 'hvc');
            if (al !== ah) return { cls: 'esc', label: 'MUDA POR SAG', ic: 'info', texto: 'LUA ' + al, sub: 'HVC ' + ah + ' · escolha a sua SAG para ver só o seu lado' };
        }
        var d = destinoTxt(it, sag), t = d ? d : '', origem = sag ? '' : (it.m === 'lua' ? 'LUA ' + acaoPara(it, 'lua') + ' · HVC ' + acaoPara(it, 'hvc') : 'Segundo a ' + matDe[it.m].nome);
        function sub(extra) { return [origem, extra].filter(Boolean).join(' · '); }
        if (sag && barrado(it, sag) && (kd(it) === 'tr' || kd(it) === 'nfcr')) return { cls: 'no', label: 'NÃO É POSSÍVEL', ic: 'circle-x', texto: 'Não é possível realizar este processo. Informe ao cliente que não é possível', sub: sub() };
        if (it.k === 'own') return { cls: 'fcr', label: 'RESOLVER', ic: 'circle-check', texto: 'A equipe de bagagem conduz o caso até o fim, sem transferir', sub: sub(it.c ? 'Canal: ' + it.c : '') };
        if (kd(it) === 'fcr') return { cls: 'fcr', label: 'RESOLVER', ic: 'circle-check', texto: 'Resolva em linha, sem transferir', sub: sub(t ? 'A matriz cita: ' + t : '') };
        if (kd(it) === 'esc') return { cls: 'esc', label: 'RESOLVER E ESCALAR', ic: 'life-buoy', texto: 'Resolva em linha e escale' + (t ? ' para ' + t : '') + '; você segue com o passageiro', sub: sub() };
        if (kd(it) === 'tr') return { cls: 'tr', label: 'TRANSFERIR', ic: 'arrow-right-left', texto: 'Transferir com contexto' + (t ? ' para ' + t : ''), sub: sub() };
        if (kd(it) === 'nfcr') return { cls: 'tr', label: 'NÃO RESOLVE EM LINHA', ic: 'arrow-right-left', texto: t ? 'Não é FCR: encaminhe para ' + t : 'Não é FCR: veja o fluxo abaixo', sub: sub() };
        if (it.k === 'mix') return { cls: 'esc', label: 'DEPENDE DO CASO', ic: 'info', texto: it.c, sub: sub(t ? 'Destino: ' + t : '') };
        return { cls: 'ref', label: 'INFORMATIVO', ic: 'info', texto: 'A matriz não indica transferência nem escalamento', sub: sub() };
    }
    function vSemMatriz(it) {
        var t = tipoDe(sag), nome = sagDe[sag].nome, o = matNome(it);
        if (meu(it)) {
            if (t === 'esc') return { cls: 'esc', label: 'ESCALAMENTO', ic: 'life-buoy', texto: 'É escalamento seu: apoie o agente, que segue com o passageiro', sub: 'Vem da ' + o + ' · o ' + nome + ' nunca fica sozinho com o passageiro' };
            return { cls: 'own', label: 'É SEU', ic: 'circle-check', texto: 'Este caso chega até você pela matriz. Responda somente por e-mail', sub: 'Vem da ' + o };
        }
        return { cls: 'no', label: 'NÃO TRATA', ic: 'circle-x', texto: 'Não é um procedimento do ' + nome, sub: quemTrata(it) };
    }
    function veredito(it) {
        var o = ovL(it);
        if (o && o.v) return o.v;
        if (!sag && it.ov && it.ov.lua && it.ov.lua.v) {
            var v0 = ehRef(it) ? vRef(it) : vMatriz(it);
            return { cls: 'esc', label: 'MUDA POR SAG', ic: 'info', texto: 'LUA: ' + it.ov.lua.v.texto, sub: 'Outras SAGs: ' + v0.texto + ' · escolha a sua SAG para ver só o seu lado' };
        }
        if (ehRef(it) && !(sag && tipoDe(sag) !== 'info' && false)) return vRef(it);
        if (sag && !temMatriz(sag)) return vSemMatriz(it);
        return vMatriz(it);
    }

    /* ---- linhas de resultado ---- */
    /* texto com links: [texto](https://...) vira link (ex.: Portal do conhecimento); qualquer outro endereço é ignorado */
    function urlOk(u) { u = String(u || '').trim(); if (window.PortalCore && window.PortalCore.urlSegura) return window.PortalCore.urlSegura(u) || ''; return /^https?:\/\/[^\s]+$/i.test(u) ? u : ''; }
    function comLinks(pai, txt) {
        var re = /\[([^\]]{1,120})\]\((https?:\/\/[^\s)]+)\)/g, i = 0, m; txt = String(txt == null ? '' : txt);
        while ((m = re.exec(txt))) {
            if (m.index > i) pai.appendChild(document.createTextNode(txt.slice(i, m.index)));
            var u = urlOk(m[2]);
            if (u) { var a = el('a', 'flow-link', m[1]); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; pai.appendChild(a); } else pai.appendChild(document.createTextNode(m[1]));
            i = m.index + m[0].length;
        }
        if (i < txt.length) pai.appendChild(document.createTextNode(txt.slice(i)));
        return pai;
    }
    function semLinks(t) { return String(t || '').replace(/\[([^\]]{1,120})\]\(https?:\/\/[^\s)]+\)/g, '$1'); }
    /* fluxogramas da tratativa: cada um vale para todas as SAGs (sags vazio) ou só para as escolhidas */
    function temFc(e) { return e && ((e.fc && e.fc.passos && e.fc.passos.length) || (e.slides && e.slides.length)); }
    function fcsDe(it) {
        var l = Array.isArray(it.fcs) ? it.fcs : (it.fc && it.fc.passos && it.fc.passos.length ? [{ sags: [], fc: it.fc }] : []);
        return l.filter(function (e) { return temFc(e) && (!sag || !e.sags || !e.sags.length || e.sags.indexOf(sag) >= 0); });
    }
    /* slides oficiais ligados ao fluxograma: usa o slide atual do portal (se ainda existir) e, senão, o que foi salvo */
    function slideAtual(r) {
        var c = window.PortalCore && window.PortalCore.estado && (window.PortalCore.estado.cards || []).filter(function (x) { return x.tipo === 'slide' && x.id === r.id; })[0], url = r.url, t = r.t;
        if (c) { t = c.titulo || t; (c.botoes || []).forEach(function (b) { if (b && b.tipo === 'link' && b.url && !url) url = b.url; }); var lk = (c.botoes || []).filter(function (b) { return b && b.tipo === 'link' && b.url; })[0]; if (lk) url = lk.url; }
        return { t: t || 'Slide oficial', url: urlOk(url) };
    }
    function slidesBox(e) {
        if (!e.slides || !e.slides.length) return null;
        var box = el('div', 'flow-slides'); box.appendChild(el('strong', null, 'Passo a passo nos Slides Oficiais'));
        e.slides.forEach(function (r) {
            var q = slideAtual(r), row = el('div', 'flow-slide');
            row.appendChild(icon('presentation', true)); row.appendChild(el('span', null, q.t));
            if (q.url) { var a = el('a', 'btn btn--outline btn--sm', 'Abrir slide'); a.href = q.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; row.appendChild(a); }
            box.appendChild(row);
        });
        return box;
    }
    function fluxograma(it) {
        var lista = fcsDe(it); if (!lista.length) return null;
        var wrap = el('div', 'flow-fcs');
        lista.forEach(function (e) {
            var fc = window.PortalFluxograma ? window.PortalFluxograma.limpo(e.fc || {}) : { passos: [] };
            var nomeS = !sag && e.sags && e.sags.length ? ' (' + e.sags.map(function (x) { return sagDe[x] ? sagDe[x].nome : x; }).join(', ') + ')' : '';
            if (fc.passos.length) {
                var d = el('details', 'flow-fc'), sm = el('summary'); sm.appendChild(icon('workflow', true));
                sm.appendChild(el('span', null, 'Ver fluxograma' + (fc.titulo ? ': ' + fc.titulo : ' do passo a passo') + nomeS)); d.appendChild(sm);
                var cx = el('div', 'flow-fc-img'); d.appendChild(cx);
                var ac = el('div', 'flow-fc-acoes'), b1 = el('button', 'btn btn--outline btn--sm'), b2 = el('button', 'btn btn--outline btn--sm');
                b1.type = b2.type = 'button'; b1.appendChild(icon('download', true)); b1.appendChild(el('span', null, 'Baixar imagem (PNG)')); b2.appendChild(icon('image', true)); b2.appendChild(el('span', null, 'Baixar SVG'));
                b1.addEventListener('click', function () { b1.disabled = true; window.PortalFluxograma.baixarPng(fc).then(function () { b1.disabled = false; }, function () { b1.disabled = false; window.PortalDialogo.avisar('Não foi possível gerar a imagem agora.'); }); });
                b2.addEventListener('click', function () { window.PortalFluxograma.baixarSvg(fc); });
                ac.appendChild(b1); ac.appendChild(b2); d.appendChild(ac);
                d.addEventListener('toggle', function () { if (d.open && !cx.firstChild) cx.appendChild(window.PortalFluxograma.desenhar(fc)); });
                var sb0 = slidesBox(e); if (sb0) d.appendChild(sb0);
                wrap.appendChild(d);
            } else { var sb = slidesBox(e); if (sb) { if (nomeS) sb.firstChild.textContent += nomeS; wrap.appendChild(sb); } }
        });
        return wrap.firstChild ? wrap : null;
    }
    function corpo(it) {
        var o = ovL(it), kb = urlOk(it.kb), fc = fcsDe(it).length;
        if ((!it.l || !it.l.length) && !(o && o.nota) && !kb && !fc) return null;
        var d = el('details', 'flow-more'); var sm = el('summary', null, 'Ver detalhes da matriz'); d.appendChild(sm);
        var dl = el('dl', 'flow-dl');
        if (o && o.nota) { dl.appendChild(el('dt', null, 'Orientação para agentes LUA')); dl.appendChild(comLinks(el('dd'), o.nota)); }
        (it.l || []).forEach(function (p) { var q = ladoDetalhe(it, p[0], p[1]); if (!q) return; dl.appendChild(el('dt', null, q[0])); dl.appendChild(comLinks(el('dd'), q[1])); });
        d.appendChild(dl);
        if (kb) { var a = el('a', 'btn btn--outline btn--sm flow-kb'); a.href = kb; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.appendChild(icon('book-open', true)); a.appendChild(el('span', null, it.kbl || 'Abrir no Portal do conhecimento')); d.appendChild(a); }
        var f = fluxograma(it); if (f) d.appendChild(f);
        return d;
    }
    function linha(it) {
        var v = veredito(it);
        var li = el('li', 'flow-res flow-res--' + v.cls);
        var chip = el('span', 'flow-chip'); chip.appendChild(el('span', null, matNome(it) + (it.s ? ' · ' + it.s : ''))); li.appendChild(chip);
        li.appendChild(el('p', 'flow-res-text', it.t));
        var vb = el('div', 'flow-verdict flow-verdict--' + v.cls);
        var badge = el('span', 'flow-badge'); badge.appendChild(icon(v.ic, true)); badge.appendChild(el('span', null, v.label)); vb.appendChild(badge);
        vb.appendChild(el('strong', 'flow-verdict-text', v.texto));
        if (v.sub) vb.appendChild(el('span', 'flow-verdict-sub', v.sub));
        li.appendChild(vb);
        var c = corpo(it); if (c) li.appendChild(c);
        return li;
    }
    function regrasBox(ids) {
        var wrap = el('div');
        ids.forEach(function (id) {
            var m = matDe[id]; if (!m || !m.regras || !m.regras.length) return;
            var d = el('details', 'flow-rule'); d.appendChild(icon('info'));
            var p = persp(), nm = (p && m.id === 'lua') ? 'Matriz ' + p.toUpperCase() : m.nome;
            var sp = el('div'); var sm = el('summary', null, 'Regras da ' + nm); sp.appendChild(sm);
            if (p === 'hvc' && m.id === 'lua') sp.appendChild(el('p', null, 'Na HVC não há transferência para setor nenhum: o que na LUA é transferência, aqui vira escalamento ao Suporte HVC, e você segue com o passageiro.'));
            m.regras.forEach(function (r) { sp.appendChild(el('p', null, r)); });
            d.appendChild(sp); wrap.appendChild(d);
        });
        return wrap;
    }

    /* ---- passo 1: SAGs ---- */
    function renderSags() {
        var box = $('fluxoSags'); box.textContent = '';
        box.classList.toggle('is-compact', !!sag);
        D.sags.forEach(function (s) {
            var b = el('button', 'sag-btn' + (s.principal ? ' sag-btn--main' : '')); b.type = 'button'; b.dataset.sag = s.id;
            b.setAttribute('aria-pressed', s.id === sag ? 'true' : 'false');
            var ic = el('span', 'sag-icon'); ic.appendChild(icon(s.icone)); b.appendChild(ic);
            var tag = s.principal ? 'SAG PRINCIPAL' : s.tipo === 'esc' ? 'SÓ ESCALAMENTO' : s.tipo === 'info' ? 'INFORMATIVO' : '';
            if (tag) b.appendChild(el('span', 'sag-tag' + (s.principal ? '' : ' sag-tag--soft'), tag));
            b.appendChild(el('span', 'sag-name', s.nome));
            b.appendChild(el('span', 'sag-meta', s.meta));
            box.appendChild(b);
        });
    }
    function renderAreas() {
        var sel = $('fluxoArea'); while (sel.options.length > 1) sel.remove(1);
        AREAS.forEach(function (a) { var o = el('option', null, a[1]); o.value = a[0]; sel.appendChild(o); });
    }
    /* áreas por tipo de solicitação */
    var AREAS = [['agencias', 'Agências de Viagens'], ['bagagem', 'Bagagem'], ['devolucoes', 'Devoluções, Cancelamentos e Reembolsos'], ['emissoes', 'Emissões, Remarcações e Operações LUA/HVC'], ['ssee', 'Serviços Especiais e Necessidades Médicas'], ['ffp', 'LATAM Pass (FFP)'], ['presencial', 'Atendimento Presencial']];
    function areaDe(it) {
        if (it.ar) return it.ar;
        var x = norm((it.s || '') + ' ' + (it.sec || '') + ' ' + it.t), r;
        if (it.m === 'agencia') r = 'agencias';
        else if (it.m === 'ato') r = 'presencial';
        else if (it.m === 'bagagem' || /bagagem|world tracer|found property|extravi/.test(x)) r = 'bagagem';
        else if (it.m === 'dtffp' || /latam pass|ffp|milha/.test(x)) r = 'ffp';
        else if (/servicos especiais|necessidades|menor|pnae|passageiros especiais|oxigenio|cadeira de rodas|assento|upg|ancillar/.test(x)) r = 'ssee';
        else if (it.m === 'dtdev' || /devolu|cancel|reembols|voucher|reclama|excec|cobranca|carta a seguradora/.test(x)) r = 'devolucoes';
        else if (/check.?in|embarque|documenta|presencial|aeroporto/.test(x)) r = 'presencial';
        else r = 'emissoes';
        it.ar = r; return r;
    }

    /* ---- modo 1: resultados da tratativa ---- */
    function tLimpo(t) { return String(t || '').replace(/^[^\wÀ-ÿ]+/, '').replace(/[*\s]+$/, '').replace(/\s+/g, ' ').trim(); }
    function asDe(it) { return it.s || matDe[it.m].nome; }
    function unicos(itens, chave, rot) {
        var m = {}, l = [];
        itens.forEach(function (i) { var k = norm(chave(i)); if (!k || m[k]) return; m[k] = 1; l.push([k, rot(i)]); });
        return l.sort(function (a, b) { return a[1].localeCompare(b[1], 'pt-BR'); });
    }
    function preencher(sel, opcoes, vazio, manter) {
        var ant = manter ? sel.value : ''; sel.textContent = '';
        var o0 = el('option', null, vazio); o0.value = ''; sel.appendChild(o0);
        opcoes.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; sel.appendChild(op); });
        sel.value = opcoes.some(function (o) { return o[0] === ant; }) ? ant : '';
    }
    var PARADAS = { de: 1, da: 1, do: 1, das: 1, dos: 1, para: 1, por: 1, com: 1, sem: 1, em: 1, na: 1, no: 1, nas: 1, nos: 1, ao: 1, aos: 1, uma: 1, um: 1, que: 1, ou: 1 };
    function pal(t) { return norm(tLimpo(t)).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && !PARADAS[w]; }); }
    function parecidos(it, area) {
        var base = pal(it.t), chave = norm(tLimpo(it.t)); if (!base.length) return [];
        var vistos = {}, r = [];
        visiveis(sag).forEach(function (o) {
            if (areaDe(o) !== area) return; var k = norm(tLimpo(o.t)); if (k === chave || vistos[k]) return;
            var pp = pal(o.t), comuns = pp.filter(function (w) { return base.indexOf(w) >= 0; }).length;
            if (comuns >= 1 && comuns >= Math.min(base.length, pp.length) / 2) { vistos[k] = 1; r.push({ k: k, o: o, n: comuns }); }
        });
        return r.sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
    }
    function renderResultados(area, assunto, trat) {
        var out = $('fluxoOut'); out.textContent = '';
        var q = '';
        var lista = visiveis(sag).filter(function (it) {
            if (area && areaDe(it) !== area) return false;
            if (assunto && norm(asDe(it)) !== assunto) return false;
            if (trat && norm(tLimpo(it.t)) !== trat) return false;
            return true;
        });
        var st = $('fluxoStatus');
        st.textContent = lista.length ? plural(lista.length, 'tratativa encontrada', 'tratativas encontradas') + (sag ? ' · vendo como ' + sagDe[sag].nome : ' · escolha a sua SAG acima para ver o caminho da sua matriz') : 'Nenhuma tratativa encontrada.';
        if (sag) out.appendChild(regrasBox(matsDe(sag).concat(area && matsDe(sag).indexOf(area) < 0 ? [area] : [])));
        if (!lista.length) {
            var h = el('div', 'flow-hint'); h.appendChild(icon('search'));
            h.appendChild(el('p', null, 'Não encontramos nenhuma tratativa com essas escolhas' + (sag ? ' na visão de ' + sagDe[sag].nome : '') + '. Troque o assunto ou limpe os filtros.'));
            out.appendChild(h); return;
        }
        var ul = el('ul', 'flow-results'); ul.setAttribute('aria-label', 'Tratativas encontradas');
        lista.forEach(function (it) { ul.appendChild(linha(it)); });
        out.appendChild(ul);
    }

    /* ---- modo 2: perfil da SAG ---- */
    function porGrupo(itens, chave) {
        var m = {}, ordem = [];
        itens.forEach(function (i) { var k = chave(i); if (!m[k]) { m[k] = []; ordem.push(k); } m[k].push(i); });
        return ordem.map(function (k) { return { k: k, itens: m[k] }; });
    }
    function lista(itens) {
        var box = el('div');
        porGrupo(itens, function (i) { return i.s || matDe[i.m].nome; }).forEach(function (g) {
            box.appendChild(el('p', 'flow-sub-h', g.k));
            var ul = el('ul', 'flow-sub');
            g.itens.forEach(function (i) { ul.appendChild(el('li', null, i.t)); });
            box.appendChild(ul);
        });
        return box;
    }
    function detalhes(titulo, qtd, aberto, conteudo) {
        var d = el('details', 'flow-det'); if (aberto) d.open = true;
        var sm = el('summary'); sm.appendChild(el('span', null, titulo)); sm.appendChild(el('span', 'flow-count', String(qtd))); d.appendChild(sm);
        d.appendChild(conteudo); return d;
    }
    function coluna(cls, icone, titulo, desc, aria) {
        var c = el('section', 'flow-col flow-col--' + cls); c.setAttribute('aria-label', aria || titulo);
        var h = el('header', 'flow-col-head'); var h3 = el('h3'); h3.appendChild(icon(icone)); h3.appendChild(el('span', null, titulo)); h.appendChild(h3);
        h.appendChild(el('p', null, desc)); c.appendChild(h); return c;
    }
    function destRot(it) {
        var d = destinoTxt(it, sag);
        var base = kd(it) === 'esc' ? 'Resolve e escala para ' : kd(it) === 'nfcr' ? 'Não resolve em linha: encaminhar para ' : 'Transferir com contexto para ';
        return d ? base + d : (kd(it) === 'nfcr' ? 'Não resolve em linha (sem destino na matriz)' : 'Sem destino na matriz');
    }
    function renderPerfil() {
        var out = $('fluxoOut'); out.textContent = '';
        var s = sagDe[sag], t = s.tipo;
        var visto = visiveis(sag);
        var grid = el('div', 'flow-profile'); var sim, nao;
        $('fluxoStatus').textContent = t === 'info'
            ? 'Vendo o que a ' + s.nome + ' faz e não faz. É só para o agente saber: não há transferência nem FCR.'
            : 'Vendo o que a ' + (/^SAG/i.test(s.nome) ? '' : 'SAG ') + s.nome + ' trata e não trata. Escolha a tratativa acima para ver o que fazer com um caso específico.';
        out.appendChild(regrasBox(matsDe(sag)));

        if (temMatriz(sag) && t !== 'info') {
            var meus = visto.filter(function (i) { return matsDe(sag).indexOf(i.m) >= 0 && !(ovL(i) && ovL(i).sp); });
            var esp = visto.filter(function (i) { var o = ovL(i); return o && o.grp && (o.sp || REF.indexOf(i.m) >= 0); });
            var fcr = meus.filter(function (i) { return kd(i) === 'fcr' || i.k === 'own'; });
            var esc = meus.filter(function (i) { return kd(i) === 'esc'; });
            var mix = meus.filter(function (i) { return i.k === 'mix'; });
            var inf = meus.filter(function (i) { return i.k === 'info'; });
            var trf = meus.filter(function (i) { return kd(i) === 'tr' || kd(i) === 'nfcr'; });
            sim = coluna('yes', 'circle-check', s.nome + ' trata', t === 'front' ? 'Primeiro contato: você resolve em linha o que está aqui.' : 'Casos que ficam com esta equipe, segundo a matriz.');
            sim.appendChild(detalhes('Resolve em linha (FCR)', fcr.length, true, lista(fcr)));
            if (esc.length) porGrupo(esc, destRot).forEach(function (g) { sim.appendChild(detalhes(g.k, g.itens.length, false, lista(g.itens))); });
            if (mix.length) sim.appendChild(detalhes('Depende do caso (veja os detalhes da linha)', mix.length, false, lista(mix)));
            if (inf.length) sim.appendChild(detalhes('Informativos (sem destino na matriz)', inf.length, false, lista(inf)));
            nao = coluna('no', 'arrow-right-left', s.nome + ' não trata', t === 'equipe' && s.id === 'bagagem' ? 'A equipe de bagagem não transfere: conduz o caso até o fim.' : 'Casos que esta SAG não resolve: o título diz para onde vão.');
            porGrupo(esp.filter(function (i) { return ovL(i).col === 'sim'; }), function (i) { return ovL(i).grp; }).forEach(function (g) { sim.appendChild(detalhes(g.k, g.itens.length, true, lista(g.itens))); });
            porGrupo(esp.filter(function (i) { return ovL(i).col !== 'sim'; }), function (i) { return ovL(i).grp; }).forEach(function (g) { nao.appendChild(detalhes(g.k, g.itens.length, false, lista(g.itens))); });
            if (!trf.length && !esp.length) nao.appendChild(el('p', 'flow-note', 'Esta matriz não prevê transferências.'));
            porGrupo(trf, destRot).forEach(function (g) { nao.appendChild(detalhes(g.k, g.itens.length, false, lista(g.itens))); });
        } else if (t === 'info') {
            var fazem = visto.filter(function (i) { return i.k === 'ag' ? i.ag !== 'ate' : i.ato === 'sim'; });
            var nfaz = visto.filter(function (i) { return i.k === 'ag' ? i.ag === 'ate' : i.ato !== 'sim'; });
            sim = coluna('yes', 'circle-check', s.nome + ' faz', 'Etapas que ficam com esta parte. O agente só encaminha o cliente.');
            sim.appendChild(detalhes(s.id === 'aero' ? 'Serviços prestados no aeroporto' : 'O que fica com a agência', fazem.length, true, lista(fazem)));
            nao = coluna('no', 'circle-x', s.nome + ' não faz', s.id === 'aero' ? 'Serviços indisponíveis ou não prestados no aeroporto vão pelo Contact Center ou LATAM.com.' : 'Casos que a LATAM atende, para qualquer tipo de passageiro.');
            if (nfaz.length) nao.appendChild(detalhes(s.id === 'aero' ? 'Não prestados / indisponíveis' : 'A LATAM atende sempre', nfaz.length, true, lista(nfaz)));
            else nao.appendChild(el('p', 'flow-note', 'Nada fica totalmente de fora segundo a matriz.'));
        } else {
            var recebe = visto.filter(function (i) { return meu(i); });
            sim = coluna('yes', t === 'esc' ? 'life-buoy' : 'circle-check', t === 'esc' ? s.nome + ': escalamentos' : s.nome + ' recebe', t === 'esc' ? 'Casos em que o agente escala para você. Ele segue com o passageiro: você nunca fica só com ele.' : 'Casos que chegam até esta equipe pelas matrizes. Ela responde somente por e-mail.');
            if (recebe.length) porGrupo(recebe, function (i) { return matNome(i); }).forEach(function (g) { sim.appendChild(detalhes('Vem da ' + g.k, g.itens.length, true, lista(g.itens))); });
            else sim.appendChild(el('p', 'flow-note', 'As matrizes enviadas não citam casos para esta SAG.'));
            nao = coluna('no', 'circle-x', s.nome + ' não trata', 'Procedimentos comuns do dia a dia não são desta SAG.');
            nao.appendChild(el('p', 'flow-note', t === 'esc' ? 'Fora dos escalamentos ao lado, o agente de primeiro contato resolve ou transfere, conforme a matriz dele.' : 'Fora do que está ao lado, o caso segue o fluxo da matriz de quem atende o cliente.'));
        }
        grid.appendChild(sim); grid.appendChild(nao); out.appendChild(grid);
        var acoes = el('div', 'flow-profile-actions');
        var b = el('button', 'btn btn--outline btn--sm'); b.type = 'button'; b.dataset.sag = sag; b.appendChild(icon('x', true)); b.appendChild(el('span', null, 'Escolher outra SAG')); acoes.appendChild(b);
        out.appendChild(acoes);
    }

    /* ---- modo 3: sem filtro ---- */
    function renderInicio() {
        var out = $('fluxoOut'); out.textContent = '';
        $('fluxoStatus').textContent = '';
        var h = el('div', 'flow-hint'); h.appendChild(icon('mouse-pointer-click'));
        h.appendChild(el('p', null, 'Clique em uma SAG acima para ver o que ela trata ou não, ou escolha o ponto principal, o assunto e a tratativa do cliente para ver o que fazer segundo as matrizes.'));
        out.appendChild(h);
    }

    function atualizar(origem) {
        var sA = $('fluxoArea'), sS = $('fluxoAssunto'), sT = $('fluxoTrat'), sP = $('fluxoParecido');
        if (origem === 'area') { sS.value = ''; sT.value = ''; }
        if (origem === 'assunto') sT.value = '';
        var area = sA.value;
        var doArea = area ? visiveis(sag).filter(function (it) { return areaDe(it) === area; }) : [];
        preencher(sS, unicos(doArea, asDe, asDe), area ? 'Todos os assuntos' : 'Escolha o ponto principal', true); sS.disabled = !area;
        var assunto = sS.value;
        var doAssunto = assunto ? doArea.filter(function (it) { return norm(asDe(it)) === assunto; }) : [];
        preencher(sT, unicos(doAssunto, function (i) { return tLimpo(i.t); }, function (i) { return tLimpo(i.t); }), assunto ? 'Todas as tratativas' : 'Escolha o assunto', true); sT.disabled = !assunto;
        var trat = sT.value;
        /* "Você quis dizer…": títulos parecidos com a tratativa escolhida */
        var par = []; if (trat) { var it0 = doAssunto.filter(function (i) { return norm(tLimpo(i.t)) === trat; })[0]; if (it0) par = parecidos(it0, area); }
        preencher(sP, par.map(function (x) { return [x.k, tLimpo(x.o.t) + ' — ' + asDe(x.o)]; }), 'Escolha…', false);
        sP._mapa = {}; par.forEach(function (x) { sP._mapa[x.k] = x.o; });
        $('fluxoParecidoBox').hidden = !par.length;
        renderSags();
        $('fluxoLimpar').hidden = !(area || sag);
        if (area) renderResultados(area, assunto, trat);
        else if (sag) renderPerfil();
        else renderInicio();
    }
    function escolherSag(id) {
        sag = sag === id ? '' : id;
        try { if (sag) localStorage.setItem(KEY, sag); else localStorage.removeItem(KEY); } catch (e) { /* ignora */ }
        atualizar();
    }
    root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-sag]');
        if (b) { var id = b.dataset.sag; var estavaCompacto = $('fluxoSags').classList.contains('is-compact'); escolherSag(id); if (!estavaCompacto && sag) { var o = $('fluxoStatus'); if (o && o.scrollIntoView) o.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
    });
    $('fluxoArea').addEventListener('change', function () { atualizar('area'); });
    $('fluxoAssunto').addEventListener('change', function () { atualizar('assunto'); });
    $('fluxoTrat').addEventListener('change', function () { atualizar('trat'); });
    $('fluxoParecido').addEventListener('change', function () {
        var sP = $('fluxoParecido'), o = sP._mapa && sP._mapa[sP.value]; if (!o) return;
        $('fluxoAssunto').value = norm(asDe(o)); atualizar('trat-parecido');
        $('fluxoTrat').value = norm(tLimpo(o.t)); atualizar('trat');
    });
    /* um único botão apaga todos os filtros (SAG, ponto principal, assunto e tratativa) */
    $('fluxoLimpar').addEventListener('click', function () {
        $('fluxoArea').value = ''; $('fluxoAssunto').value = ''; $('fluxoTrat').value = '';
        sag = ''; try { localStorage.removeItem(KEY); } catch (e) { /* ignora */ }
        atualizar('area'); $('fluxoArea').focus();
    });
    function contarFluxos() {
        var total = String(D.itens.length);
        document.querySelectorAll('[data-count-for="fluxos"]').forEach(function (n) { n.textContent = total; });
        var pill = root.querySelector('.count-pill'); if (pill) { pill.dataset.total = total; pill.querySelector('.count-now').textContent = total; }
    }
    renderAreas();
    contarFluxos();
    atualizar();
    /* o banco (portal_dados 'fluxos') pode trocar os dados que vêm no código */
    window.fluxosDados = function () { return D; };
    window.fluxosDefinir = function (d) {
        if (!d || !Array.isArray(d.sags) || !Array.isArray(d.mats) || !Array.isArray(d.itens)) return false;
        var ant = D;
        try { D = d; indexar(); renderAreas(); contarFluxos(); atualizar(); return true; }
        catch (e) { console.error('[fluxos] dados do banco recusados:', e); D = ant; indexar(); renderAreas(); contarFluxos(); atualizar(); return false; }
    };
    window.fluxosEstado = function () { return { sag: sag }; };
})();
