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
  const bridge = { name: 'Bridge', col: 141, row: 126 }
  const player = { ...startingPlayer, col: 141, row: 126 }
  expect(read({ buildings: [bridge], player }).save.player).toEqual(player)
  expect(() => read({ player })).toThrow()
  expect(() => read({ buildings: [{ ...bridge, col: 140 }] })).toThrow()
  const buildings = [{ name: 'Keep', col: 130, row: 128 }]
  expect(read({ buildings }).save.buildings).toEqual(buildings)
  const field = { name: 'Field', col: 128, row: 129, crop: { item: 'Flax', planted: 2 } }
  const gate = { name: 'Gate', col: 128, row: 129, closed: true }
  const onGate = { ...startingPlayer, col: 128, row: 129 }
  expect(read({ buildings: [gate] }).save.buildings).toEqual([gate])
  expect(read({ buildings: [{ ...gate, closed: false }], player: onGate }).save.player).toEqual(onGate)
  expect(() => read({ buildings: [gate], player: onGate })).toThrow()
  expect(() => read({ buildings: [{ ...gate, closed: 'false' }] })).toThrow()
  expect(() => read({ buildings: [{ ...gate, name: 'Wall' }] })).toThrow()
  expect(read({ buildings: [field] }).save.buildings).toEqual([field])
  for (const crop of [{ item: 'Wood', planted: 1 }, { item: 'Grain', planted: 3 }, null]) {
    expect(() => read({ buildings: [{ ...field, crop }] })).toThrow('Invalid save')
  }
  const camp = { buildings: [...buildings, { name: 'Bed', col: 128, row: 129 }], homeBed: 33152 }
  const sleep = { turns: 5, remaining: 3, startHealth: 100, torch: false, trees: 0 }
  expect(read({ ...camp, sleep }).save.sleep).toEqual(sleep)
  expect(() => read({ ...camp, sleep, elapsed: 1 })).toThrow('Invalid save')
  expect(() => read({ ...camp, sleep: { ...sleep, turns: 4 } })).toThrow('Invalid save')
  expect(() => read({ ...camp, homeBed: 0 })).toThrow('Invalid save')
  expect(() => read({ buildings: [{ name: 'Keep', col: -1, row: 0 }] })).toThrow('Invalid save')
  expect(save.version).toBe(7)
  expect(save).toMatchObject({ health: 100, hunger: 100, perceptionTurns: 0 })
  expect(save.trees).toEqual({})
  expect(save.inventory[0]).toEqual({ item: 'Bread', count: 6 })
  const version3 = { version: 3, regions: save.regions, gold: 123, inventory: [...save.inventory] }
  expect(read(version3).save.gold).toBe(123)
  expect(read(version3).save.toolBelt).toEqual(['Axe', 'Pickaxe', 'Fishing rod'])
  const partial = { ...version3, version: 4, toolBelt: ['Pickaxe'] }
  expect(read(partial).save.toolBelt).toEqual(['Pickaxe'])
  const current = { ...partial, version: 5, trees: { 32897: 0 } }
  const vitals = { health: 62, hunger: 18, perceptionTurns: 3 }
  const fed = { ...current, version: 6, ...vitals }
  expect(read(fed).save).toMatchObject({ ...vitals, torchLit: false, torchTurns: 30 })
  const lit = { ...fed, version: 7, torchLit: true, torchTurns: 12 }
  expect(read(lit).save).toMatchObject(lit)
  for (const invalid of [{ torchLit: 1 }, { torchTurns: 0 }, { torchTurns: 31 }, { torchTurns: 1.5 }]) {
    expect(() => read({ ...lit, ...invalid })).toThrow('Invalid save')
  }
  for (const invalid of [{ health: 101 }, { hunger: -1 }, { hunger: 3.5 }, { perceptionTurns: 11 }]) {
    expect(() => read({ ...fed, ...invalid })).toThrow('Invalid save')
  }
  const loot = { 32897: [{ item: 'Wood', count: 110 }] }
  expect(read({ ...current, loot }).save.loot).toEqual(loot)
  for (const invalid of [{ 65536: loot[32897] }, { 1: [] }, { 1: [{ item: 'Wood', count: -1 }] },
    { 1: [{ item: 'Gold', count: 2 }] }, { 1: [...loot[32897], ...loot[32897]] }]) {
    expect(() => read({ ...current, loot: invalid })).toThrow('Invalid save')
  }
  const deposits = { 24965: 1, 24966: 0 }
  const harvestedAt = { 32396: 1, 32397: 2 }
  expect(read({ ...current, harvestedAt }).save.harvestedAt).toEqual(harvestedAt)
  for (const invalid of [{ 24965: 1 }, { 32396: 0 }, { 32397: 3 }, []]) {
    expect(() => read({ ...current, harvestedAt: invalid })).toThrow('Invalid save')
  }
  expect(read({ ...current, deposits }).save.deposits).toEqual(deposits)
  for (const invalid of [{ 32897: 0 }, { 24966: 3 }, { 24966: -1 }, { 65536: 1 }, []]) {
    expect(() => read({ ...current, deposits: invalid })).toThrow('Invalid save')
  }
  expect(read({ ...current, memory: [32897] }).save.memory.get(32897).terrain).toBe('Grass')
  expect(() => read({ ...current, trees: { 32896: 0 } })).toThrow('Invalid save')
  expect(() => read({ ...current, trees: { 65536: 1 } })).toThrow('Invalid save')
  for (const toolBelt of [undefined, ['Bread'], ['Axe', 'Axe'], 'Axe']) {
    expect(() => read({ ...partial, toolBelt })).toThrow('Invalid save')
  }
  expect(() => read({ ...version3, gold: -1 })).toThrow('Invalid save')
  expect(() => read({ ...version3, inventory: [] })).toThrow('Invalid save')
  for (const [item, max] of [['Wood', 99], ['Flax seeds', 99], ['Planks', 50], ['Herbs', 50], ['Bread', 20], ['Sword', 1]]) {
    version3.inventory[0] = { item, count: max }
    expect(read(version3).save.inventory[0]).toEqual({ item, count: max })
    version3.inventory[0].count++
    expect(() => read(version3)).toThrow('Invalid save')
  }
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

test('import keeps remembered grass separate from regrown woodland and restores partial growth', () => {
  const seed = '7'
  const { randomState } = generateRegion(seed)
  const { save } = readSave(JSON.stringify({
    version: 1, generation: 1, seed, id: 'woods', elapsed: 42, player: startingPlayer, randomState, memory: [], pins: [],
  }))
  const file = { ...save, id: 'woods', memory: [32897], pins: [], trees: { 32897: 1 },
    growth: { 32897: 19 }, rememberedGrass: [32897] }
  const read = overrides => readSave(JSON.stringify({ ...file, ...overrides })).save
  expect(read().memory.get(32897).terrain).toBe('Grass')
  expect(read().growth).toEqual({ 32897: 19 })
  expect(() => read({ growth: { 32897: 20 } })).toThrow('Invalid save')
  expect(() => read({ growth: { 32896: 1 } })).toThrow('Invalid save')
  expect(() => read({ rememberedGrass: [32896] })).toThrow('Invalid save')
})

test('import accepts a hut on grass and rejects overlapping structures', () => {
  const seed = '2'
  const hut = { name: 'Hut', col: 130, row: 128 }
  const file = {
    version: 1, generation: 1, seed, id: 'hut', elapsed: 1, player: startingPlayer,
    randomState: generateRegion(seed).randomState, memory: [], pins: [],
  }
  const read = buildings => readSave(JSON.stringify({ ...file, buildings }))
  expect(read([hut]).save.buildings).toEqual([hut])
  const keep = { ...hut, name: 'Keep', stronghold: 'Alder Hall' }
  expect(read([keep]).save.buildings).toEqual([keep])
  const castle = { ...keep, level: 3 }
  expect(read([castle]).save.buildings).toEqual([castle])
  expect(() => read([{ ...keep, level: 4 }])).toThrow('Invalid save')
  expect(() => read([{ ...hut, name: 'Bed', level: 2 }])).toThrow('Invalid save')
  const nearby = { ...keep, stronghold: 'River Hall', row: 127 }
  expect(read([nearby]).save.buildings).toEqual([nearby])
  expect(() => read([keep, nearby])).toThrow('Invalid save')
  expect(() => read([{ ...keep, stronghold: ' ' }])).toThrow('Invalid save')
  expect(() => read([hut, hut])).toThrow('Invalid save')
  expect(() => read([{ ...hut, col: 129 }])).toThrow('Invalid save')
})
