import { describe, expect, it } from 'vitest'
import { PRINT_H, PRINT_W, photoPrint, samePicture } from './photoMatch'

/** A 17×16 RGBA drawing, pixel by pixel from `pixel(x, y)`. */
function drawing(pixel: (x: number, y: number) => [number, number, number]): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(PRINT_W * PRINT_H * 4)
  for (let y = 0; y < PRINT_H; y++)
    for (let x = 0; x < PRINT_W; x++) {
      const [r, g, b] = pixel(x, y)
      rgba.set([r, g, b, 255], (y * PRINT_W + x) * 4)
    }
  return rgba
}

const print = (pixel: (x: number, y: number) => [number, number, number], width = 400, height = 300) =>
  photoPrint(drawing(pixel), width, height)

/** A print with `n` bits flipped from `base`. */
function flipped(base: ReturnType<typeof photoPrint>, n: number) {
  const bits = new Uint8Array(base.bits)
  for (let i = 0; i < n; i++) bits[i] ^= 1
  return { ...base, bits }
}

describe('photoPrint', () => {
  it('gives 256 bits', () => {
    expect(print((x) => [x * 10, x * 10, x * 10]).bits.length).toBe(256)
  })

  it('gives 0 bits for rows that get brighter to the right, 1 bits for darker', () => {
    const brighter = print((x) => [x * 10, x * 10, x * 10]).bits
    const darker = print((x) => [255 - x * 10, 255 - x * 10, 255 - x * 10]).bits
    expect(brighter.every((b) => b === 0)).toBe(true)
    expect(darker.every((b) => b === 1)).toBe(true)
  })

  it('gives 0 for red left of green and 1 the other way round', () => {
    const redLeft = print((x) => (x % 2 === 0 ? [255, 0, 0] : [0, 255, 0])).bits
    const greenLeft = print((x) => (x % 2 === 0 ? [0, 255, 0] : [255, 0, 0])).bits
    expect(redLeft[0]).toBe(0) // red (gray 76) left of green (gray 150)
    expect(greenLeft[0]).toBe(1)
  })

  it('needs a gray step of more than 2 for a 1 bit', () => {
    const step = (a: number, b: number) => print((x) => (x === 0 ? [a, a, a] : [b, b, b])).bits[0]
    expect(step(102, 100)).toBe(0) // exactly 2 brighter: not enough
    expect(step(103, 100)).toBe(1) // 3 brighter
  })

  it('gives the rounded average colour', () => {
    expect(print(() => [10, 20, 30]).colour).toEqual([10, 20, 30])
    // One of the 272 pixels is red 255: 255 / 272 ≈ 0.94, which rounds up to 1.
    expect(print((x, y) => (x === 0 && y === 0 ? [255, 0, 0] : [0, 0, 0])).colour[0]).toBe(1)
    // One of the 272 pixels is red 100: 100 / 272 ≈ 0.37, which rounds down to 0.
    expect(print((x, y) => (x === 0 && y === 0 ? [100, 0, 0] : [0, 0, 0])).colour[0]).toBe(0)
  })

  it('keeps the picture size', () => {
    const p = print(() => [1, 2, 3], 4032, 3024)
    expect([p.width, p.height]).toEqual([4032, 3024])
  })
})

describe('samePicture', () => {
  const base = print((x, y) => [(x * 13 + y * 7) % 256, (x * 5) % 256, (y * 17) % 256])

  it('is true for the same print', () => {
    expect(samePicture(base, base)).toBe(true)
  })

  it('is true with 16 bits flipped', () => {
    expect(samePicture(base, flipped(base, 16))).toBe(true)
  })

  it('is false with 17 bits flipped', () => {
    expect(samePicture(base, flipped(base, 17))).toBe(false)
  })

  it('is true with a channel 16 apart, false at 17', () => {
    const shifted = (d: number) => ({ ...base, colour: [base.colour[0] + d, base.colour[1], base.colour[2]] as typeof base.colour })
    expect(samePicture(base, shifted(16))).toBe(true)
    expect(samePicture(base, shifted(17))).toBe(false)
  })

  it('is true for the same shape at another size, false for a rotated one', () => {
    const big = { ...base, width: 4032, height: 3024 }
    expect(samePicture(big, { ...base, width: 400, height: 300 })).toBe(true)
    expect(samePicture(big, { ...base, width: 3024, height: 4032 })).toBe(false)
  })

  it('is false for a different shape past 2%', () => {
    const a = { ...base, width: 4000, height: 3000 }
    expect(samePicture(a, { ...base, width: 4000, height: 2250 })).toBe(false)
  })
})
