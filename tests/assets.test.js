import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { beforeAll, expect, onTestFinished, test, vi } from 'vitest'

let browser
let url

beforeAll(async () => {
  const config = { build: { outDir: 'node_modules/.tmp/assets-test' }, logLevel: 'error' }
  vi.stubEnv('NODE_ENV', 'production')
  try {
    await build(config)
  } finally {
    vi.unstubAllEnvs()
  }
  const server = await preview({ ...config, base: '/demo/', preview: { port: 0 } })
  url = server.resolvedUrls.local[0]
  browser = await chromium.launch()
  return async () => {
    await browser.close()
    await server.close()
  }
}, 30000)

test.each([[1280, 720], [360, 800], [390, 844], [800, 360], [844, 390]])(
  'load terrain and retry missing artwork at %i × %i',
  async (width, height) => {
    const hasTouch = width !== 1280
    const page = await browser.newPage({ viewport: { width, height }, hasTouch, isMobile: hasTouch })
    onTestFinished(() => page.close())
    page.setDefaultTimeout(4000)
    const canvas = page.locator('canvas')
    const activate = target => hasTouch ? target.tap() : target.click()
    const terrain = '**/demo/assets/env_terrain_main*.png'
    let resume
    const pending = new Promise(resolve => { resume = resolve })
    await page.route(terrain, async route => {
      await pending
      await route.continue()
    })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByText(/^Loading [1-9]\d?%$/).waitFor()
    resume()
    await page.getByText('Tap the keep').waitFor()
    const ready = await canvas.screenshot()
    // Sample light ground to the left of the player.
    const { ground, pine, nameplate, marker, character, destination, blocked } = await page.evaluate(async png => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + png
      await image.decode()
      const context = document.createElement('canvas').getContext('2d')
      context.drawImage(image, 0, 0, 256, 160)
      const pixels = (x, y, w, h) => context.getImageData(x, y, w, h).data
      // Gold stands out from the grayscale map at every display scale.
      const hasGold = data => data.some((red, i) => i % 4 === 0 && red - data[i + 2] > 60)
      return {
        ground: [...pixels(110, 80, 1, 1)],
        pine: pixels(32, 94, 1, 1)[0],
        nameplate: hasGold(pixels(80, 1, 96, 14)),
        destination: hasGold(pixels(167, 118, 8, 8)),
        blocked: hasGold(pixels(39, 76, 8, 8)),
        marker: hasGold(pixels(108, 72, 40, 18)),
        character: pixels(122, 67, 12, 6).some(channel => channel < 110),
      }
    }, ready.toString('base64'))
    expect(ground.slice(0, 3).every(channel => channel > 180)).toBe(true)
    expect(pine).toBeLessThan(180)
    expect({ destination, blocked }).toEqual({ destination: true, blocked: false })
    expect({ nameplate, marker, character }).toEqual({ nameplate: true, marker: false, character: true })
    await page.route(terrain, route => route.fulfill({ status: 404 }))
    await page.reload()
    await page.getByText('Could not load terrain').waitFor()
    const original = await canvas.elementHandle()
    await page.unroute(terrain)
    await activate(page.getByRole('button', { name: 'Retry' }))
    await page.getByText('Tap the keep').waitFor()
    expect(await original.evaluate(node => node.isConnected)).toBe(true)
    expect((await canvas.screenshot()).equals(ready)).toBe(true)
    await activate(canvas)
    await page.getByText('Aldren (Human) Waldläufer').waitFor()
    expect(await canvas.count()).toBe(1)
  },
  15000,
)
