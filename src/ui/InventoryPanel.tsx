import { processors, outputCapacity, type Station, knownRecipes, prepareCraft, recipes, type Recipe } from '../resources/crafting'
import { adjacency } from '../buildings/placement'
import { useEffect, useRef, useState } from 'react'
import { isUpgrade, limits, transfer } from '../resources/inventory'
import { effect, hungerState } from '../resources/survival'
import { drop, type initialTorch } from '../world'
import type { Adventure } from '../saves/autosave'
import wood from '../../assets/UI/Icons/UI_icon_resources_wood.png'
import stone from '../../assets/UI/Icons/UI_icon_resources_stone.png'
import wheat from '../../assets/UI/Icons/UI_icon_resources_wheat.png'

const icons: Partial<Record<keyof typeof limits, string>> = { Wood: wood, Stone: stone, Bread: wheat }

export function Inventory({ site, adventure, close, onDrop, onCraft, onConsume, torch, onToggleTorch }: {
  site?: Station
  onCraft: (recipe: Recipe, report: (reason?: string, strikes?: string) => void) => void
  torch: typeof initialTorch, onToggleTorch: () => void
  adventure: Adventure, close: () => void, onDrop: () => void, onConsume: (slot: number) => void
}) {
  const { inventory, gold, toolBelt, hunger, health } = adventure.progress
  const station = site?.name
  const output = site ? adjacency(adventure.world, site, site.name).output : 1
  const [crafting, setCrafting] = useState(!!station)
  const [from, setFrom] = useState(-1)
  const [quantity, setQuantity] = useState(0)
  const [message, setMessage] = useState(output > 1 ? 'Paired sawmills · 2 planks per turn.' : station ? 'Craft one item per turn.' : 'Choose a stack to inspect or move.')
  const source = inventory[from]
  const meal = source && effect(source.item, hunger)
  const [amounts, setAmounts] = useState<Partial<Record<Recipe, number>>>({})
  const [running, setRunning] = useState<Recipe>()
  const timer = useRef<number | undefined>(undefined)

  function stop() {
    clearTimeout(timer.current)
    timer.current = undefined
    setRunning(undefined)
    setMessage('Batch stopped. Completed items kept.')
  }

  useEffect(() => {
    const pause = () => {
      if (timer.current !== undefined) stop()
    }
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', pause)
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [])

  function craft(recipe: Recipe, amount: number) {
    let remaining = amount
    function next() {
      if (document.hidden) return stop()
      onCraft(recipe, (reason, strikes) => {
        if (!reason) remaining--
        if (reason || strikes || !remaining) {
          const made = amount - remaining
          timer.current = undefined
          setRunning(undefined)
          setMessage(reason ?? `Made ${made * output} × ${recipe} · ${made} turn${made === 1 ? '' : 's'}${strikes ? ' · ' + strikes : ''}`)
          return
        }
        setRunning(recipe)
        setMessage(`${recipe} · ${remaining} remaining`)
        timer.current = window.setTimeout(next, 800)
      })
    }
    next()
  }

  function choose(index: number) {
    const target = inventory[index]
    if (source && index !== from && (!target || target.item === source.item)) {
      const left = transfer(inventory, from, index, quantity)
      if (left < quantity) adventure.save()
      setMessage(left ? `Slot full. Kept ${left} in slot ${from + 1}.` : `Moved ${quantity} to slot ${index + 1}.`)
      setFrom(-1)
    } else {
      setFrom(index === from ? -1 : index)
      setQuantity(target?.count ?? 0)
      setMessage('Choose a stack to inspect or move.')
    }
  }

  return <>
    <div className="pack-heading">
      <div>
        <h2>{station ?? (crafting ? 'Crafting' : 'Inventory')}</h2>
        <p>{inventory.filter(Boolean).length}/{inventory.length} slots · Gold {gold}</p>
      </div>
      {!station && <button disabled={!!running} onClick={() => {
        setCrafting(!crafting)
        setFrom(-1)
        setMessage(crafting ? 'Choose a stack to inspect or move.' : 'Craft one item per turn.')
      }}>{crafting ? 'Back' : 'Crafting'}</button>}
      <button onClick={close}>Close</button>
    </div>
    <p><strong>Tool belt</strong> · {toolBelt.join(' · ') || 'Empty'}</p>
    {crafting ? <>
      <p role="status">{message}</p>
      {(station ? processors[station] : knownRecipes(adventure.progress)).map(recipe => {
        const { reason } = prepareCraft(adventure.progress, recipe, station, output)
        const amount = amounts[recipe] ?? 1
        return <div key={recipe} className="pack-detail">
          <div>
            <strong>{output > 1 && amount * output + ' × '}{recipe}</strong><br />
            <div>{recipes[recipe].map(({ item, count }) => count * amount + ' ' + item).join(' · ')}
              {' · '}{amount} turn{amount === 1 ? '' : 's'}</div>
            {station && <div>
              {recipes[recipe].map(({ item }) =>
                inventory.reduce((n, stack) => stack?.item === item ? n + stack.count : n, 0) + ' ' + item
              ).join(' · ')} available · Room for {outputCapacity(adventure.progress, station, amount, recipe, output)} {recipe}
            </div>}
            {reason && <p>{reason}</p>}
          </div>
          {!isUpgrade(recipe) && <select aria-label={recipe + ' quantity'} disabled={!!running}
            value={amount} onChange={event => setAmounts({ ...amounts, [recipe]: Number(event.target.value) })}>
            {Array.from({ length: limits[recipe] }, (_, i) => <option key={i}>{i + 1}</option>)}
          </select>}
          {running === recipe ? <button onClick={stop}>Stop</button> :
            <button aria-label={'Craft ' + recipe} disabled={!!reason || !!running}
              onClick={() => craft(recipe, amount)}>Craft</button>}
        </div>
      })}
    </> : <>
    <p>Health {health} · Hunger {hunger} · {hungerState(hunger)}</p>
    <div className="pack-heading">
      <button disabled={!torch.torchTurns} onClick={onToggleTorch}>
        {torch.torchLit ? 'Extinguish torch' : 'Light torch'}
      </button>
      <span>{torch.torchTurns} {torch.torchTurns === 1 ? 'turn' : 'turns'} left</span>
    </div>
    <div className="slots">
      {inventory.map((stack, index) => {
        const label = stack ? `${stack.item} × ${stack.count}` : 'Empty'
        const icon = stack && icons[stack.item]
        return <button key={index} aria-label={`Slot ${index + 1}: ${label}`}
          aria-pressed={from === index} disabled={!stack && !source} onClick={() => choose(index)}>
          {icon && <img src={icon} alt="" />}
          {stack ? label : index + 1}
        </button>
      })}
    </div>
    <div className="pack-detail" role="status">
      {source ? <>
        <span>{source.item} · {source.count}/{limits[source.item]}<br />Move or drop</span>
        <label>Quantity
          <select value={quantity} onChange={event => setQuantity(Number(event.target.value))}>
            {Array.from({ length: source.count }, (_, i) => <option key={i}>{i + 1}</option>)}
          </select>
        </label>
        <button onClick={() => {
          if (drop(adventure.progress, from, quantity)) {
            adventure.save()
            onDrop()
            setMessage(`Dropped ${quantity} ${source.item} on your tile.`)
          } else setMessage('Pile full. Kept the items in your pack.')
          setFrom(-1)
        }}>Drop</button>
      </> : message}
    </div>
    {source && meal && <div className="pack-detail">
      <span>
        {meal.food > 0 && <>+{meal.food} hunger<br /></>}
        {meal.healing && <>+{meal.healing} health<br /></>}
        {meal.perception && <>+1 Perception for {meal.perception} turns<br /></>}
        Costs 1 turn
      </span>
      <button onClick={() => {
        onConsume(from)
        const bonus = meal.perception ? ` · +1 Perception for ${meal.perception} turns`
          : meal.healing ? ` · Health ${adventure.progress.health}` : ''
        setMessage(`Used 1 ${source.item}${bonus} · 1 turn`)
        setFrom(-1)
      }}>{meal.food ? 'Eat' : 'Use'} 1 {source.item}</button>
    </div>}
    </>}
  </>
}
