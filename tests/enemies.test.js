import { expect, test } from 'vitest'
import { generateRegion, newProgress, resume, startingPlayer } from '../src/world'
import { readSave } from '../src/saves/file'

test('a live sighting leaves memory and returns with the same identity after reload', () => {
  const seed = 'Hedgelands'
  const { world, actors, randomState } = generateRegion(seed)
  const actor = actors.find(a => world[a.row].slice(a.col - 8, a.col).every(t => t.passable && t.elevation === 0 && t.terrain !== 'Woodland'))
  const { col, row } = actor
  const player = { ...startingPlayer, col: col - 7, row }
  const file = { seed, player, actors: [actor], randomState, id: 'scout', version: 1, generation: 1, elapsed: 0, pins: [], memory: [] }
  const read = overrides => readSave(JSON.stringify({ ...file, ...overrides })).save
  const save = read()
  const game = resume(world, save)
  expect(game.inspect(col, row).tile.actor).toEqual(actor)
  game.walk(col - 8, row)
  expect(game.inspect(col, row).tile.actor).toBeUndefined()
  const loaded = structuredClone(save)
  const reopened = resume(generateRegion(seed).world, loaded)
  expect(reopened.inspect(col, row).visible).toBe(false)
  reopened.walk(col - 7, row)
  expect(reopened.inspect(col, row).tile.actor).toEqual(actor)
  expect(loaded.elapsed).toBe(2)
  expect(() => read({ actors: [actor, actor] })).toThrow('Invalid save')
  expect(() => read({ player: { ...startingPlayer, col, row } })).toThrow('Invalid save')
})

test('an occupied step blocks walking, shortcuts and building without spending a turn', () => {
  const world = [[0, 1, 2].map(() => ({ terrain: 'Brush', elevation: 0, passable: true }))]
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  progress.actors = [{ id: 1, kind: 'Wolf', col: 1, row: 0 }]
  const game = resume(world, progress)
  expect(game.steps()).toEqual([])
  expect(game.walk(1, 0).turns).toBe(0)
  expect(game.walk(2, 0).turns).toBe(0)
  expect(game.placement(1, 0, 'Hut').reason).toBe('Occupied')
  expect(progress.elapsed).toBe(0)
})

test('seeded enemies occupy distinct open ground outside starting sight', () => {
  const { world, actors } = generateRegion('Hedgelands')
  expect(actors).toEqual(generateRegion('Hedgelands').actors)
  expect(new Set(actors.map(a => a.kind))).toEqual(new Set(['Zombie', 'Wolf']))
  expect(new Set(actors.map(a => a.id)).size).toBe(actors.length)
  expect(new Set(actors.map(a => world[a.row][a.col])).size).toBe(actors.length)
  for (const { col, row } of actors) {
    const tile = world[row][col]
    expect(tile.passable && !tile.landmark && !tile.encounter).toBe(true)
    expect(Math.hypot(col - startingPlayer.col, row - startingPlayer.row)).toBeGreaterThan(11)
  }
})
