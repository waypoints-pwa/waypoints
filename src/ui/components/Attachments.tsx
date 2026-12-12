import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { m } from '../../i18n'
import { addAttachments, deleteAttachments, type AttachedTo } from '../../db/attachments'
import type { AttachableTable, Attachment, AttachmentKind, StoredFile } from '../../db/types'
import { fold } from '../../domain/places'
import { FileProblem, prepareDocument, preparePhoto } from '../../lib/files'
import { alreadyInTrip } from '../../lib/photoPrints'
import {
  attachableItems,
  byTimeTaken,
  isPhoto,
  ITEM_GROUPS,
  ownerFinder,
  parseTarget,
  photoTime,
  showsOn,
  sortDocuments,
  stateBadge,
  stateFinder,
  stateText,
  targetBooking,
  targetOf,
  tripCityList,
  useObjectUrl,
  useTripFiles,
  wholeByDefault,
  type Booking,
  type FileState,
  type ItemRef,
} from '../attachments'
import { fmtBytes, fmtDay } from '../format'
import { usable, useServer } from '../hooks'
import { tripPath, useTrip } from '../tripData'
import { Notice } from './bits'
import { Field } from './fields'

export type Select = { on: boolean; toggle: () => void }

export function PhotoTile({ a, file, state, select }: { a: Attachment; file?: StoredFile; state: FileState; select?: Select }) {
  const t = useTrip()
  const preview = file?.thumb ?? (isPhoto(a) ? file?.blob : undefined)
  const url = useObjectUrl(preview, `${a.id}:${file?.thumb ? 'thumb' : 'full'}`)
  const badge = stateBadge(state)
  const inner = (
    <>
      {url ? <img src={url} alt="" loading="lazy" /> : <span className="tile-icon">{isPhoto(a) ? '📷' : '📄'}</span>}
      {badge && <span className="tile-badge">{badge}</span>}
      {select?.on && <span className="tile-check">✓</span>}
    </>
  )
  if (select) {
    return (
      <button type="button" className={`tile${select.on ? ' selected' : ''}`} aria-pressed={select.on} aria-label={a.caption || a.name} onClick={select.toggle}>
        {inner}
      </button>
    )
  }
  return (
    <Link className="tile" to={tripPath(t.trip.id, 'files', a.id)} aria-label={a.caption || a.name}>
      {inner}
    </Link>
  )
}

const docEmoji = (a: Attachment) => (a.type === 'application/pdf' ? '📄' : a.type.startsWith('image/') ? '🖼️' : a.type.includes('pkpass') ? '🎫' : '📎')

export function DocumentRow({ a, file, state, item, select }: { a: Attachment; file?: StoredFile; state: FileState; item?: ItemRef; select?: Select }) {
  const t = useTrip()
  const url = useObjectUrl(file?.thumb, `${a.id}:thumb`)
  const status = state === 'shared' || state === 'local' ? undefined : stateText(state, a, t)
  const inner = (
    <>
      {select?.on && <span className="row-check">✓</span>}
      {url ? <img className="list-thumb" src={url} alt="" /> : <span className="list-emoji">{docEmoji(a)}</span>}
      <span className="list-text">
        <strong>{a.name}</strong>
        <small className="muted">{[item ? `${item.emoji} ${item.title}` : undefined, a.caption, fmtBytes(a.size)].filter(Boolean).join(' · ')}</small>
        {status && <small className="muted">{status}</small>}
      </span>
    </>
  )
  if (select) {
    return (
      <button type="button" className={`list-row${select.on ? ' selected' : ''}`} aria-pressed={select.on} onClick={select.toggle}>
        {inner}
      </button>
    )
  }
  return (
    <Link className="list-row" to={tripPath(t.trip.id, 'files', a.id)}>
      {inner}
    </Link>
  )
}

export interface Selection {
  active: boolean
  ids: Set<string>
  start: () => void
  stop: () => void
  toggle: (id: string) => void
  setAll: (ids: string[]) => void
}

/** Select mode for deleting several files at once. */
export function useSelection(): Selection {
  const [active, setActive] = useState(false)
  const [ids, setIds] = useState<Set<string>>(new Set())
  return {
    active,
    ids,
    start: () => {
      setIds(new Set())
      setActive(true)
    },
    stop: () => {
      setIds(new Set())
      setActive(false)
    },
    toggle: (id) =>
      setIds((prev) => {
        const next = new Set(prev)
        if (!next.delete(id)) next.add(id)
        return next
      }),
    setAll: (all) => setIds(new Set(all)),
  }
}

/** The select mode's `select` prop for one file: only while selecting. */
export const selectOf = (selection: Selection, id: string): Select | undefined =>
  selection.active ? { on: selection.ids.has(id), toggle: () => selection.toggle(id) } : undefined

/** The bar above the tab bar in select mode: how many are ticked, select all, delete, cancel. */
export function SelectBar({
  shown,
  noun,
  selection,
  onDeleted,
  onSave,
}: {
  shown: Attachment[]
  noun: 'photo' | 'document'
  selection: Selection
  onDeleted: (n: number) => void
  onSave?: (picked: Attachment[]) => void
}) {
  const t = useTrip()
  const ownerOf = ownerFinder(t)
  const picked = shown.filter((a) => selection.ids.has(a.id))
  const n = picked.length
  const onDelete = async () => {
    if (!n) return
    const everyLeg = picked.some((a) => ownerOf(a)?.booking) ? m.files.wholeBookingGoes[noun] : ''
    const forEveryone = t.server && picked.some((a) => !a.private) ? m.files.deletedForEveryone[noun] : ''
    if (!confirm([m.files.deleteSome[noun](n), everyLeg, forEveryone].filter(Boolean).join(' '))) return
    await deleteAttachments(picked.map((a) => a.id))
    selection.stop()
    onDeleted(n)
  }
  return (
    <div className="select-bar">
      <strong>{m.files.nSelected[noun](n)}</strong>
      <button type="button" className="btn btn-small" onClick={() => selection.setAll(shown.map((a) => a.id))}>
        {m.files.selectAll}
      </button>
      {onSave && (
        <button
          type="button"
          className="btn btn-small"
          disabled={n === 0}
          onClick={() => {
            onSave(picked)
            selection.stop()
          }}
        >
          {m.files.saveSelected}
        </button>
      )}
      <button type="button" className="btn btn-small btn-danger" disabled={n === 0} onClick={() => void onDelete()}>
        {m.common.delete}
      </button>
      <button type="button" className="btn btn-small btn-ghost" onClick={selection.stop}>
        {m.common.cancel}
      </button>
    </div>
  )
}

/** Photos under their days, each day a grid of tiles. */
export function PhotosByDay({ photos, selection }: { photos: Attachment[]; selection?: Selection }) {
  const t = useTrip()
  const files = useTripFiles(t.trip.id)
  const stateOf = stateFinder(t)
  const days = new Map<string, Attachment[]>()
  for (const a of photos) {
    const day = photoTime(a).slice(0, 10)
    days.set(day, [...(days.get(day) ?? []), a])
  }
  return (
    <>
      {[...days].map(([day, list]) => (
        <div key={day} className="stack" style={{ gap: 6 }}>
          <h4 className="small muted">{fmtDay(day)}</h4>
          <div className="photo-grid">
            {list.map((a) => (
              <PhotoTile key={a.id} a={a} file={files?.get(a.id)} state={stateOf(a, files?.get(a.id))} select={selection && selectOf(selection, a.id)} />
            ))}
          </div>
        </div>
      ))}
    </>
  )
}

/** Documents first, then a grid of photos, of one item or of the whole trip. Those of a whole booking say so. */
export function AttachmentList({ attachments, showItems }: { attachments: Attachment[]; showItems?: boolean }) {
  const t = useTrip()
  const files = useTripFiles(t.trip.id)
  const ownerOf = ownerFinder(t)
  const stateOf = stateFinder(t)
  const docs = sortDocuments(attachments.filter((a) => !isPhoto(a)), ownerOf)
  const photos = attachments.filter(isPhoto).sort(byTimeTaken)
  return (
    <>
      {docs.length > 0 && (
        <ul className="list">
          {docs.map((a) => (
            <li key={a.id}>
              <DocumentRow a={a} file={files?.get(a.id)} state={stateOf(a, files?.get(a.id))} item={showItems || ownerOf(a)?.booking ? ownerOf(a) : undefined} />
            </li>
          ))}
        </ul>
      )}
      {photos.length > 0 && (
        <div className="photo-grid">
          {photos.map((a) => (
            <PhotoTile key={a.id} a={a} file={files?.get(a.id)} state={stateOf(a, files?.get(a.id))} />
          ))}
        </div>
      )}
    </>
  )
}

/** What a photo or document belongs to: the whole trip, or one of its items. */
export function BelongsToField({ value, onChange, cities = false }: { value: string; onChange: (target: string) => void; cities?: boolean }) {
  const t = useTrip()
  const items = [...attachableItems(t).values()]
  const cityNames = cities ? tripCityList(t).map((c) => c.name) : []
  // A city no longer in the trip stays on offer while it's the one picked.
  const current = value.startsWith('city:') ? value.slice(5) : ''
  if (cities && current && !cityNames.some((n) => fold(n) === fold(current))) cityNames.push(current)
  return (
    <Field label={m.files.belongsTo}>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t.trip.emoji ?? '🧳'} {m.files.wholeTrip}</option>
        {cityNames.length > 0 && (
          <optgroup label={m.files.groups.cities}>
            {cityNames.map((name) => (
              <option key={name} value={'city:' + name}>
                🏙️ {name}
              </option>
            ))}
          </optgroup>
        )}
        {(Object.entries(ITEM_GROUPS) as [AttachableTable, string][]).map(([table, label]) => {
          const list = items.filter((i) => i.table === table).sort((a, b) => (a.day ?? '').localeCompare(b.day ?? '') || a.title.localeCompare(b.title))
          if (!list.length) return null
          return (
            <optgroup key={table} label={label}>
              {list.map((i) => (
                <option key={i.id} value={targetOf({ itemTable: i.table, itemId: i.id })}>
                  {i.emoji} {i.title}
                  {i.day ? ` · ${fmtDay(i.day)}` : ''}
                </option>
              ))}
            </optgroup>
          )
        })}
      </select>
    </Field>
  )
}

/**
 * For a journey on one booking with others: whether it's for all of them (an e-ticket for connecting
 * flights) or for this one only. For a journey on its own, how to put it on one booking with others.
 */
export function WholeBookingField(props: { target: string; booking?: Booking; kind: AttachmentKind; value: boolean; onChange: (whole: boolean) => void }) {
  const t = useTrip()
  const { itemTable, itemId } = parseTarget(props.target)
  if (itemTable !== 'transports') return null
  if (!props.booking) {
    if (props.kind !== 'document') return null
    const what = t.transports.find((r) => r.id === itemId)?.mode === 'flight' ? 'flight' : 'journey'
    return <p className="muted small">{m.files.shareBooking[what]}</p>
  }
  const others = props.booking.legs.filter((l) => l.id !== itemId)
  return (
    <label className="check">
      <input type="checkbox" checked={props.value} onChange={(e) => props.onChange(e.target.checked)} />
      <span>
        {m.files.forEvery[props.booking.noun](props.booking.ref)}
        <small>{m.files.alsoShowsOn(others.map((l) => l.title).join(', '))}</small>
      </span>
    </label>
  )
}

const PICK: Record<AttachmentKind, { label: string; accept?: string }> = {
  photo: { label: m.files.addPhotos, accept: 'image/*' },
  // Any file: PDFs, screenshots, wallet passes…
  document: { label: m.files.addDocuments },
}

/**
 * Buttons to add photos or documents, then what to add them as. On an item's page they belong to it;
 * on the Files tab (`choose`), to whatever is picked, the whole trip by default.
 */
export function AddAttachments({ to, choose = false }: { to?: AttachedTo; choose?: boolean }) {
  const t = useTrip()
  const server = usable(useServer())
  const [picked, setPicked] = useState<{ kind: AttachmentKind; files: File[] }>()
  const [target, setTarget] = useState(to ? targetOf(to) : '')
  const [caption, setCaption] = useState('')
  const [onlyHere, setOnlyHere] = useState(false)
  const [wholeBooking, setWholeBooking] = useState<boolean>()
  const [progress, setProgress] = useState<string>()
  const [result, setResult] = useState<{ added: number; kind: AttachmentKind; problems: string[]; skipped: number }>()
  // For a picked set of photos: the trip photo each is already in (undefined while checking), and which of those are added anyway.
  const [matches, setMatches] = useState<(Attachment | undefined)[]>()
  const [ticked, setTicked] = useState<Set<number>>(new Set())
  const checkRun = useRef(0)
  const files = useTripFiles(t.trip.id)
  const stateOf = stateFinder(t)
  // Whether it goes to the server is a question only where there's a server.
  const askPrivacy = Boolean(t.server || server)
  const limit = t.server ? server?.fileLimit : undefined
  const booking = targetBooking(t, target)
  const whole = wholeBooking ?? (picked ? wholeByDefault(picked.kind) : false)

  const pick = (kind: AttachmentKind, list: FileList | null) => {
    if (!list?.length) return
    setPicked({ kind, files: [...list] })
    if (kind === 'document' && target.startsWith('city:')) setTarget('')
    setCaption('')
    setOnlyHere(false)
    setWholeBooking(undefined)
    setResult(undefined)
    setMatches(undefined)
    setTicked(new Set())
    const run = ++checkRun.current
    if (kind === 'photo') {
      const photos = [...list]
      alreadyInTrip(photos, t.attachments.filter(isPhoto))
        .catch(() => photos.map(() => undefined))
        .then((r) => {
          if (run === checkRun.current) setMatches(r)
        })
    }
  }

  const cancel = () => {
    checkRun.current++
    setPicked(undefined)
    setMatches(undefined)
    setTicked(new Set())
  }

  const checking = picked?.kind === 'photo' && !matches
  const found = matches?.flatMap((a, i) => (a ? [{ a, i }] : [])) ?? []
  const toAddIndexes = picked ? picked.files.flatMap((_, i) => (matches?.[i] && !ticked.has(i) ? [] : [i])) : []

  const add = async () => {
    if (!picked) return
    const problems: string[] = []
    let added = 0
    const skipped = picked.files.length - toAddIndexes.length
    const toAdd = toAddIndexes.map((i) => picked.files[i])
    for (const [i, file] of toAdd.entries()) {
      setProgress(toAdd.length > 1 ? m.files.addingOf(i + 1, toAdd.length) : m.files.adding)
      try {
        const ready = picked.kind === 'photo' ? await preparePhoto(file) : await prepareDocument(file)
        if (limit && !onlyHere && ready.blob.size > limit) {
          throw new FileProblem(m.files.tooLarge(file.name, fmtBytes(limit)))
        }
        // One at a time: what's added stays added, even if a later file fails.
        await addAttachments(t.trip.id, [ready], {
          to: { ...parseTarget(target), wholeBooking: Boolean(booking) && whole },
          private: onlyHere,
          addedBy: t.me?.id,
          caption: toAdd.length === 1 ? caption.trim() || undefined : undefined,
        })
        added++
      } catch (err) {
        problems.push(err instanceof FileProblem ? err.message : m.files.couldntBeAdded(file.name))
      }
    }
    setProgress(undefined)
    setPicked(undefined)
    setMatches(undefined)
    setTicked(new Set())
    setResult({ added, kind: picked.kind, problems, skipped })
  }

  return (
    <>
      {!picked && (
        <div className="actions">
          {(Object.entries(PICK) as [AttachmentKind, (typeof PICK)[AttachmentKind]][]).map(([kind, { label, accept }]) => (
            <label key={kind} className="btn btn-small">
              {label}
              <input
                type="file"
                accept={accept}
                multiple
                hidden
                onChange={(e) => {
                  pick(kind, e.target.files)
                  e.target.value = ''
                }}
              />
            </label>
          ))}
        </div>
      )}
      {result && result.added > 0 && !result.problems.length && (
        <Notice kind="ok">{m.files.added[result.kind](result.added) + (result.skipped ? ' ' + m.files.wereAlreadyIn(result.skipped) : '')}</Notice>
      )}
      {result && result.problems.length > 0 && (
        <Notice kind="error">
          {[...(result.added ? [m.files.added[result.kind](result.added)] : []), ...result.problems, ...(result.skipped ? [m.files.wereAlreadyIn(result.skipped)] : [])].join(' ')}
        </Notice>
      )}
      {picked && (
        <div className="add-panel stack">
          <strong>
            {m.files.addSome[picked.kind](toAddIndexes.length)}
            {picked.files.length <= 3 && <span className="muted small"> · {picked.files.map((f) => f.name).join(', ')}</span>}
          </strong>
          {checking && <p className="muted small">{m.files.checkingPhotos}</p>}
          {found.length > 0 && (
            <>
              <p className="muted small">{m.files.alreadyIn(found.length)}</p>
              <div className="photo-grid match-grid">
                {found.map(({ a, i }) => (
                  <PhotoTile
                    key={i}
                    a={a}
                    file={files?.get(a.id)}
                    state={stateOf(a, files?.get(a.id))}
                    select={{
                      on: ticked.has(i),
                      toggle: () =>
                        setTicked((prev) => {
                          const next = new Set(prev)
                          if (!next.delete(i)) next.add(i)
                          return next
                        }),
                    }}
                  />
                ))}
              </div>
            </>
          )}
          {choose && <BelongsToField value={target} onChange={setTarget} cities={picked.kind === 'photo'} />}
          <WholeBookingField target={target} booking={booking} kind={picked.kind} value={whole} onChange={setWholeBooking} />
          {picked.files.length === 1 && (
            <Field label={m.files.caption}>
              <input className="input" value={caption} maxLength={10_000} placeholder={m.files.optional} onChange={(e) => setCaption(e.target.value)} />
            </Field>
          )}
          {askPrivacy && (
            <label className="check">
              <input type="checkbox" checked={onlyHere} onChange={(e) => setOnlyHere(e.target.checked)} />
              <span>
                {m.files.onlyOnThisPhone}
                <small>
                  {t.server ? m.files.notSentToServer : m.files.staysHere}
                </small>
              </span>
            </label>
          )}
          {progress ? (
            <p className="muted small">{progress}</p>
          ) : (
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={cancel}>
                {m.common.cancel}
              </button>
              <button type="button" className="btn btn-primary" disabled={checking || toAddIndexes.length === 0} onClick={() => void add()}>
                {m.common.add}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

/** On an item's page: its photos and documents (a journey's include those of its whole booking), and adding more. */
export function AttachmentsCard({ table, id }: { table: AttachableTable; id: string }) {
  const t = useTrip()
  const ownerOf = ownerFinder(t)
  const mine = t.attachments.filter((a) => showsOn(ownerOf(a), table, id))
  return (
    <section className="card">
      <h3>{m.files.photosAndDocuments}</h3>
      <AttachmentList attachments={mine} />
      {/* Afresh for each item: going from one item's page straight to another's keeps this card. */}
      <AddAttachments key={`${table}:${id}`} to={{ itemTable: table, itemId: id }} />
    </section>
  )
}
