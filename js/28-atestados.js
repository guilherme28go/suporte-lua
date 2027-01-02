(function () {
    'use strict';
    var raiz = document.getElementById('atestados-app');
    if (!raiz) return;

    var JANELA_DIAS = 7;
    var PRAZO_GERAL_H = 2;
    var AFAST_LONGO = 60;
    var PRAZO_GRAVE_DEPOIS = 30;
    var PRAZO_TERMINAL = 30;
    var PRAZO_GRAVIDEZ = 15;
    var PARENTES = [
        ['Pai', 'pai'],
        ['Mãe', 'mãe'],
        ['Tio', 'tio'],
        ['Tia', 'tia'],
        ['Irmão ou irmã', 'irmão(ã)'],
        ['Madrasta', 'madrasta'],
        ['Padrasto', 'padrasto'],
        ['Sogro', 'sogro'],
        ['Sogra', 'sogra'],
        ['Genro', 'genro'],
        ['Nora', 'nora']
    ];
    var DADOS = [
        [
            'contato',
            'O atestado traz algum dado para contato com a clínica?',
            'telefone, e-mail ou endereço',
            'não apresenta dados de contato da clínica, o que impede a confirmação de que o documento é verdadeiro'
        ],
        ['crm', 'O atestado traz o CRM do médico?', '', 'não informa o CRM do médico'],
        ['pac', 'O atestado traz o nome completo do paciente?', '', 'não traz o nome completo do paciente'],
        [
            'doc',
            'O atestado traz o CPF ou outro documento de identificação do paciente?',
            '',
            'não traz o CPF ou outro documento de identificação do paciente'
        ],
        ['med', 'O atestado traz o nome completo do médico?', '', 'não traz o nome completo do médico'],
        [
            'carimbo',
            'O atestado está carimbado, de forma manual ou eletrônica?',
            '',
            'não está carimbado (nem manual nem eletronicamente)'
        ],
        [
            'inicio',
            'O atestado informa a data de início do afastamento?',
            '',
            'não apresenta a data de início do afastamento'
        ],
        ['emissao', 'O atestado informa a data de emissão?', '', 'não apresenta a data de emissão'],
        ['motivo', 'O atestado informa o motivo do afastamento?', '', 'não apresenta o motivo do afastamento'],
        ['cid', 'O atestado possui o CID?', '', 'não possui o CID']
    ];

    var GRAVES = [
        ['terminal', 'Doença terminal', 'doença terminal'],
        ['obito', 'Falecimento', 'falecimento'],
        ['internacao', 'Internação (hospitalização)', 'internação'],
        ['bebe', 'Nascimento de bebê', 'nascimento de bebê'],
        ['gravidez', 'Gravidez de alto risco', 'gravidez de alto risco']
    ];
    var GRAVE_LONGO = [
        'longo',
        'Afastamento superior a ' + AFAST_LONGO + ' dias',
        'afastamento superior a ' + AFAST_LONGO + ' dias'
    ];
    var NENHUMA = 'nenhum';

    var VARIA = {
        obito: {
            doc: 'documento',
            data: 'Qual é a data do óbito (ou da certidão)?',
            nome: 'certidão ou declaração de óbito',
            p: {
                contato: [
                    'O documento traz dado de contato do cartório, do hospital ou da funerária?',
                    'telefone, e-mail ou endereço',
                    'não apresenta dados de contato do cartório, do hospital ou da funerária, o que impede a confirmação de que o documento é verdadeiro'
                ],
                pac: [
                    'O documento traz o nome completo da pessoa falecida?',
                    '',
                    'não traz o nome completo da pessoa falecida'
                ],
                doc: [
                    'O documento traz o CPF ou outro documento de identificação da pessoa falecida?',
                    '',
                    'não traz o CPF ou outro documento de identificação da pessoa falecida'
                ],
                carimbo: [
                    'O documento está assinado ou carimbado pelo cartório (de forma manual ou eletrônica)?',
                    '',
                    'não está assinado nem carimbado pelo cartório'
                ],
                emissao: ['O documento informa a data do óbito?', '', 'não informa a data do óbito']
            },
            na: {
                crm: 'Certidão de óbito é emitida pelo cartório e não traz CRM',
                med: 'Certidão de óbito é emitida pelo cartório e não traz médico',
                inicio: 'Falecimento não tem afastamento',
                motivo: 'O próprio documento comprova o falecimento',
                cid: 'Certidão de óbito não traz CID',
                dias: 'Falecimento não tem dias de afastamento'
            }
        },
        terminal: {
            doc: 'laudo',
            nome: 'laudo médico',
            data: 'Qual é a data do laudo?',
            p: {
                motivo: ['O laudo informa o diagnóstico da doença?', '', 'não informa o diagnóstico da doença'],
                emissao: ['O laudo informa a data de emissão?', '', 'não apresenta a data de emissão']
            },
            na: {
                inicio: 'Laudo de doença terminal não exige data de início de afastamento',
                dias: 'Doença terminal não tem período de afastamento definido'
            },
            extras: [
                [
                    'laudo_term',
                    'O laudo atesta que a doença é terminal ou informa o prognóstico do paciente?',
                    'precisa constar que se trata de doença terminal',
                    'não comprova que se trata de doença terminal'
                ]
            ]
        },
        internacao: {
            doc: 'documento',
            nome: 'declaração ou relatório de internação',
            data: 'Qual é a data da internação (ou do documento)?',
            dias: 'Quantos dias de internação ou afastamento?',
            p: {
                contato: [
                    'O documento traz dado de contato do hospital ou da clínica?',
                    'telefone, e-mail ou endereço',
                    'não apresenta dados de contato do hospital ou da clínica, o que impede a confirmação de que o documento é verdadeiro'
                ],
                inicio: [
                    'O documento informa a data de entrada (internação)?',
                    '',
                    'não informa a data de entrada da internação'
                ],
                motivo: ['O documento informa o motivo da internação?', '', 'não informa o motivo da internação'],
                carimbo: [
                    'O documento está carimbado ou assinado pelo hospital ou pelo médico (de forma manual ou eletrônica)?',
                    '',
                    'não está carimbado nem assinado pelo hospital ou pelo médico'
                ]
            },
            extras: [
                [
                    'int_inst',
                    'O documento informa o nome do hospital ou da clínica onde o paciente ficou internado?',
                    '',
                    'não informa o hospital ou a clínica da internação'
                ]
            ]
        },
        bebe: {
            doc: 'documento',
            nome: 'certidão de nascimento ou declaração de nascido vivo',
            data: 'Qual é a data do nascimento do bebê?',
            p: {
                contato: [
                    'O documento traz dado de contato do cartório ou do hospital?',
                    'telefone, e-mail ou endereço',
                    'não apresenta dados de contato do cartório ou do hospital, o que impede a confirmação de que o documento é verdadeiro'
                ],
                pac: [
                    'O documento traz o nome completo da mãe ou do bebê?',
                    '',
                    'não traz o nome completo da mãe ou do bebê'
                ],
                doc: [
                    'O documento traz o CPF ou outro documento de identificação da mãe ou do bebê?',
                    '',
                    'não traz o CPF ou outro documento de identificação da mãe ou do bebê'
                ],
                inicio: [
                    'O documento informa a data de nascimento do bebê?',
                    '',
                    'não informa a data de nascimento do bebê'
                ],
                carimbo: [
                    'O documento está carimbado ou assinado pelo cartório ou pelo hospital (de forma manual ou eletrônica)?',
                    '',
                    'não está carimbado nem assinado pelo cartório ou pelo hospital'
                ]
            },
            na: {
                crm: 'Certidão de nascimento é emitida pelo cartório e não traz CRM',
                med: 'Certidão de nascimento é emitida pelo cartório e não traz médico',
                motivo: 'O próprio documento comprova o nascimento',
                cid: 'Nascimento de bebê não tem CID',
                dias: 'Nascimento de bebê não tem dias de afastamento'
            }
        },
        gravidez: {
            doc: 'atestado',
            nome: 'atestado médico',
            data: 'Qual é a data do atestado?',
            dias: 'Quantos dias de repouso ou afastamento?',
            p: {
                motivo: [
                    'O atestado informa o motivo (a gestação) do afastamento?',
                    '',
                    'não apresenta o motivo do afastamento'
                ]
            },
            extras: [
                [
                    'gest_risco',
                    'O atestado informa que a gestação é de alto risco?',
                    'precisa constar o alto risco ou a recomendação médica de repouso',
                    'não informa que a gestação é de alto risco'
                ]
            ]
        }
    };
    function varia() {
        return VARIA[S.motivo] || {};
    }
    function nomeDoc() {
        return varia().doc || 'atestado';
    }
    function diasAplica() {
        return !naoAplica('dias') && S.motivo !== 'internacao';
    }
    function naoAplica(chave) {
        var m = varia().na;
        return m && m[chave] ? m[chave] : '';
    }

    function perguntas() {
        var v = varia(),
            p = v.p || {};
        return DADOS.map(function (d) {
            var o = p[d[0]];
            return o
                ? [d[0], o[0], o[1] || '', o[2]]
                : [d[0], d[1].replace(/^O atestado/, 'O ' + nomeDoc()), d[2], d[3]];
        }).concat(v.extras || []);
    }

    function $(t, c, x) {
        var e = document.createElement(t);
        if (c) e.className = c;
        if (x != null) e.textContent = x;
        return e;
    }
    function ic(n) {
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('class', 'ic ic--sm');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        u.setAttribute('href', '#i-' + n);
        s.appendChild(u);
        return s;
    }
    function btn(txt, icone, fn, cls) {
        var b = $('button', cls || 'btn btn--outline');
        b.type = 'button';
        if (icone) b.appendChild(ic(icone));
        b.appendChild($('span', null, txt));
        b.addEventListener('click', fn);
        return b;
    }
    function p2(n) {
        return (n < 10 ? '0' : '') + n;
    }
    function deIso(v) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
        return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null;
    }
    function br(d) {
        return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
    }
    function iso(d) {
        return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
    }
    function dh(dIso, h) {
        var d = deIso(dIso),
            m = /^(\d{2}):(\d{2})$/.exec(h || '');
        if (!d || !m) return null;
        d.setHours(+m[1], +m[2], 0, 0);
        return d;
    }
    function brh(d) {
        return br(d) + ' às ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
    }
    function somaDias(d, n) {
        var x = new Date(d.getTime());
        x.setDate(x.getDate() + n);
        return x;
    }
    function difDias(a, b) {
        return Math.round((a - b) / 86400000);
    }
    function plural(n, s, p) {
        return n + ' ' + (n === 1 ? s : p);
    }
    function lista(a) {
        return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
    }

    var S, hist, etapa;
    function zerar() {
        if (S && S.arqs)
            S.arqs.forEach(function (a) {
                if (a.url) URL.revokeObjectURL(a.url);
            });
        S = {
            arqs: [],
            pax: null,
            par: null,
            dados: {},
            atDate: '',
            voo: '',
            hvoo: '',
            contato: iso(new Date()),
            hcont: p2(new Date().getHours()) + ':' + p2(new Date().getMinutes()),
            dias: '',
            alta: '',
            semAlta: false,
            flags: {},
            motivo: ''
        };
        hist = [];
        etapa = 'arq';
    }
    zerar();
    var ROTULOS = {
        arq: 'Atestado',
        pax: 'Paciente',
        par: 'Paciente',
        tipo: 'Motivo',
        dados: 'Dados do atestado',
        voo: 'Datas',
        res: 'Resultado'
    };
    var ORDEM = ['arq', 'pax', 'tipo', 'dados', 'voo', 'res'];

    function ir(e) {
        hist.push(etapa);
        etapa = e;
        desenhar();
    }
    function voltar() {
        if (hist.length) {
            etapa = hist.pop();
            desenhar();
        }
    }

    function resultado() {
        var r = { motivos: [], docs: [], info: [] };
        if (S.pax === 'nao') {
            if (S.par === 'nenhum') {
                r.tipo = 'negado';
                r.titulo = 'Atestado não aceito';
                r.msg =
                    'Analisamos o documento apresentado e, infelizmente, ele não se enquadra nas condições previstas para esta solicitação. Seguem valendo as regras da sua tarifa.';
                r.motivos.push(
                    'São aceitos atestados apenas de parentes (pai, mãe, tio, tia, irmão, madrasta, padrasto, sogro, sogra, genro ou nora).'
                );
                return r;
            }
            r.docs.push(
                'Solicitar documentos que comprovem o parentesco entre o paciente e o passageiro (ex.: certidão de nascimento ou de casamento).'
            );
        }
        var faltam = perguntas().filter(function (d) {
            return !naoAplica(d[0]) && S.dados[d[0]] === false;
        });
        if (faltam.length) {
            r.tipo = 'negado';
            r.titulo = nomeDoc() === 'atestado' ? 'Atestado não validado' : 'Documento não validado';
            r.msg =
                'Identificamos que o documento apresentado está com alguns dados ausentes. Por favor, solicite à clínica ou ao médico que atualize as informações para que possamos dar continuidade à sua solicitação.';
            r.motivos.push(
                'O ' +
                    nomeDoc() +
                    ' não pode ser validado, pois ' +
                    lista(
                        faltam.map(function (d) {
                            return d[3];
                        })
                    ) +
                    '.'
            );
            r.faltam = faltam;
            r.docs = [];
            return r;
        }
        var voo = deIso(S.voo),
            contato = deIso(S.contato),
            atd = deIso(S.atDate),
            dias = parseInt(S.dias, 10);
        var graves = GRAVES.filter(function (g) {
            return S.motivo === g[0];
        });
        if (diasAplica() && isFinite(dias) && dias > AFAST_LONGO) graves.push(GRAVE_LONGO);
        if (graves.length) {
            r.tipo = 'grave';
            r.titulo = 'Exceção grave';
            r.graves = graves;
            r.motivos.push(
                'Caso enquadrado como exceção grave: ' +
                    lista(
                        graves.map(function (g) {
                            return g[2];
                        })
                    ) +
                    '.'
            );
            var dist = difDias(contato, voo),
                dentro = dist <= PRAZO_GRAVE_DEPOIS;
            var quando =
                dist === 0
                    ? 'é no mesmo dia do voo'
                    : 'ocorre ' + plural(Math.abs(dist), 'dia', 'dias') + (dist < 0 ? ' antes' : ' depois') + ' do voo';
            var atOk = true,
                msgAt = '',
                idadeMax = S.motivo === 'terminal' ? PRAZO_TERMINAL : S.motivo === 'gravidez' ? PRAZO_GRAVIDEZ : 0,
                infoOk = '';
            if (S.motivo === 'internacao') {
                /* o que vale é se o paciente estava internado no dia do voo: entrada até o voo e (sem alta ou alta a partir do voo) */
                var alta = S.semAlta ? null : deIso(S.alta);
                if (atd && difDias(atd, voo) > 0) {
                    atOk = false;
                    msgAt =
                        'A internação começou em ' +
                        br(atd) +
                        ', depois da data do voo (' +
                        br(voo) +
                        '). O paciente não estava internado no dia do voo.';
                } else if (alta && difDias(alta, voo) < 0) {
                    atOk = false;
                    msgAt =
                        'O paciente teve alta em ' +
                        br(alta) +
                        ', antes da data do voo (' +
                        br(voo) +
                        '). No dia do voo ele já não estava internado.';
                } else if (!alta) {
                    infoOk =
                        'Sem data de alta: o paciente segue hospitalizado e não pode viajar. Internação desde ' +
                        br(atd) +
                        '.';
                } else {
                    infoOk =
                        'Internação de ' +
                        br(atd) +
                        ' até a alta em ' +
                        br(alta) +
                        ': o paciente estava internado na data do voo (' +
                        br(voo) +
                        ').';
                }
            } else if (idadeMax) {
                var idade = difDias(contato, atd);
                if (idade > idadeMax) {
                    atOk = false;
                    msgAt =
                        'O ' +
                        nomeDoc() +
                        ' foi emitido em ' +
                        br(atd) +
                        ', ' +
                        plural(idade, 'dia', 'dias') +
                        ' antes do contato (' +
                        br(contato) +
                        '). Para ' +
                        (S.motivo === 'terminal' ? 'doença terminal' : 'gravidez de alto risco') +
                        ' o documento precisa ter sido emitido em até ' +
                        idadeMax +
                        ' dias antes da data do contato. Este está muito antigo e não pode ser aceito.';
                } else infoOk = 'Documento emitido ' + (idade <= 0 ? 'na data do contato ou depois' : 'há ' + plural(idade, 'dia', 'dias')) + ', dentro do limite de ' + idadeMax + ' dias.';
            } else {
                var distA = difDias(atd, voo);
                atOk = Math.abs(distA) <= JANELA_DIAS;
                if (!atOk)
                    msgAt =
                        'A data do atestado (' +
                        br(atd) +
                        ') deve coincidir com a data do voo (' +
                        br(voo) +
                        '), com no máximo ' +
                        JANELA_DIAS +
                        ' dias de diferença. Ela ' +
                        (distA < 0
                            ? 'é ' + plural(-distA, 'dia', 'dias') + ' anterior ao voo'
                            : 'é ' + plural(distA, 'dia', 'dias') + ' posterior ao voo') +
                        ', fora do limite.';
                else
                    infoOk =
                        'A data do atestado (' + br(atd) + ') está dentro de ' + JANELA_DIAS + ' dias antes ou depois do voo (' + br(voo) + ').';
            }
            if (!dentro || !atOk) {
                r.tipo = 'negado';
                r.titulo = 'Exceção grave rejeitada';
                r.motivos = [];
                r.msg =
                    'Analisamos o documento apresentado e, pelas datas informadas, não conseguimos dar continuidade à solicitação de exceção. Seguem valendo as regras da sua tarifa.';
                if (!atOk) r.motivos.push(msgAt);
                if (!dentro)
                    r.motivos.push(
                        'A exceção grave só pode ser solicitada até ' +
                            PRAZO_GRAVE_DEPOIS +
                            ' dias depois do voo (limite: ' +
                            br(somaDias(voo, PRAZO_GRAVE_DEPOIS)) +
                            '). O contato (' +
                            br(contato) +
                            ') ' +
                            quando +
                            ' (' +
                            br(voo) +
                            '), fora do prazo.'
                    );
                r.motivos.push('Por isso a exceção grave é rejeitada.');
                r.info.push(
                    'Documento enquadrado como ' +
                        lista(
                            graves.map(function (g) {
                                return g[2];
                            })
                        ) +
                        ', mas fora das regras de data. Seguem valendo as regras normais da tarifa.'
                );
                return r;
            }
            var limite30 = somaDias(voo, PRAZO_GRAVE_DEPOIS);
            r.reembolso = 'Reembolso integral, solicitado em até ' + PRAZO_GRAVE_DEPOIS + ' dias após o voo (até ' + br(limite30) + ').';
            var ini = somaDias(voo, -JANELA_DIAS),
                fim = somaDias(voo, JANELA_DIAS);
            r.janela = true;
            r.remarcacao =
                'Remarcação sem custo (sem multa e sem diferença tarifária), desde que a nova passagem seja entre ' +
                br(ini) +
                ' e ' +
                br(fim) +
                ' (' +
                JANELA_DIAS +
                ' dias antes ou depois da data do voo). Fora desse período: sem multa, mas pagando a diferença tarifária, desde que a remarcação seja feita em até ' +
                PRAZO_GRAVE_DEPOIS +
                ' dias após o voo (até ' +
                br(limite30) +
                ').';
            if (infoOk) r.motivos.push(infoOk);
            r.motivos.push(
                'O contato (' + br(contato) + ') ' + quando + ' (' + br(voo) + '), dentro do prazo de ' + PRAZO_GRAVE_DEPOIS + ' dias após o voo.'
            );
        } else {
            if (atd && voo) {
                var fimAt = !naoAplica('dias') && isFinite(dias) && dias >= 1 ? somaDias(atd, dias - 1) : atd,
                    distAt = difDias(atd, voo);
                var cobre = distAt <= 0 && difDias(fimAt, voo) >= 0;
                if (!cobre) {
                    r.tipo = 'negado';
                    r.titulo = 'Sem direito à exceção';
                    r.msg =
                        'Analisamos o documento apresentado e as datas dele não são compatíveis com a data do voo, por isso não conseguimos dar continuidade à solicitação. Seguem valendo as regras da sua tarifa.';
                    r.motivos.push(
                        distAt > 0
                            ? 'A data do atestado (' +
                                  br(atd) +
                                  ') é posterior ao voo (' +
                                  br(voo) +
                                  '). O atestado precisa ser anterior ou do mesmo dia do voo.'
                            : 'O atestado (' +
                                  br(atd) +
                                  (fimAt.getTime() !== atd.getTime()
                                      ? ', com ' + plural(dias, 'dia', 'dias') + ' de afastamento, até ' + br(fimAt)
                                      : '') +
                                  ') não cobre a data do voo (' +
                                  br(voo) +
                                  '). A data do atestado somada aos dias de afastamento precisa coincidir com a data do voo ou ultrapassá-la, nunca ficar distante.'
                    );
                    r.info.push(
                        'Atestado válido, mas fora do período do voo. Seguem valendo as regras normais da tarifa.'
                    );
                    return r;
                }
            }
            var vooDh = dh(S.voo, S.hvoo),
                contDh = dh(S.contato, S.hcont);
            if (vooDh && contDh) {
                var limite = new Date(vooDh.getTime() - PRAZO_GERAL_H * 3600000);
                if (contDh > limite) {
                    r.tipo = 'negado';
                    r.titulo = 'Sem direito à exceção';
                    r.msg =
                        'O prazo para solicitar esta exceção já foi encerrado, por isso não conseguimos dar continuidade à solicitação. Seguem valendo as regras da sua tarifa.';
                    r.motivos.push(
                        'A exceção geral só pode ser solicitada até ' +
                            PRAZO_GERAL_H +
                            ' horas antes do voo (limite: ' +
                            brh(limite) +
                            '). O contato foi em ' +
                            brh(contDh) +
                            ', fora do prazo. Fora desse prazo, o passageiro não tem direito a nenhuma exceção pela LATAM.'
                    );
                    r.info.push(
                        'Atestado válido, mas solicitado fora do prazo. Seguem valendo as regras normais da tarifa.'
                    );
                    return r;
                }
                r.info.push(
                    'Solicitação dentro do prazo: contato em ' + brh(contDh) + ' (limite: ' + brh(limite) + ').'
                );
            }
            r.tipo = 'geral';
            r.titulo = 'Exceção geral';
            r.motivos.push(
                'Atestado válido, mas sem risco que se enquadre na exceção grave (doença terminal, falecimento, internação, nascimento de bebê, gravidez de alto risco ou afastamento superior a ' +
                    AFAST_LONGO +
                    ' dias).'
            );
            r.reembolso = 'Reembolso de acordo com as regras da tarifa.';
            r.remarcacao = 'Remarcação sem multa, com eventual diferença tarifária.';
        }
        return r;
    }

    function canvasResultado(r) {
        var W = 900,
            P = 34,
            cor = { grave: ['#fee2e2', '#7f1d1d'], geral: ['#dcfce7', '#14532d'], negado: ['#e2e8f0', '#1e293b'] }[
                r.tipo
            ] || ['#e2e8f0', '#1e293b'];
        var F = 'Figtree, "Segoe UI", Arial, sans-serif',
            cv = document.createElement('canvas'),
            cx = cv.getContext('2d');
        function quebrar(t, larg, fonte) {
            cx.font = fonte;
            var pal = String(t).split(/\s+/),
                ls = [],
                l = '';
            pal.forEach(function (w) {
                var x = l ? l + ' ' + w : w;
                if (cx.measureText(x).width > larg && l) {
                    ls.push(l);
                    l = w;
                } else l = x;
            });
            if (l) ls.push(l);
            return ls;
        }
        var blocos = [];
        if (r.reembolso) blocos.push(['Reembolso', [r.reembolso]]);
        if (r.remarcacao) blocos.push(['Remarcação', [r.remarcacao]]);
        blocos.push([r.tipo === 'negado' ? 'Motivo da negativa' : 'Por quê', r.motivos.slice()]);
        if (r.docs.length) blocos.push(['Documentos a solicitar', r.docs.slice()]);
        if (r.info.length) blocos.push(['Observação', r.info.slice()]);
        if (r.tipo === 'negado' && r.msg) blocos.push(['Mensagem para o passageiro', [r.msg]]);
        var LH = 24,
            y = 0,
            desenho = [];
        y = P + 96 + 22;
        blocos.forEach(function (b) {
            var ls = [];
            b[1].forEach(function (t, i) {
                quebrar(t, W - 2 * P - 8, '500 17px ' + F).forEach(function (l, k) {
                    ls.push([l, k === 0 && b[1].length > 1 && i > 0 ? 6 : 0]);
                });
            });
            desenho.push([b[0], ls, y]);
            y +=
                30 +
                ls.length * LH +
                ls.reduce(function (a, z) {
                    return a + z[1];
                }, 0) +
                22;
        });
        var H = y + 48;
        cv.width = W;
        cv.height = H;
        cx = cv.getContext('2d');
        cx.fillStyle = '#ffffff';
        cx.fillRect(0, 0, W, H);
        cx.fillStyle = '#f6f5fb';
        cx.fillRect(0, 0, W, H);
        cx.fillStyle = cor[0];
        cx.beginPath();
        cx.roundRect ? cx.roundRect(P, P, W - 2 * P, 96, 18) : cx.rect(P, P, W - 2 * P, 96);
        cx.fill();
        cx.fillStyle = cor[1];
        cx.font = '700 15px ' + F;
        cx.textBaseline = 'alphabetic';
        cx.fillText('VALIDAÇÃO DE ATESTADO — RESULTADO', P + 24, P + 36);
        cx.font = '800 32px ' + F;
        cx.fillText(r.titulo, P + 24, P + 76);
        desenho.forEach(function (d) {
            var yy = d[2];
            cx.fillStyle = '#4338ca';
            cx.font = '800 16px ' + F;
            cx.fillText(d[0].toUpperCase(), P + 4, yy + 4);
            yy += 34;
            cx.fillStyle = '#1f2937';
            cx.font = '500 17px ' + F;
            d[1].forEach(function (l) {
                yy += l[1];
                cx.fillText(l[0], P + 4, yy);
                yy += LH;
            });
        });
        cx.fillStyle = '#6b7280';
        cx.font = '600 14px ' + F;
        cx.fillText('Portal Suporte Lua · spl-latam.vercel.app/#atestados', P + 4, H - 22);
        return cv;
    }
    var LINK_VALIDADOR = 'https://spl-latam.vercel.app/#atestados';
    function baixarImagem(r) {
        var cv = canvasResultado(r);
        return new Promise(function (ok) {
            cv.toBlob(function (b) {
                if (!b) return ok(false);
                var a = document.createElement('a'),
                    u = URL.createObjectURL(b);
                a.href = u;
                a.download = 'validacao-atestado-' + new Date().toISOString().slice(0, 10) + '.png';
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(function () {
                    URL.revokeObjectURL(u);
                }, 4000);
                ok(true);
            }, 'image/png');
        });
    }
    function mensagemAgente(r) {
        var L = ['Olá, pessoal! Segue o resultado de uma validação de atestado: ' + r.titulo + '.'];
        if (r.reembolso) L.push('Reembolso: ' + r.reembolso.replace(/\.$/, '') + '.');
        if (r.remarcacao) L.push('Remarcação: ' + r.remarcacao);
        L.push(
            'Na imagem tem o passo a passo completo. Nos próximos casos, usem o validador de atestados do portal: ' +
                LINK_VALIDADOR
        );
        return L.join('\n');
    }
    function resumoTexto(r) {
        var L = ['VALIDAÇÃO DE ATESTADO — ' + r.titulo.toUpperCase()];
        L.push(
            'Atestado do passageiro: ' +
                (S.pax === 'sim'
                    ? 'sim'
                    : 'não (parentesco: ' +
                      (S.par === 'nenhum'
                          ? 'não se aplica'
                          : (PARENTES.filter(function (p) {
                                return p[0] === S.par;
                            })[0] || [0, S.par])[1]) +
                      ')')
        );
        if (r.tipo !== 'negado' || r.faltam) {
            L.push('Dados do atestado: ' + (r.faltam ? 'incompletos' : 'completos'));
        }
        if (r.tipo !== 'negado') {
            L.push(
                'Motivo: ' +
                    (r.graves && r.graves.length
                        ? lista(
                              r.graves.map(function (g) {
                                  return g[2];
                              })
                          )
                        : 'nenhum dos casos graves') +
                    ' | Data do atestado: ' +
                    br(deIso(S.atDate)) +
                    ' | Voo: ' +
                    br(deIso(S.voo)) +
                    (S.hvoo ? ' ' + S.hvoo : '') +
                    ' | Contato: ' +
                    br(deIso(S.contato)) +
                    (S.hcont ? ' ' + S.hcont : '') +
                    ' ' +
                    (S.motivo === 'internacao'
                        ? '| ' + (S.semAlta || !S.alta ? 'Sem data de alta (segue internado)' : 'Alta: ' + br(deIso(S.alta)))
                        : naoAplica('dias')
                          ? ''
                          : '| Afastamento: ' + plural(parseInt(S.dias, 10), 'dia', 'dias'))
            );
        }
        r.motivos.forEach(function (m) {
            L.push(m);
        });
        if (r.reembolso) L.push('Reembolso: ' + r.reembolso.replace(/\.$/, '') + '.');
        if (r.remarcacao) L.push('Remarcação: ' + r.remarcacao);
        r.docs.forEach(function (d) {
            L.push(d);
        });
        r.info.forEach(function (d) {
            L.push('Obs.: ' + d);
        });
        if (r.tipo === 'negado' && r.msg) L.push('Mensagem ao passageiro: ' + r.msg);
        return L.join('\n');
    }
    function copiar(t) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText)
                return navigator.clipboard.writeText(t).then(
                    function () {
                        return true;
                    },
                    function () {
                        return fb();
                    }
                );
        } catch (e) {}
        return Promise.resolve(fb());
        function fb() {
            try {
                var ta = document.createElement('textarea');
                ta.value = t;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                var ok = document.execCommand('copy');
                document.body.removeChild(ta);
                return ok;
            } catch (e) {
                return false;
            }
        }
    }

    function sn(valor, aoEscolher, rotSim, rotNao) {
        var g = $('div', 'at-sn');
        g.setAttribute('role', 'group');
        [
            ['sim', rotSim || 'Sim', 'check'],
            ['nao', rotNao || 'Não', 'x']
        ].forEach(function (o) {
            var b = $('button', 'at-sn-b at-sn-b--' + o[0]);
            b.type = 'button';
            b.setAttribute('aria-pressed', String(valor === o[0]));
            b.appendChild(ic(o[2]));
            b.appendChild($('span', null, o[1]));
            b.addEventListener('click', function () {
                aoEscolher(o[0]);
            });
            g.appendChild(b);
        });
        return g;
    }
    function cabecalho(card) {
        var i = ORDEM.indexOf(etapa === 'par' ? 'pax' : etapa),
            nav = $('ol', 'at-passos');
        nav.setAttribute('aria-label', 'Etapas');
        ORDEM.forEach(function (e, n) {
            var li = $('li', 'at-passo' + (n < i ? ' is-ok' : n === i ? ' is-atual' : ''));
            li.appendChild($('span', 'at-passo-n', String(n + 1)));
            li.appendChild($('span', 'at-passo-t', ROTULOS[e]));
            if (n === i) li.setAttribute('aria-current', 'step');
            nav.appendChild(li);
        });
        card.appendChild(nav);
    }
    function rodape(card, proximo) {
        var f = $('div', 'at-rodape');
        if (hist.length) f.appendChild(btn('Voltar', 'chevron-left', voltar, 'btn btn--ghost'));
        f.appendChild(
            btn(
                'Recomeçar',
                'rotate-ccw',
                function () {
                    zerar();
                    desenhar();
                },
                'btn btn--ghost'
            )
        );
        if (proximo) {
            var b = btn(proximo.txt, 'chevron-right', proximo.fn, 'btn btn--primary');
            b.disabled = !!proximo.off;
            f.appendChild(b);
        }
        card.appendChild(f);
    }
    function pergunta(card, num, txt, apoio) {
        var h = $('h3', 'at-perg');
        if (num) h.appendChild($('span', 'at-perg-n', num));
        h.appendChild($('span', null, txt));
        card.appendChild(h);
        if (apoio) card.appendChild($('p', 'at-apoio', apoio));
    }

    var TESS_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    var PDFJS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
        PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    var carregados = {};
    function script(url) {
        if (carregados[url]) return carregados[url];
        return (carregados[url] = new Promise(function (ok, no) {
            var e = document.createElement('script');
            e.src = url;
            e.async = true;
            e.onload = ok;
            e.onerror = function () {
                delete carregados[url];
                no(new Error('script'));
            };
            document.head.appendChild(e);
        }));
    }
    function paraCanvas(img, w, h) {
        var m = 2200,
            f = Math.min(1, m / Math.max(w, h)),
            c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * f));
        c.height = Math.max(1, Math.round(h * f));
        var x = c.getContext('2d', { willReadFrequently: true });
        x.fillStyle = '#fff';
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0, c.width, c.height);

        try {
            var d = x.getImageData(0, 0, c.width, c.height),
                a = d.data,
                lo = 255,
                hi = 0,
                i,
                g;
            for (i = 0; i < a.length; i += 4) {
                g = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) | 0;
                a[i] = a[i + 1] = a[i + 2] = g;
                if (g < lo) lo = g;
                if (g > hi) hi = g;
            }
            var span = Math.max(1, hi - lo);
            for (i = 0; i < a.length; i += 4) {
                g = (((a[i] - lo) * 255) / span) | 0;
                a[i] = a[i + 1] = a[i + 2] = g;
            }
            x.putImageData(d, 0, 0);
        } catch (e) {}
        return c;
    }
    async function imagemCanvas(file) {
        var bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () {
            return createImageBitmap(file);
        });
        var c = paraCanvas(bmp, bmp.width, bmp.height);
        if (bmp.close) bmp.close();
        return c;
    }

    async function pdfPartes(file) {
        await script(PDFJS_URL);
        var lib = window.pdfjsLib;
        lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        var doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise,
            textos = [],
            telas = [];
        for (var n = 1; n <= Math.min(doc.numPages, 3); n++) {
            var pg = await doc.getPage(n),
                tc = await pg.getTextContent(),
                t = tc.items
                    .map(function (i) {
                        return i.str;
                    })
                    .join(' ');
            if (t.replace(/\s/g, '').length > 40) textos.push(t);
            else {
                var vp = pg.getViewport({ scale: 2 }),
                    cv = document.createElement('canvas');
                cv.width = vp.width;
                cv.height = vp.height;
                await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
                telas.push(paraCanvas(cv, cv.width, cv.height));
            }
        }
        return { textos: textos, telas: telas };
    }
    async function lerTudo(arqs, progresso) {
        var textos = [],
            telas = [];
        for (var i = 0; i < arqs.length && i < 4; i++) {
            var f = arqs[i].file;
            if (!f) continue;
            try {
                if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) {
                    var r = await pdfPartes(f);
                    textos = textos.concat(r.textos);
                    telas = telas.concat(r.telas);
                } else if (/^image\/(png|jpe?g|webp)/i.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name))
                    telas.push(await imagemCanvas(f));
            } catch (e) {
                console.debug('[atestados] arquivo', e);
            }
        }
        telas = telas.slice(0, 4);
        if (telas.length) {
            try {
                await script(TESS_URL);
                var w = await window.Tesseract.createWorker('por', 1, {
                    logger: function (m) {
                        if (m && m.status === 'recognizing text' && progresso) progresso(m.progress || 0);
                    }
                });
                for (var k = 0; k < telas.length; k++) {
                    var o = await w.recognize(telas[k]);
                    textos.push(o.data.text || '');
                    if (progresso) progresso(1);
                }
                await w.terminate();
            } catch (e) {
                console.debug('[atestados] ocr', e);
            }
        }
        return textos.join('\n');
    }
    var MESES_N = {
        janeiro: 1,
        fevereiro: 2,
        marco: 3,
        abril: 4,
        maio: 5,
        junho: 6,
        julho: 7,
        agosto: 8,
        setembro: 9,
        outubro: 10,
        novembro: 11,
        dezembro: 12
    };
    var NUMS = {
        um: 1,
        uma: 1,
        dois: 2,
        duas: 2,
        tres: 3,
        quatro: 4,
        cinco: 5,
        seis: 6,
        sete: 7,
        oito: 8,
        nove: 9,
        dez: 10,
        quinze: 15,
        vinte: 20,
        trinta: 30
    };
    function cpfOk(v) {
        var d = String(v).replace(/\D/g, '');
        if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
        for (var t = 9; t < 11; t++) {
            var sm = 0;
            for (var i = 0; i < t; i++) sm += +d[i] * (t + 1 - i);
            if (((sm * 10) % 11) % 10 !== +d[t]) return false;
        }
        return true;
    }
    function semAcento(t) {
        return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    }
    function datasDoTexto(tn) {
        var l = [],
            m,
            re = /\b(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4}|\d{2})\b/g;
        function add(d, mo, a, idx) {
            a = +a;
            if (a < 100) a += 2000;
            d = +d;
            mo = +mo;
            if (mo < 1 || mo > 12 || d < 1 || d > 31 || a < 2000 || a > 2100) return;
            l.push({ iso: a + '-' + p2(mo) + '-' + p2(d), i: idx });
        }
        while ((m = re.exec(tn))) add(m[1], m[2], m[3], m.index);
        var re2 = /\b(\d{1,2})\s+de\s+([a-z]+)\s+(?:de\s+)?(\d{4})\b/g;
        while ((m = re2.exec(tn))) if (MESES_N[m[2]]) add(m[1], MESES_N[m[2]], m[3], m.index);
        return l.sort(function (a, b) {
            return a.i - b.i;
        });
    }
    function nomeApos(t, re) {
        var m = re.exec(t);
        if (!m) return '';
        var n = m[1].trim().replace(/\s+/g, ' ');
        return n.split(' ').length >= 2 ? n : '';
    }
    function extrair(texto) {
        var t = String(texto || '').replace(/[ \t]+/g, ' '),
            tn = semAcento(t),
            r = { dados: {}, flags: {} },
            m;
        if (tn.replace(/\s/g, '').length < 20) return r;
        var NOME = "([A-ZÀ-Ý][A-Za-zÀ-ÿ'’]+(?:\\s+(?:d[aeo]s?\\s+)?[A-ZÀ-Ý][A-Za-zÀ-ÿ'’]+){1,5})";

        if (
            /@[a-z0-9.-]+\.[a-z]{2,}/.test(tn) ||
            /\(\s*\d{2}\s*\)\s*\d{4,5}\s*-?\s*\d{4}/.test(tn) ||
            /(tel|fone|cel|whats\w*|contato)[^a-z0-9]{0,6}\+?\d[\d\s().-]{7,}/.test(tn) ||
            /\b(rua|av\.|avenida|alameda|travessa|rodovia|praca)\s+\S+/.test(tn) ||
            /\bcep[^0-9]{0,3}\d{5}/.test(tn)
        )
            r.dados.contato = true;
        if (/crm[^0-9a-z]{0,8}(?:[a-z]{2}[^0-9]{0,6})?\d{3,}/.test(tn) || /crm.{0,18}\d{3,}/.test(tn))
            r.dados.crm = true;
        var cpf = (t.match(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g) || []).filter(cpfOk)[0];
        if (cpf || /\b(rg|identidade|cnh|passaporte|documento)\b[^0-9a-z]{0,8}[0-9a-z][0-9a-z.\-]{4,}/.test(tn))
            r.dados.doc = true;
        if (nomeApos(t, new RegExp('(?:Dr\\.?|Dra\\.?|Doutor|Doutora|M[ée]dic[oa]\\s*:?)\\s+' + NOME)))
            r.dados.med = true;
        if (nomeApos(t, new RegExp('(?:Paciente|Sr\\.?a?|Atesto que|Nome)\\s*[:\\-]?\\s+' + NOME))) r.dados.pac = true;
        if (
            /assinad[oa] digitalmente|assinatura (digital|eletronica)|icp-?brasil|carimbo|certificado digital|documento assinado/.test(
                tn
            )
        )
            r.dados.carimbo = true;
        if (
            /(devido|motivo|diagnostico|acometid|em razao|por conta|quadro de|tratamento|cirurgia|consulta|doenca|sindrome|patologia|necessita de)/.test(
                tn
            )
        )
            r.dados.motivo = true;
        if (/\bcid\b[^a-z0-9]{0,10}(?:10)?[^a-z0-9]{0,10}[a-z]\s?\d{2}/.test(tn)) r.dados.cid = true;

        var ds = datasDoTexto(tn),
            emi = null,
            ini = null;
        ds.forEach(function (d) {
            var antes = tn.slice(Math.max(0, d.i - 45), d.i);
            if (!emi && /(emiss|emitid|expedi|data\s*:?\s*$|data do atestado)/.test(antes)) emi = d;
            if (!ini && /(a partir|inicio|afastamento|afastad[oa]|de\s*$)/.test(antes)) ini = d;
        });
        if (!emi && ds.length) {
            var ult = ds[ds.length - 1];
            if (!ini || ult.i > ini.i) emi = ult;
        }
        if (emi) {
            r.dados.emissao = true;
            r.atDate = emi.iso;
        }
        if (ini) {
            r.dados.inicio = true;
            if (!r.atDate) r.atDate = ini.iso;
        }
        var dm = /\b(\d{1,3})\s*(?:\([^)]*\)\s*)?dias?\b/.exec(tn),
            dnum = dm ? +dm[1] : 0;
        if (!dnum) {
            var w = /\b(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|quinze|vinte|trinta)\s+dias?\b/.exec(
                tn
            );
            if (w) dnum = NUMS[w[1]];
        }
        if (dnum >= 1 && dnum <= 365) r.dias = dnum;

        if (/(internac|internad|hospitaliz)/.test(tn)) r.flags.internacao = true;
        if (/(obito|falecimento|faleceu)/.test(tn)) r.flags.obito = true;
        if (
            /(gravidez|gestacao|gestante)[^.]{0,40}(alto risco|de risco)|alto risco[^.]{0,40}(gravidez|gestacao)/.test(
                tn
            )
        )
            r.flags.gravidez = true;
        if (/(nascimento|parto\b|recem-?nascid|licenca[- ]maternidade|licenca[- ]paternidade)/.test(tn))
            r.flags.bebe = true;
        if (/(doenca terminal|fase terminal|cuidados paliativos|estagio terminal)/.test(tn)) r.flags.terminal = true;
        return r;
    }
    function aplicarLeitura(r) {
        Object.keys(r.dados).forEach(function (k) {
            if (typeof S.dados[k] !== 'boolean') S.dados[k] = true;
        });
        var fl = Object.keys(r.flags);
        if (fl.length === 1 && !S.motivo) S.motivo = fl[0];
        if (r.atDate && !S.atDate) S.atDate = r.atDate;
        if (r.dias && !S.dias) S.dias = String(r.dias);
    }

    window.PortalOCR = {
        script: script,
        paraCanvas: paraCanvas,
        imagemCanvas: imagemCanvas,
        TESS_URL: TESS_URL,
        PDFJS_URL: PDFJS_URL,
        PDFJS_WORKER: PDFJS_WORKER
    };
    window.__atestadosExtrair = extrair;
    window.__atestadosResultado = function (est) {
        var antes = S;
        S = Object.assign({ dados: {}, par: null, pax: 'sim', hvoo: '', hcont: '', dias: '', alta: '', semAlta: false }, est);
        try {
            return resultado();
        } finally {
            S = antes;
        }
    };
    var MAX_MB = 10,
        TIPOS = /^(image\/(png|jpe?g|webp|heic|heif)|application\/pdf)$/i;
    function telaArq(card) {
        pergunta(
            card,
            '',
            'Envie o atestado',
            'Anexe o arquivo do atestado (foto ou PDF). Você pode enviar mais de um arquivo.'
        );
        var area = $('div', 'at-up'),
            id = 'atArq',
            l = $('label', 'at-up-b');
        l.htmlFor = id;
        l.appendChild(ic('plus'));
        l.appendChild($('span', null, 'Escolher arquivos'));
        var inp = $('input');
        inp.type = 'file';
        inp.id = id;
        inp.multiple = true;
        inp.accept = 'image/*,application/pdf,.pdf';
        inp.className = 'sr-only';
        var erro = $('p', 'at-erro');
        erro.setAttribute('role', 'alert');
        var lista = $('ul', 'at-arqs');
        function desenharLista() {
            lista.textContent = '';
            S.arqs.forEach(function (a, n) {
                var li = $('li', 'at-arq');
                if (a.url && /^image\//.test(a.tipo)) {
                    var im = $('img');
                    im.src = a.url;
                    im.alt = '';
                    li.appendChild(im);
                } else {
                    var d = $('span', 'at-arq-ico');
                    d.appendChild(ic('file-text'));
                    li.appendChild(d);
                }
                var t = $('span', 'at-arq-n', a.nome);
                li.appendChild(t);
                li.appendChild(
                    $(
                        'small',
                        null,
                        a.tam / 1048576 < 0.1
                            ? Math.max(1, Math.round(a.tam / 1024)) + ' KB'
                            : (a.tam / 1048576).toFixed(1) + ' MB'
                    )
                );
                var x = $('button', 'ger-ico-btn');
                x.type = 'button';
                x.title = 'Remover arquivo';
                x.setAttribute('aria-label', 'Remover ' + a.nome);
                x.appendChild(ic('x'));
                x.addEventListener('click', function () {
                    if (a.url) URL.revokeObjectURL(a.url);
                    S.arqs.splice(n, 1);
                    desenharLista();
                    atualizarBt();
                });
                li.appendChild(x);
                lista.appendChild(li);
            });
        }
        var bProx;
        function atualizarBt() {
            if (bProx) bProx.disabled = !S.arqs.length;
        }
        inp.addEventListener('change', function () {
            var msgs = [];
            [].slice.call(inp.files).forEach(function (f) {
                if (!(TIPOS.test(f.type) || /\.(pdf|png|jpe?g|webp|heic|heif)$/i.test(f.name)))
                    return msgs.push(f.name + ': use foto (JPG, PNG) ou PDF.');
                if (f.size > MAX_MB * 1048576) return msgs.push(f.name + ': passa de ' + MAX_MB + ' MB.');
                if (S.arqs.length >= 6) return msgs.push('Limite de 6 arquivos.');
                S.arqs.push({
                    file: f,
                    nome: f.name,
                    tipo: f.type || '',
                    tam: f.size,
                    url: /^image\//.test(f.type) ? URL.createObjectURL(f) : ''
                });
            });
            inp.value = '';
            erro.textContent = msgs.join(' ');
            desenharLista();
            atualizarBt();
        });
        area.appendChild(l);
        area.appendChild(inp);
        card.appendChild(area);
        card.appendChild(erro);
        card.appendChild(lista);
        var estado = $('p', 'at-lendo');
        estado.setAttribute('role', 'status');
        card.appendChild(estado);
        rodape(card, {
            txt: 'Continuar',
            off: !S.arqs.length,
            fn: async function () {
                var chave = S.arqs
                    .map(function (a) {
                        return a.nome + a.tam;
                    })
                    .join('|');
                if (S.lido === chave) return ir('pax');
                bProx.disabled = true;
                inp.disabled = true;
                var sp = bProx.querySelector('span');
                sp.textContent = 'Lendo…';
                estado.textContent = 'Lendo os arquivos…';
                try {
                    var tx = await lerTudo(S.arqs, function (p) {
                        estado.textContent = 'Lendo os arquivos… ' + Math.round(p * 100) + '%';
                    });
                    aplicarLeitura(extrair(tx));
                } catch (e) {
                    console.debug('[atestados] leitura', e);
                }
                S.lido = chave;
                ir('pax');
            }
        });
        bProx = card.querySelector('.at-rodape .btn--primary');
        desenharLista();
    }
    function telaPax(card) {
        pergunta(
            card,
            '1',
            'O atestado é do próprio passageiro?',
            'Confira o nome do paciente no atestado e compare com o nome do passageiro da reserva.'
        );
        card.appendChild(
            sn(
                S.pax,
                function (v) {
                    S.pax = v;
                    if (v === 'sim') {
                        S.par = null;
                        ir('tipo');
                    } else ir('par');
                },
                'Sim, é do passageiro',
                'Não, é de outra pessoa'
            )
        );
        rodape(card);
    }
    function telaPar(card) {
        pergunta(
            card,
            '1.1',
            'Qual é o grau de parentesco entre o paciente e o passageiro?',
            'Só são aceitos atestados de parentes da lista abaixo.'
        );
        var g = $('div', 'at-par');
        PARENTES.forEach(function (p) {
            var b = $('button', 'at-chip', p[0]);
            b.type = 'button';
            b.setAttribute('aria-pressed', String(S.par === p[0]));
            b.addEventListener('click', function () {
                S.par = p[0];
                ir('tipo');
            });
            g.appendChild(b);
        });
        var n = $('button', 'at-chip at-chip--nao', 'Outro parentesco / não se aplica');
        n.type = 'button';
        n.setAttribute('aria-pressed', String(S.par === 'nenhum'));
        n.addEventListener('click', function () {
            S.par = 'nenhum';
            ir('tipo');
        });
        g.appendChild(n);
        card.appendChild(g);
        rodape(card);
    }
    function telaDados(card) {
        pergunta(
            card,
            '3',
            S.motivo && varia().nome
                ? 'O documento (' + varia().nome + ') traz todos os dados abaixo?'
                : 'O atestado traz todos os dados abaixo?',
            'Responda cada item olhando o documento.'
        );
        if (S.pax === 'nao' && S.par && S.par !== 'nenhum') {
            var av = $('p', 'at-aviso');
            av.appendChild(ic('info'));
            av.appendChild(
                $(
                    'span',
                    null,
                    'Como o atestado é de um parente, será preciso pedir também os documentos que comprovem o parentesco.'
                )
            );
            card.appendChild(av);
        }
        var ul = $('div', 'at-itens');
        perguntas().forEach(function (d, n) {
            var li = $('div', 'at-item'),
                tx = $('div', 'at-item-tx');
            tx.appendChild($('span', 'at-item-n', '3.' + (n + 1)));
            tx.appendChild($('span', null, d[1]));
            if (d[2]) tx.appendChild($('small', null, d[2]));
            li.appendChild(tx);
            var na = naoAplica(d[0]);
            if (na) {
                li.className += ' at-item--na';
                li.appendChild($('span', 'at-na', 'N/A'));
                tx.appendChild($('small', null, na));
            } else
                li.appendChild(
                    sn(S.dados[d[0]] === true ? 'sim' : S.dados[d[0]] === false ? 'nao' : null, function (v) {
                        S.dados[d[0]] = v === 'sim';
                        desenhar();
                    })
                );
            ul.appendChild(li);
        });
        card.appendChild(ul);
        var resp = perguntas().every(function (d) {
            return naoAplica(d[0]) || typeof S.dados[d[0]] === 'boolean';
        });
        rodape(card, {
            txt: 'Continuar',
            off: !resp,
            fn: function () {
                ir('voo');
            }
        });
    }
    function eGrave() {
        return !!S.motivo && S.motivo !== NENHUMA;
    }
    function telaVoo(card) {
        pergunta(
            card,
            '4',
            'Datas do atestado e do voo',
            eGrave()
                ? 'Para exceção grave só importam as datas. A data do contato é a de hoje; altere só se o contato foi em outro momento.'
                : 'A data e o horário do contato são os de agora; altere só se o contato foi em outro momento.'
        );
        var f = $('div', 'at-form');
        function campo(id, rot, tipo, chave, extra) {
            var g = $('div', 'at-campo'),
                l = $('label', null, rot);
            l.htmlFor = id;
            var i = $('input', 'login-input');
            i.id = id;
            i.type = tipo;
            i.value = S[chave] || '';
            if (extra)
                Object.keys(extra).forEach(function (k) {
                    i[k] = extra[k];
                });
            i.addEventListener('input', function () {
                S[chave] = i.value;
                validar();
            });
            g.appendChild(l);
            g.appendChild(i);
            f.appendChild(g);
            return i;
        }
        var diasNa = naoAplica('dias'),
            intern = S.motivo === 'internacao';
        campo('atDt', '4.1 ' + (varia().data || 'Qual é a data do atestado?'), 'date', 'atDate');
        campo('atVoo', '4.2 Qual é a data do voo?', 'date', 'voo');
        if (!eGrave()) campo('atHVoo', 'Horário do voo', 'time', 'hvoo');
        campo('atCont', 'Data do contato', 'date', 'contato');
        if (!eGrave()) campo('atHCont', 'Horário do contato', 'time', 'hcont');
        if (intern) {
            var inAlta = campo('atAlta', '4.3 Qual é a data da alta hospitalar?', 'date', 'alta');
            inAlta.disabled = !!S.semAlta;
            var gs = $('div', 'at-campo at-campo--na'),
                ls = $('label', 'at-check'),
                ck = $('input');
            ck.type = 'checkbox';
            ck.checked = !!S.semAlta;
            ck.addEventListener('change', function () {
                S.semAlta = ck.checked;
                if (ck.checked) {
                    S.alta = '';
                    inAlta.value = '';
                }
                inAlta.disabled = ck.checked;
                validar();
            });
            ls.appendChild(ck);
            ls.appendChild($('span', null, ' O documento não informa a alta (o paciente ainda está internado)'));
            gs.appendChild(ls);
            f.appendChild(gs);
        } else if (diasNa) {
            var g = $('div', 'at-campo at-campo--na');
            g.appendChild($('label', null, '4.3 ' + (varia().dias || 'Quantos dias de afastamento?')));
            g.appendChild($('span', 'at-na', 'N/A'));
            g.appendChild($('small', null, diasNa));
            f.appendChild(g);
        } else
            campo('atDias', '4.3 ' + (varia().dias || 'Quantos dias de afastamento?'), 'number', 'dias', {
                min: '1',
                max: '3650',
                step: '1',
                inputMode: 'numeric',
                placeholder: 'Ex.: 5'
            });
        card.appendChild(f);
        var erro = $('p', 'at-erro');
        erro.setAttribute('role', 'alert');
        card.appendChild(erro);
        var cont = {
            txt: 'Ver resultado',
            off: true,
            fn: function () {
                ir('res');
            }
        };
        rodape(card, cont);
        var bProx = card.querySelector('.at-rodape .btn--primary');
        function validar() {
            var a = deIso(S.atDate),
                v = deIso(S.voo),
                c = deIso(S.contato),
                d = parseInt(S.dias, 10),
                msg = '',
                hv = dh(S.voo, S.hvoo),
                hc = dh(S.contato, S.hcont);
            var okDias = diasNa || intern || (isFinite(d) && d >= 1),
                okHora = eGrave() || (!diasNa && isFinite(d) && d > AFAST_LONGO) || (hv && hc);
            if (intern && deIso(S.alta) && a && deIso(S.alta) < a) msg = 'A alta não pode ser anterior à data da internação.';
            else if (!diasNa && !intern && isFinite(d) && d < 1) msg = 'Informe pelo menos 1 dia de afastamento.';
            bProx.disabled = !(a && v && c && okHora && okDias && (!intern || S.semAlta || deIso(S.alta)) && !msg);
            erro.textContent = msg;
        }
        validar();
    }
    function telaTipo(card) {
        pergunta(
            card,
            '2',
            'Qual é o motivo do afastamento?',
            'Escolha apenas uma opção, a que o atestado comprova. Se não for nenhuma delas, escolha “Nenhuma das informadas”.'
        );
        var g = $('div', 'at-par');
        GRAVES.concat([[NENHUMA, 'Nenhuma das informadas']]).forEach(function (o) {
            var b = $('button', 'at-chip' + (o[0] === NENHUMA ? ' at-chip--nao' : ''), o[1]);
            b.type = 'button';
            b.setAttribute('aria-pressed', String(S.motivo === o[0]));
            b.addEventListener('click', function () {
                S.motivo = o[0];
                desenhar();
            });
            g.appendChild(b);
        });
        card.appendChild(g);
        rodape(card, {
            txt: 'Continuar',
            off: !S.motivo,
            fn: function () {
                ir('dados');
            }
        });
    }
    function telaRes(card) {
        var r = resultado();
        if (!S.contado) {
            S.contado = true;
            try {
                if (window.PortalUso && window.PortalUso.registrar) window.PortalUso.registrar('atestado');
            } catch (e) {}
        }
        var topo = $('div', 'at-res-topo at-res-topo--' + r.tipo);
        topo.appendChild(ic(r.tipo === 'negado' ? 'circle-x' : r.tipo === 'grave' ? 'shield-check' : 'circle-check'));
        var tt = $('div');
        tt.appendChild($('small', null, 'Resultado'));
        tt.appendChild($('strong', null, r.titulo));
        topo.appendChild(tt);
        card.appendChild(topo);
        var corpo = $('div', 'at-res-corpo');
        if (r.reembolso) {
            var a = $('div', 'at-res-bloco');
            a.appendChild($('h4', null, 'Reembolso'));
            a.appendChild($('p', null, r.reembolso));
            corpo.appendChild(a);
        }
        if (r.remarcacao) {
            var b = $('div', 'at-res-bloco');
            b.appendChild($('h4', null, 'Remarcação'));
            b.appendChild($('p', null, r.remarcacao));
            corpo.appendChild(b);
        }
        var msgCopia = null;
        if (r.tipo === 'negado' && r.msg) {
            var mb = $('div', 'at-res-bloco at-res-bloco--largo at-res-bloco--msg');
            mb.appendChild($('h4', null, 'Mensagem para o passageiro'));
            mb.appendChild($('p', 'at-res-msg', r.msg));
            var mst = $('span', 'at-copiado');
            mst.setAttribute('role', 'status');
            var mbt = btn(
                'Copiar mensagem',
                'copy',
                function () {
                    copiar(r.msg).then(function (ok) {
                        mst.textContent = ok ? 'Mensagem copiada!' : 'Não consegui copiar.';
                    });
                },
                'btn btn--outline btn--sm'
            );
            var mac = $('div', 'at-msg-acao');
            mac.appendChild(mbt);
            mac.appendChild(mst);
            mb.appendChild(mac);
            msgCopia = mb;
        }
        var c = $('div', 'at-res-bloco at-res-bloco--largo');
        c.appendChild($('h4', null, r.tipo === 'negado' ? 'Motivo da negativa' : 'Por quê'));
        if (r.faltam) c.appendChild($('p', null, 'O atestado não pode ser validado pelos motivos abaixo:'));
        else
            r.motivos.forEach(function (m) {
                c.appendChild($('p', null, m));
            });
        if (r.faltam) {
            var u = $('ul');
            r.faltam.forEach(function (d) {
                u.appendChild($('li', null, d[3].charAt(0).toUpperCase() + d[3].slice(1)));
            });
            c.appendChild(u);
        }
        corpo.appendChild(c);
        if (msgCopia) corpo.appendChild(msgCopia);
        if (r.docs.length) {
            var dd = $('div', 'at-res-bloco at-res-bloco--largo at-res-bloco--atencao');
            dd.appendChild($('h4', null, 'Documentos a solicitar'));
            r.docs.forEach(function (m) {
                dd.appendChild($('p', null, m));
            });
            corpo.appendChild(dd);
        }
        if (r.info.length) {
            var ii = $('div', 'at-res-bloco at-res-bloco--largo');
            ii.appendChild($('h4', null, 'Observação'));
            r.info.forEach(function (m) {
                ii.appendChild($('p', null, m));
            });
            corpo.appendChild(ii);
        }
        card.appendChild(corpo);
        var ac = $('div', 'at-rodape'),
            st = $('span', 'at-copiado');
        st.setAttribute('role', 'status');
        ac.appendChild(btn('Voltar', 'chevron-left', voltar, 'btn btn--ghost'));
        ac.appendChild(
            btn(
                'Copiar resumo',
                'copy',
                function () {
                    copiar(resumoTexto(r)).then(function (ok) {
                        st.textContent = ok ? 'Resumo copiado!' : 'Não consegui copiar.';
                    });
                },
                'btn btn--outline'
            )
        );
        if ((window.suporteLuaNivel | 0) >= 2) {
            ac.appendChild(
                btn(
                    'Salvar imagem',
                    'download',
                    function () {
                        baixarImagem(r).then(function (ok) {
                            st.textContent = ok ? 'Imagem salva!' : 'Não consegui gerar a imagem.';
                        });
                    },
                    'btn btn--outline'
                )
            );
            ac.appendChild(
                btn(
                    'Copiar mensagem p/ agente',
                    'send',
                    function () {
                        copiar(mensagemAgente(r)).then(function (ok) {
                            st.textContent = ok
                                ? 'Mensagem copiada! Cole no chat junto com a imagem.'
                                : 'Não consegui copiar.';
                        });
                    },
                    'btn btn--outline'
                )
            );
        }
        ac.appendChild(
            btn(
                'Novo atestado',
                'rotate-ccw',
                function () {
                    zerar();
                    desenhar();
                },
                'btn btn--primary'
            )
        );
        ac.appendChild(st);
        card.appendChild(ac);
    }
    function desenhar() {
        raiz.textContent = '';
        var card = $('section', 'at-card');
        if (etapa !== 'res') cabecalho(card);
        else {
            var i = $('p', 'at-privado');
            i.appendChild(ic('info'));
            i.appendChild($('span', null, 'As respostas não são salvas: ao recomeçar, tudo é apagado desta tela.'));
            card.appendChild(i);
        }
        ({ arq: telaArq, pax: telaPax, par: telaPar, dados: telaDados, voo: telaVoo, tipo: telaTipo, res: telaRes })[
            etapa
        ](card);
        raiz.appendChild(card);
        var foco = card.querySelector('.at-perg, .at-res-topo');
        if (foco) {
            foco.tabIndex = -1;
        }
    }
    desenhar();
})();
