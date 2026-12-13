import Phaser from 'phaser'
import { type generateWorld, home, size } from '../world'

import terrain from '../assets/Environment/Terrain/Main/env_terrain_main.png'
import castle from '../assets/Environment/Buildings/Castle Small/env_buildings_castle_small.png'
import pines from '../assets/Environment/Terrain/Trees/env_trees_pines.png'

const artwork = { terrain, castle, pines }
const halfWidth = 128
const halfHeight = 64
const centerX = 384
const centerY = 240
const sceneryDepth = size * halfHeight + 1
const dragThreshold = 24

function gridOffset(x: number, y: number) {
  const across = x / halfWidth
  const down = y / halfHeight
  return { col: (down + across) / 2, row: (down - across) / 2 }
}

function tileAt(pointer: Phaser.Input.Pointer) {
  const offset = gridOffset(pointer.worldX - centerX, pointer.worldY - centerY)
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

export type Loading = number | { missing: string[], retry: () => void } | null

export class KeepScene extends Phaser.Scene {
  private readonly world: ReturnType<typeof generateWorld>
  private readonly signal: () => void
  private readonly report: (state: Loading) => void
  private readonly inspection: HTMLElement

  constructor(world: ReturnType<typeof generateWorld>, signal: () => void, report: (state: Loading) => void, inspection: HTMLElement) {
    super('keep')
    this.world = world
    this.signal = signal
    this.report = report
    this.inspection = inspection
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
    const scenery = (key: 'castle' | 'pines') => this.add.image(0, 0, key).setOrigin(0.5, 0.8).setScale(0.9)
    const place = (image: Phaser.GameObjects.Image, x: number, y: number) =>
      image.setPosition(x, y + 22).setDepth(sceneryDepth + y)
    const keep = place(scenery('castle'), centerX, centerY)
    const makeTile = () => ({
      ground: this.add.image(0, 0, 'terrain').setDepth(-2),
      border: this.add.polygon(0, 0, diamond).setOrigin(0).setStrokeStyle(2, 0x484848, 0.4).setDepth(-1),
      trees: scenery('pines'),
    })
    const pool: ReturnType<typeof makeTile>[] = []
    const draw = () => {
      // Include the overhang of pines rooted below the viewport.
      const width = centerX / camera.zoom + halfWidth
      const height = centerY / camera.zoom + halfHeight * 2
      const radius = gridOffset(width, height).col
      const focus = gridOffset(camera.scrollX, camera.scrollY)
      const first = (offset: number) => Math.max(0, Math.ceil(home + offset - radius))
      const last = (offset: number) => Math.min(size - 1, home + offset + radius)
      let used = 0
      for (let row = first(focus.row); row <= last(focus.row); row++) {
        for (let col = first(focus.col); col <= last(focus.col); col++) {
          const { x, y } = position(col, row)
          if (Math.abs(x - centerX - camera.scrollX) > width || Math.abs(y - centerY - camera.scrollY) > height) continue
          const tile = pool[used++] ??= makeTile()
          tile.ground.setPosition(x, y).setVisible(true)
          tile.border.setPosition(x, y).setVisible(true)
          place(tile.trees, x, y).setVisible(this.world[row][col] === 'pines')
        }
      }
      for (const tile of pool.slice(used)) {
        tile.ground.setVisible(false)
        tile.border.setVisible(false)
        tile.trees.setVisible(false)
      }
    }
    draw()
    const highlight = this.add.polygon(0, 0, diamond, 0x22232a, 0.2)
      .setOrigin(0).setStrokeStyle(6, 0x22232a).setVisible(false)
    const label = document.createElement('output')
    const close = document.createElement('button')
    close.textContent = 'Close'
    const clearSelection = () => {
      highlight.setVisible(false)
      label.value = 'No tile selected'
      close.hidden = true
    }
    close.onclick = clearSelection
    clearSelection()
    this.inspection.replaceChildren(label, close)
    this.report(null)
    const send = () => {
      this.signal()
      this.tweens.add({ targets: keep, y: centerY + 4, duration: 100, yoyo: true })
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
    const cancel = () => {
      pressed = undefined
      drag = undefined
      pinch = undefined
    }
    const setView = (level: number, anchor: Phaser.Types.Math.Vector2Like, offset = { x: 0, y: 0 }) => {
      camera.setZoom(Phaser.Math.Clamp(level, 1, 4))
      const focus = gridOffset(anchor.x - offset.x / camera.zoom, anchor.y - offset.y / camera.zoom)
      const clamp = (value: number) => Phaser.Math.Clamp(home + value, 0, size - 1)
      const point = position(clamp(focus.col), clamp(focus.row))
      camera.setScroll(point.x - centerX, point.y - centerY)
      draw()
    }
    const zoom = (factor: number) => {
      cancel()
      setView(camera.zoom * factor, { x: camera.scrollX, y: camera.scrollY })
    }
    const recenter = () => {
      cancel()
      setView(camera.zoom, { x: 0, y: 0 })
    }
    this.game.events.on('mapZoom', zoom)
    this.game.events.on('mapCenter', recenter)
    this.input.on('pointerupoutside', cancel)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const multiTouch = 'touches' in pointer.event && pointer.event.touches.length > 1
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
      const tile = tileAt(pointer)
      pressed = tile ? { pointer, ...tile } : undefined
    })
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pinch) {
        setView(pinch.scale * span(), pinch, midpointOffset())
        return
      }
      if (!drag || pointer !== drag.pointer || !pointer.isDown) return
      if (pressed && pointer.getDistance() < dragThreshold) return
      pressed = undefined
      setView(camera.zoom, drag, { x: pointer.x - pointer.downX, y: pointer.y - pointer.downY })
    })
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const tile = tileAt(pointer)
      const start = pressed
      cancel()
      if (!start || start.pointer !== pointer || pointer.wasCanceled || pointer.getDistance() >= dragThreshold) return
      if (tile?.col !== start.col || tile.row !== start.row) return
      const { col, row } = tile
      const ground = position(col, row)
      highlight.setPosition(ground.x, ground.y).setVisible(true)
      label.value = `Tile (${col}, ${row})`
      close.hidden = false
      if (this.world[row][col] === 'castle') send()
    })
    this.game.events.on('blur', cancel)
    this.scale.on('resize', cancel)
    this.events.once('shutdown', () => {
      this.inspection.replaceChildren()
      this.game.events.off('blur', cancel)
      this.game.events.off('mapZoom', zoom)
      this.game.events.off('mapCenter', recenter)
      this.scale.off('resize', cancel)
    })
    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (!(event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement)) send()
    })
  }
}
