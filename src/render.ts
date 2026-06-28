// Renders the chart to a single self-contained dist/index.html (inline CSS/JS/SVG, no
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
    `<span class="chip-note">${esc(n.octaveName)}</span>` +
    `<span class="chip-deg deg-chord">${esc(n.chordDegree)}</span>` +
    `<span class="chip-deg deg-major">${esc(n.majorDegree)}</span>` +
    `</div>`
  );
}

function voicingBlock(variant: string, v: Voicing): string {
  return (
    `<div class="voicing">` +
    `<div class="vhead"><span class="variant">${variant}</span>` +
    `<span class="formula"><span class="deg-chord">${esc(v.chordDegrees)}</span>` +
    `<span class="deg-major">${esc(v.majorDegrees)}</span></span></div>` +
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
    ? `<p class="oor">Voicing ${oor.join(" &amp; ")} fall${oor.length > 1 ? "" : "s"} outside ${range}</p>`
    : "";
  return (
    `<article class="card">` +
    `<h3>${esc(c.root)} <span class="ctype">${esc(c.typeName)}</span></h3>` +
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
  --accent:#2f6fed; --active-white:#ffd24a; --active-black:#e6912a; }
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
.ctrl-label { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.04em; }
main { padding:18px 20px 60px; max-width:1180px; margin:0 auto; }
.root { display:none; }
.root.active { display:block; }
.root-title { font-size:15px; color:var(--muted); font-weight:600; margin:0 0 12px; }
.cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(310px,1fr)); gap:16px; }
.card { background:var(--card); border:1px solid var(--line); border-radius:11px;
  padding:14px 14px 10px; }
.card h3 { margin:0 0 10px; font-size:16px; }
.card h3 .ctype { color:var(--muted); font-weight:500; }
.voicing { margin-bottom:12px; }
.vhead { display:flex; align-items:baseline; gap:8px; margin-bottom:5px; }
.variant { font-weight:700; background:var(--bg); border:1px solid var(--line);
  border-radius:5px; padding:0 7px; font-size:13px; }
.formula { color:var(--muted); font-size:13px; font-variant-numeric:tabular-nums; }
.kbd { display:block; width:100%; max-width:300px; height:auto; }
.kbd .white { fill:#fff; stroke:#c4c8cd; stroke-width:1; }
.kbd .black { fill:#23262b; }
.kbd .white.active { fill:var(--active-white); }
.kbd .black.active { fill:var(--active-black); }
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
  header { position:static; } .controls, .selector, .deg-toggle, footer { display:none; }
  .root { display:block !important; }
  .root + .root { page-break-before: always; }
  .cards { grid-template-columns:repeat(2,1fr); }
  .card { border-color:#999; break-inside:avoid; }
  .kbd .white.active { fill:#c8c8c8; } .kbd .black.active { fill:#000; }
  body { background:#fff; }
}
`;

const SCRIPT = `
document.querySelector('.selector').addEventListener('click', function (e) {
  var btn = e.target.closest('button[data-root]');
  if (!btn) return;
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
  document.body.setAttribute('data-degrees', btn.getAttribute('data-degrees'));
  document.querySelectorAll('.deg-toggle button').forEach(function (b) { b.classList.toggle('on', b === btn); });
});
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
  </div>
</header>
<main>${sections}</main>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

export function writeHtml(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir = join(here, "..", "dist");
  const outPath = join(outDir, "index.html");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, renderHtml(buildChart()));
  return outPath;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const path = writeHtml();
  console.log(`Wrote ${path}`);
}
