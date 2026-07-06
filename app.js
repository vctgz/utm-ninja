'use strict';

(() => {
  const STORE_KEY = 'utmninja';
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  const FIELDS = [
    { key: 'utm_source',   label: 'Campaign Source',  placeholder: 'google',        required: true },
    { key: 'utm_medium',   label: 'Campaign Medium',  placeholder: 'cpc',           required: true },
    { key: 'utm_campaign', label: 'Campaign Name',    placeholder: 'spring_launch' },
    { key: 'utm_term',     label: 'Campaign Term',    placeholder: 'running_shoes' },
    { key: 'utm_content',  label: 'Campaign Content', placeholder: 'hero_button', full: true },
  ];

  const PRESETS = [
    { label: 'Google Ads', source: 'google',     medium: 'cpc' },
    { label: 'Email',      source: 'newsletter', medium: 'email' },
    { label: 'Meta',       source: 'meta',       medium: 'social' },
    { label: 'X',          source: 'twitter-x',  medium: 'social' },
    { label: 'LinkedIn',   source: 'linkedin',   medium: 'social' },
    { label: 'Instagram',  source: 'instagram',  medium: 'social' },
    { label: 'YouTube',    source: 'youtube',    medium: 'video' },
    { label: 'OpenAI',     source: 'openai',     medium: 'cpc' },
  ];

  const ICON_COPY = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2"></path></svg>';
  const ICON_DONE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>';

  const state = { base: '', utm_source: '', utm_medium: '', utm_campaign: '', utm_term: '', utm_content: '', copied: false };
  let copyTimer = 0;

  // --- persistence (private mode / quota failures are non-fatal) ---
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        for (const k of ['base', ...UTM_KEYS]) if (typeof saved[k] === 'string') state[k] = saved[k];
      }
    } catch (_) { /* ignore */ }
  }
  function save() {
    try {
      const out = { base: state.base };
      for (const k of UTM_KEYS) out[k] = state[k];
      localStorage.setItem(STORE_KEY, JSON.stringify(out));
    } catch (_) { /* ignore */ }
  }

  // --- URL building ---
  function utmParts() {
    const parts = [];
    for (const k of UTM_KEYS) {
      const v = state[k].trim();
      if (v) parts.push(k + '=' + encodeURIComponent(v).replace(/%20/g, '+'));
    }
    return parts;
  }

  // Append UTM params to a single URL without mangling it: leave non-web schemes
  // (mailto:, tel:, …) untouched, keep params ahead of the #fragment, and replace
  // any utm_* already present rather than duplicating them.
  function tagOne(raw, parts) {
    let url = raw.trim();
    if (!url) return '';

    if (url.startsWith('//')) {
      url = 'https:' + url;
    } else {
      const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url);
      if (scheme) {
        const proto = scheme[1].toLowerCase();
        if (proto !== 'http' && proto !== 'https') return url; // mailto:, tel:, sms:, … — pass through
      } else {
        url = 'https://' + url;
      }
    }
    if (!parts.length) return url;

    let hash = '';
    const hi = url.indexOf('#');
    if (hi >= 0) { hash = url.slice(hi); url = url.slice(0, hi); }

    let path = url, query = '';
    const qi = url.indexOf('?');
    if (qi >= 0) { path = url.slice(0, qi); query = url.slice(qi + 1); }

    const kept = query.split('&').filter((pair) => {
      const key = pair.split('=')[0];
      return key && !UTM_KEYS.includes(key.toLowerCase());
    });

    return path + '?' + kept.concat(parts).join('&') + hash;
  }

  function baseLines() {
    return state.base.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }
  function buildUrl() {
    const lines = baseLines();
    if (!lines.length) return '';
    const parts = utmParts();
    return lines.map((l) => tagOne(l, parts)).join('\n');
  }

  // --- DOM ---
  const $ = (id) => document.getElementById(id);
  const els = { base: $('base'), presets: $('presets'), fields: $('fields'), output: $('output'), copy: $('copy'), clear: $('clear') };
  const presetBtns = [];
  const fieldInputs = {};

  function buildControls() {
    const frag = document.createDocumentFragment();
    PRESETS.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset';
      b.textContent = p.label;
      b.addEventListener('click', () => onPreset(i));
      presetBtns.push(b);
      frag.appendChild(b);
    });
    els.presets.appendChild(frag);

    const gf = document.createDocumentFragment();
    for (const f of FIELDS) {
      const label = document.createElement('label');
      label.className = 'field' + (f.full ? ' full' : '');

      const head = document.createElement('div');
      head.className = 'row-head';

      const name = document.createElement('span');
      name.className = 'label';
      name.textContent = f.label + ' ';
      if (f.required) {
        const req = document.createElement('span');
        req.className = 'req';
        req.textContent = '*';
        name.appendChild(req);
      }

      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = f.key;

      head.append(name, tag);

      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = f.placeholder;
      input.spellcheck = false;
      input.autocomplete = 'off';
      if (f.required) input.setAttribute('aria-required', 'true');
      input.addEventListener('input', () => onField(f.key, input.value));
      fieldInputs[f.key] = input;

      label.append(head, input);
      gf.appendChild(label);
    }
    els.fields.appendChild(gf);
  }

  // --- render ---
  function syncFields() {
    els.base.value = state.base;
    for (const k of UTM_KEYS) fieldInputs[k].value = state[k];
  }

  function renderPresets() {
    const src = state.utm_source.trim().toLowerCase();
    const med = state.utm_medium.trim().toLowerCase();
    PRESETS.forEach((p, i) => {
      presetBtns[i].setAttribute('aria-pressed', String(src === p.source && med === p.medium));
    });
  }

  function renderOutput() {
    const url = buildUrl();
    els.output.textContent = '';

    if (url) {
      const wrap = document.createElement('div');
      wrap.className = 'lines';
      for (const line of url.split('\n')) {
        const qi = line.indexOf('?');
        const row = document.createElement('div');
        row.className = 'line';
        const base = document.createElement('span');
        base.className = 'base-part';
        base.textContent = qi >= 0 ? line.slice(0, qi) : line;
        row.appendChild(base);
        if (qi >= 0) {
          const q = document.createElement('span');
          q.className = 'query-part';
          q.textContent = line.slice(qi);
          row.appendChild(q);
        }
        wrap.appendChild(row);
      }
      els.output.appendChild(wrap);
    } else {
      const noun = baseLines().length === 1 ? 'link' : 'links';
      const span = document.createElement('span');
      span.className = 'empty';
      span.textContent = 'your tagged ' + noun + ' will appear here…';
      els.output.appendChild(span);
    }

    const multi = baseLines().length > 1;
    els.copy.classList.toggle('done', state.copied);
    els.copy.innerHTML = state.copied ? ICON_DONE : ICON_COPY;
    els.copy.appendChild(document.createTextNode(state.copied ? 'Copied!' : (multi ? 'Copy links' : 'Copy link')));
  }

  // --- events ---
  function onField(key, value) {
    state[key] = value;
    state.copied = false;
    save();
    renderOutput();
    renderPresets();
  }
  function onPreset(i) {
    const p = PRESETS[i];
    state.utm_source = p.source;
    state.utm_medium = p.medium;
    state.copied = false;
    save();
    syncFields();
    renderOutput();
    renderPresets();
  }
  function clearAll() {
    state.base = '';
    for (const k of UTM_KEYS) state[k] = '';
    state.copied = false;
    save();
    syncFields();
    renderOutput();
    renderPresets();
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) { /* ignore */ }
    document.body.removeChild(ta);
  }
  function copy() {
    const text = buildUrl();
    if (!text) return;
    const done = () => {
      state.copied = true;
      renderOutput();
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { state.copied = false; renderOutput(); }, 1900);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  // --- theme ---
  function toggleTheme() {
    const dark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === 'dark'
      : matchMedia('(prefers-color-scheme: dark)').matches;
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('utmninja_theme', next); } catch (_) { /* ignore */ }
  }

  // --- init ---
  buildControls();
  load();
  syncFields();
  renderOutput();
  renderPresets();

  els.base.addEventListener('input', () => onField('base', els.base.value));
  els.clear.addEventListener('click', clearAll);
  els.copy.addEventListener('click', copy);
  $('theme').addEventListener('click', toggleTheme);
})();
