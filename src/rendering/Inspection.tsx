import { createRef } from 'react'
import { createRoot } from 'react-dom/client'
import type { worldTime } from '../core/clock'
import type { Stack } from '../resources/inventory'
import { hutRefund } from '../buildings/placement'
import { ManualHarvest, type Harvest } from './ManualHarvest'
import './Inspection.css'

export function mountInspection(host: HTMLElement, getTime: () => ReturnType<typeof worldTime>,
  onWait: () => void, onClose: () => void, toggleMap: () => void, toggleMarker: () => void,
  travel: (fast: boolean) => void, stop: () => void, startBuild: (kind: 'Keep' | 'Hut') => void) {
  const root = createRoot(host)
  const warning = createRef<HTMLDialogElement>()
  function show(details?: string, options: {
    map?: boolean
    marked?: boolean
    traveling?: boolean
    harvest?: Harvest
    loot?: { pile: Stack[], take: (item?: Stack['item']) => void }
    placement?: { keep: boolean, confirm?: (name?: string) => void }
    hut?: { dismantle?: () => void }
  } = {}) {
    const { map, marked, traveling, harvest, loot, placement, hut } = options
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
      <div className="selection">
        {!map && !traveling && !details && <div className="build">
          <button onClick={() => startBuild('Hut')}>Build hut</button>
          <button onClick={() => startBuild('Keep')}>Found keep</button>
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
          {hut && <>
            <button disabled={!hut.dismantle} onClick={() => warning.current?.showModal()}>Dismantle</button>
            <dialog ref={warning} aria-label="Dismantle hut" aria-describedby="refund">
              <div id="refund">Dismantle this hut for 1 turn? Recover {hutRefund.map(s => s.count + ' ' + s.item).join(' and ')}. Excess stays on the tile.</div>
              <button onClick={() => warning.current?.close()}>Cancel</button>
              <button onClick={() => {
                warning.current?.close()
                hut.dismantle?.()
              }}>Confirm</button>
            </dialog>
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
