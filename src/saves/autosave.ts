import { generateRegion, newProgress } from '../world'

const versions = { version: 1, generation: 1 }
type Save = ReturnType<typeof newProgress> & typeof versions & {
  revision: number
  journey?: { col: number, row: number, fast: boolean }
  seed: string
  randomState: number
}

export function openAdventure(seed: string, id: string, report: (error: 'failed' | 'conflict' | null) => void) {
  return new Promise<{
    world: ReturnType<typeof generateRegion>['world']
    progress: Save
    save: () => void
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
        if (saved !== undefined && (saved?.version !== versions.version || saved.generation !== versions.generation || saved.seed !== seed)) {
          close()
          reject(new Error('Unsupported world save'))
          return
        }
        const { world, randomState } = generateRegion(seed)
        const progress: Save = saved ?? { ...newProgress(), seed, ...versions, randomState, revision: 0 }
        let latest = 0
        function save() {
          const attempt = ++latest
          try {
            // Snapshot before yielding. IndexedDB serializes the revision check and write.
            const snapshot = structuredClone(progress)
            const tx = db.transaction('worlds', 'readwrite')
            const store = tx.objectStore('worlds')
            const current = store.get(key)
            let conflict = false
            current.onsuccess = () => {
              if ((current.result?.revision ?? 0) !== progress.revision) {
                conflict = true
                tx.abort()
                return
              }
              snapshot.revision = progress.revision + 1
              store.put(snapshot, key)
            }
            tx.onabort = () => { if (attempt === latest) report(conflict ? 'conflict' : 'failed') }
            tx.oncomplete = () => {
              progress.revision = snapshot.revision
              if (attempt === latest) report(null)
            }
          } catch {
            report('failed')
          }
        }
        resolve({ world, progress, save, close })
      }
    }
  })
}

export type Adventure = Awaited<ReturnType<typeof openAdventure>>
