import { canStand, generateRegion, newProgress, rememberedTile, size, startingPlayer } from '../world'
import { type Save, savedSupplies, supported, validLayout, validResources, versions } from './autosave'

export function downloadSave(id: string, save: Save) {
  const { seed, player, elapsed, randomState, journey, memory, pins, version, generation } = save
  const json = JSON.stringify({
    id, seed, player, elapsed, randomState, journey, version, generation, regions: save.regions,
    inventory: save.inventory, gold: save.gold, toolBelt: save.toolBelt, trees: save.trees,
    health: save.health, hunger: save.hunger, perceptionTurns: save.perceptionTurns,
    torchLit: save.torchLit, torchTurns: save.torchTurns,
    homeBed: save.homeBed, sleep: save.sleep, actors: save.actors, defeated: save.defeated,
    harvestedAt: save.harvestedAt, loot: save.loot,
    fieldSupplied: save.fieldSupplied, kitchenSupplied: save.kitchenSupplied,
    growth: save.growth, deposits: save.deposits, memory: [...memory.keys()], pins: [...pins], construction: save.construction, buildings: save.buildings,
    rememberedGrass: [...memory].filter(([, tile]) => tile.terrain === 'Grass').map(([key]) => key),
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  link.download = `tiny-strongholds-${elapsed + 1}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

function indices(value: unknown): value is number[] {
  return Array.isArray(value) && value.length <= size ** 2 &&
    value.every(key => Number.isInteger(key) && key >= 0 && key < size ** 2) &&
    new Set(value).size === value.length
}

export function readSave(json: string) {
  const invalid = new Error('Invalid save file. Choose a Tiny Strongholds JSON export.')
  let data
  try {
    data = JSON.parse(json)
  } catch {
    throw invalid
  }
  if (!Number.isInteger(data?.version) || !Number.isInteger(data.generation)) throw invalid
  if (!supported(data.version, data.generation)) {
    throw new Error('Unsupported save or world generation version.')
  }
  const { id, seed, elapsed, player, randomState, pins, memory, journey } = data
  if (!validLayout(data)) throw invalid
  if (typeof id !== 'string' || typeof seed !== 'string' || !seed || /[\r\n]/.test(seed) ||
      /[\uD800-\uDFFF]/u.test(id) || /[\uD800-\uDFFF]/u.test(seed) ||
      !Number.isInteger(elapsed) || elapsed < 0 || elapsed > 0xffffffff ||
      !indices(memory) || !indices(pins) || player?.identity !== startingPlayer.identity) throw invalid
  if (new URLSearchParams({ seed, world: id }).toString().length > 8192) {
    throw new Error('Seed or world ID too long to open as a browser link.')
  }
  const region = generateRegion(seed)
  function validPoint(point: { col: number, row: number }, bridge = false) {
    return Number.isInteger(point?.col) && Number.isInteger(point.row) &&
      (bridge || canStand(region.world[point.row]?.[point.col]) ||
        save.buildings?.some(site => site.name === 'Bridge' && site.col === point.col && site.row === point.row))
  }
  if (randomState !== region.randomState || !player) throw invalid
  const save: Save = {
    ...versions,
    ...newProgress({ ...startingPlayer, col: player.col, row: player.row }),
    ...savedSupplies(data),
    homeBed: data.homeBed, sleep: data.sleep, actors: data.actors, defeated: data.defeated,
    fieldSupplied: data.fieldSupplied, kitchenSupplied: data.kitchenSupplied,
    construction: data.construction, seed, elapsed, randomState, revision: 0, pins: new Set(pins),
  }
  if (data.buildings !== undefined) {
    if (!Array.isArray(data.buildings)) throw invalid
    save.buildings = []
    for (const building of data.buildings) {
      if (!validPoint(building, building?.name === 'Bridge')) throw invalid
      save.buildings.push({ name: building.name, closed: building.closed, level: building.level, crop: building.crop, slots: building.slots, stronghold: building.stronghold, col: building.col, row: building.row })
    }
  }
  if (data.version >= 7) {
    save.torchLit = data.torchLit
    save.torchTurns = data.torchTurns
  }
  if (data.version >= 6) {
    save.health = data.health
    save.hunger = data.hunger
    save.perceptionTurns = data.perceptionTurns
  }
  if (data.version >= 5) {
    save.trees = data.trees
    save.growth = data.growth
    save.deposits = data.deposits
    save.harvestedAt = data.harvestedAt
    save.loot = data.loot
  }
  if (!validPoint(player) || !validResources(region, save)) throw invalid
  for (const key of memory) {
    const tile = rememberedTile(region.world[Math.floor(key / size)][key % size])
    if (save.trees[key] === 0) tile.terrain = 'Grass'
    save.memory.set(key, tile)
  }
  if (data.rememberedGrass !== undefined) {
    if (!indices(data.rememberedGrass)) throw invalid
    for (const key of data.rememberedGrass) {
      const tile = save.memory.get(key)
      if (!tile || (tile.terrain !== 'Grass' && tile.terrain !== 'Woodland')) throw invalid
      tile.terrain = 'Grass'
    }
  }
  if (journey !== undefined) {
    if (!validPoint(journey) || typeof journey.fast !== 'boolean') throw invalid
    save.journey = { col: journey.col, row: journey.row, fast: journey.fast }
  }
  return { id, save }
}
