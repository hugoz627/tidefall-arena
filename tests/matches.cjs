// 从选角 UI 开始，逐人逐模式快进至潮井摧毁。托管只驱动已有 AI，不改属性与胜负。
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { strict: assert } = require('node:assert')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const url = pathToFileURL(resolve(process.env.GAME_ROOT || resolve(__dirname, '..'), 'index.html')).href

async function play(browser, kind, brawl) {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(
    ({ kind, brawl }) => {
      Math.random = () => (kind + 0.5) / 6
      Date.now = () => (brawl ? 167 : 42)
    },
    { kind, brawl },
  )
  await page.goto(url)
  if (brawl) await page.click('#brawl')
  else await page.locator('.pick').nth(kind).click()
  await page.click('#play')
  const result = await page.evaluate(() => {
    game.player.bot = true
    while (game.winner === null && game.time < 600) game.step()
    return {
      kind: game.player.kind,
      brawl: game.brawl,
      time: game.time,
      winner: game.winner,
      dealt: game.player.dealt,
      core: game.cores.map((v) => v.hp),
    }
  })
  console.log(JSON.stringify(result))
  assert.equal(result.kind, kind)
  assert.equal(result.brawl, brawl)
  assert.ok(result.winner !== null && !result.core[1 - result.winner] && result.dealt > 0)
  await page.waitForSelector('#modal table')
  assert.equal(await page.locator('#modal tbody tr').count(), 10)
  await page.getByRole('button', { name: '重新开局' }).click()
  await page.waitForFunction(() => game.winner === null && game.tick > 1 && game.tick < 60)
  assert.deepEqual(await page.evaluate(() => [game.player.kind, game.brawl, game.player.bot]), [
    kind,
    brawl,
    false,
  ])
  assert.deepEqual(errors, [])
  await page.close()
}
;(async () => {
  const browser = await chromium.launch()
  try {
    for (const brawl of [false, true]) for (let kind = 0; kind < 6; kind++) await play(browser, kind, brawl)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
