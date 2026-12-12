import { isDay, isTime } from './time.ts'

/*
 * When a photo was taken, from the EXIF data in a JPEG: what the camera wrote, as its wall-clock
 * time (cameras and phones keep local time). Only the date and time are read, nothing else; the
 * photo the app keeps is redrawn without any of it (location included).
 */

const DATE_TIME = 0x0132
const EXIF_IFD = 0x8769
const DATE_TIME_ORIGINAL = 0x9003
const DATE_TIME_DIGITIZED = 0x9004

/** How many bytes from the start of a file to read: EXIF comes before the image. */
export const EXIF_BYTES = 256 * 1024

/** "YYYY-MM-DDTHH:MM", or undefined when the photo doesn't say. */
export function exifTakenAt(bytes: Uint8Array): string | undefined {
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    if (view.getUint16(0) !== 0xffd8) return undefined // not a JPEG
    let offset = 2
    while (offset + 4 <= view.byteLength) {
      const marker = view.getUint16(offset)
      if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return undefined // image data: no EXIF before it
      const length = view.getUint16(offset + 2)
      // APP1 starting "Exif\0\0", then a TIFF header and its directories.
      if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966 && view.getUint16(offset + 8) === 0) {
        return readTiff(view, offset + 10, Math.min(view.byteLength, offset + 2 + length))
      }
      offset += 2 + length
    }
  } catch {
    // Cut short or malformed: no date.
  }
  return undefined
}

function readTiff(view: DataView, tiff: number, end: number): string | undefined {
  const order = view.getUint16(tiff)
  if (order !== 0x4949 && order !== 0x4d4d) return undefined
  const little = order === 0x4949
  const u16 = (at: number) => view.getUint16(at, little)
  const u32 = (at: number) => view.getUint32(at, little)

  /** A directory's entries: tag → where its value is (or the value itself, for small ones). */
  const entries = (ifd: number) => {
    const out = new Map<number, { count: number; at: number; value: number }>()
    if (ifd + 2 > end) return out
    const n = u16(ifd)
    for (let i = 0; i < n && ifd + 2 + (i + 1) * 12 <= end; i++) {
      const entry = ifd + 2 + i * 12
      out.set(u16(entry), { count: u32(entry + 4), at: entry + 8, value: u32(entry + 8) })
    }
    return out
  }
  const text = (entry: { count: number; at: number; value: number } | undefined) => {
    if (!entry || entry.count < 16) return undefined
    const start = tiff + entry.value
    if (start + 16 > end) return undefined
    let s = ''
    for (let i = 0; i < 16; i++) s += String.fromCharCode(view.getUint8(start + i))
    return wallClock(s)
  }

  const ifd0 = entries(tiff + u32(tiff + 4))
  const exifIfd = ifd0.get(EXIF_IFD)
  const exif = exifIfd ? entries(tiff + exifIfd.value) : new Map()
  return text(exif.get(DATE_TIME_ORIGINAL)) ?? text(exif.get(DATE_TIME_DIGITIZED)) ?? text(ifd0.get(DATE_TIME))
}

/*
 * The same JPEG with the date it was taken written in as an EXIF block (the file saved to the phone;
 * the app's own copy never changes). Bytes that aren't a JPEG, a date that isn't "YYYY-MM-DDTHH:MM", and
 * a JPEG that already has EXIF before its image come back unchanged.
 */
const TAKEN_AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
const EXIF_HEADER = [0x45, 0x78, 0x69, 0x66, 0, 0] // "Exif\0\0"
const EXIF_SEGMENT_BYTES = 138

export function withTakenAt(jpeg: Uint8Array, takenAt: string): Uint8Array {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8 || !TAKEN_AT.test(takenAt)) return jpeg
  if (hasExifBeforeImage(jpeg)) return jpeg
  // After the APP0 segment when the JFIF one comes first, else right after the start marker.
  const at = jpeg[2] === 0xff && jpeg[3] === 0xe0 ? 4 + ((jpeg[4] << 8) | jpeg[5]) : 2
  if (at > jpeg.length) return jpeg
  const out = new Uint8Array(jpeg.length + EXIF_SEGMENT_BYTES)
  out.set(jpeg.subarray(0, at), 0)
  out.set(takenAtSegment(takenAt), at)
  out.set(jpeg.subarray(at), at + EXIF_SEGMENT_BYTES)
  return out
}

function hasExifBeforeImage(bytes: Uint8Array): boolean {
  let offset = 2
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff && bytes[offset + 1] !== 0xda) {
    if (bytes[offset + 1] === 0xe1 && EXIF_HEADER.every((b, i) => bytes[offset + 4 + i] === b)) return true
    offset += 2 + ((bytes[offset + 2] << 8) | bytes[offset + 3])
  }
  return false
}

/** An APP1 segment: "Exif\0\0", then a big-endian TIFF block with the date in both date tags. */
function takenAtSegment(takenAt: string): Uint8Array {
  const segment = new Uint8Array(EXIF_SEGMENT_BYTES)
  const view = new DataView(segment.buffer)
  segment.set([0xff, 0xe1, 0x00, 0x88, ...EXIF_HEADER], 0)
  const tiff = 10
  const entry = (at: number, tag: number, count: number, value: number) => {
    view.setUint16(tiff + at, tag)
    view.setUint16(tiff + at + 2, 2) // ASCII
    view.setUint32(tiff + at + 4, count)
    view.setUint32(tiff + at + 8, value)
  }
  segment.set([0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08], tiff) // "MM", 42, IFD0 at 8
  view.setUint16(tiff + 8, 2) // IFD0: DateTime, and the pointer to the Exif directory
  entry(10, DATE_TIME, 20, 68)
  view.setUint16(tiff + 22, EXIF_IFD)
  view.setUint16(tiff + 24, 4)
  view.setUint32(tiff + 26, 1)
  view.setUint32(tiff + 30, 38)
  view.setUint16(tiff + 38, 2) // Exif directory: DateTimeOriginal and DateTimeDigitized
  entry(40, DATE_TIME_ORIGINAL, 20, 88)
  entry(52, DATE_TIME_DIGITIZED, 20, 108)
  const stamp = `${takenAt.slice(0, 4)}:${takenAt.slice(5, 7)}:${takenAt.slice(8, 10)} ${takenAt.slice(11)}:00`
  for (const at of [68, 88, 108]) for (let i = 0; i < stamp.length; i++) segment[tiff + at + i] = stamp.charCodeAt(i)
  return segment
}

/** "2027:03:11 21:04" → "2027-03-11T21:04"; blanks and zeros ("0000:00:00") → undefined. */
function wallClock(s: string): string | undefined {
  const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}:\d{2})$/.exec(s)
  if (!m) return undefined
  const day = `${m[1]}-${m[2]}-${m[3]}`
  return Number(m[1]) >= 1990 && isDay(day) && isTime(m[4]) ? `${day}T${m[4]}` : undefined
}
