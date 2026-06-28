// The seven chord qualities. Each is defined by its type-A voicing (bottom-to-top);
// type B is the rotation x-y-z-w -> z-w-x-y (the lower and upper pairs swap), which is
// what puts the 7th (rather than the 3rd) at the bottom.

/** One chord tone of a voicing template. */
export interface Tone {
  /** Chord-relative degree label as written in the spec (e.g. "3", "b13", "#9"). */
  chordDegree: string;
  /** Diatonic degree slot (numeric part) used for spelling and major-scale labels. */
  slot: number;
  /** Interval above the root in semitones (used to derive the spelled pitch). */
  semitones: number;
}

export interface ChordType {
  id: string;
  name: string;
  /** Lead-sheet symbol suffix appended to the root, e.g. "maj7" -> "Cmaj7". */
  symbol: string;
  /** Type-A tones, bottom to top. */
  tonesA: Tone[];
}

const t = (chordDegree: string, slot: number, semitones: number): Tone => ({
  chordDegree,
  slot,
  semitones,
});

export const CHORD_TYPES: ChordType[] = [
  { id: "maj7", name: "Major 7", symbol: "maj7", tonesA: [t("3", 3, 4), t("5", 5, 7), t("7", 7, 11), t("9", 9, 14)] },
  { id: "min7", name: "Minor 7", symbol: "m7", tonesA: [t("3", 3, 3), t("5", 5, 7), t("7", 7, 10), t("9", 9, 14)] },
  { id: "dom7", name: "Dom 7", symbol: "7", tonesA: [t("3", 3, 4), t("13", 13, 21), t("7", 7, 10), t("9", 9, 14)] },
  { id: "m7b5", name: "Half dim (m7b5)", symbol: "m7b5", tonesA: [t("3", 3, 3), t("5", 5, 6), t("7", 7, 10), t("1", 1, 0)] },
  { id: "alt7", name: "7alt", symbol: "7alt", tonesA: [t("3", 3, 4), t("b13", 13, 20), t("7", 7, 10), t("#9", 9, 15)] },
  { id: "dom7b9", name: "7b9", symbol: "7b9", tonesA: [t("3", 3, 4), t("5", 5, 7), t("7", 7, 10), t("b9", 9, 13)] },
  { id: "dim7", name: "Dim 7", symbol: "dim", tonesA: [t("3", 3, 3), t("5", 5, 6), t("7", 7, 9), t("1", 1, 0)] },
];

/** Rotate a type-A tone list into its type-B order: x-y-z-w -> z-w-x-y. */
export function rotateToB(tones: Tone[]): Tone[] {
  return [tones[2], tones[3], tones[0], tones[1]];
}
