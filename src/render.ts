// Renders the chart to a single self-contained docs/index.html (inline CSS/JS/SVG, no
// external requests — it can be opened from disk or hosted as a plain static file).
// Run with `node src/render.ts` (or `pnpm render`); reads the chart via buildChart().

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { buildChart, type Chart, type ChartChord } from "./generate.ts";
import { keyboardSvg } from "./keyboard.ts";
import type { Voicing, VoicedNote } from "./voicing.ts";

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function chip(n: VoicedNote): string {
  return (
    `<div class="chip">` +
    `<span class="chip-note">${esc(n.name)}</span>` +
    `<span class="chip-deg deg-chord">${esc(n.chordDegree)}</span>` +
    `<span class="chip-deg deg-major">${esc(n.majorDegree)}</span>` +
    `</div>`
  );
}

function voicingBlock(variant: string, v: Voicing): string {
  return (
    `<div class="voicing" data-variant="${variant}">` +
    `<div class="vhead"><span class="variant">Type ${variant}</span>` +
    `<span class="formula"><span class="deg-chord">${esc(v.chordDegrees)}</span>` +
    `<span class="deg-major">${esc(v.majorDegrees)}</span></span>` +
    `<button class="v-add" type="button" data-variant="${variant}" title="Add Type ${variant} to progression" aria-label="Add Type ${variant} voicing to progression">+</button></div>` +
    keyboardSvg(v.notes.map((n) => n.midi)) +
    `<div class="chips">${v.notes.map(chip).join("")}</div>` +
    `</div>`
  );
}

function chordCard(c: ChartChord, range: string): string {
  const blocks: string[] = [];
  for (const variant of ["A", "B"] as const) {
    if (c.voicings[variant].possible) blocks.push(voicingBlock(variant, c.voicings[variant]));
  }
  const oor = (["A", "B"] as const).filter((x) => !c.voicings[x].possible);
  const note = oor.length
    ? `<p class="oor">Type ${oor.join(" &amp; Type ")} fall${oor.length > 1 ? "" : "s"} outside ${range}</p>`
    : "";
  return (
    `<article class="card" data-pc="${c.rootPc}" data-type="${esc(c.type)}" data-symbol="${esc(c.symbol)}">` +
    `<h3 title="${esc(c.root)} ${esc(c.typeName)}">${esc(c.symbol)}</h3>` +
    blocks.join("") +
    note +
    `</article>`
  );
}

function rootSection(chart: Chart, root: string, active: boolean): string {
  const cards = chart.chords
    .filter((c) => c.root === root)
    .map((c) => chordCard(c, `${chart.range.low}–${chart.range.high}`))
    .join("");
  return (
    `<section class="root${active ? " active" : ""}" data-root="${esc(root)}">` +
    `<h2 class="root-title">${esc(root)}</h2>` +
    `<div class="cards">${cards}</div>` +
    `</section>`
  );
}

const STYLE = `
:root { --bg:#f4f5f7; --card:#fff; --ink:#1c2024; --muted:#6b7280; --line:#e3e6ea;
  --accent:#2f6fed; --active:#ffd24a; --key-line:#8b9198; }
* { box-sizing: border-box; }
body { margin:0; font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
  color:var(--ink); background:var(--bg); }
header { position:sticky; top:0; z-index:5; background:var(--bg);
  border-bottom:1px solid var(--line); padding:14px 20px 10px; }
h1 { font-size:18px; margin:0 0 2px; }
.sub { color:var(--muted); font-size:13px; margin:0 0 12px; }
.controls { display:flex; gap:18px; flex-wrap:wrap; align-items:center; }
.selector { display:flex; gap:6px; flex-wrap:wrap; }
.selector button, .deg-toggle button { font:inherit; cursor:pointer; border:1px solid var(--line);
  background:var(--card); color:var(--ink); border-radius:7px; padding:6px 11px; }
.selector button { min-width:42px; font-weight:600; }
.selector button.on, .deg-toggle button.on { background:var(--accent); color:#fff; border-color:var(--accent); }
.deg-toggle { display:inline-flex; gap:0; }
.deg-toggle button { border-radius:0; }
.deg-toggle button:first-child { border-radius:7px 0 0 7px; }
.deg-toggle button:last-child { border-radius:0 7px 7px 0; border-left:0; }
.ctrl-label { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.04em; margin-bottom:5px; }
.ctrl-label .hint { text-transform:none; letter-spacing:0; font-weight:400; opacity:.8; }
.controls .grow { flex:1 1 280px; min-width:240px; }
.prog-input { display:flex; gap:6px; }
.prog-input input { flex:1; font:inherit; padding:6px 10px; border:1px solid var(--line);
  border-radius:7px; background:var(--card); color:var(--ink); }
.prog-input input:focus { outline:2px solid var(--accent); outline-offset:-1px; border-color:var(--accent); }
.prog-input button { font:inherit; cursor:pointer; border:1px solid var(--line); background:var(--card);
  color:var(--ink); border-radius:7px; padding:6px 11px; }
.prog-error { color:#c0392b; font-size:12px; min-height:15px; margin-top:4px; }
main { padding:18px 20px 60px; max-width:1180px; margin:0 auto; }
.root { display:none; }
.root.active { display:block; }
.progression-view { display:none; }
body.prog .root { display:none !important; }
body.prog .progression-view { display:block; }
body.prog .selector button.on { background:var(--card); color:var(--ink); border-color:var(--line); }
.root-title { font-size:15px; color:var(--muted); font-weight:600; margin:0 0 12px; }
.cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(310px,1fr)); gap:16px; }
.card { position:relative; background:var(--card); border:1px solid var(--line); border-radius:11px;
  padding:14px 14px 10px; }
.card h3 { margin:0 0 10px; font-size:17px; font-variant-ligatures:none; }
.card h3 .vtag { color:var(--muted); font-weight:500; }
.v-add, .v-remove { margin-left:auto; align-self:center; width:22px; height:22px; padding:0; flex:none;
  border-radius:50%; border:1px solid var(--line); background:var(--card); color:var(--muted);
  font-size:15px; line-height:1; cursor:pointer; display:flex; align-items:center; justify-content:center; }
.v-add:hover { border-color:var(--accent); color:var(--accent); }
.v-add.added { border-color:#2e9e5b; color:#2e9e5b; }
.v-remove { border-color:#e4b6af; color:#c0392b; }
.v-remove:hover { background:#c0392b; border-color:#c0392b; color:#fff; }
.v-remove.card-level { position:absolute; top:11px; right:11px; width:26px; height:26px; margin:0; }
.prog-input button.on { background:var(--accent); color:#fff; border-color:var(--accent); }
.voicing { margin-bottom:12px; }
.vhead { display:flex; align-items:baseline; gap:8px; margin-bottom:5px; }
.variant { font-weight:700; background:var(--bg); border:1px solid var(--line);
  border-radius:5px; padding:0 7px; font-size:13px; }
.formula { color:var(--muted); font-size:13px; font-variant-numeric:tabular-nums; }
.kbd { display:block; width:100%; max-width:300px; height:auto; }
.kbd .white { fill:#fff; stroke:var(--key-line); stroke-width:1; }
.kbd .black { fill:#23262b; }
.kbd .white.active { fill:var(--active); }
.kbd .black.active { fill:var(--active); stroke:var(--key-line); stroke-width:1; }
.kbd-label { fill:#aab; font-size:7px; font-family:system-ui,sans-serif; }
.chips { display:flex; gap:6px; margin-top:7px; flex-wrap:wrap; }
.chip { display:flex; flex-direction:column; align-items:center; min-width:38px;
  border:1px solid var(--line); border-radius:6px; padding:3px 6px; }
.chip-note { font-weight:600; font-size:14px; }
.chip-deg { color:var(--accent); font-size:12px; font-weight:600; }
.oor { color:var(--muted); font-size:12px; margin:2px 0 0; font-style:italic; }
.deg-major { display:none; }
body[data-degrees="major"] .deg-major { display:inline; }
body[data-degrees="major"] .chip .deg-major { display:block; }
body[data-degrees="major"] .deg-chord { display:none; }
.chip .deg-chord { display:block; }
footer { color:var(--muted); font-size:12px; padding:0 20px 40px; max-width:1180px; margin:0 auto; }

@media print {
  header { position:static; } .controls, .selector, .deg-toggle, .grow, footer { display:none; }
  .root { display:block !important; }
  .root + .root { page-break-before: always; }
  .cards { grid-template-columns:repeat(2,1fr); }
  .card { border-color:#999; break-inside:avoid; }
  .kbd .active { fill:#c8c8c8; }
  body { background:#fff; }
  /* In progression mode, print only the chosen chords. */
  body.prog .root { display:none !important; }
  body.prog .progression-view { display:block; }
  .v-add, .v-remove { display:none; }
}
`;

const SCRIPT = `
(function () {
  var body = document.body;
  var input = document.getElementById('prog');
  var clearBtn = document.getElementById('prog-clear');
  var errorEl = document.getElementById('prog-error');
  var container = document.getElementById('prog-cards');
  var viewBtn = document.getElementById('prog-view');

  // "<pitchClass>:<typeId>" -> card element, so matching ignores enharmonic spelling.
  var cardMap = {};
  document.querySelectorAll('.card[data-type]').forEach(function (card) {
    cardMap[card.getAttribute('data-pc') + ':' + card.getAttribute('data-type')] = card;
  });

  var LETTER_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

  // Map a chord-quality string to one of our seven type ids (accepts common aliases).
  function quality(raw) {
    var q = raw.replace(/\\s+/g, '').replace(/[\\u0394\\u2206\\u25b3]/g, 'maj')
      .replace(/\\u00f8/g, 'm7b5').replace(/\\u00b0/g, 'dim');
    var l = q.toLowerCase();
    if (['m7b5', 'min7b5', '-7b5', 'm7-5', 'halfdim', 'h7'].indexOf(l) >= 0) return 'm7b5';
    if (l === '7b9') return 'dom7b9';
    if (['7alt', 'alt', 'alt7', 'altered'].indexOf(l) >= 0) return 'alt7';
    if (['dim', 'dim7', 'o', 'o7'].indexOf(l) >= 0) return 'dim7';
    // Major vs minor 7: case matters for a bare M / m, so test the original case here.
    if (['maj7', 'maj', 'major', 'major7', 'ma7', 'ma', 'M7', 'M', 'Maj7', 'Maj', 'MA7'].indexOf(q) >= 0) return 'maj7';
    if (['m7', 'm', 'min7', 'min', 'mi7', 'mi', '-7', '-', 'minor7', 'minor'].indexOf(q) >= 0) return 'min7';
    if (['7', 'dom7', 'dom', 'dominant7', 'dominant'].indexOf(l) >= 0) return 'dom7';
    if (l === '') return 'maj7';
    if (/^maj/.test(l)) return 'maj7';
    if (/^min|^mi|^-/.test(l)) return 'min7';
    return null;
  }

  function parseChord(tok) {
    var variant = null;
    var vm = tok.match(/\\(([ABab])\\)$/);
    if (vm) { variant = vm[1].toUpperCase(); tok = tok.slice(0, vm.index); }
    var m = tok.match(/^([A-Ga-g])([#b\\u266f\\u266d]*)(.*)$/);
    if (!m) return null;
    var pc = LETTER_PC[m[1].toLowerCase()];
    for (var i = 0; i < m[2].length; i++) {
      var ch = m[2][i];
      pc += (ch === '#' || ch === '\\u266f') ? 1 : -1;
    }
    pc = ((pc % 12) + 12) % 12;
    var type = quality(m[3]);
    return type ? { key: pc + ':' + type, variant: variant } : null;
  }

  // Trim a cloned card down to a single requested voicing variant ("A" or "B").
  function filterVariant(clone, variant) {
    var kept = 0;
    clone.querySelectorAll('.voicing').forEach(function (v) {
      if (v.getAttribute('data-variant') === variant) kept++;
      else v.remove();
    });
    var oor = clone.querySelector('.oor');
    if (oor && kept > 0) oor.remove(); // keep the note only if the chosen variant is impossible
    var h3 = clone.querySelector('h3');
    if (h3) {
      var tag = document.createElement('span');
      tag.className = 'vtag';
      tag.textContent = ' (Type ' + variant + ')';
      h3.appendChild(tag);
    }
  }

  // state.symbols (ordered canonical symbols, e.g. "Dm7" / "Bbmaj7(A)") is the source of truth.
  var state = { symbols: [], deg: 'chord', view: 'browse' };
  var suppress = false;

  function setUrl(h) {
    try {
      history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
    } catch (e) {
      suppress = true;
      location.hash = h || '';
    }
  }

  function updateHash() {
    var parts = [];
    if (state.symbols.length) parts.push('prog=' + state.symbols.join(','));
    if (state.deg === 'major') parts.push('deg=major');
    setUrl(parts.join('&'));
  }

  function setDeg(mode) {
    state.deg = mode === 'major' ? 'major' : 'chord';
    body.setAttribute('data-degrees', state.deg);
    document.querySelectorAll('.deg-toggle button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-degrees') === state.deg);
    });
  }

  function updateViewButton() {
    var n = state.symbols.length;
    viewBtn.hidden = n === 0;
    viewBtn.textContent = state.view === 'prog' ? 'Browse chords' : 'Show progression (' + n + ')';
    viewBtn.classList.toggle('on', state.view === 'prog');
  }

  function setView(v) {
    state.view = v;
    body.classList.toggle('prog', v === 'prog');
    updateViewButton();
  }

  function syncBox() { input.value = state.symbols.join(', '); }

  function makeRemoveBtn(idx, variant, cardLevel) {
    var rm = document.createElement('button');
    rm.className = 'v-remove' + (cardLevel ? ' card-level' : '');
    rm.type = 'button';
    rm.textContent = '\\u2212';
    rm.title = 'Remove from progression';
    rm.setAttribute('data-idx', String(idx));
    rm.setAttribute('data-variant', variant);
    return rm;
  }

  // Rebuild the progression cards from state.symbols, dropping any that no longer resolve
  // and wiring a per-voicing remove button onto each.
  function renderProgression() {
    container.innerHTML = '';
    var clean = [];
    state.symbols.forEach(function (sym) {
      var p = parseChord(sym);
      var card = p && cardMap[p.key];
      if (!card) return;
      var idx = clean.push(sym) - 1;
      var clone = card.cloneNode(true);
      if (p.variant) filterVariant(clone, p.variant);
      var blocks = clone.querySelectorAll('.voicing');
      blocks.forEach(function (block) {
        var rm = makeRemoveBtn(idx, block.getAttribute('data-variant'), false);
        var addBtn = block.querySelector('.v-add');
        if (addBtn) addBtn.replaceWith(rm);
        else block.querySelector('.vhead').appendChild(rm);
      });
      if (blocks.length === 0) clone.appendChild(makeRemoveBtn(idx, p.variant || 'A', true));
      container.appendChild(clone);
    });
    state.symbols = clean;
    updateViewButton();
    updateHash();
  }

  // Parse the text box into canonical symbols (used while the user types).
  function setSymbolsFromInput() {
    var tokens = input.value.split(/[,\\s]+/).filter(Boolean);
    var bad = [], symbols = [];
    tokens.forEach(function (tok) {
      var p = parseChord(tok);
      var card = p && cardMap[p.key];
      if (!card) { bad.push(tok); return; }
      symbols.push(card.getAttribute('data-symbol') + (p.variant ? '(' + p.variant + ')' : ''));
    });
    state.symbols = symbols;
    errorEl.textContent = bad.length ? "Didn't recognize: " + bad.join(', ') : '';
    setView(tokens.length ? 'prog' : 'browse');
    renderProgression();
  }

  function addChord(sym) {
    state.symbols.push(sym);
    syncBox();
    errorEl.textContent = '';
    renderProgression(); // stays in the current view so you can keep adding while browsing
  }

  // Remove the clicked voicing. For a "both"-entry (no variant), drop just that voicing,
  // leaving the other; for a variant-specific entry, remove the whole slot.
  function removeVoicing(idx, variant) {
    var p = parseChord(state.symbols[idx]);
    var other = variant === 'A' ? 'B' : 'A';
    var card = p && cardMap[p.key];
    if (p && !p.variant && card && card.querySelector('.voicing[data-variant="' + other + '"]')) {
      state.symbols[idx] = card.getAttribute('data-symbol') + '(' + other + ')';
    } else {
      state.symbols.splice(idx, 1);
    }
    syncBox();
    if (!state.symbols.length) setView('browse');
    renderProgression();
  }

  function readHash() {
    var h = new URLSearchParams(location.hash.replace(/^#/, ''));
    setDeg(h.get('deg'));
    var prog = h.get('prog');
    state.symbols = prog ? prog.split(',') : [];
    syncBox();
    errorEl.textContent = '';
    setView(state.symbols.length ? 'prog' : 'browse');
    renderProgression();
  }

  input.addEventListener('input', setSymbolsFromInput);
  clearBtn.addEventListener('click', function () {
    state.symbols = []; syncBox(); errorEl.textContent = ''; setView('browse'); renderProgression(); input.focus();
  });
  viewBtn.addEventListener('click', function () { setView(state.view === 'prog' ? 'browse' : 'prog'); });

  // Delegated per-voicing +/- handling for cards in both views.
  document.querySelector('main').addEventListener('click', function (e) {
    var add = e.target.closest('.v-add');
    if (add) {
      var card = add.closest('.card');
      if (card) {
        addChord(card.getAttribute('data-symbol') + '(' + add.getAttribute('data-variant') + ')');
        add.textContent = '\\u2713';
        add.classList.add('added');
        setTimeout(function () { add.textContent = '+'; add.classList.remove('added'); }, 600);
      }
      return;
    }
    var rm = e.target.closest('.v-remove');
    if (rm) removeVoicing(parseInt(rm.getAttribute('data-idx'), 10), rm.getAttribute('data-variant'));
  });

  document.querySelector('.selector').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-root]');
    if (!btn) return;
    setView('browse'); // keep the progression; just go back to browsing
    var root = btn.getAttribute('data-root');
    document.querySelectorAll('.selector button').forEach(function (b) { b.classList.toggle('on', b === btn); });
    document.querySelectorAll('.root').forEach(function (s) {
      s.classList.toggle('active', s.getAttribute('data-root') === root);
    });
    window.scrollTo({ top: 0 });
  });

  document.querySelector('.deg-toggle').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-degrees]');
    if (!btn) return;
    setDeg(btn.getAttribute('data-degrees'));
    updateHash();
  });

  window.addEventListener('hashchange', function () {
    if (suppress) { suppress = false; return; }
    readHash();
  });

  readHash();
})();
`;

export function renderHtml(chart: Chart): string {
  const range = `${chart.range.low}–${chart.range.high}`;
  const buttons = chart.roots
    .map((r, i) => `<button data-root="${esc(r)}"${i === 0 ? ' class="on"' : ""}>${esc(r)}</button>`)
    .join("");
  const sections = chart.roots.map((r, i) => rootSection(chart, r, i === 0)).join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Left-hand jazz voicings</title>
<style>${STYLE}</style>
</head>
<body data-degrees="chord">
<header>
  <h1>Left-hand jazz voicings</h1>
  <p class="sub">One memorable rootless voicing per chord, voiced in the ${range} register.
     Type&nbsp;A puts the 3rd on the bottom; type&nbsp;B puts the 7th on the bottom.</p>
  <div class="controls">
    <div>
      <div class="ctrl-label">Root</div>
      <div class="selector">${buttons}</div>
    </div>
    <div>
      <div class="ctrl-label">Scale degrees</div>
      <div class="deg-toggle">
        <button data-degrees="chord" class="on">Chord</button>
        <button data-degrees="major">Major scale</button>
      </div>
    </div>
    <div class="grow">
      <div class="ctrl-label">Progression <span class="hint">— in order, repeats OK &middot; add (A)/(B) to force a voicing &middot; bookmarkable</span></div>
      <div class="prog-input">
        <input id="prog" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"
               placeholder="e.g. Dm7, G7alt, Cmaj7, Am7">
        <button id="prog-clear" type="button" title="Clear">Clear</button>
        <button id="prog-view" type="button" hidden>Show progression</button>
      </div>
      <div class="prog-error" id="prog-error" role="status"></div>
    </div>
  </div>
</header>
<main>
  ${sections}
  <section class="progression-view"><h2 class="root-title">Progression</h2><div class="cards" id="prog-cards"></div></section>
</main>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

export function writeHtml(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir = join(here, "..", "docs"); // GitHub Pages serves the site from /docs on main
  const outPath = join(outDir, "index.html");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, renderHtml(buildChart()));
  writeFileSync(join(outDir, ".nojekyll"), ""); // skip Jekyll processing of the static file
  return outPath;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const path = writeHtml();
  console.log(`Wrote ${path}`);
}
