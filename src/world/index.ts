export const size = 256
export const home = size / 2

// FNV-1a seeds a row-major linear congruential generator.
export function generateWorld(seed: string) {
  let state = 2166136261
  for (let i = 0; i < seed.length; i++) {
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
  }
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => {
      if (row === home && col === home) return 'castle'
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state < 0x40000000 ? 'pines' : null
    }),
  )
}
