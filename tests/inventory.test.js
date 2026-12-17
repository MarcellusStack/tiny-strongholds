import { expect, test } from 'vitest'
import { newProgress, resume, startingPlayer } from '../src/world'
import { transfer } from '../src/resources/inventory'

test('Aldren chops one tree per turn until woodland becomes open grass', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const world = [[{ terrain: 'Grass', elevation: 0 }, { terrain: 'Woodland', elevation: 0, passable: true }]]
  const trip = resume(world, progress)
  expect(trip.inspect(1, 0).trees).toBe(3)
  expect(trip.chop(1, 0)).toMatchObject({ turns: 1, wood: 2 })
  expect(trip.inspect(1, 0)).toMatchObject({ trees: 2, tile: { terrain: 'Woodland' } })
  expect(progress.inventory[1].count).toBe(10)
  trip.chop(1, 0)
  expect(trip.inspect(1, 0).trees).toBe(1)
  trip.chop(1, 0)
  expect(trip.inspect(1, 0)).toMatchObject({ trees: 0, tile: { terrain: 'Grass', passable: true } })
  expect(trip.chop(1, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(3)
  expect(progress.inventory[1].count).toBe(14)
})

test('a chop requires room for the whole yield across stacks and empty slots', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const trip = resume([[{ terrain: 'Woodland', elevation: 0 }]], progress)
  progress.inventory.fill({ item: 'Stone', count: 99 })
  progress.inventory[1] = { item: 'Wood', count: 98 }
  expect(trip.chop(0, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(0)
  expect(progress.inventory[1].count).toBe(98)
  expect(trip.inspect(0, 0).trees).toBe(3)
  progress.inventory[0] = null
  expect(trip.chop(0, 0).turns).toBe(1)
  expect(progress.inventory[1].count).toBe(99)
  expect(progress.inventory[0]).toEqual({ item: 'Wood', count: 1 })
})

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
  expect(trip.chop(0, 0).turns).toBe(0)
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
