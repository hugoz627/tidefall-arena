const { test } = require('node:test')
const assert = require('node:assert/strict')
const T = require('../js/game.js')
const create = (brawl = false, pick = 0, seed = 42) => T.create({ brawl, pick, seed })
function seconds(g, n) {
  for (let i = 0; i < n * 30; i++) g.step()
}
test('每队五人，唯一玩家，三路与长堤使用独立地形与塔位', () => {
  for (const brawl of [false, true]) {
    const g = create(brawl)
    assert.equal(g.actors.filter((a) => !a.bot).length, 1)
    for (const t of [0, 1]) {
      const side = g.actors.filter((a) => a.team === t)
      assert.equal(side.length, 5)
      assert.equal(new Set(side.map((a) => a.kind)).size, 5)
      assert.equal(new Set(side.map((a) => a.home)).size, brawl ? 1 : 3)
    }
    assert.equal(g.buildings.length, brawl ? 6 : 14)
    assert.equal(g.map.lanes.length, brawl ? 1 : 3)
    g.step()
    assert.equal(g.units.filter((v) => v.type === 'minion').length, brawl ? 12 : 24)
  }
})
test('普攻距离、间隔、投射物、方向移动和眩晕', () => {
  for (const k of [0, 1]) {
    const g = create(false, k),
      p = g.player,
      v = g.actors[5]
    const hp = v.hp
    p.x = 1560
    v.stun = 1
    assert.equal(g.attack(p, v), false)
    v.x = p.x + 79
    v.y = p.y
    assert.ok(g.attack(p, v))
    assert.equal(g.attack(p, v), false)
    if (k === 1) {
      assert.equal(hp, v.hp)
      assert.equal(g.shots.length, 0)
      seconds(g, 0.1)
      assert.equal(g.shots.length, 1)
    }
    seconds(g, 0.2)
    assert.ok(hp > v.hp)
  }
  const g = create(),
    p = g.player,
    x = p.x
  g.step({ move: { x: 999, y: p.y } })
  assert.ok(p.x > x)
  p.stun = 1
  assert.equal(g.cast(p, 0), false)
})
test('六位英雄的十八种技能能施放并进入冷却，三级之前锁定大招', () => {
  for (let k = 0; k < 6; k++) {
    const g = create(false, k),
      p = g.player,
      v = g.actors[6]
    v.x = p.x + 94
    v.y = p.y
    assert.equal(g.cast(p, 2), false)
    p.level = 3
    for (const i of [0, 1, 2]) {
      assert.equal(g.cast(p, i, v), true)
      assert.equal(g.cast(p, i, v), false)
      assert.equal(p.cd[i], T.heroes[k].skills[i][1])
    }
    assert.ok(g.fx.length > 0)
    assert.ok(v.hp < v.max)
    seconds(g, 1)
    assert.ok(p.cd[2] < T.heroes[k].skills[2][1])
  }
})
test('技能效果区分治疗、突进、禁锢、护盾和延迟伤害', () => {
  const g = create(false, 4),
    p = g.player,
    v = g.actors[5]
  v.x = p.x + 100
  v.y = p.y
  p.hp = 200
  g.cast(p, 1)
  assert.ok(p.hp > 200)
  g.cast(p, 0, v)
  assert.ok(v.stun > 0)
  const q = create(),
    a = q.player,
    x = a.x
  q.cast(a, 0, { x: x + 300, y: a.y })
  assert.ok(a.x > x + 200)
  q.cast(a, 1)
  assert.ok(a.shield > 0)
  const boss = q.units.find((z) => z.team === 2)
  a.level = 3
  a.x = boss.x - 180
  a.y = boss.y
  q.cast(a, 2, boss)
  assert.equal(boss.hp, boss.max)
  seconds(q, 1.9)
  assert.ok(boss.hp < boss.max)
})
test('外塔保护内塔，打穿任意一路解锁潮井，胜负后冻结对局', () => {
  for (const b of [true, false]) {
    const g = create(b),
      p = g.player,
      c = g.cores[1]
    const [inside, outside] = g.buildings.filter((x) => x.team && x.lane === 0)
    g.damage(p, c, 99999)
    assert.equal(c.hp, c.max)
    g.damage(p, inside, 99999)
    assert.equal(inside.hp, inside.max)
    g.damage(p, outside, 99999)
    assert.equal(outside.hp, 0)
    g.damage(p, inside, 99999)
    assert.equal(inside.hp, 0)
    g.damage(p, c, 99999)
    assert.equal(g.winner, 0)
    seconds(g, 1)
    assert.equal(g.time, 0)
  }
})
test('击杀、助攻、阵亡后复活，乱斗复活更快', () => {
  const waits = []
  for (const b of [false, true]) {
    const g = create(b),
      p = g.player,
      a = g.actors[1],
      v = g.actors[6]
    g.damage(a, v, 1)
    g.damage(p, v, 9999)
    assert.equal(p.kills, 1)
    assert.equal(a.assists, 1)
    assert.equal(v.deaths, 1)
    waits.push(v.respawn)
    assert.equal(v.hp, 0)
    seconds(g, v.respawn + 0.2)
    assert.equal(v.hp, v.max)
  }
  assert.ok(waits[1] < waits[0])
})
test('加速经济、升级与装备六格限制', () => {
  const g = create(),
    b = create(true),
    u = g.player
  assert.equal(g.buy(u, 0), false)
  seconds(g, 6)
  seconds(b, 6)
  assert.ok(b.player.gold > u.gold)
  assert.ok(b.player.xp > u.xp)
  u.gold = 5000
  for (const i of [0, 1, 2, 3, 0, 1]) assert.equal(g.buy(u, i), true)
  assert.equal(g.buy(u, 2), false)
  assert.equal(u.power, T.heroes[0].power + 54)
  assert.ok(u.cdr < 1)
  assert.equal(u.max, T.heroes[0].hp + 680)
  assert.ok(u.speed > T.heroes[0].speed)
  seconds(g, 16)
  assert.ok(u.level > 1)
})
test('潮兽全队增伤，长堤补给治疗并进入刷新倒计时', () => {
  const g = create(),
    boss = g.units.find((u) => u.team === 2)
  g.damage(g.player, boss, 9999)
  assert.equal(g.buff[0], 32)
  assert.equal(boss.respawn, 52)
  const v = g.actors[6]
  g.damage(g.actors[3], v, 100)
  assert.equal(v.max - v.hp, 125)
  const b = create(true),
    s = b.supplies[0]
  s.t = 0
  b.player.hp = 100
  b.player.x = s.x
  b.player.y = s.y
  b.step()
  assert.ok(b.player.hp > 300 && b.player.boost > 0 && s.t > 16)
})
for (const b of [false, true])
  for (const seed of [42, 167, 205]) {
    test((b ? '乱斗' : '常规') + '真人席静止，AI 推进并结束，种子 ' + seed, () => {
      const g = create(b, 0, seed)
      while (g.winner === null && g.time < 420) g.step()
      console.log(
        JSON.stringify({
          brawl: b,
          seed,
          time: +g.time.toFixed(2),
          winner: g.winner,
          score: g.score,
          ...g.stats,
        }),
      )
      assert.notEqual(g.winner, null)
      assert.equal(g.cores[1 - g.winner].hp, 0)
      for (const event of ['guard', 'flee', 'support', 'cast', b ? 'pack' : 'beast'])
        assert.ok(g.stats[event] > 0)
      assert.ok(g.actors.every((a) => Number.isFinite(a.x + a.y + a.hp)))
    })
  }

test('近战前摇中主动走开可取消，收招前不会提前结算', () => {
  const g = create(),
    p = g.player,
    v = g.actors[5]
  p.x = 1560
  Object.assign(v, { x: p.x + 86, y: p.y, stun: 1 })
  g.attack(p, v)
  assert.equal(v.hp, v.max)
  const x = p.x
  g.step({ move: { x: 100, y: p.y } })
  assert.ok(p.x < x)
  seconds(g, 0.22)
  assert.equal(v.hp, v.max)
  assert.ok(g.attack(p, v))
  seconds(g, 0.2)
  assert.ok(v.hp < v.max)
})

test('长堤边缘冲锋只命中实际路径，预览给出边界处的落点', () => {
  const g = create(true),
    p = g.player,
    v = g.actors[5]
  Object.assign(p, { x: 1100, y: 194 })
  Object.assign(v, { x: 1210, y: 154 })
  const target = { x: 1260, y: 34 }
  const plan = g.preview(p, 0, target)
  assert.equal(plan.end.y, 154)
  assert.equal(plan.end.x, 1140)
  g.cast(p, 0, target)
  assert.ok(T.dist(p, plan.end) < 0.01)
  assert.equal(v.hp, v.max)
})

test('离开红色预警区能避开首轮伤害', () => {
  const g = create(false),
    p = g.player,
    v = g.actors[5]
  Object.assign(p, { x: 1650, y: 1020 })
  Object.assign(v, { x: 1390, y: 1020, kind: 0, level: 3, bot: false })
  g.cast(v, 2, { x: 1550, y: 1020 })
  assert.equal(g.fields[0].q.x, 1550)
  for (let i = 0; i < 56; i++) g.step({ move: { x: 1790, y: 1020 } })
  assert.equal(g.fields.length, 0)
  assert.equal(p.hp, p.max)
})

test('最低基础移速的英雄从巨浪中心起步，留出反应时间后仍能走出首击', () => {
  const g = create(false, 2),
    p = g.player,
    v = g.actors[5]
  Object.assign(p, { x: 1650, y: 1020 })
  Object.assign(v, { x: 1390, y: 1020, kind: 0, level: 3, bot: false })
  g.cast(v, 2, p)
  seconds(g, 0.2)
  for (let i = 0; i < 55; i++) g.step({ move: { x: 1650, y: 1300 } })
  assert.equal(g.fields.length, 0)
  assert.equal(p.hp, p.max)
})
