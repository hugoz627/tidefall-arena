// 用本机浏览器从文件入口逐人核对选角、动作、脚步与命中。静止靶仅在独立模拟里使用。
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { strict: assert } = require('node:assert')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const { mkdirSync, statSync } = require('node:fs')
const root = resolve(process.env.GAME_ROOT || resolve(__dirname, '..'))
const url = pathToFileURL(resolve(root, 'index.html')).href
const out = resolve(process.argv[2] || 'test-results/crew')
mkdirSync(out, { recursive: true })

async function atlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 250
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.translate(125, 154)
  const counts = []
  for (let kind = 0; kind < 6; kind++) {
    const clips = ['idle', 'walk', 'run', 'cut', 'dash', 'spin', 'wave', 'hurt']
    if (!kind) clips.push('strideCut')
    let count = 0
    for (let direction = 0; direction < 16; direction++) {
      await Lanling.prepare(kind, direction, clips)
      for (const clip of clips) {
        const frames = tideAtlases[kind].frames[direction][clip]
        for (const [frame, rect] of frames.entries()) {
          if (!rect.at(-1).startsWith('M') || rect[2] <= 0 || rect[3] <= 0) throw Error('Broken outline')
          if (!Lanling.draw(ctx, { kind, clip, frame, direction }, 0.5, '#ff5a67'))
            throw Error('Missing frame ' + [kind, direction, clip, frame])
          count++
        }
      }
    }
    counts.push(count)
  }
  return { counts, stats: Lanling.stats }
}

function impacts() {
  const results = []
  for (const brawl of [false, true])
    for (let pick = 0; pick < 6; pick++) {
      const check = (ok, label) => {
        if (!ok) throw Error([brawl, pick, label].join(' '))
      }
      const setup = () => {
        const g = Tide.create({ brawl, pick, seed: 42 })
        const p = g.player,
          v = g.actors[5]
        Object.assign(p, { x: g.map.w / 2 - 42, y: g.map.mid, level: 3 })
        Object.assign(v, { x: p.x + 84, y: p.y, stun: 4 })
        return { g, p, v }
      }
      const { g, p, v } = setup()
      const start = p.y
      const release = p.range > 135 ? 3 : 4
      const frames = new Set()
      Lanling.pose(p, 0)
      let hit
      for (let tick = 0; tick < release + 8; tick++) {
        g.step({ attack: true, move: { x: p.x, y: p.y + 300 } })
        const pose = Lanling.pose(p, g.time)
        check(pose.lower && pose.clip === 'cut' && pose.frame === 4 - release + tick, 'Moving cut ' + tick)
        frames.add(pose.lower.frame)
        check(p.swing > 0 === tick >= release, 'Release')
        if (tick < release) check(p.dealt === 0, 'Early damage')
        if (p.dealt > 0 && hit === undefined) hit = tick
      }
      check(frames.size >= 7 && p.y - start > 45 && hit >= release, 'Walk and attack')
      check(release === 4 ? hit === 4 : hit > release, 'Projectile delay')
      g.step()
      check(Lanling.pose(p, g.time).clip === 'idle', 'Stuck after release')
      const casts = []
      for (let slot = 0; slot < 3; slot++) {
        const { g, p, v } = setup()
        if (pick === 4 && slot === 1) p.hp -= 400
        const before = p.hp
        check(g.cast(p, slot, v), 'Cast')
        const pose = Lanling.pose(p, g.time)
        check(pose.clip === ['dash', 'spin', 'wave'][slot] && pose.frame === 0 && p.cd[slot] > 0, 'Cast pose')
        let effect
        if (slot === 1 && pick === 2) effect = p.shield > 0 && 'guard'
        else if (slot === 1 && pick === 4) effect = p.hp > before && 'heal'
        else {
          let delay = 0
          while (p.dealt === 0 && delay < 68) {
            g.step()
            delay++
          }
          check(p.dealt > 0, 'Missing hit ' + slot)
          effect = { damage: Math.round(p.dealt), delay }
        }
        check(effect, 'Missing effect')
        casts.push(effect)
      }
      results.push({ brawl, pick, release, hit, legs: frames.size, casts })
    }
  return results
}

async function verify(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 900 } })
  const errors = [],
    files = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.url().startsWith('file:')) files.add(r.url())
    else if (!r.url().startsWith('data:')) errors.push(r.url())
  })
  await page.addInitScript(() => {
    Date.now = () => 42
  })
  await page.goto(url)
  await page.evaluate(() => Lanling.ready)
  const size = [...files].reduce((sum, path) => sum + statSync(new URL(path)).size, 0)
  console.log('Lobby requests', files.size, 'bytes', size)
  assert.ok(size < 1024 * 1024)
  const seen = new Set()
  for (let k = 0; k < 6; k++) {
    await page.locator('.pick').nth(k).click()
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    assert.ok((await page.locator('#figure img').getAttribute('src')).endsWith('portrait-' + k + '.webp'))
    await page.screenshot({ path: resolve(out, 'select-' + k + '.png') })
    await page.click('#play')
    await page.waitForFunction(() => game.tick > 2)
    assert.equal(await page.evaluate(() => game.player.kind), k)
    assert.ok((await page.locator('#badge img').getAttribute('src')).endsWith('face-' + k + '.webp'))
    await page.keyboard.down('d')
    await page.keyboard.down('Space')
    await page.waitForFunction(() => game.player.x > 410)
    await page.keyboard.up('d')
    await page.keyboard.up('Space')
    await page.keyboard.press('q')
    await page.waitForFunction(() => game.player.cd[0] > 0)
    const actors = await page.evaluate(async () => {
      cancelAnimationFrame(frame)
      scene.draw()
      await Lanling.settle()
      scene.draw()
      return game.actors
        .filter((u) => u.bot && Tide.dist(u, game.player) < 660 && tideAtlases[u.kind])
        .map((u) => u.kind)
    })
    actors.forEach((kind) => seen.add(kind))
    await page.screenshot({ path: resolve(out, 'battle-' + k + '.png') })
    await page.click('#pause')
    await page.getByText('返回选角').click()
  }
  console.log('AI kinds', [...seen].sort())
  assert.equal(seen.size, 6)
  const result = await page.evaluate(atlas)
  console.log(result)
  assert.deepEqual(result.counts, [1888, 1696, 1696, 1696, 1696, 1696])
  assert.equal(result.stats.failed, 0)
  assert.ok(result.stats.evicted > 0 && result.stats.peak <= result.stats.limit)
  const summary = await page.evaluate(impacts)
  console.log(JSON.stringify(summary, null, 2))
  assert.equal(summary.length, 12)
  assert.deepEqual(errors, [])
}
;(async () => {
  const browser = await chromium.launch()
  try {
    await verify(browser)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
