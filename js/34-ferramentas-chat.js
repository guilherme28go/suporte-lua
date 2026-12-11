(function () {
    'use strict';
    var $ = function (id) {
        return document.getElementById(id);
    };
    var ref = $('confVoo');
    if (!ref || !ref.parentNode) return;
    var NS = 'http://www.w3.org/2000/svg',
        seq = 0,
        MAXT = 4;
    function el(t, c, x) {
        var n = document.createElement(t);
        if (c) n.className = c;
        if (x != null) n.textContent = x;
        return n;
    }
    function ic(nome, peq) {
        var s = document.createElementNS(NS, 'svg');
        s.setAttribute('class', 'ic' + (peq ? ' ic--sm' : ''));
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        var u = document.createElementNS(NS, 'use');
        u.setAttribute('href', '#i-' + nome);
        s.appendChild(u);
        return s;
    }
    function nomes() {
        return {
            ag: ($('inputAgent') && $('inputAgent').value.trim()) || '[SEU NOME]',
            cl: ($('inputClient') && $('inputClient').value.trim()) || '[NOME DO CLIENTE]'
        };
    }

    var CAMPOS = [
        { k: 'cia', rot: 'Cia', ph: 'LA', max: 2 },
        { k: 'num', rot: 'Número', ph: '3058', max: 4 },
        { k: 'orig', rot: 'Origem', ph: 'GRU', max: 3 },
        { k: 'dest', rot: 'Destino', ph: 'JFK', max: 3 },
        { k: 'data', rot: 'Data', ph: '20/11/26', max: 10 },
        { k: 'sai', rot: 'Hora de saída', ph: '12:00', max: 5 },
        { k: 'che', rot: 'Hora de chegada', ph: '17:00', max: 5 }
    ];
    function mascara(k, v) {
        var d;
        if (k === 'cia')
            return v
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '')
                .slice(0, 2);
        if (k === 'num') return v.replace(/\D/g, '').slice(0, 4);
        if (k === 'orig' || k === 'dest')
            return v
                .toUpperCase()
                .replace(/[^A-Z]/g, '')
                .slice(0, 3);
        if (k === 'data') {
            d = v.replace(/\D/g, '').slice(0, 8);
            return d.slice(0, 2) + (d.length > 2 ? '/' + d.slice(2, 4) : '') + (d.length > 4 ? '/' + d.slice(4) : '');
        }
        d = v.replace(/\D/g, '').slice(0, 4);
        return d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d;
    }
    function dataExt(t) {
        var m = /^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/.exec(t);
        if (!m) return t;
        var a = m[3].length === 2 ? 2000 + parseInt(m[3], 10) : parseInt(m[3], 10),
            mes = parseInt(m[2], 10),
            dia = parseInt(m[1], 10),
            d = new Date(Date.UTC(a, mes - 1, dia));
        if (d.getUTCFullYear() !== a || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return t;
        var sem = d.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' });
        return sem.charAt(0).toUpperCase() + sem.slice(1) + ', ' + m[1] + '/' + m[2] + '/' + a;
    }

    function linhaVoo(box, aoMudar, removivel) {
        var f = el('div', 'cv-flight'),
            id = 'fv' + ++seq,
            g = el('div', 'cv-grid');
        CAMPOS.forEach(function (c) {
            var w = el('div'),
                lb = el('label', null, c.rot);
            lb.setAttribute('for', id + c.k);
            w.appendChild(lb);
            var i = el('input', 'login-input');
            i.id = id + c.k;
            i.type = 'text';
            i.dataset.fv = c.k;
            i.placeholder = c.ph;
            i.maxLength = c.max;
            i.autocomplete = 'off';
            i.spellcheck = false;
            if (c.k !== 'cia' && c.k !== 'orig' && c.k !== 'dest') i.inputMode = 'numeric';
            i.addEventListener('input', function () {
                var v = mascara(c.k, i.value);
                if (v !== i.value) i.value = v;
                aoMudar();
            });
            w.appendChild(i);
            g.appendChild(w);
        });
        f.appendChild(g);
        if (removivel) {
            var b = el('button', 'btn btn--ghost btn--sm cv-flight-del');
            b.type = 'button';
            b.title = 'Remover este trecho';
            b.setAttribute('aria-label', 'Remover este trecho');
            b.appendChild(ic('trash-2', true));
            b.addEventListener('click', function () {
                f.remove();
                marcar(box);
                aoMudar();
            });
            f.appendChild(b);
        }
        box.appendChild(f);
        marcar(box);
        return f;
    }
    function marcar(box) {
        var fs = box.querySelectorAll('.cv-flight');
        fs.forEach(function (f, i) {
            var t = f.querySelector('.cv-flight-tit');
            if (fs.length > 1) {
                if (!t) {
                    t = el('p', 'cv-flight-tit');
                    f.insertBefore(t, f.firstChild);
                }
                t.textContent = 'Trecho ' + (i + 1);
            } else if (t) t.remove();
            var d = f.querySelector('.cv-flight-del');
            if (d) d.hidden = fs.length < 2;
        });
    }
    function lerVoos(box) {
        return [].map
            .call(box.querySelectorAll('.cv-flight'), function (f) {
                var o = {};
                CAMPOS.forEach(function (c) {
                    o[c.k] = f.querySelector('[data-fv="' + c.k + '"]').value.trim();
                });
                return o;
            })
            .filter(function (o) {
                return CAMPOS.some(function (c) {
                    return o[c.k];
                });
            });
    }
    function blocoVoo(o, faltas, rot) {
        var vv = function (k, nome) {
            if (!o[k]) {
                faltas.push(rot + ': ' + nome);
                return '[' + nome + ']';
            }
            return o[k];
        };
        return [
            vv('cia', 'Cia') + vv('num', 'Número') + ' · ' + vv('orig', 'Origem') + ' → ' + vv('dest', 'Destino'),
            '📅 ' + (o.data ? dataExt(o.data) : (faltas.push(rot + ': Data'), '[Data]')),
            '🕒 Saída ' + vv('sai', 'Hora de saída') + ' · Chegada ' + vv('che', 'Hora de chegada')
        ].join('\n');
    }
    function secaoVoos(titulo, lista, faltas, rot) {
        if (!lista.length) return '';
        return (
            titulo +
            '\n' +
            lista
                .map(function (o, i) {
                    return (
                        (lista.length > 1 ? 'Trecho ' + (i + 1) + '\n' : '') +
                        blocoVoo(o, faltas, rot + (lista.length > 1 ? ' (trecho ' + (i + 1) + ')' : ''))
                    );
                })
                .join('\n\n')
        );
    }

    function campoTxt(rotulo, id, opc) {
        var w = el('div', 'fm-campo'),
            lb = el('label', null, rotulo);
        lb.setAttribute('for', id);
        var i = el(opc && opc.area ? 'textarea' : 'input', opc && opc.area ? 'login-input fm-area' : 'login-input');
        i.id = id;
        if (!opc || !opc.area) i.type = 'text';
        i.autocomplete = 'off';
        if (opc) {
            if (opc.ph) i.placeholder = opc.ph;
            if (opc.max) i.maxLength = opc.max;
            if (opc.area) i.rows = opc.rows || 3;
        }
        w.appendChild(lb);
        w.appendChild(i);
        return { n: w, i: i };
    }
    function campoSel(rotulo, id, ops) {
        var w = el('div', 'fm-campo'),
            lb = el('label', null, rotulo);
        lb.setAttribute('for', id);
        var s = el('select', 'login-input');
        s.id = id;
        ops.forEach(function (o) {
            var op = el('option', null, o[1]);
            op.value = o[0];
            s.appendChild(op);
        });
        w.appendChild(lb);
        w.appendChild(s);
        return { n: w, i: s };
    }
    function saida(sec, id) {
        var b = el('div', 'cv-block'),
            h = el('h4');
        var n = el('span', 'cv-num', '✓');
        h.appendChild(n);
        h.appendChild(document.createTextNode(' Mensagem pronta'));
        b.appendChild(h);
        var st = el('p', 'cv-status');
        st.setAttribute('role', 'status');
        b.appendChild(st);
        var tx = el('div', 'script-text');
        tx.id = id;
        tx.setAttribute('aria-live', 'polite');
        b.appendChild(tx);
        var ac = el('div', 'cv-actions'),
            cp = el('button', 'btn btn--indigo btn--sm btn-copy');
        cp.type = 'button';
        cp.setAttribute('data-copy-target', id);
        cp.appendChild(ic('copy'));
        cp.appendChild(el('span', 'btn-copy-label', 'Copiar mensagem'));
        var lp = el('button', 'btn btn--ghost btn--sm');
        lp.type = 'button';
        lp.appendChild(ic('eraser', true));
        lp.appendChild(el('span', null, 'Limpar tudo'));
        ac.appendChild(cp);
        ac.appendChild(lp);
        b.appendChild(ac);
        sec.appendChild(b);
        return { tx: tx, st: st, limpar: lp };
    }
    function cabeca(sec, icone, titulo, desc) {
        var h = el('div', 'cv-head'),
            s = el('span', 'autofill-ico');
        s.appendChild(ic(icone));
        h.appendChild(s);
        var d = el('div');
        d.appendChild(el('h3', null, titulo));
        d.appendChild(el('p', null, desc));
        h.appendChild(d);
        sec.appendChild(h);
    }
    function secaoBase(id) {
        var s = el('section', 'cv fm-ferr');
        s.id = id;
        s.hidden = true;
        return s;
    }
    function aviso(faltas, st) {
        st.textContent = faltas.length
            ? 'Faltam informações: ' +
              faltas.slice(0, 4).join(', ') +
              (faltas.length > 4 ? ' e mais ' + (faltas.length - 4) : '') +
              '. Elas aparecem entre [colchetes] na mensagem.'
            : '';
    }

    function ferrItinerario() {
        var s = secaoBase('fmItin');
        cabeca(
            s,
            'route',
            'Itinerário aéreo',
            'Monte o itinerário completo da reserva (localizador, passageiros, ida e volta) em uma mensagem pronta para enviar ao cliente.'
        );
        var b1 = el('div', 'cv-block');
        var h1 = el('h4');
        h1.appendChild(el('span', 'cv-num', '1'));
        h1.appendChild(document.createTextNode(' Reserva'));
        b1.appendChild(h1);
        var loc = campoTxt('Localizador', 'fiLoc', { ph: 'ABC123', max: 6 }),
            pax = campoTxt('Passageiros (um por linha)', 'fiPax', {
                area: true,
                rows: 3,
                ph: 'MARIA SILVA\nJOÃO SILVA'
            });
        loc.i.style.textTransform = 'uppercase';
        b1.appendChild(loc.n);
        b1.appendChild(pax.n);
        s.appendChild(b1);
        var b2 = el('div', 'cv-block'),
            h2 = el('h4');
        h2.appendChild(el('span', 'cv-num', '2'));
        h2.appendChild(document.createTextNode(' Voos de ida'));
        b2.appendChild(h2);
        var ida = el('div');
        b2.appendChild(ida);
        var ai = el('button', 'btn btn--outline btn--sm');
        ai.type = 'button';
        ai.appendChild(ic('plus', true));
        ai.appendChild(el('span', null, 'Adicionar trecho (conexão)'));
        b2.appendChild(ai);
        s.appendChild(b2);
        var b3 = el('div', 'cv-block'),
            ck = el('label', 'cv-check'),
            ci = el('input');
        ci.type = 'checkbox';
        ck.appendChild(ci);
        ck.appendChild(el('span', null, 'Há voo de volta'));
        b3.appendChild(ck);
        var vb = el('div');
        vb.hidden = true;
        var h3 = el('h4');
        h3.appendChild(el('span', 'cv-num', '2'));
        h3.appendChild(document.createTextNode(' Voos de volta'));
        vb.appendChild(h3);
        var volta = el('div');
        vb.appendChild(volta);
        var av = el('button', 'btn btn--outline btn--sm');
        av.type = 'button';
        av.appendChild(ic('plus', true));
        av.appendChild(el('span', null, 'Adicionar trecho (conexão)'));
        vb.appendChild(av);
        b3.appendChild(vb);
        s.appendChild(b3);
        var out = saida(s, 'fmItinSaida');
        function gerar() {
            var f = [],
                n = nomes(),
                L = lerVoos(ida),
                V = ci.checked ? lerVoos(volta) : [];
            if (!L.length && !V.length) {
                out.tx.textContent = 'Preencha os voos para gerar o itinerário.';
                out.st.textContent = '';
                return;
            }
            var p = ['Olá, ' + n.cl + '! Segue o itinerário da sua reserva:'],
                dados = [];
            var l = loc.i.value.trim().toUpperCase();
            dados.push('🔖 Localizador: ' + (l || (f.push('Localizador'), '[Localizador]')));
            var ps = pax.i.value
                .split('\n')
                .map(function (x) {
                    return x.trim();
                })
                .filter(Boolean);
            if (ps.length) dados.push('👤 ' + (ps.length > 1 ? 'Passageiros' : 'Passageiro') + ': ' + ps.join(', '));
            p.push(dados.join('\n'));
            if (L.length) p.push(secaoVoos('🛫 IDA', L, f, 'Ida'));
            if (V.length) p.push(secaoVoos('🛬 VOLTA', V, f, 'Volta'));
            p.push('Lembre-se de chegar ao aeroporto com antecedência e de levar um documento oficial com foto.');
            p.push('Qualquer dúvida, é só me chamar por aqui. Estou à disposição!\n' + n.ag);
            out.tx.textContent = p.join('\n\n');
            aviso(f, out.st);
        }
        function zerar() {
            ida.textContent = '';
            volta.textContent = '';
            linhaVoo(ida, gerar, true);
            linhaVoo(volta, gerar, true);
            loc.i.value = '';
            pax.i.value = '';
            ci.checked = false;
            vb.hidden = true;
            gerar();
        }
        ai.addEventListener('click', function () {
            if (ida.querySelectorAll('.cv-flight').length < MAXT) {
                linhaVoo(ida, gerar, true);
                gerar();
            }
        });
        av.addEventListener('click', function () {
            if (volta.querySelectorAll('.cv-flight').length < MAXT) {
                linhaVoo(volta, gerar, true);
                gerar();
            }
        });
        ci.addEventListener('change', function () {
            vb.hidden = !ci.checked;
            gerar();
        });
        [loc.i, pax.i].forEach(function (x) {
            x.addEventListener('input', gerar);
        });
        out.limpar.addEventListener('click', zerar);
        s.fmGerar = gerar;
        zerar();
        return s;
    }

    function ferrAviso() {
        var s = secaoBase('fmAviso');
        cabeca(
            s,
            'triangle-alert',
            'Aviso de atraso ou cancelamento',
            'Avise o cliente sobre atraso, cancelamento ou mudança de horário de um voo, com o texto organizado e educado.'
        );
        var b1 = el('div', 'cv-block'),
            h1 = el('h4');
        h1.appendChild(el('span', 'cv-num', '1'));
        h1.appendChild(document.createTextNode(' O que aconteceu'));
        b1.appendChild(h1);
        var tipo = campoSel('Situação', 'faTipo', [
            ['atraso', 'Atraso'],
            ['cancelamento', 'Cancelamento'],
            ['horario', 'Mudança de horário']
        ]);
        var mot = campoSel('Motivo informado', 'faMot', [
            ['', 'Não informar o motivo'],
            ['operacional', 'Questões operacionais'],
            ['meteorologico', 'Condições meteorológicas'],
            ['manutencao', 'Manutenção da aeronave'],
            ['trafego', 'Controle de tráfego aéreo']
        ]);
        b1.appendChild(tipo.n);
        b1.appendChild(mot.n);
        s.appendChild(b1);
        var b2 = el('div', 'cv-block'),
            h2 = el('h4');
        h2.appendChild(el('span', 'cv-num', '2'));
        h2.appendChild(document.createTextNode(' Voo afetado'));
        b2.appendChild(h2);
        var vo = el('div');
        b2.appendChild(vo);
        s.appendChild(b2);
        var b3 = el('div', 'cv-block'),
            h3 = el('h4');
        h3.appendChild(el('span', 'cv-num', '3'));
        h3.appendChild(document.createTextNode(' Novo horário'));
        b3.appendChild(h3);
        var gr = el('div', 'cv-grid');
        function pq(rot, id, ph, k) {
            var w = el('div'),
                lb = el('label', null, rot);
            lb.setAttribute('for', id);
            var i = el('input', 'login-input');
            i.id = id;
            i.type = 'text';
            i.placeholder = ph;
            i.inputMode = 'numeric';
            i.autocomplete = 'off';
            i.maxLength = k === 'data' ? 10 : 5;
            i.addEventListener('input', function () {
                var v = mascara(k, i.value);
                if (v !== i.value) i.value = v;
                gerar();
            });
            w.appendChild(lb);
            w.appendChild(i);
            gr.appendChild(w);
            return i;
        }
        var nd = pq('Nova data', 'faND', '21/11/26', 'data'),
            ns = pq('Nova saída', 'faNS', '14:30', 'sai'),
            nc = pq('Nova chegada', 'faNC', '19:30', 'che');
        b3.appendChild(gr);
        var dica = el('p', 'cv-hint', 'Para cancelamento, não é preciso preencher o novo horário.');
        b3.appendChild(dica);
        s.appendChild(b3);
        var out = saida(s, 'fmAvisoSaida');
        var MOT = {
            operacional: 'por questões operacionais',
            meteorologico: 'em razão das condições meteorológicas',
            manutencao: 'por necessidade de manutenção da aeronave',
            trafego: 'por restrições do controle de tráfego aéreo'
        };
        function gerar() {
            var f = [],
                n = nomes(),
                V = lerVoos(vo)[0];
            b3.hidden = tipo.i.value === 'cancelamento';
            if (!V) {
                out.tx.textContent = 'Preencha o voo afetado para gerar o aviso.';
                out.st.textContent = '';
                return;
            }
            var m = MOT[mot.i.value] ? ' ' + MOT[mot.i.value] : '',
                t = tipo.i.value,
                p = ['Olá, ' + n.cl + '!'];
            var nh = function () {
                var l = [];
                l.push('📅 ' + (nd.value ? dataExt(nd.value) : (f.push('Nova data'), '[Nova data]')));
                l.push(
                    '🕒 Saída ' +
                        (ns.value || (f.push('Nova saída'), '[Nova saída]')) +
                        ' · Chegada ' +
                        (nc.value || (f.push('Nova chegada'), '[Nova chegada]'))
                );
                return l.join('\n');
            };
            var voo = blocoVoo(V, f, 'Voo');
            if (t === 'cancelamento') {
                p.push(
                    'Entramos em contato para informar que o seu voo foi cancelado' +
                        m +
                        '. Pedimos desculpas pelo transtorno.'
                );
                p.push('✈️ VOO CANCELADO\n' + voo);
                p.push(
                    'Vamos te ajudar com as alternativas disponíveis para a sua viagem (reacomodação em outro voo ou outras opções conforme as regras aplicáveis). Me diga qual data ou horário é melhor para você.'
                );
            } else if (t === 'atraso') {
                p.push(
                    'Entramos em contato para informar que o seu voo está com atraso' +
                        m +
                        '. Pedimos desculpas pelo transtorno.'
                );
                p.push('✈️ VOO ORIGINAL\n' + voo);
                p.push('🔄 NOVO HORÁRIO PREVISTO\n' + nh());
                p.push(
                    'Os horários podem sofrer novas atualizações. Recomendamos acompanhar o status do voo pelo app ou pelo site.'
                );
            } else {
                p.push('Entramos em contato para informar que o horário do seu voo foi alterado' + m + '.');
                p.push('✈️ HORÁRIO ANTERIOR\n' + voo);
                p.push('🔄 NOVO HORÁRIO\n' + nh());
                p.push('Se o novo horário não atender, me avise e vemos as opções disponíveis para você.');
            }
            p.push('Qualquer dúvida, é só me chamar por aqui. Estou à disposição!\n' + n.ag);
            out.tx.textContent = p.join('\n\n');
            aviso(f, out.st);
        }
        function zerar() {
            vo.textContent = '';
            linhaVoo(vo, gerar, false);
            [nd, ns, nc].forEach(function (i) {
                i.value = '';
            });
            tipo.i.value = 'atraso';
            mot.i.value = '';
            gerar();
        }
        [tipo.i, mot.i].forEach(function (x) {
            x.addEventListener('change', gerar);
        });
        out.limpar.addEventListener('click', zerar);
        s.fmGerar = gerar;
        zerar();
        return s;
    }

    function ferrNota() {
        var s = secaoBase('fmNota');
        cabeca(
            s,
            'clipboard-list',
            'Nota de atendimento',
            'Registro interno organizado (para o Zendesk ou o sistema da reserva): motivo do contato, o que foi feito e o que ficou pendente.'
        );
        var b = el('div', 'cv-block'),
            h = el('h4');
        h.appendChild(el('span', 'cv-num', '1'));
        h.appendChild(document.createTextNode(' Dados do atendimento'));
        b.appendChild(h);
        var loc = campoTxt('Localizador', 'fnLoc', { ph: 'ABC123', max: 6 }),
            prot = campoTxt('Protocolo ou ticket (opcional)', 'fnProt', { ph: 'Ex.: 123456', max: 30 }),
            mot = campoTxt('Motivo do contato', 'fnMot', { ph: 'Ex.: remarcação por atestado médico', max: 140 });
        var fez = campoTxt('O que foi feito', 'fnFez', {
                area: true,
                rows: 3,
                ph: 'Ex.: validado o atestado, remarcado sem custo para 21/11.'
            }),
            pend = campoTxt('Pendências ou próximos passos', 'fnPend', {
                area: true,
                rows: 2,
                ph: 'Ex.: aguardar retorno do cliente até 48h.'
            });
        loc.i.style.textTransform = 'uppercase';
        [loc, prot, mot, fez, pend].forEach(function (x) {
            b.appendChild(x.n);
        });
        s.appendChild(b);
        var out = saida(s, 'fmNotaSaida'),
            pad = function (n) {
                return (n < 10 ? '0' : '') + n;
            };
        function gerar() {
            var n = nomes(),
                d = new Date(),
                f = [];
            if (
                !loc.i.value.trim() &&
                !mot.i.value.trim() &&
                !fez.i.value.trim() &&
                !pend.i.value.trim() &&
                !prot.i.value.trim()
            ) {
                out.tx.textContent = 'Preencha os dados do atendimento para gerar a nota.';
                out.st.textContent = '';
                return;
            }
            var L = [
                '📝 NOTA DE ATENDIMENTO',
                '🔖 Localizador: ' + (loc.i.value.trim().toUpperCase() || (f.push('Localizador'), '[Localizador]'))
            ];
            if (prot.i.value.trim()) L.push('🎫 Protocolo: ' + prot.i.value.trim());
            L.push('❓ Motivo do contato: ' + (mot.i.value.trim() || (f.push('Motivo'), '[Motivo]')));
            L.push('✅ O que foi feito: ' + (fez.i.value.trim() || (f.push('O que foi feito'), '[O que foi feito]')));
            L.push('⏳ Pendências: ' + (pend.i.value.trim() || 'nenhuma'));
            L.push('👤 Cliente: ' + n.cl + ' · Agente: ' + n.ag);
            L.push(
                '🕒 ' +
                    pad(d.getDate()) +
                    '/' +
                    pad(d.getMonth() + 1) +
                    '/' +
                    d.getFullYear() +
                    ' ' +
                    pad(d.getHours()) +
                    ':' +
                    pad(d.getMinutes())
            );
            out.tx.textContent = L.join('\n');
            aviso(f, out.st);
        }
        function zerar() {
            [loc, prot, mot, fez, pend].forEach(function (x) {
                x.i.value = '';
            });
            gerar();
        }
        [loc, prot, mot, fez, pend].forEach(function (x) {
            x.i.addEventListener('input', gerar);
        });
        out.limpar.addEventListener('click', zerar);
        s.fmGerar = gerar;
        zerar();
        return s;
    }

    var host = el('section', 'fm');
    host.id = 'ferrMsg';
    host.setAttribute('aria-labelledby', 'fmTit');
    var topo = el('div', 'fm-topo'),
        t = el('h3', null, 'Ferramentas de mensagem');
    t.id = 'fmTit';
    topo.appendChild(t);
    topo.appendChild(el('p', null, 'Escolha uma ferramenta para abrir. Elas ficam recolhidas para não poluir a tela.'));
    host.appendChild(topo);
    var chips = el('div', 'fm-chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Ferramentas de mensagem');
    host.appendChild(chips);
    var itin = ferrItinerario(),
        avi = ferrAviso(),
        nota = ferrNota();
    var FERR = [
        ['confVoo', 'plane', 'Confirmação de alteração de voo', ref],
        ['fmItin', 'route', 'Itinerário aéreo', itin],
        ['fmAviso', 'triangle-alert', 'Atraso ou cancelamento', avi],
        ['fmNota', 'clipboard-list', 'Nota de atendimento', nota]
    ];
    ref.hidden = true;
    ref.parentNode.insertBefore(host, ref);
    var depois = ref.nextSibling;
    [itin, avi, nota].forEach(function (x) {
        ref.parentNode.insertBefore(x, depois);
    });
    var aberta = '';
    function abrir(id) {
        aberta = aberta === id ? '' : id;
        FERR.forEach(function (f) {
            f[3].hidden = f[0] !== aberta;
            f[4].setAttribute('aria-pressed', String(f[0] === aberta));
            f[4].setAttribute('aria-expanded', String(f[0] === aberta));
        });
        if (aberta) {
            var alvo = FERR.filter(function (f) {
                return f[0] === aberta;
            })[0][3];
            if (alvo.fmGerar) alvo.fmGerar();
        }
    }
    FERR.forEach(function (f) {
        var b = el('button', 'fm-chip');
        b.type = 'button';
        b.setAttribute('aria-controls', f[0]);
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-expanded', 'false');
        b.appendChild(ic(f[1]));
        b.appendChild(el('span', null, f[2]));
        b.addEventListener('click', function () {
            abrir(f[0]);
        });
        chips.appendChild(b);
        f.push(b);
    });
    ['inputAgent', 'inputClient'].forEach(function (i) {
        if ($(i))
            $(i).addEventListener('input', function () {
                FERR.forEach(function (f) {
                    if (f[3].fmGerar && !f[3].hidden) f[3].fmGerar();
                });
            });
    });
})();
