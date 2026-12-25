import { costs, bridgeSite, besideMountain, crops, walkableBuilding, capacities, distance, isStorage, keepAt, keepSite, keepSpacing, validName } from '../buildings/placement'
import { enemies, inTerritory } from '../combat/enemies'
import { restOptions, restTurns } from '../core/clock'
import { wildResource } from '../resources/gathering'
import { initialVitals, stewDuration } from '../resources/survival'
import { baseTool, basicTools, startingSupplies, validSlots, validStack, validSupplies } from '../resources/inventory'
import { canStand, depositSize, generateRegion, initialTorch, mineral, newProgress, type Progress, size, startingPlayer, turnsPerTree, woodlandTrees } from '../world'

// Region origins reserve adjacent land without changing generation 1 tile indices.
export const versions = {
  version: 7, generation: 1,
  regions: [{ name: 'Hedgelands', col: 0, row: 0 }, { name: 'Briarwood', col: size, row: 0 }],
} as const

export function supported(version: number, generation: number) {
  return Number.isInteger(version) && version >= 1 && version <= versions.version && generation === versions.generation
}

function validTiles(counts: unknown, valid: (value: unknown) => boolean) {
  return counts && typeof counts === 'object' && Object.getPrototypeOf(counts) === Object.prototype &&
    Object.entries(counts).every(([key, count]) => String(+key) === key && Number.isInteger(+key) &&
      +key >= 0 && +key < size ** 2 && valid(count))
}

function validCounts(counts: unknown, capacity: number, minimum = 0) {
  return validTiles(counts, count => typeof count === 'number' && Number.isInteger(count) && count >= minimum && count < capacity)
}

function validPile(pile: unknown) {
  return Array.isArray(pile) && pile.length > 0 && Array.from(pile).every(validStack) &&
    new Set(pile.map(stack => stack.item)).size === pile.length
}

export function validLayout(saved: {
  health?: unknown, hunger?: unknown, perceptionTurns?: unknown,
  torchLit?: unknown, torchTurns?: unknown,
  version: number, elapsed: number, regions?: unknown, inventory?: unknown, gold?: unknown,
  toolBelt?: unknown, trees?: unknown, growth?: unknown, deposits?: unknown, harvestedAt?: unknown, loot?: unknown
}) {
  const { trees, growth, deposits, harvestedAt } = saved
  if (saved.version >= 6) {
    const meter = (value: unknown, max: number) =>
      typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max
    if (!meter(saved.health, initialVitals.health) || !meter(saved.hunger, initialVitals.hunger) ||
        !meter(saved.perceptionTurns, stewDuration)) return false
    if (saved.version >= 7 && (typeof saved.torchLit !== 'boolean' ||
        !meter(saved.torchTurns, initialTorch.torchTurns) || (saved.torchLit && !saved.torchTurns))) return false
  }
  if (saved.loot !== undefined && (saved.version < 5 || !validTiles(saved.loot, validPile))) return false
  if (harvestedAt !== undefined && (saved.version < 5 || !validCounts(harvestedAt, saved.elapsed + 1, 1))) return false
  if (saved.version >= 5 && !validCounts(trees, woodlandTrees)) return false
  if (deposits !== undefined && (saved.version < 5 || !validCounts(deposits, depositSize))) return false
  if (growth !== undefined && (saved.version < 5 || !growth || typeof growth !== 'object' ||
      Object.getPrototypeOf(growth) !== Object.prototype || !trees ||
      !Object.entries(growth).every(([key, turns]) => Object.hasOwn(trees, key) &&
        Number.isInteger(turns) && turns > 0 && turns < turnsPerTree))) return false
  if (saved.version >= 3 && !validSupplies(saved)) return false
  const { toolBelt } = saved
  if (saved.version >= 4 && (!Array.isArray(toolBelt) || toolBelt.length > basicTools.length ||
      new Set(toolBelt.map(baseTool)).size !== toolBelt.length || !Array.from(toolBelt).every(tool => basicTools.includes(baseTool(tool))))) return false
  const { regions } = saved
  if (saved.version === 1) return regions === undefined
  return Array.isArray(regions) && regions.length === versions.regions.length &&
    versions.regions.every(({ name, col, row }, i) =>
      regions[i]?.name === name && regions[i].col === col && regions[i].row === row)
}

export type Save = Progress & typeof versions & {
  revision: number
  journey?: { col: number, row: number, fast: boolean }
  seed: string
  randomState: number
}

export type SaveStatus = 'saving' | 'failed' | 'conflict' | null
type WorldSummary = Pick<Save, 'seed' | 'elapsed' | 'player' | 'revision'> & { id: string }

type BeforeTorch = Omit<Save, 'version' | keyof typeof initialTorch>
type Legacy = Omit<BeforeTorch, 'trees' | keyof typeof initialVitals>
type StoredSave = Save | (BeforeTorch & { version: 6 }) | (Legacy & { version: 5, trees: Save['trees'] }) |
  (Legacy & { version: 4 }) | (Omit<Legacy, 'toolBelt'> & { version: 3 }) |
  (Omit<Legacy, 'regions' | 'inventory' | 'gold' | 'toolBelt'> & { version: 1 | 2 })

function compatible(saved: StoredSave, seed: string) {
  return saved?.seed === seed && supported(saved.version, saved.generation) && validLayout(saved) &&
    saved.player?.identity === startingPlayer.identity &&
    [saved.player.col, saved.player.row].every(n => Number.isInteger(n) && n >= 0 && n < size) &&
    saved.memory instanceof Map && saved.pins instanceof Set &&
    Number.isSafeInteger(saved.revision) && saved.revision >= 0 &&
    Number.isSafeInteger(saved.elapsed) && saved.elapsed >= 0 && Number.isInteger(saved.randomState)
}

export function savedSupplies(saved: StoredSave) {
  if ('inventory' in saved && saved.version >= 3) {
    const toolBelt = saved.version === 3 ? [...basicTools] : saved.toolBelt
    return { inventory: saved.inventory, gold: saved.gold, toolBelt }
  }
  return startingSupplies()
}

function migrate(saved: StoredSave): Save {
  if (saved.version === versions.version) return saved
  if (saved.version === 6) return { ...saved, ...versions, ...initialTorch }
  return {
    ...saved, ...versions, ...savedSupplies(saved), ...initialVitals, ...initialTorch, trees: saved.version === 5 ? saved.trees : {},
  }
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
      const saved: StoredSave = cursor.value
      if (slot === 'manual' && seed === key[0] && id === key[1] && compatible(saved, seed)) manual = migrate(saved)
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
      const region = generateRegion(seed)
      const { world, randomState, actors } = region
      const read = db.transaction('worlds', 'readwrite')
      const store = read.objectStore('worlds')
      const record = store.get(key)
      let saved: Save | undefined
      let failure: Error | undefined
      record.onsuccess = () => {
        const original: StoredSave | undefined = record.result
        if (original === undefined) return
        if (!compatible(original, seed)) {
          failure = new SaveConflict('Unsupported world save. Open it with a compatible game version.')
          read.abort()
          return
        }
        saved = migrate(original)
        if (!validResources(region, saved)) {
          failure = new SaveConflict('Invalid resource data.')
          read.abort()
          return
        }
        if (saved.actors === undefined) {
          const { player, buildings } = saved
          const occupied = new Set([player, ...buildings ?? []].map(site => site.row * size + site.col))
          saved = { ...saved, actors: actors.filter(actor => !occupied.has(actor.id)) }
        }
        if (saved !== original) {
          saved.revision++
          store.put(saved, key)
        }
      }
      read.onabort = () => {
        close()
        reject(failure ?? read.error)
      }
      read.oncomplete = () => {
        const progress: Save = saved ?? { ...newProgress(), seed, ...versions, randomState, actors, revision: 0 }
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

export function validResources({ world, actors }: ReturnType<typeof generateRegion>, save: Save) {
  const { trees, deposits, harvestedAt, buildings, player, homeBed, sleep } = save
  if (save.fieldSupplied !== undefined && typeof save.fieldSupplied !== 'boolean') return false
  if (save.kitchenSupplied !== undefined && typeof save.kitchenSupplied !== 'boolean') return false
  if (save.construction !== undefined && (!Number.isSafeInteger(save.construction) || save.construction < 0 || save.construction > save.elapsed)) return false
  const occupied = new Set<number>()
  const paths = new Set<number>()
  if (buildings !== undefined) {
    if (!Array.isArray(buildings)) return false
    const keeps: typeof buildings = []
    for (const site of buildings) {
      if (!Number.isInteger(site?.col) || !Number.isInteger(site.row)) return false
      const { col, row, name } = site
      if (typeof name !== 'string' || !Object.hasOwn(costs, name)) return false
      if (site.closed !== undefined && (name !== 'Gate' || typeof site.closed !== 'boolean')) return false
      if (site.level !== undefined && (name === 'Road' ? site.level !== 2 :
        ![2, 3].includes(site.level) || !['Keep', 'Hut', 'Field'].includes(name))) return false
      const tile = world[row]?.[col]
      const key = row * size + col
      if (name === 'Bridge' ? !bridgeSite(world, col, row) : !canStand(tile)) return false
      if (occupied.has(key) || (!walkableBuilding(name, site.closed) && !distance(player, site))) return false
      if (name === 'Keep') {
        if (keeps.some(other => distance(site, other) < keepSpacing)) return false
        keeps.push(site)
      }
      if (site.stronghold !== undefined && (name !== 'Keep' || !validName(site.stronghold) ||
          !keepSite(trees[key] === 0 ? { ...tile, terrain: 'Grass' } : tile))) return false
      if (isStorage(name) ? !validSlots(site.slots, capacities[name]) : site.slots !== undefined) return false
      if (name !== 'Keep' && (tile.landmark || tile.encounter ||
          (name !== 'Bridge' && tile.terrain !== 'Grass' && trees[key] !== 0))) return false
      if (name === 'Field' && besideMountain(world, col, row)) return false
      const { crop } = site
      if (crop !== undefined && (name !== 'Field' || typeof crop?.item !== 'string' || !Object.hasOwn(crops, crop.item) ||
          !Number.isInteger(crop.planted) || crop.planted < 1 || crop.planted > save.elapsed)) return false
      occupied.add(key)
      if (walkableBuilding(name, site.closed)) paths.add(key)
    }
  }
  if (save.defeated !== undefined && (save.defeated !== true || save.health)) return false
  if (save.actors !== undefined) {
    const taken = new Set([player.row * size + player.col])
    if (!Array.isArray(save.actors) || save.actors.length > actors.length) return false
    const spawns = new Map(actors.map(actor => [actor.id, actor]))
    for (const actor of save.actors) {
      const spawn = spawns.get(actor?.id)
      if (!spawn || actor.kind !== spawn.kind || !Number.isInteger(actor.col) || !Number.isInteger(actor.row)) return false
      spawns.delete(actor.id)
      const key = actor.row * size + actor.col
      const tile = world[actor.row]?.[actor.col]
      if (!tile || taken.has(key) || (occupied.has(key) ? !paths.has(key) : !canStand(tile)) ||
          distance(actor, spawn) > save.elapsed || (actor.kind === 'Wolf' && !inTerritory(actor, spawn))) return false
      const { noise, health } = actor
      if (health !== undefined && (!Number.isInteger(health) || health < 1 || health > enemies[actor.kind].health)) return false
      if (noise !== undefined && (actor.kind !== 'Zombie' || !noise || !Number.isInteger(noise.col) ||
          !Number.isInteger(noise.row) || !world[noise.row]?.[noise.col] || ![1, 2].includes(noise.remaining))) return false
      taken.add(key)
    }
  }
  if (homeBed !== undefined && !buildings?.some(site =>
    site.name === 'Bed' && site.row * size + site.col === homeBed && keepAt(save, site))) return false
  if (sleep !== undefined) {
    if (!sleep || !buildings?.some(site => site.name === 'Bed' && distance(player, site) <= 1)) return false
    const { turns, remaining, startHealth, torch, trees } = sleep
    if (!Number.isInteger(turns) || !Number.isInteger(remaining) ||
        remaining < 1 || remaining >= turns || typeof torch !== 'boolean' ||
        !Number.isInteger(startHealth) || startHealth < 0 || startHealth > initialVitals.health ||
        !Number.isInteger(trees) || trees < 0 || trees > size ** 2) return false
    const start = save.elapsed - (turns - remaining)
    if (start < 0 || !restOptions.some(option => restTurns(start, option) === turns) ||
        (sleep.perception !== undefined && typeof sleep.perception !== 'boolean')) return false
  }
  const tileAt = (key: string) => world[Math.floor(+key / size)][+key % size]
  return Object.keys(trees).every(key => tileAt(key).terrain === 'Woodland') &&
    Object.keys(deposits ?? {}).every(key => mineral(tileAt(key))) &&
    Object.keys(harvestedAt ?? {}).every(key => wildResource(tileAt(key)))
}
