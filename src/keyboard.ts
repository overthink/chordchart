// Builds an inline SVG piano keyboard (C3..C5) with a given set of MIDI notes highlighted.
// Pure string builder, no DOM. Keys carry CSS classes so the page stylesheet owns colours
// (and the print stylesheet can recolour them for paper).

const FIRST_MIDI = 48; // C3
const LAST_MIDI = 71; // B4 (nothing is voiced above G4, so the trailing C5 isn't needed)

const WHITE_W = 24;
const WHITE_H = 120;
const BLACK_W = 14;
const BLACK_H = 76;

const WHITE_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);
const isWhite = (midi: number): boolean => WHITE_PCS.has(((midi % 12) + 12) % 12);

interface Key {
  midi: number;
  x: number;
  white: boolean;
}

function layout(): { keys: Key[]; whiteCount: number } {
  const keys: Key[] = [];
  let whiteCount = 0;
  for (let midi = FIRST_MIDI; midi <= LAST_MIDI; midi++) {
    if (isWhite(midi)) {
      keys.push({ midi, x: whiteCount * WHITE_W, white: true });
      whiteCount++;
    } else {
      keys.push({ midi, x: whiteCount * WHITE_W - BLACK_W / 2, white: false });
    }
  }
  return { keys, whiteCount };
}

export function keyboardSvg(highlight: number[]): string {
  const active = new Set(highlight);
  const { keys, whiteCount } = layout();
  const width = whiteCount * WHITE_W;
  const height = WHITE_H;

  const whites = keys.filter((k) => k.white);
  const blacks = keys.filter((k) => !k.white);

  const rect = (k: Key): string => {
    const cls = `key ${k.white ? "white" : "black"}${active.has(k.midi) ? " active" : ""}`;
    const w = k.white ? WHITE_W : BLACK_W;
    const h = k.white ? WHITE_H : BLACK_H;
    return `<rect class="${cls}" x="${k.x}" y="0" width="${w}" height="${h}" rx="2"/>`;
  };

  // Faint octave markers under each C.
  const labels = whites
    .filter((k) => k.midi % 12 === 0)
    .map(
      (k) =>
        `<text class="kbd-label" x="${k.x + WHITE_W / 2}" y="${WHITE_H - 6}" text-anchor="middle">C${k.midi / 12 - 1}</text>`,
    )
    .join("");

  return (
    `<svg class="kbd" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" ` +
    `role="img" aria-hidden="true" preserveAspectRatio="xMidYMid meet">` +
    whites.map(rect).join("") +
    blacks.map(rect).join("") +
    labels +
    `</svg>`
  );
}
