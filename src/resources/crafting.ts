import type { Progress } from '../world'
import { collect, limits, isUpgrade, upgrades, type Stack } from './inventory'

export const processors = {
  Sawmill: ['Planks'], Furnace: ['Iron ingots'], Loom: ['Cloth'],
  Windmill: ['Flour'], Kitchen: ['Bread', 'Cooked meat'],
} as const
export type Processor = keyof typeof processors
export type Station = { name: Processor, col: number, row: number }

export function isProcessor(name: unknown): name is Processor {
  return typeof name === 'string' && Object.hasOwn(processors, name)
}

const handRecipes = {
  'Healing mixture': [{ item: 'Herbs', count: 2 }],
  Stew: [{ item: 'Fish', count: 1 }, { item: 'Herbs', count: 1 }],
  'Stone axe': [{ item: 'Wood', count: 2 }, { item: 'Stone', count: 3 }],
  'Iron pickaxe': [{ item: 'Wood', count: 2 }, { item: 'Iron ore', count: 3 }],
} satisfies Record<string, Stack[]>

export const recipes = {
  ...handRecipes,
  Flour: [{ item: 'Grain', count: 1 }],
  'Cooked meat': [{ item: 'Meat', count: 1 }],
  Bread: [{ item: 'Flour', count: 1 }],
  Planks: [{ item: 'Wood', count: 1 }],
  'Iron ingots': [{ item: 'Iron ore', count: 1 }],
  Cloth: [{ item: 'Flax', count: 1 }],
} satisfies Record<string, Stack[]>

export type Recipe = keyof typeof recipes

export function knownRecipes(progress: Progress) {
  return (Object.keys(handRecipes) as Recipe[]).filter(recipe =>
    recipe !== 'Stew' || Object.keys(progress.harvestedAt ?? {}).length > 0)
}

export function prepareCraft(progress: Progress, recipe: Recipe, station?: Processor, yieldCount = 1) {
  const toolBelt = [...progress.toolBelt]
  if (station ? !processors[station].some(output => output === recipe) : !knownRecipes(progress).includes(recipe)) return { reason: 'Undiscovered' }
  if (recipe === 'Iron pickaxe' && !Object.keys(progress.deposits ?? {}).length) {
    return { reason: 'Locked · Mine a deposit first' }
  }
  if (isUpgrade(recipe)) {
    const base = upgrades[recipe]
    if (!toolBelt.includes(base)) return { reason: toolBelt.includes(recipe) ? 'Equipped' : 'Requires ' + base }
    toolBelt[toolBelt.indexOf(base)] = recipe
  }

  const payment = pay(progress, recipes[recipe])
  if ('reason' in payment) return { reason: payment.reason }
  const { inventory } = payment
  if (!isUpgrade(recipe) && !collect(inventory, { item: recipe, count: yieldCount })) {
    return { reason: 'Inventory full' }
  }
  return { inventory, toolBelt }
}

export function outputCapacity(progress: Progress, station: Processor, amount: number, output: Recipe = processors[station][0], yieldCount = 1) {
  if (isUpgrade(output)) return 0
  // A later input can free a slot only if every earlier output fits.
  let inventory = progress.inventory
  let made = 0
  for (; made < amount; made++) {
    const plan = prepareCraft({ ...progress, inventory }, output, station, yieldCount)
    if ('reason' in plan) break
    inventory = plan.inventory
  }
  return made * yieldCount + inventory.reduce((room, stack) =>
    room + (!stack ? limits[output] : stack.item === output ? limits[output] - stack.count : 0), 0)
}

export function pay(progress: Progress, cost: Stack[], stores: Progress['inventory'][] = []) {
  const inventory = [...progress.inventory]
  const updates = stores.map(slots => ({ slots, next: [...slots] }))
  const sources = [inventory, ...updates.map(update => update.next)]
  // Empty small stacks first within each source so crafted items fit in a full pack.
  const slots = sources.flatMap(source => [...source.entries()]
    .filter(([, stack]) => stack)
    .sort(([, a], [, b]) => (a?.count ?? 0) - (b?.count ?? 0))
    .map(([index]) => ({ source, index })))
  const available = cost.map(({ item }) => slots.reduce((n, { source, index }) => {
    const stack = source[index]
    return stack?.item === item ? n + stack.count : n
  }, 0))
  const missing = []
  for (const { item, count } of cost) {
    let needed = count
    for (const { source, index } of slots) {
      if (!needed) break
      const stack = source[index]
      if (stack?.item !== item) continue
      const used = Math.min(needed, stack.count)
      source[index] = used === stack.count ? null : { item, count: stack.count - used }
      needed -= used
    }
    if (needed) missing.push(needed + ' ' + item)
  }
  if (missing.length) return { reason: 'Missing ' + missing.join(', '), available }
  return { inventory, available, updates }
}
