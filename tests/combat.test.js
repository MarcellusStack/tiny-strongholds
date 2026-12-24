import { expect, test } from 'vitest'
import { readSave } from '../src/saves/file'
import { generateRegion, newProgress, resume, startingPlayer } from '../src/world'

const tile = (terrain = 'Grass') => ({ terrain, elevation: 0, passable: terrain !== 'Water' })

function encounter(map, player, ...actors) {
  const terrain = { '.': 'Grass', '~': 'Water', r: 'Road', w: 'Woodland' }
  const world = map.map(row => [...row].map(symbol => tile(terrain[symbol])))
  const progress = newProgress({ ...startingPlayer, ...player })
  progress.actors = actors
  return { world, progress, game: resume(world, progress) }
}

test('an attack wounds the enemy, then the enemy strikes back in the same turn', () => {
  const { progress, game } = encounter(['....'], { col: 0, row: 0 }, { id: 1, kind: 'Zombie', col: 1, row: 0 })
  expect(game.attack(1, 0)).toMatchObject({ turns: 1, defeated: false })
  expect(game.inspect(1, 0).foe).toMatchObject({ health: 20, max: 30 })
  expect(progress).toMatchObject({ elapsed: 1, health: 92 })
})

test('a defeated zombie stops acting and frees its tile', () => {
  const { progress, game } = encounter(['....'], { col: 0, row: 0 }, { id: 1, kind: 'Zombie', col: 1, row: 0 })
  game.attack(1, 0)
  game.attack(1, 0)
  expect(game.attack(1, 0)).toMatchObject({ turns: 1, defeated: true })
  expect(progress).toMatchObject({ elapsed: 3, health: 84, actors: [] })
  expect(game.attack(1, 0).turns).toBe(0)
  expect(game.walk(1, 0).turns).toBe(1)
  expect(progress).toMatchObject({ elapsed: 4, health: 84, player: { col: 1 } })
})

test('distant enemies cannot be attacked and arriving takes their turn', () => {
  const { progress, game } = encounter(['.....'], { col: 0, row: 0 }, { id: 3, kind: 'Zombie', col: 3, row: 0 })
  expect(game.attack(3, 0).turns).toBe(0)
  expect(game.attack(1, 0).turns).toBe(0)
  expect(game.inspect(3, 0).foe.inReach).toBe(false)
  game.wait()
  game.wait()
  expect(progress).toMatchObject({ elapsed: 2, health: 100, actors: [{ col: 1 }] })
  game.wait()
  expect(progress.health).toBe(92)
})

test('retreating out of a wolf territory ends the fight without another bite', () => {
  const { progress, game } = encounter(['..........'], { col: 4, row: 0 }, { id: 1, kind: 'Wolf', col: 3, row: 0 })
  game.attack(3, 0)
  expect(progress).toMatchObject({ health: 94, actors: [{ health: 10 }] })
  for (const col of [5, 6, 7]) game.walk(col, 0)
  expect(progress).toMatchObject({ elapsed: 4, health: 94, actors: [{ health: 10 }] })
  expect(progress.actors[0].col).toBeLessThan(5)
})

test('a blocked corner stops both sides and the zombie walks around it', () => {
  const { progress, game } = encounter(['.~.', '...'], { col: 0, row: 0 }, { id: 4, kind: 'Zombie', col: 1, row: 1 })
  expect(game.attack(1, 1).turns).toBe(0)
  game.wait()
  expect(progress).toMatchObject({ health: 100, actors: [{ col: 0, row: 1 }] })
  expect(game.attack(0, 1).turns).toBe(1)
  expect(progress.health).toBe(92)
})

test('a sleeper stays safe beside a zombie until waking', () => {
  const { world, progress } = encounter(['....'], { col: 0, row: 0 })
  progress.actors = [{ id: 3, kind: 'Zombie', col: 3, row: 0 }]
  progress.buildings = [{ name: 'Bed', col: 0, row: 0 }]
  Object.assign(progress, { elapsed: 1, health: 50, sleep: { turns: 5, remaining: 4, startHealth: 49, trees: 0, torch: false } })
  const game = resume(world, progress)
  expect(progress).toMatchObject({ elapsed: 5, health: 54, actors: [{ col: 1 }] })
  expect(game.wake).toContain('Threat · Zombie')
  game.wait()
  expect(progress.health).toBe(46)
})

test.each([['road', 'rrrr'], ['forest', 'wwww']])('a zombie beside a two-tile %s move stops it on the first tile', (_, path) => {
  const { progress, game } = encounter([path, '~.~~'], { col: 0, row: 0 }, { id: 257, kind: 'Zombie', col: 1, row: 1 })
  expect(game.walk(2, 0)).toMatchObject({ turns: 1, encounter: 'Zombie', player: { col: 1, row: 0 } })
  expect(progress).toMatchObject({ elapsed: 1, health: 92, player: { col: 1, row: 0 } })
  expect(game.walk(3, 0)).toMatchObject({ turns: 1, player: { col: 3, row: 0 } })
  expect(progress).toMatchObject({ elapsed: 2, health: 92 })
})

test('a two-tile retreat takes the first tile a visible zombie cannot reach', () => {
  const { progress, game } = encounter(['rrrr', 'rrrr', 'rrrr'], { col: 1, row: 2 }, { id: 2, kind: 'Zombie', col: 2, row: 2 })
  expect(game.walk(1, 0)).toMatchObject({ turns: 1, player: { col: 1, row: 0 } })
  expect(progress.health).toBe(100)
})

test('a wolf ignores a two-tile move outside its territory', () => {
  const { progress, game } = encounter(['........~', '~~~~~~rrr'], { col: 8, row: 1 }, { id: 2, kind: 'Wolf', col: 6, row: 0 })
  expect(game.walk(6, 1)).toMatchObject({ turns: 1, player: { col: 6, row: 1 } })
  expect(progress.health).toBe(100)
})

test('defeat holds the world still until recovery and survives a reload', () => {
  const { world, progress } = encounter(['.....'], { col: 0, row: 0 }, { id: 1, kind: 'Zombie', col: 1, row: 0 })
  Object.assign(progress, { health: 9, buildings: [{ name: 'Bed', col: 0, row: 0 }, { name: 'Field', col: 4, row: 0 }] })
  const game = resume(world, progress)
  game.wait()
  expect(progress.health).toBe(1)
  game.attack(1, 0)
  expect(progress).toMatchObject({ health: 0, defeated: true, elapsed: 2 })
  const fallen = structuredClone(progress)
  for (const trip of [game, resume(structuredClone(world), progress)]) {
    expect(trip.steps()).toEqual([])
    for (const action of [
      trip.attack(1, 0), trip.wait(), trip.walk(1, 0), trip.consume(0), trip.build(1, 0, { name: 'Road' }),
      trip.rest(0, 0, 5), trip.dismantle(0, 0), trip.craft('Stone axe'), trip.chop(0, 0), trip.plant(0, 0, 'Grain'),
    ]) expect(action.turns).toBe(0)
    expect(trip.toggleTorch().changed).toBe(false)
    expect(progress).toEqual(fallen)
  }
})

test('a starved player can still eat and recover, but the next hit is a defeat', () => {
  const { progress, game } = encounter(['.....'], { col: 0, row: 0 })
  Object.assign(progress, { health: 0, hunger: 0 })
  progress.inventory[0] = { item: 'Cooked meat', count: 1 }
  expect(game.consume(0).turns).toBe(1)
  expect(progress).toMatchObject({ health: 5, hunger: 35 })
  progress.actors = [{ id: 1, kind: 'Zombie', col: 1, row: 0 }]
  resume([Array.from({ length: 5 }, () => tile())], progress).wait()
  expect(progress).toMatchObject({ health: 0, defeated: true, elapsed: 2 })
})

test('each turn reports who struck', () => {
  const { world, progress } = encounter(['...'], { col: 1, row: 0 },
    { id: 0, kind: 'Zombie', col: 0, row: 0 }, { id: 2, kind: 'Wolf', col: 2, row: 0 })
  const reports = []
  const game = resume(world, progress, strikes => reports.push(strikes))
  game.wait()
  game.attack(2, 0)
  game.attack(2, 0)
  expect(reports).toEqual([['Zombie', 'Wolf'], ['Zombie', 'Wolf'], ['Zombie']])
  expect(progress.health).toBe(100 - 14 - 14 - 8)
})

test('an exported fight reopens with the same wounds and rejects impossible health', () => {
  const seed = 'Hedgelands'
  const { actors, randomState } = generateRegion(seed)
  const wounded = { ...actors.find(actor => actor.kind === 'Wolf'), health: 10 }
  const file = { ...newProgress(), seed, randomState, id: 'fight', version: 7, generation: 1, elapsed: 1, pins: [], memory: [],
    regions: [{ name: 'Hedgelands', col: 0, row: 0 }, { name: 'Briarwood', col: 256, row: 0 }] }
  const read = overrides => readSave(JSON.stringify({ ...file, ...overrides })).save
  expect(read({ actors: [wounded] }).actors).toEqual([wounded])
  for (const health of [0, -1, 2.5, 21, '10', null]) {
    expect(() => read({ actors: [{ ...wounded, health }] })).toThrow('Invalid save')
  }
  expect(read({ health: 0, defeated: true }).defeated).toBe(true)
  expect(read({ health: 0 }).defeated).toBeUndefined()
  for (const invalid of [{ defeated: true }, { health: 0, defeated: 'yes' }]) {
    expect(() => read(invalid)).toThrow('Invalid save')
  }
})
