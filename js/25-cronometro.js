(function () {
    'use strict';
    var KEY = 'suporteLuaCrono',
        MAX = 5,
        SNOOZE_MIN = 5,
        TOCA_MAX_MS = 90000;
    var painel = document.getElementById('anotacoes');
    if (!painel) return;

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
        var b = $('button', cls || 'btn btn--outline btn--sm');
        b.type = 'button';
        if (icone) b.appendChild(ic(icone));
        b.appendChild($('span', null, txt));
        b.addEventListener('click', fn);
        return b;
    }
    function p2(n) {
        return (n < 10 ? '0' : '') + n;
    }
    function hhmm(ms) {
        var d = new Date(ms);
        return p2(d.getHours()) + ':' + p2(d.getMinutes());
    }
    function fmt(ms) {
        var s = Math.max(0, Math.ceil(ms / 1000)),
            h = Math.floor(s / 3600),
            m = Math.floor((s % 3600) / 60);
        s = s % 60;
        return (h ? h + ':' + p2(m) : p2(m)) + ':' + p2(s);
    }

    var lista = [];
    try {
        var r = JSON.parse(localStorage.getItem(KEY) || '[]');
        if (Array.isArray(r))
            lista = r
                .filter(function (x) {
                    return x && isFinite(x.fim);
                })
                .slice(0, MAX)
                .map(function (x) {
                    return {
                        id: String(x.id || Math.random()),
                        fim: +x.fim,
                        rot: String(x.rot || '').slice(0, 40),
                        tocou: !!x.tocou,
                        mudo: !!x.mudo
                    };
                });
    } catch (e) {}
    function salvar() {
        try {
            localStorage.setItem(KEY, JSON.stringify(lista));
        } catch (e) {}
    }

    var ctx = null,
        somTimer = null,
        somFim = 0;
    function destravar() {
        try {
            var A = window.AudioContext || window.webkitAudioContext;
            if (!A) return;
            if (!ctx) ctx = new A();
            if (ctx.state === 'suspended') ctx.resume();
        } catch (e) {}
    }

    var SONS = [
        {
            id: 'classico',
            nome: 'Clássico',
            n: [
                [0, 880, 0.2, 'sine'],
                [0.28, 880, 0.2, 'sine'],
                [0.56, 1175, 0.2, 'sine']
            ]
        },
        {
            id: 'digital',
            nome: 'Relógio digital',
            n: [
                [0, 1568, 0.09, 'square', 0.25],
                [0.14, 1568, 0.09, 'square', 0.25],
                [0.28, 1568, 0.09, 'square', 0.25],
                [0.42, 1568, 0.09, 'square', 0.25]
            ]
        },
        {
            id: 'sino',
            nome: 'Sino',
            n: [
                [0, 1046, 0.9, 'sine', 0.5],
                [0, 2093, 0.6, 'sine', 0.18],
                [0.5, 784, 0.8, 'sine', 0.35]
            ]
        },
        {
            id: 'campainha',
            nome: 'Campainha',
            n: [
                [0, 700, 0.12, 'triangle'],
                [0.13, 1000, 0.12, 'triangle'],
                [0.26, 700, 0.12, 'triangle'],
                [0.39, 1000, 0.12, 'triangle'],
                [0.52, 700, 0.12, 'triangle'],
                [0.65, 1000, 0.12, 'triangle']
            ]
        },
        {
            id: 'suave',
            nome: 'Suave',
            n: [
                [0, 523, 0.35, 'sine', 0.4],
                [0.3, 659, 0.35, 'sine', 0.4],
                [0.6, 784, 0.5, 'sine', 0.4]
            ]
        },
        {
            id: 'urgente',
            nome: 'Urgente',
            n: [
                [0, 988, 0.16, 'sawtooth', 0.22],
                [0.2, 740, 0.16, 'sawtooth', 0.22],
                [0.4, 988, 0.16, 'sawtooth', 0.22],
                [0.6, 740, 0.16, 'sawtooth', 0.22],
                [0.8, 988, 0.16, 'sawtooth', 0.22]
            ]
        },
        {
            id: 'sirene',
            nome: 'Sirene',
            glide: true,
            n: [
                [0, 600, 0.5, 'sine', 0.35, 1100],
                [0.5, 1100, 0.5, 'sine', 0.35, 600]
            ]
        },
        {
            id: 'arpejo',
            nome: 'Arpejo',
            n: [
                [0, 523, 0.15, 'triangle'],
                [0.12, 659, 0.15, 'triangle'],
                [0.24, 784, 0.15, 'triangle'],
                [0.36, 1046, 0.15, 'triangle'],
                [0.6, 1046, 0.3, 'triangle']
            ]
        }
    ];
    var somCfg = { id: 'classico', vol: 0.7 };
    function somLimpo(o) {
        var r = { id: 'classico', vol: 0.7 };
        if (o && typeof o === 'object') {
            if (
                SONS.some(function (x) {
                    return x.id === o.id;
                })
            )
                r.id = o.id;
            var v = parseFloat(o.vol);
            if (isFinite(v)) r.vol = Math.min(1, Math.max(0.1, v));
        }
        return r;
    }
    try {
        somCfg = somLimpo(JSON.parse(localStorage.getItem(KEY + 'Som') || 'null'));
    } catch (e) {}
    function somGravar() {
        try {
            localStorage.setItem(KEY + 'Som', JSON.stringify(somCfg));
        } catch (e) {}
        if (window.PortalPrefs) window.PortalPrefs.salvar('alarmeSom', somCfg);
    }
    function somAtual() {
        return (
            SONS.filter(function (x) {
                return x.id === somCfg.id;
            })[0] || SONS[0]
        );
    }
    function bip(t0, f, dur, tipo, g0, f2) {
        var o = ctx.createOscillator(),
            g = ctx.createGain();
        o.type = tipo || 'sine';
        o.frequency.setValueAtTime(f, t0);
        if (f2) o.frequency.linearRampToValueAtTime(f2, t0 + dur);
        var pico = Math.max(0.01, (g0 || 0.5) * somCfg.vol);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(pico, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t0);
        o.stop(t0 + dur + 0.02);
    }
    function rajada(prever) {
        if (!ctx) return;
        try {
            var t = ctx.currentTime + 0.02;
            somAtual().n.forEach(function (x) {
                bip(t + x[0], x[1], x[2], x[3], x[4], x[5]);
            });
        } catch (e) {}
        if (!prever && navigator.vibrate) {
            try {
                navigator.vibrate([200, 100, 200, 100, 200]);
            } catch (e) {}
        }
    }
    function tocar() {
        if (somTimer) return;
        destravar();
        somFim = Date.now() + TOCA_MAX_MS;
        rajada();
        somTimer = setInterval(function () {
            if (Date.now() > somFim) return parar(true);
            rajada();
        }, 1500);
    }
    function parar() {
        if (somTimer) {
            clearInterval(somTimer);
            somTimer = null;
        }
    }

    var card = $('section', 'notes-card cr-card');
    card.setAttribute('aria-labelledby', 'crTit');
    var h = $('h3', 'notes-title');
    h.id = 'crTit';
    h.appendChild(ic('alarm-clock'));
    h.firstChild.setAttribute('class', 'ic');
    h.appendChild($('span', null, 'Cronômetro e alarme'));
    card.appendChild(h);
    card.appendChild(
        $(
            'p',
            'cr-ajuda',
            'Escolha em quantos minutos o alarme deve tocar, ou um horário específico. Deixe esta página aberta: o aviso aparece em qualquer aba do portal.'
        )
    );

    var modo = 'min';
    var seg = $('div', 'cr-seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Como definir o alarme');
    var bMin = btn(
            'Em minutos',
            'timer',
            function () {
                setModo('min');
            },
            'cr-seg-b'
        ),
        bHor = btn(
            'Em um horário',
            'clock',
            function () {
                setModo('hora');
            },
            'cr-seg-b'
        );
    seg.appendChild(bMin);
    seg.appendChild(bHor);
    card.appendChild(seg);

    var form = $('form', 'cr-form');
    form.autocomplete = 'off';
    var gMin = $('div', 'cr-grupo'),
        lm = $('label', null, 'Minutos');
    lm.htmlFor = 'crMin';
    var inMin = $('input', 'login-input cr-num');
    inMin.id = 'crMin';
    inMin.type = 'number';
    inMin.min = '1';
    inMin.max = '720';
    inMin.step = '1';
    inMin.inputMode = 'numeric';
    inMin.placeholder = '10';
    inMin.value = '10';
    var pre = $('div', 'cr-pre');
    [1, 5, 10, 15, 30, 60].forEach(function (m) {
        var b = $('button', 'cr-chip', m + (m === 60 ? ' h' : ' min'));
        if (m === 60) b.textContent = '1 h';
        b.type = 'button';
        b.addEventListener('click', function () {
            inMin.value = m;
        });
        pre.appendChild(b);
    });
    gMin.appendChild(lm);
    gMin.appendChild(inMin);
    gMin.appendChild(pre);
    var gHor = $('div', 'cr-grupo'),
        lh = $('label', null, 'Horário');
    lh.htmlFor = 'crHora';
    var inHor = $('input', 'login-input cr-num');
    inHor.id = 'crHora';
    inHor.type = 'time';
    var dica = $('p', 'cr-dica', 'Se o horário já passou hoje, o alarme toca amanhã.');
    gHor.appendChild(lh);
    gHor.appendChild(inHor);
    gHor.appendChild(dica);
    var gRot = $('div', 'cr-grupo'),
        lr = $('label', null, 'Lembrete (opcional)');
    lr.htmlFor = 'crRot';
    var inRot = $('input', 'login-input');
    inRot.id = 'crRot';
    inRot.type = 'text';
    inRot.maxLength = 40;
    inRot.placeholder = 'Ex.: Retornar ligação, intervalo, pausa';
    gRot.appendChild(lr);
    gRot.appendChild(inRot);
    var ok = $('button', 'btn btn--primary btn--sm cr-go');
    ok.type = 'submit';
    ok.appendChild(ic('plus'));
    ok.appendChild($('span', null, 'Iniciar'));
    var erro = $('p', 'cr-erro');
    erro.hidden = true;
    erro.setAttribute('role', 'alert');
    form.appendChild(gMin);
    form.appendChild(gHor);
    form.appendChild(gRot);
    form.appendChild(ok);
    form.appendChild(erro);
    card.appendChild(form);
    function setModo(m) {
        modo = m;
        gMin.hidden = m !== 'min';
        gHor.hidden = m !== 'hora';
        bMin.setAttribute('aria-pressed', m === 'min');
        bHor.setAttribute('aria-pressed', m === 'hora');
        erro.hidden = true;
    }
    setModo('min');

    var ul = $('ul', 'cr-lista');
    ul.setAttribute('aria-live', 'off');
    card.appendChild(ul);
    var vazio = $('p', 'cr-vazio', 'Nenhum alarme ativo.');
    card.appendChild(vazio);

    var gSom = $('div', 'cr-grupo cr-som'),
        lsom = $('label', null, 'Som do alarme');
    lsom.htmlFor = 'crSom';
    var selSom = $('select', 'login-input');
    selSom.id = 'crSom';
    SONS.forEach(function (x) {
        var o = $('option', null, x.nome);
        o.value = x.id;
        selSom.appendChild(o);
    });
    var linSom = $('div', 'cr-som-linha');
    var volIn = $('input', 'cr-vol');
    volIn.type = 'range';
    volIn.min = '10';
    volIn.max = '100';
    volIn.step = '5';
    volIn.setAttribute('aria-label', 'Volume do alarme');
    var ouvir = btn(
        'Ouvir',
        'play',
        function () {
            destravar();
            setTimeout(function () {
                rajada(true);
            }, 60);
        },
        'btn btn--outline btn--sm'
    );
    linSom.appendChild(volIn);
    linSom.appendChild(ouvir);
    gSom.appendChild(lsom);
    gSom.appendChild(selSom);
    gSom.appendChild(linSom);
    card.appendChild(gSom);
    function somMostrar() {
        selSom.value = somCfg.id;
        volIn.value = Math.round(somCfg.vol * 100);
    }
    selSom.addEventListener('change', function () {
        somCfg = somLimpo({ id: selSom.value, vol: somCfg.vol });
        somGravar();
        ouvir.click();
    });
    volIn.addEventListener('input', function () {
        somCfg = somLimpo({ id: somCfg.id, vol: volIn.value / 100 });
    });
    volIn.addEventListener('change', function () {
        somGravar();
        ouvir.click();
    });
    somMostrar();
    if (window.PortalPrefs)
        window.PortalPrefs.aoMudar(function () {
            var v = window.PortalPrefs.ler('alarmeSom', null);
            if (v) {
                somCfg = somLimpo(v);
                try {
                    localStorage.setItem(KEY + 'Som', JSON.stringify(somCfg));
                } catch (e) {}
                somMostrar();
            }
        });
    var notaNav = $(
        'p',
        'cr-dica',
        'O som só toca se esta página estiver aberta no navegador. Se o navegador pedir, permita as notificações para receber o aviso mesmo em outra janela.'
    );
    card.appendChild(notaNav);

    var grade = painel.querySelector('.notes-grid');
    if (grade && grade.parentNode) grade.parentNode.insertBefore(card, grade.nextSibling);
    else painel.appendChild(card);

    function falha(t) {
        erro.textContent = t;
        erro.hidden = false;
    }
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        erro.hidden = true;
        destravar();
        if (lista.length >= MAX)
            return falha('Limite de ' + MAX + ' alarmes ao mesmo tempo. Cancele algum para criar outro.');
        var fim,
            rot = inRot.value.trim();
        if (modo === 'min') {
            var m = parseFloat(String(inMin.value).replace(',', '.'));
            if (!isFinite(m) || m < 1 || m > 720) return falha('Digite de 1 a 720 minutos.');
            fim = Date.now() + Math.round(m * 60000);
        } else {
            var v = inHor.value;
            if (!/^\d{2}:\d{2}$/.test(v)) return falha('Escolha um horário.');
            var d = new Date();
            d.setHours(+v.slice(0, 2), +v.slice(3, 5), 0, 0);
            if (d.getTime() <= Date.now() + 1000) d.setDate(d.getDate() + 1);
            fim = d.getTime();
        }
        lista.push({
            id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
            fim: fim,
            rot: rot,
            tocou: false,
            mudo: false
        });
        salvar();
        inRot.value = '';
        pedirNotificacao();
        desenhar();
        tick();
    });

    function pedirNotificacao() {
        try {
            if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
        } catch (e) {}
    }
    function notificar(x) {
        try {
            if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
                var n = new Notification('⏰ Alarme do Portal Suporte Lua', {
                    body: x.rot || 'O tempo acabou.',
                    tag: 'cr-' + x.id
                });
                n.onclick = function () {
                    window.focus();
                    n.close();
                };
            }
        } catch (e) {}
    }

    var refs = {};
    function desenhar() {
        ul.textContent = '';
        refs = {};
        lista
            .slice()
            .sort(function (a, b) {
                return a.fim - b.fim;
            })
            .forEach(function (x) {
                var li = $('li', 'cr-item'),
                    tempo = $('span', 'cr-tempo'),
                    info = $('div', 'cr-info');
                info.appendChild($('strong', null, x.rot || 'Alarme'));
                var sub = $('span', 'cr-sub');
                info.appendChild(sub);
                var ac = $('div', 'cr-acoes');
                ac.appendChild(
                    btn(
                        '+5 min',
                        null,
                        function () {
                            x.fim = Math.max(x.fim, Date.now()) + 5 * 60000;
                            x.tocou = false;
                            parar();
                            salvar();
                            desenhar();
                            tick();
                        },
                        'btn btn--ghost btn--sm'
                    )
                );
                var cancel = btn(
                    '',
                    'x',
                    function () {
                        lista = lista.filter(function (z) {
                            return z !== x;
                        });
                        if (
                            !lista.some(function (z) {
                                return z.tocou && Date.now() >= z.fim && !z.mudo;
                            })
                        )
                            parar();
                        salvar();
                        desenhar();
                        tick();
                    },
                    'ger-ico-btn cr-x'
                );
                cancel.setAttribute('aria-label', 'Cancelar este alarme');
                cancel.title = 'Cancelar';
                ac.appendChild(cancel);
                li.appendChild(tempo);
                li.appendChild(info);
                li.appendChild(ac);
                ul.appendChild(li);
                refs[x.id] = { li: li, tempo: tempo, sub: sub, x: x };
            });
        vazio.hidden = !!lista.length;
        atualizarChip();
    }

    var chip = $('button', 'cr-chip-fixo');
    chip.type = 'button';
    chip.hidden = true;
    chip.appendChild(ic('alarm-clock'));
    var chipTxt = $('span');
    chip.appendChild(chipTxt);
    chip.addEventListener('click', function () {
        if (typeof openTab === 'function') {
            try {
                openTab('anotacoes');
            } catch (e) {}
        }
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    document.body.appendChild(chip);
    var alerta = $('div', 'cr-alerta');
    alerta.hidden = true;
    alerta.setAttribute('role', 'alertdialog');
    alerta.setAttribute('aria-live', 'assertive');
    var alIc = $('span', 'cr-alerta-ic');
    alIc.appendChild(ic('bell'));
    var alTx = $('div', 'cr-alerta-tx'),
        alT = $('strong'),
        alS = $('span');
    alTx.appendChild(alT);
    alTx.appendChild(alS);
    var alBt = $('div', 'cr-alerta-bt');
    alBt.appendChild(
        btn(
            'Parar',
            'bell-off',
            function () {
                silenciar();
            },
            'btn btn--primary btn--sm'
        )
    );
    alBt.appendChild(
        btn('Adiar ' + SNOOZE_MIN + ' min', 'timer', function () {
            adiar();
        })
    );
    alerta.appendChild(alIc);
    alerta.appendChild(alTx);
    alerta.appendChild(alBt);
    document.body.appendChild(alerta);
    function tocando() {
        return lista.filter(function (x) {
            return x.tocou && !x.mudo && Date.now() >= x.fim;
        });
    }
    function silenciar() {
        parar();
        lista.forEach(function (x) {
            if (x.tocou && Date.now() >= x.fim) x.mudo = true;
        });
        lista = lista.filter(function (x) {
            return !(x.mudo && Date.now() >= x.fim);
        });
        salvar();
        desenhar();
        tick();
    }
    function adiar() {
        parar();
        lista.forEach(function (x) {
            if (x.tocou && !x.mudo && Date.now() >= x.fim) {
                x.fim = Date.now() + SNOOZE_MIN * 60000;
                x.tocou = false;
            }
        });
        salvar();
        desenhar();
        tick();
    }
    function atualizarChip() {
        var ativos = lista
            .filter(function (x) {
                return Date.now() < x.fim;
            })
            .sort(function (a, b) {
                return a.fim - b.fim;
            });
        var noPainel = !painel.hidden;
        chip.hidden = !ativos.length || noPainel || !!tocando().length;
        if (ativos.length)
            chipTxt.textContent =
                fmt(ativos[0].fim - Date.now()) + (ativos.length > 1 ? ' (+' + (ativos.length - 1) + ')' : '');
    }
    var tituloOrig = document.title,
        piscar = false;

    function posicionarAlerta() {
        var p = null;
        try {
            var wp = window.documentPictureInPicture && window.documentPictureInPicture.window;
            p = (wp && wp.document.getElementById('notasPop')) || document.getElementById('notasPop');
        } catch (e) {
            p = document.getElementById('notasPop');
        }
        var naPip = !!(p && p.isConnected && !p.hidden && p.ownerDocument !== document),
            alvo = naPip ? p : document.body;
        if (alerta.parentNode !== alvo) alvo.appendChild(alerta);
        alerta.classList.toggle('cr-alerta--pip', naPip);
    }
    function tick() {
        var agora = Date.now(),
            tc = [];
        posicionarAlerta();
        lista.forEach(function (x) {
            var r = refs[x.id];
            if (!r) return;
            var resta = x.fim - agora;
            if (resta > 0) {
                r.tempo.textContent = fmt(resta);
                r.sub.textContent = 'Toca às ' + hhmm(x.fim);
                r.li.classList.remove('is-toca');
            } else {
                if (!x.tocou) {
                    x.tocou = true;
                    salvar();
                    if (agora - x.fim < 30 * 60000) {
                        try {
                            if (window.__pipExpandir) window.__pipExpandir();
                        } catch (e) {}
                        posicionarAlerta();
                        tocar();
                        notificar(x);
                    } else x.mudo = true;
                }
                r.tempo.textContent = '00:00';
                r.sub.textContent = x.mudo ? 'Terminou às ' + hhmm(x.fim) : 'O tempo acabou!';
                r.li.classList.toggle('is-toca', !x.mudo);
            }
        });
        tc = tocando();
        alerta.hidden = !tc.length;
        if (tc.length) {
            alT.textContent = tc[0].rot || 'O tempo acabou!';
            alS.textContent = tc.length > 1 ? tc.length + ' alarmes tocando' : 'Alarme das ' + hhmm(tc[0].fim);
            piscar = !piscar;
            document.title = (piscar ? '⏰ ' : '') + tituloOrig;
        } else if (document.title !== tituloOrig) document.title = tituloOrig;
        if (!tc.length && somTimer) parar();
        atualizarChip();
    }
    document.addEventListener('visibilitychange', tick);
    document.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('.dock-tile, .mini-tab')) setTimeout(atualizarChip, 80);
    });
    window.addEventListener('hashchange', function () {
        setTimeout(atualizarChip, 80);
    });
    window.addEventListener('storage', function (e) {
        if (e.key === KEY) {
            try {
                var r2 = JSON.parse(e.newValue || '[]');
                if (Array.isArray(r2)) {
                    lista = r2.slice(0, MAX);
                    desenhar();
                    tick();
                }
            } catch (x) {}
        }
    });

    desenhar();
    tick();
    setInterval(tick, 500);
    window.PortalCronometro = {
        card: card,
        lista: function () {
            return lista.slice();
        }
    };
})();
