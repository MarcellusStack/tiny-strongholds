import { chromium } from 'playwright'
import { createServer } from 'vite'
import { beforeAll, expect, onTestFinished, test } from 'vitest'
import { strongholdAt } from '../src/buildings/placement'
import { generateRegion, startingPlayer } from '../src/world'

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

async function openMap(width, height, hasTouch, query = '') {
  const page = await openPage(width, height, hasTouch)
  await page.goto(url + query, { timeout: 10000 })
  await page.getByText('Tap the keep').waitFor()
  const activate = (target, position) => hasTouch ? target.tap({ position }) : target.click({ position })
  const button = name => page.getByRole('button', { name, exact: true })
  return { page, canvas: page.locator('canvas'), activate, button }
}

async function canvasPosition(canvas, x, y) {
  const scale = (await canvas.boundingBox()).width / 768
  return { x: x * scale, y: y * scale }
}

const villagePosition = canvas => canvasPosition(canvas, 256, 176)

async function planJourney(width, height, hasTouch) {
  const { page, canvas, activate, button } = await openMap(width, height, hasTouch)
  await activate(button('World map'))
  await activate(canvas, await canvasPosition(canvas, 256, 304))
  await pauseClock(page)
  return { page, canvas, activate, button }
}

async function pauseClock(page) {
  const time = new Date('2026-01-01T12:00:00Z')
  await page.clock.install({ time })
  await page.clock.pauseAt(new Date(time.getTime() + 10000))
}

test.each(['Travel', 'Fast travel'])('%s reaches the woodland in three turns', async mode => {
  const { page, activate, button } = await planJourney(1280, 720, false)
  await activate(button(mode))
  if (mode === 'Fast travel') await activate(button('Confirm'))
  await page.clock.runFor(mode === 'Fast travel' ? 750 : 3000)
  await page.getByText('Arrived').waitFor()
  expect(await page.locator('.inspection output').innerText()).toContain('Tile (129, 132)')
  expect(await page.locator('.clock').innerText()).toContain('Day 1 · Turn 4 ·')
}, 15000)

test('resuming after one travel step reaches the same woodland on turn 4', async () => {
  const { page, activate, button } = await planJourney(1280, 720, false)
  await activate(button('Travel'))
  await page.clock.runFor(1000)
  await page.clock.resume()
  await page.reload()
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await activate(button('World map'))
  await page.getByText('Tile (129, 132)', { exact: false }).waitFor()
  await activate(button('Travel'))
  await page.getByText('Arrived').waitFor()
  expect(await page.locator('.inspection output').innerText()).toContain('Tile (129, 132)')
  expect(await page.locator('.clock').innerText()).toContain('Day 1 · Turn 4 ·')
}, 20000)

const journeys = devices.flatMap(device => ['Travel', 'Fast travel'].map(mode => [...device, mode]))

test.each(journeys)('stop at %i × %i (touch %s) during %s', async (width, height, hasTouch, mode) => {
  const { page, canvas, activate, button } = await planJourney(width, height, hasTouch)
  const fast = mode === 'Fast travel'
  await activate(button(mode))
  if (fast) {
    await page.getByRole('dialog').getByText(/several turns/i).waitFor()
    await activate(button('Cancel'))
    await page.clock.runFor(1000)
    await activate(button(mode))
    await activate(button('Confirm'))
  }
  const stop = button('Stop')
  await stop.waitFor()
  const box = await stop.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(height)
  if (hasTouch) {
    const touch = await touchInput(page)
    const bounds = await canvas.boundingBox()
    await touch('touchStart', { x: bounds.x + 80, y: bounds.y + 80 })
    await touch('touchCancel')
    expect(await stop.isVisible()).toBe(true)
  }
  await page.clock.runFor(fast ? 250 : 1000)
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  if (width === 360) await activate(stop)
  else if (width === 390) await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  else if (width === 800) await page.keyboard.press('Escape')
  else await activate(canvas, await canvasPosition(canvas, 256, 304))
  await page.getByText(/Travel (stopped|paused)/).waitFor()
  await page.clock.runFor(1100)
  expect(await page.locator('.inspection output').innerText()).toContain('Tile (129, 130)')
  expect(await page.locator('.clock').innerText()).toContain('Day 1 · Turn 2 ·')
}, 15000)

test.each(devices)('mark discoveries without moving at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate, button } = await openMap(width, height, hasTouch)
  const select = async (x, y) => activate(canvas, await canvasPosition(canvas, x, y))
  const details = page.locator('.inspection output')
  await select(384, 240)
  const initial = await details.innerText()
  await activate(button('World map'))
  await select(64, 400)
  expect(await details.innerText()).toContain('Unexplored')
  expect(await button('Add marker').count()).toBe(0)
  await select(352, 224)
  expect(await details.innerText()).toContain('Trading village')
  await activate(button('Add marker'))
  if (hasTouch) await page.setViewportSize({ width: height, height: width })
  const remove = button('Remove marker')
  await remove.waitFor()
  const bounds = await remove.boundingBox()
  expect(bounds.width).toBeGreaterThanOrEqual(44)
  expect(bounds.height).toBeGreaterThanOrEqual(44)
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(page.viewportSize().height)
  if (hasTouch) {
    const touch = await touchInput(page)
    const box = await canvas.boundingBox()
    await touch('touchStart', { x: box.x + box.width / 2, y: box.y + box.height / 2 })
    await touch('touchCancel')
    expect(await details.innerText()).toContain('Custom marker')
  }
  await activate(button('Zoom in'))
  await activate(button('Back'))
  expect(await details.innerText()).toBe(initial)
  await select(256, 176)
  expect(await details.innerText()).toContain('Trading village')
  await activate(button('World map'))
  await activate(button('Zoom out'))
  const flag = await canvasPosition(canvas, 368, 232)
  await activate(canvas, { x: flag.x + 4, y: flag.y - 19 })
  expect(await details.innerText()).toContain('Custom marker')
  await activate(button('Remove marker'))
  expect(await details.innerText()).not.toContain('Custom marker')
  await activate(button('Back'))
  await page.getByText('Day 1 · Turn 1 · Daylight').waitFor()
}, 20000)

async function touchInput(page) {
  const session = await page.context().newCDPSession(page)
  return (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
}

async function dragAcrossMap(page, hasTouch, start, end, y, endY = y) {
  if (hasTouch) {
    const touch = await touchInput(page)
    await touch('touchStart', { x: start, y })
    await touch('touchMove', { x: end, y: endY })
    await touch('touchEnd')
  } else {
    await page.mouse.move(start, y)
    await page.mouse.down()
    await page.mouse.move(end, endY)
    await page.mouse.up()
  }
}

test.each(devices)('preview a woodland shortcut and take the village road at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch)
  const details = page.locator('.inspection output')
  const woods = await canvasPosition(canvas, 640, 112)
  if (hasTouch) {
    const touch = await touchInput(page)
    const box = await canvas.boundingBox()
    const point = { x: box.x + woods.x, y: box.y + woods.y }
    await touch('touchStart', point)
    await touch('touchCancel')
    await page.getByText('No tile selected').waitFor()
    await page.getByText('Day 1 · Turn 1 · Daylight').waitFor()
    await touch('touchStart', point)
    await page.waitForTimeout(600)
    await touch('touchEnd')
  } else {
    await canvas.click({ position: woods, delay: 600 })
  }
  expect(await details.innerText()).toBe('Tile (129, 126)\nUnexplored\nVia (129, 127) · 1 turn')
  if (hasTouch) await page.setViewportSize({ width: height, height: width })
  await page.getByText('Via (129, 127)').waitFor()
  await page.getByText('Day 1 · Turn 1 · Daylight').waitFor()
  await activate(canvas, await canvasPosition(canvas, 128, 368))
  expect(await details.innerText()).toMatch(/^Tile \(129, 130\).*Road.*Waldläufer/s)
  await page.getByText('Day 1 · Turn 2 · Daylight').waitFor()
  await activate(page.getByRole('button', { name: 'Wait 1 turn' }))
  await page.getByText('Day 1 · Turn 3 · Daylight').waitFor()
  expect(await details.innerText()).toContain('Tile (129, 130)')
  await page.reload()
  await page.getByText('No tile selected').waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Day 1 · Turn 3 ·')
  await activate(canvas)
  expect(await details.innerText()).toMatch(/^Tile \(129, 130\).*Waldläufer/s)
  await Promise.all([page.waitForEvent('load'), activate(page.getByRole('button', { name: 'Start' }))])
  await page.getByText('No tile selected').waitFor()
  await activate(canvas, await canvasPosition(canvas, 640, 112))
  expect(await details.innerText()).toMatch(/^Tile \(129, 126\).*Woodland.*Waldläufer/s)
  expect(await details.innerText()).toContain('Tool: Axe')
  await page.reload()
  await page.getByText('No tile selected').waitFor()
  await activate(canvas)
  expect(await details.innerText()).toContain('Tool: Axe')
  await page.getByText('Day 1 · Turn 2 · Daylight').waitFor()
}, 25000)

test.each(devices)('time a swing and resume with the bonus at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  await activate(canvas, await canvasPosition(canvas, 512, 176))
  const manual = button('Manual chop · 1 turn')
  await pauseClock(page)
  await activate(manual)
  await activate(button('Cancel'))
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await activate(manual)
  await activate(button('Swing'))
  await page.getByText('+2 wood').waitFor()
  await activate(manual)
  if (touch) await page.setViewportSize({ width: height, height: width })
  await page.clock.runFor(1000)
  await page.getByText('Swing now!').waitFor()
  await activate(button('Swing'))
  await page.clock.resume()
  await page.getByText('+3 wood').waitFor()
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 4 ·').waitFor()
  await activate(canvas)
  await page.getByText('1 tree').waitFor()
  await activate(button('Inventory'))
  await button('Slot 2: Wood × 13').waitFor()
}, 25000)

test.each(devices)('chop woodland and reopen the clearing at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate, button } = await openMap(width, height, hasTouch)
  await activate(canvas, await canvasPosition(canvas, 512, 176))
  const details = page.locator('.inspection output')
  expect(await details.innerText()).toContain('3 trees')
  const chop = button('Quick chop · 1 turn')
  const box = await chop.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(height)
  await activate(chop)
  expect(await details.innerText()).toContain('2 trees')
  if (hasTouch) await page.setViewportSize({ width: height, height: width })
  expect(await details.innerText()).toContain('+2 wood')
  const selection = await page.locator('.selection').boundingBox()
  expect(selection.y + selection.height).toBeLessThanOrEqual(page.viewportSize().height)
  await page.reload()
  await page.getByText('Day 1 · Turn 3 ·').waitFor()
  await activate(canvas)
  expect(await details.innerText()).toContain('2 trees')
  await activate(chop)
  await activate(chop)
  await page.reload()
  await page.getByText('Day 1 · Turn 5 ·').waitFor()
  await activate(canvas)
  expect(await details.innerText()).toMatch(/Grass.*0 trees/s)
  expect(await chop.count()).toBe(0)
  await activate(button('Inventory'))
  await button('Slot 2: Wood × 14').waitFor()
  await activate(page.getByRole('dialog', { name: 'Inventory' }).getByRole('button', { name: 'Close' }))
  await activate(canvas, await canvasPosition(canvas, 256, 304))
  const wait = button('Wait 1 turn')
  await wait.evaluate(control => {
    for (let i = 0; i < 18; i++) control.click()
  })
  await page.getByText('Day 1 · Turn 24 ·').waitFor()
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 24 ·').waitFor()
  await activate(wait)
  await activate(canvas, await canvasPosition(canvas, 512, 176))
  expect(await details.innerText()).toMatch(/Woodland.*1 tree$/s)
  await activate(chop)
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 27 ·').waitFor()
  await activate(canvas)
  expect(await details.innerText()).toMatch(/Grass.*0 trees/s)
}, 25000)

test.each(devices)('wait through dusk and dawn with a tile selected at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch, '?seed=Aldren')
  await activate(page.getByRole('button', { name: 'Zoom out' }))
  await activate(canvas, await canvasPosition(canvas, 64, 400))
  const details = page.locator('.inspection output')
  await page.getByText('Tile (129, 133)').waitFor()
  const daylight = await details.innerText()
  const wait = page.getByRole('button', { name: 'Wait 1 turn' })
  const advance = turns => wait.evaluate((button, count) => {
    for (let i = 0; i < count; i++) button.click()
  }, turns)
  // Sample the adjacent tile, which stays in sight even at night.
  const brightness = async () => page.evaluate(async png => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + png
    await image.decode()
    const context = document.createElement('canvas').getContext('2d')
    context.drawImage(image, image.width * 7 / 12 - 5, image.height * 17 / 30 - 5, 10, 10, 0, 0, 1, 1)
    return context.getImageData(0, 0, 1, 1).data[0]
  }, (await canvas.screenshot()).toString('base64'))
  const daylightLevel = await brightness()
  await advance(39)
  await page.getByText('1 turn to dusk').waitFor()
  const dusk = await brightness()
  expect(dusk).toBeLessThan(daylightLevel)
  await activate(wait)
  await page.getByText('20 turns to dawn').waitFor()
  expect(await details.innerText()).toContain('Remembered')
  await activate(page.getByRole('button', { name: 'World map' }))
  await activate(canvas, await canvasPosition(canvas, 224, 320))
  expect(await details.innerText()).toContain('Remembered')
  await activate(page.getByRole('button', { name: 'Add marker' }))
  expect(await details.innerText()).toContain('Custom marker')
  await activate(page.getByRole('button', { name: 'Back' }))
  const night = await brightness()
  expect(night).toBeLessThan(dusk)
  await advance(19)
  await page.getByText('1 turn to dawn').waitFor()
  await activate(wait)
  await page.getByText('Day 2 · Turn 1 · Daylight').waitFor()
  expect(await details.innerText()).toBe(daylight)
  expect(await brightness()).toBe(daylightLevel)
}, 20000)

test.each([16, 100])('displaying a frame every %i ms leaves action costs unchanged', async frameMs => {
  const page = await openPage(1280, 720, false)
  await page.addInitScript(ms => {
    window.requestAnimationFrame = callback => setTimeout(() => callback(performance.now()), ms)
    window.cancelAnimationFrame = clearTimeout
  }, frameMs)
  await page.goto(url)
  await page.getByText('No tile selected').waitFor()
  await page.locator('canvas').click({ position: { x: 512, y: 304 } })
  await page.getByRole('button', { name: 'Wait 1 turn' }).click()
  await page.getByRole('button', { name: 'Recenter' }).click()
  await page.locator('canvas').click()
  expect(await page.locator('.inspection output').innerText()).toContain('Tile (130, 128)')
  expect(await page.getByText('Day 1 · Turn 3 · Daylight').isVisible()).toBe(true)
}, 25000)

test.each(devices)('walk once per destination and recenter at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch)
  const details = page.locator('.inspection output')
  const step = await canvasPosition(canvas, 512, 304)
  const box = await canvas.boundingBox()
  if (hasTouch) {
    const touch = await touchInput(page)
    await touch('touchStart', { x: box.x + step.x, y: box.y + step.y })
    await page.waitForTimeout(600)
    await touch('touchEnd')
  } else {
    await canvas.click({ position: step, delay: 600 })
  }
  expect(await details.innerText()).toMatch(/^Tile \(130, 128\).*Passable$/s)
  for (let tap = 0; tap < 3; tap++) await activate(canvas, step)
  expect(await details.innerText()).toMatch(/^Tile \(130, 128\).*Waldläufer/s)
  await activate(canvas, await canvasPosition(canvas, 128, 240))
  expect(await details.innerText()).not.toContain('Waldläufer')
  await activate(page.getByRole('button', { name: 'Recenter' }))
  await activate(canvas)
  expect(await details.innerText()).toMatch(/^Tile \(130, 128\).*Waldläufer/s)
  await activate(canvas, await canvasPosition(canvas, 384, 112))
  expect(await details.innerText()).toMatch(/^Tile \(129, 127\).*Waldläufer/s)
}, 15000)

test.each(devices)('restart and share a seeded map at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch)
  const seed = page.getByLabel('Seed', { exact: true })
  const start = page.getByRole('button', { name: 'Start' })
  const restart = async value => {
    await seed.fill(value)
    await Promise.all([page.waitForEvent('load'), activate(start)])
    await page.getByText('No tile selected').waitFor()
    expect(await seed.inputValue()).toBe(value)
    const initial = await canvas.screenshot()
    await activate(canvas)
    const details = page.locator('.inspection output')
    expect(await details.innerText()).toContain('Passable\nAldren (Human) Waldläufer')
    expect((await canvas.screenshot()).equals(initial)).toBe(false)
    await activate(canvas, await canvasPosition(canvas, 512, 304))
    expect(await details.innerText()).toMatch(/^Tile \(130, 128\).*\n.*\nPassable\nAldren/)
    await activate(canvas, await canvasPosition(canvas, 384, 202))
    expect(await details.innerText()).toContain('Aldren (Human) Waldläufer')
    await activate(canvas, await villagePosition(canvas))
    expect(await details.innerText()).toContain('Trading village')
    return initial
  }
  const initial = await restart('Pine & Oak')
  await page.getByText('Signals sent: 1').waitFor()
  expect((await restart('Pine & Oak')).equals(initial)).toBe(true)
  const clock = await page.locator('.clock').innerText()
  await page.reload()
  await page.getByText('Signals sent: 0').waitFor()
  await page.getByText('No tile selected').waitFor()
  expect(await page.locator('.clock').innerText()).toBe(clock)
  await activate(canvas)
  expect(await page.locator('.inspection output').innerText()).toMatch(/^Tile \(129, 128\).*Waldläufer/s)
  expect((await restart('Aldren')).equals(initial)).toBe(false)
}, 30000)

test.each(devices)('switch independent worlds with the same seed at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate, button } = await openMap(width, height, hasTouch)
  const visit = async target => {
    await Promise.all([page.waitForEvent('load'), activate(target)])
    await page.getByText('No tile selected').waitFor()
  }
  const village = async () => {
    await activate(button('World map'))
    await activate(canvas, await canvasPosition(canvas, 352, 224))
  }
  await village()
  await activate(button('Add marker'))
  await visit(button('Start'))
  await activate(button('Wait 1 turn'))
  await activate(button('Worlds'))
  const dialog = page.getByRole('dialog', { name: 'Worlds' })
  if (hasTouch) await page.setViewportSize({ width: height, height: width })
  else {
    await dialog.getByRole('link').press('Space')
    await activate(button('Close'))
    await page.getByText('Signals sent: 0').waitFor()
    await activate(button('Worlds'))
  }
  await visit(dialog.getByRole('link', { name: /Hedgelands.*Day 1 · Turn 1/ }))
  await page.reload()
  await page.getByText('Day 1 · Turn 1 ·').waitFor()
  await village()
  await button('Remove marker').waitFor()
  await activate(button('Worlds'))
  await visit(dialog.getByRole('link', { name: /Hedgelands.*Day 1 · Turn 2/ }))
  await page.reload()
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await village()
  await button('Add marker').waitFor()
}, 30000)

test('Start creates another fresh world after Back, including before the first turn', async () => {
  const { page, button } = await openMap(1280, 720, false)
  async function start() {
    await Promise.all([page.waitForEvent('load'), button('Start').click()])
    await page.getByText('No tile selected').waitFor()
  }
  await start()
  const first = page.url()
  await page.goBack()
  await start()
  expect(page.url()).not.toBe(first)
  await button('Worlds').click()
  await page.getByRole('link').filter({ hasText: '#' }).waitFor()
  expect(await page.getByRole('link').count()).toBe(2)
}, 20000)

const legacy = {
  version: 1, generation: 1, seed: '7', revision: 4, elapsed: 12,
  randomState: 384512780, player: { col: 129, row: 128, identity: 'Aldren (Human) Waldläufer' },
  buildings: [{ name: 'Keep', col: 130, row: 128 }],
  memory: [[34183, { terrain: 'Brush', elevation: 0, passable: true }]], pins: [34183],
}

async function legacySlot(page, { write } = {}) {
  return page.evaluate(value => new Promise((resolve, reject) => {
    const request = indexedDB.open('tiny-strongholds')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('worlds', value ? 'readwrite' : 'readonly')
      const store = tx.objectStore('worlds')
      const key = ['7', 'legacy']
      if (value) store.put({ ...value, memory: new Map(value.memory), pins: new Set(value.pins) }, key)
      const read = store.get(key)
      tx.oncomplete = () => {
        const save = read.result
        resolve({ ...save, memory: [...save.memory], pins: [...save.pins] })
      }
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  }), write)
}

const fishingTrips = devices.flatMap(device => ['Quick', 'Early', 'Bite'].map(mode => [...device, mode]))

test.each(fishingTrips)('fish and forage at %i × %i (touch %s, %s)', async (width, height, touch, mode) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  await legacySlot(page, { write: { ...legacy, player: { ...legacy.player, col: 140, row: 126 } } })
  await activate(button('Worlds'))
  await activate(page.getByRole('link', { name: /#legacy/ }))
  await page.getByText('Day 1 · Turn 13 ·').waitFor()
  await activate(canvas)
  const forage = button('Quick forage · 1 turn')
  const fish = button(mode === 'Quick' ? 'Quick fish · 1 turn' : 'Manual fish · 1 turn')
  const count = mode === 'Bite' ? 2 : 1
  await activate(forage)
  await page.getByText('Herbs · Already picked').waitFor()
  expect(await forage.count()).toBe(0)
  await activate(canvas, await canvasPosition(canvas, 512, 304))
  await fish.waitFor()
  if (touch) await page.setViewportSize({ width: height, height: width })
  const box = await fish.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height)
  if (mode !== 'Quick') await pauseClock(page)
  await activate(fish)
  if (mode !== 'Quick') {
    if (mode === 'Bite') {
      await page.clock.runFor(1000)
      await page.getByText('Bite! Reel now!').waitFor()
    }
    await activate(button('Reel'))
    await page.clock.resume()
    await page.getByText(`+${count} fish`).waitFor()
  }
  await page.getByText('Fish return in 10 turns').waitFor()
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 15 ·').waitFor()
  await activate(canvas)
  await page.getByText('Herbs · Already picked').waitFor()
  await activate(canvas, await canvasPosition(canvas, 512, 304))
  await page.getByText('Fish return in 10 turns').waitFor()
  expect(await fish.count()).toBe(0)
  await activate(button('Inventory'))
  await button('Slot 4: Herbs × 1').waitFor()
  await button(`Slot 5: Fish × ${count}`).waitFor()
}, 25000)

test.each(devices)('mine stone and exhaust surface ore at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  await legacySlot(page, { write: { ...legacy, player: { ...legacy.player, col: 133, row: 97 } } })
  await activate(button('Worlds'))
  await activate(page.getByRole('link', { name: /#legacy/ }))
  await page.getByText('Day 1 · Turn 13 ·').waitFor()
  await activate(canvas)
  const details = page.locator('.inspection output')
  expect(await details.innerText()).toMatch(/Stone · 3 left.*Tool: Pickaxe/s)
  const mine = button('Quick mine · 1 turn')
  await activate(mine)
  expect(await details.innerText()).toContain('+1 stone')
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 14 ·').waitFor()
  await activate(canvas)
  expect(await details.innerText()).toContain('Stone · 2 left')
  await activate(canvas, await canvasPosition(canvas, 512, 304))
  expect(await details.innerText()).toMatch(/Iron ore · 3 left.*Tool: Pickaxe/s)
  await pauseClock(page)
  await activate(button('Manual mine · 1 turn'))
  await activate(page.getByRole('button', { name: /^Rock \d$/ }).first())
  await page.getByText('+1 iron ore').waitFor()
  await page.getByText('Day 1 · Turn 16 ·').waitFor()
  if (touch) await page.setViewportSize({ width: height, height: width })
  expect(await details.innerText()).toContain('Iron ore · 2 left')
  const box = await mine.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height)
  await activate(button('Manual mine · 1 turn'))
  await activate(page.getByRole('button', { name: /Rock \d marked/ }))
  await page.clock.resume()
  await page.getByText('+2 iron ore').waitFor()
  await activate(mine)
  expect(await details.innerText()).toContain('Iron ore · Exhausted')
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 18 ·').waitFor()
  await activate(canvas)
  expect(await details.innerText()).toContain('Iron ore · Exhausted')
  expect(await mine.count()).toBe(0)
  await activate(button('Inventory'))
  await button('Slot 3: Stone × 5').waitFor()
  await button('Slot 4: Iron ore × 4').waitFor()
}, 25000)

test.each(devices)('open a settled version 1 world at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  await legacySlot(page, { write: legacy })
  await activate(button('Worlds'))
  await activate(page.getByRole('link', { name: /#legacy/ }))
  await page.getByText('Day 1 · Turn 13 ·').waitFor()
  const migrated = await legacySlot(page)
  expect(migrated).toEqual({ ...legacy, version: 7, torchLit: false, torchTurns: 30, health: 100, hunger: 100, perceptionTurns: 0,
    actors: expect.arrayContaining([expect.objectContaining({ kind: 'Zombie' }), expect.objectContaining({ kind: 'Wolf' })]),
    trees: {}, revision: 5, gold: 0, toolBelt: ['Axe', 'Pickaxe', 'Fishing rod'],
    inventory: [{ item: 'Bread', count: 6 }, { item: 'Wood', count: 8 }, { item: 'Stone', count: 4 }, ...Array(9).fill(null)],
    regions: [
    { name: 'Hedgelands', col: 0, row: 0 }, { name: 'Briarwood', col: 256, row: 0 },
  ] })
  await page.reload()
  await page.getByText('Day 1 · Turn 13 ·').waitFor()
  expect(await legacySlot(page)).toEqual(migrated)
  await activate(canvas, await canvasPosition(canvas, 448, 280))
  await page.getByText('Foothills · Elevation 1').waitFor()
}, 20000)

test('aborted upgrade leaves the old world intact until retry', async () => {
  const { page, activate, button } = await openMap(360, 800, true)
  await legacySlot(page, { write: legacy })
  await page.addInitScript(() => {
    if (sessionStorage.interrupted) return
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args)
      sessionStorage.interrupted = 'yes'
      request.onsuccess = () => this.transaction.abort()
      return request
    }
  })
  await page.goto(url + '?seed=7&world=legacy')
  await page.getByText(/Original save kept/).waitFor()
  expect(await legacySlot(page)).toEqual(legacy)
  await activate(button('Retry'))
  await page.getByText('Day 1 · Turn 13 ·').waitFor()
  expect((await legacySlot(page)).version).toBe(7)
}, 20000)

test.each([
  ['newer', { ...legacy, version: 8 }, /compatible game version/],
  ['damaged', { ...legacy, player: null }, /Original save kept/],
  ['damaged woodland', {
    ...legacy, version: 5, trees: { 32896: 0 }, gold: 0, inventory: Array(12).fill(null), toolBelt: [],
    regions: [{ name: 'Hedgelands', col: 0, row: 0 }, { name: 'Briarwood', col: 256, row: 0 }],
  }, /Original save kept/],
])('a %s local world stays intact on failed load', async (_, original, message) => {
  const { page } = await openMap(1280, 720, false)
  await legacySlot(page, { write: original })
  await page.goto(url + '?seed=7&world=legacy')
  await page.getByText(message).waitFor()
  expect(await legacySlot(page)).toEqual(original)
}, 20000)

test.each(devices)('transfer a manual save at %i × %i', async (width, height, touch) => {
  const source = await openMap(width, height, touch, '?seed=7&world=traveler')
  const { page, activate, button } = source
  await activate(button('Wait 1 turn'))
  await activate(button('Worlds'))
  await activate(button('Save manually'))
  await page.getByText('Manual save · Day 1 · Turn 2').waitFor()
  await activate(button('Close'))
  await activate(button('Wait 1 turn'))
  await page.reload()
  await page.getByText('Day 1 · Turn 3 ·').waitFor()
  await activate(button('Worlds'))
  const [file] = await Promise.all([page.waitForEvent('download'), activate(button('Export'))])
  const target = await openMap(width, height, touch)
  await target.activate(target.button('Worlds'))
  const [chooser] = await Promise.all([
    target.page.waitForEvent('filechooser'), target.activate(target.button('Import file')),
  ])
  await chooser.setFiles(await file.path())
  await target.page.getByText('Day 1 · Turn 2 ·').waitFor()
  expect(new URL(target.page.url()).searchParams.get('world')).toBe('traveler')
  expect(await target.page.getByLabel('Seed').inputValue()).toBe('7')
}, 30000)

test.each(devices)('a wolf approaches on wait and stays after reload at %i × %i', async (width, height, touch) => {
  const { page, activate, button, canvas } = await openMap(width, height, touch)
  const seed = 'Hedgelands'
  const file = {
    seed, id: 'scout', version: 1, generation: 1, elapsed: 3, memory: [], pins: [],
    randomState: generateRegion(seed).randomState, player: { ...startingPlayer, col: 25, row: 2 },
  }
  await activate(button('Worlds'))
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), activate(button('Import file'))])
  await chooser.setFiles({ name: 'scout.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await page.getByText('Day 1 · Turn 4 ·').waitFor()
  const east = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  await activate(button('Wait 1 turn'))
  await page.getByText('Day 1 · Turn 5 ·').waitFor()
  await activate(button('Recenter'))
  for (const reload of [false, true]) {
    if (reload) {
      await page.reload()
      await page.getByText('Tap the keep').waitFor()
    }
    await east()
    await page.getByText('Wolf · Health 20/20').waitFor()
    expect(await page.locator('.inspection output').innerText()).toContain('Tile (26, 2)')
    expect(await page.locator('.clock').innerText()).toContain('Day 1 · Turn 5 ·')
  }
}, 20000)

async function meetZombie(width, height, touch, overrides) {
  const view = await openMap(width, height, touch)
  const { page, activate, button, canvas } = view
  const seed = '7'
  const { actors, randomState } = generateRegion(seed)
  // This zombie spawns on open grass.
  const zombie = actors.find(({ col, row }) => col === 69 && row === 181)
  const file = {
    seed, id: 'fight', version: 7, generation: 1, elapsed: 0, memory: [], pins: [], randomState, actors: [zombie],
    regions: [{ name: 'Hedgelands', col: 0, row: 0 }, { name: 'Briarwood', col: 256, row: 0 }],
    inventory: Array(12).fill(null), gold: 0, toolBelt: [], trees: {}, health: 100, hunger: 100, perceptionTurns: 0,
    torchLit: false, torchTurns: 30, player: { ...startingPlayer, col: zombie.col - 1, row: zombie.row }, ...overrides,
  }
  await activate(button('Worlds'))
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), activate(button('Import file'))])
  await chooser.setFiles({ name: 'fight.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await page.waitForURL(/world=fight/)
  await page.getByText(`Health ${file.health} ·`).waitFor()
  const reload = async () => {
    await page.waitForFunction(() => !document.querySelector('form button').disabled)
    await page.reload()
  }
  return { ...view, reload, zombie, east: async () => activate(canvas, await canvasPosition(canvas, 512, 304)) }
}

test.each(devices)('fight a zombie across a reload and claim its tile at %i × %i', async (width, height, touch) => {
  const { page, activate, button, reload, zombie, east } = await meetZombie(width, height, touch)
  const vitals = page.locator('.vitals')
  const attack = button('Attack · 1 turn')
  await east()
  await page.getByText('Zombie · Health 30/30').waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Turn 1 ·')
  if (touch) await page.setViewportSize({ width: height, height: width })
  const box = await attack.boundingBox()
  const view = page.viewportSize()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.x + box.width).toBeLessThanOrEqual(view.width)
  expect(box.y + box.height).toBeLessThanOrEqual(view.height)
  await activate(attack)
  await page.getByText('Zombie · Health 20/30').waitFor()
  expect(await vitals.innerText()).toMatch(/Health 92 .*Zombie hit you · −8 health/s)
  await reload()
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await page.getByText('Health 92 ·').waitFor()
  await east()
  await page.getByText('Zombie · Health 20/30').waitFor()
  await activate(attack)
  await page.getByText('Zombie · Health 10/30').waitFor()
  await activate(attack)
  await page.getByText('Zombie defeated').waitFor()
  expect(await attack.count()).toBe(0)
  expect(await vitals.innerText()).not.toContain('hit you')
  await reload()
  await page.getByText('Day 1 · Turn 4 ·').waitFor()
  await east()
  await page.getByText('Day 1 · Turn 5 ·').waitFor()
  expect(await page.locator('.inspection output').innerText()).toContain(`Tile (${zombie.col}, ${zombie.row})`)
  expect(await vitals.innerText()).toContain('Health 84 ·')
}, 30000)

test.each(devices)('defeat stays after reload until a manual save is restored at %i × %i', async (width, height, touch) => {
  const { page, activate, button, reload } = await meetZombie(width, height, touch, { health: 8 })
  await activate(button('Worlds'))
  await activate(button('Save manually'))
  await page.getByText('Manual save · Day 1 · Turn 1').waitFor()
  await activate(button('Close'))
  await activate(button('Wait 1 turn'))
  const defeat = page.getByRole('alert').filter({ hasText: 'Defeated' })
  await defeat.waitFor()
  // The last hit must be on top of the defeat screen, not just in the document.
  expect(await page.locator('.strikes').evaluate(node => {
    node.parentElement.style.pointerEvents = 'auto'
    const { x, y, width, height } = node.getBoundingClientRect()
    return node.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  })).toBe(true)
  await reload()
  await defeat.waitFor()
  expect(await page.locator('.vitals').innerText()).toContain('Health 0 ·')
  expect(await page.getByRole('button', { name: 'Wait 1 turn' }).count()).toBe(0)
  expect(await button('Inventory').isDisabled()).toBe(true)
  await activate(button('Worlds'))
  await activate(button('Restore'))
  await activate(button('Replace'))
  await page.getByText('Health 8 ·').waitFor()
  await page.getByText('Day 1 · Turn 1 ·').waitFor()
  expect(await defeat.count()).toBe(0)
}, 30000)

test('an attack interrupts a crafting batch and healing reports the health left', async () => {
  const { page, activate, button } = await meetZombie(360, 800, true, {
    health: 50, inventory: [{ item: 'Herbs', count: 8 }, ...Array(11).fill(null)],
  })
  const status = page.getByRole('dialog').getByRole('status')
  await activate(button('Inventory'))
  await activate(button('Crafting'))
  await page.getByLabel('Healing mixture quantity').selectOption('3')
  await activate(button('Craft Healing mixture'))
  await status.filter({ hasText: 'Made 1 × Healing mixture · 1 turn · Zombie hit you · −8 health' }).waitFor()
  await activate(button('Back'))
  await button('Slot 2: Healing mixture × 1').waitFor()
  await activate(button('Slot 1: Herbs × 6'))
  await activate(button('Use 1 Herbs'))
  await status.filter({ hasText: 'Used 1 Herbs · Health 46 · 1 turn' }).waitFor()
  await activate(button('Close'))
  await page.getByText('Day 1 · Turn 3 ·').waitFor()
}, 20000)

test('invalid files and canceled replacements preserve both saves', async () => {
  const { page, activate, button } = await openMap(1280, 720, false)
  await activate(button('Worlds'))
  await activate(button('Save manually'))
  await button('Export').waitFor()
  await activate(button('Close'))
  await activate(button('Wait 1 turn'))
  await activate(button('Worlds'))
  await activate(button('Save manually'))
  await activate(button('Cancel'))
  const [download] = await Promise.all([page.waitForEvent('download'), activate(button('Export'))])
  const file = await download.path()
  const upload = async value => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), activate(button('Import file'))])
    await chooser.setFiles(value)
  }
  for (const [content, message] of [
    ['{', /Invalid save/],
    ['{"version":99,"generation":1}', /Unsupported save/],
  ]) {
    await upload({ name: 'save.json', mimeType: 'application/json', buffer: Buffer.from(content) })
    await page.getByRole('alert').filter({ hasText: message }).waitFor()
  }
  await upload(file)
  await activate(button('Cancel'))
  await page.reload()
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await activate(button('Worlds'))
  await activate(button('Restore'))
  await activate(button('Replace'))
  await page.getByText('Day 1 · Turn 1 ·').waitFor()
}, 30000)

test('a stale tab cannot replace newer progress', async () => {
  const context = await browser.newContext()
  onTestFinished(() => context.close())
  const page = await context.newPage()
  await page.goto(url)
  await page.getByText('No tile selected').waitFor()
  const stale = await context.newPage()
  await stale.goto(url)
  await stale.getByText('No tile selected').waitFor()
  const wait = page.getByRole('button', { name: 'Wait 1 turn' })
  await wait.click()
  await wait.click()
  await stale.getByRole('button', { name: 'Wait 1 turn' }).click()
  await stale.getByRole('alert').waitFor({ timeout: 4000 })
  await page.reload()
  await page.getByText('Day 1 · Turn 3 ·').waitFor()
}, 20000)

test('rapid turns survive an aborted write and retry saves the latest turn', async () => {
  const { page, activate } = await openMap(1280, 720, false)
  const wait = page.getByRole('button', { name: 'Wait 1 turn' })
  const retry = page.getByRole('button', { name: 'Retry save' })
  async function interrupt() {
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        const request = put.apply(this, args)
        if (args[0].elapsed === 41) {
          IDBObjectStore.prototype.put = put
          request.onsuccess = () => this.transaction.abort()
        }
        return request
      }
    })
    await activate(wait)
    await retry.waitFor()
  }
  await wait.evaluate(button => {
    for (let i = 0; i < 40; i++) button.click()
  })
  await interrupt()
  await page.reload()
  await page.getByText('No tile selected').waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Day 1 · Turn 41 · Night')
  await interrupt()
  await activate(retry)
  await retry.waitFor({ state: 'hidden' })
  await page.reload()
  await page.getByText('Day 1 · Turn 42 · Night').waitFor()
}, 25000)

test.each(devices)('discover, remember and revisit ground from a ridge at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch, '?seed=7')
  const inspect = async (x, y) => {
    await activate(canvas, await canvasPosition(canvas, x, y))
    return page.locator('.inspection output').innerText()
  }
  const zoom = page.getByRole('button', { name: 'Zoom out' })
  await activate(zoom)
  await activate(zoom)
  const distantTile = () => inspect(416, 416)
  const climbRidge = () => inspect(416, 256)
  expect(await distantTile()).toBe('Tile (135, 133)\nUnexplored')
  expect(await climbRidge()).toContain('Foothills · Elevation 1')
  const live = await distantTile()
  expect(live).toContain('Elevation')
  // At minimum zoom the village label covers the starting tile on phones.
  await activate(page.getByRole('button', { name: 'Zoom in' }))
  expect(await inspect(384, 240)).toContain('Waldläufer')
  await activate(zoom)
  expect(await distantTile()).toContain('Remembered')
  await page.reload()
  await page.getByText('No tile selected').waitFor()
  await activate(zoom)
  await activate(zoom)
  expect(await distantTile()).toContain('Remembered')
  expect(await climbRidge()).toContain('Waldläufer')
  expect(await distantTile()).toBe(live)
}, 25000)

test.each(devices)('panning cannot reveal distant landmarks at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch)
  await activate(canvas, await villagePosition(canvas))
  expect(await page.locator('.inspection output').innerText()).toContain('Trading village')
  const box = await canvas.boundingBox()
  const scale = box.width / 768
  const button = name => activate(page.getByRole('button', { name }))
  for (const [col, row] of [[135, 103], [114, 153], [108, 106]]) {
    await button('Recenter')
    await button('Zoom out')
    await button('Zoom out')
    const columns = col - 129
    const rows = row - 128
    const dx = (columns - rows) * 32 * scale
    const dy = (columns + rows) * 16 * scale
    const steps = Math.ceil(Math.max(Math.abs(dx) / (600 * scale), Math.abs(dy) / (360 * scale)))
    const x = box.x + box.width / 2 + dx / steps / 2
    const y = box.y + box.height / 2 + dy / steps / 2
    for (let i = 0; i < steps; i++) {
      await dragAcrossMap(page, hasTouch, x, x - dx / steps, y, y - dy / steps)
    }
    await activate(canvas)
    expect(await page.locator('.inspection output').innerText()).toContain('Unexplored')
    await button('Zoom in')
    await button('Zoom in')
    await activate(canvas)
    expect(await page.locator('.inspection output').innerText()).toBe(`Tile (${col}, ${row})\nUnexplored`)
    const details = await page.locator('.inspection output').boundingBox()
    expect(details.y + details.height).toBeLessThanOrEqual(height)
  }
}, 20000)

test.each(devices)('inspect slopes and peaks at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch, '?seed=7')
  const scale = (await canvas.boundingBox()).width / 768
  const inspect = async (x, y, details) => {
    await activate(canvas, { x: x * scale, y: y * scale })
    expect(await page.locator('.inspection output').innerText()).toContain(details)
  }
  await inspect(512, 304, 'Foothills · Elevation 1\nPassable')
  await inspect(24, 400, 'Mountains · Elevation 2\nImpassable')
})

test.each(devices)('inspect a crossing and open water at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch, '?seed=22')
  const box = await canvas.boundingBox()
  const scale = box.width / 768
  const y = box.y + box.height / 2
  const start = box.x + 672 * scale
  const end = box.x + 96 * scale
  await dragAcrossMap(page, hasTouch, start, end, y)
  await activate(canvas, { x: 320 * scale, y: 240 * scale })
  expect(await page.locator('.inspection output').innerText()).toContain('Bridge · Elevation 0\nPassable')
  await activate(canvas, { x: 192 * scale, y: 304 * scale })
  expect(await page.locator('.inspection output').innerText()).toContain('Water · Elevation 0\nImpassable')
  expect(await page.locator('.inspection output').innerText()).toContain('Tool: Fishing rod')
  if (hasTouch) await page.setViewportSize({ width: height, height: width })
  await page.getByText('Tool: Fishing rod').waitFor()
  await page.getByText('Day 1 · Turn 1 ·').waitFor()
})

test('a shared seed with line breaks restarts as displayed', async () => {
  const page = await openPage(1280, 720, false)
  await page.goto(url + '?seed=Pine%0D%0AOak')
  await page.getByText('No tile selected').waitFor()
  const canvas = page.locator('canvas')
  const before = await canvas.screenshot()
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Start' }).click()])
  await page.getByText('No tile selected').waitFor()
  expect((await canvas.screenshot()).equals(before)).toBe(true)
})

test('panning stops at the west corner and outside clicks preserve selection', async () => {
  const { page, canvas } = await openMap(1280, 720, false)
  const { x, y } = await canvas.boundingBox()
  for (let i = 0; i < 50; i++) {
    await page.mouse.move(x + 30, y + 240)
    await page.mouse.down()
    await page.mouse.move(x + 738, y + 240)
    await page.mouse.up()
  }
  await canvas.click()
  const corner = page.getByText('Tile (0, 255)')
  await corner.waitFor()
  await canvas.click({ position: { x: 50, y: 240 } })
  expect(await corner.isVisible()).toBe(true)
}, 15000)

test.each(devices)('zoom, pan and recenter at %i × %i', async (width, height, hasTouch) => {
  const { page, canvas, activate } = await openMap(width, height, hasTouch)
  const button = name => page.getByRole('button', { name })
  await activate(button('Zoom in'))
  const box = await canvas.boundingBox()
  const y = box.y + box.height / 2
  const start = box.x + box.width / 10
  const end = box.x + box.width * 0.9
  await dragAcrossMap(page, hasTouch, start, end, y)
  await page.getByText('No tile selected').waitFor()
  await activate(canvas)
  await page.getByText('Tile (128, 129)').waitFor()
  if (hasTouch) await page.setViewportSize({ width: height, height: width })
  if (hasTouch) await activate(button('Recenter'))
  else await button('Recenter').press('Space')
  await activate(canvas)
  await page.getByText('Aldren (Human) Waldläufer').waitFor()
  await activate(button('Zoom out'))
  const reset = await canvas.boundingBox()
  const position = { x: reset.width / 6, y: reset.height / 2 }
  if (hasTouch) await canvas.tap({ position })
  else await canvas.click({ position })
  await page.getByText('Tile (128, 129)').waitFor()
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
  await page.getByText('Tile (128, 129)').waitFor()
  await tap(0.75)
  await page.getByText('Aldren (Human) Waldläufer').waitFor()
}, 15000)

test.each([[1280, 959, false], ...devices])(
  'inspect a 3 × 3 patch at %i × %i',
  async (width, height, hasTouch) => {
    const { page, canvas } = await openMap(width, height, hasTouch)
    const box = await canvas.boundingBox()
    const scale = box.width / 768
    const inspect = async (x, y, tile) => {
      const position = { x: x * scale, y: y * scale }
      if (hasTouch) await canvas.tap({ position })
      else await canvas.click({ position })
      await page.getByText('Tile ' + tile).waitFor()
    }

    const initial = await canvas.screenshot()
    await inspect(128, 240, '(128, 129)')
    const selected = await canvas.screenshot()
    expect(selected.equals(initial)).toBe(false)
    await inspect(12, 12, '(126, 128)')
    expect((await canvas.screenshot()).equals(selected)).toBe(false)
    await inspect(384, 240, '(129, 128)')
    // Straddle the edge and corner beyond CSS pixel rounding on scaled screens.
    await inspect(448, 280, '(130, 128)')
    await inspect(384, 312, '(130, 129)')
    await inspect(384, 296, '(129, 128)')
    if (scale === 1) {
      // The shared edge and four-way corner belong to the forward tile.
      await inspect(448, 272, '(130, 128)')
      await inspect(384, 304, '(130, 129)')
      await page.mouse.move(box.x + 448, box.y + 282)
      await page.mouse.down()
      await page.mouse.move(box.x + 448, box.y + 262)
      await page.mouse.up()
      expect(await page.getByText('Tile (130, 129)').isVisible()).toBe(true)
      expect(await page.getByText('Signals sent: 0').isVisible()).toBe(true)
    }
  },
  15000,
)

test.each(devices)(
  'keep selection through resize and dismiss without signaling at %i × %i',
  async (width, height, hasTouch) => {
    const { page, canvas, activate } = await openMap(width, height, hasTouch)
    await activate(canvas, await villagePosition(canvas))
    const close = page.getByRole('button', { name: 'Close' })
    await close.waitFor()
    const size = hasTouch ? { width: height, height: width } : { width: 900, height: 480 }
    await page.setViewportSize(size)
    const landscape = size.width > size.height
    const insets = landscape ? { left: 44, right: 44, top: 8, bottom: 21 }
      : { left: 0, right: 0, top: 44, bottom: 34 }
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets })
    await page.getByText('Tile (128, 128)').waitFor()
    await expect.poll(async () => (await canvas.boundingBox()).x).toBeGreaterThanOrEqual(insets.left)
    const wait = page.getByRole('button', { name: 'Wait 1 turn' })
    for (const target of [close, wait]) {
      const button = await target.boundingBox()
      expect(button.width).toBeGreaterThanOrEqual(44)
      expect(button.height).toBeGreaterThanOrEqual(44)
    }
    const clock = page.getByText('Day 1 · Turn 1 · Daylight')
    for (const target of [canvas, page.getByText('Signals sent: 1'), page.getByText('Tile (128, 128)'), close, wait, clock]) {
      const bounds = await target.boundingBox()
      expect(bounds.x).toBeGreaterThanOrEqual(insets.left)
      expect(bounds.y).toBeGreaterThanOrEqual(insets.top)
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(size.width - insets.right)
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(size.height - insets.bottom)
    }
    await activate(close)
    await page.getByText('No tile selected').waitFor()
    expect(await page.getByText('Signals sent: 1').isVisible()).toBe(true)
    const box = await canvas.boundingBox()
    await activate(canvas, { x: box.width / 6, y: box.height / 2 })
    await page.getByText('Tile (128, 129)').waitFor()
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
    const activate = async () => {
      await page.getByRole('button', { name: 'Recenter' }).waitFor()
      const position = await villagePosition(canvas)
      return hasTouch ? canvas.tap({ position }) : canvas.click({ position })
    }
    const signals = count => page.getByText('Signals sent: ' + count, { exact: true }).waitFor()

    await page.goto(url, { timeout: 10000 })
    await activate()
    await signals(1)
    const box = await canvas.boundingBox()
    const village = await villagePosition(canvas)
    const x = box.x + village.x
    const y = box.y + village.y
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

test.each(devices)('recover ground loot at %i × %i across reload', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  await activate(button('Inventory'))
  await activate(button('Slot 1: Bread × 6'))
  await activate(button('Drop'))
  await activate(button('Close'))
  const inspect = async () => activate(canvas, await canvasPosition(canvas, 384, 240))
  await inspect()
  await page.getByText('Day 1 · Turn 1 ·').waitFor()
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Take 1 Bread (6)'))
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await inspect()
  await button('Take 1 Bread (5)').waitFor()
  const all = button('Take All')
  const box = await all.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await activate(all)
  await page.getByText('Day 1 · Turn 3 ·').waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 3 ·').waitFor()
  await inspect()
  await page.getByText(/Tile \(/).waitFor()
  expect(await all.count()).toBe(0)
  await activate(button('Inventory'))
  await button('Slot 1: Bread × 6').waitFor()
}, 20000)

test.each(devices)('toggle torchlight and reload at %i × %i', async (width, height, touch) => {
  const { page, activate, button } = await openMap(width, height, touch)
  await button('Wait 1 turn').evaluate(wait => {
    for (let turn = 0; turn < 40; turn++) wait.click()
  })
  await activate(button('Inventory'))
  const light = button('Light torch')
  const box = await light.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await activate(light)
  await activate(button('Close'))
  await activate(button('Wait 1 turn'))
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 42 · Night').waitFor()
  await page.locator('.vitals').getByText('Torch · 29 turns').waitFor()
  await activate(button('Inventory'))
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Extinguish torch'))
  await activate(button('Close'))
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 42 · Night').waitFor()
  await activate(button('Inventory'))
  await light.waitFor()
  await page.getByRole('dialog').getByText('29 turns left').waitFor()
}, 20000)

async function openCrafting({ page, activate, button }, inventory) {
  await legacySlot(page, { write: {
    ...legacy, version: 3, gold: 0, inventory,
    regions: [{ name: 'Hedgelands', col: 0, row: 0 }, { name: 'Briarwood', col: 256, row: 0 }],
  } })
  await page.goto(url + '?seed=7&world=legacy')
  await activate(button('Inventory'))
  await activate(button('Crafting'))
}

test('a batch finishes at the selected quantity with materials left', async () => {
  const game = await openMap(1280, 720, false)
  const { page, activate, button } = game
  await openCrafting(game, [{ item: 'Herbs', count: 6 }, ...Array(11).fill(null)])
  await page.getByLabel('Healing mixture quantity').selectOption('2')
  await activate(button('Craft Healing mixture'))
  await page.getByText('Made 2 × Healing mixture · 2 turns').waitFor()
  await activate(button('Back'))
  await button('Slot 1: Herbs × 2').waitFor()
  await button('Slot 2: Healing mixture × 2').waitFor()
}, 20000)

test.each(['Missing 2 Herbs', 'Inventory full'])('batch stops after one item on %s', async reason => {
  const game = await openMap(1280, 720, false)
  const { page, activate, button } = game
  const full = reason === 'Inventory full'
  await openCrafting(game, full
    ? [{ item: 'Herbs', count: 6 }, { item: 'Healing mixture', count: 19 }, ...Array(10).fill({ item: 'Wood', count: 99 })]
    : [{ item: 'Herbs', count: 2 }, ...Array(11).fill(null)])
  await page.getByLabel('Healing mixture quantity').selectOption('3')
  await activate(button('Craft Healing mixture'))
  await page.getByRole('dialog').getByRole('status').filter({ hasText: reason }).waitFor()
  await activate(button('Back'))
  await button(full ? 'Slot 2: Healing mixture × 20' : 'Slot 1: Healing mixture × 1').waitFor()
  if (full) await button('Slot 1: Herbs × 4').waitFor()
  await activate(button('Close'))
  await page.getByText('Day 1 · Turn 14 ·').waitFor()
}, 20000)

test.each(devices)('stop a batch and reload at %i × %i', async (width, height, touch) => {
  const game = await openMap(width, height, touch)
  const { page, activate, button } = game
  const start = () => openCrafting(game, [{ item: 'Herbs', count: 6 }, ...Array(11).fill(null)])
  await start()
  await page.getByLabel('Healing mixture quantity').selectOption('3')
  await page.getByText('6 Herbs · 3 turns').waitFor()
  await pauseClock(page)
  await activate(button('Craft Healing mixture'))
  await page.clock.fastForward(1000)
  await page.getByText(/1 remaining/).waitFor()
  if (touch) await page.setViewportSize({ width: height, height: width })
  const stop = button('Stop')
  const box = await stop.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await activate(stop)
  await page.clock.fastForward(2000)
  await page.clock.resume()
  await activate(button('Close'))
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 15 ·').waitFor()
  await activate(button('Inventory'))
  await button('Slot 1: Herbs × 2').waitFor()
  await button('Slot 2: Healing mixture × 2').waitFor()
  if (!touch) {
    const batch = await legacySlot(page)
    await start()
    await activate(button('Craft Healing mixture'))
    await activate(button('Craft Healing mixture'))
    await activate(button('Close'))
    await button('Worlds').and(page.locator(':enabled')).waitFor()
    expect(await legacySlot(page)).toEqual(batch)
  }
}, 25000)

test.each(devices)('craft and reload at %i × %i', async (width, height, touch) => {
  const { page, activate, button } = await openMap(width, height, touch)
  await activate(button('Inventory'))
  await activate(button('Crafting'))
  await page.getByText('Missing 2 Herbs').waitFor()
  await page.getByText('Locked · Mine a deposit first').waitFor()
  expect(await button('Craft Stew').count()).toBe(0)
  if (touch) await page.setViewportSize({ width: height, height: width })
  const craft = button('Craft Stone axe')
  const box = await craft.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await activate(craft)
  await page.getByText('Equipped', { exact: true }).waitFor()
  await activate(button('Close'))
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await activate(button('Inventory'))
  await page.getByText(/Stone axe · Pickaxe/).waitFor()
  await button('Slot 2: Wood × 6').waitFor()
  await button('Slot 3: Stone × 1').waitFor()
}, 20000)

test.each(devices)('eat and reload at %i × %i', async (width, height, touch) => {
  const { page, activate, button } = await openMap(width, height, touch)
  await button('Wait 1 turn').evaluate(wait => {
    for (let turn = 0; turn < 52; turn++) wait.click()
  })
  await page.getByText('Health 100 · Hunger 74 · Normal').waitFor()
  await activate(button('Inventory'))
  await activate(button('Slot 1: Bread × 6'))
  if (touch) await page.setViewportSize({ width: height, height: width })
  const eat = button('Eat 1 Bread')
  const box = await eat.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await activate(eat)
  await activate(button('Close'))
  await page.getByText('Day 1 · Turn 54 ·').waitFor()
  await button('Worlds').and(page.locator(':enabled')).waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 54 ·').waitFor()
  await page.getByText('Health 100 · Hunger 99 · Well fed').waitFor()
  await activate(button('Inventory'))
  await button('Slot 1: Bread × 5').waitFor()
}, 20000)

test.each(devices)('pack supplies at %i × %i without spending a turn', async (width, height, touch) => {
  const { page, activate, button } = await openMap(width, height, touch)
  await activate(button('Wait 1 turn'))
  await activate(button('Inventory'))
  await page.getByText('3/12 slots · Gold 0').waitFor()
  await page.getByText('Tool belt · Axe · Pickaxe · Fishing rod').waitFor()
  await activate(button('Slot 1: Bread × 6'))
  await page.getByLabel('Quantity').selectOption('2')
  if (touch) await page.setViewportSize({ width: height, height: width })
  for (const control of [button('Slot 12: Empty'), button('Close'), page.getByLabel('Quantity')]) {
    const box = await control.boundingBox()
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  }
  await activate(button('Slot 12: Empty'))
  await activate(button('Slot 12: Bread × 2'))
  await activate(button('Slot 5: Empty'))
  await activate(button('Close'))
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await page.reload()
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await activate(button('Inventory'))
  await button('Slot 1: Bread × 4').waitFor()
  await button('Slot 12: Empty').waitFor()
  await activate(button('Slot 5: Bread × 2'))
  await activate(button('Slot 1: Bread × 4'))
  await button('Slot 1: Bread × 6').waitFor()
  await activate(button('Close'))
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
}, 20000)

test('retry a partial merge in a full inventory and keep the overflow on reload', async () => {
  const { page, activate, button } = await openMap(800, 360, true)
  const inventory = Array.from({ length: 12 }, (_, i) => ({ item: 'Bread', count: i ? 18 : 6 }))
  await legacySlot(page, { write: {
    ...legacy, version: 3, inventory, gold: 75,
    regions: [{ name: 'Hedgelands', col: 0, row: 0 }, { name: 'Briarwood', col: 256, row: 0 }],
  } })
  await page.goto(url + '?seed=7&world=legacy')
  await activate(button('Inventory'))
  await page.getByText('12/12 slots · Gold 75').waitFor()
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      IDBObjectStore.prototype.put = put
      const request = put.apply(this, args)
      request.onsuccess = () => this.transaction.abort()
      return request
    }
  })
  await activate(button('Slot 1: Bread × 6'))
  await activate(button('Slot 2: Bread × 18'))
  await page.getByText('Slot full. Kept 4 in slot 1.').waitFor()
  await activate(page.getByRole('dialog').getByRole('button', { name: 'Retry save' }))
  await button('Retry save').waitFor({ state: 'hidden' })
  await page.reload()
  await page.getByText('Day 1 · Turn 13 ·').waitFor()
  await activate(button('Inventory'))
  await page.getByText('12/12 slots · Gold 75').waitFor()
  await button('Slot 1: Bread × 4').waitFor()
  await button('Slot 2: Bread × 20').waitFor()
}, 20000)

test.each(devices)('found a stronghold at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const site = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  await activate(button('Found keep'))
  await site()
  const details = page.locator('.inspection output')
  expect(await details.innerText()).toContain('8 Wood · 4 Stone')
  await activate(button('Name keep'))
  const name = page.getByLabel('Stronghold name')
  await activate(name)
  await page.keyboard.insertText('Oak Hill')
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Found'))
  await page.getByText(/Oak Hill founded/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  await site()
  expect(await details.innerText()).toMatch(/Oak Hill.*Influence: 8 tiles.*Population cap: 5/s)
  expect(await page.locator('.clock').innerText()).toContain('Turn 2')
}, 20000)

test.each(devices)('found a second keep beside a wilderness hut at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  await legacySlot(page, { write: { ...legacy, buildings: [
    { name: 'Keep', stronghold: 'West', col: 80, row: 128 },
    { name: 'Hut', col: 80, row: 129 },
    { name: 'Hut', col: 128, row: 129 },
  ] } })
  await page.goto(url + '?seed=7&world=legacy')
  await page.getByText('Tap the keep').waitFor()
  const select = async (x, y) => activate(canvas, await canvasPosition(canvas, x, y))
  const details = page.locator('.inspection output')
  await select(128, 240)
  expect(await details.innerText()).toContain('Wilderness')
  await activate(button('Close'))
  await activate(button('Found keep'))
  await select(512, 304)
  await activate(button('Name keep'))
  await page.getByLabel('Stronghold name').fill('East')
  await activate(button('Found'))
  await page.getByText(/East founded/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  await select(512, 304)
  expect(await details.innerText()).toMatch(/East.*Managed huts: 1.*Hut \(128, 129\)/s)
  await select(128, 240)
  expect(await details.innerText()).toContain('Stronghold: East (130, 128)')
  const saved = await legacySlot(page)
  expect(strongholdAt(saved, { col: 80, row: 128 })).toEqual({
    name: 'West', huts: [{ name: 'Hut', col: 80, row: 129 }],
  })
  expect(await page.locator('.clock').innerText()).toContain('Turn 14')
}, 20000)

test('an interrupted rest finishes once and retains the chosen home bed', async () => {
  const { page, canvas, activate, button } = await openMap(800, 360, true)
  const bed = { name: 'Bed', col: 128, row: 129 }
  await legacySlot(page, { write: { ...legacy, buildings: [...legacy.buildings, bed],
    player: { ...legacy.player, col: bed.col, row: bed.row } } })
  await page.goto(url + '?seed=7&world=legacy')
  const select = async () => {
    await page.getByText('Tap the keep').waitFor()
    await activate(canvas, await canvasPosition(canvas, 384, 240))
  }
  await select()
  await activate(button('Set home bed'))
  await page.getByText(/Home bed/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  const saved = await legacySlot(page)
  expect(saved.elapsed).toBe(12)
  await legacySlot(page, { write: { ...saved, elapsed: 14, hunger: 99,
    sleep: { turns: 5, remaining: 3, startHealth: 100, torch: false, trees: 0 } } })
  await page.reload()
  await page.getByText(/Slept 5 turns/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await select()
  await page.getByText(/Home bed/).waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Turn 18')
}, 30000)

test.each(devices)('harvest and replant at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  const field = { name: 'Field', col: 128, row: 129, crop: { item: 'Vegetables', planted: 1 } }
  await legacySlot(page, { write: { ...legacy, elapsed: 61, buildings: [field],
    player: { ...legacy.player, col: field.col, row: field.row } } })
  await page.goto(url + '?seed=7&world=legacy')
  const select = async () => {
    await page.getByText('Tap the keep').waitFor()
    await activate(canvas, await canvasPosition(canvas, 384, 240))
  }
  await select()
  if (touch) {
    await activate(button('Manual harvest · 1 turn'))
    await activate(button('Swing'))
  } else await activate(button('Quick harvest · 1 turn'))
  await page.getByText(/Vegetables · \+1 seed/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await select()
  expect(await page.locator('.clock').innerText()).toContain('Day 2 · Turn 3')
  expect(await button('Quick harvest · 1 turn').count()).toBe(0)
  await activate(button('Plant Vegetables'))
  await page.getByText(/Vegetables · Planted/).waitFor()
}, 20000)

test.each(devices)('plant a field at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const site = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  await activate(button('Build field'))
  await site()
  await activate(button('Confirm'))
  if (touch) await page.setViewportSize({ width: height, height: width })
  const box = await button('Plant Grain').boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height)
  await activate(button('Plant Grain'))
  await page.getByText(/Grain · Planted/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Day 1 · Turn 3')
  await site()
  await page.getByText(/Grain · Planted/).waitFor()
}, 15000)

test.each(devices)('rest at a wilderness bed at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const site = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  await activate(button('Build bed'))
  await site()
  await activate(button('Confirm'))
  if (touch) await page.setViewportSize({ width: height, height: width })
  for (const [label, turns] of [['5 turns', 5], ['10 turns', 10], ['Until sunrise', 44]]) {
    const box = await button(label).boundingBox()
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height)
    await activate(button(label))
    await page.getByText(new RegExp('Slept ' + turns + ' turns')).waitFor()
  }
  // Sunrise can queue a full day's worth of per-turn IndexedDB transactions.
  await page.waitForFunction(() => !document.querySelector('form button').disabled, null, { timeout: 15000 })
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Day 2 · Turn 1')
  await site()
  await button('Until sunrise').waitFor()
}, 30000)

test('expanded keep influence survives reload', async () => {
  const { page, canvas, activate, button } = await openMap(1280, 720, false)
  await legacySlot(page, { write: legacy })
  await page.goto(url + '?seed=7&world=legacy')
  const select = async () => {
    await page.getByText('Tap the keep').waitFor()
    await activate(canvas, await canvasPosition(canvas, 512, 304))
  }
  await select()
  await activate(button('Upgrade'))
  await activate(button('Cancel'))
  await activate(button('Upgrade'))
  await activate(button('Upgrade for 1 turn'))
  await page.getByText(/Stone Keep · Level 2/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await select()
  expect(await page.locator('.selection output').innerText()).toMatch(/Influence: 16 tiles.*Population cap: 15/s)
  const saved = await legacySlot(page)
  expect(saved.elapsed).toBe(13)
  expect(strongholdAt(saved, { col: 146, row: 128 })).toBeDefined()
}, 20000)

test.each(devices)('build and reload on a bridge at %i x %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  await legacySlot(page, { write: { ...legacy, player: { ...legacy.player, col: 140, row: 126 } } })
  await activate(button('Worlds'))
  await activate(page.getByRole('link', { name: /#legacy/ }))
  await page.getByText('Day 1 · Turn 13 ·').waitFor()
  const river = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  await activate(button('Build bridge'))
  await river()
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Confirm'))
  await river()
  await page.getByText('Day 1 · Turn 15 ·').waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Day 1 · Turn 15 ·').waitFor()
  await activate(canvas)
  expect(await page.locator('.selection output').innerText()).toMatch(/Bridge.*Passable/s)
  await river()
  expect(await page.locator('.selection output').innerText()).toMatch(/Tile \(142, 126\).*Waldläufer/s)
  expect(await page.locator('.clock').innerText()).toContain('Turn 16')
}, 20000)

test.each(devices)('build and reload a watchtower at %i x %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const tower = async () => activate(canvas, await canvasPosition(canvas, 512, 176))
  const build = button('Build watchtower')
  const box = await build.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await activate(build)
  await tower()
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Confirm'))
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Day 1 · Turn 2 ·').waitFor()
  await tower()
  expect(await page.locator('.selection output').innerText()).toContain('Watchtower · Sight 7 tiles')
  await activate(button('Zoom out'))
  await activate(button('Zoom out'))
  await activate(canvas, await canvasPosition(canvas, 640, 336))
  const perimeter = await page.locator('.selection output').innerText()
  expect(perimeter).toMatch(/Tile \(136, 127\).*Elevation/s)
  expect(perimeter).not.toContain('Remembered')
  expect(await page.locator('.clock').innerText()).toContain('Turn 2')
}, 20000)

test.each(devices)('close, reload and reopen a gate at %i x %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const gate = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  const wall = async () => activate(canvas, await canvasPosition(canvas, 512, 176))
  await activate(button('Build wall'))
  await wall()
  await activate(button('Confirm'))
  await activate(button('Close'))
  await activate(button('Build gate'))
  await gate()
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Confirm'))
  await activate(button('Close gate · 1 turn'))
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Day 1 · Turn 4 ·').waitFor()
  await wall()
  expect(await page.locator('.selection output').innerText()).toMatch(/Wall.*Impassable/s)
  await gate()
  expect(await page.locator('.selection output').innerText()).toMatch(/Gate · Closed.*Impassable/s)
  await activate(button('Open gate · 1 turn'))
  await gate()
  expect(await page.locator('.selection output').innerText()).toMatch(/Gate · Open.*Waldläufer/s)
  expect(await page.locator('.clock').innerText()).toContain('Turn 6')
}, 20000)

test.each(devices)('lay and pave a road at %i x %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  await activate(button('Dirt road'))
  await activate(canvas, await canvasPosition(canvas, 512, 304))
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Confirm'))
  await activate(button('Upgrade'))
  await activate(button('Upgrade for 1 turn'))
  await page.getByText(/Paved Road · 2 tiles/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Turn 3')
  await activate(canvas, await canvasPosition(canvas, 128, 368))
  expect(await page.locator('.selection output').innerText()).toMatch(/Tile \(129, 130\).*Waldläufer/s)
  await activate(canvas, await canvasPosition(canvas, 512, 304))
  await page.getByText(/Paved Road · 2 tiles/).waitFor()
  expect(await page.locator('.selection output').innerText()).toContain('Waldläufer')
  expect(await page.locator('.clock').innerText()).toContain('Turn 5')
}, 20000)

test.each(devices)('upgrade and dismantle a filled chest at %i x %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const site = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  await activate(button('Storage'))
  await activate(button('Chest · 20 slots'))
  await site()
  await activate(button('Confirm'))
  await activate(button('Deposit 6 Bread'))
  await activate(button('Upgrade'))
  if (touch) await page.setViewportSize({ width: height, height: width })
  await page.getByText(/Storehouse.*50 slots/).waitFor()
  const box = await button('Upgrade for 1 turn').boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height)
  await activate(button('Upgrade for 1 turn'))
  await button('Withdraw 6 Bread').waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  await site()
  await button('Withdraw 6 Bread').waitFor()
  expect(await page.locator('.selection output').innerText()).toContain('Storehouse')
  expect(await page.locator('.clock').innerText()).toContain('Turn 3')
  await activate(button('Upgrade'))
  expect(await button('Upgrade for 1 turn').isDisabled()).toBe(true)
  await activate(button('Cancel'))
  await activate(button('Dismantle'))
  await page.getByText(/Recover 2 Wood and 1 Stone/).waitFor()
  await activate(button('Cancel'))
  await button('Withdraw 6 Bread').waitFor()
  await activate(button('Dismantle'))
  await activate(button('Confirm'))
  await page.getByText(/Storehouse dismantled/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText(/Day 1 · Turn 4 ·/).waitFor()
  await site()
  expect(await page.locator('.selection output').innerText()).toContain('Waldläufer')
  await activate(button('Inventory'))
  await button('Slot 1: Bread × 6').waitFor()
  await button('Slot 2: Wood × 4').waitFor()
  await button('Slot 3: Stone × 3').waitFor()
}, 40000)

test.each(devices)('store supplies at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const site = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  const box = await button('Storage').boundingBox()
  expect(box.y + box.height).toBeLessThanOrEqual(height)
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await activate(button('Storage'))
  await activate(button('Chest · 20 slots'))
  await site()
  await activate(button('Confirm'))
  await activate(button('Deposit 6 Wood'))
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Withdraw 1 Wood'))
  await button('Withdraw 5 Wood').waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  await site()
  await button('Withdraw 5 Wood').waitFor()
  await button('Deposit 1 Wood').waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Turn 2')
  for (const action of ['Cancel', 'Confirm']) {
    await activate(button('Close'))
    await activate(button('Build hut'))
    await activate(canvas, await canvasPosition(canvas, 512, 176))
    await page.getByText(/Pack \+ storage .*6 Wood/).waitFor()
    await activate(button(action))
    if (action === 'Cancel') {
      await site()
      await button('Withdraw 5 Wood').waitFor()
      await button('Deposit 1 Wood').waitFor()
    }
  }
  await page.getByText(/Hut built/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  await site()
  await button('Withdraw 2 Wood').waitFor()
  expect(await button('Deposit 1 Wood').count()).toBe(0)
  expect(await page.locator('.clock').innerText()).toContain('Turn 3')
}, 30000)

test.each(devices)('place a hut at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const details = page.locator('.inspection output')
  const site = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  await activate(button('Build hut'))
  await activate(canvas, await villagePosition(canvas))
  expect(await button('Confirm').isDisabled()).toBe(true)
  await site()
  expect(await details.innerText()).toContain('Grass')
  expect(await details.innerText()).toContain('Wilderness')
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Cancel'))
  await page.getByText('No tile selected').waitFor()
  await activate(button('Build hut'))
  await site()
  await activate(button('Confirm'))
  await page.getByText(/Hut built/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  await site()
  expect(await details.innerText()).toContain('Hut')
  expect(await page.locator('.clock').innerText()).toContain('Turn 2')
}, 20000)

test.each(devices)('preview housing happiness and remove a tree at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const select = async y => activate(canvas, await canvasPosition(canvas, 512, y))
  const details = page.locator('.inspection output')
  await activate(button('Build hut'))
  await select(304)
  await activate(button('Confirm'))
  await activate(button('Close'))
  const tree = button('Plant tree')
  const box = await tree.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(height)
  await activate(tree)
  await select(176)
  if (touch) await page.setViewportSize({ width: height, height: width })
  expect(await details.innerText()).toContain('+1 happiness')
  await activate(button('Confirm'))
  expect(await details.innerText()).toContain('+1 happiness')
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  await page.getByText(/Day 1 · Turn 3 ·/).waitFor()
  await select(304)
  expect(await details.innerText()).toContain('+1 happiness')
  await select(176)
  await activate(button('Dismantle'))
  await activate(button('Confirm'))
  await select(304)
  expect(await details.innerText()).toContain('Housing: 1')
  expect(await details.innerText()).not.toContain('+1 happiness')
  expect(await page.locator('.clock').innerText()).toContain('Turn 4')
}, 20000)

test.each(devices)('inspect and dismantle a hut at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const select = async (x, y) => activate(canvas, await canvasPosition(canvas, x, y))
  const hut = () => select(512, 304)
  const details = page.locator('.inspection output')
  await activate(button('Build hut'))
  await hut()
  await activate(button('Confirm'))
  await page.getByText(/Hut built/).waitFor()
  await select(256, 304)
  await select(128, 368)
  await hut()
  expect(await details.innerText()).toContain('Move adjacent')
  expect(await button('Dismantle').isDisabled()).toBe(true)
  await activate(button('Close'))
  await hut()
  expect(await page.locator('.clock').innerText()).toContain('Turn 4')
  await select(256, 304)
  await select(384, 240)
  await hut()
  if (touch) await page.setViewportSize({ width: height, height: width })
  expect(await details.innerText()).toContain('Housing: 1')
  const action = button('Dismantle')
  const box = await action.boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height)
  await activate(action)
  await activate(button('Cancel'))
  expect(await page.locator('.clock').innerText()).toContain('Turn 6')
  await activate(action)
  await activate(button('Confirm'))
  await page.getByText(/Hut dismantled/).waitFor()
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  await page.getByText(/Day 1 · Turn 7 ·/).waitFor()
  await hut()
  expect(await details.innerText()).toMatch(/Tile \(130, 128\).*Waldläufer/s)
}, 20000)

test.each(devices)('process wood and reload at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch, '?seed=2')
  const site = async () => activate(canvas, await canvasPosition(canvas, 512, 304))
  await activate(button('Processing'))
  await activate(button('Sawmill'))
  await site()
  await activate(button('Confirm'))
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Operate'))
  await page.getByLabel('Planks quantity').selectOption('2')
  const box = await button('Craft Planks').boundingBox()
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await activate(button('Craft Planks'))
  await page.getByText('Made 2 × Planks · 2 turns').waitFor()
  await activate(page.getByRole('dialog').getByRole('button', { name: 'Close' }))
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Tap the keep').waitFor()
  expect(await page.locator('.clock').innerText()).toContain('Day 1 · Turn 4')
  await site()
  await activate(button('Operate'))
  await page.getByText('2 Wood available · Room for 448 Planks').waitFor()
}, 20000)

test.each(devices)('mill grain and bake bread at %i × %i', async (width, height, touch) => {
  const { page, canvas, activate, button } = await openMap(width, height, touch)
  const field = { name: 'Field', col: 127, row: 129, crop: { item: 'Grain', planted: 1 } }
  await legacySlot(page, { write: { ...legacy, elapsed: 121,
    buildings: [field, { name: 'Windmill', col: 127, row: 128 }, { name: 'Kitchen', col: 127, row: 130 }],
    player: { ...legacy.player, col: field.col, row: field.row } } })
  await page.goto(url + '?seed=7&world=legacy')
  await page.getByText('Tap the keep').waitFor()
  const select = async (x, y) => activate(canvas, await canvasPosition(canvas, x, y))
  await select(384, 240)
  await activate(button('Quick harvest · 1 turn'))
  await select(512, 176)
  await activate(button('Operate'))
  await page.getByText('1 Grain · 1 turn').waitFor()
  await activate(button('Craft Flour'))
  await page.getByText('Made 1 × Flour · 1 turn').waitFor()
  const close = page.getByRole('dialog').getByRole('button', { name: 'Close' })
  await activate(close)
  await select(256, 304)
  if (touch) await page.setViewportSize({ width: height, height: width })
  await activate(button('Operate'))
  await page.getByText('1 Flour · 1 turn').waitFor()
  expect(await button('Craft Cooked meat').isDisabled()).toBe(true)
  await activate(button('Craft Bread'))
  await page.getByText('Made 1 × Bread · 1 turn').waitFor()
  await activate(close)
  await page.waitForFunction(() => !document.querySelector('form button').disabled)
  await page.reload()
  await page.getByText('Day 3 · Turn 5 ·').waitFor()
  await activate(button('Inventory'))
  await button('Slot 1: Bread × 7').waitFor()
  await button(/Grain seeds/).waitFor()
}, 20000)
