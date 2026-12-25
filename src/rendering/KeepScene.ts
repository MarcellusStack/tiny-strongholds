import { isProcessor, processors, recipes, type Recipe } from '../resources/crafting'
import Phaser from 'phaser'
import { adjacency } from '../buildings/placement'
import { mountInspection } from './Inspection'
import { type Crop, costs, refund, farms, housing, includesSeeds, keeps, planUpgrade, influence, isStorage, keepAt, storageRadius, strongholdAt, watchtowerRadius, type Building } from '../buildings/placement'
import { canStand, resume, type generateWorld, home, type initialTorch, size } from '../world'
import type { Adventure } from '../saves/autosave'
import { attackDamage, enemies, type Actor } from '../combat/enemies'
import type { initialVitals } from '../resources/survival'
import knight from '../../assets/Characters/Knight/chr_knight_idle.png'
import Zombie from '../../assets/Characters/Enemy/chr_enemy_idle.png'
import Wolf from './wolf.svg?no-inline'

import terrain from '../../assets/Environment/Terrain/Main/env_terrain_main.png'
import river from '../../assets/Environment/Terrain/Main/env_terrain_water.png'
import Water from '../../rendering/ripples.svg?no-inline'
import Bridge from '../../rendering/bridge.svg?no-inline'
import Road from './road.svg?no-inline'
import Dirt from './dirt.svg?no-inline'
import Castle from '../../assets/Environment/Buildings/Castle Big/env_buildings_castle_big.png'
import Keep from '../../assets/Environment/Buildings/Castle Small/env_buildings_castle_small.png'
import Hut from '../../assets/Environment/Buildings/House Small/env_buildings_house_small.png'
import Growing from '../../assets/Environment/Terrain/Wheat/env_wheat_a.png'
import Ripe from '../../assets/Environment/Terrain/Wheat/env_wheat_b.png'
import Field from './field.svg?no-inline'
import Bed from './bed.svg?no-inline'
import Chest from './chest.svg?no-inline'
import Wall from './wall.svg?no-inline'
import Gate from './gate.svg?no-inline'
import OpenGate from './open-gate.svg?no-inline'
import Storehouse from '../../assets/Environment/Buildings/House Big/env_buildings_house_big.png'
import Sawmill from '../../assets/Environment/Buildings/Mill/env_buildings_mill.png'
import Warehouse from '../../assets/Environment/Buildings/Tower/env_buildings_tower.png'
import village from '../../assets/Environment/Buildings/Village/env_buildings_village.png'
import Woodland from '../../assets/Environment/Terrain/Trees/env_trees_pines.png'
import Brush from '../../assets/Environment/Terrain/Trees/env_trees_oaks.png'
import Grass from '../../assets/Environment/Terrain/Grass/env_grass_d.png'
import Foothills from '../../assets/Environment/Terrain/Hills/env_hills_a.png'
import Mountains from '../../assets/Environment/Terrain/Mountains/env_mountains_a.png'

const artwork = { Zombie, Wolf, Tree: Brush, Watchtower: Warehouse, Wall, Gate, OpenGate, Castle, Sawmill, Windmill: Sawmill, Kitchen: Hut, Furnace: Warehouse, Loom: Storehouse, Field, Growing, Ripe, Keep, Hut, Bed, Chest, Storehouse, Warehouse, terrain, river, Water, Bridge, Road, Dirt, village, knight, Woodland, Brush, Grass, Foothills, Mountains }
const halfWidth = 128
const halfHeight = 64
const centerX = 384
const centerY = 240
const sceneryDepth = size * halfHeight + 1
const dragThreshold = 24

function tileKey(col: number, row: number) {
  return row * size + col
}

function gridOffset(x: number, y: number) {
  const across = x / halfWidth
  const down = y / halfHeight
  return { col: (down + across) / 2, row: (down - across) / 2 }
}

function tileAt(pointer: Phaser.Input.Pointer, markers: Phaser.GameObjects.Text[]) {
  const marker = markers.findLast(item => item.visible && item.getBounds().contains(pointer.worldX, pointer.worldY))
  const offset = gridOffset((marker?.x ?? pointer.worldX) - centerX, (marker?.y ?? pointer.worldY) - centerY)
  // Half-open cells give shared edges and vertices a single owner.
  const col = home + Math.round(offset.col)
  const row = home + Math.round(offset.row)
  if (col >= 0 && row >= 0 && col < size && row < size) return { col, row }
}

function position(col: number, row: number) {
  return {
    x: centerX + (col - row) * halfWidth,
    y: centerY + (col + row - 2 * home) * halfHeight,
  }
}

function benefits(bonus: ReturnType<typeof adjacency>) {
  let text = ''
  if (bonus.riverside) text += 'River · 25% fewer growing turns\n'
  if (bonus.harvest) text += 'Windmill · +1 per harvest\n'
  if (bonus.output > 1) text += 'Paired sawmills · +1 plank per wood\n'
  if (bonus.happiness) text += 'Ornamental tree · +1 happiness\n'
  const target = bonus.target === 'Hut' ? 'home' : 'field'
  if (bonus.newBonuses) text += bonus.newBonuses + ' ' + target + (bonus.newBonuses === 1 ? '' : 's') +
    (bonus.target === 'Hut' ? ' · +1 happiness\n' : ' · +1 per harvest\n')
  if (bonus.shared) text += bonus.shared + ' ' + target + (bonus.shared === 1 ? '' : 's') + ' already boosted\n'
  return text
}

export type Vitals = typeof initialVitals & typeof initialTorch & { defeated?: true, strikes?: string }
export type Loading = number | { missing: string[], retry: () => void } | null

export class KeepScene extends Phaser.Scene {
  private readonly world: ReturnType<typeof generateWorld>
  private readonly signal: () => void
  private readonly report: (state: Loading) => void
  private readonly inspection: HTMLElement
  private readonly reportVitals: (values: Vitals) => void

  private readonly adventure: Adventure

  constructor(adventure: Adventure, signal: () => void, report: (state: Loading) => void, inspection: HTMLElement,
    reportVitals: KeepScene['reportVitals']) {
    super('keep')
    this.adventure = adventure
    this.world = adventure.world
    this.signal = signal
    this.report = report
    this.inspection = inspection
    this.reportVitals = reportVitals
  }

  preload() {
    this.load.on('progress', this.report)
    for (const [key, url] of Object.entries(artwork)) {
      if (!this.textures.exists(key)) this.load.image(key, url)
    }
  }

  create() {
    this.load.off('progress', this.report)
    const missing = Object.keys(artwork).filter(key => !this.textures.exists(key))
    if (missing.length) {
      this.report({ missing, retry: () => this.scene.restart() })
      return
    }

    const diamond = [0, -halfHeight, halfWidth, 0, 0, halfHeight, -halfWidth, 0]
    const camera = this.cameras.main
    let selection: { col: number, row: number, via: string } | undefined
    let savedExploration: { x: number, y: number, zoom: number, selection: typeof selection } | undefined
    const events = this.game.events
    const { progress, save } = this.adventure
    const { pins } = progress
    let player = progress.player
    let journey: typeof progress.journey
    let strikeText = ''
    const updateVitals = (strikes: Actor['kind'][] = []) => {
      strikeText = strikes.map(kind => `${kind} hit you · −${enemies[kind].damage} health`).join('\n')
      const { health, hunger, perceptionTurns, torchLit, torchTurns } = progress
      this.reportVitals({ health, hunger, perceptionTurns, torchLit, torchTurns, defeated: progress.defeated, strikes: strikeText })
    }
    updateVitals()
    const world = this.world
    const trip = resume(world, progress, strikes => {
      progress.journey = journey
      updateVitals(strikes)
      save()
    })
    const spawn = position(player.col, player.row)
    camera.setScroll(spawn.x - centerX, spawn.y - centerY)
    const playerDepth = 2 * sceneryDepth + 2
    this.textures.get('knight').add('idle', 0, 0, 0, 80, 80)
    this.textures.get('Zombie').add('idle', 0, 0, 0, 80, 80)
    const knightSprite = this.add.image(spawn.x, spawn.y, 'knight', 'idle').setOrigin(0.5, 0.75).setDepth(playerDepth)
    const name = this.add.text(0, 0, player.identity, {
      fontFamily: 'Georgia', fontStyle: 'bold', color: '#ffda85', backgroundColor: '#22232a',
      padding: { x: 8, y: 4 },
    }).setOrigin(0.5, 1).setDepth(playerDepth)
    const highlights: Phaser.GameObjects.Polygon[] = []
    const preview = this.add.graphics().setDepth(playerDepth - 1)
    const previewRoute = (target: { col: number, row: number }) => {
      preview.clear()
      const route = trip.preview(target.col, target.row)
      if (!route.turns) return
      const start = position(player.col, player.row)
      const end = position(target.col, target.row)
      const via = route.via && position(route.via.col, route.via.row)
      const points = (via ? [start, via, end] : [start, end]).map(point => new Phaser.Math.Vector2(point))
      preview.lineStyle(12, 0x22232a).strokePoints(points)
      preview.lineStyle(6, 0xffda85).strokePoints(points)
      for (const point of points.slice(1)) {
        preview.fillStyle(0x22232a).fillCircle(point.x, point.y, 13)
        preview.fillStyle(0xffda85).fillCircle(point.x, point.y, 8)
      }
      return route
    }
    let placing: Building | undefined
    const area = this.add.graphics().setDepth(sceneryDepth - 1)
    function showInfluence(col: number, row: number, radius = influence) {
      const { x, y } = position(col, row)
      const width = (2 * radius + 1) * halfWidth
      const height = (2 * radius + 1) * halfHeight
      area.fillStyle(0xffda85, 0.16).lineStyle(6, 0xffda85)
      area.beginPath().moveTo(x, y - height).lineTo(x + width, y).lineTo(x, y + height)
        .lineTo(x - width, y).closePath().fillPath().strokePath()
    }
    const showPlayer = () => {
      const point = position(player.col, player.row)
      knightSprite.setPosition(point.x, point.y)
      name.setPosition(point.x, point.y - 3 * halfHeight - 2)
      const steps = placing ? [-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx =>
        ({ col: player.col + dx, row: player.row + dy, via: undefined })))
        .filter(step => !trip.placement(step.col, step.row, placing).reason) : trip.steps()
      const foes = placing ? [] : (progress.actors ?? []).filter(({ col, row }) => trip.inspect(col, row)?.foe?.inReach)
      const targets = [...steps, ...foes.map(({ col, row }) => ({ col, row, via: undefined }))]
      for (const [index, step] of targets.entries()) {
        const tile = highlights[index] ??= this.add.polygon(0, 0, diamond, 0xffda85, 0.18)
          .setOrigin(0).setDepth(2 * sceneryDepth - 1)
        const { x, y } = position(step.col, step.row)
        const hostile = index >= steps.length
        tile.setPosition(x, y).setVisible(true).setStrokeStyle(hostile ? 10 : 5, hostile ? 0xda6456 : 0xd69521)
          .setFillStyle(hostile ? 0xda6456 : 0xffda85, placing ? 0.48 : step.via ? 0.32 : 0.18)
      }
      for (const tile of highlights.slice(targets.length)) tile.setVisible(false)
    }
    showPlayer()
    const tradingVillage = this.add.image(centerX, centerY + 22, 'village')
      .setOrigin(0.5, 0.8).setScale(0.9).setDepth(sceneryDepth + centerY)
    const makeTile = () => ({
      ground: this.add.image(0, 0, 'terrain').setDepth(-2),
      border: this.add.polygon(0, 0, diamond).setOrigin(0).setStrokeStyle(2, 0x484848, 0.4).setDepth(-1),
      scenery: this.add.image(0, 0, 'Grass'),
    })
    const pool: ReturnType<typeof makeTile>[] = []
    const markers: Phaser.GameObjects.Text[] = []
    const flags = this.add.graphics().setDepth(playerDepth + 1)
    const flagTargets: { col: number, row: number, bounds: Phaser.Geom.Rectangle }[] = []
    const twilight = this.add.rectangle(centerX, centerY, camera.width, camera.height, 0x10183f)
      .setScrollFactor(0).setDepth(2 * sceneryDepth - 2)
    const draw = () => {
      flags.clear()
      flagTargets.length = 0
      const unit = 8 * this.scale.displayScale.x / camera.zoom
      if (savedExploration && camera.zoom < 1) {
        flags.lineStyle(unit * 0.6, 0x22232a).strokeCircle(knightSprite.x, knightSprite.y, unit)
        flags.lineStyle(unit * 0.3, 0xffda85).strokeCircle(knightSprite.x, knightSprite.y, unit)
      }
      const overview = savedExploration && camera.zoom < 0.25
      const { phase, remaining } = trip.clock
      const shade = phase === 'Night' ? Math.min(1, remaining / 5) : Math.max(0, 1 - remaining / 5)
      twilight.setScale(1 / camera.zoom).setAlpha(0.48 * shade)
      const villageView = trip.inspect(home, home)
      tradingVillage.setVisible(villageView?.tile.landmark === 'Trading village').setAlpha(villageView?.visible ? 1 : 0.55)
      // Include peaks rooted below the viewport.
      const width = centerX / camera.zoom + halfWidth
      const height = centerY / camera.zoom + halfHeight * 3
      const radius = gridOffset(width, height).col
      const focus = gridOffset(camera.scrollX, camera.scrollY)
      const labelSize = Math.max(20, Math.ceil(14 * this.scale.displayScale.x))
      if (name.style.fontSize !== labelSize + 'px') name.setFontSize(labelSize)
      name.setScale(1 / camera.zoom).setVisible(!savedExploration && camera.zoom >= 1)
      const first = (offset: number) => Math.max(0, Math.ceil(home + offset - radius))
      const last = (offset: number) => Math.min(size - 1, home + offset + radius)
      let used = 0
      let marked = 0
      for (let row = first(focus.row); row <= last(focus.row); row++) {
        for (let col = first(focus.col); col <= last(focus.col); col++) {
          const { x, y } = position(col, row)
          if (Math.abs(x - centerX - camera.scrollX) > width || Math.abs(y - centerY - camera.scrollY) > height) continue
          const view = trip.inspect(col, row)
          if (overview && !view) continue
          const tile = pool[used++] ??= makeTile()
          tile.border.setPosition(x, y).setVisible(true).setFillStyle(0x30313b, view ? 0 : 1)
          if (!view) {
            tile.ground.setVisible(false)
            tile.scenery.setVisible(false)
            continue
          }
          const { terrain, landmark, actor } = view.tile
          const light = view.visible ? 1 : 0.55
          if (savedExploration && pins.has(tileKey(col, row))) {
            flags.lineStyle(unit * 0.5, 0x22232a).lineBetween(x, y, x, y - 3 * unit)
            flags.lineStyle(unit * 0.2, 0xffda85).lineBetween(x, y, x, y - 3 * unit)
            flags.fillStyle(0xffb43d).fillTriangle(x, y - 3 * unit, x + 1.6 * unit, y - 2.4 * unit, x, y - 1.8 * unit)
            const bounds = new Phaser.Geom.Rectangle(x - unit / 2, y - 3.25 * unit, 2.25 * unit, 1.75 * unit)
            flagTargets.push({ col, row, bounds })
          }
          const resource = !actor && !savedExploration && camera.zoom >= 1 && (view.loot ? 'Loot' : view.wild)
          const stage = view.tile.building === 'Field' ? trip.fieldAt(col, row)?.stage : undefined
          const status = view.foe && !savedExploration && camera.zoom >= 1 && `${view.foe.kind} ${view.foe.health}/${view.foe.max}`
          const title = status || (view.tile.building ? (!savedExploration && (isProcessor(view.tile.building) ? view.tile.building : stage)) : landmark && resource ? landmark + '\n' + resource : landmark || resource)
          if (title && (title !== 'Trading village' || camera.zoom < 1)) {
            const marker = markers[marked++] ??= this.add.text(0, 0, '', {
              fontFamily: 'Georgia', fontStyle: 'bold', color: '#ebe9df', backgroundColor: '#22232a',
              padding: { x: 8, y: 4 },
            }).setOrigin(0.5).setDepth(2 * sceneryDepth + 1)
            if (marker.style.fontSize !== labelSize + 'px') marker.setFontSize(labelSize)
            const label = savedExploration && camera.zoom < 1 ? (landmark === 'Trading village' ? '⌂' : '◆') : title
            const exhausted = !status && !view.loot && landmark === 'Surface ore' && view.deposit?.remaining === 0
            const below = status || ((stage || resource) && player.col === col && player.row === row)
            marker.setText(exhausted ? 'Exhausted' : label).setPosition(x, below ? y + 40 : y)
              .setScale(1 / camera.zoom).setVisible(true).setAlpha(light)
          }
          const rough = terrain === 'Rough ground'
          const wet = terrain === 'Water' || terrain === 'Bridge'
          tile.ground.setTexture(wet ? 'river' : 'terrain').setPosition(x, y).setVisible(true)
            .setTint(wet ? 0x939393 : rough ? 0xbcbcbc : 0xffffff).setAlpha(light)
          tile.scenery.setVisible(!rough && landmark !== 'Trading village' && (terrain === 'Road' || terrain === 'Bridge' || col !== player.col || row !== player.row))
          if (actor) {
            tile.scenery.setTexture(actor.kind, actor.kind === 'Zombie' ? 'idle' : undefined)
              .setScale(Math.max(1, 0.6 / camera.zoom)).setDepth(2 * sceneryDepth).setAlpha(1).setPosition(x, y)
          } else if (!rough) {
            const scale = wet || terrain === 'Road' || terrain === 'Brush' || terrain === 'Woodland' ? 1 : 0.9
            const level = view.tile.building && progress.buildings?.find(s => s.col === col && s.row === row)?.level
            const texture = view.tile.building === 'Road' && !level ? 'Dirt' :
              view.tile.building === 'Gate' && view.tile.passable ? 'OpenGate' :
              level && view.tile.building === 'Keep' ? (level === 3 ? 'Castle' : 'Warehouse') :
              level && view.tile.building === 'Hut' ? (level === 3 ? 'village' : 'Storehouse') :
              stage === 'Ready to harvest' ? 'Ripe' : stage === 'Growing' ? 'Growing' : view.tile.building ?? terrain
            tile.scenery.setTexture(texture).setScale(scale).setDepth(sceneryDepth + y).setAlpha(light)
              .setPosition(x, y - (tile.scenery.height / 2 - halfHeight) * scale)
          }
        }
      }
      for (const marker of markers.slice(marked)) marker.setVisible(false)
      for (const tile of pool.slice(used)) {
        tile.ground.setVisible(false)
        tile.border.setVisible(false)
        tile.scenery.setVisible(false)
      }
    }
    draw()
    const highlight = this.add.polygon(0, 0, diamond, 0x22232a, 0.2)
      .setOrigin(0).setStrokeStyle(6, 0x22232a).setDepth(2 * sceneryDepth).setVisible(false)
    let timer: number | undefined
    function stop(reason = 'Travel stopped', paused = false) {
      if (timer === undefined) return
      clearTimeout(timer)
      timer = undefined
      journey = undefined
      if (progress.journey && !paused) {
        delete progress.journey
        save()
      }
      cancel()
      panel.show(reason + `\nTile (${player.col}, ${player.row})`)
    }
    function travel(fast: boolean) {
      if (!selection || !savedExploration) return
      const { col, row } = selection
      const step = trip.travel(col, row)
      if (typeof step === 'string') {
        panel.show(step + `\nTile (${col}, ${row})`, { map: true, marked: pins.has(tileKey(col, row)) })
        return
      }
      const zoom = savedExploration.zoom
      journey = { col, row, fast }
      savedExploration = undefined
      selection = undefined
      highlight.setVisible(false)
      cancel()
      showPlayer()
      setView(zoom, { x: knightSprite.x - centerX, y: knightSprite.y - centerY })
      const schedule = () => {
        panel.show(`Traveling to (${col}, ${row})\nTap anywhere to stop`, { traveling: true })
        timer = window.setTimeout(() => {
          if (document.hidden) return pause()
          const result = step()
          player = result.player
          showPlayer()
          recenter()
          if (result.reason) stop(result.reason)
          else schedule()
        }, fast ? 250 : 1000)
      }
      schedule()
    }
    const panel = mountInspection(this.inspection, () => trip.clock, () => {
      cancel()
      trip.wait()
      showPlayer()
      draw()
      showSelection()
    }, () => {
      cancel()
      placing = undefined
      area.clear()
      showPlayer()
      selection = undefined
      preview.clear()
      highlight.setVisible(false)
      panel.show()
    }, () => {
      cancel()
      if (savedExploration) {
        const saved = savedExploration
        savedExploration = undefined
        selection = saved.selection
        showPlayer()
        setView(saved.zoom, saved)
        if (selection?.via) previewRoute(selection)
      } else {
        savedExploration = { x: camera.scrollX, y: camera.scrollY, zoom: camera.zoom, selection }
        selection = progress.journey && { ...progress.journey, via: '' }
        for (const tile of highlights) tile.setVisible(false)
        setView(0.25, { x: knightSprite.x - centerX, y: knightSprite.y - centerY })
      }
      showSelection()
    }, () => {
      if (!savedExploration || !selection || !trip.inspect(selection.col, selection.row)) return
      const key = tileKey(selection.col, selection.row)
      if (!pins.delete(key)) pins.add(key)
      save()
      draw()
      showSelection()
    }, travel, stop, kind => {
      placing = kind
      recenter()
      showPlayer()
      showSelection()
    })
    if (progress.journey) {
      panel.show(`${progress.journey.fast ? 'Fast travel' : 'Travel'} paused\nOpen Map to continue`)
    }
    if (trip.wake) panel.show(trip.wake)
    this.report(null)
    const send = () => {
      this.signal()
      this.tweens.add({ targets: tradingVillage, y: centerY + 4, duration: 100, yoyo: true })
    }
    let pressed: { pointer: Phaser.Input.Pointer, col: number, row: number } | undefined
    let drag: { pointer: Phaser.Input.Pointer, x: number, y: number } | undefined
    const { pointer1, pointer2 } = this.input
    const midpointOffset = () => ({
      x: (pointer1.x + pointer2.x - camera.width) / 2,
      y: (pointer1.y + pointer2.y - camera.height) / 2,
    })
    const span = () => Math.hypot(pointer1.x - pointer2.x, pointer1.y - pointer2.y)
    let pinch: { x: number, y: number, scale: number } | undefined
    let stopTap: Phaser.Input.Pointer | undefined
    const cancel = () => {
      stopTap = undefined
      preview.clear()
      pressed = undefined
      drag = undefined
      pinch = undefined
    }
    const setView = (level: number, anchor: Phaser.Types.Math.Vector2Like, offset = { x: 0, y: 0 }) => {
      camera.setZoom(Phaser.Math.Clamp(level, savedExploration ? camera.width / (size * 2 * halfWidth) : 0.25, 4))
      const focus = gridOffset(anchor.x - offset.x / camera.zoom, anchor.y - offset.y / camera.zoom)
      const clamp = (value: number) => Phaser.Math.Clamp(home + value, 0, size - 1)
      const point = position(clamp(focus.col), clamp(focus.row))
      camera.setScroll(point.x - centerX, point.y - centerY)
      // Input can arrive before the next frame updates the screen-to-world transform.
      camera.preRender()
      draw()
    }
    const zoom = (factor: number) => {
      cancel()
      setView(camera.zoom * factor, { x: camera.scrollX, y: camera.scrollY })
    }
    const recenter = () => {
      cancel()
      setView(camera.zoom, { x: knightSprite.x - centerX, y: knightSprite.y - centerY })
    }
    this.game.events.on('mapZoom', zoom)
    this.game.events.on('mapCenter', recenter)
    const targetAt = (pointer: Phaser.Input.Pointer) => {
      const flag = flagTargets.findLast(item => item.bounds.contains(pointer.worldX, pointer.worldY))
      if (flag) return flag
      if (name.visible && name.getBounds().contains(pointer.worldX, pointer.worldY)) return player
      return tileAt(pointer, markers)
    }
    this.input.on('pointerupoutside', cancel)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const multiTouch = 'touches' in pointer.event && pointer.event.touches.length > 1
      if (timer !== undefined) {
        stopTap = multiTouch ? undefined : pointer
        return
      }
      if (multiTouch) {
        cancel()
        if (!pointer1.isDown || !pointer2.isDown || !span()) return
        const mid = midpointOffset()
        pinch = {
          x: camera.scrollX + mid.x / camera.zoom,
          y: camera.scrollY + mid.y / camera.zoom,
          scale: camera.zoom / span(),
        }
        return
      }
      drag = { pointer, x: camera.scrollX, y: camera.scrollY }
      const tile = targetAt(pointer)
      pressed = tile ? { pointer, ...tile } : undefined
      if (tile && !savedExploration && !placing) previewRoute(tile)
    })
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer === stopTap && pointer.getDistance() >= dragThreshold) stopTap = undefined
      if (pinch) {
        setView(pinch.scale * span(), pinch, midpointOffset())
        return
      }
      if (!drag || pointer !== drag.pointer || !pointer.isDown) return
      if (pressed && pointer.getDistance() < dragThreshold) return
      preview.clear()
      pressed = undefined
      setView(camera.zoom, drag, { x: pointer.x - pointer.downX, y: pointer.y - pointer.downY })
    })
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (timer !== undefined) {
        if (pointer === stopTap && !pointer.wasCanceled && pointer.getDistance() < dragThreshold) stop()
        stopTap = undefined
        return
      }
      const tile = targetAt(pointer)
      const start = pressed
      cancel()
      if (!start || start.pointer !== pointer || pointer.wasCanceled || pointer.getDistance() >= dragThreshold) return
      if (tile?.col !== start.col || tile.row !== start.row) return
      if (savedExploration || placing) {
        selection = { col: tile.col, row: tile.row, via: '' }
        showSelection()
        return
      }
      const inspectOnly = pointer.getDuration() >= 500
      const route = inspectOnly ? previewRoute(tile) : trip.walk(tile.col, tile.row)
      const moved = !inspectOnly && route?.turns
      const interrupted = moved && route.via && route.encounter
      if (moved) {
        player = route.player
        showPlayer()
        draw()
      }
      const { col, row } = moved ? player : tile
      const via = inspectOnly && route?.via ? `\nVia (${route.via.col}, ${route.via.row}) · ${route.turns} turn` : ''
      selection = { col, row, via }
      showSelection(interrupted ? 'Encounter · ' + interrupted : undefined)
      if (!inspectOnly && col === home && row === home) send()
    })
    const confirmBuild = (name?: string) => {
      if (!placing || !selection) return
      cancel()
      const { col, row } = selection
      const building = placing === 'Keep' ? { name: placing, stronghold: name ?? '' } : { name: placing }
      if (!trip.build(col, row, building).turns) return showSelection()
      placing = undefined
      showPlayer()
      draw()
      showSelection(name ? name.trim() + ' founded' : building.name + ' built')
      flash(col, row, 0xffda85)
    }
    const flash = (col: number, row: number, color: number) => {
      const { x, y } = position(col, row)
      const glow = this.add.polygon(x, y, diamond, color, 0.75).setOrigin(0).setDepth(playerDepth)
      this.tweens.add({ targets: glow, alpha: 0, y: y - 64, duration: 450, onComplete: () => glow.destroy() })
    }
    function hutLocation(col: number, row: number) {
      const keep = keepAt(progress, { col, row })
      return keep ? `Stronghold: ${keep.stronghold ?? 'Stronghold'} (${keep.col}, ${keep.row})` : 'Wilderness'
    }

    function showSelection(message?: string) {
      area.clear()
      highlight.setVisible(!!selection)
      if (placing) {
        const keep = placing === 'Keep'
        const plan = selection && trip.placement(selection.col, selection.row, placing)
        const available = plan && 'available' in plan ? plan.available : undefined
        const cost = costs[placing]
        let details = (keep ? 'Wooden Keep' : placing) + ' · 1 turn\n'
        if (placing === 'Road') details = 'Dirt Road · 1 turn\n2 tiles per turn on consecutive roads\n'
        else if (placing === 'Field') {
          details += 'Fertile grass away from mountains'
          if (includesSeeds(progress)) details += ' · Includes 3 seeds'
          details += '\n'
        } else details += cost.map(s => s.count + ' ' + s.item).join(' · ') + '\n'
        if (!selection && placing === 'Tree') details += 'Plant beside homes for +1 happiness\n'
        if (placing === 'Gate') details += 'Starts open · Hold to inspect\n'
        if (placing === 'Wall') details += 'Blocks passage\n'
        if (placing === 'Watchtower') details += `Sight ${watchtowerRadius} tiles\n`
        if (plan && 'supply' in plan && plan.supply) {
          details += 'Includes ' + plan.supply.count + ' ' + plan.supply.item + (plan.overflow ? ' on your tile' : '') + '\n'
        }
        if (available && cost.length) details += 'Pack + storage (' + storageRadius + ' tiles): ' +
          cost.map((s, i) => available[i] + ' ' + s.item).join(' · ') + '\n'
        if (keep) details += 'Influence: ' + influence + ' tiles\n'
        let confirm
        if (selection) {
          const { col, row } = selection
          const { x, y } = position(col, row)
          const reason = plan?.reason
          if (!reason) details += benefits(adjacency(world, selection, placing))
          if (keep && !reason) showInfluence(col, row)
          if ((placing === 'Hut' || placing === 'Bed') && !reason) details += hutLocation(col, row) + '\n'
          highlight.setPosition(x, y).setStrokeStyle(8, reason ? 0xda6456 : 0xffffff)
          details += (trip.inspect(col, row)?.tile.terrain ?? 'Unexplored') + ' (' + col + ', ' + row + ')\n' + (reason ?? 'Ready')
          if (!reason) confirm = confirmBuild
        } else details += placing === 'Bridge' ? 'Choose water between two open banks' :
          keep ? 'Choose adjacent grass or foothills' : 'Choose adjacent grass'
        return panel.show(details, { placement: { keep, confirm } })
      }
      const map = !!savedExploration
      if (!selection) return panel.show(undefined, { map })
      const { col, row, via } = selection
      const ground = position(col, row)
      highlight.setPosition(ground.x, ground.y)
      const view = trip.inspect(col, row)
      highlight.setStrokeStyle(6, view?.visible ? 0x22232a : 0xebe9df)
      let details = `Tile (${col}, ${row})\n`
      if (!view) return panel.show(details + 'Unexplored' + via, { map })
      const { terrain, elevation, landmark } = view.tile
      const { foe } = view
      if (foe && !map) {
        details += `${foe.kind} · Health ${foe.health}/${foe.max}\n${message ? message + '\n' : ''}`
        details += `You deal ${attackDamage} · It deals ${foe.damage}\n${terrain} · Elevation ${elevation}`
        if (!foe.inReach) details += '\nOut of reach. Stand beside it with clear corners.'
        return panel.show(details, { attack: foe.inReach ? () => {
          cancel()
          const result = trip.attack(col, row)
          showPlayer()
          draw()
          flash(col, row, 0xda6456)
          showSelection('defeated' in result && result.defeated ? foe.kind + ' defeated' : `Hit for ${attackDamage}`)
        } : undefined })
      }
      const site = view.tile.building && progress.buildings?.find(s => s.col === col && s.row === row)
      const level = site?.level ?? 1
      const plan = !map && site && planUpgrade(world, progress, site)
      const upgrade = plan ? { ...plan, confirm() {
        cancel()
        trip.upgrade(col, row)
        showPlayer()
        draw()
        showSelection()
      } } : undefined
      const nearby = site && trip.canReachBuilding(col, row)
      const dismantle = !map && site ? {
        label: site.name === 'Hut' ? housing[level].label : site.name === 'Field' ? farms[level].label :
          site.name === 'Keep' ? keeps[level].label : site.name,
        materials: refund(site),
        crop: site.crop?.item,
        stored: site.slots?.some(Boolean),
        confirm: nearby ? () => {
          cancel()
          const result = trip.dismantle(col, row)
          showPlayer()
          draw()
          showSelection(result.turns ? site.name + ' dismantled' : 'reason' in result ? result.reason : undefined)
        } : undefined,
      } : undefined
      const settlement = view.tile.building === 'Keep' && !map && strongholdAt(progress, selection)
      if (settlement) {
        const keep = keeps[level]
        showInfluence(col, row, keep.radius)
        details = (message ?? settlement.name) + '\n' + keep.label + ' · Level ' + level
        details += '\nInfluence: ' + keep.radius + ' tiles\nPopulation cap: ' + keep.cap + '\nManaged huts: ' + settlement.huts.length
        details += '\n' + terrain + ' · Elevation ' + elevation
        for (const hut of settlement.huts) details += '\n' + housing[hut.level ?? 1].label + ' (' + hut.col + ', ' + hut.row + ')'
        return panel.show(details, { upgrade, dismantle })
      }
      const bed = !map && trip.bedAt(col, row)
      if (bed) {
        details = (bed.home ? 'Home bed' : 'Bed') + ' · ' + hutLocation(col, row)
        if (message) details = message + '\n' + details
        if (bed.reason) details += '\n' + bed.reason
        return panel.show(details, { dismantle, bed: {
          setHome: bed.keep && !bed.home ? () => {
            if (trip.setHome(col, row)) save()
            showSelection()
          } : undefined,
          rest: bed.reason ? undefined : duration => {
            cancel()
            const result = trip.rest(col, row, duration)
            showPlayer()
            draw()
            showSelection(result.message)
          },
        } })
      }
      if (!map && isProcessor(view.tile.building)) {
        const name = view.tile.building
        const bonus = adjacency(world, selection, name)
        details += benefits(bonus)
        details += (message ?? name) + ' · ' + processors[name].map(output => {
          const inputs = recipes[output].map(({ item, count }) => count + ' ' + item).join(' · ')
          return inputs + ' → ' + bonus.output + ' ' + output
        }).join('\n')
        if (!trip.processorAt(col, row)) return panel.show(details + '\nMove adjacent on an open side.')
        return panel.show(details, { dismantle, operate: () => events.emit('operate', { name, col, row }) })
      }
      if (isStorage(view.tile.building) && !map) {
        const slots = trip.storageAt(col, row)
        details += (message ?? view.tile.building) + '\n'
        if (!slots) return panel.show(details + 'Move adjacent on an open side.')
        details += slots.filter(Boolean).length + '/' + slots.length + ' slots'
        return panel.show(details, { upgrade, dismantle, storage: {
          Deposit: progress.inventory, Withdraw: slots,
          move(action, index, count) {
            const moved = trip.moveStack(col, row, action, index, count)
            if (moved) save()
            showSelection(moved < count ? view.tile.building + ' · Destination full' : undefined)
          },
        } })
      }
      if (view.tile.building === 'Hut' && !map) {
        details += benefits(adjacency(world, selection, 'Hut'))
        details += housing[level].label + ' · Level ' + level + '\n' + hutLocation(col, row) + '\nHousing: ' + housing[level].beds + '\nDismantle · 1 turn'
        if (message) details += '\n' + message
        if (!nearby) details += '\nMove adjacent on an open side.'
        return panel.show(details, { upgrade, dismantle })
      }
      if (!view.visible) details += 'Remembered\n'
      if (view.tile.actor) details += view.tile.actor.kind + ' · Occupied\n'
      const { herbs, fishIn } = view.stock ?? {}
      if (herbs !== undefined) details += herbs ? 'Wild herbs\n' : 'Herbs · Already picked\n'
      if (fishIn !== undefined) {
        details += fishIn ? `Fish return in ${fishIn} ${fishIn === 1 ? 'turn' : 'turns'}\n` : 'Fish available\n'
      }
      if (view.deposit) {
        const { item, remaining } = view.deposit
        details += `${item} · ${remaining ? remaining + ' left' : 'Exhausted'}\n`
      }
      const field = !map && view.tile.building === 'Field' ? trip.fieldAt(col, row) : undefined
      if (field) {
        const { site, nearby, stage, remaining } = field
        details = site.crop ? site.crop.item + ' · ' + stage + (remaining ? ' · ' + remaining + ' turns' : '')
          : 'Field · Plant 1 seed · 1 turn'
        if (site.level) details = farms[site.level].label + ' +' + farms[site.level].bonus + ' per harvest\n' + details
        details = benefits(adjacency(world, site, 'Field')) + details
        if (!nearby) details += ' · Move closer'
        if (message) details += '\n' + message
      } else if (site?.name === 'Road') details += (level === 2 ? 'Paved Road' : 'Dirt Road') + ' · 2 tiles per turn\n'
      else if (site?.name === 'Watchtower') details += `Watchtower · Sight ${watchtowerRadius} tiles\n`
      else if (site?.name === 'Gate') {
        details += site.closed ? 'Gate · Closed\n' : 'Gate · Open\n'
        if (!nearby && !map) details += 'Stand beside the gate, then hold it to inspect.\n'
      } else if (view.tile.building && !message) details += view.tile.building + '\n'
      if (!map && site?.name === 'Tree') details += benefits(adjacency(world, site, 'Tree'))
      if (!field && message) details += message + '\n'
      if (view.tool) details += (view.tool.selected ? 'Tool: ' + view.tool.selected : 'Missing tool: ' + view.tool.missing) + '\n'
      if (!field) details += `${terrain} · Elevation ${elevation}\n${canStand(view.tile) ? 'Passable' : 'Impassable'}`
      if (col === player.col && row === player.row) details += '\n' + player.identity
      if (landmark === 'Riverside') details += '\nRiverside · Fertile soil'
      else if (landmark === 'Foothill site') details += '\nFoothill site · Defense'
      else if (landmark && landmark !== 'Surface ore') details += '\n' + landmark
      if (view.trees !== undefined) details += ` · ${view.trees} ${view.trees === 1 ? 'tree' : 'trees'}`
      details += via
      if (view.tile.encounter) details += '\nEncounter'
      const marked = pins.has(tileKey(col, row))
      if (savedExploration && marked) details += '\nCustom marker'
      function plant(item: Crop) {
        cancel()
        const result = trip.plant(col, row, item)
        showPlayer()
        draw()
        showSelection('reason' in result ? result.reason : undefined)
      }
      const action = field?.nearby && field.remaining === 0 ? 'harvest' : view.canMine ? 'mine' : view.canChop ? 'chop'
        : view.wild === 'Fish' ? 'fish' : view.wild === 'Herbs' ? 'forage' : undefined
      function harvest(hit = false) {
        if (!action) return
        cancel()
        const result = trip[action](col, row, hit)
        showPlayer()
        draw()
        showSelection('seeds' in result ? `+${result.count} ${result.item} · +${result.seeds} seed${result.seeds === 1 ? '' : 's'}` :
          'wood' in result ? `+${result.wood} wood` : 'item' in result ? `+${result.count} ${result.item.toLowerCase()}` : result.reason)
      }
      panel.show(details, {
        upgrade, dismantle,
        gate: nearby && site?.name === 'Gate' ? {
          closed: !!site.closed,
          toggle() {
            cancel()
            trip.toggleGate(col, row)
            showPlayer()
            draw()
            showSelection()
          },
        } : undefined,
        plant: field?.nearby && !field.site.crop ? plant : undefined,
        map, marked, harvest: action && { action, run: harvest },
        loot: view.loot && {
          pile: view.loot,
          take(item) {
            cancel()
            const result = trip.take(col, row, item)
            showPlayer()
            draw()
            showSelection('taken' in result ? `Picked up ${result.taken}` : 'Inventory full')
          },
        },
      })
    }
    function craft(recipe: Recipe, report: (reason?: string, strikes?: string) => void, site?: { col: number, row: number }) {
      const result = site ? trip.process(site.col, site.row, recipe) : trip.craft(recipe)
      if (result.turns) refreshInventory()
      report('reason' in result ? result.reason : undefined, strikeText)
    }
    function consume(slot: number) {
      if (trip.consume(slot).turns) refreshInventory()
    }
    function toggleTorch() {
      if (!trip.toggleTorch().changed) return
      updateVitals()
      save()
      refreshInventory()
    }
    function refreshInventory() {
      if (!savedExploration) showPlayer()
      draw()
      showSelection()
    }
    const pause = () => stop('Travel paused · App switched', true)
    const interrupt = (event: MouseEvent | KeyboardEvent) => {
      if (timer === undefined || event.target === this.game.canvas || (event instanceof KeyboardEvent && event.key !== 'Escape')) return
      event.preventDefault()
      event.stopImmediatePropagation()
      stop()
    }
    const listeners = new AbortController()
    const options = { capture: true, signal: listeners.signal }
    window.addEventListener('click', interrupt, options)
    window.addEventListener('keydown', interrupt, options)
    window.addEventListener('blur', pause, { signal: listeners.signal })
    document.addEventListener('visibilitychange', pause, options)
    this.game.events.on('blur', cancel)
    this.game.events.on('cancelGesture', cancel)
    this.game.events.on('lootChanged', refreshInventory)
    this.game.events.on('craft', craft)
    this.game.events.on('consume', consume)
    this.game.events.on('toggleTorch', toggleTorch)
    this.scale.on('resize', cancel)
    this.scale.on('resize', draw)
    this.events.once('shutdown', () => {
      clearTimeout(timer)
      listeners.abort()
      panel.unmount()
      this.game.events.off('blur', cancel)
      this.game.events.off('cancelGesture', cancel)
      this.game.events.off('lootChanged', refreshInventory)
      this.game.events.off('craft', craft)
      this.game.events.off('consume', consume)
      this.game.events.off('toggleTorch', toggleTorch)
      this.game.events.off('mapZoom', zoom)
      this.game.events.off('mapCenter', recenter)
      this.scale.off('resize', cancel)
      this.scale.off('resize', draw)
    })
    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (timer === undefined && !savedExploration && !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement)) send()
    })
  }
}
