/*
 * A fingerprint of a photo's picture, so a picked file can be matched with a photo already in the trip
 * even when it's a different file (a copy sent through a chat, redrawn smaller and more compressed).
 * The pixels are drawn by the browser (`src/lib/photoPrints.ts`); this is the maths, on the 17×16 pixels.
 * Nothing here is stored or sent.
 */

/** The size the picture is drawn to before the maths: 16 rows of 16 comparisons need 17 columns. */
export const PRINT_W = 17
export const PRINT_H = 16

/** How far a photo's print may be from another's and still be the same picture. */
const MAX_BITS = 16
const MAX_COLOUR = 16
/** Shapes agree when their width/height ratios differ by at most 2%. */
const MAX_SHAPE = 0.02
/** Gray levels a pixel must be brighter than its neighbour by, so that JPEG noise on flat areas doesn't flip bits. */
const MARGIN = 2

export interface PhotoPrint {
  /** 256 entries, 0 or 1: one per row and column comparison. */
  bits: Uint8Array
  /** The average red, green and blue, rounded. */
  colour: [number, number, number]
  /** The picture's own size, not the 17×16 drawing's. */
  width: number
  height: number
}

const gray = (rgba: ArrayLike<number>, x: number, y: number) => {
  const i = (y * PRINT_W + x) * 4
  return 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]
}

/** The print of a picture drawn to `PRINT_W`×`PRINT_H` RGBA pixels, of a picture `width`×`height`. */
export function photoPrint(rgba: ArrayLike<number>, width: number, height: number): PhotoPrint {
  const bits = new Uint8Array((PRINT_W - 1) * PRINT_H)
  let [r, g, b] = [0, 0, 0]
  for (let y = 0; y < PRINT_H; y++) {
    for (let x = 0; x < PRINT_W; x++) {
      const i = (y * PRINT_W + x) * 4
      r += rgba[i]
      g += rgba[i + 1]
      b += rgba[i + 2]
      if (x < PRINT_W - 1) bits[y * (PRINT_W - 1) + x] = gray(rgba, x, y) > gray(rgba, x + 1, y) + MARGIN ? 1 : 0
    }
  }
  const n = PRINT_W * PRINT_H
  return { bits, colour: [Math.round(r / n), Math.round(g / n), Math.round(b / n)], width, height }
}

/** Whether two prints are of the same picture (see the spec's "Same picture"). */
export function samePicture(a: PhotoPrint, b: PhotoPrint): boolean {
  let differing = 0
  for (let i = 0; i < a.bits.length; i++) if (a.bits[i] !== b.bits[i]) differing++
  if (differing > MAX_BITS) return false
  if (a.colour.some((c, i) => Math.abs(c - b.colour[i]) > MAX_COLOUR)) return false
  const [p, q] = [a.width * b.height, b.width * a.height]
  return Math.abs(p - q) <= MAX_SHAPE * Math.max(p, q)
}
