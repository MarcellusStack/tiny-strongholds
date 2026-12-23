import { expect, test } from 'vitest'
import { generateRegion, newProgress, resume, startingPlayer } from '../src/world'
import { readSave } from '../src/saves/file'

function clearing(kind) {
  const world = [Array.from({ length: 10 }, () => ({ terrain: 'Brush', elevation: 0, passable: true }))]
  const progress = newProgress({ ...startingPlayer, col: 6, row: 0 })
  progress.actors = [{ id: 2, kind, col: 2, row: 0 }]
  return { world, progress, game: resume(world, progress) }
}

test('a zombie takes one step per turn and loses sight behind woodland', () => {
  const { world, progress, game } = clearing('Zombie')
  world[0][7].terrain = 'Woodland'
  game.wait()
  expect(game.inspect(3, 0).tile.actor?.id).toBe(2)
  expect(game.walk(8, 0).turns).toBe(1)
  expect(progress.actors[0].col).toBe(3)
})

test('a chop behind cover draws a zombie for three turns including across reload', () => {
  const { world, progress, game } = clearing('Zombie')
  world[0][5].terrain = 'Woodland'
  world[0][4].terrain = 'Woodland'
  world[0][3].passable = false
  expect(game.chop(5, 0).turns).toBe(1)
  expect(progress.actors[0].col).toBe(2)
  const loaded = structuredClone(progress)
  const map = structuredClone(world)
  map[0][3].passable = true
  const reopened = resume(map, loaded)
  reopened.wait()
  reopened.wait()
  expect(loaded.actors[0].col).toBe(4)
  reopened.wait()
  expect(loaded.actors[0].col).toBe(4)
  expect(loaded.elapsed).toBe(4)
})

test('a zombie detours around water without cutting corners', () => {
  const { world, game, progress } = clearing('Zombie')
  world.push(world[0].map(() => ({ terrain: 'Brush', elevation: 0, passable: true })))
  world[0][3] = { terrain: 'Water', elevation: 0, passable: false }
  game.wait()
  expect(progress.actors[0]).toMatchObject({ col: 2, row: 1 })
  game.wait()
  expect(progress.actors[0]).toMatchObject({ col: 3, row: 1 })
})

test('a wolf stops pursuing outside its original territory', () => {
  const { game, progress } = clearing('Wolf')
  game.wait()
  expect(progress.actors[0].col).toBe(3)
  expect(game.walk(8, 0).turns).toBe(1)
  expect(progress.actors[0].col).toBe(2)
})

test('a live sighting leaves memory and returns with the same identity after reload', () => {
  const seed = 'Hedgelands'
  const { world, actors, randomState } = generateRegion(seed)
  const actor = actors.find(a => world[a.row].slice(a.col - 8, a.col).every(t => t.passable && t.elevation === 0 && t.terrain !== 'Woodland'))
  const { col, row } = actor
  const player = { ...startingPlayer, col: col - 7, row }
  const file = { seed, player, actors: [actor], randomState, id: 'scout', version: 1, generation: 1, elapsed: 0, pins: [], memory: [] }
  const read = overrides => readSave(JSON.stringify({ ...file, ...overrides })).save
  const wolf = actors.find(a => a.kind === 'Wolf' && world[a.row + 4]?.[a.col + 4]?.terrain === 'Grass')
  const outside = { ...wolf, col: wolf.col + 4, row: wolf.row + 4 }
  expect(() => read({ elapsed: 4, actors: [outside] })).toThrow('Invalid save')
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
  const moved = { ...actor, col: col - 1 }
  expect(read({ elapsed: 1, actors: [moved] }).actors).toEqual([moved])
  expect(() => read({ elapsed: 1, actors: [actor, moved] })).toThrow('Invalid save')
  expect(() => read({ elapsed: 1, actors: [{ ...moved, noise: null }] })).toThrow('Invalid save')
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
