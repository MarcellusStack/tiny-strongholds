import { useEffect, useRef, useState } from 'react'
import './App.css'
import Phaser from 'phaser'
import { KeepScene, type Loading } from './rendering/KeepScene'
import { worldTime } from './core/clock'
import { openAdventure, type Adventure, type SaveStatus, type WorldSummary } from './saves/autosave'

const seed = new URLSearchParams(location.search).get('seed')?.replace(/[\r\n]/g, '') || 'Hedgelands'
const worldId = new URLSearchParams(location.search).get('world') ?? ''

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const [signals, setSignals] = useState(0)
  const inspection = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState<Loading>(0)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saving')
  const dialog = useRef<HTMLDialogElement>(null)
  const [worlds, setWorlds] = useState<WorldSummary[] | null>()
  const adventure = useRef<Adventure | null>(null)

  async function showWorlds() {
    if (!adventure.current) return
    gameRef.current?.events.emit('cancelGesture')
    dialog.current?.showModal()
    try {
      setWorlds(await adventure.current.list())
    } catch {
      setWorlds(null)
    }
  }

  useEffect(() => {
    let game: Phaser.Game | undefined
    const observer = new ResizeObserver(() => {
      if (game?.scale.getParentBounds()) game.scale.refresh()
    })
    let disposed = false
    const frame = requestAnimationFrame(async () => {
      try {
        const session = await openAdventure(seed, worldId, setSaveStatus)
        if (disposed) return session.close()
        adventure.current = session
      } catch {
        setSaveStatus(null)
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
          <button disabled={saveStatus !== null || loading !== null} onClick={showWorlds}>Worlds</button>
          <output>Signals sent: {signals}</output>
        </div>
        <dialog ref={dialog} aria-label="Worlds" onKeyDown={event => event.stopPropagation()} onClose={() => setWorlds(undefined)}>
          <div className="world-controls">
            <h2>Worlds</h2>
            <button onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <div className="world-list">
            {worlds?.map(({ seed: name, id, elapsed, player }) => {
              const { day, turn } = worldTime(elapsed)
              const current = name === seed && id === worldId
              const query = new URLSearchParams({ seed: name, world: id })
              return <a key={query.toString()} href={current ? undefined : '?' + query} aria-current={current || undefined}>
                <strong>{name}</strong> · {id ? '#' + id.slice(-6) : 'Original'}{current && ' · Current'}
                <br />Day {day} · Turn {turn} · ({player.col}, {player.row})
              </a>
            }) ?? <p role="status">{worlds === null ? 'Could not list worlds. Close and try again.' : 'Loading worlds…'}</p>}
          </div>
        </dialog>
      </header>
      <div className="game">
        <div ref={host} className="canvas-host" />
        {(saveStatus === 'failed' || saveStatus === 'conflict') && <div className="save-error" role="alert">
          {saveStatus === 'conflict'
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
