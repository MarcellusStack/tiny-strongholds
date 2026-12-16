import { expect, test } from 'vitest'
import { readSave } from '../src/saves/file'
import { generateRegion, startingPlayer } from '../src/world'

test('import restores markers and rejects progress that cannot safely reopen', () => {
  const seed = '7'
  const file = {
    version: 1, generation: 1, seed, id: 'travel', elapsed: 2,
    player: startingPlayer, randomState: generateRegion(seed).randomState, memory: [34183], pins: [32896],
  }
  const read = overrides => readSave(JSON.stringify({ ...file, ...overrides }))
  const { save } = read()
  const buildings = [{ name: 'Keep', col: 130, row: 128 }]
  expect(read({ buildings }).save.buildings).toEqual(buildings)
  expect(() => read({ buildings: [{ name: 'Keep', col: -1, row: 0 }] })).toThrow('Invalid save')
  expect(save.version).toBe(2)
  expect(save.regions).toEqual([
    { name: 'Hedgelands', col: 0, row: 0 },
    { name: 'Briarwood', col: 256, row: 0 },
  ])
  expect(read({ version: 2, regions: save.regions }).save).toEqual(save)
  expect(() => read({ version: 2, regions: [] })).toThrow('Invalid save')
  expect(save.pins.has(32896)).toBe(true)
  expect(save.memory.has(34183)).toBe(true)
  expect(() => read({ seed: '\udc00', id: '\ud800', randomState: generateRegion('\udc00').randomState })).toThrow('Invalid save')
  expect(() => read({ id: 'x'.repeat(100000) })).toThrow('too long')
  expect(() => read({ elapsed: Number.MAX_SAFE_INTEGER - 1 })).toThrow('Invalid save')
  expect(() => read({ player: { ...startingPlayer, col: 128 } })).toThrow('Invalid save')
  expect(() => read({ memory: [65536] })).toThrow('Invalid save')
  expect(() => read({ pins: [-1] })).toThrow('Invalid save')
  expect(() => read({ generation: 2 })).toThrow('Unsupported')
})
