import { useEffect, useRef, useState } from 'react'
import './App.css'
import Phaser from 'phaser'
import { KeepScene, type Loading } from './rendering/KeepScene'
import type { Station } from './resources/crafting'
import { Inventory } from './ui/InventoryPanel'
import { initialTorch } from './world'
import { hungerState, initialVitals } from './resources/survival'
import { Worlds } from './saves/Worlds'
import { openAdventure, SaveConflict, type Adventure, type SaveStatus } from './saves/autosave'

const seed = new URLSearchParams(location.search).get('seed')?.replace(/[\r\n]/g, '') || 'Hedgelands'
const worldId = new URLSearchParams(location.search).get('world') ?? ''

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const [signals, setSignals] = useState(0)
  const [vitals, setVitals] = useState<Parameters<KeepScene['reportVitals']>[0]>({ ...initialVitals, ...initialTorch })
  const inspection = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState<Loading>(0)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saving')
  const dialog = useRef<HTMLDialogElement>(null)
  const [panel, setPanel] = useState<{ name: 'Worlds' | 'Inventory', session: Adventure, station?: Station }>()
  const adventure = useRef<Adventure | null>(null)

  function showPanel(name: 'Worlds' | 'Inventory', station?: Station) {
    if (!adventure.current) return
    gameRef.current?.events.emit('cancelGesture')
    dialog.current?.showModal()
    setPanel({ name, station, session: adventure.current })
  }

  useEffect(() => {
    let game: Phaser.Game | undefined
    const observer = new ResizeObserver(() => {
      if (game?.scale.getParentBounds()) game.scale.refresh()
      // Taller tile actions can shift the canvas without changing its size.
      else game?.scale.updateBounds()
    })
    let disposed = false
    const frame = requestAnimationFrame(async () => {
      try {
        const session = await openAdventure(seed, worldId, setSaveStatus)
        if (disposed) return session.close()
        adventure.current = session
      } catch (error) {
        setSaveStatus(null)
        const detail = error instanceof SaveConflict ? error.message : 'Check browser storage and retry.'
        setLoading({ missing: [`local save. Original save kept. ${detail}`], retry: () => location.reload() })
        return
      }
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host.current!,
        width: 768,
        height: 480,
        pixelArt: true,
        input: { activePointers: 2 },
        backgroundColor: '#22232a',
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        scene: [new KeepScene(adventure.current, () => setSignals(count => count + 1), setLoading, inspection.current!, setVitals)],
      })
      game.events.on('operate', (station: Station) => showPanel('Inventory', station))
      gameRef.current = game
      observer.observe(host.current!)
      observer.observe(inspection.current!)
    })
    return () => {
      disposed = true
      adventure.current?.close()
      adventure.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      game?.events.off('operate')
      game?.destroy(true)
      gameRef.current = null
    }
  }, [])

  // Crafting or eating can end in defeat with the inventory open.
  const defeated = !vitals.health
  useEffect(() => {
    if (defeated) dialog.current?.close()
  }, [defeated])

  const saveError = (saveStatus === 'failed' || saveStatus === 'conflict') && <div className="save-error" role="alert">
    {saveStatus === 'conflict'
      ? <>Saved elsewhere. <button onClick={() => location.reload()}>Load latest</button></>
      : <>Autosave failed. <button onClick={() => adventure.current?.save()}>Retry save</button></>}
  </div>

  return (
    <main>
      <header>
        <h1>Tiny Strongholds</h1>
        <form onSubmit={event => {
          event.preventDefault()
          if (saveStatus !== null) return
          const seed = new FormData(event.currentTarget).get('seed') as string
          const world = crypto.getRandomValues(new Uint32Array(4)).join('-')
          location.search = new URLSearchParams({ seed, world }).toString()
        }}>
          <label htmlFor="seed">Seed</label>
          <input id="seed" name="seed" defaultValue={seed} required autoComplete="off" />
          <button disabled={saveStatus !== null}>Start</button>
        </form>
        <div className="world-controls">
          <button disabled={saveStatus !== null || loading !== null} onClick={() => showPanel('Worlds')}>Worlds</button>
          <button disabled={loading !== null || defeated} onClick={() => showPanel('Inventory')}>Inventory</button>
          <output>Signals sent: {signals}</output>
        </div>
        <dialog ref={dialog} aria-label={panel?.name} onKeyDown={event => event.stopPropagation()} onClose={() => setPanel(undefined)}>
          {panel?.name === 'Inventory' && <Inventory site={panel.station} adventure={panel.session} close={() => dialog.current?.close()}
            torch={vitals} onToggleTorch={() => gameRef.current?.events.emit('toggleTorch')}
            onCraft={(recipe, report) => gameRef.current?.events.emit('craft', recipe, report, panel.station)}
            onConsume={slot => gameRef.current?.events.emit('consume', slot)}
            onDrop={() => gameRef.current?.events.emit('lootChanged')} />}
          {panel?.name === 'Worlds' && <Worlds adventure={panel.session} worldId={worldId} close={() => dialog.current?.close()} />}
          {saveError}
        </dialog>
      </header>
      <div className="game">
        <div ref={host} className="canvas-host" />
        {loading === null && <div className="vitals">
          Health {vitals.health} · Hunger {vitals.hunger} · {hungerState(vitals.hunger)}
          {vitals.perceptionTurns > 0 && <div>Perception +1 · {vitals.perceptionTurns} turns</div>}
          {vitals.strikes && <div className="strikes" role="status">{vitals.strikes}</div>}
          {vitals.torchLit && <div>Torch · {vitals.torchTurns} {vitals.torchTurns === 1 ? 'turn' : 'turns'}</div>}
        </div>}
        {loading === null && defeated && <div className="defeat" role="alert">
          <strong>Defeated</strong>
          <span>Open Worlds to restore a manual save or press Start for a new adventure.</span>
        </div>}
        {!panel && saveError}
        {loading !== null && (
          <div className="loading" role="status">
            {typeof loading === 'number' ? (
              <>
                Loading {Math.round(loading * 100)}%
                <progress value={loading} aria-label="Artwork" />
              </>
            ) : (
              <>
                Could not load {loading.missing.join(', ')}
                <button onClick={loading.retry}>Retry</button>
              </>
            )}
          </div>
        )}
      </div>
      <footer style={{ visibility: loading === null && !defeated ? 'visible' : 'hidden' }}>
        <div className="camera-controls">
          <button aria-label="Zoom out" onClick={() => gameRef.current?.events.emit('mapZoom', 0.5)}>−</button>
          <button onClick={() => gameRef.current?.events.emit('mapCenter')}>Recenter</button>
          <button aria-label="Zoom in" onClick={() => gameRef.current?.events.emit('mapZoom', 2)}>+</button>
        </div>
        <p>Tap the keep<span> to signal or gold tiles to walk. Hold to inspect</span>.</p>
        <div className="inspection" ref={inspection} />
      </footer>
    </main>
  )
}
