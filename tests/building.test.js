import { expect, test } from 'vitest'
import { outputCapacity } from '../src/resources/crafting'
import { strongholdAt } from '../src/buildings/placement'
import { generateWorld, newProgress, resume } from '../src/world'

const grass = () => ({ terrain: 'Grass', elevation: 0, passable: true })

test('a wall and a closed gate block the diagonal between them', () => {
  const progress = newProgress({ col: 0, row: 0 })
  const trip = resume([[grass(), grass()], [grass(), grass()]], progress)
  expect(trip.build(1, 0, { name: 'Wall' }).turns).toBe(1)
  expect(trip.build(0, 1, { name: 'Gate' }).turns).toBe(1)
  expect(trip.toggleGate(1, 0).turns).toBe(0)
  expect(trip.walk(1, 0).turns).toBe(0)
  expect(trip.walk(1, 1).turns).toBe(0)
  expect(trip.toggleGate(0, 1).turns).toBe(1)
  expect(trip.travel(1, 1)).toBe('No known route')
  expect(trip.walk(1, 1).turns).toBe(0)
  expect(progress.elapsed).toBe(3)
})

test('closing the only gate stops a planned route until it reopens', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.buildings = [{ name: 'Hut', col: 3, row: 0 }]
  const corridor = () => [[grass(), grass(), grass(), grass()]]
  const trip = resume(corridor(), progress)
  expect(trip.placement(1, 0, 'Wall').reason).toMatch(/access/)
  expect(trip.build(1, 0, { name: 'Gate' }).turns).toBe(1)
  const travel = trip.travel(2, 0)
  expect(trip.toggleGate(1, 0).turns).toBe(1)
  expect(travel().reason).toBe('Route blocked')
  expect(progress.elapsed).toBe(2)
  const loaded = resume(corridor(), structuredClone(progress))
  expect(loaded.travel(2, 0)).toBe('No known route')
  expect(loaded.toggleGate(1, 0).turns).toBe(1)
  const enter = loaded.travel(2, 0)
  expect(enter().player.col).toBe(1)
  expect(loaded.toggleGate(1, 0).turns).toBe(0)
  expect(enter().reason).toBe('Arrived')
})

test('keep upgrades expand management in place and locked previews spend nothing', () => {
  const progress = newProgress({ col: 1, row: 0 })
  const keep = { name: 'Keep', stronghold: 'East', col: 0, row: 0 }
  const hut = { name: 'Hut', col: 16, row: 0 }
  progress.buildings = [keep, hut]
  const trip = resume([Array.from({ length: 26 }, grass)], progress)
  expect(strongholdAt(progress, hut)).toBeUndefined()
  expect(trip.upgrade(0, 0).turns).toBe(1)
  expect(strongholdAt(progress, hut)).toEqual({ name: 'East', huts: [hut] })
  expect(trip.upgrade(0, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(1)
  expect(keep.level).toBe(2)
  progress.construction = progress.elapsed = 10
  progress.inventory = newProgress().inventory
  expect(trip.upgrade(0, 0).turns).toBe(0)
  progress.deposits = { 5: 2 }
  expect(trip.upgrade(0, 0).turns).toBe(1)
  const restored = structuredClone(progress)
  expect(strongholdAt(restored, { col: 24, row: 0 }).name).toBe('East')
  expect(strongholdAt(restored, { col: 25, row: 0 })).toBeUndefined()
  expect(trip.upgrade(0, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(11)
})

test('a warehouse needs stone keep influence and preserves the last occupied slot', () => {
  const progress = newProgress({ col: 1, row: 0 })
  progress.construction = progress.elapsed = 10
  const slots = Array(50).fill(null)
  progress.deposits = { 1: 2 }
  slots[49] = { item: 'Bread', count: 3 }
  const keep = { name: 'Keep', col: 2, row: 0 }
  progress.buildings = [{ name: 'Storehouse', col: 0, row: 0, slots }, keep]
  const trip = resume([[grass(), grass(), grass()]], progress)
  const before = structuredClone(progress)
  expect(trip.upgrade(0, 0).turns).toBe(0)
  expect(progress).toEqual(before)
  keep.level = 2
  expect(trip.upgrade(0, 0).turns).toBe(1)
  expect(trip.storageAt(0, 0)).toHaveLength(100)
  expect(slots[49]).toEqual({ item: 'Bread', count: 3 })
  expect(trip.inspect(0, 0).tile.building).toBe('Warehouse')
})

test('the first field supplies existing worlds once and planting requires fertile ground and seeds', () => {
  const progress = newProgress({ col: 1, row: 0 })
  progress.inventory.fill(null)
  const world = [[grass(), grass(), grass(), { terrain: 'Mountains' }]]
  const trip = resume(world, progress)
  expect(trip.build(2, 0, { name: 'Field' }).turns).toBe(0)
  expect(trip.build(0, 0, { name: 'Field' }).turns).toBe(1)
  expect(trip.plant(0, 0, 'Grain').turns).toBe(1)
  world[0][3] = grass()
  expect(trip.build(2, 0, { name: 'Field' }).turns).toBe(1)
  expect(trip.plant(2, 0, 'Grain').turns).toBe(0)
  expect(progress.elapsed).toBe(3)
  expect(trip.dismantle(0, 0).turns).toBe(1)
  expect(trip.dismantle(2, 0).turns).toBe(1)
  expect(trip.build(0, 0, { name: 'Field' }).turns).toBe(1)
  expect(trip.plant(0, 0, 'Grain').turns).toBe(0)
})

test.each([['Vegetables', 60], ['Grain', 120], ['Flax', 180]])('%s grows through sleep and can only be harvested once', (crop, turns) => {
  const progress = newProgress({ col: 1, row: 0 })
  const trip = resume([[grass(), grass(), grass()]], progress)
  expect(trip.build(0, 0, { name: 'Bed' }).turns).toBe(1)
  expect(trip.build(2, 0, { name: 'Field' }).turns).toBe(1)
  expect(trip.plant(2, 0, crop).turns).toBe(1)
  expect(trip.plant(2, 0, crop).turns).toBe(0)
  for (const stage of ['Planted', 'Sprouting', 'Growing']) {
    expect(trip.fieldAt(2, 0).stage).toBe(stage)
    expect(trip.harvest(2, 0).turns).toBe(0)
    for (let i = 0; i < turns / 30; i++) trip.rest(0, 0, 10)
  }
  expect(trip.fieldAt(2, 0).stage).toBe('Ready to harvest')
  expect(trip.harvest(2, 0, true).turns).toBe(1)
  expect(progress.inventory).toContainEqual({ item: crop, count: 2 })
  expect(trip.harvest(2, 0).turns).toBe(0)
  expect(trip.plant(2, 0, crop).turns).toBe(1)
  expect(progress.elapsed).toBe(turns + 5)
})

test.each([['Chest', 20], ['Storehouse', 50], ['Warehouse', 100]])('%s transfers partial stacks for free', (name, capacity) => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.inventory[1].count = 30
  progress.inventory[2].count = 30
  const trip = resume([[grass(), grass()]], progress)
  expect(trip.build(1, 0, { name }).turns).toBe(1)
  const slots = progress.buildings[0].slots
  expect(slots).toHaveLength(capacity)
  const wood = progress.inventory[1].count
  expect(trip.moveStack(1, 0, 'Deposit', 1, 3)).toBe(3)
  expect(trip.moveStack(1, 0, 'Withdraw', 0, 1)).toBe(1)
  expect(slots[0]).toEqual({ item: 'Wood', count: 2 })
  expect(progress.inventory[1].count).toBe(wood - 2)
  expect(progress.elapsed).toBe(1)
})

test('only stores within five tiles of the site supply a confirmed build', () => {
  const progress = newProgress({ col: 1, row: 1 })
  progress.inventory[1].count = 1
  progress.buildings = [5, 6].map(col => ({
    name: 'Chest', col, row: 0, slots: [{ item: 'Wood', count: 5 }, ...Array(19).fill(null)],
  }))
  const trip = resume([Array.from({ length: 7 }, grass), Array.from({ length: 7 }, grass)], progress)
  const before = structuredClone(progress)
  expect(trip.placement(0, 0).available).toEqual([6, 4])
  expect(trip.build(0, 0, { name: 'Keep', stronghold: 'West' }).reason).toBe('Missing 2 Wood')
  expect(trip.moveStack(5, 0, 'Withdraw', 0, 1)).toBe(0)
  expect(progress).toEqual(before)
  expect(trip.build(0, 0).turns).toBe(1)
  expect(trip.build(0, 0).turns).toBe(0)
  expect(progress.inventory[1]).toBeNull()
  expect(progress.buildings[0].slots[0].count).toBe(2)
  expect(progress.buildings[1].slots[0].count).toBe(5)
  expect(progress.elapsed).toBe(1)
})

test('a hut consumes materials once and blocks walking after reload', () => {
  const progress = newProgress({ col: 0, row: 0 })
  const trip = resume([[grass(), grass()]], progress)
  expect(trip.build(1, 0).turns).toBe(1)
  expect(trip.build(1, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(1)
  expect(progress.inventory.slice(1, 3)).toEqual([{ item: 'Wood', count: 4 }, { item: 'Stone', count: 2 }])
  expect(resume([[grass(), grass()]], progress).walk(1, 0).turns).toBe(0)
})

test('placement leaves a route to existing buildings and rejects invalid sites for free', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.buildings = [{ name: 'Hut', col: 3, row: 0 }]
  const trip = resume([[grass(), grass(), grass(), grass()], [{ ...grass(), terrain: 'Water', passable: false }, grass()]], progress)
  const before = structuredClone(progress)
  expect(trip.build(1, 0).reason).toMatch(/access/)
  expect(trip.build(1, 1).reason).toMatch(/approach/)
  expect(trip.build(0, 1).reason).toMatch(/grass/)
  expect(trip.build(2, 0).turns).toBe(0)
  expect(progress).toEqual(before)
})

test('missing stone leaves wood in the pack', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.inventory[2] = null
  const trip = resume([[grass(), grass()]], progress)
  expect(trip.build(1, 0)).toEqual({ turns: 0, reason: 'Missing 2 Stone' })
  expect(progress.inventory[1].count).toBe(8)
})

test('a watchtower extends sight immediately and losing it preserves overlapping hut coverage', () => {
  const progress = newProgress({ col: 0, row: 1 })
  progress.buildings = [{ name: 'Hut', col: 9, row: 2 }]
  const world = Array.from({ length: 3 }, () => Array.from({ length: 12 }, grass))
  const trip = resume(world, progress)
  expect(trip.inspect(8, 1)?.visible).toBe(true)
  expect(trip.inspect(7, 0)).toBeUndefined()
  expect(trip.build(1, 1, { name: 'Watchtower' }).turns).toBe(1)
  expect(trip.inspect(7, 0).visible).toBe(true)
  expect(trip.dismantle(1, 1).turns).toBe(1)
  world[0][7].terrain = 'Woodland'
  expect(trip.inspect(7, 0)).toMatchObject({ visible: false, tile: { terrain: 'Grass' } })
  expect(trip.inspect(8, 1).visible).toBe(true)
})

test('regrowth blocks remote watchtower sight and reload keeps the last sighting', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.buildings = [{ name: 'Watchtower', col: 9, row: 0 }]
  progress.trees[10] = 0
  progress.growth = { 10: 19 }
  const world = () => [Array.from({ length: 17 }, (_, col) =>
    col === 10 ? { ...grass(), terrain: 'Woodland' } : grass())]
  const trip = resume(world(), progress)
  expect(trip.inspect(16, 0).visible).toBe(true)
  trip.wait()
  expect(trip.inspect(16, 0).visible).toBe(false)
  const loaded = resume(world(), structuredClone(progress))
  expect(loaded.inspect(10, 0)).toMatchObject({ visible: true, trees: 1 })
  expect(loaded.inspect(16, 0)).toMatchObject({ visible: false, tile: { terrain: 'Grass' } })
})

test('a distant hut can only be dismantled once from a reachable neighbor', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.buildings = [{ name: 'Hut', col: 9, row: 0 }]
  const world = [Array.from({ length: 10 }, grass)]
  const trip = resume(world, progress)
  expect(trip.inspect(9, 0).tile.building).toBe('Hut')
  expect(trip.dismantle(9, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(0)
  for (let col = 1; col <= 8; col++) trip.walk(col, 0)
  expect(trip.dismantle(9, 0).turns).toBe(1)
  expect(trip.dismantle(9, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(9)
  expect(progress.inventory.slice(1, 3)).toEqual([{ item: 'Wood', count: 10 }, { item: 'Stone', count: 5 }])
  expect(trip.placement(9, 0).reason).toBeUndefined()
})

test('dismantling a chest preserves contents and opens the site for walking and rebuilding', () => {
  const progress = newProgress({ col: 0, row: 0 })
  const trip = resume([[grass(), grass()]], progress)
  trip.build(1, 0, { name: 'Chest' })
  trip.moveStack(1, 0, 'Deposit', 2, 4)
  expect(trip.dismantle(1, 0).turns).toBe(1)
  expect(trip.dismantle(1, 0).turns).toBe(0)
  expect(progress.inventory[1].count).toBe(7)
  expect(progress.inventory[2].count).toBe(4)
  expect(trip.storageAt(1, 0)).toBeUndefined()
  expect(trip.walk(1, 0).turns).toBe(1)
  trip.walk(0, 0)
  expect(trip.build(1, 0).turns).toBe(1)
})

test.each([0, 2])('removing the Keep or home bed at column %i clears the home link', col => {
  const progress = newProgress({ col: 1, row: 0 })
  progress.buildings = [{ name: 'Keep', col: 0, row: 0 }, { name: 'Bed', col: 2, row: 0 }]
  const trip = resume([[grass(), grass(), grass()]], progress)
  expect(trip.setHome(2, 0)).toBe(true)
  expect(trip.dismantle(col, 0).turns).toBe(1)
  expect(progress.homeBed).toBeUndefined()
})

test('refund overflow joins existing loot on the cleared tile', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.buildings = [{ name: 'Hut', col: 1, row: 0 }]
  progress.inventory.fill({ item: 'Bread', count: 20 })
  progress.loot = { 1: [{ item: 'Wood', count: 3 }] }
  const trip = resume([[grass(), grass()]], progress)
  expect(trip.dismantle(1, 0).turns).toBe(1)
  expect(trip.inspect(1, 0).loot).toEqual([{ item: 'Wood', count: 5 }, { item: 'Stone', count: 1 }])
})

test('a full salvage pile rejects the entire refund without spending a turn', () => {
  const progress = newProgress({ col: 0, row: 0 })
  progress.buildings = [{ name: 'Hut', col: 1, row: 0 }]
  progress.inventory.fill({ item: 'Bread', count: 20 })
  progress.inventory[0] = { item: 'Wood', count: 90 }
  progress.loot = { 1: [{ item: 'Stone', count: Number.MAX_SAFE_INTEGER }] }
  const trip = resume([[grass(), grass()]], progress)
  const before = structuredClone(progress)
  expect(trip.dismantle(1, 0)).toEqual({ turns: 0, reason: 'Loot pile full' })
  expect(progress).toEqual(before)
})

test('a keep manages huts through the eighth tile, including diagonals', () => {
  const keep = { name: 'Keep', col: 10, row: 10, stronghold: 'Alder Hall' }
  const hut = { name: 'Hut', col: 18, row: 18 }
  const progress = { buildings: [keep, hut, { ...hut, col: 19 }] }
  expect(strongholdAt(progress, keep)).toEqual({ name: 'Alder Hall', huts: [hut] })
})

test('a second keep costs one turn and the same supplies at exactly 50 tiles', () => {
  const progress = newProgress({ col: 49, row: 1 })
  const first = { name: 'Keep', col: 0, row: 0, stronghold: 'West' }
  const west = { name: 'Hut', col: 8, row: 0 }
  const east = { name: 'Hut', col: 42, row: 0 }
  progress.buildings = [first, west, east]
  const world = () => Array.from({ length: 3 }, () => Array.from({ length: 51 }, grass))
  const trip = resume(world(), progress)
  const second = { name: 'Keep', stronghold: 'East' }
  const before = structuredClone(progress)
  expect(trip.build(49, 0, second)).toEqual({ turns: 0, reason: 'Keep must be 50 tiles away' })
  expect(progress).toEqual(before)
  expect(trip.build(50, 0, second).turns).toBe(1)
  const restored = structuredClone(progress)
  resume(world(), restored)
  expect(restored.elapsed).toBe(1)
  expect(restored.inventory.slice(1, 3)).toEqual([null, null])
  expect(strongholdAt(restored, first)).toEqual({ name: 'West', huts: [west] })
  expect(strongholdAt(restored, east)).toEqual({ name: 'East', huts: [east] })
  expect(strongholdAt(restored, { col: 41, row: 0 })).toBeUndefined()
})

test.each(['Riverside', 'Foothill site'])('found a named keep at %s', landmark => {
  const world = generateWorld('Aldren')
  const row = world.findIndex(line => line.some(tile => tile.landmark === landmark))
  const col = world[row].findIndex(tile => tile.landmark === landmark)
  const player = [{ col: col - 1, row }, { col: col + 1, row }, { col, row: row - 1 }, { col, row: row + 1 }]
    .find(p => world[p.row][p.col].passable)
  const progress = newProgress(player)
  const trip = resume(world, progress)
  expect(trip.build(col, row, { name: 'Keep', stronghold: '   ' }).turns).toBe(0)
  expect(trip.build(col, row, { name: 'Keep', stronghold: ' Alder Hall ' }).turns).toBe(1)
  expect(progress.buildings).toEqual([{ name: 'Keep', stronghold: 'Alder Hall', col, row }])
  expect(progress.inventory.slice(1, 3)).toEqual([null, null])
  expect(progress.elapsed).toBe(1)
  expect(trip.walk(col, row).turns).toBe(0)
})
test('a wilderness bed leaves the selected stronghold bed intact', () => {
  const progress = newProgress({ col: 9, row: 0 })
  progress.buildings = [
    { name: 'Keep', stronghold: 'West', col: 0, row: 0 },
    { name: 'Bed', col: 8, row: 0 }, { name: 'Bed', col: 10, row: 0 },
  ]
  const land = () => [Array.from({ length: 11 }, grass)]
  const trip = resume(land(), progress)
  expect(trip.setHome(8, 0)).toBe(true)
  expect(trip.setHome(10, 0)).toBe(false)
  expect(trip.rest(10, 0, 10).turns).toBe(10)
  expect(resume(land(), structuredClone(progress)).bedAt(8, 0).home).toBe(true)
  expect(progress.elapsed).toBe(10)
})

test('sleep resolves through sunrise even after a threat appears and the save is reopened', () => {
  const land = () => [[grass(), grass(), grass()]]
  const world = land()
  const progress = newProgress({ col: 0, row: 0 })
  progress.elapsed = 53
  progress.health = 80
  progress.perceptionTurns = 4
  progress.torchLit = true
  progress.torchTurns = 3
  let snapshot
  const trip = resume(world, progress, () => {
    if (progress.elapsed === 56) {
      world[0][2].threat = 'Wolf'
      snapshot = structuredClone(progress)
    }
  })
  expect(trip.build(1, 0, { name: 'Bed' }).turns).toBe(1)
  const result = trip.rest(1, 0, 'sunrise')
  expect(result.turns).toBe(6)
  expect(result.message).toMatch(/Torch burned out.*Perception bonus ended.*Wolf/s)
  expect(trip.clock).toMatchObject({ day: 2, turn: 1 })
  expect(progress.health).toBeGreaterThan(80)
  expect(trip.rest(1, 0, 5).turns).toBe(0)
  const reopened = land()
  reopened[0][2].threat = 'Wolf'
  expect(resume(reopened, snapshot).wake).toBe(result.message)
  expect(snapshot).toEqual(progress)
})

test.each([
  ['Sawmill', 'Wood', 'Planks'],
  ['Furnace', 'Iron ore', 'Iron ingots'],
  ['Loom', 'Flax', 'Cloth'],
])('%s processes one item per turn only on an accessible side', (name, input, output) => {
  const progress = newProgress({ col: 1, row: 0 })
  const trip = resume([[grass(), grass(), grass()]], progress)
  expect(trip.build(0, 0, { name }).turns).toBe(1)
  progress.inventory.fill({ item: 'Sword', count: 1 })
  progress.inventory[0] = { item: input, count: 3 }
  const before = structuredClone(progress)
  expect(trip.craft(output).turns).toBe(0)
  expect(trip.process(2, 0).turns).toBe(0)
  expect(trip.process(0, 0).reason).toBe('Inventory full')
  expect(progress).toEqual(before)
  progress.inventory[1] = { item: output, count: 47 }
  expect(outputCapacity(progress, name, 3)).toBe(53)
  progress.inventory[1].count = 49
  expect(outputCapacity(progress, name, 3)).toBe(1)
  progress.inventory[1].count = 48
  expect(outputCapacity(progress, name, 3)).toBe(52)
  expect(trip.process(0, 0).turns).toBe(1)
  expect(trip.process(0, 0).turns).toBe(1)
  expect(progress.inventory[1]).toEqual({ item: output, count: 50 })
  expect(trip.process(0, 0).turns).toBe(1)
  expect(progress.inventory[0]).toEqual({ item: output, count: 1 })
  expect(trip.process(0, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(4)
})

test('mill a harvest, bake bread and replant with the returned seed', () => {
  const progress = newProgress({ col: 1, row: 1 })
  const trip = resume(Array.from({ length: 3 }, () => [grass(), grass(), grass()]), progress)
  expect(trip.build(1, 0, { name: 'Field' }).turns).toBe(1)
  expect(trip.plant(1, 0, 'Grain').turns).toBe(1)
  expect(trip.build(0, 1, { name: 'Windmill' }).turns).toBe(1)
  expect(trip.build(2, 1, { name: 'Kitchen' }).turns).toBe(1)
  progress.elapsed = 122
  expect(trip.harvest(1, 0).turns).toBe(1)
  expect(trip.process(2, 1, 'Bread').turns).toBe(0)
  expect(trip.process(0, 1, 'Flour').turns).toBe(1)
  expect(trip.process(0, 1, 'Bread').turns).toBe(0)
  expect(trip.process(2, 1, 'Bread').turns).toBe(1)
  expect(progress.inventory[0]).toEqual({ item: 'Bread', count: 7 })
  expect(trip.plant(1, 0, 'Grain').turns).toBe(1)
  expect(progress.elapsed).toBe(126)
})

test('the first kitchen supplies one meat to cook and eat for healing', () => {
  const progress = newProgress({ col: 1, row: 0 })
  const trip = resume([[grass(), grass(), grass()]], progress)
  expect(trip.build(0, 0, { name: 'Kitchen' }).turns).toBe(1)
  expect(trip.build(2, 0, { name: 'Kitchen' }).turns).toBe(1)
  expect(trip.process(0, 0, 'Cooked meat').turns).toBe(1)
  expect(trip.process(2, 0, 'Cooked meat').turns).toBe(0)
  progress.health = 40
  progress.hunger = 30
  expect(trip.consume(progress.inventory.findIndex(s => s?.item === 'Cooked meat')).turns).toBe(1)
  expect(progress.health).toBe(50)
  expect(progress.hunger).toBe(64)
})

test('a full pack leaves the kitchen supply on the player tile', () => {
  const progress = newProgress({ col: 1, row: 0 })
  progress.inventory.fill({ item: 'Wood', count: 99 })
  progress.inventory[0] = { item: 'Stone', count: 99 }
  const trip = resume([[grass(), grass()]], progress)
  expect(trip.build(0, 0, { name: 'Kitchen' }).turns).toBe(1)
  expect(trip.inspect(1, 0).loot).toEqual([{ item: 'Meat', count: 1 }])
})

test('paving preserves two-step travel until the road chain breaks', () => {
  const progress = newProgress({ col: 1, row: 0 })
  const trip = resume([[grass(), grass(), grass()]], progress)
  expect(trip.build(2, 0, { name: 'Road' }).turns).toBe(1)
  expect(trip.upgrade(2, 0).turns).toBe(1)
  expect(trip.upgrade(2, 0).turns).toBe(0)
  trip.walk(0, 0)
  expect(trip.preview(2, 0).turns).toBe(0)
  expect(trip.build(1, 0, { name: 'Road' }).turns).toBe(1)
  expect(trip.walk(2, 0).turns).toBe(1)
  expect(trip.dismantle(1, 0).turns).toBe(1)
  expect(trip.preview(0, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(6)
})

test('a bridge opens and closes a known route only between open banks', () => {
  const progress = newProgress({ col: 0, row: 0 })
  const bank = grass()
  const trip = resume([[grass(), { terrain: 'Water', passable: false, elevation: 0 }, bank]], progress)
  expect(trip.travel(2, 0)).toBe('No known route')
  bank.passable = false
  expect(trip.build(1, 0, { name: 'Bridge' }).turns).toBe(0)
  bank.passable = true
  expect(trip.build(1, 0, { name: 'Bridge' }).turns).toBe(1)
  const cross = trip.travel(2, 0)
  expect(cross().player.col).toBe(1)
  expect(cross().player.col).toBe(2)
  expect(trip.dismantle(1, 0).turns).toBe(1)
  expect(trip.travel(0, 0)).toBe('No known route')
  expect(progress.elapsed).toBe(4)
})
