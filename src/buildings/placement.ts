import { pay, type Processor } from '../resources/crafting'
import { collect, type Stack } from '../resources/inventory'
import type { Progress, Tile } from '../world'
import { canStand, neighbors, type Point } from '../world/neighbors'

export const crops = {
  Vegetables: { seed: 'Vegetable seeds', turns: 60 },
  Grain: { seed: 'Grain seeds', turns: 120 },
  Flax: { seed: 'Flax seeds', turns: 180 },
} as const
export type Crop = keyof typeof crops

export function walkableBuilding(name: Building, closed = false) {
  return (name === 'Gate' && !closed) || name === 'Bridge' || name === 'Road' || name === 'Bed' || name === 'Field'
}

export function bridgeSite(world: Tile[][], col: number, row: number) {
  if (world[row]?.[col]?.terrain !== 'Water') return false
  function bank(tile?: Tile) {
    return canStand(tile) && tile?.terrain !== 'Bridge'
  }
  return (bank(world[row]?.[col - 1]) && bank(world[row]?.[col + 1])) ||
    (bank(world[row - 1]?.[col]) && bank(world[row + 1]?.[col]))
}

export const hutCost: Stack[] = [{ item: 'Wood', count: 4 }, { item: 'Stone', count: 2 }]

export const keepCost: Stack[] = [{ item: 'Wood', count: 8 }, { item: 'Stone', count: 4 }]
export const keeps = {
  1: { label: 'Wooden Keep', radius: 8, cap: 5 },
  2: { label: 'Stone Keep', radius: 16, cap: 15 },
  3: { label: 'Castle', radius: 24, cap: 40 },
}
export const housing = {
  1: { label: 'Hut', beds: 1 },
  2: { label: 'Cottage', beds: 3 },
  3: { label: 'Manor', beds: 5 },
}
export const farms = {
  1: { label: 'Field', bonus: 0 },
  2: { label: 'Farm', bonus: 1 },
  3: { label: 'Irrigated Farm', bonus: 2 },
}
export const influence = keeps[1].radius
export const keepSpacing = 50
export const capacities = { Chest: 20, Storehouse: 50, Warehouse: 100 }
export const storageRadius = 5
export type Storage = keyof typeof capacities
export const watchtowerRadius = 7
export type Building = 'Tree' | 'Watchtower' | 'Wall' | 'Gate' | 'Bridge' | 'Road' | 'Hut' | 'Keep' | 'Bed' | 'Field' | Storage | Processor
export const costs: Record<Building, Stack[]> = {
  Tree: [{ item: 'Wood', count: 2 }],
  Watchtower: hutCost,
  Sawmill: hutCost, Furnace: hutCost, Loom: hutCost, Windmill: hutCost, Kitchen: hutCost,
  Wall: [{ item: 'Wood', count: 2 }], Gate: [{ item: 'Wood', count: 4 }],
  Bridge: [{ item: 'Wood', count: 4 }], Road: [], Field: [],
  Bed: [{ item: 'Wood', count: 2 }],
  Hut: hutCost, Keep: keepCost, Chest: [{ item: 'Wood', count: 2 }],
  Storehouse: hutCost, Warehouse: keepCost,
}

function upgradeCost(level: 2 | 3, name: Building): Stack[] {
  if (name === 'Road') return [{ item: 'Stone', count: 2 }]
  return level === 2 ? hutCost : keepCost
}

export function refund(site: NonNullable<Progress['buildings']>[number]) {
  const cost = site.level ? upgradeCost(site.level, site.name) : costs[site.name]
  return cost.map(({ item, count }) => ({ item, count: Math.floor(count / 2) }))
}

export function isStorage(name: unknown): name is Storage {
  return typeof name === 'string' && Object.hasOwn(capacities, name)
}

export function distance(a: Point, b: Point) {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row))
}

export function keepAt({ buildings = [] }: Progress, point: Point) {
  return buildings.find(site => site.name === 'Keep' && distance(site, point) <= keeps[site.level ?? 1].radius)
}

export function strongholdAt(progress: Progress, point: Point) {
  const keep = keepAt(progress, point)
  if (!keep) return
  const huts = (progress.buildings ?? []).filter(site => site.name === 'Hut' && distance(site, keep) <= keeps[keep.level ?? 1].radius)
  return { name: keep.stronghold ?? 'Stronghold', huts }
}

export function keepSite(tile: Tile) {
  return !tile.encounter && (!tile.landmark || tile.landmark === 'Riverside' || tile.landmark === 'Foothill site') &&
    (tile.terrain === 'Grass' || tile.terrain === 'Foothills')
}

export function validName(name: unknown) {
  return typeof name === 'string' && name.length <= 32 && !!name.trim() && name === name.trim()
}

function surrounding(world: Tile[][], point: Point) {
  const tiles = []
  for (let row = point.row - 1; row <= point.row + 1; row++) {
    for (let col = point.col - 1; col <= point.col + 1; col++) {
      const tile = world[row]?.[col]
      if (tile && (row !== point.row || col !== point.col)) tiles.push({ col, row, tile })
    }
  }
  return tiles
}

export function adjacency(world: Tile[][], point: Point, name: Building) {
  const tiles = surrounding(world, point)
  const beside = (other: Building) => tiles.some(({ tile }) => tile.building === other)
  const target = name === 'Tree' ? 'Hut' : name === 'Windmill' ? 'Field' : undefined
  const affected = target ? tiles.filter(({ tile }) => tile.building === target) : []
  const newBonuses = affected.filter(site => !surrounding(world, site).some(other =>
    other.tile.building === name && distance(other, point) > 0)).length
  return {
    riverside: name === 'Field' && tiles.some(({ tile }) => tile.terrain === 'Water' || tile.terrain === 'Bridge'),
    harvest: Number(name === 'Field' && beside('Windmill')),
    output: name === 'Sawmill' && beside('Sawmill') ? 2 : 1,
    happiness: Number(name === 'Hut' && beside('Tree')),
    target, newBonuses, shared: affected.length - newBonuses,
  }
}

export function besideMountain(world: Tile[][], col: number, row: number) {
  return surrounding(world, { col, row }).some(({ tile }) => tile.terrain === 'Mountains')
}

export function buildingPayment(progress: Progress, point: Point, cost: Stack[]) {
  const stores = (progress.buildings ?? []).flatMap(site =>
    site.slots && distance(site, point) <= storageRadius ? [site.slots] : [])
  return pay(progress, cost, stores)
}

export function planUpgrade(world: Tile[][], progress: Progress, point: Point) {
  const site = progress.buildings?.find(s => !distance(s, point))
  if (!site || site.level === 3) return
  const { name } = site
  const storage = name === 'Chest' ? 'Storehouse' : name === 'Storehouse' ? 'Warehouse' : undefined
  const level = site.level === 2 || name === 'Storehouse' ? 3 : 2
  const keep = keeps[level]
  const house = housing[level]
  let label, benefit
  if (name === 'Road' && !site.level) {
    label = 'Paved Road'
    benefit = '2 tiles per turn'
  } else if (storage) {
    label = storage
    benefit = capacities[storage] + ' slots'
  } else if (name === 'Keep') {
    label = keep.label
    benefit = keep.radius + ' tiles, cap ' + keep.cap
  } else if (name === 'Hut') {
    label = house.label
    benefit = 'Housing ' + house.beds
  } else if (name === 'Field') {
    label = farms[level].label
    benefit = '+' + farms[level].bonus + ' per harvest'
  } else return
  const cost = upgradeCost(level, name)
  const payment = buildingPayment(progress, site, cost)
  const required = name === 'Keep' || name === 'Chest' || name === 'Road' ? 0 : level === 2 ? 1 : 2
  const local = keepAt(progress, site)
  const skill = progress.construction ?? 0
  const locks = []
  if (!neighbors(world, site).some(p => !distance(p, progress.player))) locks.push('Move adjacent on an open side.')
  if (required && (!local || (local.level ?? 1) < required)) locks.push('Outside required influence')
  if (level === 3 && skill < 10) locks.push('Build or upgrade ' + (10 - skill) + ' more')
  if (level === 3 && !Object.keys(progress.deposits ?? {}).length) locks.push('Mine a deposit to learn the recipe')
  if (payment.reason) locks.push(payment.reason)
  return { site, storage, level, label, benefit, cost, payment, locks,
    recipe: level === 3 ? 'Masonry' : 'Basic', rank: level === 3 ? 'Apprentice' : 'Basic', required: required ? keeps[required].label : 'None' } as const
}

export function includesSeeds(progress: Progress) {
  return !progress.fieldSupplied && !progress.buildings?.some(site => site.name === 'Field')
}

export function planBuilding(world: Tile[][], progress: Progress, col: number, row: number, kind: Building) {
  const keep = kind === 'Keep'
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
        pending.delete(tile)
        if (!canStand(tile)) continue
        seen.add(tile)
        queue.push({ col: x, row: y })
      }
    }
    return pending.size
  }

  const tile = world[row]?.[col]
  if (Math.max(Math.abs(col - player.col), Math.abs(row - player.row)) !== 1 || !tile)
    return { reason: 'Choose an adjacent tile' }
  if (tile.actor || tile.building || (!keep && tile.landmark) || tile.encounter) return { reason: 'Occupied' }
  if (keep && !keepSite(tile)) return { reason: 'Requires clear grass or foothills' }
  if (keep && progress.buildings?.some(site => site.name === 'Keep' && distance(site, { col, row }) < keepSpacing))
    return { reason: `Keep must be ${keepSpacing} tiles away` }
  if (kind === 'Field' && (tile.terrain !== 'Grass' || besideMountain(world, col, row)))
    return { reason: 'Requires fertile grass away from mountains' }
  if (kind === 'Bridge') {
    if (!bridgeSite(world, col, row))
      return { reason: 'Requires water between two open banks' }
  } else if (!keep && tile.terrain !== 'Grass') return { reason: 'Requires cleared grass' }
  if (!neighbors(world, { col, row }).some(p => p.col === player.col && p.row === player.row))
    return { reason: 'Blocked approach' }
  if (!walkableBuilding(kind) && progress.buildings?.length && countUnreachableBuildings(tile) > countUnreachableBuildings())
    return { reason: 'Cuts off building access' }
  const plan = buildingPayment(progress, { col, row }, costs[kind])
  if (plan.reason !== undefined) return plan
  if (kind === 'Field' && includesSeeds(progress)) {
    for (const { seed } of Object.values(crops)) {
      if (!collect(plan.inventory, { item: seed, count: 1 })) return { reason: 'Make room for three seed types' }
    }
  }
  const supply: Stack | undefined = kind === 'Kitchen' && !progress.kitchenSupplied && !progress.buildings?.some(site => site.name === kind)
    ? { item: 'Meat', count: 1 } : undefined
  return { ...plan, supply, overflow: supply && !collect(plan.inventory, supply) }
}
