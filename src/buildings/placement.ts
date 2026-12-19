import { pay } from '../resources/crafting'
import type { Stack } from '../resources/inventory'
import type { Progress, Tile } from '../world'
import { canStand, neighbors, type Point } from '../world/neighbors'

export const hutCost: Stack[] = [{ item: 'Wood', count: 4 }, { item: 'Stone', count: 2 }]
export const hutRefund = hutCost.map(({ item, count }) => ({ item, count: Math.floor(count / 2) }))

export function planHut(world: Tile[][], progress: Progress, col: number, row: number) {
  const { player } = progress
  // Without corner cutting every diagonal can be replaced by two cardinal steps.
  function countUnreachableBuildings(blocked?: Tile) {
    const pending = new Set(progress.buildings?.map(({ col, row }) => world[row][col]))
    const seen = new Set([world[player.row][player.col]])
    const queue: Point[] = [player]
    for (const { col, row } of queue) {
      if (!pending.size) break
      for (const [x, y] of [[col + 1, row], [col - 1, row], [col, row + 1], [col, row - 1]]) {
        const tile = world[y]?.[x]
        if (!tile || tile === blocked || seen.has(tile)) continue
        if (pending.delete(tile) || !canStand(tile)) continue
        seen.add(tile)
        queue.push({ col: x, row: y })
      }
    }
    return pending.size
  }

  const tile = world[row]?.[col]
  if (Math.max(Math.abs(col - player.col), Math.abs(row - player.row)) !== 1 || !tile)
    return { reason: 'Choose an adjacent tile' }
  if (tile.building || tile.landmark || tile.encounter) return { reason: 'Occupied' }
  if (tile.terrain !== 'Grass') return { reason: 'Requires cleared grass' }
  if (!neighbors(world, player).some(p => p.col === col && p.row === row))
    return { reason: 'Blocked approach' }
  if (progress.buildings?.length && countUnreachableBuildings(tile) > countUnreachableBuildings())
    return { reason: 'Cuts off building access' }
  return pay(progress, hutCost)
}
