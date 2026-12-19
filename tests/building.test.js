import { expect, test } from 'vitest'
import { newProgress, resume } from '../src/world'

const grass = () => ({ terrain: 'Grass', elevation: 0, passable: true })

test('a hut consumes materials once and blocks walking after reload', () => {
  const progress = newProgress({ col: 0, row: 0 })
  const trip = resume([[grass(), grass()]], progress)
  expect(trip.build(1, 0).turns).toBe(1)
  expect(trip.build(1, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(1)
  expect(progress.inventory.slice(1, 3)).toEqual([{ item: 'Wood', count: 4 }, { item: 'Stone', count: 2 }])
  expect(resume([[grass(), grass()]], progress).walk(1, 0).turns).toBe(0)
})

test('placement leaves a route to existing buildings and rejects invalid sites for free', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.buildings = [{ name: 'Hut', col: 3, row: 0 }]
  const trip = resume([[grass(), grass(), grass(), grass()], [{ ...grass(), terrain: 'Water', passable: false }, grass()]], progress)
  const before = structuredClone(progress)
  expect(trip.build(1, 0).reason).toMatch(/access/)
  expect(trip.build(1, 1).reason).toMatch(/approach/)
  expect(trip.build(0, 1).reason).toMatch(/grass/)
  expect(trip.build(2, 0).turns).toBe(0)
  expect(progress).toEqual(before)
})

test('missing stone leaves wood in the pack', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.inventory[2] = null
  const trip = resume([[grass(), grass()]], progress)
  expect(trip.build(1, 0)).toEqual({ turns: 0, reason: 'Missing 2 Stone' })
  expect(progress.inventory[1].count).toBe(8)
})
