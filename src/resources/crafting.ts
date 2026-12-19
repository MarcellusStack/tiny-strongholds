import type { Progress } from '../world'
import { collect, isUpgrade, upgrades, type Stack } from './inventory'

export const recipes = {
  'Healing mixture': [{ item: 'Herbs', count: 2 }],
  Stew: [{ item: 'Fish', count: 1 }, { item: 'Herbs', count: 1 }],
  'Stone axe': [{ item: 'Wood', count: 2 }, { item: 'Stone', count: 3 }],
  'Iron pickaxe': [{ item: 'Wood', count: 2 }, { item: 'Iron ore', count: 3 }],
} satisfies Record<string, Stack[]>

export type Recipe = keyof typeof recipes

export function knownRecipes(progress: Progress) {
  return (Object.keys(recipes) as Recipe[]).filter(recipe =>
    recipe !== 'Stew' || Object.keys(progress.harvestedAt ?? {}).length > 0)
}

export function prepareCraft(progress: Progress, recipe: Recipe) {
  const toolBelt = [...progress.toolBelt]
  if (!knownRecipes(progress).includes(recipe)) return { reason: 'Undiscovered' }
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
  if (!isUpgrade(recipe) && !collect(inventory, { item: recipe, count: 1 })) {
    return { reason: 'Inventory full' }
  }
  return { inventory, toolBelt }
}

export function pay(progress: Progress, cost: Stack[], stores: Progress['inventory'][] = []) {
  const inventory = [...progress.inventory]
  // Empty small stacks first so the result can fit in a full pack.
  const slots = [...inventory.entries()].sort(([, a], [, b]) => (a?.count ?? 0) - (b?.count ?? 0))
  for (const store of stores) {
    for (const stack of store) slots.push([inventory.push(stack) - 1, stack])
  }
  const available = cost.map(({ item }) => inventory.reduce((n, s) => n + (s?.item === item ? s.count : 0), 0))
  const missing = []
  for (const { item, count } of cost) {
    let needed = count
    for (const [index, stack] of slots) {
      if (!needed || stack?.item !== item) continue
      const used = Math.min(needed, stack.count)
      inventory[index] = used === stack.count ? null : { item, count: stack.count - used }
      needed -= used
    }
    if (needed) missing.push(needed + ' ' + item)
  }
  if (missing.length) return { reason: 'Missing ' + missing.join(', '), available }
  const stored = inventory.splice(progress.inventory.length)
  return { inventory, available, stored }
}
