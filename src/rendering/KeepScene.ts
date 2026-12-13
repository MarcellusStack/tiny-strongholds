import Phaser from 'phaser'

import terrain from '../assets/Environment/Terrain/Main/env_terrain_main.png'
import castle from '../assets/Environment/Buildings/Castle Small/env_buildings_castle_small.png'

const artwork = { terrain, castle }
export type Loading = number | { missing: string[], retry: () => void } | null

export class KeepScene extends Phaser.Scene {
  private readonly signal: () => void
  private readonly report: (state: Loading) => void

  constructor(signal: () => void, report: (state: Loading) => void) {
    super('keep')
    this.signal = signal
    this.report = report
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

    this.add.image(128, 94, 'terrain').setScale(0.94)
    const keep = this.add.image(128, 68, 'castle').setScale(0.75)
    keep.setInteractive(new Phaser.Geom.Rectangle(35, 68, 180, 130), Phaser.Geom.Rectangle.Contains)
    this.report(null)
    keep.input!.cursor = 'pointer'
    const send = () => {
      this.signal()
      this.tweens.add({ targets: keep, y: 62, duration: 100, yoyo: true })
    }
    let pressed: Phaser.Input.Pointer | undefined
    const cancel = () => { pressed = undefined }
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      const multiTouch = 'touches' in pointer.event && pointer.event.touches.length > 1
      pressed = !multiTouch && over.includes(keep) ? pointer : undefined
    })
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer === pressed && pointer.getDistance() >= 8) cancel()
    })
    keep.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (pointer === pressed && !pointer.wasCanceled && pointer.getDistance() < 8) send()
      cancel()
    })
    this.game.events.on('blur', cancel)
    this.scale.on('resize', cancel)
    this.events.once('shutdown', () => {
      this.game.events.off('blur', cancel)
      this.scale.off('resize', cancel)
    })
    this.input.keyboard?.on('keydown-SPACE', send)
  }
}
