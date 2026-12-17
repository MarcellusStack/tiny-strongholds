import { expect, test } from 'vitest'
import { newProgress } from '../src/world'
import { transfer } from '../src/resources/inventory'

test('a full pack merges what fits and keeps the overflow in the source', () => {
  const { inventory, gold } = newProgress()
  expect(gold).toBe(0)
  expect(inventory).toHaveLength(12)
  for (let i = 3; i < 12; i++) inventory[i] = { item: 'Bread', count: 18 }
  expect(transfer(inventory, 0, 3, 6)).toBe(4)
  expect(inventory[0]).toEqual({ item: 'Bread', count: 4 })
  expect(inventory[3]).toEqual({ item: 'Bread', count: 20 })
  expect(transfer(inventory, 0, 3, 4)).toBe(4)
  expect(inventory[0].count).toBe(4)
})
