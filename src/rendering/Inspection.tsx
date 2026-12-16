import { createRoot } from 'react-dom/client'
import type { worldTime } from '../core/clock'
import './Inspection.css'

export function mountInspection(host: HTMLElement, getTime: () => ReturnType<typeof worldTime>, onWait: () => void, onClose: () => void) {
  const root = createRoot(host)
  function show(details?: string) {
    const { day, turn, phase, remaining } = getTime()
    root.render(<>
      <div className="clock">
        <span role="status">
          Day {day} · Turn {turn} · {phase}<br />
          {remaining} {remaining === 1 ? 'turn' : 'turns'} to {phase === 'Night' ? 'dawn' : 'dusk'}
        </span>
        <button onClick={onWait}>Wait 1 turn</button>
      </div>
      <div className="selection">
        <output>{details ?? 'No tile selected'}</output>
        {details && <button onClick={onClose}>Close</button>}
      </div>
    </>)
  }
  show()
  return { show, unmount: () => root.unmount() }
}
