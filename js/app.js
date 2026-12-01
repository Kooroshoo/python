(() => {
'use strict';

/* ---------- Pages ---------- */
const PAGES = [
    { slug: '', file: 'content/home.md', nav: 'Overview' },
    { slug: 'day-1', file: 'content/day-1.md', day: 1, nav: 'Data structures', time: '~2 h', blurb: 'Stack, queue, heap, dict, set, grouping and dataclass, and their Big-O.' },
    { slug: 'day-2', file: 'content/day-2.md', day: 2, nav: 'Object-oriented programming', time: '~2 h', blurb: 'Classes, encapsulation, inheritance, abstraction, polymorphism, composition, dunder methods.' },
    { slug: 'day-3', file: 'content/day-3.md', day: 3, nav: 'Design patterns', time: '~2 h', blurb: 'Strategy, Factory, Dependency injection, Decorator, Observer, Adapter, Singleton.' },
    { slug: 'day-4', file: 'content/day-4.md', day: 4, nav: 'Build a system', time: '~1 h', blurb: 'Build a warehouse task manager.' },
    { slug: 'day-5', file: 'content/day-5.md', day: 5, nav: 'Debugging', time: '~2 h', blurb: 'The bugs interviewers plant most often, and how to fix them.' },
    { slug: 'day-6', file: 'content/day-6.md', day: 6, nav: 'Pythonic code', time: '~2 h', blurb: 'Pythonic idioms, generators, context managers, exceptions, concurrency and pytest.' },
    { slug: 'day-7', file: 'content/day-7.md', day: 7, nav: 'Mock interview', time: '1 h', blurb: 'One realistic interview: fix a codebase, then extend it as new requirements arrive.' },
    { slug: 'cheatsheet', file: 'content/cheatsheet.md', nav: 'Python cheat sheet', ref: true },
];
const DAYS = PAGES.filter(p => p.day);
const RUN_TIMEOUT_MS = 10000;

/* ---------- Small helpers ---------- */
const $ = sel => document.querySelector(sel);
const h = (tag, cls, html) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (html != null) el.innerHTML = html;
    return el;
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\w]+/g, '-').replace(/(^-|-$)/g, '');
const preText = (text, cls) => { const p = h('pre', cls); p.textContent = text; return p; };

const ICON = {
    code: '<svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg>',
    wrap: '<svg viewBox="0 0 24 24"><path d="M3 12h13M12 8l4 4-4 4M20 5v14"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h1"/></svg>',
    tick: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    run: '<svg viewBox="0 0 24 24"><path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.3-7.2a.8.8 0 0 0 0-1.4L8.2 4.1A.8.8 0 0 0 7 4.8z"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M3.5 4v5.5H9"/><path d="M4.4 14.5A8 8 0 1 0 6 7.2L3.5 9.5"/></svg>',
    bulb: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    file: '<svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4a1 1 0 0 0 1 1h4"/></svg>',
};
const iconBtn = (icon, title, label = '') => {
    const b = h('button', 'icon-btn' + (label ? ' labeled' : ''), ICON[icon] + (label ? `<span>${label}</span>` : ''));
    b.title = title;
    b.type = 'button';
    return b;
};

/* ---------- Persistence ---------- */
const Store = {
    key: 'pyprep:v1',
    data: (() => { try { return JSON.parse(localStorage.getItem('pyprep:v1')) || {}; } catch { return {}; } })(),
    get(k, fallback) { return k in this.data ? this.data[k] : fallback; },
    set(k, v) {
        if (v === undefined || v === null || v === false) delete this.data[k];
        else this.data[k] = v;
        clearTimeout(this._t);
        this._t = setTimeout(() => this.flush(), 150);
    },
    flush() {
        clearTimeout(this._t);
        try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch { /* quota */ }
    },
    reset() { clearTimeout(this._t); this.data = {}; localStorage.removeItem(this.key); },
};
window.addEventListener('pagehide', () => Store.flush());
// Keep several open tabs in sync instead of letting them overwrite each other.
window.addEventListener('storage', e => {
    if (e.key !== Store.key) return;
    try { Store.data = JSON.parse(e.newValue) || {}; } catch { Store.data = {}; }
    renderNav();
});
const markDone = (key, done) => { Store.set(`done:${key}`, done ? 1 : null); renderNav(); };
const isDone = key => !!Store.get(`done:${key}`);
function progressOf(slug) {
    const total = Store.get(`total:${slug}`, 0);
    // Old "Mark as covered" entries (":cov:") no longer count toward progress.
    const done = Object.keys(Store.data).filter(k => k.startsWith(`done:${slug}:`) && !k.includes(':cov:')).length;
    return { done: Math.min(done, total), total, pct: total ? Math.round(100 * Math.min(done, total) / total) : 0 };
}

/* ---------- Python runner (Pyodide in a worker) ---------- */
const Py = {
    worker: null, status: 'idle', pending: null, chain: Promise.resolve(), seq: 0,
    boot() {
        if (this.worker) return;
        this.status = 'loading';
        this.worker = new Worker('js/py-worker.js');
        this.readyP = new Promise((resolve, reject) => { this._ready = resolve; this._fail = reject; });
        this.readyP.catch(() => {});
        const fail = msg => { this.status = 'idle'; this.worker?.terminate(); this.worker = null; this._fail(new Error(msg)); };
        this.worker.onmessage = ({ data }) => {
            if (data.type === 'ready') { this.status = 'ready'; this._ready(); }
            else if (data.type === 'fatal') fail(data.error);
            else if (data.type === 'result' && this.pending) { const cb = this.pending; this.pending = null; cb(data.result); }
        };
        this.worker.onerror = e => fail(e.message || 'worker error');
    },
    run(code, tests, onLoading) {
        const job = this.chain.then(() => this._exec(code, tests, onLoading));
        this.chain = job.catch(() => {});
        return job;
    },
    async _exec(code, tests, onLoading) {
        this.boot();
        if (this.status !== 'ready' && onLoading) onLoading();
        try { await this.readyP; } catch (e) {
            return { stdout: '', error: `Could not load Python (${e.message}). Check your connection and try again.`, tests: null };
        }
        return new Promise(resolve => {
            const timer = setTimeout(() => {
                this.pending = null;
                this.worker.terminate();
                this.worker = null;
                this.status = 'idle';
                this.boot();
                resolve({ stdout: '', error: `Timed out after ${RUN_TIMEOUT_MS / 1000}s. Is there an infinite loop?`, tests: null });
            }, RUN_TIMEOUT_MS);
            this.pending = result => { clearTimeout(timer); resolve(result); };
            this.worker.postMessage({ id: ++this.seq, code, tests: tests || null });
        });
    },
};

/* ---------- Code box (matches the "</> Python  ⇥ ⧉ ▷ Run" card) ---------- */
function highlightInto(el, code) {
    if (window.CodeMirror?.runMode) CodeMirror.runMode(code, 'python', el);
    else el.textContent = code;
}

/* Detect "# ---- label" style section dividers so a big file can be edited
   as separate virtual files (one real buffer each), joined back into one
   script for Run/Check. */
function detectSections(code) {
    const lines = code.split('\n');
    const out = [];
    const re = /^#\s*-{3,}\s*(\S[\w .]*)\s*$/;
    lines.forEach((line, i) => {
        const m = line.match(re);
        if (m) out.push({ label: m[1].trim(), startLine: i });
    });
    return out.length >= 2 ? out : [];
}

function splitFiles(code, sections) {
    const lines = code.split('\n');
    const preamble = sections[0].startLine > 0 ? lines.slice(0, sections[0].startLine).join('\n').trim() : '';
    const names = [];
    const content = {};
    sections.forEach((s, i) => {
        const end = i + 1 < sections.length ? sections[i + 1].startLine : lines.length;
        const name = `${s.label.replace(/\s+/g, '_')}.py`;
        names.push(name);
        // Skip the divider comment line itself — it's only a boundary marker, not real code.
        let body = lines.slice(s.startLine + 1, end).join('\n').replace(/^\n+/, '');
        if (i === 0 && preamble) body = preamble + '\n\n' + body;
        content[name] = body;
    });

    // The last file is treated as the entry point (it's always the one that
    // uses everything defined above it). Show it first, with real-looking
    // imports from the others so it reads like a genuine project. These lines
    // are cosmetic (there's no real multi-module filesystem underneath), so
    // getCode() strips exactly this many lines back off before running.
    const mainName = names[names.length - 1];
    const topLevelNames = text => {
        const found = [];
        text.split('\n').forEach(line => {
            const m = line.match(/^(?:class|def)\s+(\w+)/) || line.match(/^([A-Z][A-Z0-9_]*)\s*=/);
            if (m) found.push(m[1]);
        });
        return found;
    };
    const importLines = names.slice(0, -1)
        .map(name => {
            const names2 = topLevelNames(content[name]);
            const mod = name.replace(/\.py$/, '');
            return names2.length ? `from ${mod} import ${names2.join(', ')}` : `import ${mod}`;
        });
    const importLineCounts = {};
    if (importLines.length) {
        // Strip a stale copy of exactly these generated import lines (e.g. from a
        // previous render), not just any import statement — the real code here
        // may legitimately start with its own `import`, which must not be stripped.
        const mainLines = content[mainName].split('\n');
        let cut = 0;
        while (cut < importLines.length && mainLines[cut] === importLines[cut]) cut++;
        if (cut === importLines.length) {
            while (cut < mainLines.length && mainLines[cut].trim() === '') cut++;
        } else {
            cut = 0;
        }
        content[mainName] = importLines.join('\n') + '\n\n' + mainLines.slice(cut).join('\n');
        importLineCounts[mainName] = importLines.length;
    }

    const order = [mainName, ...names.filter(n => n !== mainName)];
    return { names, order, content, importLineCounts };
}

class CodeBox {
    constructor(code, opts = {}) {
        this.opts = opts;
        this.code = code;
        this.wrap = false;
        const sections = opts.tabs !== false ? detectSections(code) : [];
        if (sections.length) {
            const split = splitFiles(code, sections);
            this.fileNames = split.names;
            this.tabOrder = split.order;
            this.fileContent = split.content;
            this.importLineCounts = split.importLineCounts;
            this.activeName = split.order[0];
        }
        this.el = h('div', 'code-wrap' + (opts.className ? ' ' + opts.className : ''));
        if (this.fileNames) {
            const tabsRow = h('div', 'file-tabs');
            this.tabEls = this.tabOrder.map(name => {
                const t = h('button', 'file-tab', esc(name));
                t.type = 'button';
                t.title = `Open ${name}`;
                t.onclick = () => this.switchFile(name);
                tabsRow.append(t);
                return t;
            });
            this.tabEls[0].classList.add('active');
            this.el.append(tabsRow);
        }
        this.card = h('div', 'code-card');
        const head = h('div', 'code-head' + (this.fileNames ? ' solo' : ''));
        if (!this.fileNames) {
            head.append(h('span', 'code-lang', ICON.code + `<span>${esc(opts.label || 'Python')}</span>`));
        }
        this.actions = h('div', 'code-actions');
        const wrapBtn = iconBtn('wrap', 'Toggle line wrap');
        wrapBtn.onclick = () => this.toggleWrap(wrapBtn);
        const copyBtn = iconBtn('copy', 'Copy code');
        copyBtn.onclick = () => navigator.clipboard.writeText(this.getActiveCode()).then(() => {
            copyBtn.innerHTML = ICON.tick;
            setTimeout(() => { copyBtn.innerHTML = ICON.copy; }, 1500);
        });
        this.actions.append(wrapBtn, copyBtn);
        (opts.buttons || []).forEach(b => this.actions.append(b));
        if (opts.runnable !== false) {
            this.runBtn = iconBtn('run', 'Run (Ctrl+Enter)', 'Run');
            this.runBtn.classList.add('run-btn');
            this.runBtn.onclick = () => this.run();
            this.actions.append(this.runBtn);
        }
        head.append(this.actions);
        this.body = h('div', 'code-body');
        this.out = h('div', 'code-output');
        this.out.hidden = true;
        this.card.append(head, this.body, this.out);
        this.el.append(this.card);
        const initial = this.fileNames ? this.fileContent[this.activeName] : code;
        opts.live ? this.mountEditor(initial) : this.mountStatic(initial);
        this.initialCode = this.getCode();
    }
    mountStatic(code) {
        const pre = h('pre', 'cm-static cm-s-pyprep' + (this.wrap ? ' wrap' : ''));
        highlightInto(pre, code);
        this.body.append(pre);
        if (this.opts.editable !== false) {
            pre.title = 'Click to edit';
            pre.addEventListener('mousedown', e => this.upgrade(e), { once: true });
        }
    }
    getActiveCode() {
        if (this.cm) return this.cm.getValue();
        if (this.fileNames) return this.fileContent[this.activeName];
        return this.code;
    }
    switchFile(name) {
        if (name === this.activeName) return;
        if (this.cm) this.fileContent[this.activeName] = this.cm.getValue();
        this.activeName = name;
        this.tabEls.forEach((t, i) => t.classList.toggle('active', this.tabOrder[i] === name));
        if (this.cm) this.cm.setValue(this.fileContent[name]);
        else { this.body.innerHTML = ''; this.mountStatic(this.fileContent[name]); }
    }
    upgrade(e) {
        this.body.innerHTML = '';
        this.mountEditor(this.getActiveCode());
        if (e) {
            requestAnimationFrame(() => {
                this.cm.focus();
                this.cm.setCursor(this.cm.coordsChar({ left: e.clientX, top: e.clientY }, 'window'));
            });
        }
    }
    mountEditor(code) {
        const keys = {
            Tab: cm => (cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection('    ')),
            'Shift-Tab': 'indentLess',
            'Ctrl-Enter': () => this.run(), 'Cmd-Enter': () => this.run(),
        };
        if (this.opts.onCheck) {
            keys['Shift-Ctrl-Enter'] = () => this.opts.onCheck();
            keys['Shift-Cmd-Enter'] = () => this.opts.onCheck();
        }
        this.cm = CodeMirror(this.body, {
            value: code, mode: 'python', theme: 'pyprep', indentUnit: 4, tabSize: 4,
            lineWrapping: this.wrap, viewportMargin: Infinity, matchBrackets: true,
            lineNumbers: !!this.opts.lineNumbers, extraKeys: keys,
        });
        this.cm.on('change', () => {
            this.code = this.cm.getValue();
            if (this.fileNames) this.fileContent[this.activeName] = this.code;
            if (this.opts.onChange) this.opts.onChange(this.getCode());
        });
    }
    getCode() {
        if (this.fileNames) {
            if (this.cm) this.fileContent[this.activeName] = this.cm.getValue();
            // Remember where each file lands in the combined script, so error
            // line numbers can be mapped back to the file and line in its tab.
            this.lineMap = [];
            let start = 1;
            const code = this.fileNames.map(n => {
                const text = this.fileContent[n];
                const lines = text.split('\n');
                let cut = 0;
                if (this.importLineCounts[n]) {
                    cut = this.importLineCounts[n];
                    while (cut < lines.length && lines[cut].trim() === '') cut++;
                }
                const kept = lines.length - cut;
                this.lineMap.push({ name: n, start, end: start + kept - 1, cut });
                start += kept;
                return lines.slice(cut).join('\n');
            }).join('\n');
            return code;
        }
        return this.cm ? this.cm.getValue() : this.code;
    }
    // Like getCode(), but keeps the "# --- name" dividers so the tabs survive a save and reload.
    getSource() {
        if (!this.fileNames) return this.getCode();
        if (this.cm) this.fileContent[this.activeName] = this.cm.getValue();
        return this.fileNames.map(n => {
            const lines = this.fileContent[n].split('\n');
            let cut = this.importLineCounts[n] || 0;
            if (cut) while (cut < lines.length && lines[cut].trim() === '') cut++;
            return `# --- ${n.replace(/\.py$/, '')}\n` + lines.slice(cut).join('\n').replace(/\s+$/, '');
        }).join('\n\n\n');
    }
    // Replace the entry-point file (the last one) and show it.
    setMainFile(text) {
        const src = this.getSource();
        const sections = detectSections(src);
        if (!sections.length) return;
        const lines = src.split('\n');
        this.setCode(lines.slice(0, sections[sections.length - 1].startLine + 1).join('\n') + '\n' + text);
    }
    // "line 46" in the combined script -> "scheduler.py, line 21" as shown in the tab.
    mapLines(text) {
        if (!text || !this.lineMap) return text;
        return text.replace(/\bline (\d+)/g, (m, num) => {
            const n = Number(num);
            const f = this.lineMap.find(e => n >= e.start && n <= e.end);
            return f ? `${f.name}, line ${n - f.start + 1 + f.cut}` : m;
        });
    }
    setCode(code) {
        this.code = code;
        const sections = this.opts.tabs !== false ? detectSections(code) : [];
        if (sections.length) {
            const split = splitFiles(code, sections);
            this.fileNames = split.names;
            this.tabOrder = split.order;
            this.fileContent = split.content;
            this.importLineCounts = split.importLineCounts;
            this.activeName = split.order[0];
            if (this.tabEls) this.tabEls.forEach((t, i) => t.classList.toggle('active', i === 0));
        }
        const active = this.fileNames ? this.fileContent[this.activeName] : code;
        if (this.cm) this.cm.setValue(active);
        else { this.body.innerHTML = ''; this.mountStatic(active); }
    }
    toggleWrap(btn) {
        this.wrap = !this.wrap;
        btn.classList.toggle('on', this.wrap);
        if (this.cm) this.cm.setOption('lineWrapping', this.wrap);
        else this.body.querySelector('pre').classList.toggle('wrap', this.wrap);
    }
    setBusy(busy) { this.el.querySelectorAll('.run-btn, .check-btn').forEach(b => { b.disabled = busy; }); }
    showLoading(msg) {
        this.out.hidden = false;
        this.out.innerHTML = `<div class="out-status"><span class="spinner"></span>${esc(msg)}</div>`;
    }
    showOutput(res, { hideEmpty = false, skipError = false } = {}) {
        this.out.innerHTML = '';
        if (res.stdout) this.out.append(h('div', 'out-label', 'Output'), preText(res.stdout));
        if (res.error && !skipError) this.out.append(h('div', 'out-label err', 'Error'), preText(this.mapLines(res.error), 'err'));
        const empty = !this.out.childElementCount;
        if (empty && !hideEmpty) this.out.append(h('div', 'out-empty', 'No output. Use <code>print()</code> to see values.'));
        this.out.hidden = empty && hideEmpty;
    }
    async run() {
        this.setBusy(true);
        this.showLoading('Running…');
        const res = await Py.run(this.getCode(), null, () => this.showLoading('Loading Python (first run downloads ~10 MB)…'));
        this.showOutput(res);
        this.setBusy(false);
    }
}

function staticBlock(text, label) {
    const card = h('div', 'code-card plain');
    card.append(h('div', 'code-head', `<span class="code-lang">${esc(label)}</span>`));
    card.append(preText(text, 'plain-pre'));
    return card;
}

/* ---------- Markdown → HTML with widget slots ---------- */
let widgetSink = [];
const md = new marked.Marked({
    gfm: true,
    renderer: {
        code({ text, lang }) {
            const [name = '', ...flags] = (lang || '').trim().split(/\s+/);
            const idx = widgetSink.push({ lang: name.toLowerCase(), flags, text }) - 1;
            return `<div class="widget-slot" data-w="${idx}"></div>`;
        },
    },
});
const plainMd = new marked.Marked({ gfm: true });

function renderPlain(text, opts = {}) {
    const div = h('div', 'md', plainMd.parse(text));
    div.querySelectorAll('pre > code').forEach(code => {
        const lang = (code.className.match(/language-(\w+)/) || [])[1];
        const box = lang === 'python' || lang === 'py'
            ? new CodeBox(code.textContent.replace(/\n$/, ''), { runnable: opts.runnable !== false && !code.textContent.includes('>>>') }).el
            : staticBlock(code.textContent.replace(/\n$/, ''), lang === 'output' ? 'Output' : (lang || 'Text'));
        code.parentElement.replaceWith(box);
    });
    return div;
}

/* ---------- Quiz ---------- */
function parseQuiz(text) {
    const qs = [];
    let cur = null, inCode = false;
    for (const line of text.split('\n')) {
        if (inCode) {
            if (line.trim() === '~~~') inCode = false; else cur.code.push(line);
            continue;
        }
        let m;
        if (line.trim() === '~~~' && cur) inCode = true;
        else if ((m = line.match(/^\?\s+(.*)/))) qs.push(cur = { q: m[1], code: [], options: [], explain: '' });
        else if (cur && (m = line.match(/^([*-])\s+(.*)/))) cur.options.push({ text: m[2], correct: m[1] === '*' });
        else if (cur && (m = line.match(/^>\s?(.*)/))) cur.explain += (cur.explain ? ' ' : '') + m[1];
        else if (cur && line.trim() && !cur.options.length) cur.q += ' ' + line.trim();
    }
    return qs;
}

function buildQuiz(text, ctx) {
    const qs = parseQuiz(text);
    const quizIdx = ctx.quizCount++;
    ctx.total += qs.length;
    const key = qi => `quiz:${ctx.slug}:${quizIdx}:${qi}`;
    const doneKey = qi => `${ctx.slug}:qz:${quizIdx}:${qi}`;
    const isAnswered = qi => Store.get(key(qi)) != null;
    const isCorrect = qi => { const c = Store.get(key(qi)); return c != null && qs[qi].options[c]?.correct; };

    const wrap = h('div', 'quiz');
    const score = h('span', 'quiz-score');
    const retry = h('button', 'text-btn', 'Retry');
    retry.type = 'button';
    const count = h('span', 'quiz-count');
    const head = h('div', 'quiz-head', '');
    head.append(h('span', 'quiz-title', 'Quiz'), count, score, retry);

    const dots = h('div', 'quiz-dots');
    const dotEls = qs.map((_, qi) => {
        const d = h('button', 'quiz-dot');
        d.type = 'button';
        d.title = `Question ${qi + 1} of ${qs.length}`;
        d.onclick = () => show(qi);
        dots.append(d);
        return d;
    });

    const body = h('div', 'quiz-body');
    const prevBtn = h('button', 'pill-btn ghost', '← Previous');
    const nextBtn = h('button', 'pill-btn', 'Next →');
    prevBtn.type = nextBtn.type = 'button';
    const nav = h('div', 'quiz-nav', '');
    nav.append(prevBtn, nextBtn);
    wrap.append(head, dots, body, nav);

    const updateHeader = () => {
        const answered = qs.filter((_, i) => isAnswered(i)).length;
        const correct = qs.filter((_, i) => isCorrect(i)).length;
        score.textContent = answered ? `${correct}/${qs.length} correct` : '';
        retry.hidden = !answered;
        dotEls.forEach((d, i) => {
            d.classList.toggle('done', isAnswered(i));
            d.classList.toggle('correct', isCorrect(i));
            d.classList.toggle('wrong', isAnswered(i) && !isCorrect(i));
        });
    };

    let idx = 0;
    function renderQuestion(qi) {
        const q = qs[qi];
        const box = h('div', 'q');
        box.append(h('div', 'q-text', plainMd.parseInline(q.q)));
        if (q.code.length) box.append(new CodeBox(q.code.join('\n'), { label: 'Python', runnable: false }).el);
        const opts = h('div', 'q-options');
        const explain = h('div', 'q-explain');
        explain.hidden = true;
        const buttons = q.options.map((o, oi) => {
            const b = h('button', 'q-opt', `<span class="q-letter">${String.fromCharCode(65 + oi)}</span><span>${plainMd.parseInline(o.text)}</span>`);
            b.type = 'button';
            b.onclick = () => {
                if (isAnswered(qi)) return;
                Store.set(key(qi), oi);
                markDone(doneKey(qi), o.correct);
                paint();
                updateHeader();
            };
            opts.append(b);
            return b;
        });
        const paint = () => {
            const chosen = Store.get(key(qi));
            const answered = chosen != null;
            box.classList.toggle('answered', answered);
            buttons.forEach((b, oi) => {
                b.disabled = answered;
                b.classList.toggle('correct', answered && q.options[oi].correct);
                b.classList.toggle('wrong', answered && oi === chosen && !q.options[oi].correct);
            });
            explain.hidden = !answered;
            if (answered) {
                const ok = q.options[chosen]?.correct;
                explain.className = 'q-explain ' + (ok ? 'good' : 'bad');
                explain.innerHTML = `<strong>${ok ? 'Correct!' : 'Not quite.'}</strong> ${plainMd.parseInline(q.explain || '')}`;
            }
        };
        box.append(opts, explain);
        paint();
        body.innerHTML = '';
        body.append(box);
    }

    function show(qi) {
        idx = Math.max(0, Math.min(qs.length - 1, qi));
        count.textContent = `Question ${idx + 1} of ${qs.length}`;
        dotEls.forEach((d, i) => d.classList.toggle('active', i === idx));
        prevBtn.disabled = idx === 0;
        nextBtn.disabled = idx === qs.length - 1;
        renderQuestion(idx);
    }

    prevBtn.onclick = () => show(idx - 1);
    nextBtn.onclick = () => show(idx + 1);
    retry.onclick = () => {
        qs.forEach((_, i) => { Store.set(key(i), null); markDone(doneKey(i), false); });
        updateHeader();
        show(0);
    };

    updateHeader();
    const firstUnanswered = qs.findIndex((_, i) => !isAnswered(i));
    show(firstUnanswered === -1 ? 0 : firstUnanswered);
    return wrap;
}

/* ---------- Tabs: group several code examples under switchable tabs ---------- */
function parseTabs(text) {
    const tabs = [];
    for (const line of text.split('\n')) {
        const m = line.match(/^@@\s*tab\s+(.*)$/);
        if (m) tabs.push({ label: m[1].trim(), lines: [] });
        else if (tabs.length) tabs[tabs.length - 1].lines.push(line);
    }
    return tabs.map(t => ({ label: t.label, body: t.lines.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '') }));
}

function buildTabs(text) {
    const tabs = parseTabs(text);
    const wrap = h('div', 'tabset');
    const bar = h('div', 'tab-bar');
    const pane = h('div', 'tab-pane');
    wrap.append(bar, pane);
    const btns = tabs.map((tab, i) => {
        const b = h('button', 'tab-btn', esc(tab.label));
        b.type = 'button';
        b.onclick = () => select(i);
        bar.append(b);
        return b;
    });
    function select(i) {
        btns.forEach((b, bi) => b.classList.toggle('active', bi === i));
        pane.innerHTML = '';
        pane.append(renderPlain(tabs[i].body));
    }
    select(0);
    return wrap;
}

/* ---------- Drill: carousel of small exercises, like the quiz but for code fixes ---------- */
function parseDrill(text) {
    const m = text.match(/^@@\s*title\s+(.*)\n/);
    const title = m ? m[1].trim() : 'Drill';
    const body = m ? text.slice(m[0].length) : text;
    return { title, chunks: body.split(/^@@@\s*$/m).map(c => c.trim()).filter(Boolean) };
}

function buildDrill(text, ctx) {
    const { title, chunks } = parseDrill(text);
    const panes = chunks.map(chunk => buildExercise(chunk, ctx));

    const wrap = h('div', 'quiz drill');
    const count = h('span', 'quiz-count');
    const score = h('span', 'quiz-score');
    const head = h('div', 'quiz-head', '');
    head.append(h('span', 'quiz-title', esc(title)), count, score);

    const dots = h('div', 'quiz-dots');
    const dotEls = panes.map((_, i) => {
        const d = h('button', 'quiz-dot');
        d.type = 'button';
        d.title = `Exercise ${i + 1} of ${panes.length}`;
        d.onclick = () => show(i);
        dots.append(d);
        return d;
    });

    const body = h('div', 'quiz-body drill-body');
    panes.forEach(el => { el.hidden = true; body.append(el); });

    const prevBtn = h('button', 'pill-btn ghost', '← Previous');
    const nextBtn = h('button', 'pill-btn', 'Next →');
    prevBtn.type = nextBtn.type = 'button';
    const nav = h('div', 'quiz-nav', '');
    nav.append(prevBtn, nextBtn);

    wrap.append(head, dots, body, nav);

    const updateHeader = () => {
        const solved = panes.filter(el => el.classList.contains('passed')).length;
        score.textContent = solved ? `${solved}/${panes.length} solved` : '';
        dotEls.forEach((d, i) => d.classList.toggle('done', panes[i].classList.contains('passed')));
    };

    let idx = 0;
    function show(i) {
        idx = Math.max(0, Math.min(panes.length - 1, i));
        count.textContent = `Exercise ${idx + 1} of ${panes.length}`;
        panes.forEach((el, pi) => { el.hidden = pi !== idx; });
        dotEls.forEach((d, pi) => d.classList.toggle('active', pi === idx));
        prevBtn.disabled = idx === 0;
        nextBtn.disabled = idx === panes.length - 1;
        panes[idx].querySelectorAll('.CodeMirror').forEach(cm => cm.CodeMirror.refresh());
    }

    prevBtn.onclick = () => show(idx - 1);
    nextBtn.onclick = () => show(idx + 1);

    const observer = new MutationObserver(updateHeader);
    panes.forEach(el => observer.observe(el, { attributes: true, attributeFilter: ['class'] }));

    updateHeader();
    const firstUnsolved = panes.findIndex(el => !el.classList.contains('passed'));
    show(firstUnsolved === -1 ? 0 : firstUnsolved);
    return wrap;
}

/* ---------- Exercise ---------- */
function parseExercise(text) {
    const spec = { sections: {}, stages: [] };
    let section = null;
    let stageTarget = null;
    for (const line of text.split('\n')) {
        // "@@ stage Title" starts a requirement that unlocks after the previous stage passes.
        // An "@@ hint", "@@ main" or "@@ solution" right after a stage belongs to that stage;
        // "main" replaces main.py when the stage unlocks.
        const st = line.match(/^@@\s*stage\s+(.+)$/);
        if (st) {
            spec.stages.push({ title: st[1].trim(), lines: [], hint: [], main: [], solution: [] });
            section = null;
            stageTarget = 'lines';
            continue;
        }
        const m = line.match(/^@@\s*(\w+)\s*$/);
        const sub = m && m[1].toLowerCase();
        if (stageTarget && ['hint', 'main', 'solution'].includes(sub)) { stageTarget = sub; continue; }
        if (m) { section = m[1].toLowerCase(); spec.sections[section] = []; stageTarget = null; continue; }
        if (stageTarget) { spec.stages[spec.stages.length - 1][stageTarget].push(line); continue; }
        if (section) spec.sections[section].push(line);
        else {
            const kv = line.match(/^(\w+):\s*(.*)$/);
            if (kv) spec[kv[1].toLowerCase()] = kv[2].trim();
        }
    }
    for (const k in spec.sections) spec.sections[k] = spec.sections[k].join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
    spec.stages.forEach(st => {
        st.text = st.lines.join('\n').trim();
        st.hint = st.hint.join('\n').trim();
        st.main = st.main.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
        st.solution = st.solution.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
        delete st.lines;
    });
    return spec;
}

const KIND_LABEL = { build: 'Live coding', fix: 'Bug hunt', review: 'Code review', mock: 'Mock interview' };

function buildTimer(minutes, key) {
    const bar = h('div', 'timer');
    const display = h('span', 'timer-display');
    const start = h('button', 'pill-btn', 'Start timer');
    const reset = h('button', 'text-btn', 'Reset');
    start.type = reset.type = 'button';
    bar.append(h('span', 'timer-icon', ICON.clock), display, start, reset);
    let handle;
    const tick = () => {
        const end = Store.get(key);
        const left = end ? Math.max(0, end - Date.now()) : minutes * 60000;
        const mm = String(Math.floor(left / 60000)).padStart(2, '0');
        const ss = String(Math.floor(left / 1000) % 60).padStart(2, '0');
        display.textContent = `${mm}:${ss}`;
        bar.classList.toggle('running', !!end && left > 0);
        bar.classList.toggle('over', !!end && left === 0);
        start.hidden = !!end;
        reset.hidden = !end;
        if (end && left === 0) { display.textContent = "Time's up — summarise your changes"; clearInterval(handle); }
    };
    start.onclick = () => { Store.set(key, Date.now() + minutes * 60000); clearInterval(handle); handle = setInterval(tick, 500); tick(); };
    reset.onclick = () => { Store.set(key, null); clearInterval(handle); tick(); };
    if (Store.get(key)) handle = setInterval(tick, 500);
    tick();
    return bar;
}

function renderTestResults(fb, res, okTitle) {
    fb.hidden = false;
    fb.innerHTML = '';
    if (res.error) {
        fb.className = 'feedback bad';
        fb.append(h('p', 'fb-title', 'Your code raised an error before the checks could run.'), preText(res.error, 'err'));
        return false;
    }
    const tests = res.tests || [];
    const passed = tests.filter(t => t.passed).length;
    const ok = tests.length > 0 && passed === tests.length;
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    fb.append(h('p', 'fb-title', ok
        ? (okTitle || 'Exactly right! ✅ Your code is correct.')
        : `${passed} of ${tests.length} checks passed. Keep going!`));
    // Tests named test_1_..., test_2_... belong to numbered stages.
    const numbered = tests.length > 0 && tests.every(t => /^\d+\s/.test(t.name));
    const stages = new Map();
    if (numbered) {
        tests.forEach(t => {
            const n = t.name.match(/^\d+/)[0];
            stages.set(n, (stages.get(n) ?? true) && t.passed);
        });
    }
    if (stages.size > 1) {
        fb.append(h('p', 'step-summary', [...stages]
            .map(([n, ok]) => `Stage ${n} ${ok ? '✓' : '✗'}`).join(' · ')));
    }
    const list = h('ul', 'test-list');
    tests.forEach(t => {
        const name = numbered ? t.name.replace(/^(\d+)\s+/, 'Stage $1: ') : t.name;
        const li = h('li', t.passed ? 'pass' : 'fail', `<span class="t-mark">${t.passed ? '✓' : '✗'}</span><span>${esc(name)}</span>`);
        if (!t.passed && t.message) li.append(preText(t.message, 'err'));
        list.append(li);
    });
    fb.append(list);
    return ok;
}

function buildExercise(text, ctx) {
    const spec = parseExercise(text);
    const s = spec.sections;
    const id = 'ex-' + slugify(spec.title || `exercise-${ctx.total}`);
    const key = `${ctx.slug}:ex:${id}`;
    ctx.total++;
    const starter = s.starter || '';
    const el = h('section', 'exercise');
    el.id = id;
    const head = h('div', 'ex-head');
    const status = h('span', 'status-pill', 'Passed');
    const headRight = h('div', 'ex-head-right');
    headRight.append(status, spec.timer ? buildTimer(Number(spec.timer), `timer:${key}`) : '');
    head.append(
        h('span', `kind kind-${spec.kind || 'build'}`, KIND_LABEL[spec.kind] || 'Exercise'),
        (spec.time && !spec.timer) ? h('span', 'ex-time', ICON.clock + esc(spec.time)) : '',
        spec.difficulty ? h('span', `difficulty difficulty-${spec.difficulty}`, esc(spec.difficulty)) : '',
        headRight,
    );
    el.append(head, h('h3', 'ex-title', esc(spec.title || 'Exercise')));
    if (s.prompt) el.append(renderPlain(s.prompt));

    // Staged exercises reveal one requirement at a time; checks for later stages stay hidden.
    const stages = spec.stages;
    const stageKey = `stage:${key}`;
    const firstStage = () => (isDone(key) ? stages.length : 1);
    let unlocked = Math.min(Math.max(Number(Store.get(stageKey, 0)) || firstStage(), 1), stages.length);
    const stageWrap = h('div', 'ex-stages');
    const stageEls = [];
    const paintStages = () => {
        stageWrap.innerHTML = '';
        stageEls.length = 0;
        stages.slice(0, unlocked).forEach((st, i) => {
            const done = i < unlocked - 1 || isDone(key);
            const block = h('div', 'ex-stage' + (done ? ' done' : ''));
            block.append(
                h('h4', 'ex-stage-title', `Stage ${i + 1}: ${esc(st.title)}${done ? ' <span class="ex-stage-done">✓</span>' : ''}`),
                renderPlain(st.text, { runnable: false }),
            );
            stageWrap.append(block);
            stageEls.push(block);
        });
    };
    if (stages.length) { paintStages(); el.append(stageWrap); }
    const stageOf = t => Number((t.name.match(/^(\d+)\s/) || [])[1]) || 0;

    const hasTests = !!s.tests;
    const checkBtn = h('button', 'icon-btn labeled check-btn', ICON.tick + '<span>Check</span>');
    checkBtn.type = 'button';
    checkBtn.title = 'Run the hidden checks (Ctrl+Shift+Enter)';
    const feedback = h('div', 'feedback');
    feedback.hidden = true;

    const check = async () => {
        box.setBusy(true);
        feedback.hidden = true;
        box.showLoading('Checking…');
        const res = await Py.run(box.getCode(), s.tests, () => box.showLoading('Loading Python (first run downloads ~10 MB)…'));
        box.showOutput(res, { hideEmpty: true, skipError: true });
        res.error = box.mapLines(res.error);
        (res.tests || []).forEach(t => { t.message = box.mapLines(t.message); });
        let okTitle = null;
        let finished = true;
        let next = null;
        if (stages.length && !res.error) {
            res.tests = (res.tests || []).filter(t => stageOf(t) <= unlocked);
            const stageOk = res.tests.length > 0 && res.tests.every(t => t.passed);
            if (stageOk && unlocked < stages.length) {
                unlocked++;
                const newMain = stages[unlocked - 1].main;
                okTitle = `Stage ${unlocked - 1} done ✅ Next request: Stage ${unlocked}, above the editor.`
                    + (newMain ? ' main.py has been updated for it.' : '');
                Store.set(stageKey, unlocked);
                paintStages();
                hideHint();
                if (newMain) box.setMainFile(newMain);
                next = stageEls[stageEls.length - 1];
                finished = false;
            }
        }
        const ok = renderTestResults(feedback, res, okTitle);
        if (ok && finished) { markDone(key, true); paintStatus(); paintStages(); }
        box.setBusy(false);
        (next || feedback).scrollIntoView({ behavior: 'smooth', block: next ? 'start' : 'nearest' });
    };

    const box = new CodeBox(Store.get(`code:${key}`, starter), {
        live: true, lineNumbers: true, label: spec.file || 'solution.py', className: 'exercise-box',
        buttons: hasTests ? [checkBtn] : [],
        onChange: () => {
            const src = box.getSource();
            Store.set(`code:${key}`, src === box.initialSource ? null : src);
        },
        onCheck: hasTests ? check : null,
    });
    checkBtn.onclick = check;
    box.initialSource = box.getSource();
    el.append(box.el, feedback);

    const tools = h('div', 'ex-tools');
    const resetBtn = iconBtn('reset', 'Restore the starter code', 'Reset');
    resetBtn.onclick = () => {
        if (box.getCode() !== box.initialCode && !confirm('Replace your code with the starter code?')) return;
        box.setCode(starter);
        Store.set(`code:${key}`, null);
        if (stages.length) { unlocked = firstStage(); Store.set(stageKey, null); paintStages(); hideHint(); }
        feedback.hidden = true;
        box.out.hidden = true;
    };
    tools.append(resetBtn);
    const extra = h('div', 'ex-extra');
    // Staged exercises show the hint for the current stage only.
    const currentHint = () => (stages.length ? stages[unlocked - 1].hint : s.hint);
    let hint = null;
    let sol = null;
    let solFor = 0;
    const hideHint = () => { if (hint) hint.hidden = true; if (sol) sol.hidden = true; };
    if (s.hint || stages.some(st => st.hint)) {
        const hintBtn = iconBtn('bulb', 'Show a hint', 'Hint');
        hintBtn.onclick = () => {
            if (hint && !hint.hidden) { hint.hidden = true; return; }
            const fresh = renderPlain(currentHint() || 'No hint for this stage.');
            fresh.classList.add('hint');
            if (hint) hint.replaceWith(fresh); else extra.prepend(fresh);
            hint = fresh;
        };
        tools.append(hintBtn);
    }
    if (s.solution) {
        const solBtn = iconBtn('eye', 'Show the reference solution', 'Solution');
        solBtn.onclick = () => {
            const n = stages.length ? unlocked : 0;
            const code = (n && stages[n - 1].solution) || s.solution;
            if (sol && !sol.hidden) { sol.hidden = true; return; }
            if (sol && solFor === n) { sol.hidden = false; return; }
            const warning = spec.kind === 'mock'
                ? 'An interviewer wouldn\u2019t show you this. Finish the stages or let the timer run out first. Show the solution anyway?'
                : 'Give it a real try first: interviews reward the attempt. Show the solution anyway?';
            if (!isDone(key) && !confirm(warning)) return;
            const fresh = h('div', 'solution');
            fresh.append(h('div', 'solution-label', n ? `Reference solution · Stage ${n}` : 'Reference solution'), new CodeBox(code, { label: 'Python' }).el);
            if (s.notes) fresh.append(renderPlain(s.notes));
            if (sol) sol.replaceWith(fresh); else extra.append(fresh);
            sol = fresh;
            solFor = n;
        };
        tools.append(solBtn);
    }
    tools.append(h('span', 'kbd-hint', hasTests ? 'Ctrl+Enter run · Ctrl+Shift+Enter check' : 'Ctrl+Enter run'));
    el.append(tools, extra);

    if (s.followup) {
        const followup = renderPlain(s.followup);
        followup.classList.add('ex-followup');
        followup.prepend(h('div', 'ex-followup-label', 'Solved — here\u2019s what an interviewer might ask next'));
        el.append(followup);
    }

    const paintStatus = () => { status.hidden = !isDone(key); el.classList.toggle('passed', isDone(key)); };
    paintStatus();
    return el;
}

/* ---------- Page rendering ---------- */
const content = $('#content');
const cache = new Map();
let current = null;

async function fetchText(file) {
    if (!cache.has(file)) {
        cache.set(file, fetch(file, { cache: 'no-cache' }).then(r => (r.ok ? r.text() : Promise.reject(new Error(`${file}: ${r.status}`)))));
    }
    return cache.get(file);
}

function prepareMarkdown(text) {
    return text
        .replace(/^---[\r\n]+[\s\S]*?[\r\n]+---[\r\n]*/, '')
        .replace(/[ \t]*\{\s*(?:\.[\w-]+\s*)+\}/g, '');
}

async function renderPage(page) {
    content.innerHTML = '<div class="loading"><span class="spinner"></span>Loading…</div>';
    let text;
    try { text = prepareMarkdown(await fetchText(page.file)); } catch (e) {
        content.innerHTML = `<div class="feedback bad"><p class="fb-title">Could not load this page.</p><pre class="err">${esc(e.message)}\n\nServe the folder over HTTP (e.g. "python -m http.server") instead of opening index.html directly.</pre></div>`;
        return;
    }
    widgetSink = [];
    const html = md.parse(text);
    const widgets = widgetSink;
    content.innerHTML = html;
    content.className = 'content' + (page.ref ? ' reference' : '');
    const ctx = { slug: page.slug || 'home', total: 0, quizCount: 0 };

    if (page.day) {
        const h1 = content.querySelector('h1');
        if (h1) h1.insertAdjacentHTML('beforebegin', `<div class="eyebrow">Day ${page.day} of 7 · ${esc(page.time)}</div>`);
    }

    const used = new Set();
    content.querySelectorAll('h1, h2, h3').forEach(el => {
        let id = slugify(el.textContent) || 'section';
        while (used.has(id)) id += '-x';
        used.add(id);
        el.id = id;
    });

    content.querySelectorAll('.widget-slot').forEach(slot => {
        const w = widgets[Number(slot.dataset.w)];
        let el;
        if (w.lang === 'quiz') el = buildQuiz(w.text, ctx);
        else if (w.lang === 'exercise') el = buildExercise(w.text, ctx);
        else if (w.lang === 'tabs') el = buildTabs(w.text);
        else if (w.lang === 'drill') el = buildDrill(w.text, ctx);
        else if (w.lang === 'python' || w.lang === 'py') {
            el = new CodeBox(w.text, { runnable: !w.flags.includes('norun') && !w.text.includes('>>>') }).el;
        }
        else el = staticBlock(w.text, w.lang === 'output' ? 'Output' : (w.lang || 'Text'));
        slot.replaceWith(el);
    });
    // CodeMirror can't measure while detached, so refresh editors once they're in the page.
    content.querySelectorAll('.CodeMirror').forEach(el => el.CodeMirror.refresh());

    content.querySelectorAll('li > input[type=checkbox]').forEach((box, i) => {
        const key = `chk:${ctx.slug}:${i}`;
        box.disabled = false;
        box.checked = !!Store.get(key);
        box.onchange = () => Store.set(key, box.checked ? 1 : null);
        box.parentElement.classList.add('task-item');
    });
    content.querySelectorAll('table').forEach(t => {
        const wrap = h('div', 'table-wrap');
        t.replaceWith(wrap);
        wrap.append(t);
    });

    if (page.day) Store.set(`total:${page.slug}`, ctx.total);
    if (!page.slug) hydrateHome();
    renderPager(page);
    renderNav();
    if (page.day) setTimeout(() => Py.boot(), 1500);
}

function hydrateHome() {
    const grid = $('#day-cards');
    if (grid) {
        grid.innerHTML = '';
        DAYS.forEach(d => {
            const p = progressOf(d.slug);
            const card = h('a', 'day-card');
            card.href = `#/${d.slug}`;
            card.innerHTML = `
                <div class="day-card-top"><span class="day-num">Day ${d.day}</span><span class="day-time">${esc(d.time)}</span></div>
                <div class="day-card-title">${esc(d.nav)}</div>
                <p>${esc(d.blurb)}</p>
                <div class="bar"><i style="width:${p.pct}%"></i></div>
                <div class="day-card-foot">${p.total ? `${p.pct}% complete` : 'Not started'}</div>`;
            grid.append(card);
        });
    }
    const reset = $('#reset-progress');
    if (reset) {
        reset.onclick = () => {
            if (!confirm('Erase all progress, quiz answers and saved code?')) return;
            Store.reset();
            renderPage(PAGES[0]);
        };
    }
}

function renderPager(page) {
    const pager = $('#pager');
    pager.innerHTML = '';
    if (!page.day) return;
    const prev = DAYS[page.day - 2], next = DAYS[page.day];
    const link = (p, dir) => {
        const a = h('a', `pager-link ${dir}`);
        a.href = `#/${p.slug}`;
        a.innerHTML = `<span>${dir === 'prev' ? '← Previous' : 'Next →'}</span><strong>Day ${p.day} · ${esc(p.nav)}</strong>`;
        return a;
    };
    pager.append(prev ? link(prev, 'prev') : h('span'), next ? link(next, 'next') : h('span'));
}

function renderNav() {
    const nav = $('#nav');
    nav.innerHTML = '';
    const active = current ? current.slug : null;
    const item = p => {
        const a = h('a', 'nav-item' + (p.slug === active ? ' active' : ''));
        a.href = `#/${p.slug}`;
        if (p.day) {
            const { pct, total } = progressOf(p.slug);
            a.innerHTML = `<span class="nav-day">${p.day}</span><span class="nav-title">${esc(p.nav)}</span>`
                + `<span class="nav-pct${pct === 100 ? ' full' : ''}">${total ? pct + '%' : ''}</span>`;
            if (total) a.style.setProperty('--pct', pct + '%');
        } else {
            a.innerHTML = `<span class="nav-title">${esc(p.nav)}</span>`;
        }
        nav.append(a);
        if (p.slug === active && p.day) {
            const toc = h('div', 'toc');
            content.querySelectorAll(':scope > h2').forEach(h2 => {
                const l = h('a', '', esc(h2.textContent));
                l.href = `#/${p.slug}/${h2.id}`;
                toc.append(l);
            });
            nav.append(toc);
        }
    };
    item(PAGES[0]);
    nav.append(h('div', 'nav-label', 'The plan'));
    DAYS.forEach(item);
    nav.append(h('div', 'nav-label', 'Reference'));
    PAGES.filter(p => p.ref).forEach(item);
}

/* ---------- Routing ---------- */
function scrollToId(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function route() {
    const [slug = '', ...rest] = location.hash.replace(/^#\/?/, '').split('/');
    const page = PAGES.find(p => p.slug === slug) || PAGES[0];
    const anchor = rest.join('/');
    if (page !== current) {
        current = page;
        document.title = page.day ? `Day ${page.day}: ${page.nav} · PyPrep` : `${page.slug ? page.nav : 'Python Interview Prep in 7 Days'} · PyPrep`;
        await renderPage(page);
        if (!anchor) window.scrollTo(0, 0);
    }
    if (anchor) requestAnimationFrame(() => scrollToId(anchor));
    document.body.classList.remove('menu-open');
}

document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#/')) return;
    e.preventDefault();
    const id = decodeURIComponent(href.slice(1));
    history.replaceState(null, '', `#/${current?.slug || ''}/${id}`);
    scrollToId(id);
});
$('#menu-btn').onclick = () => document.body.classList.toggle('menu-open');
$('#scrim').onclick = () => document.body.classList.remove('menu-open');
window.addEventListener('hashchange', route);
route();
})();
