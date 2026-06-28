// Places a chord template into the fixed playable register and reports whether it fits.
//
// Rule: the bottom tone (a 3rd or 7th) is set to the lowest pitch at or above D3, then the
// remaining tones are stacked strictly upward. A voicing is "possible" only if its top tone
// lands at or below G4; otherwise it overflows the register and is dropped from the chart.

import { spellDegree, majorDegreeLabel, noteName, octaveOf, pitchClass, type Note } from "./theory.ts";
import type { Tone } from "./chords.ts";

export const LOW_MIDI = 50; // D3, the first D below middle C
export const HIGH_MIDI = 67; // G4, the first G above middle C

export interface VoicedNote {
  /** Spelled note without octave, e.g. "Bb". */
  name: string;
  /** Spelled note with octave, e.g. "Bb3". */
  octaveName: string;
  midi: number;
  chordDegree: string;
  majorDegree: string;
}

export interface Voicing {
  notes: VoicedNote[];
  possible: boolean;
  /** Bottom-to-top chord-relative degrees, e.g. "3-13-7-9". */
  chordDegrees: string;
  /** Bottom-to-top major-scale-relative degrees, e.g. "3-13-b7-9". */
  majorDegrees: string;
}

export function voice(root: Note, tones: Tone[]): Voicing {
  const spelled = tones.map((tone) => spellDegree(root, tone.slot, tone.semitones));
  const pcs = spelled.map(pitchClass);

  const midis: number[] = [];
  let bottom = pcs[0];
  while (bottom < LOW_MIDI) bottom += 12;
  midis.push(bottom);
  for (let i = 1; i < pcs.length; i++) {
    let n = pcs[i];
    while (n <= midis[i - 1]) n += 12;
    midis.push(n);
  }

  const notes: VoicedNote[] = tones.map((tone, i) => {
    const note = spelled[i];
    const midi = midis[i];
    return {
      name: noteName(note),
      octaveName: noteName(note) + String(octaveOf(note, midi)),
      midi,
      chordDegree: tone.chordDegree,
      majorDegree: majorDegreeLabel(root, tone.slot, note),
    };
  });

  return {
    notes,
    possible: midis[0] >= LOW_MIDI && midis[midis.length - 1] <= HIGH_MIDI,
    chordDegrees: notes.map((n) => n.chordDegree).join("-"),
    majorDegrees: notes.map((n) => n.majorDegree).join("-"),
  };
}
