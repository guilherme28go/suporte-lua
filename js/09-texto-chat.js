(function () {
    'use strict';
    var CORES = {
        vermelho: '#c62828',
        laranja: '#d35400',
        verde: '#2e7d32',
        azul: '#1565c0',
        roxo: '#6a1b9a',
        cinza: '#616161'
    };
    var M0 = '',
        M1 = '';
    function esc(t) {
        return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    function norm(t) {
        return String(t || '')
            .trim()
            .toLowerCase();
    }

    function preencher(modelo, campos) {
        var mapa = {};
        (campos || []).forEach(function (c) {
            mapa[norm(c.rot)] = c;
        });
        var valores = [];
        var linhas = String(modelo || '')
            .replace(/\r/g, '')
            .split('\n')
            .map(function (ln) {
                var achou = 0,
                    vazios = 0;
                var out = ln.replace(/\{([^{}\n]{1,60})\}/g, function (m, nome) {
                    if (/^c:|^\/c$/.test(nome)) return m;
                    var c = mapa[norm(nome)];
                    if (!c) return m;
                    achou++;
                    var v = String(c.valor || '').trim();
                    if (!v) {
                        vazios++;
                        return '';
                    }
                    valores.push(v);
                    return M0 + (valores.length - 1) + M1;
                });
                return { out: out, drop: achou > 0 && vazios === achou };
            });
        return {
            texto: linhas
                .filter(function (l) {
                    return !l.drop;
                })
                .map(function (l) {
                    return l.out;
                })
                .join('\n')
                .replace(/\n{3,}/g, '\n\n')
                .trim(),
            valores: valores
        };
    }
    function volta(t, valores, fn) {
        return t.replace(new RegExp(M0 + '(\\d+)' + M1, 'g'), function (m, i) {
            return fn(valores[+i] || '');
        });
    }

    function paraHtml(texto, valores) {
        var h = esc(texto);
        h = h.replace(/\{c:([a-z]+)\}([\s\S]*?)\{\/c\}/g, function (m, c, t) {
            return CORES[c] ? '<span style="color:' + CORES[c] + '">' + t + '</span>' : t;
        });
        h = h.replace(/\*(?=\S)([^*\n]*?\S)\*/g, '<strong>$1</strong>');
        h = h.replace(/(^|[\s>(])_(?=\S)([^_\n]*?\S)_(?=$|[\s<.,;:!?)])/g, '$1<em>$2</em>');
        h = h.replace(/~(?=\S)([^~\n]*?\S)~/g, '<s>$1</s>');
        return volta(h, valores || [], esc);
    }

    function paraChat(texto, valores) {
        var t = String(texto || '')
            .replace(/\{c:[a-z]+\}/g, '')
            .replace(/\{\/c\}/g, '');
        return volta(t, valores || [], function (v) {
            return v;
        }).trim();
    }

    function rico(html) {
        return '<div>' + html.replace(/\n/g, '<br>') + '</div>';
    }
    function livre(texto) {
        var h = paraHtml(texto, []);
        return { html: h, rico: rico(h), chat: paraChat(texto, []) };
    }
    function modelo(modeloTxt, campos) {
        var p = preencher(modeloTxt, campos),
            h = paraHtml(p.texto, p.valores);
        return { html: h, rico: rico(h), chat: paraChat(p.texto, p.valores), vazio: !p.texto };
    }

    function aplicar(ta, tipo, cor) {
        if (ta.isContentEditable) return aplicarRico(ta, tipo, cor);
        var a = ta.selectionStart,
            b = ta.selectionEnd,
            v = ta.value,
            sel = v.slice(a, b),
            ab,
            fe,
            novo,
            ini,
            fim;
        if (tipo === 'cor') {
            var limpo = sel.replace(/\{c:[a-z]+\}/g, '').replace(/\{\/c\}/g, '');
            if (!sel) return;
            novo = cor ? '{c:' + cor + '}' + limpo + '{/c}' : limpo;
            ta.value = v.slice(0, a) + novo + v.slice(b);
            ta.setSelectionRange(a, a + novo.length);
        } else {
            var m = tipo === 'b' ? '*' : tipo === 'i' ? '_' : '~';
            if (sel.length > 1 && sel[0] === m && sel[sel.length - 1] === m) novo = sel.slice(1, -1);
            else if (v[a - 1] === m && v[b] === m) {
                ta.value = v.slice(0, a - 1) + sel + v.slice(b + 1);
                ta.setSelectionRange(a - 1, b - 1);
                ta.dispatchEvent(new Event('input', { bubbles: true }));
                ta.focus();
                return;
            } else novo = m + sel + m;
            ta.value = v.slice(0, a) + novo + v.slice(b);
            if (!sel) ta.setSelectionRange(a + 1, a + 1);
            else ta.setSelectionRange(a, a + novo.length);
        }
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        ta.focus();
    }

    /* ===== Editor que mostra a formatação (cor, negrito...) em vez do código ===== */
    function hexDe(c) {
        c = String(c || '').trim().toLowerCase();
        var m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
        if (m) return '#' + (m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]);
        m = c.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
        if (!m) return '';
        return (
            '#' +
            [1, 2, 3]
                .map(function (i) {
                    return ('0' + Math.min(255, +m[i]).toString(16)).slice(-2);
                })
                .join('')
        );
    }
    function nomeCor(c) {
        var h = hexDe(c);
        if (!h) return '';
        for (var k in CORES) if (CORES[k] === h) return k;
        return '';
    }
    function htmlEditor(texto) {
        var t = String(texto || '');
        if (!t) return '';
        var h = paraHtml(t, []).replace(/\n/g, '<br>');
        return /\n$/.test(t) ? h + '<br>' : h;
    }
    function deEditor(raiz) {
        var runs = [],
            ult = raiz;
        while (ult && ult.lastChild) ult = ult.lastChild;
        var ignorar = ult && ult.nodeName === 'BR' ? ult : null;
        function fmtDe(no, f0) {
            var f = { c: f0.c, b: f0.b, i: f0.i, s: f0.s },
                tag = no.nodeName,
                e = no.style || {};
            if (tag === 'B' || tag === 'STRONG') f.b = true;
            if (tag === 'I' || tag === 'EM') f.i = true;
            if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') f.s = true;
            if (tag === 'FONT' && no.getAttribute('color')) f.c = nomeCor(no.getAttribute('color'));
            if (e.color) f.c = nomeCor(e.color);
            if (e.fontWeight) f.b = e.fontWeight === 'bold' || e.fontWeight === 'bolder' || +e.fontWeight >= 600;
            if (e.fontStyle) f.i = e.fontStyle === 'italic' || e.fontStyle === 'oblique';
            var td = e.textDecorationLine || e.textDecoration || '';
            if (/line-through/.test(td)) f.s = true;
            else if (/none/.test(td)) f.s = false;
            return f;
        }
        function chave(f) {
            return [f.c || '', f.b ? 'b' : '', f.i ? 'i' : '', f.s ? 's' : ''].join('|');
        }
        function nl() {
            runs.push({ t: '\n', f: { c: '', b: 0, i: 0, s: 0 }, k: 'nl' });
        }
        function anda(no, f) {
            if (no.nodeType === 3) {
                String(no.nodeValue)
                    .replace(/\u00a0/g, ' ')
                    .replace(/[\u200b\ufeff]/g, '')
                    .split('\n')
                    .forEach(function (p, i) {
                        if (i) nl();
                        if (p) runs.push({ t: p, f: f, k: chave(f) });
                    });
                return;
            }
            if (no.nodeType !== 1) return;
            if (no.nodeName === 'BR') {
                if (no !== ignorar) nl();
                return;
            }
            var bloco = /^(DIV|P|LI)$/.test(no.nodeName);
            if (bloco && runs.length && runs[runs.length - 1].k !== 'nl') nl();
            var g = fmtDe(no, f);
            for (var c = no.firstChild; c; c = c.nextSibling) anda(c, g);
        }
        anda(raiz, { c: '', b: false, i: false, s: false });
        var fim = [];
        runs.forEach(function (r) {
            var u = fim[fim.length - 1];
            if (u && u.k === r.k && r.k !== 'nl') u.t += r.t;
            else fim.push({ t: r.t, f: r.f, k: r.k });
        });
        return fim
            .map(function (r) {
                var f = r.f;
                if (r.k === 'nl' || (!f.c && !f.b && !f.i && !f.s)) return r.t;
                var m = r.t.match(/^(\s*)([\s\S]*?)(\s*)$/),
                    x = m[2];
                if (!x) return r.t;
                if (f.s) x = '~' + x + '~';
                if (f.i) x = '_' + x + '_';
                if (f.b) x = '*' + x + '*';
                if (f.c) x = '{c:' + f.c + '}' + x + '{/c}';
                return m[1] + x + m[3];
            })
            .join('');
    }
    function aplicarRico(ed, tipo, cor) {
        var d = ed.ownerDocument,
            w = d.defaultView || window,
            sel = w.getSelection && w.getSelection();
        if (d.activeElement !== ed) {
            if (!sel || !sel.rangeCount || !ed.contains(sel.anchorNode)) return;
            ed.focus();
        }
        try {
            d.execCommand('styleWithCSS', false, true);
        } catch (e) {}
        if (tipo === 'cor') d.execCommand('foreColor', false, cor ? CORES[cor] : w.getComputedStyle(ed).color);
        else d.execCommand(tipo === 'b' ? 'bold' : tipo === 'i' ? 'italic' : 'strikeThrough', false, null);
        ed.dispatchEvent(new Event('input', { bubbles: true }));
    }
    /* Troca o campo de texto por um editor que mostra a cor na hora. O <textarea> original continua
       guardando o texto com os códigos (assim o resto do portal não muda), mas fica escondido. */
    function editorRico(ta) {
        var d = ta.ownerDocument,
            desc = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value'),
            interno = false,
            ed = d.createElement('div');
        ed.className = ta.className + ' nf-rico';
        ed.setAttribute('contenteditable', 'true');
        ed.setAttribute('role', 'textbox');
        ed.setAttribute('aria-multiline', 'true');
        ed.setAttribute('aria-label', 'Bloco de notas livre');
        ed.setAttribute('spellcheck', 'true');
        ed.setAttribute('data-placeholder', ta.getAttribute('placeholder') || '');
        function pinta(v) {
            ed.innerHTML = htmlEditor(v);
            ed.classList.toggle('is-vazio', !v);
        }
        function emite() {
            var v = deEditor(ed);
            ed.classList.toggle('is-vazio', !v);
            if (v === desc.get.call(ta)) return;
            interno = true;
            ta.value = v;
            interno = false;
            ta.dispatchEvent(new Event('input', { bubbles: true }));
        }
        Object.defineProperty(ta, 'value', {
            configurable: true,
            get: function () {
                return desc.get.call(ta);
            },
            set: function (v) {
                v = v == null ? '' : String(v);
                desc.set.call(ta, v);
                if (!interno && deEditor(ed) !== v) pinta(v);
            }
        });
        ta.focus = function (o) {
            ed.focus(o);
        };
        ta.hidden = true;
        pinta(desc.get.call(ta));
        ed.addEventListener('input', emite);
        ed.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter' || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
            e.preventDefault();
            var dc = ed.ownerDocument;
            if (!dc.execCommand('insertLineBreak')) dc.execCommand('insertHTML', false, '<br>');
            emite();
        });
        ed.addEventListener('paste', function (e) {
            var cd = e.clipboardData || window.clipboardData;
            if (!cd) return;
            e.preventDefault();
            var dc = ed.ownerDocument;
            cd.getData('text')
                .replace(/\r/g, '')
                .split('\n')
                .forEach(function (p, i) {
                    if (i) dc.execCommand('insertLineBreak');
                    if (p) dc.execCommand('insertText', false, p);
                });
            emite();
        });
        ed.addEventListener('blur', function () {
            setTimeout(function () {
                var dc = ed.ownerDocument;
                if (!dc.hasFocus() || dc.activeElement === ed) return;
                var v = desc.get.call(ta);
                if (htmlEditor(v) !== ed.innerHTML) pinta(v);
            }, 0);
        });
        ed.__ta = ta;
        return ed;
    }
    function inserir(ta, txt) {
        var a = ta.selectionStart,
            b = ta.selectionEnd;
        ta.value = ta.value.slice(0, a) + txt + ta.value.slice(b);
        ta.setSelectionRange(a + txt.length, a + txt.length);
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        ta.focus();
    }
    window.PortalTextoChat = {
        rico: rico,
        CORES: CORES,
        livre: livre,
        modelo: modelo,
        preencher: preencher,
        paraHtml: paraHtml,
        paraChat: paraChat,
        aplicar: aplicar,
        inserir: inserir,
        editorRico: editorRico,
        htmlEditor: htmlEditor,
        deEditor: deEditor
    };
})();
