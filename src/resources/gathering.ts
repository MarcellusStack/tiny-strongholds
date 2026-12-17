import type { Tile } from '../world'

const turnsPerFish = 10

export function wildResource(tile: Tile) {
  if (tile.terrain === 'Water') return 'Fish'
  if (tile.terrain === 'Brush' && tile.landmark !== 'Surface ore') return 'Herbs'
}

export function wildStock(tile: Tile, harvested: number | undefined, elapsed: number) {
  const item = wildResource(tile)
  if (item === 'Fish') {
    const fishIn = harvested === undefined ? 0 : Math.max(0, harvested + turnsPerFish - elapsed)
    return { fishIn, available: fishIn === 0 ? item : undefined }
  }
  if (item === 'Herbs') {
    const herbs = harvested === undefined
    return { herbs, available: herbs ? item : undefined }
  }
}
