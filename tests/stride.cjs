// 样板与候选版都用 30 Hz 原循环，指定完全一致的每步移动向量和普攻指令。
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const { mkdirSync, writeFileSync } = require('node:fs')
const assert = require('node:assert/strict')
const out = resolve(process.argv[2] || 'test-results/stride')
mkdirSync(out, { recursive: true })

function trace() {
  const results = []
  for (const state of ['run', 'slow', 'boost']) {
    for (let k = 0; k < 16; k++) {
      const g = Tide.create({ seed: 42, pick: 0 })
      const p = g.player
      const u = g.actors[5]
      // 静止靶与测试场分离，单独测 16 个含量化误差的直线方向。
      Object.assign(p, { x: 1650, y: 1020 })
      if (state !== 'run') p[state] = 4
      const a = (k * Math.PI) / 8
      Lanling.pose(p, 0)
      let origin,
        foot,
        count = 0,
        drift = 0,
        attacks = 0,
        recovery = 0
      for (let i = 1; i <= 42; i++) {
        Object.assign(u, Tide.offset(p, a + 1.57, 89), { stun: 2 })
        g.step({ move: Tide.offset(p, a, 100), attack: true })
        const pose = Lanling.pose(p, g.time),
          lower = pose.lower
        if (!lower) throw Error('Missing gait')
        if (pose.clip === 'cut') {
          attacks++
          if (pose.frame === 11) recovery++
        }
        if (!lower.anchor) {
          origin = null
          continue
        }
        const ground = TideView.project(p.x, p.y)
        const rect = lanlingAtlas.frames[lower.direction][lower.clip][lower.frame]
        const x = ground.x + rect[14] / 200 + lower.shiftX
        const y = ground.y + rect[15] / 200 + lower.shiftY
        const side = Math.floor(lower.phase * 2)
        if (origin && foot === side) {
          drift = Math.max(drift, Math.hypot(x - origin.x, y - origin.y))
          count++
        } else origin = { x, y }
        foot = side
      }
      if (count < 15 || drift > 2 || attacks < 12 || !recovery)
        throw Error(JSON.stringify({ k, count, drift, attacks, recovery }))
      results.push({ state, k, count, drift, attacks, recovery })
    }
  }
  const g = Tide.create({ seed: 42, pick: 0 })
  const u = g.player
  let last = Lanling.pose(u, 0).direction
  const turns = [last]
  for (let i = 0; i < 8; i++) {
    g.step({ move: Tide.offset(u, i < 4 ? Math.PI : 0, 100) })
    const next = Lanling.pose(u, g.time).direction
    if (Math.abs(((next - last + 24) % 16) - 8) > 2) throw Error('Turn jump')
    last = next
    turns.push(last)
  }
  if (turns[4] === turns[0] || turns[8] !== turns[0]) throw Error('Incomplete turn')
  return { results, turns }
}

async function run(browser, brawl, base, mobile) {
  const size = mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 }
  const name = (brawl ? 'bridge' : 'islands') + (base ? '-old' : '-new')
  const context = await browser.newContext({
    viewport: size,
    offline: true,
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
    recordVideo: mobile ? undefined : { dir: out, size },
  })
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
  await page.goto(pathToFileURL(resolve(base || resolve(__dirname, '..'), 'index.html')).href + '#lanling')
  await page.evaluate(() => Lanling.ready)
  if (!base && !brawl && mobile) {
    const data = await page.evaluate(trace)
    writeFileSync(resolve(out, 'foot.json'), JSON.stringify(data, null, 2))
    console.log(
      'Support samples',
      data.results.reduce((sum, r) => sum + r.count, 0),
      'drift',
      Math.max(...data.results.map((r) => r.drift)),
      'turns',
      data.turns,
    )
  }
  await page.evaluate(
    async ({ brawl, mobile }) => {
      if (brawl) document.querySelector('#brawl').click()
      document.querySelector('#play').click()
      document.querySelector('#skip').click()
      const pivot = brawl ? 269 : 300
      window.log = []
      const raw = game.step
      const p = game.player
      game.step = () => {
        const t = game.tick - pivot
        const a = t < 0 ? 0.13 : t < 15 ? -Math.PI / 2 : t < 30 ? 0 : t < 44 ? Math.PI / 2 : Math.PI
        raw({ move: game.tick >= 96 && Tide.offset(p, a, 100), attack: game.tick >= 96 })
        if (t < 70 && (p.swing >= 0.239 || p.wind === 0.133 || !t || t === 69))
          window.log.push([game.tick, p.x, p.y, p.hp, p.wind, p.swing, p.dealt])
      }
      if (mobile) {
        cancelAnimationFrame(frame)
        while (game.tick < (brawl ? 226 : 305)) game.step()
        for (let i = 0; i < 24; i++) {
          scene.draw()
          if (i === 0 && Lanling?.settle) await Lanling.settle()
        }
        hud()
      }
    },
    { brawl, mobile },
  )
  if (!mobile) await page.waitForFunction(() => game.tick >= (game.brawl ? 339 : 370))
  else {
    await page.screenshot({ path: resolve(out, name + '-phone.png') })
    const stats = await page.evaluate(async () => {
      // 人工摆位压力测试。双方五人同时进入中路，施法、锁定与伤害采用原规则。
      start()
      cancelAnimationFrame(frame)
      const cx = game.map.w / 2,
        cy = game.map.mid
      const lines = [
        [-35, 0],
        [-81, 31],
        [-122, -39],
        [-58, -64],
        [-154, 22],
        [32, 3],
        [66, 59],
        [86, -56],
        [124, 6],
        [17, -81],
      ]
      game.actors.forEach((u, i) => {
        u.x = cx + lines[i][0]
        u.y = cy + lines[i][1]
        if (u.hp) game.cast(u, i % 2, game.actors[i < 5 ? 5 : 0])
      })
      game.actors.forEach((u, i) => {
        u.x = cx + lines[i][0]
        u.y = cy + lines[i][1]
      })
      for (let i = 0; i < 24; i++) {
        scene.draw(null, game.actors[5])
        if (i === 0 && Lanling?.settle) await Lanling.settle()
      }
      hud()
      return {
        visible: game.actors.filter((u) => u.hp > 0 && Tide.dist(u, game.player) < 200).length,
        fx: game.fx.length,
        foot: scene.screen(game.player),
      }
    })
    console.log(name, stats)
    await page.screenshot({ path: resolve(out, name + '-stress.png') })
    assert.equal(stats.visible, 10)
  }
  const log = await page.evaluate(() => window.log)
  await context.close()
  if (!mobile) {
    await page.video().saveAs(resolve(out, name + '-stride.webm'))
    await page.video().delete()
    assert.ok(log.filter((row) => row[5] >= 0.239).length >= 2 && log.at(-1)[6] > 0)
  }
  assert.deepEqual(errors, [])
  return log
}
;(async () => {
  const browser = await chromium.launch()
  try {
    for (const mobile of process.env.STILLS ? [true] : [true, false]) {
      for (const brawl of [false, true]) {
        const before = process.env.BASELINE && (await run(browser, brawl, process.env.BASELINE, mobile))
        const after = await run(browser, brawl, null, mobile)
        if (before) assert.deepEqual(after, before)
        if (!mobile)
          writeFileSync(resolve(out, (brawl ? 'bridge' : 'islands') + '-timing.json'), JSON.stringify(after))
      }
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
