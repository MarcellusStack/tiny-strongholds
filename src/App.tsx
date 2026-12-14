import { useEffect, useRef, useState } from 'react'
import './App.css'
import Phaser from 'phaser'
import { KeepScene, type Loading } from './rendering/KeepScene'
import { generateWorld } from './world'

const seed = new URLSearchParams(location.search).get('seed')?.replace(/[\r\n]/g, '') || 'Hedgelands'

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const [signals, setSignals] = useState(0)
  const inspection = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState<Loading>(0)

  useEffect(() => {
    let game: Phaser.Game | undefined
    const observer = new ResizeObserver(() => {
      if (game?.scale.getParentBounds()) game.scale.refresh()
    })
    const frame = requestAnimationFrame(() => {
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host.current!,
        width: 768,
        height: 480,
        pixelArt: true,
        input: { activePointers: 2 },
        backgroundColor: '#22232a',
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        scene: [new KeepScene(generateWorld(seed), () => setSignals(count => count + 1), setLoading, inspection.current!)],
      })
      gameRef.current = game
      observer.observe(host.current!)
    })
    return () => {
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
          <button>Start</button>
        </form>
        <output>Signals sent: {signals}</output>
      </header>
      <div className="game">
        <div ref={host} className="canvas-host" />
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
        <p>Tap the keep to signal, gold tiles to walk, or any tile to inspect.</p>
        <div className="inspection" ref={inspection} />
      </footer>
    </main>
  )
}
