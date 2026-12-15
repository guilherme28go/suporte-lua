(function () {
    'use strict';
    var ARQ = {
        A: '1-alfa',
        B: '2-bravo',
        C: '3-charlie',
        D: '4-delta',
        E: '5-echo',
        F: '6-foxtroit',
        G: '7-golfe',
        H: '8-hotel',
        I: '10-india',
        J: '11-juliette',
        K: '12-kilo',
        L: '13-lima',
        M: '14-mike',
        N: '15-november',
        O: '16-oscar',
        P: '17-papa',
        Q: '18-quebec',
        R: '19-romeo',
        S: '20-sierra',
        T: '21-tango',
        U: '22-uniform',
        V: '23-victor',
        W: '24-wiskey',
        X: '25-xray',
        Y: '26-yankee',
        Z: '27-zulu'
    };
    var NOME = {
        A: 'Alfa',
        B: 'Bravo',
        C: 'Charlie',
        D: 'Delta',
        E: 'Echo',
        F: 'Foxtrot',
        G: 'Golf',
        H: 'Hotel',
        I: 'India',
        J: 'Juliet',
        K: 'Kilo',
        L: 'Lima',
        M: 'Mike',
        N: 'November',
        O: 'Oscar',
        P: 'Papa',
        Q: 'Quebec',
        R: 'Romeo',
        S: 'Sierra',
        T: 'Tango',
        U: 'Uniform',
        V: 'Victor',
        W: 'Whiskey',
        X: 'X-ray',
        Y: 'Yankee',
        Z: 'Zulu'
    };
    var DIGITOS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
    var fonte = document.currentScript && document.currentScript.src ? document.currentScript.src : '',
        BASE = fonte ? fonte.replace(/js\/[^\/]*$/, '') + 'assets/audio/' : 'assets/audio/',
        LOCAL = new URL('assets/audio/', document.baseURI).href,
        cache = {},
        quebrado = {},
        ativo = null,
        token = 0;

    var SVG_PLAY =
        '<svg class="ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>';
    var SVG_STOP =
        '<svg class="ic" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';

    function obter(letra) {
        var nome = ARQ[letra];
        if (!nome) return null;
        if (cache[letra]) return cache[letra];
        var a = new Audio(BASE + nome + '.mp3'),
            trocou = false;
        a.preload = 'auto';
        a.addEventListener('error', function () {
            if (trocou || BASE === LOCAL) return;
            trocou = true;
            a.src = LOCAL + nome + '.mp3';
            a.load();
        });
        cache[letra] = a;
        return a;
    }

    function parar() {
        token++;
        if (ativo) {
            try {
                ativo.pause();
                ativo.currentTime = 0;
            } catch (e) {}
            ativo = null;
        }
        try {
            if (window.speechSynthesis) speechSynthesis.cancel();
        } catch (e) {}
        marcar(null);
        botaoTudo(false);
    }

    function marcar(letraEl) {
        [].forEach.call(document.querySelectorAll('.nato-chip.is-tocando, .nato-item.is-tocando'), function (x) {
            x.classList.remove('is-tocando');
        });
        if (letraEl) letraEl.classList.add('is-tocando');
    }

    function falar(texto, lang, meu) {
        return new Promise(function (ok) {
            if (meu !== token || !window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function')
                return ok(true);
            var u = new SpeechSynthesisUtterance(texto),
                fim = false;
            u.lang = lang;
            function f() {
                if (fim) return;
                fim = true;
                ok(true);
            }
            u.onend = f;
            u.onerror = f;
            setTimeout(f, 2200);
            try {
                speechSynthesis.speak(u);
            } catch (e) {
                f();
            }
        });
    }

    function tocarUm(letra, meu) {
        return new Promise(function (ok) {
            if (meu !== token) return ok(false);
            var a = quebrado[letra] ? null : obter(letra);
            if (!a) return falar(NOME[letra], 'en-US', meu).then(ok);
            var fim = false;
            function acabar(v) {
                if (fim) return;
                fim = true;
                a.removeEventListener('ended', onFim);
                a.removeEventListener('error', onErro);
                clearTimeout(limite);
                ok(v);
            }
            function onFim() {
                acabar(true);
            }
            function falhou() {
                if (fim) return;
                fim = true;
                quebrado[letra] = true;
                delete cache[letra];
                a.removeEventListener('ended', onFim);
                a.removeEventListener('error', onErro);
                clearTimeout(limite);
                falar(NOME[letra], 'en-US', meu).then(ok);
            }
            function onErro() {
                setTimeout(function () {
                    if (a.error) falhou();
                }, 700);
            }
            var limite = setTimeout(function () {
                acabar(true);
            }, 4000);
            a.addEventListener('ended', onFim);
            a.addEventListener('error', onErro);
            ativo = a;
            try {
                a.currentTime = 0;
            } catch (e) {}
            var p = a.play();
            if (p && p.catch)
                p.catch(function (err) {
                    if (err && err.name === 'NotAllowedError') acabar(false);
                    else if (err && err.name === 'NotSupportedError') setTimeout(falhou, 700);
                    else acabar(true);
                });
        });
    }

    function falarDigito(d, meu) {
        return new Promise(function (ok) {
            if (meu !== token || !window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function')
                return ok(true);
            var u = new SpeechSynthesisUtterance(DIGITOS[d]),
                fim = false;
            u.lang = 'pt-BR';
            function f() {
                if (fim) return;
                fim = true;
                ok(true);
            }
            u.onend = f;
            u.onerror = f;
            setTimeout(f, 1800);
            try {
                speechSynthesis.speak(u);
            } catch (e) {
                f();
            }
        });
    }

    async function sequencia(itens) {
        parar();
        var meu = token;
        botaoTudo(true);
        for (var i = 0; i < itens.length; i++) {
            if (meu !== token) return;
            var it = itens[i];
            marcar(it.el);
            var ok = /\d/.test(it.c) ? await falarDigito(Number(it.c), meu) : await tocarUm(it.c, meu);
            if (!ok && meu === token) break;
            if (meu === token)
                await new Promise(function (r) {
                    setTimeout(r, 120);
                });
        }
        if (meu === token) {
            marcar(null);
            botaoTudo(false);
        }
    }

    function reserva() {
        var l = [];
        for (var i = 1; i <= 6; i++) {
            var b = document.getElementById('loc' + i),
                v = b ? String(b.value || '').toUpperCase() : '';
            if (v && /^[A-Z0-9]$/.test(v))
                l.push({ c: v, el: document.querySelectorAll('#resultadoFonetico .nato-chip')[i - 1] });
        }
        return l;
    }

    function botaoTudo(tocando) {
        var b = document.getElementById('btnOuvirFonetico');
        if (!b) return;
        b.classList.toggle('is-tocando', !!tocando);
        b.querySelector('.btn-ouvir-icon').innerHTML = tocando ? SVG_STOP : SVG_PLAY;
        b.querySelector('.btn-ouvir-label').textContent = tocando ? 'Parar' : 'Ouvir';
        b.setAttribute('aria-label', tocando ? 'Parar o áudio da reserva' : 'Ouvir o alfabeto da reserva');
    }

    function tocarReserva() {
        var itens = reserva();
        if (!itens.length) return;
        sequencia(itens);
    }

    function criarBotaoLetra(letra, el) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'nato-play';
        b.setAttribute('data-letra', letra);
        b.setAttribute('aria-label', 'Ouvir ' + NOME[letra]);
        b.innerHTML = SVG_PLAY;
        b.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (el.classList.contains('is-tocando')) return parar();
            sequencia([{ c: letra, el: el }]);
        });
        return b;
    }

    function atualizarChips() {
        var chips = document.querySelectorAll('#resultadoFonetico .nato-chip');
        [].forEach.call(chips, function (chip, i) {
            var box = document.getElementById('loc' + (i + 1)),
                v = box ? String(box.value || '').toUpperCase() : '',
                b = chip.querySelector('.nato-play'),
                letra = /^[A-Z]$/.test(v) ? v : '';
            if (!letra) {
                if (b) b.remove();
                return;
            }
            if (b && b.getAttribute('data-letra') === letra) return;
            if (b) b.remove();
            chip.appendChild(criarBotaoLetra(letra, chip));
        });
        agendarHist();
        verificarTrava();
        var tem = reserva().length > 0,
            t = document.getElementById('btnOuvirFonetico');
        if (t) t.disabled = !tem;
        if (!tem) parar();
    }

    function montarGrade() {
        var itens = document.querySelectorAll('#natoGrid .nato-item');
        [].forEach.call(itens, function (item) {
            if (item.querySelector('.nato-play')) return;
            var l = item.querySelector('b'),
                letra = l ? l.textContent.trim().toUpperCase() : '';
            if (!ARQ[letra]) return;
            item.appendChild(criarBotaoLetra(letra, item));
        });
    }

    function montarOuvir() {
        if (document.getElementById('btnOuvirFonetico')) return;
        var cab = document.querySelector('#btnCopiarFonetico');
        if (!cab || !cab.parentNode) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'btnOuvirFonetico';
        b.className = 'btn btn--outline btn--sm btn-ouvir';
        b.disabled = true;
        b.innerHTML = '<span class="btn-ouvir-icon">' + SVG_PLAY + '</span><span class="btn-ouvir-label">Ouvir</span>';
        b.setAttribute('aria-label', 'Ouvir o alfabeto da reserva');
        b.addEventListener('click', function () {
            if (b.classList.contains('is-tocando')) return parar();
            tocarReserva();
        });
        var grupo = document.createElement('div');
        grupo.className = 'pass-result-botoes';
        cab.parentNode.insertBefore(grupo, cab);
        grupo.appendChild(b);
        grupo.appendChild(cab);
    }

    var CHAVE_HIST = 'portal_fonetico_historico',
        MAX_HIST = 5,
        VALIDADE = 24 * 3600 * 1000,
        timerHist = null,
        listaHist = null;

    function lerHist() {
        try {
            var v = JSON.parse(localStorage.getItem(CHAVE_HIST) || '[]'),
                agora = Date.now();
            return (Array.isArray(v) ? v : [])
                .filter(function (x) {
                    return x && /^[A-Z0-9]{6}$/.test(x.c) && agora - x.t < VALIDADE;
                })
                .slice(0, MAX_HIST);
        } catch (e) {
            return [];
        }
    }
    function gravarHist(v) {
        try {
            if (v.length) localStorage.setItem(CHAVE_HIST, JSON.stringify(v));
            else localStorage.removeItem(CHAVE_HIST);
        } catch (e) {}
    }
    function codigoAtual() {
        var c = '';
        for (var i = 1; i <= 6; i++) {
            var b = document.getElementById('loc' + i),
                v = b ? String(b.value || '').toUpperCase() : '';
            if (!/^[A-Z0-9]$/.test(v)) return '';
            c += v;
        }
        return c;
    }
    function registrarHist() {
        var c = codigoAtual();
        if (!c) return;
        var h = lerHist();
        if (h[0] && h[0].c === c) return;
        h = h.filter(function (x) {
            return x.c !== c;
        });
        h.unshift({ c: c, t: Date.now() });
        gravarHist(h.slice(0, MAX_HIST));
        desenharHist();
    }
    function hora(t) {
        var d = new Date(t);
        return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    }
    function carregarHist(c) {
        if (typeof setLoc !== 'function' || typeof renderFonetico !== 'function') return;
        parar();
        for (var i = 0; i < 6; i++) setLoc(i + 1, c.charAt(i));
        renderFonetico();
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
    function desenharHist() {
        if (!listaHist) return;
        var h = lerHist();
        listaHist.hidden = !h.length;
        var ul = listaHist.querySelector('.fon-hist-lista');
        ul.textContent = '';
        h.forEach(function (x) {
            var li = document.createElement('li'),
                b = document.createElement('button'),
                cod = document.createElement('span'),
                hr = document.createElement('small');
            b.type = 'button';
            b.className = 'fon-hist-item';
            b.setAttribute('aria-label', 'Carregar a reserva ' + x.c.split('').join(' ') + ' das ' + hora(x.t));
            cod.className = 'fon-hist-cod';
            cod.textContent = x.c;
            hr.textContent = hora(x.t);
            b.appendChild(cod);
            b.appendChild(hr);
            b.addEventListener('click', function () {
                carregarHist(x.c);
            });
            li.appendChild(b);
            ul.appendChild(li);
        });
    }
    function montarHist() {
        var res = document.querySelector('.pass-result');
        if (!res || !res.parentNode || document.getElementById('foneticoHistorico')) return;
        listaHist = document.createElement('section');
        listaHist.id = 'foneticoHistorico';
        listaHist.className = 'fon-hist';
        listaHist.hidden = true;
        listaHist.setAttribute('aria-label', 'Últimas reservas');
        var cab = document.createElement('div'),
            tit = document.createElement('h4'),
            lim = document.createElement('button'),
            ul = document.createElement('ul');
        cab.className = 'fon-hist-cab';
        tit.textContent = 'Últimas reservas';
        lim.type = 'button';
        lim.className = 'fon-hist-limpar';
        lim.textContent = 'Limpar histórico';
        lim.addEventListener('click', function () {
            gravarHist([]);
            desenharHist();
        });
        ul.className = 'fon-hist-lista';
        cab.appendChild(tit);
        cab.appendChild(lim);
        var nota = document.createElement('p');
        nota.className = 'fon-hist-nota';
        nota.textContent = 'Guardado só neste aparelho, por até 24 horas. Toque para carregar de novo.';
        listaHist.appendChild(cab);
        listaHist.appendChild(ul);
        listaHist.appendChild(nota);
        res.parentNode.insertBefore(listaHist, res.nextSibling);
        desenharHist();
    }
    var ultCod = '';
    function agendarHist() {
        var c = codigoAtual();
        if (c === ultCod) return;
        ultCod = c;
        clearTimeout(timerHist);
        if (c) timerHist = setTimeout(registrarHist, 1200);
    }

    var TRAVA_MS = 60000,
        travado = false,
        fimTrava = 0,
        timerTrava = null,
        ultTrava = '',
        avisoTrava = null;

    function boxes() {
        var l = [];
        for (var i = 1; i <= 6; i++) {
            var b = document.getElementById('loc' + i);
            if (b) l.push(b);
        }
        return l;
    }
    function textoTrava() {
        var seg = Math.max(0, Math.ceil((fimTrava - Date.now()) / 1000));
        return 'Reserva bloqueada por mais ' + seg + ' s, para ninguém trocar uma letra sem querer.';
    }
    function destravar() {
        clearInterval(timerTrava);
        timerTrava = null;
        travado = false;
        boxes().forEach(function (b) {
            b.readOnly = false;
            b.classList.remove('loc-travada');
        });
        if (avisoTrava) avisoTrava.hidden = true;
    }
    function travar() {
        var c = codigoAtual();
        if (!c) return;
        ultTrava = c;
        travado = true;
        fimTrava = Date.now() + TRAVA_MS;
        boxes().forEach(function (b) {
            b.readOnly = true;
            b.classList.add('loc-travada');
        });
        if (document.activeElement && /^loc[1-6]$/.test(document.activeElement.id)) document.activeElement.blur();
        if (avisoTrava) {
            avisoTrava.hidden = false;
            avisoTrava.querySelector('.fon-trava-txt').textContent = textoTrava();
        }
        clearInterval(timerTrava);
        timerTrava = setInterval(function () {
            if (Date.now() >= fimTrava) return destravar();
            if (avisoTrava) avisoTrava.querySelector('.fon-trava-txt').textContent = textoTrava();
        }, 1000);
    }
    function verificarTrava() {
        var c = codigoAtual();
        if (!c) {
            ultTrava = '';
            if (travado) destravar();
            return;
        }
        if (!travado && c !== ultTrava) travar();
    }
    function montarTrava() {
        var res = document.querySelector('.pass-result');
        if (!res || !res.parentNode || document.getElementById('foneticoTrava')) return;
        avisoTrava = document.createElement('div');
        avisoTrava.id = 'foneticoTrava';
        avisoTrava.className = 'fon-trava';
        avisoTrava.hidden = true;
        avisoTrava.setAttribute('role', 'status');
        var t = document.createElement('span'),
            b = document.createElement('button');
        t.className = 'fon-trava-txt';
        b.type = 'button';
        b.className = 'fon-trava-btn';
        b.textContent = 'Desbloquear';
        b.addEventListener('click', destravar);
        avisoTrava.appendChild(t);
        avisoTrava.appendChild(b);
        res.parentNode.insertBefore(avisoTrava, res);
    }

    function iniciar() {
        var res = document.getElementById('resultadoFonetico');
        if (!res || !document.getElementById('loc1')) return;
        montarOuvir();
        montarHist();
        montarTrava();
        montarGrade();
        atualizarChips();
        new MutationObserver(atualizarChips).observe(res, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['class']
        });
        var grade = document.getElementById('natoGrid');
        if (grade) new MutationObserver(montarGrade).observe(grade, { childList: true });
        document.addEventListener(
            'paste',
            function (ev) {
                var alvo = ev.target,
                    m = alvo && alvo.id ? /^loc([1-6])$/.exec(alvo.id) : null;
                if (!m) return;
                if (travado) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    return;
                }
                var clip = ev.clipboardData || window.clipboardData,
                    txt = ((clip && clip.getData('text')) || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
                if (txt.length < 2 || typeof setLoc !== 'function' || typeof renderFonetico !== 'function') return;
                ev.preventDefault();
                ev.stopPropagation();
                var ini = Number(m[1]);
                if (ini - 1 + txt.length > 6) {
                    ini = 1;
                    for (var k = 1; k <= 6; k++) setLoc(k, '');
                }
                var pos = ini;
                for (var j = 0; j < txt.length && pos <= 6; j++, pos++) setLoc(pos, txt.charAt(j));
                renderFonetico();
                ultCod = codigoAtual();
                registrarHist();
                var prox = document.getElementById('loc' + Math.min(pos, 6));
                if (pos > 6) {
                    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
                } else if (prox) prox.focus();
                setTimeout(tocarReserva, 80);
            },
            true
        );
        document.addEventListener(
            'keydown',
            function (ev) {
                if (!travado || !ev.target || !/^loc[1-6]$/.test(ev.target.id || '')) return;
                if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
                if (ev.key.length === 1 || ev.key === 'Backspace' || ev.key === 'Delete') {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
            },
            true
        );
        document.addEventListener(
            'click',
            function (ev) {
                if (ev.target && ev.target.closest && ev.target.closest('#btnLimpar')) destravar();
            },
            true
        );
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) parar();
        });
        var limpar = document.getElementById('btnLimpar');
        if (limpar) limpar.addEventListener('click', parar);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
    window.PortalAudioFonetico = { tocarReserva: tocarReserva, parar: parar };
})();
