import { createRoot } from 'react-dom/client'
import type { worldTime } from '../core/clock'
import './Inspection.css'

export function mountInspection(host: HTMLElement, getTime: () => ReturnType<typeof worldTime>, onWait: () => void, onClose: () => void) {
  const root = createRoot(host)
  function show(details?: string) {
    const { day, turn, phase } = getTime()
    root.render(<>
      <div className="clock">
        <span role="status">Day {day} · Turn {turn} · {phase}</span>
        <button onClick={() => { onWait(); show(details) }}>Wait 1 turn</button>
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
