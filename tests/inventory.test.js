import { expect, test } from 'vitest'
import { drop, newProgress, resume, startingPlayer } from '../src/world'
import { transfer } from '../src/resources/inventory'

test('a successful manual harvest adds one unit without consuming extra stock or turns', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const trip = resume([[{ terrain: 'Woodland' }, { terrain: 'Water' }], [{ terrain: 'Rough ground' }]], progress)
  expect(trip.chop(0, 0, true)).toMatchObject({ wood: 3, turns: 1 })
  expect(trip.inspect(0, 0).trees).toBe(2)
  trip.mine(0, 1, true)
  expect(trip.inspect(0, 1).deposit.remaining).toBe(2)
  trip.fish(1, 0, true)
  expect(trip.fish(1, 0, true).turns).toBe(0)
  expect(progress.elapsed).toBe(3)
  expect(progress.inventory[2]).toEqual({ item: 'Stone', count: 6 })
  expect(progress.inventory[3]).toEqual({ item: 'Fish', count: 2 })
})

test('a catch takes one turn and the spot recovers after ten more turns across reload', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const world = [[{ terrain: 'Bridge' }, { terrain: 'Water' }, { terrain: 'Water' }]]
  const trip = resume(world, progress)
  expect(trip.fish(2, 0).turns).toBe(0)
  expect(trip.fish(1, 0).turns).toBe(1)
  expect(progress.inventory[3]).toEqual({ item: 'Fish', count: 1 })
  for (let i = 0; i < 9; i++) trip.wait()
  const restored = resume(world, structuredClone(progress))
  expect(restored.fish(1, 0).turns).toBe(0)
  restored.wait()
  expect(restored.fish(1, 0).turns).toBe(1)
})

test('full packs and missing rods leave fish and wild herbs untouched', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const world = [[{ terrain: 'Brush' }, { terrain: 'Water' }, { terrain: 'Brush' }]]
  const trip = resume(world, progress)
  progress.inventory.fill({ item: 'Fish', count: 20 })
  expect(trip.fish(1, 0).reason).toBe('Inventory full')
  expect(trip.forage(0, 0).reason).toBe('Inventory full')
  progress.inventory[0] = { item: 'Herbs', count: 49 }
  progress.inventory[1] = null
  progress.toolBelt = []
  expect(trip.fish(1, 0).turns).toBe(0)
  expect(trip.forage(2, 0).turns).toBe(0)
  expect(trip.forage(0, 0).turns).toBe(1)
  expect(trip.forage(0, 0).turns).toBe(0)
  expect(progress.inventory[0]).toEqual({ item: 'Herbs', count: 50 })
  expect(progress.elapsed).toBe(1)
})

test('the last pickaxe strike spends one turn and leaves an exhausted vein on revisit', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const world = [[{ terrain: 'Rough ground' }, { terrain: 'Foothills', landmark: 'Surface ore' }]]
  const trip = resume(world, progress)
  expect(trip.inspect(1, 0).deposit).toEqual({ item: 'Iron ore', remaining: 3 })
  expect(trip.mine(0, 0).turns).toBe(1)
  expect(progress.inventory[2]).toEqual({ item: 'Stone', count: 5 })
  trip.mine(1, 0)
  trip.mine(1, 0)
  expect(trip.inspect(1, 0).deposit.remaining).toBe(1)
  expect(trip.mine(1, 0).turns).toBe(1)
  const restored = resume(world, progress)
  expect(restored.inspect(1, 0).deposit.remaining).toBe(0)
  expect(restored.mine(1, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(4)
  expect(progress.inventory[3]).toEqual({ item: 'Iron ore', count: 3 })
})

test('mining needs reachable rock, a pickaxe and pack space before spending a turn', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const rock = { terrain: 'Foothills' }
  const trip = resume([[{ terrain: 'Grass' }, rock, rock]], progress)
  expect(trip.mine(0, 0).turns).toBe(0)
  expect(trip.mine(2, 0).turns).toBe(0)
  progress.toolBelt = []
  expect(trip.inspect(1, 0).tool).toEqual({ missing: 'Pickaxe' })
  expect(trip.mine(1, 0).turns).toBe(0)
  progress.toolBelt.push('Pickaxe')
  progress.inventory.fill({ item: 'Stone', count: 99 })
  expect(trip.mine(1, 0)).toEqual({ turns: 0, reason: 'Inventory full' })
  expect(trip.inspect(1, 0).deposit).toEqual({ item: 'Stone', remaining: 3 })
  expect(progress.elapsed).toBe(0)
})

test('Aldren chops one tree per turn until woodland becomes open grass', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const world = [[{ terrain: 'Grass', elevation: 0 }, { terrain: 'Woodland', elevation: 0, passable: true }]]
  const trip = resume(world, progress)
  expect(trip.inspect(1, 0).trees).toBe(3)
  expect(trip.chop(1, 0)).toMatchObject({ turns: 1, wood: 2 })
  expect(trip.inspect(1, 0)).toMatchObject({ trees: 2, tile: { terrain: 'Woodland' } })
  expect(progress.inventory[1].count).toBe(10)
  trip.chop(1, 0)
  expect(trip.inspect(1, 0).trees).toBe(1)
  trip.chop(1, 0)
  expect(trip.inspect(1, 0)).toMatchObject({ trees: 0, tile: { terrain: 'Grass', passable: true } })
  expect(trip.chop(1, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(3)
  expect(progress.inventory[1].count).toBe(14)
})

test('a chop requires room for the whole yield across stacks and empty slots', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const trip = resume([[{ terrain: 'Woodland', elevation: 0 }]], progress)
  progress.inventory.fill({ item: 'Stone', count: 99 })
  progress.inventory[1] = { item: 'Wood', count: 98 }
  expect(trip.chop(0, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(0)
  expect(progress.inventory[1].count).toBe(98)
  expect(trip.inspect(0, 0).trees).toBe(3)
  progress.inventory[0] = null
  expect(trip.chop(0, 0).turns).toBe(1)
  expect(progress.inventory[1].count).toBe(99)
  expect(progress.inventory[0]).toEqual({ item: 'Wood', count: 1 })
})

test('inspection switches reusable tools and reports a missing tool for free', () => {
  const progress = newProgress({ col: 1, row: 0 })
  const world = [['Woodland', 'Grass', 'Rough ground', 'Water'].map(terrain =>
    ({ terrain, elevation: 0, passable: true }))]
  world[0][2].landmark = 'Surface ore'
  const trip = resume(world, progress)
  expect(trip.inspect(0, 0).tool).toEqual({ selected: 'Axe' })
  expect(trip.inspect(2, 0).tool).toEqual({ selected: 'Pickaxe' })
  expect(trip.inspect(3, 0).tool).toEqual({ selected: 'Fishing rod' })
  expect(trip.inspect(1, 0).tool).toBeUndefined()
  expect(trip.inspect(0, 0).tool).toEqual({ selected: 'Axe' })
  expect(progress.toolBelt).toEqual(['Axe', 'Pickaxe', 'Fishing rod'])
  progress.toolBelt = ['Pickaxe']
  expect(trip.inspect(0, 0).tool).toEqual({ missing: 'Axe' })
  expect(trip.chop(0, 0).turns).toBe(0)
  expect(progress.elapsed).toBe(0)
})

test('a full pack merges what fits and keeps the overflow in the source', () => {
  const { inventory, gold } = newProgress()
  expect(gold).toBe(0)
  expect(inventory).toHaveLength(12)
  for (let i = 3; i < 12; i++) inventory[i] = { item: 'Bread', count: 18 }
  expect(transfer(inventory, 0, 3, 6)).toBe(4)
  expect(inventory[0]).toEqual({ item: 'Bread', count: 4 })
  expect(inventory[3]).toEqual({ item: 'Bread', count: 20 })
  expect(transfer(inventory, 0, 3, 4)).toBe(4)
  expect(inventory[0].count).toBe(4)
})

test('only vacant woodland recovers one tree every 20 turns across a reload', () => {
  const world = () => [[0, 1, 2].map(() => ({ terrain: 'Woodland', elevation: 0, passable: true }))]
  const progress = newProgress({ ...startingPlayer, col: 1, row: 0 })
  const trip = resume(world(), progress)
  for (const col of [1, 2, 0]) {
    for (let i = 0; i < 3; i++) trip.chop(col, 0)
  }
  progress.buildings = [{ name: 'Keep', col: 2, row: 0 }]
  for (let i = 0; i < 19; i++) trip.wait()
  const restored = resume(world(), structuredClone(progress))
  expect(restored.inspect(0, 0).trees).toBe(0)
  restored.wait()
  expect(restored.inspect(0, 0)).toMatchObject({ trees: 1, canChop: true, tile: { terrain: 'Woodland' } })
  for (let i = 0; i < 20; i++) restored.wait()
  expect(restored.inspect(0, 0).trees).toBe(2)
  for (let i = 0; i < 20; i++) restored.wait()
  expect(restored.inspect(0, 0).trees).toBe(3)
  expect(restored.inspect(1, 0).trees).toBe(0)
  expect(restored.inspect(2, 0).trees).toBe(0)
})

test('offscreen trees return without changing remembered grass until revisited', () => {
  const world = () => [Array.from({ length: 10 }, (_, col) => ({
    terrain: col === 0 ? 'Woodland' : 'Grass', passable: true, elevation: 0,
  }))]
  const progress = newProgress({ ...startingPlayer, col: 1, row: 0 })
  const trip = resume(world(), progress)
  for (let i = 0; i < 3; i++) trip.chop(0, 0)
  for (let col = 2; col <= 8; col++) trip.walk(col, 0)
  for (let i = 0; i < 33; i++) trip.wait()
  const restored = resume(world(), structuredClone(progress))
  expect(restored.inspect(0, 0)).toMatchObject({ visible: false, tile: { terrain: 'Grass' } })
  for (let col = 7; col >= 4; col--) restored.walk(col, 0)
  expect(restored.inspect(0, 0)).toMatchObject({ visible: true, trees: 2, tile: { terrain: 'Woodland' } })
})

test('a tree returning in sight leaves the ground behind it remembered', () => {
  const world = [[0, 1, 2].map(col => ({ terrain: col === 1 ? 'Woodland' : 'Grass', elevation: 0 }))]
  const trip = resume(world, newProgress({ ...startingPlayer, col: 0, row: 0 }))
  for (let i = 0; i < 3; i++) trip.chop(1, 0)
  expect(trip.inspect(2, 0).visible).toBe(true)
  for (let i = 0; i < 20; i++) trip.wait()
  expect(trip.inspect(2, 0)).toMatchObject({ visible: false, tile: { terrain: 'Grass' } })
})

test('a hidden tree can block a previously visible tile on an offset sightline', () => {
  const world = Array.from({ length: 2 }, () => Array.from({ length: 4 }, () =>
    ({ terrain: 'Grass', passable: true, elevation: 0 })))
  world[1][1].terrain = 'Woodland'
  world[1][2].terrain = 'Woodland'
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  progress.trees[258] = 0
  progress.growth = { 258: 19 }
  const trip = resume(world, progress)
  expect(trip.inspect(2, 1)).toBeUndefined()
  expect(trip.inspect(3, 1).visible).toBe(true)
  trip.wait()
  expect(trip.inspect(3, 1)).toMatchObject({ visible: false, tile: { terrain: 'Grass' } })
})

test('moving on the regrowth turn cannot reveal ground beyond the returning tree', () => {
  const world = [Array.from({ length: 9 }, (_, col) =>
    ({ terrain: col === 2 ? 'Woodland' : 'Grass', passable: true, elevation: 0 }))]
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  progress.trees[2] = 0
  progress.growth = { 2: 19 }
  const trip = resume(world, progress)
  expect(trip.inspect(8, 0)).toBeUndefined()
  trip.walk(1, 0)
  expect(trip.inspect(8, 0)).toBeUndefined()
})

test('remembered grass grants no woodland shortcut until the player sees the trees again', () => {
  const world = [[0, 1, 2].map(() => ({ terrain: 'Woodland', passable: true, elevation: 0 }))]
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  progress.trees[2] = 0
  progress.growth = { 2: 19 }
  progress.memory.set(2, { terrain: 'Grass', passable: true, elevation: 0 })
  const trip = resume(world, progress)
  trip.wait()
  expect(trip.steps().some(step => step.col === 2)).toBe(false)
  expect(trip.walk(2, 0).turns).toBe(0)
  trip.walk(1, 0)
  trip.walk(0, 0)
  expect(trip.walk(2, 0).turns).toBe(1)
})

function lootJourney() {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const world = [[0, 1, 2].map(() => ({ terrain: 'Grass', passable: true, elevation: 0 }))]
  return { progress, world, trip: resume(world, progress) }
}

test('a drop that would overflow an imported pile keeps the pack and save intact', () => {
  const { progress } = lootJourney()
  progress.loot = { 0: [{ item: 'Bread', count: Number.MAX_SAFE_INTEGER }] }
  const before = structuredClone(progress)
  expect(drop(progress, 0, 1)).toBe(false)
  expect(progress).toEqual(before)
})

test('drops merge underfoot and only a successful pickup spends a turn', () => {
  const { progress, trip } = lootJourney()
  drop(progress, 0, 2)
  drop(progress, 0, 4)
  drop(progress, 1, 3)
  expect(trip.inspect(0, 0).loot).toEqual([{ item: 'Bread', count: 6 }, { item: 'Wood', count: 3 }])
  expect(progress.elapsed).toBe(0)
  expect(trip.take(0, 0, 'Wood').turns).toBe(1)
  expect(progress.inventory[1].count).toBe(6)
  expect(trip.take(0, 0).turns).toBe(1)
  expect(trip.inspect(0, 0).loot).toBeUndefined()
  expect(trip.take(0, 0).turns).toBe(0)
  expect(progress.inventory[0].count).toBe(6)
  expect(progress.elapsed).toBe(2)
})

test('Take All skips blocked items, fills partial stacks and leaves overflow across reload', () => {
  const { progress, world, trip } = lootJourney()
  drop(progress, 0, 6)
  drop(progress, 1, 8)
  progress.inventory.fill({ item: 'Stone', count: 99 })
  progress.inventory[0] = { item: 'Wood', count: 96 }
  trip.walk(1, 0)
  trip.walk(2, 0)
  expect(trip.take(0, 0).turns).toBe(0)
  trip.walk(1, 0)
  expect(trip.take(0, 0).turns).toBe(1)
  expect(progress.inventory[0].count).toBe(99)
  const restored = resume(world, structuredClone(progress))
  expect(restored.take(0, 0).turns).toBe(0)
  expect(restored.inspect(0, 0).loot).toEqual([{ item: 'Bread', count: 6 }, { item: 'Wood', count: 5 }])
  expect(restored.clock.turn).toBe(5)
})

test('craft a stone axe across split stacks and automatically use it on every chop', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const trip = resume([[{ terrain: 'Woodland' }]], progress)
  transfer(progress.inventory, 1, 4, 7)
  expect(trip.craft('Stone axe').turns).toBe(1)
  expect(progress.inventory[1]).toBeNull()
  expect(progress.inventory[4].count).toBe(6)
  expect(progress.inventory[2].count).toBe(1)
  expect(progress.toolBelt).toEqual(['Stone axe', 'Pickaxe', 'Fishing rod'])
  expect(trip.craft('Stone axe').turns).toBe(0)
  expect(progress.elapsed).toBe(1)
  expect(trip.chop(0, 0).wood).toBe(3)
  expect(trip.chop(0, 0, true).wood).toBe(4)
})

test('blocked crafts preserve the pack and time, including when output needs a new slot', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const trip = resume([[{ terrain: 'Rough ground' }]], progress)
  progress.inventory.fill({ item: 'Wood', count: 99 })
  progress.inventory[0] = { item: 'Herbs', count: 3 }
  const before = structuredClone(progress)
  expect(trip.craft('Healing mixture').reason).toBe('Inventory full')
  expect(trip.craft('Stone axe').reason).toContain('Missing 3 Stone')
  expect(trip.craft('Iron pickaxe').reason).toContain('Mine')
  expect(trip.craft('Stew').turns).toBe(0)
  expect(progress).toEqual(before)
  progress.inventory[0].count = 2
  expect(trip.craft('Healing mixture').turns).toBe(1)
  expect(progress.inventory[0]).toEqual({ item: 'Healing mixture', count: 1 })
  progress.health = 50
  trip.consume(0)
  expect(progress.health).toBe(80)
})

test('wild gathering reveals stew and mining unlocks the pickaxe across reload', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  const world = [[{ terrain: 'Brush' }, { terrain: 'Water' }], [{ terrain: 'Foothills', landmark: 'Surface ore' }]]
  const trip = resume(world, progress)
  expect(trip.craft('Stew').reason).toBe('Undiscovered')
  trip.forage(0, 0)
  trip.fish(1, 0)
  trip.mine(0, 1, true)
  trip.mine(0, 1)
  const saved = structuredClone(progress)
  const restored = resume(world, saved)
  expect(restored.craft('Stew').turns).toBe(1)
  expect(restored.consume(saved.inventory.findIndex(s => s?.item === 'Stew')).turns).toBe(1)
  expect(saved.perceptionTurns).toBe(10)
  expect(restored.craft('Iron pickaxe').turns).toBe(1)
  expect(restored.mine(0, 1).count).toBe(2)
})

test('crafting frees a small split stack when the pack is full', () => {
  const progress = newProgress({ ...startingPlayer, col: 0, row: 0 })
  progress.inventory.fill({ item: 'Wood', count: 99 })
  progress.inventory[0] = { item: 'Herbs', count: 3 }
  progress.inventory[9] = { item: 'Herbs', count: 1 }
  const trip = resume([[{ terrain: 'Brush' }]], progress)
  expect(trip.craft('Healing mixture').turns).toBe(1)
  expect(progress.inventory[0]).toEqual({ item: 'Herbs', count: 2 })
  expect(progress.inventory[9]).toEqual({ item: 'Healing mixture', count: 1 })
})
