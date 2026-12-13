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

test.each([[1280, 720], [360, 800], [390, 844], [800, 360], [844, 390]])(
  'one signal per activation at %i × %i and after remount',
  async (width, height) => {
    const hasTouch = width !== 1280
    const page = await browser.newPage({ viewport: { width, height }, hasTouch, isMobile: hasTouch })
    onTestFinished(() => page.close())
    page.setDefaultTimeout(4000)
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
      const session = await page.context().newCDPSession(page)
      const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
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
