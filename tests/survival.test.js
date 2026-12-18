import { expect, test } from 'vitest'
import { newProgress, resume } from '../src/world'
import { hungerState } from '../src/resources/survival'

function journey() {
  const progress = newProgress({ col: 0, row: 0 })
  const field = { terrain: 'Grass', passable: true }
  const trip = resume([Array(10).fill(field)], progress)
  return { progress, trip }
}

test('hunger crosses each threshold on even turns and walking never heals', () => {
  const { progress, trip } = journey()
  for (const [elapsed, hunger, state] of [
    [0, 100, 'Well fed'], [49, 76, 'Well fed'], [50, 75, 'Normal'],
    [149, 26, 'Normal'], [150, 25, 'Hungry'], [199, 1, 'Hungry'], [200, 0, 'Starving'],
  ]) {
    while (progress.elapsed < elapsed) trip.wait()
    expect(progress.hunger).toBe(hunger)
    expect(hungerState(hunger)).toBe(state)
    expect(progress.health).toBe(100)
  }
  trip.walk(1, 0)
  expect(progress.health).toBe(99)
  trip.consume(0)
  trip.walk(0, 0)
  expect(progress.health).toBe(99)
})

test.each([
  ['Vegetables', 40, 50, 50],
  ['Fish', 40, 55, 50],
  ['Bread', 90, 100, 50],
  ['Cooked meat', 25, 60, 55],
  ['Stew', 40, 90, 50],
  ['Herbs', 26, 26, 60],
  ['Herbs', 76, 76, 62],
])('%s at %i hunger costs one item and one turn', (item, hunger, after, health) => {
  const { progress, trip } = journey()
  Object.assign(progress, { hunger, health: 50 })
  progress.inventory[0] = { item, count: 1 }
  expect(trip.consume(0).turns).toBe(1)
  expect(progress.inventory[0]).toBeNull()
  expect(trip.consume(0).turns).toBe(0)
  expect(trip.consume(1).turns).toBe(0)
  expect(progress).toMatchObject({ elapsed: 1, hunger: after, health })
})

test('a meal on an even turn caps both meters and keeps the hunger cadence', () => {
  const { progress, trip } = journey()
  Object.assign(progress, { hunger: 80, health: 95 })
  progress.inventory[0] = { item: 'Cooked meat', count: 2 }
  trip.wait()
  trip.consume(0)
  expect(progress).toMatchObject({ elapsed: 2, health: 100, hunger: 100 })
  expect(progress.inventory[0].count).toBe(1)
  trip.wait()
  trip.wait()
  expect(progress.hunger).toBe(99)
})

test('stew extends sight for ten turns, then the extra tile becomes a memory', () => {
  const { progress, trip } = journey()
  progress.inventory[0] = { item: 'Stew', count: 1 }
  expect(trip.inspect(8, 0)).toBeUndefined()
  trip.consume(0)
  for (let i = 0; i < 10; i++) {
    expect(trip.inspect(8, 0).visible).toBe(true)
    trip.wait()
  }
  expect(trip.inspect(8, 0).visible).toBe(false)
})
