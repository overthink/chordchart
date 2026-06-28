# Chord charts

# Purpose

Create a static HTML file showing left hand voicings for common jazz chords.
Each chord has two variants and also shows an image (SVG?) of the keys on the
piano similar to https://pianochord.org/images/c.png.

The file can execute javascript more like an SPA if necessary, but it must be
hostable as a static file.

# Chords

For each of the 12 tones in the usual equal temperment scale we'll show seven
chords with two four note voicings each: type A and type B. If type A is
x-y-z-w then type B is just z-w-x-y (the two thirds in the chord are swapped).

The chord must be voiced between the first D below middle C and the first G
above it (inclusive) -- this avoids muddy or thin voicings.

All voicings must have either the 3rd and 7th at the bottom of the voicing.

The chords their type A and B voicings, type A and B examples in C:

Major 7: 3-5-7-9, 7-9-3-5, E-G-B-D, B-D-E-G
Minor 7: 3-5-7-9, 7-9-3-5, Eb-G-Bb-D, Bb-D-Eb-G
Dom 7: 3-13-7-9, 7-9-3-13, E-A-Bb-D, Bb-D-E-A
Half dim/m7b5: 3-5-7-1, 7-1-3-5, Eb-Gb-Bb-C, Bb-C-Eb-Gb
7alt: 3-b13-7-#9, 7-#9-3-b13, E-Ab-Bb-D#, Bb-D#-E-Ab
7b9: 3-5-7-b9, 7-b9-3-5, E-G-Bb-Db, Bb-Db-E-G
Dim 7: 3-5-7-1, 7-1-3-5, Eb-Gb-Bbb-C, Bbb-C-Eb-Gb

Note that the scale degrees above are relative to the type of chord. e.g. Cdom
just says "7" not "b7". The seven _is_ flat relative to the C major scale, but
the dom7 is formed from the mixolydian mode, not the major scale. This is quite
confusing and it would be nice to have a toggle to see scale degrees relative
to the major scale too.

# Design approach

Let's build a json file describing the chords and then something that can
render them to our final html doc. I say this because I expect to create other
tools that will want to know these chords in a structured way.

# Tech details

- Node 24
- Code should be typescript
