import { attackDamage, enemies, enemyTurn, inReach, threatens, type Actor } from '../combat/enemies'
import { canStand, neighbors, type Point } from './neighbors'
import { watchtowerRadius, planUpgrade, farms, crops, type Crop, walkableBuilding, capacities, refund, isStorage, keepAt, planBuilding, validName, type Building } from '../buildings/placement'
import { adjacency } from '../buildings/placement'
import { pay, isProcessor, processors, prepareCraft, type Recipe } from '../resources/crafting'
import { restOptions, restTurns, worldTime, type RestDuration } from '../core/clock'
import { advanceVitals, effect, initialVitals } from '../resources/survival'
import { wildStock } from '../resources/gathering'
import { baseTool, collect, pack, startingSupplies, type Stack } from '../resources/inventory'

export const size = 256
export const home = size / 2
export const woodlandTrees = 3
export const depositSize = 3
export const turnsPerTree = 20
export const initialTorch = { torchTurns: 30, torchLit: false }
// The village's two-tile clearing leaves another open step beyond the player.
export const startingPlayer = { col: home + 1, row: home, identity: 'Aldren (Human) Waldläufer' }

export { canStand }

type Destination = Point & { via?: Point }

export function destinations(world: Tile[][], player: typeof startingPlayer, plannedVia?: Point, guarded?: (via: Point) => boolean) {
  const steps: Destination[] = neighbors(world, player)
  function bonus({ col, row }: Point) {
    const { terrain } = world[row][col]
    if (terrain === 'Road') return 'road'
    if (player.identity === startingPlayer.identity && (terrain === 'Woodland' || terrain === 'Brush')) return 'forest'
  }
  // Prefer a clear route, then a straight first step.
  function priority(via: Point) {
    const { col, row } = via
    return (world[row][col].encounter || guarded?.(via) ? 2 : 0) + (col === player.col || row === player.row ? 0 : 1)
  }
  for (const via of steps.toSorted((a, b) => priority(a) - priority(b))) {
    if (plannedVia && (via.col !== plannedVia.col || via.row !== plannedVia.row)) continue
    const kind = bonus(via)
    if (!kind) continue
    for (const target of neighbors(world, via)) {
      const { col, row } = target
      if (Math.max(Math.abs(col - player.col), Math.abs(row - player.row)) !== 2 || bonus(target) !== kind) continue
      if (!steps.some(step => step.col === col && step.row === row)) steps.push({ col, row, via })
    }
  }
  return steps
}

export function move(world: Tile[][], player: typeof startingPlayer, col: number, row: number, plannedVia?: Point) {
  const route = destinations(world, player, plannedVia).find(step => step.col === col && step.row === row)
  return follow(world, player, route)
}

function follow(world: Tile[][], player: typeof startingPlayer, route?: Destination, foe?: Actor) {
  if (!route) return { player, turns: 0 }
  const { via, col, row } = route
  const stop = via && (foe || world[via.row][via.col].encounter) ? via : { col, row }
  return { player: { ...player, ...stop }, turns: 1, via, encounter: world[stop.row][stop.col].encounter ?? foe?.kind }
}

export function rememberedTile({ terrain, elevation, passable, building, landmark }: Tile) {
  return { terrain, elevation, passable, building, landmark: landmark === 'Surface ore' ? undefined : landmark }
}

export function newProgress(player = startingPlayer) {
  const trees: Record<number, number> = {}
  return { ...startingSupplies(), ...initialVitals, ...initialTorch, player, elapsed: 0, trees, memory: new Map<number, Tile>(), pins: new Set<number>() }
}

export function explore(world: Tile[][], player = startingPlayer) {
  return resume(world, newProgress(player))
}

export type Progress = ReturnType<typeof newProgress> & {
  actors?: Actor[]
  defeated?: true
  homeBed?: number
  sleep?: { turns: number, remaining: number, startHealth: number, trees: number, torch: boolean, perception?: boolean }
  fieldSupplied?: boolean
  kitchenSupplied?: boolean
  construction?: number
  buildings?: (Point & { level?: 2 | 3, name: Building, closed?: boolean, crop?: { item: Crop, planted: number }, stronghold?: string, slots?: (Stack | null)[] })[]
  growth?: Record<number, number>
  deposits?: Record<number, number>
  loot?: Record<number, Stack[]>
  harvestedAt?: Record<number, number>
}

export function drop(progress: Progress, slot: number, count: number) {
  const { inventory, player } = progress
  const stack = inventory[slot]
  if (!stack || !Number.isInteger(count) || count < 1 || count > stack.count) return false
  const piles = progress.loot ??= {}
  const pile = piles[player.row * size + player.col] ??= []
  if (!addLoot(pile, stack.item, count)) return false
  stack.count -= count
  if (!stack.count) inventory[slot] = null
  return true
}

function addLoot(pile: Stack[], item: Stack['item'], count: number) {
  const existing = pile.find(entry => entry.item === item)
  if (existing) {
    if (!Number.isSafeInteger(existing.count + count)) return false
    existing.count += count
  } else pile.push({ item, count })
  return true
}

export function resume(world: Tile[][], progress: Progress, onTurn?: (strikes: Actor['kind'][]) => void) {
  for (const [key, count] of Object.entries(progress.trees)) {
    if (!count) world[Math.floor(+key / size)][+key % size].terrain = 'Grass'
  }
  let player = progress.player
  const { memory } = progress

  function occupy({ col, row, name: building, closed }: NonNullable<Progress['buildings']>[number]) {
    const tile = world[row][col]
    tile.building = building
    if (building === 'Road' || building === 'Bridge') tile.terrain = building
    tile.passable = walkableBuilding(building, closed)
    memory.set(row * size + col, rememberedTile(tile))
  }
  for (const site of progress.buildings ?? []) occupy(site)
  for (const actor of progress.actors ?? []) world[actor.row][actor.col].actor = actor

  const buildingSight = new Set<number>()
  function tilesFromBuilding(site: Point & { name: Building }) {
    return visibleTiles(site, site.name === 'Watchtower' ? watchtowerRadius : Math.SQRT2)
  }

  function refreshBuildingSight() {
    buildingSight.clear()
    for (const site of progress.buildings ?? []) {
      for (const { x, y } of tilesFromBuilding(site)) buildingSight.add(y * size + x)
    }
  }
  refreshBuildingSight()

  function placement(col: number, row: number, kind: Tile['building'] = 'Hut') {
    return planBuilding(world, progress, col, row, kind)
  }

  function applyConstruction(plan: Extract<ReturnType<typeof pay>, { inventory: unknown }>) {
    progress.inventory = plan.inventory
    for (const { slots, next } of plan.updates) slots.splice(0, slots.length, ...next)
    progress.construction = (progress.construction ?? 0) + 1
  }

  function upgrade(col: number, row: number) {
    const plan = planUpgrade(world, progress, { col, row })
    if (!plan || plan.locks.length || !plan.payment.inventory) return { turns: 0 }
    const { site, storage, level } = plan
    applyConstruction(plan.payment)
    if (storage && site.slots) {
      site.name = storage
      site.slots.push(...Array(capacities[storage] - site.slots.length).fill(null))
    } else site.level = level
    occupy(site)
    return resolve({ player, turns: 1 })
  }

  function build(col: number, row: number, building: { name: 'Keep', stronghold: string } | { name: Exclude<Building, 'Keep'> } = { name: 'Hut' }) {
    const { name } = building
    const stronghold = name === 'Keep' ? building.stronghold.trim() : undefined
    if (name === 'Keep' && !validName(stronghold)) return { turns: 0, reason: 'Enter a name' }
    const plan = placement(col, row, name)
    if ('reason' in plan) return { turns: 0, reason: plan.reason }
    if (plan.overflow && plan.supply) {
      const pile = (progress.loot ??= {})[player.row * size + player.col] ??= []
      if (!addLoot(pile, plan.supply.item, plan.supply.count)) return { turns: 0, reason: 'Pile full' }
    }
    applyConstruction(plan)
    progress.buildings ??= []
    const slots = isStorage(name) ? Array(capacities[name]).fill(null) : undefined
    const site = { col, row, name, stronghold, slots }
    progress.buildings.push(site)
    occupy(site)
    refreshBuildingSight()
    return resolve({ player, turns: 1 })
  }

  function fieldAt(col: number, row: number) {
    const site = progress.buildings?.find(s => s.name === 'Field' && s.col === col && s.row === row)
    if (!site) return
    const nearby = (player.col === col && player.row === row) ||
      neighbors(world, player).some(p => p.col === col && p.row === row)
    const { crop } = site
    if (!crop) return { site, nearby }
    const bonus = adjacency(world, site, 'Field')
    const duration = crops[crop.item].turns * (bonus.riverside ? 0.75 : 1)
    const age = progress.elapsed - crop.planted
    const stage = ['Planted', 'Sprouting', 'Growing', 'Ready to harvest'][Math.min(3, Math.floor(age * 3 / duration))]
    return { site, nearby, stage, remaining: Math.max(0, duration - age), bonus }
  }

  function plant(col: number, row: number, item: Crop) {
    const field = fieldAt(col, row)
    if (!field?.nearby || field.site.crop || !Object.hasOwn(crops, item)) return { turns: 0 }
    const payment = pay(progress, [{ item: crops[item].seed, count: 1 }])
    if ('reason' in payment) return { turns: 0, reason: payment.reason }
    progress.inventory = payment.inventory
    field.site.crop = { item, planted: progress.elapsed + 1 }
    return resolve({ player, turns: 1 })
  }

  function harvest(col: number, row: number, hit = false) {
    const field = fieldAt(col, row)
    if (!field?.nearby || field.remaining !== 0 || !field.site.crop) return { turns: 0 }
    const { item, planted } = field.site.crop
    const count = harvestYield(hit) + farms[field.site.level ?? 1].bonus + field.bonus.harvest
    const seeds = (planted + row * size + col) % 5 === 0 ? 2 : 1
    const inventory = [...progress.inventory]
    if (!collect(inventory, { item, count }) || !collect(inventory, { item: crops[item].seed, count: seeds }))
      return { turns: 0, reason: 'Inventory full' }
    progress.inventory = inventory
    delete field.site.crop
    return resolve({ player, turns: 1, item, count, seeds })
  }

  function storageAt(col: number, row: number) {
    const site = progress.buildings?.find(site => site.col === col && site.row === row)
    if (site?.slots && neighbors(world, site).some(p => p.col === player.col && p.row === player.row))
      return site.slots
  }

  function moveStack(col: number, row: number, action: 'Deposit' | 'Withdraw', index: number, count: number) {
    const slots = storageAt(col, row)
    if (!slots) return 0
    const [from, to] = action === 'Deposit' ? [progress.inventory, slots] : [slots, progress.inventory]
    const stack = from[index]
    if (!stack || !Number.isInteger(count) || count < 1 || count > stack.count) return 0
    const moved = pack(to, { item: stack.item, count })
    stack.count -= moved
    if (!stack.count) from[index] = null
    return moved
  }

  function toggleGate(col: number, row: number) {
    const gate = progress.buildings?.find(site => site.col === col && site.row === row)
    if (gate?.name !== 'Gate' || !canReachBuilding(col, row)) return { turns: 0 }
    gate.closed = !gate.closed
    occupy(gate)
    return resolve({ player, turns: 1 })
  }

  function canReachBuilding(col: number, row: number) {
    return !!world[row]?.[col]?.building && !world[row][col].actor && !progress.sleep &&
      neighbors(world, { col, row }).some(p => p.col === player.col && p.row === player.row)
  }

  function dismantle(col: number, row: number) {
    const sites = progress.buildings
    const index = sites?.findIndex(site => site.col === col && site.row === row) ?? -1
    if (!sites || index < 0 || !canReachBuilding(col, row)) return { turns: 0 }
    const key = row * size + col
    const inventory = [...progress.inventory]
    const pile = structuredClone(progress.loot?.[key] ?? [])
    const site = sites[index]
    for (const stack of [...refund(site), ...(site.slots ?? [])]) {
      if (!stack) continue
      const count = stack.count - pack(inventory, stack)
      if (count && !addLoot(pile, stack.item, count)) return { turns: 0, reason: 'Loot pile full' }
    }
    progress.inventory = inventory
    if (pile.length) (progress.loot ??= {})[key] = pile
    if (site.name === 'Field') progress.fieldSupplied = true
    if (site.name === 'Kitchen') progress.kitchenSupplied = true
    for (const { x, y, tile } of tilesFromBuilding(site)) memory.set(y * size + x, rememberedTile(tile))
    sites.splice(index, 1)
    refreshBuildingSight()
    if (progress.homeBed !== undefined && !sites.some(bed =>
      bed.name === 'Bed' && bed.row * size + bed.col === progress.homeBed && keepAt(progress, bed)))
      delete progress.homeBed
    const tile = world[row][col]
    if (site.name === 'Road') tile.terrain = 'Grass'
    if (site.name === 'Bridge') tile.terrain = 'Water'
    delete tile.building
    tile.passable = tile.terrain !== 'Water'
    memory.set(key, rememberedTile(tile))
    return resolve({ player, turns: 1 })
  }

  let radius = sightRadius(player)

  function growTrees(next: Point, choppedIndex?: number) {
    const { trees, buildings } = progress
    const returning: Tile[] = []
    for (const [key, count] of Object.entries(trees)) {
      const index = +key
      const col = index % size
      const row = Math.floor(index / size)
      if (index === choppedIndex || (next.col === col && next.row === row) ||
          buildings?.some(site => site.col === col && site.row === row)) continue
      const growth = progress.growth ??= {}
      growth[index] = (growth[index] ?? 0) + 1
      if (growth[index] < turnsPerTree) continue
      delete growth[index]
      if (count + 1 === woodlandTrees) delete trees[index]
      else trees[index] = count + 1
      if (!count) returning.push(world[row][col])
    }
    return returning
  }

  function resolve<T extends { turns: number, player: typeof startingPlayer, meal?: ReturnType<typeof effect> }>(action: T, noise?: Point) {
    if (action.turns) {
      const returning = growTrees(action.player, noise && 'wood' in action ? noise.row * size + noise.col : undefined)
      // Even a hidden tree can block a sightline. Remember the view before moving.
      if (returning.length) {
        for (const { x, y, tile } of knownVisibleTiles()) memory.set(y * size + x, rememberedTile(tile))
      }
      progress.elapsed += action.turns
      const sleep = progress.sleep
      advanceVitals(progress, sleep ? { food: 0, healing: 1 } : action.meal)
      if (progress.torchLit && --progress.torchTurns === 0) progress.torchLit = false
      enter(action.player)
      for (const tile of returning) tile.terrain = 'Woodland'
      if (returning.length) refreshBuildingSight()
      progress.player = player
      const strikes: Actor['kind'][] = []
      for (const actor of progress.actors ?? []) {
        const seen = inSight(player.col, player.row, actor, 5)
        const engaged = !sleep && engages(actor, player)
        enemyTurn(world, actor, player, seen, noise)
        if (!engaged) continue
        progress.health = Math.max(0, progress.health - enemies[actor.kind].damage)
        if (!progress.health) progress.defeated = true
        strikes.push(actor.kind)
      }
      if (sleep) {
        sleep.trees += returning.length
        if (!--sleep.remaining) delete progress.sleep
      }
      onTurn?.(strikes)
    }
    return action
  }

  function processorAt(col: number, row: number) {
    const name = world[row]?.[col]?.building
    if (isProcessor(name) && neighbors(world, { col, row }).some(p => p.col === player.col && p.row === player.row))
      return name
  }

  function process(col: number, row: number, recipe?: Recipe) {
    const station = processorAt(col, row)
    if (!station) return { turns: 0, reason: 'Move adjacent on an open side.' }
    const { output } = adjacency(world, { col, row }, station)
    return finishCraft(prepareCraft(progress, recipe ?? processors[station][0], station, output))
  }

  function craft(recipe: Recipe) {
    return finishCraft(prepareCraft(progress, recipe))
  }

  function finishCraft(plan: ReturnType<typeof prepareCraft>) {
    if ('reason' in plan) return { turns: 0, reason: plan.reason }
    progress.inventory = plan.inventory
    progress.toolBelt = plan.toolBelt
    return resolve({ player, turns: 1 })
  }

  function consume(slot: number) {
    const stack = progress.inventory[slot]
    const meal = stack && effect(stack.item, progress.hunger)
    if (!stack || !meal) return { turns: 0 }
    stack.count--
    if (!stack.count) progress.inventory[slot] = null
    return resolve({ player, turns: 1, meal })
  }

  function engages(actor: Actor, target: Point) {
    return inSight(target.col, target.row, actor, 5) && threatens(world, actor, target)
  }

  function foeAt(actor?: Actor) {
    if (!actor) return
    const { health: max, damage } = enemies[actor.kind]
    return { kind: actor.kind, health: actor.health ?? max, max, damage,
      inReach: inSight(actor.col, actor.row) && inReach(world, actor, player) }
  }

  function attack(col: number, row: number) {
    const actor = world[row]?.[col]?.actor
    const foe = foeAt(actor)
    if (!actor || !foe?.inReach) return { turns: 0 }
    actor.health = foe.health - attackDamage
    const defeated = actor.health <= 0
    if (defeated) {
      delete world[row][col].actor
      progress.actors = progress.actors?.filter(other => other !== actor)
    }
    return resolve({ player, turns: 1, defeated })
  }

  function wait() {
    return resolve({ player, turns: 1 })
  }

  function toggleTorch() {
    if (!progress.torchTurns) return { changed: false, turns: 0 }
    progress.torchLit = !progress.torchLit
    enter(player)
    return { changed: true, turns: 0 }
  }

  function sightRadius(from: Point) {
    const base = worldTime(progress.elapsed).phase === 'Night' && !progress.torchLit ? 4 : 7
    return base + (progress.perceptionTurns ? 1 : 0) + (world[from.row][from.col].elevation > 0 ? 4 : 0)
  }

  function blocksSight(x: number, y: number) {
    const tile = world[y][x]
    return tile.terrain === 'Mountains' || tile.terrain === 'Woodland' || tile.landmark === 'Trading village'
  }

  function inSight(col: number, row: number, from: Point = player, range = radius) {
    const dx = col - from.col
    const dy = row - from.row
    if (dx ** 2 + dy ** 2 > range ** 2) return false

    // Trace between tile centers. Only paired blockers close a corner.
    const stepX = Math.sign(dx)
    const stepY = Math.sign(dy)
    let x = from.col
    let y = from.row
    while (x !== col || y !== row) {
      const vertical = (Math.abs(x - from.col) + 0.5) * Math.abs(dy)
      const horizontal = (Math.abs(y - from.row) + 0.5) * Math.abs(dx)
      if (vertical === horizontal && blocksSight(x + stepX, y) && blocksSight(x, y + stepY)) return false
      if (vertical <= horizontal) x += stepX
      if (horizontal <= vertical) y += stepY
      if (x === col && y === row) break
      if (blocksSight(x, y)) return false
    }
    return true
  }

  function enter(next: Point) {
    const nextRadius = sightRadius(next)
    if (next.col === player.col && next.row === player.row && nextRadius === radius) return
    // Record only ground and landmarks as they leave sight.
    const previous = player
    const previousRadius = radius
    radius = nextRadius
    player = { ...player, ...next }
    for (let row = previous.row - previousRadius; row <= previous.row + previousRadius; row++) {
      for (let col = previous.col - previousRadius; col <= previous.col + previousRadius; col++) {
        const tile = world[row]?.[col]
        if (!tile || inSight(col, row) || !inSight(col, row, previous, previousRadius)) continue
        memory.set(row * size + col, rememberedTile(tile))
      }
    }
  }

  function steps(plannedVia?: Point) {
    if (progress.defeated) return []
    // Route around visible enemies only. A hidden one still springs an encounter.
    const visible = progress.actors?.filter(actor => inSight(actor.col, actor.row))
    return destinations(world, player, plannedVia, via => !!visible?.some(actor => engages(actor, via))).filter(({ via, col, row }) =>
      !via || inspect(col, row)?.tile.terrain !== 'Grass')
  }

  function preview(col: number, row: number, plannedVia?: Point) {
    const route = steps(plannedVia).find(step => step.col === col && step.row === row)
    const via = route?.via
    const foe = via && progress.actors?.find(actor => engages(actor, via))
    return follow(world, player, route, foe)
  }

  function walk(col: number, row: number, plannedVia?: Point) {
    const route = preview(col, row, plannedVia)
    if (route.via) enter(route.via)
    return resolve(route)
  }

  function inspect(col: number, row: number) {
    if (!world[row]?.[col]) return
    if (inSight(col, row) || buildingSight.has(row * size + col)) {
      const tile = world[row][col]
      const item = mineral(tile)
      const deposit = item && { item, remaining: progress.deposits?.[row * size + col] ?? depositSize } as const
      const required = deposit ? 'Pickaxe' : gatheringTool(tile)
      const selected = progress.toolBelt.find(tool => baseTool(tool) === required)
      const tool = required && (selected ? { selected } : { missing: required })
      const trees = progress.trees[row * size + col] ?? (tile.terrain === 'Woodland' ? woodlandTrees : undefined)
      const nearby = Math.max(Math.abs(col - player.col), Math.abs(row - player.row)) <= 1
      const canChop = nearby && required === 'Axe' && !!selected
      const canMine = nearby && required === 'Pickaxe' && selected && deposit?.remaining
      const stock = wildStock(tile, progress.harvestedAt?.[row * size + col], progress.elapsed)
      const wild = nearby && !tool?.missing ? stock?.available : undefined
      return { visible: true, tile, foe: foeAt(tile.actor), loot: nearby ? progress.loot?.[row * size + col] : undefined, tool, trees, deposit, stock, wild,
        canChop: canChop || undefined, canMine: canMine ? true : undefined }
    }
    const tile = memory.get(row * size + col)
    if (tile) return { visible: false, tile }
  }

  function take(col: number, row: number, item?: Stack['item']) {
    const pile = inspect(col, row)?.loot
    if (!pile) return { turns: 0 }
    let taken = 0
    for (const stack of pile) {
      if (item && stack.item !== item) continue
      const count = pack(progress.inventory, item ? { item, count: 1 } : stack)
      stack.count -= count
      taken += count
    }
    if (!taken) return { turns: 0 }
    const remaining = pile.filter(stack => stack.count)
    const key = row * size + col
    if (remaining.length) progress.loot![key] = remaining
    else delete progress.loot![key]
    return resolve({ player, turns: 1, taken })
  }

  function harvestYield(hit: boolean, base = 1) {
    return hit ? base + 1 : base
  }

  function gather(col: number, row: number, item: 'Fish' | 'Herbs', hit = false) {
    if (inspect(col, row)?.wild !== item) return { turns: 0 }
    const count = harvestYield(hit)
    if (!collect(progress.inventory, { item, count })) return { turns: 0, reason: 'Inventory full' }
    const harvested = progress.harvestedAt ??= {}
    harvested[row * size + col] = progress.elapsed + 1
    return resolve({ player, turns: 1, item, count })
  }

  function mine(col: number, row: number, hit = false) {
    const view = inspect(col, row)
    if (!view?.canMine || !view.deposit) return { turns: 0 }
    const { item, remaining } = view.deposit
    const count = harvestYield(hit, view.tool?.selected === 'Iron pickaxe' ? 2 : 1)
    if (!collect(progress.inventory, { item, count })) return { turns: 0, reason: 'Inventory full' }
    const deposits = progress.deposits ??= {}
    deposits[row * size + col] = remaining - 1
    return resolve({ player, turns: 1, item, count }, { col, row })
  }

  function chop(col: number, row: number, hit = false) {
    const view = inspect(col, row)
    if (!view?.canChop || !view.trees) return { turns: 0 }
    const wood = harvestYield(hit, 1 + Number(player.identity === startingPlayer.identity) + Number(view.tool?.selected === 'Stone axe'))
    if (!collect(progress.inventory, { item: 'Wood', count: wood })) return { turns: 0, reason: 'Inventory full' }
    const index = row * size + col
    progress.trees[index] = view.trees - 1
    delete progress.growth?.[index]
    if (view.trees === 1) {
      view.tile.terrain = 'Grass'
      refreshBuildingSight()
    }
    return resolve({ player, turns: 1, wood }, { col, row })
  }

  function* visibleTiles(from: Point = player, range = radius) {
    const reach = Math.floor(range)
    for (let y = from.row - reach; y <= from.row + reach; y++) {
      for (let x = from.col - reach; x <= from.col + reach; x++) {
        if (world[y]?.[x] && inSight(x, y, from, range)) yield { x, y, tile: world[y][x] }
      }
    }
  }

  function* knownVisibleTiles() {
    yield* visibleTiles()
    for (const key of buildingSight) {
      const x = key % size
      const y = Math.floor(key / size)
      yield { x, y, tile: world[y][x] }
    }
  }

  function danger() {
    if (progress.defeated) return 'Defeated'
    for (const { tile } of visibleTiles()) {
      const threat = tile.actor?.kind ?? tile.threat
      if (threat) return 'Threat · ' + threat
    }
  }

  function bedAt(col: number, row: number) {
    if (world[row]?.[col]?.building !== 'Bed') return
    const nearby = (player.col === col && player.row === row) ||
      neighbors(world, player).some(p => p.col === col && p.row === row)
    const keep = keepAt(progress, { col, row })
    const home = !!keep && progress.homeBed === row * size + col
    return { keep, home, reason: nearby ? danger() : 'Move closer to rest.' }
  }

  function setHome(col: number, row: number) {
    if (!bedAt(col, row)?.keep) return false
    progress.homeBed = row * size + col
    return true
  }

  function finishSleep() {
    const sleep = progress.sleep
    if (!sleep) return
    while (sleep.remaining > 0) wait()
    const events = [`Slept ${sleep.turns} turns · +${progress.health - sleep.startHealth} health`]
    if (sleep.trees) events.push(`Woodland returned on ${sleep.trees} tiles`)
    if (sleep.torch && !progress.torchLit) events.push('Torch burned out')
    if (sleep.perception && !progress.perceptionTurns) events.push('Perception bonus ended')
    if (!progress.hunger) events.push('Starving')
    const threat = danger()
    if (threat) events.push(threat)
    return events.join('\n')
  }

  function rest(col: number, row: number, duration: RestDuration) {
    const bed = bedAt(col, row)
    if (!bed || bed.reason || !restOptions.includes(duration)) return { turns: 0, message: bed?.reason }
    const turns = restTurns(progress.elapsed, duration)
    progress.sleep = { turns, remaining: turns, startHealth: progress.health, trees: 0,
      torch: progress.torchLit, perception: !!progress.perceptionTurns }
    return { turns, message: finishSleep() }
  }

  function travel(col: number, row: number) {
    if (col === player.col && row === player.row) return 'Already here'
    if (!canStand(inspect(col, row)?.tile)) return 'No known route'
    const known: Tile[][] = []
    for (const [key, tile] of memory) (known[Math.floor(key / size)] ??= [])[key % size] = tile
    for (const { x, y, tile } of knownVisibleTiles()) (known[y] ??= [])[x] = tile

    // Each edge costs one turn, including two-tile shortcuts.
    const queue: Destination[] = [{ col: player.col, row: player.row }]
    const previous = new Map<number, Destination>()
    const key = (point: Point) => point.row * size + point.col
    previous.set(key(player), queue[0])
    const path: Destination[] = []
    for (const from of queue) {
      if (from.col === col && from.row === row) {
        for (let step = from; step !== queue[0]; step = previous.get(key(step))!) path.push(step)
        break
      }
      for (const next of destinations(known, { ...player, ...from })) {
        if (previous.has(key(next))) continue
        previous.set(key(next), from)
        queue.push(next)
      }
    }
    if (!path.length) return 'No known route'
    let reason: string | undefined
    return () => {
      reason ??= danger()
      if (reason) return { player, reason }
      const next = path.pop()!
      const result = walk(next.col, next.row, next.via)
      if (!result.turns) reason = 'Route blocked'
      else if (result.encounter) reason = 'Encounter · ' + result.encounter
      else reason = danger() ?? (path.length ? undefined : 'Arrived')
      return { player, reason }
    }
  }

  // Walking, travel and rest check defeat through steps and danger.
  function standing<Args extends unknown[], Result>(action: (...args: Args) => Result) {
    return (...args: Args) => progress.defeated ? { turns: 0, changed: false, reason: 'Defeated' } : action(...args)
  }
  return {
    bedAt, setHome, rest, wake: finishSleep(),
    placement, fieldAt, storageAt, moveStack, canReachBuilding, steps, preview, walk, processorAt, inspect, travel,
    build: standing(build), upgrade: standing(upgrade), toggleGate: standing(toggleGate), dismantle: standing(dismantle),
    plant: standing(plant), harvest: standing(harvest), take: standing(take), chop: standing(chop), mine: standing(mine),
    fish: standing((col: number, row: number, hit?: boolean) => gather(col, row, 'Fish', hit)),
    forage: standing((col: number, row: number) => gather(col, row, 'Herbs')),
    wait: standing(wait), attack: standing(attack), toggleTorch: standing(toggleTorch),
    process: standing(process), craft: standing(craft), consume: standing(consume),
    get clock() { return worldTime(progress.elapsed) },
  }
}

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
  return generateRegion(seed).world
}

export function generateRegion(seed: string) {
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
    if (!riverCenters.every(center => carveRiver(world, center, random)) || !hasOpenStart(world)) continue
    const reachable = placeLandmarks(world, random)
    if (!reachable) continue
    // Keep the generation-1 random state used to validate older saves.
    const randomState = state
    const actors: Actor[] = []
    for (let y = 0; y < size; y += 16) {
      for (let x = 0; x < size; x += 16) {
        const col = x + 2 + Math.floor(random() * 12)
        const row = y + 2 + Math.floor(random() * 12)
        const id = row * size + col
        const tile = world[row][col]
        if (!reachable[id] || tile.landmark || !['Grass', 'Brush'].includes(tile.terrain)) continue
        if (Math.hypot(col - startingPlayer.col, row - startingPlayer.row) <= 11) continue
        actors.push({ id, col, row, kind: random() < 0.5 ? 'Zombie' : 'Wolf' })
      }
    }
    return { world, randomState, actors }
  }
}

const riverCenters = [48, home + 8, 208]

function flood(world: Tile[][], visited: Uint8Array, startX: number, startY: number, range: number | 'land') {
  const pending: number[] = []
  function visit(x: number, y: number) {
    const index = y * size + x
    if (visited[index] || !world[y]?.[x]?.passable) return
    if (range === 'land' && world[y][x].terrain === 'Bridge') return
    if (range !== 'land' && Math.max(Math.abs(x - startX), Math.abs(y - startY)) > range) return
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
  return pending
}

// The eastern edge of the starting area lies beyond the entire central river.
function hasOpenStart(world: Tile[][]) {
  const seen = new Uint8Array(size * size)
  flood(world, seen, home, home, 16)
  return world.some((_, y) => seen[y * size + home + 16]) &&
    world.some((row, y) => row.some((tile, x) => seen[y * size + x] && tile.terrain === 'Woodland'))
}

function placeLandmarks(world: Tile[][], random: () => number) {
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
  world[home][home].landmark = 'Trading village'
  for (const row of [home + 1, home + 2]) {
    world[row][home + 1] = { terrain: 'Road', elevation: 0, passable: true }
  }
  const destinations = [{ x: home, y: home }]
  // Search outward on opposite sides of the village to leave 50 tiles between keeps.
  function site(direction: number, terrain: Tile['terrain'], edge: Tile['terrain'], name: 'Riverside' | 'Foothill site') {
    for (let distance = 25; distance < home - 6; distance++) {
      const y = home + direction * distance
      for (let x = home - 16; x <= home + 16; x++) {
        const tile = world[y][x]
        if (!seen[y * size + x] || tile.terrain !== terrain) continue
        const adjacent = [world[y][x - 1], world[y][x + 1], world[y - 1][x], world[y + 1][x]]
        if (!adjacent.some(other => other.terrain === edge)) continue
        const nearby = flood(world, new Uint8Array(size * size), x, y, 6)
          .map(index => world[Math.floor(index / size)][index % size])
        const ore = nearby.findLast(other => other.terrain === 'Rough ground' || other.terrain === 'Foothills')
        if (!ore || ore === tile || !nearby.some(other => other.terrain === 'Woodland')) continue
        tile.landmark = name
        destinations.push({ x, y })
        ore.landmark = 'Surface ore'
        return true
      }
    }
    return false
  }
  if (!site(-1, 'Grass', 'Water', 'Riverside') || !site(1, 'Foothills', 'Mountains', 'Foothill site')) return false
  const hunt = world[home].findIndex((tile, x) => x > home + 32 && seen[home * size + x] && tile.terrain === 'Woodland')
  if (hunt < 0) return false
  world[home][hunt].landmark = 'Hunt area'
  world[home][hunt].encounter = 'Hunt area'
  destinations.push({ x: hunt, y: home })

  // Jitter each 20-tile interval by up to two tiles in either direction.
  const discoveries = ['Ruins', 'Shrine', 'Abandoned camp'] as const
  for (let row = 8; row < size; row += 20) {
    for (let col = 8; col < size; col += 20) {
      for (let attempt = 0; attempt < 12; attempt++) {
        const x = col + Math.floor(random() * 5) - 2
        const y = row + Math.floor(random() * 5) - 2
        if (!seen[y * size + x] || destinations.some(p => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) < 15)) continue
        world[y][x].landmark = discoveries[Math.floor(random() * discoveries.length)]
        break
      }
    }
  }
  return seen
}

export function mineral(tile: Tile) {
  if (tile.landmark === 'Surface ore') return 'Iron ore'
  if (tile.terrain === 'Rough ground' || tile.terrain === 'Foothills') return 'Stone'
}

function gatheringTool(tile: Tile) {
  if (tile.terrain === 'Woodland') return 'Axe'
  if (tile.terrain === 'Water') return 'Fishing rod'
}

export type Tile = {
  actor?: Actor
  building?: Building
  threat?: string
  encounter?: string
  landmark?: 'Trading village' | 'Riverside' | 'Foothill site' | 'Hunt area' | 'Surface ore' | 'Ruins' | 'Shrine' | 'Abandoned camp'
  terrain: 'Road' | 'Grass' | 'Rough ground' | 'Woodland' | 'Brush' | 'Foothills' | 'Mountains' | 'Water' | 'Bridge'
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
