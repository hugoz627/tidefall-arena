// 额外的浏览器冒烟测试，显式拦截所有外部请求。
const { firefox, webkit } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const assert = require('node:assert/strict')
async function check(engine) {
  const browser = await engine.launch()
  try {
    const errors = []
    const page = await browser.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route(/^https?:/, (r) => {
      errors.push(r.request().url())
      return r.abort()
    })
    await page.goto(
      pathToFileURL(resolve(__dirname, '../index.html')).href + (process.env.LANLING ? '#lanling' : ''),
    )
    if (process.env.LANLING) await page.evaluate(() => Lanling.ready)
    for (const mode of ['#standard', '#brawl']) {
      await page.click(mode)
      await page.click('#play')
      await page.keyboard.down('d')
      await page.waitForFunction(() => game.player.x > 370)
      await page.keyboard.up('d')
      await page.keyboard.press('q')
      await page.waitForFunction(() => game.player.cd[0] > 0)
      await page.click('#pause')
      await page.getByText('返回选角').click()
      console.log(engine.name(), browser.version(), mode, 'OK')
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
;(async () => {
  for (const engine of [firefox, webkit]) await check(engine)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
