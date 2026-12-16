import { createRoot } from 'react-dom/client'
import type { worldTime } from '../core/clock'
import './Inspection.css'

export function mountInspection(host: HTMLElement, getTime: () => ReturnType<typeof worldTime>,
  onWait: () => void, onClose: () => void, toggleMap: () => void, toggleMarker: () => void) {
  const root = createRoot(host)
  function show(details?: string, map = false, marked?: boolean) {
    const { day, turn, phase, remaining } = getTime()
    root.render(<>
      <div className="clock">
        {map ? <strong>World map</strong> : <span role="status">
          Day {day} · Turn {turn} · {phase}<br />
          {remaining} {remaining === 1 ? 'turn' : 'turns'} to {phase === 'Night' ? 'dawn' : 'dusk'}
        </span>}
        {!map && <button aria-label="Wait 1 turn" title="Wait 1 turn" onClick={onWait}>Wait</button>}
        {map && marked !== undefined && <button onClick={toggleMarker}>{marked ? 'Remove marker' : 'Add marker'}</button>}
        <button aria-label={map ? 'Back' : 'World map'} onClick={toggleMap}>{map ? 'Back' : 'Map'}</button>
      </div>
      <div className="selection">
        <output>{details ?? (map ? 'Select a discovered tile to mark it.' : 'No tile selected')}</output>
        {!map && details && <button onClick={onClose}>Close</button>}
      </div>
    </>)
  }
  show()
  return { show, unmount: () => root.unmount() }
}
