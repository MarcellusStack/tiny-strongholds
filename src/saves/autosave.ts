import { generateRegion, newProgress } from '../world'

export const versions = { version: 1, generation: 1 }
export type Save = ReturnType<typeof newProgress> & typeof versions & {
  revision: number
  journey?: { col: number, row: number, fast: boolean }
  seed: string
  randomState: number
}

export type SaveStatus = 'saving' | 'failed' | 'conflict' | null
type WorldSummary = Pick<Save, 'seed' | 'elapsed' | 'player' | 'revision'> & { id: string }

function compatible(saved: Save, seed: string) {
  return saved?.version === versions.version && saved.generation === versions.generation && saved.seed === seed
}

function listWorlds(db: IDBDatabase, key: string[]) {
  return new Promise<{ worlds: WorldSummary[], manual?: Save }>((resolve, reject) => {
    let manual: Save | undefined
    const worlds: WorldSummary[] = []
    const tx = db.transaction('worlds')
    const request = tx.objectStore('worlds').openCursor()
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor) return
      const [seed, id, slot] = cursor.key as string[]
      const saved: Save = cursor.value
      if (slot === 'manual' && seed === key[0] && id === key[1] && compatible(saved, seed)) manual = saved
      if (!slot && compatible(saved, seed)) {
        worlds.push({ seed, id, elapsed: saved.elapsed, player: saved.player, revision: saved.revision })
      }
      cursor.continue()
    }
    tx.oncomplete = () => resolve({ worlds, manual })
    tx.onabort = () => reject(tx.error)
  })
}

export class SaveConflict extends Error {}

// Read the expected revision inside the write transaction so a stale tab cannot overwrite progress.
function write(db: IDBDatabase, key: string[], snapshot: Save, expected: () => number) {
  return new Promise<number>((resolve, reject) => {
    const tx = db.transaction('worlds', 'readwrite')
    const store = tx.objectStore('worlds')
    const current = store.get(key)
    let revision = 0
    current.onsuccess = () => {
      if (!compatible(snapshot, key[0]) || (current.result && !compatible(current.result, key[0]))) {
        reject(new SaveConflict('Unsupported save version. Existing progress was kept.'))
        tx.abort()
        return
      }
      const previous = expected()
      if ((current.result === undefined ? 0 : current.result.revision) !== previous) {
        reject(new SaveConflict('Saved elsewhere. Reopen Worlds and try again.'))
        tx.abort()
        return
      }
      revision = previous + 1
      store.put({ ...snapshot, revision }, key)
    }
    tx.onabort = () => reject(tx.error)
    tx.oncomplete = () => resolve(revision)
  })
}

export function openAdventure(seed: string, id: string, report: (status: SaveStatus) => void) {
  return new Promise<{
    world: ReturnType<typeof generateRegion>['world']
    progress: Save
    save: () => void
    list: () => ReturnType<typeof listWorlds>
    saveManual: (revision: number) => Promise<Save>
    restore: (id: string, snapshot: Save, revision: number) => Promise<number>
    close: () => void
  }>((resolve, reject) => {
    const request = indexedDB.open('tiny-strongholds', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('worlds')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const close = () => db.close()
      db.onversionchange = close
      const key = [seed, id]
      const read = db.transaction('worlds')
      const record = read.objectStore('worlds').get(key)
      read.onabort = () => {
        close()
        reject(read.error)
      }
      read.oncomplete = () => {
        const saved: Save | undefined = record.result
        if (saved !== undefined && !compatible(saved, seed)) {
          close()
          reject(new Error('Unsupported world save'))
          return
        }
        const { world, randomState } = generateRegion(seed)
        const progress: Save = saved ?? { ...newProgress(), seed, ...versions, randomState, revision: 0 }
        let latest = 0
        async function save() {
          report('saving')
          const attempt = ++latest
          try {
            // Snapshot before yielding. IndexedDB serializes the revision check and write.
            progress.revision = await write(db, key, structuredClone(progress), () => progress.revision)
            if (attempt === latest) report(null)
          } catch (error) {
            if (attempt === latest) report(error instanceof SaveConflict ? 'conflict' : 'failed')
          }
        }
        if (!saved) save()
        else report(null)
        resolve({
          world, progress, save, close, list: () => listWorlds(db, key),
          async saveManual(revision) {
            const snapshot = structuredClone(progress)
            snapshot.revision = await write(db, [...key, 'manual'], snapshot, () => revision)
            return snapshot
          },
          restore: (id, snapshot, revision) => write(db, [snapshot.seed, id], snapshot, () => revision),
        })
      }
    }
  })
}

export type Adventure = Awaited<ReturnType<typeof openAdventure>>
