import { useEffect, useRef, useState } from 'react'
import './App.css'
import Phaser from 'phaser'
import { KeepScene, type Loading } from './rendering/KeepScene'

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const [signals, setSignals] = useState(0)
  const [tile, setTile] = useState('')
  const [loading, setLoading] = useState<Loading>(0)

  useEffect(() => {
    let game: Phaser.Game | undefined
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
        scene: [new KeepScene(() => setSignals(count => count + 1), setLoading, setTile)],
      })
      gameRef.current = game
    })
    return () => {
      cancelAnimationFrame(frame)
      game?.destroy(true)
      gameRef.current = null
    }
  }, [])

  return (
    <main>
      <h1>Tiny Strongholds</h1>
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
        <p>Tap the keep to signal or any tile to inspect</p>
        <output>{tile || 'No tile selected'}</output>
        {' · '}
        <output>Signals sent: {signals}</output>
      </footer>
    </main>
  )
}
