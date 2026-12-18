import type { Stack } from './inventory'

export const initialVitals = { health: 100, hunger: 100, perceptionTurns: 0 }

export function hungerState(hunger: number) {
  if (hunger > 75) return 'Well fed'
  if (hunger > 25) return 'Normal'
  return hunger ? 'Hungry' : 'Starving'
}

export function effect(item: Stack['item'], hunger: number) {
  const healing = hunger > 75 ? 12 : hunger > 25 ? 10 : 5
  switch (item) {
    case 'Vegetables': return { food: 10 }
    case 'Fish': return { food: 15 }
    case 'Bread': return { food: 25 }
    case 'Cooked meat': return { food: 35, healing }
    case 'Cooked meal':
    case 'Stew': return { food: 50, perception: 10 }
    case 'Herbs': return { food: 0, healing }
  }
}

export function advanceVitals(progress: typeof initialVitals & { elapsed: number }, meal?: ReturnType<typeof effect>) {
  if (!progress.hunger && !meal?.food) progress.health = Math.max(0, progress.health - 1)
  const loss = progress.elapsed % 2 === 0 && progress.hunger ? 1 : 0
  progress.hunger = Math.min(100, progress.hunger - loss + (meal?.food ?? 0))
  progress.health = Math.min(100, progress.health + (meal?.healing ?? 0))
  progress.perceptionTurns = meal?.perception ?? Math.max(0, progress.perceptionTurns - 1)
}
