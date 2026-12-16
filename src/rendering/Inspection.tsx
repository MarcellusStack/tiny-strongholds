import { createRoot } from 'react-dom/client'

export function mountInspection(host: HTMLElement, onClose: () => void) {
  const root = createRoot(host)
  function show(details?: string) {
    root.render(<>
      <output>{details ?? 'No tile selected'}</output>
      {details && <button onClick={onClose}>Close</button>}
    </>)
  }
  show()
  return { show, unmount: () => root.unmount() }
}
