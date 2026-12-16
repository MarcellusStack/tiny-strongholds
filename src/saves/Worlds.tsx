import { useEffect, useRef, useState } from 'react'
import { worldTime } from '../core/clock'
import { type Adventure, type Save, SaveConflict } from './autosave'
import { downloadSave, readSave } from './file'

function worldLabel(id: string) {
  return id ? '#' + id.slice(-6) : 'Original'
}

function time(elapsed: number) {
  const { day, turn } = worldTime(elapsed)
  return `Day ${day} · Turn ${turn}`
}

export function Worlds({ adventure, worldId, close }: { adventure: Adventure, worldId: string, close: () => void }) {
  const [list, setList] = useState<Awaited<ReturnType<Adventure['list']>>>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmation, setConfirmation] = useState<{ message: string, accept: () => void }>()
  const input = useRef<HTMLInputElement>(null)
  const { seed } = adventure.progress
  const manual = list?.manual

  useEffect(() => {
    adventure.list().then(setList, () => setError('Could not list worlds. Close and try again.'))
  }, [adventure])

  async function write(action: () => Promise<void>) {
    setConfirmation(undefined)
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (reason) {
      setError(reason instanceof SaveConflict ? reason.message : 'Could not save. Check browser storage and try again.')
    } finally {
      setBusy(false)
    }
  }

  function snapshot() {
    if (!list) return
    const accept = () => write(async () => {
      setList({ ...list, manual: await adventure.saveManual(manual?.revision ?? 0) })
    })
    if (manual) setConfirmation({ message: `Replace manual save from ${time(manual.elapsed)}?`, accept })
    else void accept()
  }

  function restore(id: string, save: Save) {
    const previous = list?.worlds.find(world => world.seed === save.seed && world.id === id)
    const accept = () => write(async () => {
      await adventure.restore(id, save, previous?.revision ?? 0)
      location.search = new URLSearchParams({ seed: save.seed, world: id }).toString()
    })
    if (previous) setConfirmation({
      message: `Replace progress for ${save.seed} · ${worldLabel(id)} from ${time(previous.elapsed)} with ${time(save.elapsed)}?`,
      accept,
    })
    else void accept()
  }

  async function importFile(file: File) {
    setBusy(true)
    setError('')
    try {
      if (file.size > 2 ** 20) throw new Error('Save file exceeds 1 MiB.')
      const { id, save } = readSave(await file.text())
      setBusy(false)
      restore(id, save)
    } catch (reason) {
      setBusy(false)
      setError(reason instanceof Error ? reason.message : 'Could not read file.')
    }
  }

  return <>
    <div className="world-controls">
      <h2>Worlds</h2>
      <button disabled={busy} onClick={close}>Close</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {confirmation ? <>
      <p role="alert">{confirmation.message}</p>
      <div className="world-controls">
        <button onClick={() => setConfirmation(undefined)}>Cancel</button>
        <button onClick={confirmation.accept}>Replace</button>
      </div>
    </> : list ? <div className="world-list" inert={busy}>
      <div className="save-actions">
        <button onClick={snapshot}>Save manually</button>
        <button onClick={() => input.current?.click()}>Import file</button>
        <input hidden ref={input} type="file" accept=".json,application/json" onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void importFile(file)
        }} />
        {manual && <>
          <p role="status">Manual save · {time(manual.elapsed)}</p>
          <button onClick={() => downloadSave(worldId, manual)}>Export</button>
          <button onClick={() => restore(worldId, manual)}>Restore</button>
        </>}
      </div>
      {list.worlds.map(({ seed: name, id, elapsed, player }) => {
        const current = name === seed && id === worldId
        const query = new URLSearchParams({ seed: name, world: id })
        return <a key={query.toString()} href={current ? undefined : '?' + query} aria-current={current || undefined}>
          <strong>{name}</strong> · {worldLabel(id)}{current && ' · Current'}
          <br />{time(elapsed)} · ({player.col}, {player.row})
        </a>
      })}
    </div> : !error && <p role="status">Loading worlds…</p>}
  </>
}
