import Phaser from 'phaser'

import terrain from '../assets/Environment/Terrain/Main/env_terrain_main.png'
import castle from '../assets/Environment/Buildings/Castle Small/env_buildings_castle_small.png'
import pines from '../assets/Environment/Terrain/Trees/env_trees_pines.png'

const artwork = { terrain, castle, pines }
const patch = [
  ['pines', 'pines', null],
  [null, 'castle', null],
  [null, null, 'pines'],
] as const
const halfWidth = 128
const halfHeight = 64
const top = 48
const center = 384
const dragThreshold = 24

function tileAt(pointer: Phaser.Input.Pointer) {
  const across = (pointer.worldX - center) / halfWidth
  const down = (pointer.worldY - top) / halfHeight
  // Half-open cells give shared edges and vertices a single owner.
  const col = Math.floor((down + across) / 2)
  const row = Math.floor((down - across) / 2)
  if (patch[row]?.[col] !== undefined) return { col, row }
}

export type Loading = number | { missing: string[], retry: () => void } | null

export class KeepScene extends Phaser.Scene {
  private readonly signal: () => void
  private readonly report: (state: Loading) => void
  private readonly inspection: HTMLElement

  constructor(signal: () => void, report: (state: Loading) => void, inspection: HTMLElement) {
    super('keep')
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
    let keep: Phaser.GameObjects.Image
    const tiles = patch.map((line, row) => line.map((scenery, col) => {
      const x = center + (col - row) * halfWidth
      const y = top + (col + row + 1) * halfHeight
      const ground = this.add.image(x, y, 'terrain')
      this.add.polygon(x, y, diamond).setOrigin(0).setStrokeStyle(2, 0x484848, 0.4)
      if (scenery) {
        const image = this.add.image(x, y + 22, scenery).setOrigin(0.5, 0.8).setScale(0.9).setDepth(y)
        if (scenery === 'castle') keep = image
      }
      return ground
    }))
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
      this.tweens.add({ targets: keep, y: keep.depth + 4, duration: 100, yoyo: true })
    }
    const camera = this.cameras.main
    camera.setBounds(0, 0, camera.width, camera.height)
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
      camera.setScroll(
        camera.clampX(anchor.x - offset.x / camera.zoom),
        camera.clampY(anchor.y - offset.y / camera.zoom),
      )
    }
    const zoom = (factor: number) => {
      cancel()
      setView(camera.zoom * factor, { x: camera.scrollX, y: camera.scrollY })
    }
    const recenter = () => {
      cancel()
      camera.setScroll(0, 0)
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
      const ground = tiles[row][col]
      highlight.setPosition(ground.x, ground.y).setVisible(true)
      label.value = `Tile (${col}, ${row})`
      close.hidden = false
      if (patch[row][col] === 'castle') send()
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
      if (!(event.target instanceof HTMLButtonElement)) send()
    })
  }
}
