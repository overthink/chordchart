import test from "node:test";
import assert from "node:assert/strict";

import { buildChart, type ChartChord } from "./generate.ts";

const chart = buildChart();

function get(root: string, type: string): ChartChord {
  const c = chart.chords.find((x) => x.root === root && x.type === type);
  if (!c) throw new Error(`no chord ${root} ${type}`);
  return c;
}

const names = (notes: { name: string }[]): string => notes.map((n) => n.name).join("-");

// The spec's worked examples in C — the chart must reproduce them exactly, including the
// theory-correct spellings (D# in 7alt, Bbb in dim7).
const SPEC_C: Record<string, [string, string]> = {
  maj7: ["E-G-B-D", "B-D-E-G"],
  min7: ["Eb-G-Bb-D", "Bb-D-Eb-G"],
  dom7: ["E-A-Bb-D", "Bb-D-E-A"],
  m7b5: ["Eb-Gb-Bb-C", "Bb-C-Eb-Gb"],
  alt7: ["E-Ab-Bb-D#", "Bb-D#-E-Ab"],
  dom7b9: ["E-G-Bb-Db", "Bb-Db-E-G"],
  dim7: ["Eb-Gb-Bbb-C", "Bbb-C-Eb-Gb"],
};

test("C voicings match the spec note-for-note", () => {
  for (const [type, [a, b]] of Object.entries(SPEC_C)) {
    const c = get("C", type);
    assert.equal(names(c.voicings.A.notes), a, `${type} A`);
    assert.equal(names(c.voicings.B.notes), b, `${type} B`);
  }
});

test("bottom note is the 3rd (A) or 7th (B), notes ascend, possibility matches the register", () => {
  for (const c of chart.chords) {
    for (const variant of ["A", "B"] as const) {
      const v = c.voicings[variant];
      assert.equal(v.notes[0].chordDegree, variant === "A" ? "3" : "7", `${c.root} ${c.type} ${variant} bottom`);
      for (let i = 1; i < v.notes.length; i++) {
        assert.ok(v.notes[i].midi > v.notes[i - 1].midi, `${c.root} ${c.type} ${variant} ascends`);
      }
      const top = v.notes[v.notes.length - 1].midi;
      if (v.possible) {
        assert.ok(v.notes[0].midi >= 50 && top <= 67, `${c.root} ${c.type} ${variant} within D3–G4`);
      } else {
        assert.ok(top > 67, `${c.root} ${c.type} ${variant} impossible only when it overflows G4`);
      }
    }
  }
});

test("every chord keeps at least one playable voicing; 84 chords, 119 possible", () => {
  let possible = 0;
  for (const c of chart.chords) {
    assert.ok(c.voicings.A.possible || c.voicings.B.possible, `${c.root} ${c.type} has no voicing`);
    possible += (c.voicings.A.possible ? 1 : 0) + (c.voicings.B.possible ? 1 : 0);
  }
  assert.equal(chart.chords.length, 84);
  assert.equal(possible, 119);
});

test("major-scale degree relabelling", () => {
  assert.equal(get("C", "dom7").voicings.A.majorDegrees, "3-13-b7-9");
  assert.equal(get("C", "min7").voicings.A.majorDegrees, "b3-5-b7-9");
  assert.equal(get("C", "m7b5").voicings.A.majorDegrees, "b3-b5-b7-1");
  assert.equal(get("C", "dim7").voicings.A.majorDegrees, "b3-b5-bb7-1");
});

test("lead-sheet symbols", () => {
  const want: Record<string, string> = {
    maj7: "Cmaj7",
    min7: "Cm7",
    dom7: "C7",
    m7b5: "Cm7b5",
    alt7: "C7alt",
    dom7b9: "C7b9",
    dim7: "Cdim",
  };
  for (const [type, symbol] of Object.entries(want)) {
    assert.equal(get("C", type).symbol, symbol, type);
  }
  assert.equal(get("Eb", "min7").symbol, "Ebm7");
});

test("octave-tagged note names", () => {
  assert.deepEqual(
    get("C", "maj7").voicings.A.notes.map((n) => n.octaveName),
    ["E3", "G3", "B3", "D4"],
  );
});
