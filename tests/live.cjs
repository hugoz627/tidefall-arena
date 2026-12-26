// 不加速模拟，不改动单位数值。使用本机浏览器的真实帧循环采集实战耗时。
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const url = pathToFileURL(resolve(__dirname, '../index.html')).href + (process.env.LANLING ? '#lanling' : '')
async function run(browser, brawl) {
  const viewport = brawl ? { width: 1280, height: 720 } : { width: 1440, height: 900 }
  const context = await browser.newContext({ viewport, offline: true, hasTouch: brawl })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(
    (seed) => {
      Date.now = () => seed
      Math.random = () => 0
    },
    brawl ? 167 : 42,
  )
  await page.goto(url)
  if (process.env.LANLING) await page.evaluate(() => Lanling.ready)
  if (brawl) await page.click('#brawl')
  await page.click('#play')
  await page.click('#skip')
  await page.evaluate(() => {
    const raw = loop
    let last
    window.samples = []
    loop = (t) => {
      const start = performance.now()
      raw(t)
      if (last && game.time >= (game.brawl ? 5 : 7)) {
        const { labels } = scene
        if (
          labels.some((a, i) =>
            labels
              .slice(i + 1)
              .some((b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2),
          )
        )
          throw Error('Label overlap')
        samples.push([
          performance.now() - start,
          t - last,
          game.actors.filter((u) => u.hp && Tide.dist(game.player, u) < 500).length,
        ])
      }
      last = t
    }
  })
  await page.waitForFunction(() => game.time > 2.6)
  await page.keyboard.down('d')
  await page.keyboard.down('Space')
  await page.waitForFunction(() => game.player.x > (game.brawl ? 950 : 1300))
  await page.keyboard.up('d')
  await page.mouse.move(viewport.width * 0.66, viewport.height / 2)
  await page.keyboard.down('q')
  await page.waitForTimeout(320)
  await page.keyboard.up('q')
  await page.waitForTimeout(400)
  await page.keyboard.press('e')
  await page.waitForFunction(() => game.time > (game.brawl ? 12 : 14))
  const stats = await page.evaluate(() => {
    function percentile(i, p) {
      const a = samples.map((row) => row[i]).sort((a, b) => a - b)
      return +a[Math.floor((a.length - 1) * p)].toFixed(2)
    }
    return {
      brawl: game.brawl,
      dpr: devicePixelRatio,
      frames: samples.length,
      peakHeroes: percentile(2, 1),
      damage: Math.round(game.player.dealt),
      loopMs: [percentile(0, 0.5), percentile(0, 0.95)],
      rafMs: [percentile(1, 0.5), percentile(1, 0.95)],
      fps: +((samples.length * 1000) / samples.reduce((sum, v) => sum + v[1], 0)).toFixed(1),
    }
  })
  console.log(browser.version(), viewport, stats)
  assert.ok(stats.frames > 30 && stats.peakHeroes > 1)
  assert.deepEqual(errors, [])
  await context.close()
}
;(async () => {
  const browser = await chromium.launch()
  try {
    for (const b of [false, true]) await run(browser, b)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
