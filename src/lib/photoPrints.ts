import { db } from '../db/db'
import type { Attachment } from '../db/types'
import { PRINT_H, PRINT_W, photoPrint, samePicture } from '../domain/photoMatch.ts'
import type { PhotoPrint } from '../domain/photoMatch.ts'

/*
 * Finding out which picked photos are already in a trip, by what's in the picture. Fingerprints live in
 * memory only: nothing is stored or sent.
 */

/** Longer side of the first drawing, as for the stored previews. */
const FIRST_PX = 400

function canvasOf(width: number, height: number): CanvasRenderingContext2D | undefined {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d', { willReadFrequently: true }) ?? undefined
}

/** The picture's print, or undefined when it can't be decoded or drawn. */
export async function printOf(blob: Blob): Promise<PhotoPrint | undefined> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(blob)
  } catch {
    return undefined
  }
  try {
    const scale = Math.min(1, FIRST_PX / Math.max(bitmap.width, bitmap.height))
    const first = canvasOf(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)))
    const small = canvasOf(PRINT_W, PRINT_H)
    if (!first || !small) return undefined
    first.imageSmoothingQuality = 'high'
    first.drawImage(bitmap, 0, 0, first.canvas.width, first.canvas.height)
    small.imageSmoothingQuality = 'high'
    small.drawImage(first.canvas, 0, 0, PRINT_W, PRINT_H)
    return photoPrint(small.getImageData(0, 0, PRINT_W, PRINT_H).data, bitmap.width, bitmap.height)
  } catch {
    return undefined
  } finally {
    bitmap.close()
  }
}

/** The trip photos' prints, by attachment id, measured once while the app is open. */
const tripPrints = new Map<string, PhotoPrint>()

async function tripPrint(photo: Attachment): Promise<PhotoPrint | undefined> {
  const known = tripPrints.get(photo.id)
  if (known) return known
  const stored = await db.files.get(photo.id)
  const source = stored?.thumb ?? stored?.blob
  if (!source) return undefined // not on this phone (yet): tried again next time
  const print = await printOf(source)
  if (print) tripPrints.set(photo.id, print)
  return print
}

/** For each picked file, in order, the first trip photo with the same picture, or undefined. */
export async function alreadyInTrip(picked: File[], photos: Attachment[]): Promise<(Attachment | undefined)[]> {
  const found: (Attachment | undefined)[] = []
  for (const file of picked) {
    const print = await printOf(file)
    let match: Attachment | undefined
    if (print) {
      for (const photo of photos) {
        const other = await tripPrint(photo)
        if (other && samePicture(print, other)) {
          match = photo
          break
        }
      }
    }
    found.push(match)
  }
  return found
}
