import Phaser from 'phaser'

export class KeepScene extends Phaser.Scene {
  private readonly signal: () => void

  constructor(signal: () => void) {
    super('keep')
    this.signal = signal
  }

  create() {
    this.add.circle(188, 36, 16, 0xebe9df)
    for (const [x, y] of [[22, 38], [65, 17], [92, 48], [159, 24], [231, 53], [49, 64]]) {
      this.add.star(x, y, 4, 1, 3, 0xebe9df)
    }
    const land = this.add.graphics()
    land.fillStyle(0x444550)
    land.fillTriangle(-50, 125, 53, 65, 158, 125)
    land.fillTriangle(95, 125, 204, 74, 320, 125)
    land.fillStyle(0x17181e)
    land.fillEllipse(128, 160, 360, 98)
    for (const x of [6, 24, 39, 68, 184, 197, 226, 247]) {
      const top = 69 + (x % 23)
      land.fillTriangle(x - 15, 126, x, top, x + 15, 126)
    }

    const pixels = [
      '........4......',
      '........44444..',
      '........4444...',
      '........4......',
      '....44.44.44...',
      '....44444444...',
      '....23333322...',
      '....33133132...',
      '44.433133132.44',
      '444433333334444',
      '233223333322332',
      '313333111333132',
      '313331111133132',
      '333231111133332',
      '232331111132332',
    ]
    const colors = [0, 0x17181e, 0x777886, 0xbdbdc4, 0xebe9df]
    const keep = this.add.graphics({ x: 98, y: 53 })
    pixels.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== '.') keep.fillStyle(colors[Number(row[x])]).fillRect(x * 4, y * 4, 4, 4)
      }
    })
    keep.setInteractive(new Phaser.Geom.Rectangle(0, 0, 60, 60), Phaser.Geom.Rectangle.Contains)
    keep.input!.cursor = 'pointer'
    const send = () => {
      this.signal()
      this.tweens.add({ targets: keep, y: 47, duration: 100, yoyo: true })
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
