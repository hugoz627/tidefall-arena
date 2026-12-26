// 固定步长对局。所有时间均以秒为单位，坐标与屏幕缩放无关。
const Tide = (() => {
  const clamp = (a, b, c) => Math.min(c, Math.max(a, b))
  const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
  const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
  const offset = (o, a, d) => ({ x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d })
  const dir = (team) => (team === 0 ? 1 : -1)
  const dt = 1 / 30
  const heroes = [
    [
      '澜翎',
      '逐潮剑客',
      '战士',
      '#4fffe7',
      1130,
      94,
      92,
      176,
      0.68,
      [
        ['掠潮', 4, 220, '向前突进，斩伤路径上的敌人'],
        ['回澜', 8, 150, '环斩周身，获得短时护盾'],
        ['沧海决', 23, 325, '唤起巨浪，震晕并重创区域内的敌人'],
      ],
    ],
    [
      '炽羽',
      '余烬猎手',
      '射手',
      '#ff9559',
      860,
      292,
      83,
      165,
      0.59,
      [
        ['流火', 5, 415, '向前射出五支穿透火矢'],
        ['逆焰', 7, 355, '向后翻跃，射出减速重箭'],
        ['陨星雨', 21, 385, '在目标区域连降四轮火雨'],
      ],
    ],
    [
      '礁魁',
      '礁岩守卫',
      '坦克',
      '#ffd166',
      1660,
      100,
      82,
      143,
      0.87,
      [
        ['破阵', 6, 194, '举盾冲锋，击晕沿途敌人'],
        ['铁壁', 9, 185, '给范围内的友方英雄加盾'],
        ['沉渊', 23, 228, '将周围敌人拉近，造成眩晕和伤害'],
      ],
    ],
    [
      '弥星',
      '夜空术师',
      '法师',
      '#c8a0ff',
      870,
      262,
      76,
      162,
      0.78,
      [
        ['星爆', 4, 365, '引爆目标区域，减速并伤害敌人'],
        ['闪烁', 8, 190, '瞬移，并在落点释放冲击波'],
        ['天轮', 24, 355, '在指定位置连续引爆三轮星环'],
      ],
    ],
    [
      '森铃',
      '藻歌医师',
      '辅助',
      '#adf777',
      1000,
      246,
      67,
      166,
      0.74,
      [
        ['缚枝', 5, 388, '打出穿透藤蔓，短暂禁锢敌人'],
        ['新芽', 8, 240, '治疗附近友方英雄与自己'],
        ['繁生', 23, 255, '展开花园，持续治疗友方并灼伤敌人'],
      ],
    ],
    [
      '夜枭',
      '薄暮刀客',
      '刺客',
      '#fb7fba',
      965,
      88,
      101,
      192,
      0.56,
      [
        ['落刃', 4, 235, '向前跃击，斩伤落点附近敌人'],
        ['影袭', 7, 265, '掷出双刃，同时加速并获得护盾'],
        ['终夜', 19, 315, '突袭目标区域，对残血敌人追加伤害'],
      ],
    ],
  ].map(([name, title, role, color, hp, range, power, speed, rate, skills]) => ({
    name,
    title,
    role,
    color,
    hp,
    range,
    power,
    speed,
    rate,
    skills,
  }))
  const items = [
    ['锋晶', '攻击 +22', 260],
    ['鲸甲', '生命 +340', 260],
    ['风鳍', '移速 +18 · 攻速 +15%', 300],
    ['月螺', '冷却缩减 15% · 攻击 +10', 340],
  ]
  function field(brawl) {
    const w = brawl ? 2440 : 3300,
      h = brawl ? 830 : 2040
    const mid = h / 2,
      base = brawl ? 164 : 226
    const lanes = brawl
      ? [
          [
            [base, mid],
            [w - base, mid],
          ],
        ]
      : [
          [
            [226, 1020],
            [414, 584],
            [707, 320],
            [1150, 268],
            [1650, 345],
            [2150, 268],
            [2593, 320],
            [2886, 584],
            [3074, 1020],
          ],
          [
            [226, 1020],
            [803, 1020],
            [1300, 1080],
            [2000, 960],
            [2497, 1020],
            [3074, 1020],
          ],
          [
            [226, 1020],
            [414, 1456],
            [707, 1720],
            [1150, 1772],
            [1650, 1695],
            [2150, 1772],
            [2593, 1720],
            [2886, 1456],
            [3074, 1020],
          ],
        ]
    function point(l, x) {
      const path = lanes[l]
      const i = path.findIndex((v, i) => i && v[0] >= x)
      const [a, b] = path[i < 0 ? path.length - 2 : i - 1],
        [c, d] = path[i < 0 ? path.length - 1 : i]
      return { x, y: b + (d - b) * clamp(0, (x - a) / (c - a), 1) }
    }
    return { w, h, base, mid, lanes, point }
  }
  function create({ brawl = false, pick = 0, seed = Date.now(), auto = false } = {}) {
    let n = seed >>> 0,
      seq = 0
    const rand = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
    const map = field(brawl)
    const { w, h, mid, base, lanes, point } = map
    const game = {
      map,
      brawl,
      seed,
      pick,
      time: 0,
      tick: 0,
      winner: null,
      score: [0, 0],
      buff: [0, 0],
      units: [],
      actors: [],
      buildings: [],
      cores: [],
      shots: [],
      fx: [],
      supplies: [],
      feed: [],
      events: [],
      stats: { support: 0, guard: 0, flee: 0, cast: 0, beast: 0, pack: 0 },
      step,
      cast,
      preview,
      fields: [],
      attack,
      buy,
      locked,
      near,
      damage,
    }
    const { units, actors, buildings, cores, stats } = game
    const emit = (type, data = {}) => game.events.push({ type, ...data })
    const fx = (kind, p, r, color, life = 0.36, extra = {}) =>
      game.fx.push({ kind, x: p.x, y: p.y, r, color, life, t: life, ...extra })
    const feed = (label, team) => {
      game.feed.unshift({ label, team, t: 4 })
      game.feed.length = Math.min(game.feed.length, 4)
    }
    const color = (u) => (u.team === 0 ? '#5aefe5' : u.team === 1 ? '#ff6b7e' : '#ffbc59')
    function spawn(type, team, p, hp, r, attr) {
      const u = {
        type,
        id: seq++,
        team,
        ...p,
        r,
        hp,
        max: hp,
        face: team === 0 ? 0 : Math.PI,
        atk: 0,
        stun: 0,
        slow: 0,
        shield: 0,
        boost: 0,
        hit: 0,
        combat: 0,
        walk: 0,
        swing: 0,
        wind: 0,
        pending: null,
        casting: 0,
        leap: 0,
        aimFace: 0,
        recoil: 0,
        shieldTime: 0,
        ...attr,
      }
      units.push(u)
      return u
    }
    for (let team = 0; team < 2; team++) {
      const x = team ? w - base : base
      cores.push(
        spawn('core', team, { x, y: mid }, brawl ? 3900 : 5100, 70, { range: 342, power: 155, rate: 0.85 }),
      )
      buildings.push(cores[team])
      lanes.forEach((_, lane) => {
        for (const [rank, t] of (brawl ? [460, 870] : [570, 1120]).entries()) {
          buildings.push(
            spawn('tower', team, point(lane, team ? w - t : t), brawl ? 1550 : 2220, 39, {
              lane,
              rank,
              range: 326,
              power: 145,
              rate: 0.85,
            }),
          )
        }
      })
      const roster = heroes.map((_, i) => i).filter((i) => team || i !== pick)
      for (let i = 0; i < 5; i++) {
        const kind = !team && !i ? pick : roster.splice(Math.floor(rand() * roster.length), 1)[0]
        const hero = heroes[kind],
          lane = brawl ? 0 : [1, 0, 2, 0, 2][i]
        const place = { x: x + dir(team) * (110 + (i % 2) * 48), y: mid + [0, -62, 62, -126, 126][i] }
        actors.push(
          spawn('hero', team, place, hero.hp, kind === 2 ? 29 : 23, {
            kind,
            place,
            lane,
            home: lane,
            index: i,
            bot: team !== 0 || i !== 0 || auto,
            name: hero.name,
            speed: hero.speed,
            power: hero.power,
            range: hero.range,
            rate: hero.rate,
            cd: [0, 0, 0],
            cdr: 1,
            level: 1,
            xp: 0,
            gold: 60,
            gear: [],
            kills: 0,
            deaths: 0,
            assists: 0,
            towers: 0,
            dealt: 0,
            last: new Map(),
            respawn: 0,
            order: 'advance',
            think: rand(),
            offset: (i % 2 ? 1 : -1) * (30 + rand() * 40),
          }),
        )
      }
    }
    game.player = actors[0]
    if (brawl) {
      for (const sign of [-1, 1]) game.supplies.push({ x: w / 2 + sign * 166, y: mid + sign * 184, t: 8 })
    } else {
      for (const sign of [-1, 1]) {
        const place = { x: w / 2 + sign * 145, y: mid + sign * 370 }
        spawn('beast', 2, place, 1660, 44, { place, range: 130, rate: 1.2, speed: 90, power: 85, respawn: 0 })
      }
    }
    function locked(u) {
      if (u.type === 'tower')
        return (
          !u.rank && buildings.some((t) => t.team === u.team && t.lane === u.lane && t.rank === 1 && t.hp > 0)
        )
      return (
        u.type === 'core' &&
        lanes.every((_, l) => buildings.some((t) => t.team === u.team && t.lane === l && t.hp > 0))
      )
    }
    function buy(u, i) {
      if (!items[i] || game.winner !== null || u.gear.length >= 6 || u.gold < items[i][2]) return false
      u.gold -= items[i][2]
      u.gear.push(i)
      if (i === 0) u.power += 22
      if (i === 1) {
        u.max += 340
        if (u.hp > 0) u.hp += 340
      }
      if (i === 2) {
        u.speed += 18
        u.rate /= 1.15
      }
      if (i === 3) {
        u.cdr *= 0.85
        u.power += 10
      }
      if (!u.bot) emit('buy')
      return true
    }
    function reward(u, gold, xp) {
      u.gold += gold
      if (u.level >= 15) return
      u.xp += xp
      if (u.xp >= 100 + u.level * 22) {
        u.xp -= 100 + u.level * 22
        u.level++
        u.max += 95
        u.power += 9
        if (u.hp > 0) {
          u.hp += 95
          if (!u.bot) fx('text', u, 0, '#ffde86', 1, { text: '等级 ' + u.level, dx: 64 })
        }
        if (!u.bot) emit('level')
      }
    }
    function heal(u, v) {
      if (u.hp <= 0) return
      const add = Math.min(u.max - u.hp, v)
      u.hp += add
      if (add >= 5) fx('text', u, 0, '#9dff9b', 0.8, { text: '+' + Math.ceil(add) })
    }
    const enemies = (u, v) => u.team !== v.team && v.hp > 0
    const structure = (u) => u.type === 'tower' || u.type === 'core'
    function damage(src, u, value) {
      if (game.winner !== null || !enemies(src, u) || locked(u)) return
      const hero = src.type === 'hero'
      if (game.buff[src.team] > 0) value *= 1.25
      if (structure(u)) {
        if (hero) value *= 0.77
        value *= 1 + Math.max(0, game.time - (brawl ? 105 : 210)) * 0.012
      }
      u.combat = 4
      src.combat = 4
      u.hit = 0.15
      u.recoil = angle(src, u)
      const shield = Math.min(value, u.shield)
      u.shield -= shield
      value -= shield
      if (hero && u.type === 'hero') {
        u.last.set(src, game.time)
        src.dealt += Math.min(value, u.hp)
      }
      u.hp = Math.max(0, u.hp - value)
      fx('spark', u, u.r + 10, color(src), 0.23, { a: angle(src, u) })
      if ((!src.bot && hero) || u === game.player) {
        if (value > 0)
          fx('text', u, 0, u === game.player ? '#ff9494' : '#fff1b5', 0.64, {
            text: String(Math.round(value)),
            dx: ((game.tick % 3) - 1) * 27,
          })
        emit('hit', { hurt: u === game.player })
      }
      if (u.hp > 0) return
      u.pending = u.lock = null
      u.wind = u.swing = u.casting = 0
      fx('burst', u, u.r * 2.3, color(u), 0.6)
      if (u.type === 'hero') {
        const credits = [...u.last.keys()].filter((k) => game.time - u.last.get(k) < 7)
        const killer = hero ? src : credits.pop()
        const team = killer ? killer.team : src.team
        if (team < 2) game.score[team]++
        if (killer) {
          killer.kills++
          reward(killer, 150, 105)
        }
        for (const a of credits)
          if (a !== killer) {
            a.assists++
            reward(a, 70, 65)
          }
        u.last.clear()
        u.deaths++
        u.respawn = brawl ? 4 + u.level * 0.44 : 7 + u.level * 0.73
        feed((killer ? killer.name : src.type === 'beast' ? '潮兽' : '守军') + '  击败  ' + u.name, team)
        emit('kill', { team })
      } else if (u.type === 'core') {
        game.winner = 1 - u.team
        emit('end')
      } else if (u.type === 'tower' || u.type === 'beast') {
        if (u.type === 'beast') {
          u.respawn = 52
          game.buff[src.team] = 32
          stats.beast++
          feed('潮兽降伏 · 全队伤害 +25%', src.team)
        } else {
          if (hero) src.towers++
          feed((brawl ? '长堤' : ['上路', '中路', '下路'][u.lane]) + '  炮塔被毁', src.team)
        }
        for (const a of actors) if (a.team === src.team) reward(a, 85, 60)
        emit('objective', { team: src.team })
      } else {
        for (const a of actors)
          if (a.team === src.team && a.hp > 0 && dist(u, a) < 510)
            reward(a, a === src ? 29 : 13, a === src ? 30 : 19)
      }
    }
    function move(u, p, d) {
      const a = angle(u, p),
        len = Math.min(d, dist(u, p))
      if (len < 0.05) return
      u.x += Math.cos(a) * len
      u.y += Math.sin(a) * len
      u.face = a
      u.walk += len / 14
      u.moving = true
      bounds(u)
    }
    function bounds(u) {
      u.x = clamp(65, u.x, w - 65)
      u.y = clamp(brawl ? 154 : 95, u.y, brawl ? h - 154 : h - 95)
    }
    function near(u, r, prefer = false, filter = null) {
      let best = null,
        score = 1e6
      for (const v of units) {
        if (!enemies(u, v) || Math.abs(v.x - u.x) > r + v.r || locked(v) || (filter && !filter(v))) continue
        const d = dist(u, v) - v.r
        if (d > r) continue
        const s = d - (prefer && v.type === 'hero' ? 128 : 0) + (v.team === 2 ? 55 : 0)
        if (s < score) {
          score = s
          best = v
        }
      }
      return best
    }
    function attack(u, target) {
      if (
        u.hp <= 0 ||
        u.stun > 0 ||
        u.atk > 0 ||
        !target ||
        !enemies(u, target) ||
        locked(target) ||
        dist(u, target) > u.range + target.r
      )
        return false
      u.atk = u.rate
      u.face = angle(u, target)
      u.aimFace = u.face
      if (u.type === 'hero') {
        u.pending = target
        u.wind = u.range > 135 ? 0.1 : 0.133
      } else release(u, target)
      return true
    }
    function release(u, target) {
      u.face = u.aimFace = angle(u, target)
      u.swing = 0.24
      const c = u.type === 'hero' ? heroes[u.kind].color : color(u)
      if (u.range <= 135) {
        fx('slash', u, Math.min(u.range + 8, dist(u, target) + 32), c, 0.24, { a: u.face })
        damage(u, target, u.power)
      } else {
        game.shots.push({
          x: u.x,
          y: u.y,
          src: u,
          target,
          speed: structure(u) ? 550 : 710,
          power: u.power,
          color: c,
          r: structure(u) ? 8 : 5,
        })
      }
      if (!u.bot && u.type === 'hero') emit('swing')
      return true
    }
    // 技能范围伤害只作用于可移动目标，拆塔需要普攻和兵线配合。
    function area(u, p, r, m, stun = 0, slow = 0, pull = false, execute = false) {
      for (const v of units) {
        if (!enemies(u, v) || structure(v) || dist(v, p) > r + v.r) continue
        damage(u, v, u.power * (m + (execute && v.hp < v.max * 0.45 ? 2 : 0)))
        v.stun = Math.max(v.stun, stun)
        v.slow = Math.max(v.slow, slow)
        if (pull) move(v, u, dist(v, u) * 0.74)
      }
    }
    function line(u, a, len, width, m, c, stun = 0, slow = 0) {
      const dx = Math.cos(a),
        dy = Math.sin(a)
      fx('line', u, len, c, 0.32, { a, width })
      for (const v of units) {
        if (!enemies(u, v) || structure(v)) continue
        const x = v.x - u.x,
          y = v.y - u.y,
          proj = x * dx + y * dy
        // 单位脚底圆与预览矩形相交，四角按最近点判断。
        if (Math.hypot(proj - clamp(0, proj, len), Math.max(0, Math.abs(y * dx - x * dy) - width)) <= v.r) {
          damage(u, v, m * u.power)
          v.stun = Math.max(v.stun, stun)
          v.slow = Math.max(v.slow, slow)
        }
      }
    }
    const fields = game.fields
    // 碰到边界时沿原射线截短，避免落点偏向桥边。
    function preview(u, i, aim) {
      const k = u.kind,
        range = heroes[k].skills[i][2]
      const target = aim || near(u, range + 60, true, (v) => !structure(v)) || offset(u, u.face, range)
      const a = angle(u, target)
      function clip(d) {
        const margin = brawl ? 154 : 95
        const dx = Math.cos(a) * d,
          dy = Math.sin(a) * d
        const t = Math.min(
          1,
          dx ? ((dx < 0 ? 65 : w - 65) - u.x) / dx : 1,
          dy ? ((dy < 0 ? margin : h - margin) - u.y) / dy : 1,
        )
        return { x: u.x + t * dx, y: u.y + t * dy }
      }
      const charge = i === 0 && (k === 0 || k === 2)
      const back = i === 1 && k === 1
      const self = (i === 1 && [0, 2, 4].includes(k)) || (i === 2 && [2, 4].includes(k))
      const radius = [
        [0, 150, 188],
        [0, 0, 173],
        [0, 185, 228],
        [113, 128, 182],
        [0, 240, 255],
        [100, 0, 135],
      ][k][i]
      const width =
        [
          [57, 0],
          [9, 27],
          [57, 0],
          [0, 0],
          [30, 0],
          [0, 16],
        ][k][i] || 0
      const end = self
        ? { x: u.x, y: u.y }
        : clip(charge ? range : back ? -128 : Math.min(range, dist(u, target)))
      const len = charge ? dist(u, end) : range
      const rays = width
        ? (k === 1 && i === 0 ? [-0.41, -0.205, 0, 0.205, 0.41] : k === 5 ? [-0.11, 0.11] : [0]).map(
            (d) => a + d,
          )
        : []
      return { a, end, len, width, radius, rays, range, self, back }
    }
    function cast(u, i, aim) {
      if (game.winner !== null || u.hp <= 0 || u.stun > 0 || u.cd[i] > 0 || (i === 2 && u.level < 3))
        return false
      const k = u.kind,
        def = heroes[k],
        [, cd] = def.skills[i],
        c = def.color
      const { a, end: p, len, width, radius, rays } = preview(u, i, aim)
      const shoot = (m, stun, slow) => {
        for (const ray of rays) line(u, ray, len, width, m, c, stun, slow)
      }
      u.cd[i] = cd * u.cdr
      if (u.pending) u.atk = u.wind = 0
      u.pending = null
      u.face = u.aimFace = a
      u.casting = 0.36
      // 仅记录施法姿势，命中与冷却仍由原有计时器决定。
      u.castSlot = i
      u.swing = 0
      stats.cast++
      if (!u.bot) emit('cast', { i })
      function guard(v, power) {
        v.shield = Math.max(v.shield, power)
        v.shieldTime = 3.2
      }
      function dash(q) {
        if (k === 5) u.leap = 0.3
        fx('line', u, dist(u, q), c, 0.26, { a: angle(u, q), width: 22 })
        fx('dash', u, 0, c, 0.21, { u, dest: q })
        move(u, q, 500)
      }
      function pulse(q, r, m, s = 0, slow = 0) {
        fx('ring', q, r, c, 0.52)
        area(u, q, r, m, s, slow)
      }
      function zone(q, r, m, count, wait, stun = 0, health = 0) {
        // 首击给无减速的礁魁预留从圆心走出整个碰撞体的时间，后续沿用技能频率。
        const delay = 0.28 + (r + 29) / heroes[2].speed
        fields.push({
          u,
          q: { x: q.x, y: q.y },
          r,
          m,
          count,
          t: delay,
          delay,
          wait,
          stun,
          c,
          health,
        })
      }
      if (i === 0) {
        if (k === 0 || k === 2) {
          shoot(k === 0 ? 1.7 : 1.25, k === 2 ? 0.9 : 0)
          dash(p)
          fx('slash', u, 96, c, 0.34, { a })
        }
        if (k === 1) shoot(0.73)
        if (k === 3) pulse(p, radius, 1.98, 0, 1.5)
        if (k === 4) shoot(1.7, 0.85)
        if (k === 5) {
          dash(p)
          pulse(u, radius, 1.6)
        }
      } else if (i === 1) {
        if (k === 0) {
          guard(u, u.power * 1.9)
          pulse(u, radius, 1.5)
        }
        if (k === 1) {
          shoot(1.7, 0, 2)
          dash(p)
          u.face = a
        }
        if (k === 2 || k === 4) {
          fx('ring', u, radius, c, 0.6)
          for (const v of actors)
            if (v.hp > 0 && v.team === u.team && dist(u, v) <= radius) {
              if (k === 2) guard(v, u.power * 2.25)
              else heal(v, u.power * 2.75)
            }
        }
        if (k === 3) {
          dash(p)
          pulse(u, radius, 1.3)
        }
        if (k === 5) {
          shoot(0.89)
          guard(u, u.power * 1.2)
          u.boost = 2
        }
      } else {
        fx('text', u, 0, c, 0.9, { text: def.skills[i][0] })
        if (k === 0) zone(p, radius, 3.7, 1, 0.46, 1.2)
        if (k === 1) zone(p, radius, 1.1, 4, 0.45)
        if (k === 2) {
          fx('ring', u, radius, c, 0.7)
          area(u, u, radius, 2.3, 1.35, 0, true)
        }
        if (k === 3) zone(p, radius, 1.65, 3, 0.54, 0.21)
        if (k === 4) zone(u, radius, 0.61, 5, 0.63, 0, 1.06)
        if (k === 5) {
          dash(p)
          fx('ring', u, radius, c, 0.5)
          area(u, u, radius, 3, 0, 0, false, true)
        }
      }
      return true
    }
    function wave() {
      const scale = 1 + game.time / (brawl ? 125 : 200)
      const surge = Math.max(0, game.time - (brawl ? 88 : 180))
      const lead = game.score[0] === game.score[1] ? -1 : game.score[0] > game.score[1] ? 0 : 1
      if (surge > 0 && surge <= (brawl ? 8 : 12)) feed('涨潮 · 远程攻城艇参战', 2)
      for (let t = 0; t < 2; t++)
        lanes.forEach((_, lane) => {
          for (let i = 0; i < (brawl ? 6 : 4); i++) {
            const cannon = i === 3 || i === 5
            const p = point(lane, (t ? w - base : base) + dir(t) * (98 - 32 * i))
            p.y += (i % 2 ? 1 : -1) * 29
            const siege = i === 3 && surge > 0
            const strength = siege ? (2 + surge / 25) * (lead === t ? 1 + surge / 34 : 1) : 1
            spawn('minion', t, p, (cannon ? 280 : 222) * scale * strength, cannon ? 19 : 15, {
              lane,
              cannon,
              siege,
              range: siege ? 396 : cannon ? 212 : 57,
              rate: cannon ? 1.35 : 0.94,
              speed: 108,
              power: (cannon ? 51 : 33) * scale * strength,
              offset: i % 2 ? 29 : -29,
            })
          }
        })
    }
    function march(u, speed) {
      const p = point(u.lane, clamp(base, u.x + dir(u.team) * 95, w - base))
      p.y += u.offset
      move(u, p, speed)
    }
    function decide(u) {
      const threats = buildings.filter(
        (v) => v.team === u.team && v.hp > 0 && near(v, 335, false, (z) => z.team !== 2),
      )
      const emergency = threats.find((v) => v.type === 'core')
      const last = u.order
      u.lane = u.home
      u.goal = null
      u.order = 'advance'
      if (u.hp < u.max * 0.224 || (last === 'flee' && u.hp < u.max * 0.69)) {
        u.order = 'flee'
        u.goal = cores[u.team]
      } else if (emergency) {
        u.order = 'guard'
        u.goal = emergency
      } else {
        const threat = threats.find((v) => v.lane === u.home || dist(v, u) < 680)
        const ally = actors.find(
          (v) =>
            v !== u && v.team === u.team && v.hp > 0 && v.hp < v.max * 0.65 && v.combat > 0 && dist(u, v) < 630,
        )
        const pack = game.supplies.find((v) => v.t <= 0 && dist(u, v) < 340)
        const boss = units.find((v) => v.type === 'beast' && v.hp > 0 && dist(v, u) < 540)
        if (pack && u.hp < u.max * 0.66) {
          u.order = 'supply'
          u.goal = pack
        } else if (threat) {
          u.order = 'guard'
          u.lane = threat.lane
          u.goal = threat
        } else if (ally && (u.index === 3 || u.kind === 4 || u.index === 4)) {
          u.order = 'support'
          u.goal = ally
        } else if (
          boss &&
          u.level >= 3 &&
          (u.index === 3 || u.index === 4) &&
          u.hp > u.max * 0.6 &&
          game.buff[u.team] <= 0 &&
          !near(u, 260, false, (v) => v.team < 2)
        ) {
          u.order = 'hunt'
          u.goal = boss
        }
      }
      if (u.order !== last && u.order in stats) stats[u.order]++
    }
    function bot(u, speed) {
      if ((u.think -= dt) <= 0) {
        decide(u)
        u.think = 0.48 + rand() * 0.29
      }
      const g = u.goal,
        k = u.kind
      if (
        k === 4 &&
        actors.some((v) => v.team === u.team && v.hp > 0 && v.hp < v.max * 0.69 && dist(u, v) < 235)
      )
        cast(u, 1)
      if (u.order === 'flee' || u.order === 'supply') {
        if (u.order === 'flee' && (k === 0 || k === 2 || k === 5)) cast(u, 1)
        if (dist(u, g) > 32) move(u, g, speed)
        return
      }
      if ((u.order === 'guard' && dist(u, g) > 380) || (u.order === 'support' && dist(u, g) > 255)) {
        move(u, g, speed)
        return
      }
      const siege = game.time > (brawl ? 96 : 204) && near(u, u.range + 85, false, structure)
      const v = siege || (u.order === 'hunt' && g.hp > 0 ? g : near(u, 423, true, (z) => z.team !== 2))
      if (!v) {
        march(u, speed)
        return
      }
      const d = dist(u, v) - v.r
      const tower = buildings.find((z) => z.team !== u.team && z.hp > 0 && dist(z, u) < z.range + u.r + 50)
      if (
        tower &&
        !units.some(
          (m) => m.team === u.team && m.type === 'minion' && m.hp > 0 && dist(m, tower) <= tower.range + m.r,
        ) &&
        tower.hp > u.power * 2 &&
        game.time < (brawl ? 125 : 225)
      ) {
        move(u, cores[u.team], speed)
        attack(u, v)
        return
      }
      if (!structure(v)) {
        const big = v.type !== 'minion'
        if (big && d < (k === 2 ? 195 : k === 4 ? 215 : 300) && cast(u, 2, v)) return
        if (d < heroes[k].skills[0][2] && cast(u, 0, v)) return
        if (k !== 4 && (k === 1 || k === 3 ? d < 110 : k === 0 ? d < 140 : d < 218) && cast(u, 1, v)) return
      }
      if (d <= u.range) attack(u, v)
      else move(u, v, speed)
    }
    function step(input = {}) {
      if (game.winner !== null) return
      game.events.length = 0
      if (game.tick % (brawl ? 240 : 360) === 0) wave()
      game.tick++
      game.time = game.tick * dt
      game.buff = game.buff.map((t) => Math.max(0, t - dt))
      game.fx = game.fx.filter((f) => (f.t -= dt) > 0)
      game.feed = game.feed.filter((f) => (f.t -= dt) > 0)
      for (const s of game.supplies) {
        s.t = Math.max(0, s.t - dt)
        if (!s.t) {
          const a = actors.find((u) => u.hp > 0 && u.hp < u.max && dist(u, s) < 58)
          if (a) {
            heal(a, a.max * 0.35)
            a.boost = 4
            s.t = 17
            fx('ring', s, 87, '#96ff9d')
            stats.pack++
            feed(a.name + '  夺得补给', a.team)
          }
        }
      }
      for (const f of fields) {
        if ((f.t -= dt) > 0) continue
        area(f.u, f.q, f.r, f.m, f.stun, 0.58)
        if (f.health)
          for (const a of actors) if (a.team === f.u.team && dist(a, f.q) < f.r) heal(a, f.u.power * f.health)
        fx('burst', f.q, f.r, f.c, 0.48)
        fx('ring', f.q, f.r, f.c, 0.5)
        f.delay = f.t = f.wait
        f.count--
      }
      for (let i = fields.length - 1; i >= 0; i--) if (!fields[i].count) fields.splice(i, 1)
      game.shots = game.shots.filter((s) => {
        if (!s.target.hp) return false
        const d = dist(s, s.target),
          step = dt * s.speed
        if (d < step + s.target.r) {
          damage(s.src, s.target, s.power)
          return false
        }
        s.x += ((s.target.x - s.x) * step) / d
        s.y += ((s.target.y - s.y) * step) / d
        return true
      })
      for (const u of units) {
        if (u.type === 'hero') {
          u.cd = u.cd.map((t) => Math.max(0, t - dt))
          if (game.tick % 30 === 0) {
            reward(u, brawl ? 14 : 8, brawl ? 10 : 6)
            if (u.bot) {
              const build = u.kind === 2 ? [1, 0, 1, 3, 2, 0] : [0, 2, 1, 0, 3, 1]
              buy(u, build[u.gear.length])
            }
          }
        }
        if (u.hp <= 0) {
          if (u.respawn > 0 && (u.respawn -= dt) <= 0) {
            Object.assign(u, u.place, {
              hp: u.max,
              stun: 0,
              slow: 0,
              order: 'advance',
              think: 0,
              shield: 0,
              combat: 0,
              respawn: 0,
            })
            fx('ring', u, 94, color(u))
          }
          continue
        }
        u.moving = false
        for (const key of [
          'stun',
          'slow',
          'boost',
          'hit',
          'atk',
          'leap',
          'casting',
          'swing',
          'shieldTime',
          'combat',
        ])
          if (u[key] > 0) u[key] -= dt
        if (u.shieldTime <= 0) u.shield = 0
        // 移动指令打断追击的前摇。持续按住普攻时允许边走边打。
        if (u.pending) {
          const v = u.pending
          if (
            u.stun > 0 ||
            !v.hp ||
            (!u.bot &&
              ((input.move && !input.attack) ||
                input.skill !== undefined ||
                input.cancel ||
                (input.focus && input.focus !== v)))
          ) {
            u.pending = null
            u.atk = u.wind = 0
          } else if ((u.wind -= dt) <= 0.0001) {
            u.pending = null
            if (dist(u, v) <= u.range + v.r) release(u, v)
            else u.atk = 0
          }
        }
        if (u.stun > 0) continue
        if (structure(u)) {
          if (u.atk <= 0)
            attack(
              u,
              near(u, u.range, false, (v) => v.type === 'minion') ||
                near(u, u.range, false, (v) => v.type === 'hero'),
            )
          continue
        }
        const speed = dt * u.speed * (u.slow > 0 ? 0.59 : 1) * (u.boost > 0 ? 1.43 : 1)
        if (u.type === 'hero') {
          if (dist(u, cores[u.team]) < 230 || u.combat <= 0)
            u.hp = Math.min(u.max, u.hp + u.max * dt * (dist(u, cores[u.team]) < 230 ? 0.15 : 0.028))
          if (u.bot) {
            if (!u.pending) bot(u, speed)
          } else {
            if (input.skill !== undefined) cast(u, input.skill, input.aim)
            if (input.move) move(u, input.move, speed)
            if (input.attack || input.focus) {
              const inReach = near(u, u.range, true)
              const sticky =
                u.lock?.hp &&
                dist(u, u.lock) <= u.range + u.lock.r &&
                (u.lock.type === 'hero' || inReach?.type !== 'hero')
              const v = input.focus?.hp
                ? input.focus
                : sticky
                  ? u.lock
                  : inReach || near(u, u.range + 145, true)
              u.lock = v
              if (v && u.casting <= 0.23) {
                if (!input.move && dist(u, v) > u.range + v.r) move(u, v, speed)
                attack(u, v)
              }
            } else u.lock = null
          }
        } else if (u.type === 'minion') {
          const v =
            (u.siege && near(u, u.range, false, structure)) ||
            near(u, Math.max(u.range, 183), false, (z) => z.team !== 2)
          if (!v) march(u, speed)
          else if (dist(u, v) <= u.range + v.r) attack(u, v)
          else move(u, v, speed)
        } else {
          const v = near(u, u.combat > 0 ? 332 : 140, false, (z) => z.type === 'hero')
          if (v && dist(u, u.place) < 230) {
            if (dist(u, v) <= u.range + v.r) attack(u, v)
            else move(u, v, speed)
          } else {
            move(u, u.place, speed)
            if (u.combat <= 0) u.hp = Math.min(u.max, u.hp + 5)
          }
        }
      }
      // 柔性分离角色，避免远程队列和近战单位完全重叠。
      for (let i = 0; i < units.length; i++) {
        const u = units[i]
        if (!u.hp || structure(u)) continue
        for (let j = 0; j < i; j++) {
          const v = units[j]
          if (!v.hp || structure(v) || Math.abs(v.x - u.x) > 94) continue
          const d = dist(u, v),
            overlap = (u.r + v.r) * (u.type === 'hero' && v.type === 'hero' ? 1.48 : 1.07) - d
          if (overlap <= 0) continue
          const a = d ? angle(v, u) : i,
            dx = Math.cos(a) * overlap * 0.74,
            dy = Math.sin(a) * overlap * 0.74,
            weight = u.type === v.type ? 0.5 : u.type === 'minion' ? 0.86 : v.type === 'minion' ? 0.14 : 0.5
          u.x += dx * weight
          u.y += dy * weight
          v.x -= dx * (1 - weight)
          v.y -= dy * (1 - weight)
          bounds(v)
        }
        bounds(u)
      }
      for (let i = units.length - 1; i >= 0; i--)
        if (!units[i].hp && units[i].type === 'minion') units.splice(i, 1)
    }
    return game
  }
  return { create, field, heroes, items, dt, dist, angle, offset, clamp }
})()
if (typeof module !== 'undefined') module.exports = Tide
