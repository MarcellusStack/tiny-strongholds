import { size, type Tile } from '../world'
import { neighbors, type Point } from '../world/neighbors'

export type Actor = Point & { id: number, kind: 'Zombie' | 'Wolf', noise?: Point & { remaining: number } }

function distance(a: Point, b: Point) {
  return Math.hypot(a.col - b.col, a.row - b.row)
}

export function inTerritory(point: Point, den: Point) {
  return distance(point, den) <= 4
}

export function enemyTurn(world: Tile[][], actor: Actor, player: Point, seesPlayer: boolean, noise?: Point) {
  if (actor.kind === 'Wolf') {
    // The stable spawn id is the tile index of the den.
    const den = { col: actor.id % size, row: Math.floor(actor.id / size) }
    const defend = seesPlayer && inTerritory(player, den)
    if (defend || distance(actor, den)) approach(defend ? player : den, den)
    return
  }
  if (seesPlayer) {
    delete actor.noise
    approach(player)
    return
  }
  if (noise && distance(noise, actor) <= 7) actor.noise = { ...noise, remaining: 3 }
  if (actor.noise) {
    approach(actor.noise)
    if (!--actor.noise.remaining || !distance(actor, actor.noise)) delete actor.noise
  }

  function approach(target: Point, den?: Point) {
    if (target === player && distance(actor, player) <= Math.SQRT2) return
    // Keep searches local, carrying just the first step of each route.
    const queue: { point: Point, first?: Point }[] = [{ point: actor }]
    const seen = new Set([world[actor.row][actor.col]])
    let closest = distance(actor, target)
    let best: Point | undefined
    for (const { point, first } of queue) {
      if (!closest) break
      const steps = neighbors(world, point).sort((a, b) => distance(a, target) - distance(b, target))
      for (const step of steps) {
        const tile = world[step.row][step.col]
        if (seen.has(tile) || distance(actor, step) > 7 || (den && !inTerritory(step, den))) continue
        seen.add(tile)
        const next = first ?? step
        if (distance(step, target) < closest) {
          closest = distance(step, target)
          best = next
        }
        if (distance(step, player)) queue.push({ point: step, first: next })
      }
    }
    if (!best || !distance(best, player)) return
    delete world[actor.row][actor.col].actor
    Object.assign(actor, best)
    world[actor.row][actor.col].actor = actor
  }
}
