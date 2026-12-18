import { expect, test } from 'vitest'
import { destinations, explore, generateWorld, move, startingPlayer } from '../src/world'

const ranger = { ...startingPlayer, col: 0, row: 0 }
const road = { terrain: 'Road', passable: true }
const brush = { terrain: 'Brush', passable: true }
const woods = { terrain: 'Woodland', passable: true }
const field = { terrain: 'Grass', passable: true }

test('a new encounter on the planned road stops travel even with another shortcut', () => {
  const row = [field, road, road]
  const trip = explore([row, [field, road, field]], ranger)
  const step = trip.travel(2, 0)
  row[1] = { ...road, encounter: 'Wolf' }
  expect(step()).toMatchObject({ player: { col: 1, row: 0 }, reason: 'Encounter · Wolf' })
  expect(trip.clock.turn).toBe(2)
})

test('travel halts at an intermediate encounter or a visible threat', () => {
  const row = [field, { ...road, encounter: 'Wolf' }, road, field]
  const trip = explore([row], ranger)
  const step = trip.travel(3, 0)
  expect(step()).toMatchObject({ player: { col: 1 }, reason: 'Encounter · Wolf' })
  expect(step().player.col).toBe(1)
  row[0] = { ...field, threat: 'Bear' }
  expect(trip.travel(3, 0)()).toMatchObject({ player: { col: 1 }, reason: 'Threat · Bear' })
  expect(trip.clock.turn).toBe(2)
})

test('travel follows discovered shortcuts one turn at a time and stops at a blockage', () => {
  const row = [field, road, road, brush, brush, field, field, field, field]
  const trip = explore([row], ranger)
  expect(trip.travel(8, 0)).toBe('No known route')
  const step = trip.travel(5, 0)
  expect(step()).toMatchObject({ player: { col: 2 } })
  expect(step()).toMatchObject({ player: { col: 4 } })
  row[5] = { passable: false }
  expect(step().reason).toBe('Route blocked')
  expect(trip.clock.turn).toBe(3)
  expect(trip.travel(6, 0)).toBe('No known route')
})

test.each([0, 1])('torchlight lasts 30 lit turns at elevation %i', elevation => {
  const row = Array(13).fill(field)
  row[0] = { ...field, elevation }
  const trip = explore([row], ranger)
  const edge = elevation ? 11 : 7
  for (let i = 0; i < 12; i++) trip.wait()
  expect(trip.toggleTorch()).toEqual({ changed: true, turns: 0 })
  for (let i = 0; i < 28; i++) trip.wait()
  expect(trip.inspect(edge, 0).visible).toBe(true)
  expect(trip.inspect(edge + 1, 0)).toBeUndefined()
  trip.toggleTorch()
  expect(trip.inspect(edge, 0).visible).toBe(false)
  trip.wait()
  trip.toggleTorch()
  trip.wait()
  expect(trip.clock.turn).toBe(43)
  expect(trip.inspect(edge, 0).visible).toBe(true)
  trip.wait()
  expect(trip.inspect(edge, 0).visible).toBe(false)
  expect(trip.toggleTorch()).toEqual({ changed: false, turns: 0 })
  expect(trip.inspect(edge, 0).visible).toBe(false)
})

test('walking and waiting share 40 daylight turns and 20 night turns', () => {
  const trip = explore([[field, road, road, field]], ranger)
  expect(trip.clock).toEqual({ day: 1, turn: 1, phase: 'Daylight', remaining: 40 })
  for (let i = 0; i < 38; i++) trip.wait()
  trip.walk(2, 0)
  trip.inspect(3, 0)
  trip.walk(4, 0)
  expect(trip.clock).toEqual({ day: 1, turn: 40, phase: 'Daylight', remaining: 1 })
  trip.walk(3, 0)
  expect(trip.clock).toEqual({ day: 1, turn: 41, phase: 'Night', remaining: 20 })
  for (let i = 0; i < 19; i++) trip.wait()
  expect(trip.clock).toEqual({ day: 1, turn: 60, phase: 'Night', remaining: 1 })
  expect(trip.wait().turns).toBe(1)
  expect(trip.clock).toEqual({ day: 2, turn: 1, phase: 'Daylight', remaining: 40 })
})

test.each([[0, 4], [1, 8]])('waiting through dusk and dawn preserves memory and cover at elevation %i', (elevation, range) => {
  const row = Array(13).fill(field)
  row[0] = { ...field, elevation }
  row[range + 1] = { ...field, landmark: 'Surface ore', encounter: 'Wolf' }
  const trip = explore([row, [woods], [field]], ranger)
  for (let i = 0; i < 39; i++) trip.wait()
  expect(trip.inspect(range + 1, 0).visible).toBe(true)
  trip.wait()
  expect(trip.inspect(range, 0).visible).toBe(true)
  const memory = trip.inspect(range + 1, 0)
  expect(memory).toMatchObject({ visible: false, tile: field })
  expect(memory.tile.encounter).toBeUndefined()
  expect(memory.tile.landmark).toBeUndefined()
  expect(trip.inspect(0, 2)).toBeUndefined()
  for (let i = 0; i < 20; i++) trip.wait()
  expect(trip.inspect(range + 1, 0)).toEqual({
    visible: true, tile: row[range + 1], tool: { selected: 'Pickaxe' },
    deposit: { item: 'Iron ore', remaining: 3 },
  })
})

test('daylight reaches seven tiles on open ground and eleven from a ridge', () => {
  const world = [Array(14).fill(field)]
  world[0][1] = { terrain: 'Foothills', elevation: 1, passable: true }
  const trip = explore(world, ranger)
  expect(trip.inspect(7, 0).visible).toBe(true)
  expect(trip.inspect(8, 0)).toBeUndefined()
  trip.walk(1, 0)
  expect(trip.inspect(12, 0).visible).toBe(true)
  expect(trip.inspect(13, 0)).toBeUndefined()
  trip.walk(0, 0)
  expect(trip.inspect(12, 0).visible).toBe(false)
})

test('a diagonal sightline clears one corner but stops between two blockers', () => {
  const world = [[field, woods, field], [brush, field, field], [field, field, field]]
  expect(explore(world, ranger).inspect(2, 2).visible).toBe(true)
  world[1][0] = woods
  expect(explore(world, ranger).inspect(2, 2)).toBeUndefined()
})

test.each([
  woods,
  { terrain: 'Mountains', elevation: 2, passable: false },
  { ...field, landmark: 'Trading village' },
])('walking around %o reveals the ground behind it, then remembers it', cover => {
  const trip = explore([[field, cover, { ...field, encounter: 'Wolf' }], [brush, field, field]], ranger)
  expect(trip.inspect(1, 0).visible).toBe(true)
  expect(trip.inspect(2, 0)).toBeUndefined()
  trip.walk(0, 1)
  trip.walk(1, 1)
  expect(trip.inspect(2, 0).tile.encounter).toBe('Wolf')
  trip.walk(0, 1)
  trip.walk(0, 0)
  expect(trip.inspect(2, 0).visible).toBe(false)
  expect(trip.inspect(2, 0).tile.encounter).toBeUndefined()
})

test('walking remembers a structure without tracking enemies or unseen changes', () => {
  const ruins = { ...field, landmark: 'Ruins', encounter: 'Wolf' }
  const world = [[ruins, ...Array(15).fill(field)]]
  const trip = explore(world, { ...ranger, col: 7 })
  expect(trip.inspect(0, 0).tile.encounter).toBe('Wolf')
  expect(trip.inspect(15, 0)).toBeUndefined()
  trip.walk(8, 0)
  Object.assign(ruins, { ...woods, landmark: 'Shrine', encounter: 'Bear' })
  const memory = trip.inspect(0, 0)
  expect(memory).toMatchObject({ visible: false, tile: { terrain: 'Grass', landmark: 'Ruins' } })
  expect(memory.tile.encounter).toBeUndefined()
  expect(trip.inspect(15, 0).visible).toBe(true)
  trip.walk(7, 0)
  expect(trip.inspect(0, 0)).toMatchObject({ visible: true, tile: ruins })
})

test('only entered road tiles reveal ground and ore is live only', () => {
  const world = Array.from({ length: 8 }, () => [field, field, field])
  world[0] = [road, road, road]
  world[7][1] = { ...field, landmark: 'Surface ore' }
  const trip = explore(world, ranger)
  expect(trip.walk(3, 0).turns).toBe(0)
  expect(trip.inspect(1, 7)).toBeUndefined()
  trip.walk(2, 0)
  expect(trip.inspect(1, 7).tile.terrain).toBe('Grass')
  expect(trip.inspect(1, 7).tile.landmark).toBeUndefined()
  world[0][1] = { ...road, encounter: 'Wolf' }
  expect(trip.walk(0, 0).encounter).toBe('Wolf')
  expect(trip.inspect(1, 7).tile.landmark).toBe('Surface ore')
  expect(trip.inspect(0, 7).visible).toBe(false)
})

test('only the ranger can combine brush and woods, while anyone can follow a road', () => {
  const world = [[field, road, road], [brush, field, field], [field, woods, woods]]
  expect(destinations(world, ranger)).toContainEqual({ col: 1, row: 2, via: { col: 0, row: 1 } })
  expect(move(world, ranger, 1, 2).player).toMatchObject({ col: 1, row: 2 })
  expect(move(world, ranger, 2, 0).player).toMatchObject({ col: 2, row: 0 })
  expect(move(world, ranger, 0, 1).player).toMatchObject({ col: 0, row: 1 })
  expect(move(world, ranger, 2, 2).player).toBe(ranger)
  const traveler = { ...ranger, identity: 'Traveler' }
  expect(move(world, traveler, 1, 2).player).toBe(traveler)
  expect(move(world, traveler, 2, 0).player).toMatchObject({ col: 2, row: 0 })
})

test('the last turn before dusk can reach either entrance to the keep', () => {
  const keep = { ...field, passable: false }
  const world = [[field, road, road], [field, field, keep], [brush, woods, brush]]
  const start = { ...ranger, row: 1 }
  for (const row of [0, 2]) {
    const arrival = move(world, start, 2, row)
    expect(arrival.player).toMatchObject({ col: 2, row })
    expect(39 + arrival.turns).toBe(40)
  }
  expect(move(world, start, 2, 1).turns).toBe(0)
})

test('prefer a clear detour over an encounter on a direct route', () => {
  const world = [[field, { ...woods, encounter: 'Wolf' }, brush], [field, brush, field]]
  expect(move(world, ranger, 2, 0)).toMatchObject({ via: { col: 1, row: 1 }, player: { col: 2, row: 0 } })
})

test('shortcuts cannot mix bonuses, skip a blocker or cut the second corner', () => {
  const water = { terrain: 'Water', passable: false }
  for (const pair of [[brush, road], [road, woods], [field, brush], [road, field], [water, woods]]) {
    expect(move([[field, ...pair]], ranger, 2, 0).player).toBe(ranger)
  }
  const world = [[field, woods, water], [field, field, brush]]
  expect(move(world, ranger, 2, 1).player).toBe(ranger)
  world[0][2] = field
  expect(move(world, ranger, 2, 1).player).toMatchObject({ col: 2, row: 1 })
})

test('a blocking encounter ends a shortcut on the first tile entered', () => {
  const encounter = { ...brush, encounter: 'Wolf' }
  expect(move([[field, encounter, woods]], ranger, 2, 0)).toMatchObject({
    player: { col: 1, row: 0 }, encounter: 'Wolf', turns: 1,
  })
  expect(move([[field, woods, encounter]], ranger, 2, 0)).toMatchObject({
    player: { col: 2, row: 0 }, encounter: 'Wolf', turns: 1,
  })
})

test('walk across a bridge but never onto or diagonally past a blocker', () => {
  const player = { col: 0, row: 0, identity: 'Aldren' }
  const bridge = { terrain: 'Bridge', passable: true }
  const grass = { terrain: 'Grass', passable: true }
  for (const obstacle of [
    { terrain: 'Water', passable: false }, { terrain: 'Mountains', passable: false },
    { ...grass, landmark: 'Trading village' },
  ]) {
    const world = [[grass, obstacle], [bridge, grass]]
    expect(move(world, player, 1, 0).player).toBe(player)
    expect(move(world, player, 1, 1).player).toBe(player)
    const across = move(world, player, 0, 1).player
    expect(across).toMatchObject({ col: 0, row: 1 })
    expect(move(world, across, 1, 1).player).toMatchObject({ col: 1, row: 1 })
    expect(move([[grass, bridge], [obstacle, grass]], player, 1, 1).player).toEqual(player)
  }
})

test('walk to each of the eight neighbors, staying inside the map', () => {
  const world = Array.from({ length: 3 }, () => Array(3).fill({ passable: true }))
  const player = { col: 1, row: 1, identity: 'Aldren' }
  for (const [col, row] of [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]]) {
    expect(move(world, player, col, row).player).toEqual({ col, row, identity: 'Aldren' })
  }
  const corner = move(world, player, 0, 0).player
  for (const [col, row] of [[-1, 0], [0, -1], [2, 1], [0, 0]]) {
    expect(move(world, corner, col, row).player).toBe(corner)
  }
})

function walk(world, radius, col = 128, row = 128) {
  const pending = [[col, row]]
  const reachable = new Set()
  for (const [x, y] of pending) {
    if (Math.max(Math.abs(x - col), Math.abs(y - row)) > radius) continue
    const tile = world[y]?.[x]
    if (!tile?.passable || reachable.has(tile)) continue
    reachable.add(tile)
    pending.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1])
  }
  return reachable
}

test.each(['Hedgelands', 'Aldren', '22', '48', '109953'])('%s connects the village, founding sites and hunt', seed => {
  const world = generateWorld(seed)
  const reachable = walk(world, 256)
  const landmarks = grid => grid.flatMap((row, y) => row.flatMap(({ landmark }, x) =>
    landmark ? [{ x, y, landmark }] : []))
  const points = landmarks(world)
  expect(world[128][128].landmark).toBe('Trading village')
  expect(landmarks(generateWorld(seed))).toEqual(points)
  expect(points.some(point => point.landmark === 'Ruins')).toBe(true)
  expect(points.some(point => point.landmark === 'Shrine')).toBe(true)
  const discoveries = points.filter(p => p.landmark !== 'Surface ore')
  const distances = discoveries.map(a => Math.min(...discoveries.filter(b => b !== a)
    .map(b => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)))))
  expect(Math.min(...distances)).toBeGreaterThanOrEqual(15)
  expect(distances.filter(d => d <= 25).length).toBeGreaterThan(140)
  for (const { x, y } of points) expect(reachable.has(world[y][x])).toBe(true)
  for (const name of ['Trading village', 'Riverside', 'Foothill site', 'Hunt area']) {
    expect(points.filter(point => point.landmark === name)).toHaveLength(1)
  }
  for (const { x, y, landmark } of points.filter(p => ['Riverside', 'Foothill site'].includes(p.landmark))) {
    const nearby = [...walk(world, 6, x, y)]
    expect(nearby.some(tile => tile.terrain === 'Woodland')).toBe(true)
    expect(nearby.some(tile => tile.landmark === 'Surface ore')).toBe(true)
    const neighbors = [world[y][x - 1], world[y][x + 1], world[y - 1][x], world[y + 1][x]]
    if (landmark === 'Riverside') {
      expect(world[y][x].terrain).toBe('Grass')
      expect(neighbors.some(tile => tile.terrain === 'Water')).toBe(true)
    } else {
      expect(world[y][x].elevation).toBe(1)
      expect(neighbors.some(tile => tile.terrain === 'Mountains')).toBe(true)
    }
  }
})

test.each(['109953', '64', 'Hedgelands', 'Aldren', 'Pine & Oak'])('%s can reach woods and cross the river from the keep', seed => {
  const world = generateWorld(seed)
  const reachable = walk(world, 16)
  expect([...reachable].some(tile => tile.terrain === 'Woodland')).toBe(true)
  expect([...reachable].some(tile => tile.terrain === 'Bridge')).toBe(true)
  expect(world.some(row => reachable.has(row[144]))).toBe(true)
  expect(reachable.size).toBeGreaterThan(25)
})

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
    'Grass 0 true', 'Rough ground 0 true', 'Woodland 0 true', 'Brush 0 true', 'Road 0 true',
    'Foothills 1 true', 'Mountains 2 false', 'Water 0 false', 'Bridge 0 true',
  ]))
  expect(world.slice(126, 131).every(row => row.slice(126, 131).every(tile => tile.passable))).toBe(true)
  const patches = new Set()
  world.forEach((row, y) => row.forEach(({ terrain }, x) => {
    if (row[x + 1]?.terrain === terrain && world[y + 1]?.[x].terrain === terrain &&
        world[y + 1][x + 1].terrain === terrain) patches.add(terrain)
  }))
  expect(patches.size).toBe(6)
})

test.each(['Hedgelands', 'Aldren', 'Pine & Oak', '48', '5'])('%s has continuous rivers with stable crossings', seed => {
  const world = generateWorld(seed)
  const crossings = grid => grid.map(row => row.flatMap((tile, x) => tile.terrain === 'Bridge' ? [x] : []))
  const bridges = crossings(world)
  expect(bridges.flat().length).toBeGreaterThan(0)
  expect(crossings(generateWorld(seed))).toEqual(bridges)
  const reachable = walk(world, 256)
  const river = tile => tile?.terrain === 'Water' || tile?.terrain === 'Bridge'
  function hasOnwardRoute(x, y, direction) {
    const pending = [[x + direction, y]]
    const seen = new Set()
    for (const [col, row] of pending) {
      const tile = world[row]?.[col]
      if (!tile?.passable || river(tile) || seen.has(tile)) continue
      if ((col - x) * direction >= 8) return true
      seen.add(tile)
      pending.push([col + direction, row], [col, row - 1], [col, row + 1], [col - direction, row])
    }
    return false
  }
  world.forEach((row, y) => row.forEach((tile, x) => {
    if (!river(tile)) return
    const neighbors = [row[x - 1], row[x + 1], world[y - 1]?.[x], world[y + 1]?.[x]]
    expect(neighbors.filter(river)).toHaveLength(y === 0 || y === 255 ? 1 : 2)
    if (tile.terrain === 'Bridge') {
      expect(reachable.has(tile)).toBe(true)
      expect(hasOnwardRoute(x, y, -1) && hasOnwardRoute(x, y, 1)).toBe(true)
      expect(row[x - 1].passable && row[x + 1].passable).toBe(true)
    }
  }))
})
