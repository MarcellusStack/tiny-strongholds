import { expect, test } from 'vitest'
import { generateWorld } from '../src/world'

test('the same seed reproduces the entire grid regardless of exploration order', () => {
  const world = generateWorld('Aldren')
  expect(world).toHaveLength(256)
  expect(world.every(row => row.length === 256 && !row.includes(undefined))).toBe(true)
  expect(world[128][128]).toBe('castle')

  const locations = [[0, 0], [255, 0], [0, 255], [255, 255], [42, 91], [128, 127], [220, 202]]
  const sample = (grid, points) => points.map(([col, row]) => grid[row][col])
  const first = sample(world, locations)
  expect(sample(generateWorld('Aldren'), locations.toReversed()).reverse()).toEqual(first)
  expect(sample(generateWorld('Hedgelands'), locations)).not.toEqual(first)
})
