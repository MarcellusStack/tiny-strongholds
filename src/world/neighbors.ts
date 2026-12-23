import type { Tile } from './index'

export function canStand(tile: Tile | undefined) {
  return tile?.passable && !tile.actor && tile.landmark !== 'Trading village'
}

export type Point = { col: number, row: number }

export function neighbors(world: Tile[][], from: Point) {
  const steps: Point[] = []
  for (let row = from.row - 1; row <= from.row + 1; row++) {
    for (let col = from.col - 1; col <= from.col + 1; col++) {
      if (col === from.col && row === from.row || !canStand(world[row]?.[col])) continue
      if (col !== from.col && row !== from.row &&
        (!canStand(world[from.row][col]) || !canStand(world[row][from.col]))) continue
      steps.push({ col, row })
    }
  }
  return steps
}
