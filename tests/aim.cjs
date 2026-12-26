// 浏览器坐标、触控、命中交叉验证。在正常 UI 输入之外，仅摆放一次静止靶用于命中边界断言。
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const url = pathToFileURL(resolve(__dirname, '../index.html')).href
async function exercise(browser, width, height, touch) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    offline: true,
    deviceScaleFactor: touch ? 2 : 1,
  })
  const errors = []
  page.setDefaultTimeout(5500)
  page.on('pageerror', (e) => errors.push(e.message))
  const click = (s) => (touch ? page.tap(s) : page.click(s))
  const pos = async (s) => {
    const b = await page.locator(s).boundingBox()
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  }
  await page.addInitScript(() => {
    Date.now = () => 42
  })
  await page.goto(url)
  await click('.pick:nth-child(4)')
  await click('#play')
  await page.waitForFunction(() => game.tick > 2)
  await click('#skip')
  assert.ok(await page.locator('#guide').isHidden())
  const err = await page.evaluate(() => {
    scene.shake = 6
    scene.draw()
    const r = scene.screen(game.player)
    const grid = [
      [0, 0],
      [innerWidth, 0],
      [0, innerHeight],
      [innerWidth, innerHeight],
      [r.x, r.y],
      [100, 234],
    ]
    return Math.max(...grid.map(([x, y]) => Tide.dist({ x, y }, scene.screen(scene.world(x, y)))))
  })
  assert.ok(err < 1e-6)
  const cdp = await page.context().newCDPSession(page)
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const tap = ({ x, y }) => (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  await tap(await pos('#map'))
  await page.waitForFunction(() => walkTo !== null)
  assert.ok(await page.evaluate(() => Tide.dist(walkTo, { x: 1650, y: 1020 }) < 20))
  if (touch) {
    const stick = await pos('#stick')
    await send('touchStart', { x: stick.x + 30, y: stick.y })
    await page.waitForFunction(() => !walkTo && touchMove && game.player.x > 409)
    await send('touchEnd')
    const q = await pos('#skill0')
    await send('touchStart', q)
    await send('touchMove', await pos('#cancelAim'))
    await page.waitForFunction(() => aimDrag?.cancel)
    await send('touchEnd')
    assert.ok(await page.evaluate(() => !aimDrag && game.player.cd[0] === 0))
  } else {
    await page.keyboard.press('x')
    assert.ok(await page.evaluate(() => !walkTo))
    await page.keyboard.down('q')
    await page.mouse.click(width * 0.6, height * 0.4, { button: 'right' })
    await page.keyboard.up('q')
    assert.ok(await page.evaluate(() => !aimDrag && game.player.cd[0] === 0))
  }
  // 设置靶场，避开己方塔与兵线。两目标分别在圆边界内外 2 个单位。
  await page.evaluate(() => {
    const p = game.player
    Object.assign(p, { x: 1510, y: 1020 })
    for (const [j, d] of [
      [5, -2],
      [6, 2],
    ]) {
      const v = game.actors[j]
      Object.assign(v, { x: 1690, y: 1020 + (j === 5 ? 1 : -1) * (113 + v.r + d), stun: 10 })
    }
    for (let j = 0; j < 28; j++) scene.draw()
  })
  const impact = await page.evaluate(() => scene.screen({ x: 1690, y: 1020 }))
  if (touch) {
    const q = await pos('#skill0')
    const d = await page.evaluate(() => {
      const a = scene.screen(game.player),
        b = scene.screen({ x: 1690, y: 1020 })
      const scale = (72 * 180) / 365 / Tide.dist(a, b)
      return { x: (b.x - a.x) * scale, y: (b.y - a.y) * scale }
    })
    await send('touchStart', q)
    await send('touchMove', { x: q.x + d.x, y: q.y + d.y })
  } else {
    await page.mouse.move(impact.x, impact.y)
    await page.keyboard.down('q')
  }
  await page.waitForFunction(() => aimDrag?.aim)
  const aimError = await page.evaluate(() => Tide.dist(aimDrag.aim, { x: 1690, y: 1020 }))
  assert.ok(aimError < 2, 'Aim error ' + aimError)
  if (touch) await send('touchEnd')
  else await page.keyboard.up('q')
  await page.waitForFunction(() => game.player.cd[0] > 0)
  assert.ok(
    await page.evaluate(
      () => game.actors[5].hp < game.actors[5].max && game.actors[6].hp === game.actors[6].max,
    ),
  )
  const target = await page.evaluate(() => {
    const v = game.actors[5],
      p = scene.screen(v)
    return { x: p.x, y: p.y - 22 }
  })
  await tap(target)
  await page.waitForFunction(() => focus === game.actors[5])
  if (touch) {
    const s = await pos('#stick')
    await send('touchStart', { x: s.x - 32, y: s.y })
  } else await page.keyboard.down('a')
  await page.waitForFunction(() => focus === null && game.player.x < 1490)
  if (touch) await send('touchEnd')
  else await page.keyboard.up('a')
  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ width, height, touch, err, aimError }))
  await page.close()
}
;(async () => {
  const browser = await chromium.launch()
  try {
    for (const args of [
      [1440, 900, false],
      [844, 390, true],
      [390, 844, true],
    ])
      await exercise(browser, ...args)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
