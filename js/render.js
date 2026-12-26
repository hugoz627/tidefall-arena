// 画面分为投影地表、立面、空中弹道和屏幕文字四层。
function renderer(g, canvas, mini) {
  const { w, h, lanes } = g.map,
    { player, brawl } = g
  const { dist, clamp, angle } = Tide,
    { project, inverse, ground } = TideView
  const b = brushes(canvas.getContext('2d', { alpha: false }))
  const {
    ctx,
    pi,
    tau,
    at,
    end,
    path,
    rect,
    oval,
    grad,
    glow,
    ring,
    fill,
    gem,
    crystal,
    palette,
    ink,
    white,
    gold,
  } = b
  const [cyan, pink] = palette
  const { champion, soldier, beast, building } = unitPainter(g, b)
  const land = terrain(g),
    sprite = scenery()
  let width,
    height,
    scale,
    ox,
    oy,
    camera,
    visible = []
  const scene = { shake: 0, draw, world, screen, targetAt, miniWorld, labels: [] }
  function screen(p) {
    const q = project(p.x, p.y)
    return { x: ox + q.x * scale, y: oy + q.y * scale }
  }
  function world(x, y) {
    return inverse((x - ox) / scale, (y - oy) / scale)
  }
  function miniWorld(x, y) {
    const r = mini.getBoundingClientRect()
    return {
      x: ((x - r.left - mini.clientLeft) * w) / mini.clientWidth,
      y: ((y - r.top - mini.clientTop) * h) / mini.clientHeight,
    }
  }
  const tower = (u) => u.type === 'core' || u.type === 'tower'
  const tall = (u) =>
    u.type === 'hero' ? 88 : tower(u) ? (u.type === 'tower' ? 151 : 194) : u.type === 'minion' ? 38 : 63
  // 点击躯干也可锁定。重叠时比较归一化距离，同分取前景。
  function targetAt(x, y) {
    let best = null,
      score = 1e6
    for (const { u } of visible) {
      if (!u || !u.hp || u.team === 0) continue
      const foot = screen(u),
        radius = Math.max(15, (u.r + 7) * scale)
      const d = Math.hypot(x - foot.x, clamp(foot.y - tall(u) * scale * 0.83, y, foot.y) - y) / radius
      const rank =
        d +
        (u.type === 'hero' ? 0 : tower(u) ? 0.24 : 0.32) +
        Math.abs(foot.y - tall(u) * scale * 0.4 - y) * 0.003
      if (d <= 1 && rank <= score) {
        best = u
        score = rank
      }
    }
    return best
  }
  function cameraFrame() {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (width !== innerWidth || height !== innerHeight || canvas.width !== Math.round(width * ratio)) {
      width = innerWidth
      height = innerHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      mini.width = mini.clientWidth * 2
      mini.height = mini.clientHeight * 2
      camera = null
      ctx.lineJoin = ctx.lineCap = 'round'
    }
    scale =
      height > width
        ? Math.min(width / 654, height / 980)
        : Math.max(width / 1700, Math.min(width / (brawl ? 1150 : 1070), height / 630))
    const half = width / scale / 2
    const aim = project(clamp(half - 92, player.x + 34, w - half + 92), player.y)
    const hero = project(player.x, player.y)
    aim.y = hero.y - 54
    if (brawl) aim.y = hero.y * 0.58 + project(player.x, g.map.mid).y * 0.42 - 24
    if (!camera) camera = aim
    camera.x += (aim.x - camera.x) * 0.22
    camera.y += (aim.y - camera.y) * 0.22
    scene.shake *= 0.73
    ox = width / 2 - camera.x * scale + Math.sin(g.time * 78) * scene.shake
    oy = height / 2 - camera.y * scale + Math.sin(g.time * 57) * scene.shake
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    rect(
      0,
      0,
      width,
      height,
      brawl ? grad('#171939', '#60394f', 0, height) : grad('#125d76', '#0b5166', 0, height),
    )
  }
  const onscreen = (p, pad) =>
    Math.abs(p.x - camera.x) < width / scale / 2 + pad && Math.abs(p.y - camera.y) < height / scale / 2 + pad
  const patch = document.createElement('canvas')
  let region
  function water() {
    // 纵屏多出的视野向两端延伸海面。
    const { sheet, left, top } = land
    const x = camera.x - width / scale / 2 - 2,
      y = camera.y - height / scale / 2 - 2
    const sw = width / scale + 4,
      sh = height / scale + 4
    // 缩小当前帧引用的纹理范围，镜头接近缓存边缘再换区。
    if (
      !region ||
      x < region.x ||
      y < region.y ||
      x + sw > region.x + patch.width ||
      y + sh > region.y + patch.height
    ) {
      region = { x: Math.floor(x - 218), y: Math.floor(y - 152) }
      patch.width = Math.ceil(sw + 438)
      patch.height = Math.ceil(sh + 306)
      patch.getContext('2d').drawImage(sheet, left - region.x, top - region.y)
    }
    ctx.drawImage(patch, region.x, region.y)
    for (const s of [-1, 1]) {
      const edge = s === 1 ? top + sheet.height : top
      const extra = height / scale / 2 + (camera.y - edge) * s
      if (extra <= 0) continue
      at(0, edge)
      ctx.scale(1, s)
      ctx.drawImage(
        sheet,
        0,
        s === 1 ? sheet.height - 90 : 0,
        sheet.width,
        90,
        left,
        0,
        sheet.width,
        extra + 1,
      )
      rect(left, 0, sheet.width, extra + 1, grad('#0a143500', '#07142ee5', 0, extra))
      end()
    }
    // 只在水域描绘远近不同的波峰。
    for (const p of land.waves) {
      if (!onscreen(p, 40)) continue
      const t = p.phase + g.time * 1.54
      const x = p.x + Math.cos(t) * 11,
        y = p.y + Math.sin(t) * 3,
        d = p.s * (0.51 + 0.46 * Math.sin(t))
      path(brawl ? '#ffb9967b' : '#b8fff48c', [x - d, y, x, y - 2, x + d * 1.4, y - 2, x + 2, y + 0.6])
    }
    for (const p of land.falls) {
      if (!onscreen(p, 80)) continue
      at(p.x + 17, p.y - 6)
      path(grad('#60efd6', '#1b9bbd', 0, 51), [-20, 0, 9, -4, 18, 48, 0, 58, -22, 52])
      for (let j = 0; j < 9; j++) {
        const y = (g.time * 93 + j * 17) % 40
        rect(-17 + j * 3, y, 1 + (j % 3), 14, '#caffff91')
        oval(-18 + j * 4, 52 + Math.sin(g.time * 7 + j) * 4, 8, 4, '#dbffffa1')
      }
      end()
    }
    for (let j = 0; j < 32; j++) {
      const x = (width / scale) * (j / 32 - 0.5),
        y = ((Math.sin(j * 28 + g.time * 0.21) * height) / scale) * 0.6
      oval(camera.x + x + Math.sin(g.time + j) * 19, camera.y + y, 1.8, 1.5, '#ffebaa8c')
    }
  }
  function decal(f) {
    const t = f.t / f.life,
      p = 1 - t,
      r = f.r,
      c = f.color
    at(f.x, f.y)
    ctx.globalAlpha = Math.min(1, t * 1.8)
    if (f.kind === 'line') {
      ctx.rotate(f.a)
      const d = f.width * t
      path(c + '77', [0, -d, r, -d * 0.3, r, 0, r, d * 0.3, 0, d])
      path('#fffdf4cc', [0, 0, r * 0.72, -d * 0.19, r, 0, r * 0.72, d * 0.19])
    } else if (f.kind === 'slash') {
      ctx.rotate(f.a + (p - 0.5) * 1.6)
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.89, -1.22, 0.79)
      ctx.arc(0, 0, Math.max(0, r * 0.89 - 15), 0.79, -0.88, true)
      fill(c + 'bd', white, 2)
    } else if (f.kind === 'ring' || f.kind === 'burst') {
      const a = r * (1 - t * t)
      oval(0, 0, a, a, c + '12', c + 'bb', t * 5 + 1)
      ring(0, 0, a * 0.94, '#ffffffe0', 1.5, [22, 12])
      if (f.kind === 'burst')
        for (let j = 0; j < 12; j++) {
          ctx.rotate(pi / 6)
          path(c, [a * 0.6, -4, a, 0, a * 0.6, 4])
        }
    }
    end()
  }
  function warning(f) {
    const r = f.r,
      phase = 1 - f.t / f.delay,
      c = palette[f.u.team]
    at(f.q.x, f.q.y)
    oval(0, 0, r, r, c + '21', c, 3)
    ctx.rotate(-pi / 2)
    ctx.beginPath()
    ctx.arc(0, 0, r - 6, 0, tau * phase)
    fill(null, f.u.team ? '#ffcca0' : '#d3ffff', 4)
    ctx.rotate(g.time * 0.6)
    for (let i = 0; i < 12; i++) {
      ctx.rotate(pi / 6)
      const x = r * (0.57 + phase * 0.32)
      if (f.u.team) path(c, [x + 13, -7, x - 3, 0, x + 13, 7, x + 8, 0])
      else gem(x, 0, 4, cyan)
      if (f.u.kind === 3 && i % 2 === 0) path(null, [x, 0, -x * 0.5, x * 0.86], f.c + '80', 1.8)
      if (f.u.kind === 4) oval(x * 0.6, 0, x * 0.37, 13, null, f.c + '80', 2)
      if (f.u.kind === 0) path(f.c + '55', [x, 0, x * 0.8, 27, x * 0.4, 0, x * 0.8, 7])
    }
    end()
    if (f.u.kind === 1)
      for (let i = 0; i < 7; i++) {
        const x = f.q.x + Math.cos(i * 2.4) * r * 0.68,
          y = f.q.y + Math.sin(i * 2.4) * r * 0.61
        const d = 1 - phase
        path('#ffb261a6', [
          x + 84 * d - 7,
          y - 220 * d,
          x + 84 * d + 28,
          y - 220 * d - 76,
          x + 84 * d + 6,
          y - 220 * d,
        ])
        crystal(x + 84 * d, y - 220 * d, 6, '#ffc766')
      }
  }
  function preview(drag) {
    const { a, end: q, rays, width: d, len, radius, range, self, back } = g.preview(player, drag.i, drag.aim)
    Lanling.preview(player.kind, drag.i, a)
    const tint = drag.cancel ? pink : '#68ffef'
    if (!self) ring(player.x, player.y, range, tint, 2, [10, 9])
    for (const a of rays) {
      at(player.x, player.y, a)
      rect(0, -d, len, d * 2, tint + '34')
      path(null, [0, -d, len, -d, len, d, 0, d, 0, -d], tint, 2)
      path(white, [len - 14, -8, len, 0, len - 14, 8])
      end()
    }
    if (radius) oval(q.x, q.y, radius, radius, tint + '26', tint, 3)
    if (back || (!self && radius)) path(null, [player.x, player.y, q.x, q.y], white, 2)
    if (back || radius || d === 57) ring(q.x, q.y, 12, white, 3)
  }
  function groundLayer(walk, focus, aim) {
    at(0, 0)
    ground(ctx)
    for (const u of g.buildings)
      if (u.hp && u.team && dist(player, u) < 525) {
        const r = u.range + player.r
        const danger = dist(player, u) <= r
        oval(u.x, u.y, r, r, danger ? '#fd364023' : '#ff485011', danger ? '#ff725e' : '#ff978da3', 2)
        ring(u.x, u.y, r - 6, '#ffce9daa', 2, [9, 20])
      }
    for (const s of g.supplies) {
      oval(s.x, s.y, 43, 43, '#171630c7', '#cd9b7a', 4)
      ring(s.x, s.y, 35, '#ffcf89', 1.4, [2, 7])
      if (!s.t) glow(s.x, s.y, 67, '#6fff90a5')
    }
    for (const f of g.fx) if (f.kind !== 'text' && f.kind !== 'spark' && f.kind !== 'dash') decal(f)
    for (const f of g.fields) warning(f)
    if (player.hp) {
      if (!aim) ring(player.x, player.y, player.range, '#d5fff36b', 1.5, [10, 9])
      if (walk) ring(walk.x, walk.y, 14, white, 3)
      if (focus) {
        ring(focus.x, focus.y, focus.r + 13, pink, 4)
        ring(focus.x, focus.y, focus.r + 17, white, 2, [19, 15])
      }
    }
    end()
  }
  // 目标准星与出手楔形共用战斗逻辑的锁定点、攻击角，保持脚圈内侧可见。
  function signals(target) {
    if (!player.hp) return
    if (target?.hp) {
      const p = project(target.x, target.y)
      const r = target.type === 'hero' ? 23 : target.r + 5
      at(p.x, p.y - tall(target) * 0.54)
      for (let i = 0; i < 4; i++) {
        ctx.rotate(pi / 2)
        const points = [r - 10, -r, r, -r, r, -r + 10]
        path(null, points, ink, 5)
        path(null, points, '#ffeddd', 2.4)
        oval(r, -r, 2.6, 2.6, '#ff483a')
      }
      end()
    }
    const active = player.pending || player.swing > 0 || player.casting > 0
    const a = (active ? player.aimFace : player.face) + TideView.yaw
    const p = project(player.x, player.y)
    const r = active ? 53 : 41
    at(
      p.x + r * Math.cos(a),
      p.y + r * Math.sin(a) * TideView.pitch,
      Math.atan2(Math.sin(a) * TideView.pitch, Math.cos(a)),
    )
    path(active ? '#fffbe3' : '#ffd559', [-6, -8, 10, 0, -6, 8, -2, 0], ink, 2)
    if (active) path(null, [-13, -7, -8, 0, -13, 7], gold, 3)
    end()
  }
  function bodies(target) {
    const units = g.units
      .filter((u) => u.hp || tower(u))
      .map((u) => ({ ...project(u.x, u.y), u }))
      .filter((q) => onscreen(q, 220))
    const heroes = units.filter((q) => q.u.type === 'hero')
    visible = units.concat(land.props.filter((q) => onscreen(q, 160))).sort((a, b) => a.y - b.y)
    // 压低地表与兵潮的局部对比度，玩家和锁定对象留到最上层。
    for (const { x, y, u } of heroes) glow(x, y - 41, 78, u === player ? '#080f27d9' : '#080f2766')
    for (const { x, y, u } of units) {
      const r = u.r
      oval(x + 9, y + 4, r * 1.3, r * 0.52, '#0b102a4a')
      oval(x, y + 2, r, r * 0.44, '#050d2388')
      if (!u.hp) continue
      const d = tall(u) * 0.48
      path('#08183138', [x - r, y, x + d - r * 0.7, y + d * 0.35, x + d + r * 0.65, y + d * 0.34, x + r, y])
      if (u.type === 'hero') {
        const own = u === player
        oval(x, y, r + 7, (r + 7) * 0.53, null, own ? '#ffd967' : palette[u.team], own ? 3.6 : 2.4)
        if (own) {
          oval(x, y, r + 12, (r + 12) * 0.53, '#ffde722b', white, 1)
        }
      }
    }
    for (const f of g.fx) {
      if (heroes.length >= 6 && f.u !== player) continue
      if (f.kind !== 'dash' || !f.u.hp) continue
      const t = f.t / f.life
      for (let i = 0; i < 3; i++) {
        const p = project(f.x + ((f.dest.x - f.x) * i) / 3, f.y + ((f.dest.y - f.y) * i) / 3)
        at(p.x, p.y)
        ctx.globalAlpha = t * (0.12 + i * 0.08)
        champion(f.u)
        end()
      }
    }
    const order = (q) => (q.u === player ? 3 : q.u?.type === 'hero' ? (q.u === target ? 2 : 1) : 0)
    for (const q of visible.slice().sort((a, b) => order(a) - order(b))) {
      const { u, x, y } = q
      at(x, y)
      if (!u || tower(u)) {
        const overlap = heroes.some(
          (p) =>
            y >= p.y && y - p.y < (u ? tall(u) : 118 * q.size) && Math.abs(p.x - x) < (u ? 58 : 56 * q.size),
        )
        if (overlap) ctx.globalAlpha = 0.36
        if (u) building(u)
        else {
          ctx.scale(q.size * q.side, q.size)
          ctx.drawImage(sprite(q.type), -96, -160, 192, 192)
          if (q.type === 'lantern')
            glow(0, -100 + Math.sin(g.time * 8 + x) * 5, 46 + Math.sin(g.time * 5 + x) * 8, '#ff9c36a0')
        }
      } else {
        if (u.type === 'minion' && heroes.some((p) => Math.abs(p.x - x) < 88 && Math.abs(y - p.y) < 90))
          ctx.globalAlpha = 0.55
        if (u.type === 'hero') champion(u, u === player ? '#ffe578' : u.team ? '#ff5a67' : '#59f6ee')
        else if (u.type === 'minion') soldier(u)
        else beast(u)
      }
      if (u?.hit > 0) glow(0, -tall(u) * 0.48, u.r * 1.2, '#fff9d54c')
      end()
    }
    for (const s of g.supplies) {
      const p = project(s.x, s.y)
      if (s.t > 0) text(Math.ceil(s.t), p.x, p.y + 6, white, 17)
      else {
        const y = p.y - 13 + Math.sin(g.time * 4) * 4
        rect(p.x - 5, y - 17, 10, 34, '#adffc1')
        rect(p.x - 17, y - 5, 34, 10, '#adffc1')
      }
    }
    for (const s of g.shots) {
      const p = project(s.x, s.y),
        z = project(s.target.x, s.target.y)
      const high = tower(s.src) ? 96 * Math.min(1, dist(s, s.target) / 300) : 0
      const a = angle(p, z)
      at(p.x, p.y - 27 - high, a)
      path(s.color, [-s.r * 5, 0, 0, -s.r, s.r, 0, 0, s.r])
      oval(0, 0, s.r * 0.7, s.r * 0.7, 'white')
      end()
    }
    for (const f of g.fx)
      if (f.kind === 'spark') {
        const p = project(f.x, f.y),
          t = f.t / f.life
        at(p.x, p.y - 29, f.a)
        ctx.globalAlpha = t * (heroes.length >= 6 ? 0.36 : 0.65)
        for (let i = 0; i < 5; i++) {
          ctx.rotate(2.4)
          const d = f.r * (1 - t) * (i % 2 ? 0.65 : 1)
          path(i % 2 ? f.color : white, [d, -2, d + t * 14, 0, d, 2])
        }
        end()
      }
  }
  function text(str, x, y, c, size) {
    ctx.textAlign = 'center'
    ctx.font = 'bold ' + size + 'px sans-serif'
    ctx.lineWidth = 3
    ctx.strokeStyle = '#09172d'
    ctx.strokeText(str, x, y)
    ctx.fillStyle = c
    ctx.fillText(str, x, y)
  }
  // 血条、数字与兵线共用屏幕矩形，优先保留玩家与英雄的信息。
  function labels(target) {
    const boxes = (scene.labels = []),
      compact = scale < 0.88
    const entries = visible.filter((q) => q.u?.hp).map(({ u }) => ({ u, ...screen(u) }))
    const heroes = entries.filter((p) => p.u.type === 'hero')
    const intersects = (a, b) =>
      Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 3 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 3
    const crowded = heroes.length >= 6
    const avoid = heroes.map((p) => ({ x: p.x, y: p.y - 43 * scale, w: 47 * scale, h: 89 * scale }))
    avoid.push({ x: width / 2, y: 32, w: compact ? 120 : 156, h: 96 })
    function place(x, y, w, h, attempts) {
      const rows = [0, -1, -2, 1, -3, 2, -4, 3, -5, 4]
      for (let j = 0; j < attempts; j++) {
        for (const i of [0, -1, 1, -2, 2]) {
          if (j === 0 && attempts === 1 && i) break
          const box = {
            x: Math.round(clamp(w / 2 + 4, x + i * w * 0.59, width - w / 2 - 4)),
            y: Math.round(clamp(h / 2 + 6, y + rows[j] * (h + 5), height - h / 2 - 6)),
            w,
            h,
          }
          if (boxes.some((b) => intersects(box, b)) || avoid.some((b) => intersects(box, b))) continue
          boxes.push(box)
          return box
        }
      }
    }
    for (const { x, y, u } of entries
      .filter((p) => p.u.type !== 'minion')
      .sort((a, b) => (a.u === player ? -1 : b.u === player ? 1 : a.u.id - b.u.id))) {
      if (x < 0 || x > width || y < 0 || y > height + 70) continue
      const hero = u.type === 'hero',
        own = u === player
      const small = hero && crowded && !own && u !== target
      const w = small ? (compact ? 35 : 46) : hero ? (compact ? 65 : 76) : compact ? 66 : 94
      const ideal = y - (hero && (u.kind === 2 || u.kind === 3) ? 101 : tall(u)) * scale - (hero ? 20 : 10)
      const box = place(x, ideal, w + 4, hero && !small ? (own ? 32 : 26) : 11, 10)
      if (!box) continue
      if (Math.abs(box.x - x) > 7 || Math.abs(box.y - ideal) > 10)
        path(null, [box.x, box.y + 5, x, y - tall(u) * scale * 0.81], own ? gold : '#d0f4ff91', 1.25)
      at(box.x, box.y)
      const c = own ? '#b9ff77' : palette[u.team]
      if (small) {
        rect(-w / 2, -4, w, 9, ink)
        rect(1 - w / 2, -2, ((w - 2) * u.hp) / u.max, 5, c)
        if (u.shield > 0) rect(1 - w / 2, 2, (w - 2) * Math.min(1, u.shield / u.max), 2, white)
      } else if (hero) {
        if (own) {
          path(gold, [-w / 2 - 3, 0, -w / 2 - 3, 10, -w / 2 + 5, 10, -w / 2 + 5, 0], ink, 1)
          rect(-w / 2 - 1, 0, w + 2, 11, '#ffd461')
        }
        text(own ? '我 · ' + u.name : u.name, 7, -2, own ? '#ffdf78' : '#fff', compact ? 11 : 13)
        rect(-w / 2, 0, w, 10, ink)
        rect(-w / 2 + 1, 2, ((w - 2) * u.hp) / u.max, 6, c)
        for (let j = 1; j < 5; j++) rect(w * (j / 5 - 0.5), 2, 1, 6, '#06122c99')
        if (u.shield > 0) rect(-w / 2, 8, w * Math.min(1, u.shield / u.max), 3, white)
        oval(-w / 2 + 7, -6, 7, 7, ink, own ? gold : c, 1)
        text(u.level, -w / 2 + 7, -2, white, 10)
      } else {
        rect(-w / 2, -4, w, 10, ink)
        rect(1 - w / 2, -2, ((w - 2) * u.hp) / u.max, 6, c)
      }
      end()
    }
    const clusters = []
    let budget = crowded ? (compact ? 3 : 5) : 9
    for (let i = g.fx.length - 1; i >= 0 && budget; i--) {
      const f = g.fx[i]
      if (f.kind !== 'text' || (crowded && f.t < 0.2)) continue
      const p = screen(f)
      if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue
      if (crowded && /^\d+$/.test(f.text)) {
        if (clusters.some((q) => q.color === f.color && dist(q, f) < 34)) continue
        clusters.push(f)
      }
      const size = compact ? 14 : 18
      ctx.font = 'bold ' + size + 'px sans-serif'
      const box = place(
        p.x + (f.dx || 0),
        p.y - 57 * scale - 65 * (1 - f.t / f.life),
        Math.ceil(ctx.measureText(f.text).width) + 6,
        size + 4,
        6,
      )
      if (!box) continue
      budget--
      ctx.globalAlpha = Math.min(1, f.t * 4)
      text(f.text, box.x, box.y + size * 0.33, f.color, size)
      ctx.globalAlpha = 1
    }
    for (const { x, y, u } of entries) {
      if (crowded || u.type !== 'minion' || u.hp >= u.max || x < 0 || x > width || y < 0 || y > height)
        continue
      const box = place(x, y - 50 * scale, 25, 4, 1)
      if (!box) continue
      rect(box.x - 12, box.y - 2, 25, 5, ink)
      rect(box.x - 11, box.y - 1, (23 * u.hp) / u.max, 3, palette[u.team])
    }
  }
  function map() {
    const { ctx, at, end, path, rect, oval } = brushes(mini.getContext('2d'))
    const mw = mini.width,
      mh = mini.height,
      sx = mw / w,
      sy = mh / h
    ctx.clearRect(0, 0, mw, mh)
    at(0, 0)
    for (const lane of lanes)
      path(
        null,
        lane.flatMap(([x, y]) => [x * sx, y * sy]),
        brawl ? '#684458' : '#295362',
        brawl ? mh * 0.59 : mw * 0.049,
      )
    const corners = [
      [0, 0],
      [width, 0],
      [width, height],
      [0, height],
    ].flatMap(([x, y]) => {
      const p = world(x, y)
      return [p.x * sx, p.y * sy]
    })
    path('#d3faef19', corners, '#edffffcb', 2)
    for (const u of [...g.units, ...g.supplies, player]) {
      if (u.hp === 0 || u.t > 0) continue
      const x = u.x * sx,
        y = u.y * sy,
        c = u === player ? '#ffe262' : palette[u.team] || '#97ffa4'
      const r =
        mw *
        (u.type === 'minion'
          ? 0.005
          : u.type === 'core'
            ? 0.03
            : u === player
              ? 0.024
              : u.type === 'hero'
                ? 0.02
                : 0.015)
      if (u.type === 'tower') rect(x - r, y - r, r * 2, r * 2, c)
      else oval(x, y, r, r, c, u.type === 'minion' ? null : ink, 1.4)
      if (u === scene.objective) oval(x, y, r + 6, r + 6, null, gold, 3)
      if (u === player) oval(x, y, r + 4, r + 4, null, c, 2)
    }
    end()
  }
  function draw(walk, focus, aim) {
    cameraFrame()
    at(ox, oy, 0, scale)
    water()
    const target = focus || player.pending || player.lock
    groundLayer(walk, target, aim)
    bodies(target)
    if (player.hp && aim) {
      at(0, 0)
      ground(ctx)
      preview(aim)
      end()
    }
    signals(target)
    end()
    labels(target)
    map()
  }
  return scene
}
