import { chromium } from 'playwright'
import { createServer } from 'vite'
import { beforeAll, expect, onTestFinished, test } from 'vitest'

let browser
let url

beforeAll(async () => {
  const server = await createServer({ server: { port: 0 } })
  await server.listen()
  url = server.resolvedUrls.local[0]
  browser = await chromium.launch()
  return async () => {
    await browser.close()
    await server.close()
  }
})

const devices = [[1280, 720, false], [360, 800, true], [390, 844, true], [800, 360, true], [844, 390, true]]

async function openPage(width, height, hasTouch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch, isMobile: hasTouch })
  onTestFinished(() => page.close())
  page.setDefaultTimeout(4000)
  return page
}

async function touchInput(page) {
  const session = await page.context().newCDPSession(page)
  return (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
}

test.each(devices)('zoom, pan to the edge and recenter at %i × %i', async (width, height, hasTouch) => {
  const page = await openPage(width, height, hasTouch)
  await page.goto(url)
  const canvas = page.locator('canvas')
  const activate = target => hasTouch ? target.tap() : target.click()
  const button = name => page.getByRole('button', { name })
  await activate(button('Zoom in'))
  const box = await canvas.boundingBox()
  const y = box.y + box.height / 2
  const start = box.x + box.width / 10
  const end = box.x + box.width * 0.9
  if (hasTouch) {
    const touch = await touchInput(page)
    await touch('touchStart', { x: start, y })
    await touch('touchMove', { x: end, y })
    await touch('touchEnd')
  } else {
    await page.mouse.move(start, y)
    await page.mouse.down()
    await page.mouse.move(end, y)
    await page.mouse.up()
  }
  await page.getByText('No tile selected').waitFor()
  await activate(canvas)
  await page.getByText('Tile (0, 2)').waitFor()
  if (hasTouch) await page.setViewportSize({ width: height, height: width })
  if (hasTouch) await activate(button('Recenter'))
  else await button('Recenter').press('Space')
  await activate(canvas)
  await page.getByText('Signals sent: 1').waitFor()
  await activate(button('Zoom out'))
  const reset = await canvas.boundingBox()
  const position = { x: reset.width / 6, y: reset.height / 2 }
  if (hasTouch) await canvas.tap({ position })
  else await canvas.click({ position })
  await page.getByText('Tile (0, 2)').waitFor()
}, 15000)

test.each([[360, 800], [800, 360]])('pinch around a tile at %i × %i', async (width, height) => {
  const page = await openPage(width, height, true)
  await page.goto(url)
  await page.getByText('Tap the keep').waitFor()
  const canvas = page.locator('canvas')
  const box = await canvas.boundingBox()
  const touch = await touchInput(page)
  const fingers = radius => [-radius, radius].map(dx => ({
    x: box.x + box.width / 4 + dx, y: box.y + box.height / 2,
  }))
  await touch('touchStart', ...fingers(32))
  await touch('touchMove', ...fingers(64))
  await touch('touchMove', ...fingers(32))
  await touch('touchEnd')
  await page.getByText('No tile selected').waitFor()
  await touch('touchStart', ...fingers(32))
  await touch('touchMove', ...fingers(64))
  await touch('touchEnd')
  await page.getByText('No tile selected').waitFor()
  const tap = fraction => canvas.tap({ position: { x: box.width * fraction, y: box.height / 2 } })
  await tap(0.375)
  await page.getByText('Tile (0, 2)').waitFor()
  await tap(0.75)
  await page.getByText('Signals sent: 1').waitFor()
}, 15000)

test.each([[1280, 959, false], ...devices])(
  'inspect a 3 × 3 patch at %i × %i',
  async (width, height, hasTouch) => {
    const page = await openPage(width, height, hasTouch)
    await page.goto(url)
    await page.getByText('Tap the keep').waitFor()
    const canvas = page.locator('canvas')
    const box = await canvas.boundingBox()
    const scale = box.width / 768
    const inspect = async (x, y, tile) => {
      const position = { x: x * scale, y: y * scale }
      if (hasTouch) await canvas.tap({ position })
      else await canvas.click({ position })
      await page.getByText('Tile ' + tile, { exact: true }).waitFor()
    }

    const initial = await canvas.screenshot()
    await inspect(128, 240, '(0, 2)')
    const selected = await canvas.screenshot()
    expect(selected.equals(initial)).toBe(false)
    await inspect(12, 12, '(0, 2)')
    expect((await canvas.screenshot()).equals(selected)).toBe(true)
    await inspect(384, 240, '(1, 1)')
    // Straddle the edge and corner beyond CSS pixel rounding on scaled screens.
    await inspect(448, 280, '(2, 1)')
    await inspect(384, 312, '(2, 2)')
    await inspect(384, 296, '(1, 1)')
    if (scale === 1) {
      // The shared edge and four-way corner belong to the forward tile.
      await inspect(448, 272, '(2, 1)')
      await inspect(384, 304, '(2, 2)')
      await page.mouse.move(box.x + 448, box.y + 282)
      await page.mouse.down()
      await page.mouse.move(box.x + 448, box.y + 262)
      await page.mouse.up()
      expect(await page.getByText('Tile (2, 2)').isVisible()).toBe(true)
      expect(await page.getByText('Signals sent: 2').isVisible()).toBe(true)
    }
  },
  15000,
)

test.each(devices)(
  'one signal per activation at %i × %i and after remount',
  async (width, height, hasTouch) => {
    const page = await openPage(width, height, hasTouch)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const canvas = page.locator('canvas')
    const activate = () => hasTouch ? canvas.tap() : canvas.click()
    const signals = count => page.getByText('Signals sent: ' + count, { exact: true }).waitFor()

    await page.goto(url, { timeout: 10000 })
    await activate()
    await signals(1)
    const box = await canvas.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    if (hasTouch) {
      const touch = await touchInput(page)
      await touch('touchStart', { x, y })
      await touch('touchCancel')
      await touch('touchStart', { x, y }, { x: x + 24, y })
      await touch('touchEnd')
    } else {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 100, y)
      await page.mouse.move(x, y)
      await page.mouse.up()
    }
    await activate()
    await signals(2)

    await page.goto(url + 'tests/remount.html')
    await activate()
    await signals(1)
    const original = await canvas.elementHandle()
    await page.evaluate(() => window.renderGame(1))
    await activate()
    await signals(2)
    expect(await original.evaluate(node => node.isConnected)).toBe(true)

    await page.evaluate(() => window.renderGame(2))
    await signals(0)
    await activate()
    await signals(1)
    await page.waitForFunction(node => node.parentNode === null, original)
    if (width < height) {
      await page.setViewportSize({ width: height, height: width })
      await activate()
      await signals(2)
    }
    expect(errors).toEqual([])
  },
  15000,
)
