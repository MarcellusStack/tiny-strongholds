import type { Progress } from '../world'
import { collect, upgrades, type Stack } from './inventory'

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
  const inventory = [...progress.inventory]
  const toolBelt = [...progress.toolBelt]
  if (!knownRecipes(progress).includes(recipe)) return { reason: 'Undiscovered' }
  if (recipe === 'Iron pickaxe' && !Object.keys(progress.deposits ?? {}).length) {
    return { reason: 'Locked · Mine a deposit first' }
  }
  if (recipe === 'Stone axe' || recipe === 'Iron pickaxe') {
    const base = upgrades[recipe]
    if (!toolBelt.includes(base)) return { reason: toolBelt.includes(recipe) ? 'Equipped' : 'Requires ' + base }
    toolBelt[toolBelt.indexOf(base)] = recipe
  }

  const missing = []
  for (const { item, count } of recipes[recipe]) {
    let needed = count
    for (const [index, stack] of inventory.entries()) {
      if (!needed || stack?.item !== item) continue
      const used = Math.min(needed, stack.count)
      inventory[index] = used === stack.count ? null : { item, count: stack.count - used }
      needed -= used
    }
    if (needed) missing.push(needed + ' ' + item)
  }
  if (missing.length) return { reason: 'Missing ' + missing.join(', ') }
  if ((recipe === 'Healing mixture' || recipe === 'Stew') && !collect(inventory, { item: recipe, count: 1 })) {
    return { reason: 'Inventory full' }
  }
  return { inventory, toolBelt }
}
