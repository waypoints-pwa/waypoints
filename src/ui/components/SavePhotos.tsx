import { useState } from 'react'
import { m } from '../../i18n'
import type { Attachment } from '../../db/types'
import { inBatches, photoToSave, SAVE_BATCH } from '../../lib/savePhotos'
import { shareFiles } from '../../lib/shareSheet'
import { useTripFiles } from '../attachments'
import { fmtBytes } from '../format'
import { useTrip } from '../tripData'
import { Notice } from './bits'

type Step = 'options' | 'preparing' | 'ready' | 'done'

/** The panel above the tab bar that saves photos to the phone's gallery through the share sheet, a batch at a time. */
export function SavePhotosSheet({ photos, onClose }: { photos: Attachment[]; onClose: () => void }) {
  const t = useTrip()
  const files = useTripFiles(t.trip.id)
  const meId = t.me?.id
  const mine = meId ? photos.filter((a) => a.addedBy === meId) : []
  const [leaveOut, setLeaveOut] = useState(true)
  const toSave = leaveOut ? photos.filter((a) => !meId || a.addedBy !== meId) : photos
  const batches = inBatches(toSave)
  const [step, setStep] = useState<Step>('options')
  const [batch, setBatch] = useState(0)
  const [ready, setReady] = useState<File[]>([])
  const [saved, setSaved] = useState(0)
  const [failed, setFailed] = useState(0)
  const [shareFailed, setShareFailed] = useState(false)

  const remote = toSave.filter((a) => !files?.get(a.id)?.blob)
  const remoteSize = remote.reduce((sum, a) => sum + a.size, 0)

  // Gets the photos of batch `i` ready, skipping a batch where none could be had.
  const prepare = async (i: number, savedSoFar: number, failedSoFar: number) => {
    let failures = failedSoFar
    for (let b = i; b < batches.length; b++) {
      setBatch(b)
      setStep('preparing')
      const files: File[] = []
      for (const a of batches[b]!) {
        const file = await photoToSave(a)
        if (file) files.push(file)
        else failures++
      }
      setFailed(failures)
      if (files.length > 0) {
        setReady(files)
        setStep('ready')
        return
      }
    }
    setSaved(savedSoFar)
    setStep('done')
  }

  const onShare = async () => {
    setShareFailed(false)
    const result = await shareFiles(ready)
    if (result === 'cancelled') return
    if (result === 'failed') {
      setShareFailed(true)
      return
    }
    const total = saved + ready.length
    setSaved(total)
    if (batch + 1 < batches.length) await prepare(batch + 1, total, failed)
    else setStep('done')
  }

  const from = batch * SAVE_BATCH + 1
  const to = Math.min((batch + 1) * SAVE_BATCH, toSave.length)

  return (
    <div className="save-sheet add-panel stack">
      {step === 'options' && (
        <>
          <strong>{m.files.saveTitle(toSave.length)}</strong>
          {meId && mine.length > 0 && (
            <label className="stack" style={{ gap: 2 }}>
              <span className="row">
                <input type="checkbox" checked={leaveOut} onChange={(e) => setLeaveOut(e.target.checked)} />
                {m.files.leaveOutMine(mine.length)}
              </span>
              <span className="small muted">{leaveOut && toSave.length === 0 ? m.files.allYours : m.files.inYourGallery}</span>
            </label>
          )}
          {remote.length > 0 && <p className="small muted">{m.files.fromServerFirst(remote.length, fmtBytes(remoteSize))}</p>}
          <div className="row">
            <button type="button" className="btn btn-small btn-ghost" onClick={onClose}>
              {m.common.cancel}
            </button>
            <button type="button" className="btn btn-small btn-primary" disabled={toSave.length === 0} onClick={() => void prepare(0, 0, 0)}>
              {m.files.saveContinue}
            </button>
          </div>
        </>
      )}
      {step === 'preparing' && (
        <>
          <p>{m.files.gettingReady(from, to)}</p>
          <div className="row">
            <button type="button" className="btn btn-small btn-ghost" onClick={onClose}>
              {m.common.cancel}
            </button>
          </div>
        </>
      )}
      {step === 'ready' && (
        <>
          <button type="button" className="btn btn-primary" onClick={() => void onShare()}>
            {m.files.saveBatch(ready.length)}
          </button>
          <p className="small muted">{m.files.shareHint}</p>
          {batches.length > 1 && <p className="small muted">{m.files.part(batch + 1, batches.length)}</p>}
          {shareFailed && <Notice kind="error">{m.files.shareFailed}</Notice>}
          <div className="row">
            <button type="button" className="btn btn-small btn-ghost" onClick={onClose}>
              {m.common.cancel}
            </button>
          </div>
        </>
      )}
      {step === 'done' && (
        <>
          {saved > 0 && <Notice kind="ok">{m.files.savedPhotos(saved)}</Notice>}
          {failed > 0 && <Notice kind="error">{m.files.couldntSave(failed)}</Notice>}
          <div className="row">
            <button type="button" className="btn btn-small btn-primary" onClick={onClose}>
              {m.common.done}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
