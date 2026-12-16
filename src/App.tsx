import { useEffect, useRef, useState } from 'react'
import './App.css'
import Phaser from 'phaser'
import { KeepScene, type Loading } from './rendering/KeepScene'
import { openAdventure, type Adventure } from './saves/autosave'

const seed = new URLSearchParams(location.search).get('seed')?.replace(/[\r\n]/g, '') || 'Hedgelands'
const worldId = new URLSearchParams(location.search).get('world') ?? ''
const nextWorldId = crypto.getRandomValues(new Uint32Array(4)).join('-')

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const [signals, setSignals] = useState(0)
  const inspection = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState<Loading>(0)
  const [saveError, setSaveError] = useState<'failed' | 'conflict' | null>(null)
  const adventure = useRef<Adventure | null>(null)

  useEffect(() => {
    let game: Phaser.Game | undefined
    const observer = new ResizeObserver(() => {
      if (game?.scale.getParentBounds()) game.scale.refresh()
    })
    let disposed = false
    const frame = requestAnimationFrame(async () => {
      try {
        const session = await openAdventure(seed, worldId, setSaveError)
        if (disposed) return session.close()
        adventure.current = session
      } catch {
        setLoading({ missing: ['local save'], retry: () => location.reload() })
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
        scene: [new KeepScene(adventure.current, () => setSignals(count => count + 1), setLoading, inspection.current!)],
      })
      gameRef.current = game
      observer.observe(host.current!)
    })
    return () => {
      disposed = true
      adventure.current?.close()
      adventure.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      game?.destroy(true)
      gameRef.current = null
    }
  }, [])

  return (
    <main>
      <header>
        <h1>Tiny Strongholds</h1>
        <form>
          <label htmlFor="seed">Seed</label>
          <input id="seed" name="seed" defaultValue={seed} required autoComplete="off" />
          <button name="world" value={nextWorldId}>Start</button>
        </form>
        <output>Signals sent: {signals}</output>
      </header>
      <div className="game">
        <div ref={host} className="canvas-host" />
        {saveError && <div className="save-error" role="alert">
          {saveError === 'conflict'
            ? <>Saved elsewhere. <button onClick={() => location.reload()}>Load latest</button></>
            : <>Autosave failed. <button onClick={() => adventure.current?.save()}>Retry save</button></>}
        </div>}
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
      <footer style={{ visibility: loading === null ? 'visible' : 'hidden' }}>
        <div className="camera-controls">
          <button aria-label="Zoom out" onClick={() => gameRef.current?.events.emit('mapZoom', 0.5)}>−</button>
          <button onClick={() => gameRef.current?.events.emit('mapCenter')}>Recenter</button>
          <button aria-label="Zoom in" onClick={() => gameRef.current?.events.emit('mapZoom', 2)}>+</button>
        </div>
        <p>Tap the keep to signal or gold tiles to walk. Hold to inspect.</p>
        <div className="inspection" ref={inspection} />
      </footer>
    </main>
  )
}
