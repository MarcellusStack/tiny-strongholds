import { expect, test } from 'vitest'
import { generateWorld } from '../src/world'

test('the same seed reproduces the entire grid regardless of exploration order', () => {
  const world = generateWorld('Aldren')
  expect(world).toHaveLength(256)
  expect(world.every(row => row.length === 256 && !row.includes(undefined))).toBe(true)
  expect(world[128][128].terrain).toBe('Grass')

  const locations = [[0, 0], [255, 0], [0, 255], [255, 255], [42, 91], [128, 127], [220, 202]]
  const sample = (grid, points) => points.map(([col, row]) => grid[row][col])
  const first = sample(world, locations)
  expect(sample(generateWorld('Aldren'), locations.toReversed()).reverse()).toEqual(first)
  expect(sample(generateWorld('Hedgelands'), locations)).not.toEqual(first)
})

test.each(['Hedgelands', 'Aldren', 'Pine & Oak'])('%s has varied terrain and a connected start', seed => {
  const world = generateWorld(seed)
  const types = new Set(world.flat().map(tile => [tile.terrain, tile.elevation, tile.passable].join(' ')))
  expect(types).toEqual(new Set([
    'Grass 0 true', 'Rough ground 0 true', 'Woodland 0 true', 'Brush 0 true',
    'Foothills 1 true', 'Mountains 2 false',
  ]))
  expect(world.slice(126, 131).every(row => row.slice(126, 131).every(tile => tile.passable))).toBe(true)
  const patches = new Set()
  world.forEach((row, y) => row.forEach(({ terrain }, x) => {
    if (row[x + 1]?.terrain === terrain && world[y + 1]?.[x].terrain === terrain &&
        world[y + 1][x + 1].terrain === terrain) patches.add(terrain)
  }))
  expect(patches.size).toBe(6)
})
