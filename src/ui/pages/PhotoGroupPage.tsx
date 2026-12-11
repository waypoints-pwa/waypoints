import { useState } from 'react'
import { Link, useParams } from 'react-router'
import type { Attachment } from '../../db/types'
import { ATTACHABLE_TABLES } from '../../db/types'
import { fold } from '../../domain/places'
import { m } from '../../i18n'
import { attachableItems, bookingOf, cityOf, ownerFinder, tripCityList, tripPhotos } from '../attachments'
import { Notice } from '../components/bits'
import { SavePhotosSheet } from '../components/SavePhotos'
import { PhotosByDay, SelectBar, useSelection } from '../components/Attachments'
import { FILE_GROUPS, isFileGroup } from '../fileGroups'
import { ItemGone } from '../items/common'
import { tripPath, useTrip } from '../tripData'

/** All the trip's photos of one kind of thing (the whole trip, its stays…), by day. */
export function PhotoGroupPage() {
  const t = useTrip()
  const { group } = useParams()
  const selection = useSelection()
  const [deleted, setDeleted] = useState<string>()
  const [saving, setSaving] = useState<Attachment[]>()
  const back = tripPath(t.trip.id, 'photos') + '?view=photos'
  if (!isFileGroup(group)) return <ItemGone backTo={back} />
  const ownerOf = ownerFinder(t)
  const photos = tripPhotos(t).filter((a) => (ownerOf(a)?.table ?? (cityOf(a) ? 'cities' : 'trip')) === group)
  const label = FILE_GROUPS.find((g) => g.key === group)?.label
  return (
    <>
      <h2>{label}</h2>
      {photos.length === 0 ? (
        <>
          <p className="muted small">{m.files.noPhotosHere}</p>
          <Link className="link small" to={back}>
            {m.files.backToPhotos}
          </Link>
        </>
      ) : (
        <>
          <div className="row spread">
            <p className="muted small">{m.files.photoCount(photos.length)}</p>
            {!selection.active && !saving && (
              <div className="row">
                <button type="button" className="btn btn-small" onClick={() => setSaving(photos)}>
                  {m.files.saveToPhone}
                </button>
                <button
                  type="button"
                  className="btn btn-small"
                  onClick={() => {
                    setDeleted(undefined)
                    selection.start()
                  }}
                >
                  {m.common.select}
                </button>
              </div>
            )}
          </div>
          {deleted && <Notice kind="ok">{deleted}</Notice>}
          <PhotosByDay photos={photos} selection={selection} />
          {selection.active && <SelectBar shown={photos} noun="photo" selection={selection} onDeleted={(n) => setDeleted(m.files.deletedNotice.photo(n))} onSave={setSaving} />}
          {saving && <SavePhotosSheet photos={saving} onClose={() => setSaving(undefined)} />}
        </>
      )}
    </>
  )
}

/** All the photos of one item, or of one whole booking, by day. */
export function PhotoItemPage() {
  const t = useTrip()
  const { group, itemId } = useParams()
  const selection = useSelection()
  const [deleted, setDeleted] = useState<string>()
  const [saving, setSaving] = useState<Attachment[]>()
  const back = tripPath(t.trip.id, 'photos') + '?view=photos'
  const ownerOf = ownerFinder(t)
  const isTable = (ATTACHABLE_TABLES as readonly string[]).includes(group ?? '')
  const cityKey = group === 'city' ? fold(itemId ?? '') : undefined
  const cityPhotos = cityKey === undefined ? [] : tripPhotos(t).filter((a) => !ownerOf(a) && cityOf(a) !== undefined && fold(cityOf(a)!) === cityKey)
  const heading =
    group === 'city'
      ? (() => {
          const name = tripCityList(t).find((c) => fold(c.name) === cityKey)?.name ?? (cityPhotos[0] && cityOf(cityPhotos[0]))
          return name ? { emoji: '🏙️', title: name } : undefined
        })()
      : group === 'booking'
      ? (() => {
          const b = bookingOf(t, itemId)
          return b && { emoji: b.legs[0].emoji, title: b.route }
        })()
      : isTable
        ? attachableItems(t).get(`${group}:${itemId}`)
        : undefined
  if (!heading) return <ItemGone backTo={back} />
  const photos = group === 'city' ? cityPhotos : tripPhotos(t).filter((a) => {
    const owner = ownerOf(a)
    if (!owner) return false
    return group === 'booking' ? !!owner.booking && owner.id === itemId : !owner.booking && owner.table === group && owner.id === itemId
  })
  return (
    <>
      <h2>
        {heading.emoji} {heading.title}
      </h2>
      {photos.length === 0 ? (
        <>
          <p className="muted small">{m.files.noPhotosHere}</p>
          <Link className="link small" to={back}>
            {m.files.backToPhotos}
          </Link>
        </>
      ) : (
        <>
          <div className="row spread">
            <p className="muted small">{m.files.photoCount(photos.length)}</p>
            {!selection.active && !saving && (
              <div className="row">
                <button type="button" className="btn btn-small" onClick={() => setSaving(photos)}>
                  {m.files.saveToPhone}
                </button>
                <button
                  type="button"
                  className="btn btn-small"
                  onClick={() => {
                    setDeleted(undefined)
                    selection.start()
                  }}
                >
                  {m.common.select}
                </button>
              </div>
            )}
          </div>
          {deleted && <Notice kind="ok">{deleted}</Notice>}
          <PhotosByDay photos={photos} selection={selection} />
          {selection.active && <SelectBar shown={photos} noun="photo" selection={selection} onDeleted={(n) => setDeleted(m.files.deletedNotice.photo(n))} onSave={setSaving} />}
          {saving && <SavePhotosSheet photos={saving} onClose={() => setSaving(undefined)} />}
        </>
      )}
    </>
  )
}
