import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createTrip } from '../db/actions'
import { addAttachments } from '../db/attachments'
import { db } from '../db/db'
import { exifTakenAt } from '../domain/exif'
import { attachment } from '../test/fixtures'
import { inBatches, photoToSave } from './savePhotos'

const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('inBatches', () => {
  it('splits a list into batches of 20, in order', () => {
    expect(inBatches(range(0)).map((b) => b.length)).toEqual([])
    expect(inBatches(range(20)).map((b) => b.length)).toEqual([20])
    expect(inBatches(range(21)).map((b) => b.length)).toEqual([20, 1])
    const batches = inBatches(range(45))
    expect(batches.map((b) => b.length)).toEqual([20, 20, 5])
    expect(batches.flat()).toEqual(range(45))
  })
})

describe('photoToSave', () => {
  it('gives the photo with its date written in, and leaves the kept file alone', async () => {
    const tripId = await createTrip({ name: 'Lisbon', startDate: '2027-03-10', endDate: '2027-03-13', timeZone: 'Europe/Lisbon', currency: 'EUR' }, [{ name: 'Ana' }])
    const [id] = await addAttachments(tripId, [
      { kind: 'photo', name: 'Fado.jpg', type: 'image/jpeg', blob: new Blob([bytes], { type: 'image/jpeg' }), thumb: new Blob([bytes], { type: 'image/jpeg' }), sha256: 'x', takenAt: '2027-03-11T21:04' },
    ])
    const file = await photoToSave((await db.attachments.get(id))!)
    expect(file!.name).toBe('Fado.jpg')
    expect(file!.type).toBe('image/jpeg')
    expect(exifTakenAt(new Uint8Array(await file!.arrayBuffer()))).toBe('2027-03-11T21:04')
    expect(new Uint8Array(await (await db.files.get(id))!.blob!.arrayBuffer())).toEqual(bytes)
  })

  it("gives nothing for a photo that isn't here and can't be fetched", async () => {
    const a = attachment({ id: 'nofile01' })
    await db.attachments.put(a)
    expect(await photoToSave(a)).toBeUndefined()
  })
})
