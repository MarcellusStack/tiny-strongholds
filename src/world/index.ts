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
  } while (!hasOpenStart(world))
  return world
}

// Check cardinal paths so reaching the woods never requires cutting a corner.
function hasOpenStart(world: ReturnType<typeof generateTerrain>) {
  const pending = [[home, home]]
  const visited = new Set<number>()
  let woods = false
  let exit = false
  for (const [x, y] of pending) {
    const distance = Math.max(Math.abs(x - home), Math.abs(y - home))
    const tile = world[y][x]
    const index = y * size + x
    if (distance > 16 || !tile.passable || visited.has(index)) continue
    visited.add(index)
    woods ||= tile.terrain === 'Woodland'
    exit ||= distance === 16
    if (woods && exit) return true
    pending.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1])
  }
  return false
}

function generateTerrain(random: () => number) {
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
      return { terrain, elevation, passable: terrain !== 'Mountains' } as const
    }),
  )
}
