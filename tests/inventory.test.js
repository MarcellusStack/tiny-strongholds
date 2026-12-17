import { expect, test } from 'vitest'
import { newProgress, resume } from '../src/world'
import { transfer } from '../src/resources/inventory'

test('inspection switches reusable tools and reports a missing tool for free', () => {
  const progress = newProgress({ col: 1, row: 0 })
  const world = [['Woodland', 'Grass', 'Rough ground', 'Water'].map(terrain =>
    ({ terrain, elevation: 0, passable: true }))]
  world[0][2].landmark = 'Surface ore'
  const trip = resume(world, progress)
  expect(trip.inspect(0, 0).tool).toEqual({ selected: 'Axe' })
  expect(trip.inspect(2, 0).tool).toEqual({ selected: 'Pickaxe' })
  expect(trip.inspect(3, 0).tool).toEqual({ selected: 'Fishing rod' })
  expect(trip.inspect(1, 0).tool).toBeUndefined()
  expect(trip.inspect(0, 0).tool).toEqual({ selected: 'Axe' })
  expect(progress.toolBelt).toEqual(['Axe', 'Pickaxe', 'Fishing rod'])
  progress.toolBelt = ['Pickaxe']
  expect(trip.inspect(0, 0).tool).toEqual({ missing: 'Axe' })
  expect(progress.elapsed).toBe(0)
})

test('a full pack merges what fits and keeps the overflow in the source', () => {
  const { inventory, gold } = newProgress()
  expect(gold).toBe(0)
  expect(inventory).toHaveLength(12)
  for (let i = 3; i < 12; i++) inventory[i] = { item: 'Bread', count: 18 }
  expect(transfer(inventory, 0, 3, 6)).toBe(4)
  expect(inventory[0]).toEqual({ item: 'Bread', count: 4 })
  expect(inventory[3]).toEqual({ item: 'Bread', count: 20 })
  expect(transfer(inventory, 0, 3, 4)).toBe(4)
  expect(inventory[0].count).toBe(4)
})
