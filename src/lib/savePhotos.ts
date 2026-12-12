import { db } from '../db/db'
import type { Attachment } from '../db/types'
import { withTakenAt } from '../domain/exif'
import { fetchFull } from '../sync/files'

/** How many photos go into one share sheet. */
export const SAVE_BATCH = 20

export function inBatches<T>(list: T[], size = SAVE_BATCH): T[][] {
  const batches: T[][] = []
  for (let i = 0; i < list.length; i += size) batches.push(list.slice(i, i + size))
  return batches
}

/** The photo as a file to save: the full one (fetched from the server if it's not here) with its date written in. */
export async function photoToSave(a: Attachment): Promise<File | undefined> {
  try {
    const blob = (await db.files.get(a.id))?.blob ?? (await fetchFull(a.id))
    let bytes: Uint8Array = new Uint8Array(await blob.arrayBuffer())
    if (a.takenAt) bytes = withTakenAt(bytes, a.takenAt)
    return new File([bytes as BlobPart], a.name, { type: a.type })
  } catch {
    return undefined
  }
}
