import { describe, expect, it } from 'vitest'
import { checkRecord } from './records.ts'
import { ANA, BO, CY } from '../test/fixtures.ts'

const place = {
  id: 'place-0001',
  tripId: 'trip-0001',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  name: 'Torre dos Clérigos',
  category: 'sight',
}

describe('checkRecord places', () => {
  it('accepts a place with coordinates', () => {
    expect(() => checkRecord('places', { ...place, lat: 41.1456705, lng: -8.6145977 })).not.toThrow()
  })
  it('accepts a place without coordinates', () => {
    expect(() => checkRecord('places', place)).not.toThrow()
  })
  it('rejects coordinates out of range or not numbers', () => {
    expect(() => checkRecord('places', { ...place, lat: 91, lng: 0 })).toThrow()
    expect(() => checkRecord('places', { ...place, lat: '41', lng: 0 })).toThrow()
    expect(() => checkRecord('places', { ...place, lat: 0, lng: 181 })).toThrow()
  })
})

describe('checkRecord attachments city', () => {
  const attachment = {
    id: 'file-0001',
    tripId: 'trip-0001',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    kind: 'photo',
    name: 'a.jpg',
    type: 'image/jpeg',
    size: 3,
    sha256: 'a'.repeat(64),
  }
  it('accepts a city and refuses a 201-character one', () => {
    expect(() => checkRecord('attachments', { ...attachment, city: 'Lisbon' })).not.toThrow()
    expect(() => checkRecord('attachments', { ...attachment, city: 'a'.repeat(201) })).toThrow()
  })
})

describe('checkRecord packing items', () => {
  const item = {
    id: 'pack-0001',
    tripId: 'trip-0001',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    text: 'Charger',
  }
  it('accepts a valid item', () => {
    expect(() => checkRecord('packingItems', item)).not.toThrow()
    expect(() => checkRecord('packingItems', { ...item, packed: true, bringer: 'ana-0001' })).not.toThrow()
  })
  it('rejects a missing text', () => {
    const { text: _text, ...without } = item
    expect(() => checkRecord('packingItems', without)).toThrow('It contains an invalid packing item.')
  })
  it('rejects a 500-character text', () => {
    expect(() => checkRecord('packingItems', { ...item, text: 'a'.repeat(500) })).toThrow('It contains an invalid packing item.')
  })
})

describe('checkRecord expenses payers', () => {
  const expense = {
    id: 'cost0001',
    tripId: 'trip-0001',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    title: 'Dinner',
    amount: 60,
    currency: 'EUR',
    date: '2027-03-10',
    category: 'food',
    paidBy: ANA,
    split: { kind: 'equal', among: [ANA, BO, CY] },
  }
  it('accepts equal payers', () => {
    expect(() => checkRecord('expenses', { ...expense, payers: { kind: 'equal', among: [ANA, BO] } })).not.toThrow()
  })
  it('accepts exact payers', () => {
    expect(() => checkRecord('expenses', { ...expense, payers: { kind: 'exact', amounts: { [ANA]: 40, [BO]: 20 } } })).not.toThrow()
  })
  it('accepts an expense without payers', () => {
    expect(() => checkRecord('expenses', expense)).not.toThrow()
  })
  it('rejects invalid payers', () => {
    expect(() => checkRecord('expenses', { ...expense, payers: { kind: 'equal', among: ['x'] } })).toThrow()
    expect(() => checkRecord('expenses', { ...expense, payers: 'ana' })).toThrow()
  })

  it('accepts categoryPending true, false or absent', () => {
    expect(() => checkRecord('expenses', { ...expense, categoryPending: true })).not.toThrow()
    expect(() => checkRecord('expenses', { ...expense, categoryPending: false })).not.toThrow()
    expect(() => checkRecord('expenses', expense)).not.toThrow()
  })
  it('rejects a categoryPending that is not a boolean', () => {
    expect(() => checkRecord('expenses', { ...expense, categoryPending: 'yes' })).toThrow()
  })
})

describe('checkRecord votes', () => {
  const vote = {
    id: 'vote-0001',
    tripId: 'trip-0001',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    placeId: 'plac-0001',
    by: 'ana-0001',
  }
  it('accepts a valid vote', () => {
    expect(() => checkRecord('votes', vote)).not.toThrow()
  })
  it('rejects a missing by', () => {
    const { by: _by, ...without } = vote
    expect(() => checkRecord('votes', without)).toThrow('It contains an invalid vote.')
  })
})
