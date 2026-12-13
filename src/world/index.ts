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
  while (true) {
    const world = generateTerrain(random)
    if (riverCenters.every(center => carveRiver(world, center, random)) &&
      hasOpenStart(world) && canReachBridges(world)) return world
  }
}

const riverCenters = [48, home + 8, 208]

function flood(world: Tile[][], visited: Uint8Array, startX: number, startY: number, mode: 'start' | 'land') {
  const pending: number[] = []
  function visit(x: number, y: number) {
    const index = y * size + x
    if (visited[index] || !world[y]?.[x]?.passable) return
    if (mode === 'land' && world[y][x].terrain === 'Bridge') return
    if (mode === 'start' && Math.max(Math.abs(x - home), Math.abs(y - home)) > 16) return
    visited[index] = 1
    pending.push(index)
  }
  visit(startX, startY)
  for (const index of pending) {
    const x = index % size
    const y = Math.floor(index / size)
    visit(x - 1, y)
    visit(x + 1, y)
    visit(x, y - 1)
    visit(x, y + 1)
  }
}

// The eastern edge of the starting area lies beyond the entire central river.
function hasOpenStart(world: Tile[][]) {
  const seen = new Uint8Array(size * size)
  flood(world, seen, home, home, 'start')
  return world.some((_, y) => seen[y * size + home + 16]) &&
    world.some((row, y) => row.some((tile, x) => seen[y * size + x] && tile.terrain === 'Woodland'))
}

function canReachBridges(world: Tile[][]) {
  // With bridges closed, each edge-to-edge river separates one more land area.
  const seen = new Uint8Array(size * size)
  flood(world, seen, home, home, 'land')
  let areas = 1
  for (const [y, row] of world.entries()) {
    for (const [x, tile] of row.entries()) {
      if (tile.terrain !== 'Bridge') continue
      for (const bank of [x - 1, x + 1]) {
        if (seen[y * size + bank]) continue
        if (++areas > riverCenters.length + 1) return false
        flood(world, seen, bank, y, 'land')
      }
    }
  }
  return true
}

type Tile = {
  terrain: 'Grass' | 'Rough ground' | 'Woodland' | 'Brush' | 'Foothills' | 'Mountains' | 'Water' | 'Bridge'
  elevation: number
  passable: boolean
}

function carveRiver(world: Tile[][], center: number, random: () => number) {
  let x = center
  let crossed = false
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
      crossed = true
      nextBridge = y + 15 + Math.floor(random() * 10)
    }
  }
  return crossed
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
