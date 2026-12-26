// 使用本机已有的 Playwright 和浏览器，不下载依赖。
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const url = pathToFileURL(resolve(__dirname, '../index.html')).href + (process.env.LANLING ? '#lanling' : '')
const failures = []
const shots =
  process.env.SHOTS ||
  (process.env.LANLING
    ? resolve(__dirname, '../test-results/lanling')
    : resolve(__dirname, '../docs/screens'))
async function exercise(browser, touch) {
  const viewport = touch ? { width: 844, height: 390 } : { width: 1440, height: 900 }
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, offline: true })
  const page = await context.newPage()
  const shot = (name) => page.screenshot({ path: resolve(shots, name + '.png') })
  const click = (selector) => (touch ? page.tap(selector) : page.click(selector))
  const button = async (name) => {
    const b = page.getByRole('button', { name, exact: true })
    return touch ? b.tap() : b.click()
  }
  const advance = (seconds) =>
    page.evaluate((seconds) => {
      const target = game.time + seconds
      while (game.winner === null && game.time < target) game.step(input())
    }, seconds)
  page.setDefaultTimeout(5000)
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') failures.push(e.text())
  })
  page.on('request', (r) => {
    if (!/^file:|^data:/.test(r.url())) failures.push(r.url())
  })
  // 固定队伍种子与三次随机抽签，其他流程不改动。
  await page.addInitScript(
    (seed) => {
      Date.now = () => seed
      let first = true
      Math.random = () => {
        if (first) {
          first = false
          return 0.4
        }
        return 0.25
      }
    },
    touch ? 167 : 42,
  )
  await context.route(/^https?:/, (route) => route.abort())
  await page.goto(url)
  if (process.env.LANLING) await page.evaluate(() => Lanling.ready)
  const network = await context.newCDPSession(page)
  await network.send('Network.overrideNetworkState', {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  })
  assert.equal(await page.evaluate(() => navigator.onLine), false)
  if (touch) {
    await click('#brawl')
    assert.equal(await page.locator('h1').textContent(), '礁魁')
    await click('#reroll')
    assert.equal(await page.locator('h1').textContent(), '森铃')
    await click('#reroll')
    assert.equal(await page.locator('h1').textContent(), '澜翎')
    assert.ok(await page.locator('#reroll').isDisabled())
    await click('#standard')
    await click('#brawl')
    assert.ok(await page.locator('#reroll').isDisabled())
    assert.equal(await page.locator('h1').textContent(), '澜翎')
    await shot('landscape')
  } else {
    await shot('select')
    await click('#help')
    await button('知道了')
    await click('.pick:nth-child(3)')
    assert.equal(await page.locator('h1').textContent(), '礁魁')
    await click('.pick:nth-child(1)')
    await click('header .sound')
    assert.ok(await page.evaluate(() => !sound))
    await click('header .sound')
  }
  await click('#play')
  await page.waitForFunction(() => game.tick > 2)
  const x = await page.evaluate(() => game.player.x)
  if (touch) {
    const cdp = await context.newCDPSession(page)
    const pos = async (selector) => {
      const r = await page.locator(selector).boundingBox()
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
    }
    const dispatch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const pad = await pos('#stick'),
      atk = await pos('#attack'),
      q = await pos('#skill0')
    pad.x += 28
    await dispatch('touchStart', pad)
    await dispatch('touchStart', pad, atk)
    await page.waitForFunction(() => fire && touchMove && game.player.x > 310)
    await dispatch('touchEnd')
    await dispatch('touchStart', q)
    await dispatch('touchMove', { x: q.x + 60, y: q.y - 16 })
    await dispatch('touchEnd')
    await click('#skill1')
    await page.waitForFunction(() => game.player.cd[1] > 0)
    await click('#pause')
  } else {
    await page.mouse.click(895, 450)
    await page.waitForFunction(() => walkTo && game.player.x > 355)
    await page.keyboard.down('d')
    await page.keyboard.down('Space')
    await page.waitForFunction(() => game.player.x > 405)
    await page.keyboard.up('d')
    await page.mouse.move(1150, 455)
    await page.keyboard.press('q')
    await page.waitForFunction(() => game.player.cd[0] > 0)
    await page.keyboard.press('e')
    await page.waitForFunction(() => game.player.cd[1] > 0)
    await page.keyboard.up('Space')
    await page.keyboard.press('Escape')
  }
  await page.waitForSelector('dialog[open]')
  assert.ok(
    await page.evaluate(
      (start) => game.player.x > start + 100 && game.player.cd[0] > 0 && game.player.cd[1] > 0,
      x,
    ),
  )
  const tick = await page.evaluate(() => game.tick)
  await page.waitForTimeout(220)
  assert.equal(await page.evaluate(() => game.tick), tick)
  await button('继续战斗')
  await advance(30)
  await click('#shop')
  await click('#goods button')
  assert.equal(await page.evaluate(() => game.player.gear[0]), 0)
  await button('继续战斗')
  await advance(24)
  // 敌方可能刚完成击杀，等到自然复活并解除眩晕后再测试终极技。
  await page.evaluate(() => {
    const p = game.player
    const until = game.time + 28
    while (game.time < until && game.winner === null && (!p.hp || p.stun > 0 || p.level < 3))
      game.step(input())
  })
  await page.keyboard.press('r')
  await page.waitForFunction(() => game.player.cd[2] > 0)
  await click('#pause')
  await button('重新开局')
  await page.waitForFunction(() => game.tick > 0 && game.tick < 30 && game.player.gear.length === 0)
  if (touch) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(220)
    await shot('portrait')
    await page.setViewportSize({ width: 1280, height: 720 })
  }
  assert.ok(await page.locator('#guide').isVisible())
  // 只在截图阶段按逻辑帧推进，使两组对照图的计时器和视口与首版一致。
  const advanceTo = (tick) =>
    page.evaluate(async (tick) => {
      cancelAnimationFrame(frame)
      while (game.tick < tick) game.step(input())
      for (let i = 0; i < 24; i++) {
        scene.draw(walkTo, focus)
        if (i === 0 && Lanling?.settle) await Lanling.settle()
      }
      hud()
    }, tick)
  await advanceTo(96)
  if (!touch) await shot('islands')
  await click('#skip')
  assert.ok(await page.locator('#guide').isHidden())
  const combat = touch ? 7 * 30 : 10 * 30
  await page.keyboard.down('d')
  await page.keyboard.down('Space')
  await advanceTo(combat + 6)
  await page.keyboard.up('d')
  await advanceTo(combat + 11)
  await page.keyboard.press('e')
  await advanceTo(combat + 16)
  await shot(touch ? 'bridge' : 'mid')
  await page.evaluate(() => resume())
  if (!touch) {
    await page.mouse.move(1060, 365)
    await page.keyboard.down('q')
    await page.waitForFunction(() => aimDrag?.aim)
    await shot('aim')
    await page.keyboard.up('q')
  }
  await page.keyboard.up('Space')
  // 从新局逐步模拟至胜负，不设置血量或胜者。由浏览器循环触发真实结算面板。
  await click('#pause')
  await page.evaluate(() => {
    document.querySelector('#modal .row button:nth-child(2)').click()
    // 常规席静止，乱斗席从第一个逻辑步开始向前移动、普攻，近身遇敌释放回澜。
    const p = game.player
    while (game.winner === null && game.time < 420) {
      if (!game.brawl) {
        game.step()
        continue
      }
      const target = game.near(p, p.range, true)
      const command = { attack: true }
      if (!target) command.move = game.cores[1]
      if (target?.type === 'hero' && p.cd[1] === 0) command.skill = 1
      game.step(command)
    }
  })
  await page.waitForSelector('#modal table')
  assert.equal(await page.locator('#modal tbody tr').count(), 10)
  const result = await page.evaluate(() => ({
    brawl: game.brawl,
    seed: game.seed,
    winner: game.winner,
    time: game.time,
    score: game.score,
    core: game.cores.map((v) => v.hp),
    dealt: game.player.dealt,
  }))
  console.log(JSON.stringify(result))
  assert.equal(result.winner, touch ? 0 : 1)
  assert.equal(result.core[1 - result.winner], 0)
  await shot(touch ? 'victory' : 'defeat')
  await button('重新开局')
  await page.waitForFunction(() => game.winner === null && game.tick > 0 && game.tick < 60)
  await click('#pause')
  await button('返回选角')
  assert.ok(await page.locator('#play').isVisible())
  if (touch) assert.ok(await page.locator('#reroll').isEnabled())
  for (const [width, height] of [
    [390, 844],
    [360, 740],
    [844, 390],
    [1024, 768],
    [1366, 768],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const layout = await page.evaluate(() => {
      const play = document.querySelector('#play').getBoundingClientRect()
      const roster = document.querySelector('#roster').getBoundingClientRect()
      return {
        w: innerWidth,
        h: innerHeight,
        bottom: Math.round(play.bottom),
        right: Math.round(roster.right),
      }
    })
    assert.ok(layout.right <= layout.w && layout.bottom <= layout.h, JSON.stringify(layout))
  }
  await context.close()
}
;(async () => {
  const browser = await chromium.launch()
  try {
    for (const touch of [false, true]) await exercise(browser, touch)
    assert.deepEqual(failures, [])
    console.log('Offline desktop and touch checks passed')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e, failures)
  process.exitCode = 1
})
