// 用真实离线入口验证朝向、图集与动作时钟，静止靶仅用于命中时序断言。
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { strict: assert } = require('node:assert')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const { mkdirSync } = require('node:fs')
const root = resolve(__dirname, '..')
const url = (path) => pathToFileURL(resolve(root, path)).href
const output = process.argv[2]
if (output) mkdirSync(output, { recursive: true })

async function inspect(page) {
  await page.goto(url('lanling.html'))
  await page.waitForSelector('#clips [value="hurt"]')
  assert.match(await page.locator('output').textContent(), /高清定帧/)
  await page.keyboard.press('ArrowRight')
  assert.match(await page.locator('output').textContent(), /45°/)
  await page.click('[value="cut"]')
  await page.keyboard.press('Space')
  const saved = await page.locator('output').textContent()
  await page.click('#step')
  assert.notEqual(await page.locator('output').textContent(), saved)
  await page.click('a[href$="#lanling"]')
  await page.evaluate(() => Lanling.ready)
  const result = await page.evaluate(async () => {
    const check = (condition, msg) => {
      if (!condition) throw new Error(msg)
    }
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    canvas.width = canvas.height = 400
    ctx.translate(200, 300)
    const headings = new Set()
    let count = 0
    for (const [direction, clips] of lanlingAtlas.frames.entries()) {
      await Lanling.prepare(0, direction, Object.keys(clips))
      const face = Math.PI / 2 - (direction * Math.PI) / 8 - TideView.yaw
      const p = Lanling.pose({ face, id: 0 }, 0)
      check(direction === p.direction, 'Incorrect yaw')
      headings.add(p.direction)
      for (const [clip, poses] of Object.entries(clips)) {
        for (const [frame, rect] of poses.entries()) {
          check(
            rect.slice(0, clip === 'strideCut' ? 10 : 16).every(Number.isInteger) &&
              rect[2] > 0 &&
              rect[3] > 0,
            'Broken crop',
          )
          check(Lanling.draw(ctx, { clip, frame, direction }, 1), 'Missing frame')
          count++
        }
      }
    }
    const impact = []
    for (const brawl of [false, true]) {
      const setup = () => {
        const g = Tide.create({ brawl, pick: 0, seed: 42 })
        const u = g.player,
          target = g.actors[5]
        Object.assign(u, { x: g.map.w * 0.5 - 110, y: g.map.mid })
        Object.assign(target, { x: u.x + 86, y: u.y, stun: 3 })
        return { g, u, target, pose: () => Lanling.pose(u, g.time) }
      }
      {
        const { g, u, target, pose } = setup()
        check(g.attack(u, target), 'Attack failed')
        for (let i = 0; i < 12; i++) {
          check(pose().clip === 'cut' && pose().frame === i, 'Cut offset ' + i)
          check(target.hp < target.max === i >= 4, 'Hit offset ' + i)
          if (i === 4) check(Lanling.pose(target, g.time).clip === 'hurt', 'Missing recoil')
          g.step()
        }
        check(pose().clip === 'idle', 'Missing recovery')
      }
      {
        const { g, u, target, pose } = setup()
        g.attack(u, target)
        g.step({ move: { x: u.x - 200, y: u.y } })
        check(pose().clip === 'run' && !u.pending, 'Wind cancellation')
        u.slow = 1
        g.step({ move: { x: u.x - 200, y: u.y } })
        check(pose().clip === 'walk', 'Slow walk')
      }
      for (let i = 0; i < 3; i++) {
        const { g, u, target, pose } = setup()
        const x = u.x
        u.level = 3
        check(g.cast(u, i, target), 'Cast failed')
        check(pose().clip === ['dash', 'spin', 'wave'][i] && pose().frame === 0, 'Incorrect cast')
        if (i === 0) check(u.x > x, 'Missing dash')
        if (i === 1) check(u.shield > 0, 'Missing guard')
        if (i !== 2) check(target.hp < target.max, 'Missing instant hit')
        else {
          const ticks = Math.ceil(g.fields[0].t / Tide.dt)
          for (let j = 0; j < ticks; j++) {
            check(u.dealt === 0, 'Early wave damage')
            g.step()
          }
          check(u.dealt > 0, 'Missing delayed damage')
          impact.push(ticks)
        }
      }
    }
    return { count, headings: headings.size, impact }
  })
  console.log(result)
  assert.deepEqual(result, { count: 1888, headings: 16, impact: [54, 54] })
}

// 每对画面锁定相同生成种子、逻辑步、视口和镜头收敛次数。
async function compare(browser, brawl, sample) {
  const viewport = brawl ? { width: 1280, height: 720 } : { width: 1440, height: 900 }
  const page = await browser.newPage({ viewport, offline: true, hasTouch: brawl })
  await page.addInitScript(
    (seed) => {
      Date.now = () => seed
      Math.random = () => 0
    },
    brawl ? 167 : 42,
  )
  const base = !sample && process.env.BASELINE ? resolve(process.env.BASELINE, 'index.html') : 'index.html'
  await page.goto(url(base) + '#lanling')
  await page.evaluate(() => Lanling.ready)
  await page.evaluate((brawl) => {
    if (brawl) document.querySelector('#brawl').click()
    document.querySelector('#play').click()
    cancelAnimationFrame(frame)
    document.querySelector('#skip').click()
  }, brawl)
  const shots = []
  for (const [name, tick] of brawl
    ? [['bridge', 226]]
    : [
        ['stance', 96],
        ['approach', 185],
        ['mid', 316],
      ]) {
    const state = await page.evaluate(
      async ({ tick, brawl }) => {
        const stop = brawl ? 216 : 306
        while (game.tick < tick) {
          const tick = game.tick
          if (tick === 96) {
            held.add('d')
            held.add(' ')
          }
          if (tick === stop) held.delete('d')
          if (tick === stop + 5) commands.push({ skill: 1 })
          game.step(input())
        }
        for (let i = 0; i < 24; i++) {
          scene.draw(walkTo, focus)
          if (i === 0 && Lanling?.settle) await Lanling.settle()
        }
        hud()
        const p = game.player
        return [game.tick, p.kind, p.x, p.y, p.hp, scene.screen(p), game.score, p.cd]
      },
      { tick, brawl },
    )
    shots.push(state)
    await page.screenshot({
      path: resolve(output, name + (sample ? '-new' : '-old') + '.png'),
      animations: 'disabled',
    })
  }
  await page.close()
  return shots
}
;(async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ offline: true })
    const problems = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('request', (r) => {
      if (!/^file:|^data:/.test(r.url())) problems.push(r.url())
    })
    await inspect(page)
    await page.close()
    assert.deepEqual(problems, [])
    if (output)
      for (const brawl of [false, true]) {
        const old = await compare(browser, brawl, false)
        const current = await compare(browser, brawl, true)
        assert.deepEqual(current, old)
        console.log(current)
      }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
