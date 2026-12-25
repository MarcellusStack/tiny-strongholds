import { createRef } from 'react'
import { createRoot } from 'react-dom/client'
import { restOptions, type RestDuration, type worldTime } from '../core/clock'
import { processors, type Processor } from '../resources/crafting'
import type { Stack } from '../resources/inventory'
import { crops, type Crop, type planUpgrade, capacities, isStorage, type Building, type Storage } from '../buildings/placement'
import { ManualHarvest, type Harvest } from './ManualHarvest'
import './Inspection.css'

export function mountInspection(host: HTMLElement, getTime: () => ReturnType<typeof worldTime>,
  onWait: () => void, onClose: () => void, toggleMap: () => void, toggleMarker: () => void,
  travel: (fast: boolean) => void, stop: () => void, startBuild: (kind: Building) => void) {
  const root = createRoot(host)
  const warning = createRef<HTMLDialogElement>()
  const preview = createRef<HTMLDialogElement>()
  const processing = createRef<HTMLDialogElement>()
  function show(details?: string, options: {
    map?: boolean
    marked?: boolean
    traveling?: boolean
    attack?: () => void
    gate?: { closed: boolean, toggle: () => void }
    upgrade?: NonNullable<ReturnType<typeof planUpgrade>> & { confirm: () => void }
    operate?: () => void
    plant?: (crop: Crop) => void
    harvest?: Harvest
    loot?: { pile: Stack[], take: (item?: Stack['item']) => void }
    placement?: { keep: boolean, confirm?: (name?: string) => void }
    bed?: { setHome?: () => void, rest?: (duration: RestDuration) => void }
    dismantle?: { label: string, materials: Stack[], stored?: boolean, crop?: Crop, confirm?: () => void }
    storage?: {
      Deposit: (Stack | null)[]
      Withdraw: (Stack | null)[]
      move: (action: 'Deposit' | 'Withdraw', slot: number, count: number) => void
    }
  } = {}) {
    const { map, marked, traveling, harvest, loot, placement, dismantle, storage, upgrade } = options
    const { day, turn, phase, remaining } = getTime()
    root.render(<>
      <div className={traveling ? 'clock traveling' : 'clock'}>
        {map ? <strong>World map</strong> : <span role="status">
          Day {day} · Turn {turn} · {phase}<br />
          {remaining} {remaining === 1 ? 'turn' : 'turns'} to {phase === 'Night' ? 'dawn' : 'dusk'}
        </span>}
        {traveling && <button onClick={stop}>Stop</button>}
        {!placement && !map && !traveling && <button aria-label="Wait 1 turn" title="Wait 1 turn" onClick={onWait}>Wait</button>}
        {map && marked !== undefined && <button onClick={toggleMarker}>{marked ? 'Remove marker' : 'Add marker'}</button>}
        {!placement && !traveling && <button aria-label={map ? 'Back' : 'World map'} onClick={toggleMap}>{map ? 'Back' : 'Map'}</button>}
      </div>
      <div className={options.bed || options.plant || harvest?.action === 'harvest' ? 'selection rest' : 'selection'}>
        {!map && !traveling && !details && <div className="build">
          <button onClick={() => startBuild('Hut')}>Build hut</button>
          <button onClick={() => startBuild('Bed')}>Build bed</button>
          <button onClick={() => startBuild('Keep')}>Found keep</button>
          <button onClick={() => warning.current?.showModal()}>Storage</button>
          <button onClick={() => startBuild('Field')}>Build field</button>
          <button onClick={() => processing.current?.showModal()}>Processing</button>
          <button onClick={() => startBuild('Road')}>Dirt road</button>
          <button onClick={() => startBuild('Bridge')}>Build bridge</button>
          <button onClick={() => startBuild('Wall')}>Build wall</button>
          <button onClick={() => startBuild('Gate')}>Build gate</button>
          <button aria-label="Build watchtower" onClick={() => startBuild('Watchtower')}>Tower</button>
          <button onClick={() => startBuild('Tree')}>Plant tree</button>
          {[{ ref: processing, label: 'Build processor', choices: Object.keys(processors) as Processor[] },
            { ref: warning, label: 'Build storage', choices: Object.keys(capacities) as Storage[] }
          ].map(({ ref, label, choices }) => <dialog key={label} ref={ref} aria-label={label}>
            {choices.map(name =>
              <button key={name} onClick={() => {
                ref.current?.close()
                startBuild(name)
              }}>{name}{isStorage(name) && ' · ' + capacities[name] + ' slots'}</button>)}
            <button onClick={() => ref.current?.close()}>Cancel</button>
          </dialog>)}
        </div>}
        <output>{details ?? (map ? 'Select a discovered tile to mark it.' : 'No tile selected')}</output>
        {placement && <div className="routes">
          {placement.keep ? <>
            <button disabled={!placement.confirm} onClick={() => warning.current?.showModal()}>Name keep</button>
            <dialog ref={warning} aria-label="Found a stronghold">
              <form onSubmit={event => {
                event.preventDefault()
                placement.confirm?.(event.currentTarget.stronghold.value)
              }}>
                <label>Stronghold name<input name="stronghold" required pattern=".*\S.*" maxLength={32} enterKeyHint="done" /></label>
                <div>
                  <button type="button" onClick={() => warning.current?.close()}>Back</button>
                  <button>Found</button>
                </div>
              </form>
            </dialog>
          </> : <button disabled={!placement.confirm} onClick={() => placement.confirm?.()}>Confirm</button>}
          <button onClick={onClose}>Cancel</button>
        </div>}
        {map && marked !== undefined && <>
          <div className="routes">
            <button onClick={() => travel(false)}>Travel</button>
            <button onClick={() => warning.current?.showModal()}>Fast travel</button>
          </div>
          <dialog ref={warning} aria-label="Fast travel" aria-describedby="travel-risk">
            <div id="travel-risk">Several turns may pass before you can react. Start fast travel?</div>
            <button onClick={() => warning.current?.close()}>Cancel</button>
            <button onClick={() => {
              warning.current?.close()
              travel(true)
            }}>Confirm</button>
          </dialog>
        </>}
        {!placement && !map && !traveling && details && <div className="routes">
          {options.attack && <button onClick={options.attack}>Attack · 1 turn</button>}
          {options.gate && <button onClick={options.gate.toggle}>{options.gate.closed ? 'Open' : 'Close'} gate · 1 turn</button>}
          {upgrade && <>
            <button className="upgrade" onClick={() => preview.current?.showModal()}>Upgrade</button>
            <dialog ref={preview} aria-label="Building upgrade">
              <strong>{upgrade.label} · Level {upgrade.level} · {upgrade.benefit}</strong>
              Materials · {upgrade.cost.map(({ item, count }, i) =>
                item + ' ' + upgrade.payment.available[i] + '/' + count).join(', ')}<br />
              Recipe · {upgrade.recipe}<br />
              Construction · {upgrade.rank}<br />
              Keep · {upgrade.required}
              {upgrade.locks.map(reason => <div key={reason}>{reason}</div>)}
              <button onClick={() => preview.current?.close()}>Cancel</button>
              <button disabled={!!upgrade.locks.length} onClick={() => {
                preview.current?.close()
                upgrade.confirm()
              }}>Upgrade for 1 turn</button>
            </dialog>
          </>}
          {options.operate && <button onClick={options.operate}>Operate</button>}
          {options.plant && (Object.keys(crops) as Crop[]).map(item =>
            <button key={item} onClick={() => options.plant?.(item)}>Plant {item}</button>)}
          {options.bed && <>
            {options.bed.setHome && <button className="home-bed" onClick={options.bed.setHome}>Set home bed</button>}
            {restOptions.map(duration =>
              <button key={duration} disabled={!options.bed?.rest} onClick={() => options.bed?.rest?.(duration)}>
                {duration === 'sunrise' ? 'Until sunrise' : duration + ' turns'}
              </button>)}
          </>}
          {dismantle && <>
            <button disabled={!dismantle.confirm} onClick={() => warning.current?.showModal()}>Dismantle</button>
            <dialog ref={warning} aria-label={'Dismantle ' + dismantle.label} aria-describedby="refund">
              <div id="refund">
                Dismantle {dismantle.label} for 1 turn?{' '}
                {dismantle.materials.length ? 'Recover ' + dismantle.materials.map(s => s.count + ' ' + s.item).join(' and ') + '. ' : 'No materials to recover. '}
                {dismantle.crop && 'The crop will be lost. '}
                {dismantle.stored && 'Stored items return to your inventory. '}
                Excess stays on the tile.
              </div>
              <button onClick={() => warning.current?.close()}>Cancel</button>
              <button onClick={() => {
                warning.current?.close()
                dismantle.confirm?.()
              }}>Confirm</button>
            </dialog>
          </>}
          {storage && <>
            <strong>Free transfers</strong>
            {(['Withdraw', 'Deposit'] as const).map(action => storage[action].map((stack, index) =>
              stack && (stack.count === 1 ? [1] : [stack.count, 1]).map(count =>
                <button key={action + index + '-' + count} onClick={() => storage.move(action, index, count)}>
                  {action} {count} {stack.item}
                </button>)))}
          </>}
          {loot && <>
            <strong>Loot · 1 turn</strong>
            <button onClick={() => loot.take()}>Take All</button>
            {loot.pile.map(({ item, count }) =>
              <button key={item} onClick={() => loot.take(item)}>Take 1 {item} ({count})</button>)}
          </>}
          {harvest && <button onClick={() => harvest.run()}>Quick {harvest.action} · 1 turn</button>}
          {harvest && harvest.action !== 'forage' && <ManualHarvest {...harvest} />}
          <button onClick={onClose}>Close</button>
        </div>}
      </div>
    </>)
  }
  show()
  return { show, unmount: () => root.unmount() }
}
