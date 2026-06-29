// Builds the structured chord chart and writes it to data/chords.json.
// The JSON is the reusable contract; rendering and any future tools read it, not the
// theory code. Run with `node src/generate.ts` (or `pnpm gen`).

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { ROOTS, noteName, pitchClass } from "./theory.ts";
import { CHORD_TYPES, rotateToB } from "./chords.ts";
import { voice, LOW_MIDI, HIGH_MIDI, type Voicing } from "./voicing.ts";

export interface ChartChord {
  root: string;
  /** Pitch class of the root (0-11), for spelling-agnostic matching. */
  rootPc: number;
  type: string;
  typeName: string;
  /** Lead-sheet symbol, e.g. "Cmaj7", "Ebm7", "Gb7alt". */
  symbol: string;
  /** Chord-relative type-A / type-B degree strings, e.g. "3-13-7-9" / "7-9-3-13". */
  degreesA: string;
  degreesB: string;
  voicings: { A: Voicing; B: Voicing };
}

export interface Chart {
  range: { low: string; lowMidi: number; high: string; highMidi: number };
  chordTypes: { id: string; name: string; symbol: string }[];
  roots: string[];
  chords: ChartChord[];
}

export function buildChart(): Chart {
  const chords: ChartChord[] = [];
  for (const root of ROOTS) {
    for (const ct of CHORD_TYPES) {
      const A = voice(root, ct.tonesA);
      const B = voice(root, rotateToB(ct.tonesA));
      chords.push({
        root: noteName(root),
        rootPc: pitchClass(root),
        type: ct.id,
        typeName: ct.name,
        symbol: noteName(root) + ct.symbol,
        degreesA: A.chordDegrees,
        degreesB: B.chordDegrees,
        voicings: { A, B },
      });
    }
  }
  return {
    range: { low: "D3", lowMidi: LOW_MIDI, high: "G4", highMidi: HIGH_MIDI },
    chordTypes: CHORD_TYPES.map((c) => ({ id: c.id, name: c.name, symbol: c.symbol })),
    roots: ROOTS.map(noteName),
    chords,
  };
}

export function writeChart(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir = join(here, "..", "data");
  const outPath = join(outDir, "chords.json");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, JSON.stringify(buildChart(), null, 2) + "\n");
  return outPath;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const chart = buildChart();
  const possible = chart.chords.reduce(
    (n, c) => n + (c.voicings.A.possible ? 1 : 0) + (c.voicings.B.possible ? 1 : 0),
    0,
  );
  const path = writeChart();
  console.log(`Wrote ${path}: ${chart.chords.length} chords, ${possible}/168 possible voicings.`);
}
