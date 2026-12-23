import { expect, test } from 'vitest'
import { adjacency } from '../src/buildings/placement'
import { newProgress, resume } from '../src/world'

const meadow = () => Array.from({ length: 3 }, () =>
  Array.from({ length: 5 }, () => ({ terrain: 'Grass', passable: true, elevation: 0 })))

test('ornamental trees improve local housing once and removal restores the original rating', () => {
  const world = meadow()
  const progress = newProgress({ col: 2, row: 1 })
  const hut = { col: 1, row: 1, name: 'Hut', level: 2 }
  progress.buildings = [hut]
  const trip = resume(world, progress)
  const rating = () => adjacency(world, hut, 'Hut').happiness
  expect(rating()).toBe(0)
  expect(adjacency(world, { col: 2, row: 0 }, 'Tree').newBonuses).toBe(1)
  expect(trip.build(2, 0, { name: 'Tree' }).turns).toBe(1)
  expect(adjacency(world, { col: 2, row: 2 }, 'Tree').newBonuses).toBe(0)
  expect(trip.build(2, 2, { name: 'Tree' }).turns).toBe(1)
  expect(rating()).toBe(1)
  trip.dismantle(2, 0)
  expect(rating()).toBe(1)
  trip.dismantle(2, 2)
  expect(rating()).toBe(0)
})

test('paired sawmills produce two planks per wood until one is dismantled', () => {
  const progress = newProgress({ col: 2, row: 1 })
  progress.buildings = [{ name: 'Sawmill', col: 1, row: 1 }, { name: 'Sawmill', col: 2, row: 0 }]
  const trip = resume(meadow(), progress)
  expect(trip.process(1, 1).turns).toBe(1)
  expect(progress.inventory).toContainEqual({ item: 'Planks', count: 2 })
  expect(trip.dismantle(2, 0).turns).toBe(1)
  expect(trip.process(1, 1).turns).toBe(1)
  expect(progress.inventory).toContainEqual({ item: 'Planks', count: 3 })
})

test('only riverside fields mature early and a windmill boosts harvest until removed', () => {
  const world = meadow()
  world[0][0] = { terrain: 'Water', passable: false, elevation: 0 }
  const progress = newProgress({ col: 2, row: 1 })
  progress.elapsed = 1
  progress.buildings = [1, 3].map(col => ({ col, row: 1, name: 'Field', crop: { item: 'Grain', planted: 1 } }))
  const trip = resume(world, progress)
  expect(trip.fieldAt(1, 1).remaining).toBe(90)
  expect(trip.fieldAt(3, 1).remaining).toBe(120)
  progress.elapsed = 90
  expect(trip.build(2, 0, { name: 'Windmill' }).turns).toBe(1)
  expect(adjacency(world, { col: 2, row: 2 }, 'Windmill').newBonuses).toBe(0)
  expect(trip.harvest(1, 1).turns).toBe(1)
  expect(progress.inventory).toContainEqual({ item: 'Grain', count: 2 })
  expect(trip.dismantle(2, 0).turns).toBe(1)
  progress.elapsed = 121
  expect(trip.harvest(3, 1).turns).toBe(1)
  expect(progress.inventory).toContainEqual({ item: 'Grain', count: 3 })
})
