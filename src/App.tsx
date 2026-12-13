import { useEffect, useRef, useState } from 'react'
import './App.css'
import Phaser from 'phaser'
import { KeepScene, type Loading } from './rendering/KeepScene'

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const [signals, setSignals] = useState(0)
  const [loading, setLoading] = useState<Loading>(0)

  useEffect(() => {
    let game: Phaser.Game | undefined
    const frame = requestAnimationFrame(() => {
      game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host.current!,
        width: 256,
        height: 160,
        pixelArt: true,
        input: { activePointers: 2 },
        backgroundColor: '#22232a',
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        scene: [new KeepScene(() => setSignals(count => count + 1), setLoading)],
      })
    })
    return () => {
      cancelAnimationFrame(frame)
      game?.destroy(true)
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
      {loading === null && (
        <>
          <p>Tap the keep to send a signal</p>
          <output>Signals sent: {signals}</output>
        </>
      )}
    </main>
  )
}
