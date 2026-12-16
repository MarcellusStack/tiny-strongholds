import { generateRegion, newProgress } from '../world'

type Save = ReturnType<typeof newProgress> & {
  version: number
  generation: number
  seed: string
  randomState: number
}

export function openAdventure(seed: string, id: string, report: (failed: boolean) => void) {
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
        if (saved !== undefined && (saved?.version !== 1 || saved.generation !== 1 || saved.seed !== seed)) {
          close()
          reject(new Error('Unsupported world save'))
          return
        }
        const { world, randomState } = generateRegion(seed)
        const progress = saved ?? { ...newProgress(), seed, version: 1, generation: 1, randomState }
        let latest = 0
        function save() {
          const attempt = ++latest
          try {
            // IndexedDB snapshots on put and serializes writes to the same store.
            const tx = db.transaction('worlds', 'readwrite')
            tx.objectStore('worlds').put(progress, key)
            tx.onabort = () => { if (attempt === latest) report(true) }
            tx.oncomplete = () => { if (attempt === latest) report(false) }
          } catch {
            report(true)
          }
        }
        resolve({ world, progress, save, close })
      }
    }
  })
}

export type Adventure = Awaited<ReturnType<typeof openAdventure>>
