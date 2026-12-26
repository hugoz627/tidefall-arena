// Playwright 直接录制浏览器画面。输入只用鼠标与键盘，正常帧速，不改英雄属性和时间流速。
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const { tmpdir } = require('node:os')
const url = pathToFileURL(resolve(__dirname, '../index.html')).href + (process.env.LANLING ? '#lanling' : '')
async function capture(browser, brawl) {
  const size = { width: 1280, height: 720 }
  const context = await browser.newContext({
    viewport: size,
    offline: true,
    recordVideo: { dir: process.argv[2] || tmpdir(), size },
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  // 同回归用例，固定初始随机种子与乱斗抽签。
  await page.addInitScript(
    ([seed, draw]) => {
      Date.now = () => seed
      Math.random = () => draw
    },
    [brawl ? 167 : 42, process.env.LANLING ? 0 : (Number(process.env.BRAWL_PICK || 1) + 0.5) / 6],
  )
  await page.goto(url)
  if (process.env.LANLING) await page.evaluate(() => Lanling.ready)
  if (brawl) await page.click('#brawl')
  else if (process.env.PICK) await page.locator('.pick').nth(Number(process.env.PICK)).click()
  await page.click('#play')
  await page.click('#skip')
  const until = (t) => page.waitForFunction((t) => game.time >= t, t)
  const skill = async (key, duration) => {
    await page.keyboard.down(key)
    await page.waitForTimeout(duration)
    await page.keyboard.up(key)
  }
  const move = async (x, y) => {
    const pt = await page.evaluate(([x, y]) => scene.screen({ x, y }), [x, y])
    await page.mouse.click(pt.x, pt.y)
  }
  const aim = async () => {
    const pt = await page.evaluate(() => {
      const p = game.player
      const v = game.near(p, 650, true, (u) => u.team === 1 && u.type === 'hero')
      return scene.screen(v || { x: p.x + 250, y: p.y })
    })
    await page.mouse.move(pt.x, pt.y)
  }
  const report = () =>
    page.evaluate(() => ({
      kind: game.player.kind,
      time: game.time,
      hp: Math.round(game.player.hp),
      x: Math.round(game.player.x),
      dealt: Math.round(game.player.dealt),
      active: game.actors.filter((v) => v.hp && Tide.dist(game.player, v) < 500).length,
      cd: game.player.cd.map(Math.ceil),
    }))
  await until(1.2)
  await move(brawl ? 760 : 870, brawl ? 465 : 950)
  await until(3.1)
  await move(brawl ? 956 : 1050, brawl ? 369 : 1096)
  await until(4.7)
  await move(brawl ? 1020 : 1320, brawl ? 347 : 1070)
  await until(brawl ? 5.8 : 5.65)
  if (!brawl) await move(1490, 1050)
  await until(brawl ? 6.4 : 7.25)
  console.log(await report())
  await aim()
  await skill('q', 540)
  await page.keyboard.down('Space')
  await until(brawl ? 7.6 : 8.3)
  await aim()
  await skill('e', 230)
  await until(brawl ? 8.3 : 9.1)
  console.log(await report())
  await page.keyboard.down(brawl ? 's' : 'w')
  await page.waitForTimeout(405)
  await page.keyboard.up(brawl ? 's' : 'w')
  await until(brawl ? 10.3 : 11.1)
  await page.keyboard.up('Space')
  await page.keyboard.down('a')
  await page.waitForTimeout(520)
  await page.keyboard.up('a')
  const stats = await report()
  console.log(stats)
  console.log(await page.evaluate(() => Lanling.stats))
  await context.close()
  if (process.argv[2]) {
    const filename = (brawl ? 'bridge' : 'islands') + '-' + stats.kind + '.webm'
    await page.video().saveAs(resolve(process.argv[2], filename))
    await page.video().delete()
    console.log(filename)
  } else console.log(await page.video().path())
  assert.ok(stats.dealt > 0)
  assert.deepEqual(errors, [])
}
;(async () => {
  const browser = await chromium.launch()
  try {
    for (const b of [false, true]) await capture(browser, b)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
