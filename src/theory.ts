// Music-theory core: note model, pitch-class / MIDI math, scale-degree spelling,
// and major-scale-relative degree labels. No I/O — pure functions only.

export type Letter = "C" | "D" | "E" | "F" | "G" | "A" | "B";

/** A note as a letter plus a signed accidental (-2 = bb, -1 = b, 0 = natural, 1 = #, 2 = ##). */
export interface Note {
  letter: Letter;
  accidental: number;
}

const LETTERS: Letter[] = ["C", "D", "E", "F", "G", "A", "B"];

/** Pitch class of each natural letter (semitones above C). */
const NATURAL_PC: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Major-scale interval (semitones above the tonic) for each diatonic degree slot. */
const MAJOR_SEMITONE: Record<number, number> = {
  1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 14, 11: 17, 13: 21,
};

const mod = (n: number, m: number): number => ((n % m) + m) % m;

/** The letter offset (0-6) from the tonic for a diatonic degree slot, e.g. 9 -> 1 (a second). */
export function letterOffset(slot: number): number {
  return mod(slot - 1, 7);
}

export function pitchClass(note: Note): number {
  return mod(NATURAL_PC[note.letter] + note.accidental, 12);
}

export function accidentalToString(accidental: number): string {
  if (accidental === 0) return "";
  return (accidental > 0 ? "#" : "b").repeat(Math.abs(accidental));
}

export function noteName(note: Note): string {
  return note.letter + accidentalToString(note.accidental);
}

/** Reduce a raw semitone difference to the nearest accidental in the range [-5, 6]. */
function normalizeAccidental(diff: number): number {
  const x = mod(diff, 12);
  return x > 6 ? x - 12 : x;
}

/**
 * Spell a chord tone by its diatonic degree slot and target pitch (in semitones above
 * the root). The letter is fixed by the slot so spelling stays theory-correct, which can
 * yield double accidentals (e.g. a diminished 7th above C is Bbb, not A).
 */
export function spellDegree(root: Note, slot: number, semitones: number): Note {
  const rootIdx = LETTERS.indexOf(root.letter);
  const targetLetter = LETTERS[mod(rootIdx + letterOffset(slot), 7)];
  const desiredPc = mod(pitchClass(root) + semitones, 12);
  const accidental = normalizeAccidental(desiredPc - NATURAL_PC[targetLetter]);
  return { letter: targetLetter, accidental };
}

/**
 * The label for a chord tone relative to the root's *major* scale, e.g. the dominant
 * "7" (a Bb over C) reads as "b7". Derived from the actual pitch, not the chord quality.
 */
export function majorDegreeLabel(root: Note, slot: number, note: Note): string {
  const diff = pitchClass(note) - pitchClass(root) - MAJOR_SEMITONE[slot];
  return accidentalToString(normalizeAccidental(diff)) + String(slot);
}

/** Scientific-pitch octave number for a note at a given MIDI value (C4 = MIDI 60). */
export function octaveOf(note: Note, midi: number): number {
  // The letter's natural pitch fixes the octave, so Cb4 and B#3 land correctly.
  return Math.floor((midi - note.accidental) / 12) - 1;
}

/** The 12 roots, spelled with flats for the black keys (matches the spec's examples). */
export const ROOTS: Note[] = [
  { letter: "C", accidental: 0 },
  { letter: "D", accidental: -1 },
  { letter: "D", accidental: 0 },
  { letter: "E", accidental: -1 },
  { letter: "E", accidental: 0 },
  { letter: "F", accidental: 0 },
  { letter: "G", accidental: -1 },
  { letter: "G", accidental: 0 },
  { letter: "A", accidental: -1 },
  { letter: "A", accidental: 0 },
  { letter: "B", accidental: -1 },
  { letter: "B", accidental: 0 },
];
