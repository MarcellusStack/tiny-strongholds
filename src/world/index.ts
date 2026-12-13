export const size = 256
export const home = size / 2

// Interpolate between seeded samples so neighboring tiles share contours.
function field(random: () => number) {
  const step = 4
  const length = size / step + 1
  const samples = Array.from({ length }, () => Array.from({ length }, random))
  return (col: number, row: number) => {
    const x = Math.floor(col / step)
    const y = Math.floor(row / step)
    const dx = (col % step) / step
    const dy = (row % step) / step
    const across = (line: number[]) => line[x] * (1 - dx) + line[x + 1] * dx
    return across(samples[y]) * (1 - dy) + across(samples[y + 1]) * dy
  }
}

export function generateWorld(seed: string) {
  let state = 2166136261
  for (let i = 0; i < seed.length; i++) {
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
  }
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
  let world
  do {
    world = generateTerrain(random)
    for (const center of [48, home + 8, 208]) {
      carveRiver(world, center, random)
    }
  } while (!hasOpenStart(world) || !canReachBridges(world))
  return world
}

function reachable(world: Tile[][], radius: number) {
  const pending: number[] = []
  const visited = new Uint8Array(size * size)
  function visit(x: number, y: number) {
    const index = y * size + x
    if (visited[index] || !world[y]?.[x]?.passable) return
    if (Math.max(Math.abs(x - home), Math.abs(y - home)) > radius) return
    visited[index] = 1
    pending.push(index)
  }
  visit(home, home)
  for (const index of pending) {
    const x = index % size
    const y = Math.floor(index / size)
    visit(x - 1, y)
    visit(x + 1, y)
    visit(x, y - 1)
    visit(x, y + 1)
  }
  return visited
}

// The eastern edge of the starting area lies beyond the entire central river.
function hasOpenStart(world: Tile[][]) {
  const seen = reachable(world, 16)
  return world.some((_, y) => seen[y * size + home + 16]) &&
    world.some((row, y) => row.some((tile, x) => seen[y * size + x] && tile.terrain === 'Woodland'))
}

function canReachBridges(world: Tile[][]) {
  const seen = reachable(world, size)
  return world.every((row, y) => row.every((tile, x) => tile.terrain !== 'Bridge' || seen[y * size + x]))
}

type Tile = {
  terrain: 'Grass' | 'Rough ground' | 'Woodland' | 'Brush' | 'Foothills' | 'Mountains' | 'Water' | 'Bridge'
  elevation: number
  passable: boolean
}

function carveRiver(world: Tile[][], center: number, random: () => number) {
  let x = center
  let nextBridge = 5 + Math.floor(random() * 12)
  for (let y = 0; y < size; y++) {
    const row = world[y]
    row[x] = { terrain: 'Water', elevation: 0, passable: false }
    // Fill the sideways step before advancing so bends never meet only at a corner.
    if (y % 3 === 1 && y < size - 1) {
      const step = random() < 0.5 ? -1 : 1
      if (Math.abs(x + step - center) <= 5) {
        x += step
        row[x] = { terrain: 'Water', elevation: 0, passable: false }
      }
    } else if (y >= nextBridge && y < size - 1 &&
      row[x - 2].passable && row[x - 1].passable && row[x + 1].passable && row[x + 2].passable) {
      row[x] = { terrain: 'Bridge', elevation: 0, passable: true }
      nextBridge = y + 15 + Math.floor(random() * 10)
    }
  }
}

function generateTerrain(random: () => number): Tile[][] {
  const height = field(random)
  const cover = field(random)
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => {
      const distance = Math.max(Math.abs(row - home), Math.abs(col - home))
      const altitude = height(col, row)
      const growth = cover(col, row)
      const terrain = distance === 0 ? 'Grass'
        : altitude > 0.8 && distance > 2 ? 'Mountains'
        : altitude > 0.67 ? 'Foothills'
        : growth < 0.32 ? 'Rough ground'
        : growth > 0.65 ? 'Woodland'
        : growth > 0.54 ? 'Brush'
        : 'Grass'
      const elevation = terrain === 'Mountains' ? 2 : terrain === 'Foothills' ? 1 : 0
      return { terrain, elevation, passable: terrain !== 'Mountains' }
    }),
  )
}
