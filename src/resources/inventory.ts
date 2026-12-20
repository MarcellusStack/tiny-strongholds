export const limits = {
  Wood: 99, Stone: 99, 'Iron ore': 99, Grain: 99, Flax: 99,
  'Vegetable seeds': 99, 'Grain seeds': 99, 'Flax seeds': 99,
  Planks: 50, Flour: 50, 'Iron ingots': 50, Cloth: 50, Herbs: 50, 'Healing mixture': 20,
  Bread: 20, Fish: 20, Meat: 20, Vegetables: 20, 'Cooked meal': 20,
  'Cooked meat': 20, Stew: 20, Sword: 1, Bow: 1,
}

export const basicTools = ['Axe', 'Pickaxe', 'Fishing rod'] as const
export const upgrades = { 'Stone axe': 'Axe', 'Iron pickaxe': 'Pickaxe' } as const
export type Tool = typeof basicTools[number] | keyof typeof upgrades
export function isUpgrade(item: string): item is keyof typeof upgrades {
  return Object.hasOwn(upgrades, item)
}

export function baseTool(tool: Tool) {
  return isUpgrade(tool) ? upgrades[tool] : tool
}
export type Stack = { item: keyof typeof limits, count: number }
type Inventory = (Stack | null)[]

export function startingSupplies() {
  const inventory: Inventory = Array(12).fill(null)
  inventory[0] = { item: 'Bread', count: 6 }
  inventory[1] = { item: 'Wood', count: 8 }
  inventory[2] = { item: 'Stone', count: 4 }
  inventory[6] = { item: 'Vegetable seeds', count: 1 }
  inventory[7] = { item: 'Grain seeds', count: 1 }
  inventory[8] = { item: 'Flax seeds', count: 1 }
  return { inventory, gold: 0, toolBelt: [...basicTools] as Tool[] }
}

// Return the requested quantity that stayed in the source slot.
export function transfer(slots: Inventory, from: number, to: number, quantity: number) {
  const source = slots[from]
  const target = slots[to]
  if (!source || from === to || target === undefined || (target && target.item !== source.item) ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > source.count) return quantity

  const count = target?.count ?? 0
  const moved = Math.min(quantity, limits[source.item] - count)
  slots[to] = { item: source.item, count: count + moved }
  source.count -= moved
  if (!source.count) slots[from] = null
  return quantity - moved
}

export function collect(slots: Inventory, harvest: Stack) {
  const packed = [...slots]
  if (pack(packed, harvest) !== harvest.count) return false
  slots.splice(0, slots.length, ...packed)
  return true
}

export function pack(slots: Inventory, stack: Stack) {
  const source = slots.length
  slots.push({ ...stack })
  for (const empty of [false, true]) {
    for (const [index, slot] of slots.entries()) {
      if (!slots[source]) break
      if ((slot === null) === empty) transfer(slots, source, index, slots[source].count)
    }
  }
  return stack.count - (slots.pop()?.count ?? 0)
}

export function validStack(stack: unknown): stack is Stack {
  return !!stack && typeof stack === 'object' && 'item' in stack && 'count' in stack &&
    typeof stack.item === 'string' && Object.hasOwn(limits, stack.item) &&
    typeof stack.count === 'number' && Number.isSafeInteger(stack.count) && stack.count > 0
}

export function validSupplies({ inventory, gold }: { inventory?: unknown, gold?: unknown }) {
  return typeof gold === 'number' && Number.isSafeInteger(gold) && gold >= 0 &&
    validSlots(inventory, 12)
}

export function validSlots(inventory: unknown, capacity: number) {
  return Array.isArray(inventory) && inventory.length === capacity &&
    Array.from(inventory).every(stack => stack === null || (validStack(stack) && stack.count <= limits[stack.item]))
}
