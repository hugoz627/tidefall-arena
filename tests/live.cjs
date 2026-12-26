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
  // 本机 RSS 只取当前自动化浏览器渲染进程的瞬时样本，和应用缓存分开记录。
  const cdp = await browser.newBrowserCDPSession()
  async function rendererMiB() {
    if (process.platform !== 'darwin') return null
    const { processInfo } = await cdp.send('SystemInfo.getProcessInfo')
    const pids = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id)
    if (!pids.length) return null
    const output = require('node:child_process').execFileSync('/bin/ps', ['-o', 'rss=', '-p', pids.join(',')])
    return Math.round(
      String(output)
        .trim()
        .split(/\s+/)
        .reduce((sum, n) => sum + Number(n), 0) / 1024,
    )
  }
  const start = Date.now()
  await page.goto(url)
  await page.evaluate(() => Lanling.ready)
  const lobby = Date.now() - start
  const lobbyMiB = await rendererMiB()
  const launch = Date.now()
  if (brawl) await page.click('#brawl')
  await page.click('#play')
  await page.click('#skip')
  await page.waitForFunction(() => Lanling.stats.drawn > 0)
  const battle = Date.now() - launch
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
      sprites: Lanling.stats,
      peakHeroes: percentile(2, 1),
      damage: Math.round(game.player.dealt),
      loopMs: [percentile(0, 0.5), percentile(0, 0.95)],
      rafMs: [percentile(1, 0.5), percentile(1, 0.95)],
      fps: +((samples.length * 1000) / samples.reduce((sum, v) => sum + v[1], 0)).toFixed(1),
    }
  })
  const combatMiB = await rendererMiB()
  await cdp.detach()
  console.log(browser.version(), viewport, { lobby, battle, lobbyMiB, combatMiB }, stats)
  assert.equal(stats.sprites.failed, 0)
  assert.ok(stats.sprites.peak <= stats.sprites.limit)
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
