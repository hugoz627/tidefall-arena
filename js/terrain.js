// 静态地表只栅格化一次。树冠、桥灯和悬旗单独缓存，参与逐帧深度排序。
function terrain(g) {
  const { project, ground, inverse } = TideView,
    { w, h, mid, lanes, point } = g.map,
    { brawl } = g
  const sheet = document.createElement('canvas'),
    props = [],
    ripples = [],
    falls = []
  const left = -212,
    top = -260 - w * 0.08
  sheet.width = w + 486 + h * 0.13
  sheet.height = h * 0.61 - top + 270
  const b = brushes(sheet.getContext('2d'))
  const { ctx, pi, tau, at, end, oval, rect, grad, glow, path, ring, curve, fill, gold, white, gem } = b
  let seed = 4763
  const rand = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]
  ctx.translate(-left, -top)
  function surface(x, y, a = 0) {
    at(0, 0)
    ground(ctx)
    ctx.translate(x, y)
    ctx.rotate(a)
  }
  function add(x, y, type, size = 1, side = 1) {
    const p = project(x, y)
    if (type !== 'leaves') props.push({ ...p, type, size, side })
    oval(p.x + 19 * size, p.y + 7 * size, 36 * size, 11 * size, '#07172d46')
    oval(p.x + 10 * size, p.y + 4 * size, 24 * size, 8 * size, '#07172d57')
    if (type === 'leaves') {
      at(p.x, p.y, 0, size)
      ctx.drawImage(leaf, -96, -160, 192, 192)
      end()
    }
  }
  // 远海、浅滩和碎浪。
  rect(
    left,
    top,
    sheet.width,
    sheet.height,
    brawl ? grad('#121835', '#934561', -180, h * 0.7) : grad('#0a596f', '#127e90', 0, h * 0.64),
  )
  for (let i = 0; i < 84; i++) {
    const x = rand() * (w + 410),
      y = rand() * h * 0.84 - 145
    glow(
      x,
      y,
      110 + rand() * 280,
      brawl ? pick(['#33084034', '#ed717938', '#311c533b']) : pick(['#15edc952', '#05467566', '#2664a667']),
    )
  }
  for (let i = 0; i < 9400; i++) {
    const x = left + sheet.width * rand(),
      y = top + sheet.height * rand(),
      s = rand() * 34
    path(rand() < 0.5 ? '#cefaff21' : '#07234a29', [
      x - s,
      y,
      x,
      y - 0.7 - s / 11,
      x + s * 1.4,
      y - 2,
      x + 3,
      y + 1,
    ])
    if (i % 4 === 0) ripples.push({ x, y, s, phase: rand() * tau })
  }
  function rock(x, y, r, purple = false) {
    at(x, y, 0, r / 32)
    oval(8, 3, 39, 13, '#06203c67')
    path(purple ? '#271e3f' : '#163d4b', [-33, -9, -24, -28, 1, -35, 30, -24, 33, -5, 17, 9, -14, 8])
    path(purple ? '#68405a' : '#29616a', [-33, -9, -24, -28, 1, -35, -2, -10, -14, 8])
    path(purple ? '#aa5870' : '#669993', [-33, -11, -24, -28, 1, -35, 30, -24, 8, -17, -14, -13])
    path(purple ? '#e78272' : '#acd3a7', [-27, -20, -24, -28, 1, -35, 22, -27, -2, -30])
    if (purple) path('#ffab75', [-17, -4, -2, -76, 7, -52, 2, -21, 18, -42, 13, -11], '#9d4259', 2)
    end()
  }
  function crest(r) {
    ring(0, 0, r, '#19354873', 15)
    ring(0, 0, r + 6, '#ffdf9d88', 2)
    ring(0, 0, r - 5, '#ffc4838f', 2)
    ring(0, 0, r * 0.78, '#ffdb9755', 2, [3, 8])
    for (let j = 0; j < 12; j++) {
      ctx.rotate(pi / 6)
      const d = r * (j % 3 === 2 ? 1.15 : 0.7)
      path('#2c405161', [-13, -r * 0.32, 0, -d, 13, -r * 0.32, 0, -13], '#ffdb9570', 2)
      path('#ffe1a452', [0, -d, 13, -r * 0.32, 0, -13])
    }
    ring(0, 0, r * 0.23, '#ffdb976e', 4)
  }
  function tiles(len, size) {
    const rows = brawl ? 10 : 5,
      step = size / rows
    for (let j = 0; j < rows; j++) {
      let x = -35 - rand() * 29
      const y = j * step - size / 2
      while (x < len + 25) {
        const d = 55 + rand() * 56
        const face = brawl
          ? pick(['#786487', '#625c7b', '#836788', '#715d78', '#635a78'])
          : pick(['#7d9e94', '#91b09f', '#87a69f', '#86a49b', '#769997'])
        const cut = 2 + rand() * 12
        path(
          face,
          [
            x + cut,
            y + 1,
            x + d - 7,
            y + 1,
            x + d - 1,
            y + 9,
            x + d - 1,
            y + step - 5,
            x + d - 6,
            y + step - 1,
            x + 3,
            y + step - 1,
            x + 1,
            y + step - cut,
            x + 1,
            y + 10,
          ],
          '#23384b5c',
          1.4,
        )
        path('#ffe7b833', [
          x + 2,
          y + 12,
          x + cut,
          y + 1,
          x + d - 8,
          y + 1,
          x + d - 4,
          y + 5,
          x + cut + 2,
          y + 4,
        ])
        if (rand() < 0.27)
          path(
            null,
            [x + d - 1, y + 10, x + d - 13, y + 18, x + d - 16, y + 16, x + d - 29, y + 26],
            '#192c4342',
            1.6,
          )
        for (let k = 0; k < 7; k++)
          oval(
            x + rand() * d,
            y + rand() * step,
            1 + rand() * 3,
            1 + rand() * 2,
            k % 2 ? '#172f4217' : '#ffe7bd22',
          )
        x += d
      }
    }
    rect(-30, -size / 2, len + 60, size, grad('#192b4360', '#ffeaca0c', -size / 2, 0))
    for (const s of [-1, 1]) {
      const y = s * (size / 2 - 12)
      rect(-10, y - 9, len + 20, 18, '#21334973')
      rect(-10, y - 4, len + 20, 2, '#fbd693ae')
      rect(-10, y + 5, len + 20, 2, '#ffd893aa')
      for (let x = 26; x < len; x += 98)
        path('#edc182', [x - 20, y, x, y - 7, x + 20, y, x, y + 7], '#484555', 1.6)
    }
  }
  function bridge() {
    for (const s of [-1, 1])
      for (let i = 0; i < 34; i++) {
        const { x, y } = project(rand() * w, mid + s * (410 + rand() * 320))
        rock(x, y, 18 + rand() * 64, true)
        glow(x, y - 38, 52, '#fb6d575f')
      }
    // 拱腹和石墩的立面沿重力竖直展开。
    const edge = mid + 286
    const p = project(0, edge)
    at(p.x, p.y)
    ctx.transform(0.992, -0.079, 0, 1, 0, 0)
    rect(0, 0, w, 66, grad('#573149', '#251e3d', 0, 66))
    for (let x = 0; x < w; x += 244) {
      at(x, 0)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(244, 0)
      ctx.lineTo(244, 159)
      ctx.lineTo(218, 159)
      ctx.bezierCurveTo(206, 31, 38, 31, 26, 159)
      ctx.lineTo(0, 159)
      fill(grad('#714153', '#191c36', 0, 147), '#301d37', 6)
      curve('#b56760', [21, 148, 34, 20, 210, 20, 223, 148], 11)
      curve('#f99a65', [21, 144, 34, 16, 210, 16, 223, 144], 2.4)
      for (let j = -4; j <= 4; j++) {
        at(122, 163, j * 0.29)
        rect(-2, -115, 4, 21, '#311c38')
        end()
      }
      path('#3e2743', [-43, 0, 43, 0, 31, 136, 43, 159, 4, 183, -44, 160, -30, 136], '#201733', 3)
      path('#88516a', [-43, 14, 5, 25, 4, 183, -44, 160, -30, 136])
      path('#dc845f', [-46, 6, 0, 19, 46, 6, 45, 21, 0, 33, -45, 21])
      path('#281730', [-25, 39, 0, 49, 25, 39, 15, 118, 0, 137, -13, 119], gold, 1.5)
      path('#ef9261', [-17, 46, 0, 62, 17, 46, 0, 107])
      for (let j = 0; j < 3; j++)
        path(null, [-29, 112 + j * 10, 0, 130 + j * 10, 30, 112 + j * 10], '#bf6a5e', 3)
      glow(0, 65, 46, '#ff633599')
      end()
    }
    rect(0, 0, w, 14, '#28243e')
    rect(0, 14, w, 4, '#f69471')
    end()
    surface(0, mid)
    rect(0, -286, w, 572, '#29233b')
    tiles(w, 520)
    for (const s of [-1, 1]) {
      for (let i = 0; i < w; i += 61) {
        const y = s * 267
        rect(i, y - 16, 60, 31, '#453951')
        rect(i, y - 15, 59, 21, '#976074')
        rect(i, y - 15, 59, 4, '#ee9b72')
        rect(i, y + 6, 59, 3, '#241d37')
        if (i % 244 === 0) {
          path(
            '#31233e',
            [i - 55, y, i + 55, y, i + 31, y - s * 50, i, y - s * 80, i - 31, y - s * 50],
            '#e49b70',
            4,
          )
          gem(i, y - s * 57, 8, '#ff9754')
        }
      }
    }
    at(w / 2, 0)
    crest(170)
    end()
    end()
    for (let i = 0; i <= w; i += 244)
      for (const s of [-1, 1]) {
        const y = mid + s * 276
        add(i, y, 'lantern', s < 0 ? 1.02 : 0.77, s)
        if (i === w) continue
        const start = project(i, y)
        at(start.x, start.y - (s < 0 ? 65 : 49))
        for (let j = 0; j < 2; j++) {
          const line = [0, 0, 60, 68 + j * 21, 184, 57 + j * 21, 242, -19]
          curve('#191a32', line, 6)
          curve('#a86a51', line, 2)
          ctx.setLineDash([3, 8])
          curve('#ffd487', line, 2)
          ctx.setLineDash([])
        }
        end()
      }
  }
  function islands() {
    for (let i = 0; i < 190; i++) {
      const { x, y } = project(rand() * w, rand() * h)
      rock(x, y, 6 + rand() * 32)
    }
    for (const lane of lanes) {
      const slab = []
      for (const [s, n] of [
        [-1, 1],
        [1, -1],
      ]) {
        const count = Math.ceil((w - 90) / 52)
        for (let j = 0; j <= count; j++) {
          const x = 45 + ((w - 90) * (n === 1 ? j : count - j)) / count
          const y = point(lanes.indexOf(lane), x).y + s * (166 + rand() * 66)
          slab.push(project(x, y))
        }
      }
      const rim = slab.flatMap((p) => [p.x, p.y])
      at(0, 48)
      path('#113651', rim, '#9effe97d', 15)
      path('#16364b', rim, '#f4ffee9e', 3)
      end()
      for (let i = 1; i < slab.length; i++) {
        const a = slab[i - 1],
          z = slab[i]
        const d = rand() * 13 + 44
        path(pick(['#244456', '#12364a', '#21545b']), [
          a.x,
          a.y,
          z.x,
          z.y,
          z.x,
          z.y + 46,
          (a.x + z.x) / 2,
          (a.y + z.y) / 2 + d,
          a.x,
          a.y + 46,
        ])
        path('#477473', [a.x, a.y, a.x + 14, a.y + 2, a.x + 7, a.y + 28, a.x, a.y + 41])
        if (i % 9 === 0 && i > slab.length / 2 && Math.abs(a.x - z.x) > 38) falls.push(a)
      }
      path('#3d8067', rim, '#184756', 9)
      path('#377762', rim, '#8fbc79', 4)
      ctx.save()
      ctx.clip()
      for (let j = 0; j < 1300; j++) {
        const x = rand() * w,
          y = point(lanes.indexOf(lane), x).y + rand() * 422 - 211
        const p = project(x, y)
        oval(p.x, p.y, rand() * 52, rand() * 26, pick(['#19555148', '#b1d95921', '#113c5042']))
      }
      ctx.restore()
    }
    for (const [l, lane] of lanes.entries()) {
      surface(0, 0)
      for (const [size, c] of [
        [282, '#132e4077'],
        [266, '#346066'],
        [256, '#c2c894'],
        [245, '#465f66'],
      ])
        path(null, lane.flat(), c, size)
      for (let j = 1; j < lane.length; j++) {
        const [x, y] = lane[j - 1],
          [u, v] = lane[j]
        at(x, y, Math.atan2(v - y, u - x))
        tiles(Math.hypot(v - y, u - x), 232)
        end()
      }
      end()
      for (let i = 0; i < 120; i++) {
        const x = 460 + rand() * (w - 920)
        const y = point(l, x).y + (rand() > 0.5 ? 1 : -1) * (144 + rand() * 51)
        const z = project(x, y)
        rock(z.x, z.y, 7 + rand() * 19)
        if (i % 3 === 0) {
          const style = pick(['palm', 'tree', 'grove'])
          const size = 0.49 + rand() * (y > point(l, x).y ? 0.28 : 0.61)
          const side = rand() > 0.5 ? 1 : -1
          const roomy = props.every((p) => Math.hypot(p.x - z.x, p.y - z.y) > 65 || p.type === 'leaves')
          add(x, y, roomy ? style : 'leaves', roomy ? size : 0.58, side)
        } else add(x, y, 'leaves', 0.4 + rand() * 0.65)
      }
    }
    for (const u of g.units.filter((u) => u.type === 'beast')) {
      const p = project(u.x, u.y)
      glow(p.x, p.y, 191, '#40ffe98a')
      surface(u.x, u.y)
      oval(0, 0, 136, 136, '#114c6177', '#83fff38a', 3)
      crest(113)
      end()
      for (const s of [-1, 1]) add(u.x + 219 * s, u.y + 22, 'ruin', 1)
    }
    surface(w / 2, mid)
    crest(99)
    end()
  }
  const leaf = scenery()('leaves')
  if (brawl) bridge()
  else islands()
  for (const u of g.buildings) {
    surface(u.x, u.y)
    const core = u.type === 'core'
    oval(0, 0, core ? 160 : 76, core ? 160 : 76, '#2439529c', '#e5bc84', 4)
    crest(core ? 143 : 66)
    end()
    if (!core)
      add(u.x + (u.team ? 95 : -95), u.y - (brawl ? 188 : 106), u.team ? 'red' : 'blue', 0.96, u.team ? -1 : 1)
  }
  const waves = ripples.filter((p) => {
    const q = inverse(p.x, p.y)
    if (brawl) return Math.abs(q.y - mid) >= (q.y > mid ? 530 : 300)
    return (
      q.x <= 20 ||
      q.x >= w - 20 ||
      lanes.every((_, l) => {
        const dy = q.y - point(l, q.x).y
        return Math.abs(dy) >= (dy > 0 ? 290 : 211)
      })
    )
  })
  return { sheet, left, top, props, falls, waves }
}

// 小型景物图集，遮挡时整体淡出。
function scenery() {
  const cache = new Map()
  return (type) => {
    if (cache.has(type)) return cache.get(type)
    const tile = document.createElement('canvas')
    tile.width = 384
    tile.height = 384
    const { ctx, path, at, end, oval, rect, grad, curve, crystal, glow, ink, gold, white, tau } = brushes(
      tile.getContext('2d'),
    )
    ctx.scale(2, 2)
    ctx.translate(96, 160)
    if (type === 'lantern' || type === 'ruin') {
      const lit = type === 'lantern'
      const stone = lit ? '#734359' : '#648b7b'
      const trim = lit ? '#eb985b' : '#bed396'
      path(ink, [-34, 0, -32, -28, -18, -39, -17, -77, 0, -94, 18, -74, 19, -39, 34, -23, 34, 0, 0, 13], ink, 2)
      path(stone, [-32, 0, -32, -22, -15, -38, -15, -73, 0, -68, 0, 11])
      path(lit ? '#462c49' : '#335762', [0, 11, 0, -68, 15, -74, 15, -38, 32, -22, 32, 0])
      for (const [y, r] of [
        [-6, 34],
        [-23, 32],
        [-63, 20],
      ]) {
        path(trim, [-r, y, 0, y + 9, r, y, r, y + 4, 0, y + 15, -r, y + 5])
      }
      path(trim, [-22, -78, 0, -85, 22, -78, 0, -69])
      if (lit) {
        for (const s of [-1, 1]) {
          at(0, -63)
          ctx.scale(s, 1)
          path('#48253b', [2, 13, 24, -7, 30, -38, 35, -13, 26, 5, 9, 15], gold, 1.6)
          end()
        }
        glow(0, -95, 62, '#ff7045dc')
        path(
          grad('#ff573f', '#ffde73', -143, -88),
          [-16, -83, -12, -119, -6, -106, 5, -146, 11, -105, 18, -116, 15, -85, 0, -74],
        )
        crystal(0, -99, 10, '#fff2a4')
        crystal(0, -38, 6, '#ff914a')
      } else {
        oval(0, -76, 23, 7, '#8db467')
        path('#367b52', [-19, -78, 19, -75, 14, -47, 5, -63, 1, -33, -6, -68, -15, -58])
        crystal(0, -91, 7, '#73ffe7')
      }
    } else if (type === 'blue' || type === 'red') {
      const c = type === 'red' ? '#cb2d54' : '#098f9e'
      oval(0, 0, 15, 8, ink, gold, 2)
      rect(-3, -112, 6, 110, ink)
      rect(-3, -112, 3, 110, gold)
      crystal(0, -111, 6, gold)
      path(c, [1, -99, 38, -88, 76, -95, 62, -67, 75, -51, 34, -46, 1, -58], ink, 2)
      path('#fff5', [1, -99, 37, -88, 76, -95, 40, -79])
      path(
        white,
        type === 'red' ? [13, -85, 32, -69, 51, -78, 32, -55] : [12, -79, 32, -72, 55, -78, 34, -57, 27, -69],
      )
    } else {
      const tree = type === 'tree' || type === 'grove',
        palm = type === 'palm',
        y = palm ? -92 : tree ? -72 : -8
      if (tree || palm) {
        path('#523844', [-17, 1, -9, -26, -17, -62, -12, y, 2, y, 0, -56, 9, -24, 6, -8, 19, 4, 1, 7], ink, 2)
        path('#ad7550', [-15, 1, -8, -25, -15, -65, -8, y, -8, -53, -2, -19])
        for (let i = 0; i < 4; i++)
          curve('#da9963', [-10, -14 - i * 10, -10, -13 - i * 10, -5, -17 - i * 10, 2, -18 - i * 10], 2)
      }
      at(palm ? -10 : 0, y)
      if (tree) {
        for (const [x, dy, r] of [
          [-31, 0, 29],
          [27, 4, 31],
          [0, 8, 35],
          [17, -16, 28],
          [-18, -19, 32],
          [2, -30, 24],
        ]) {
          at(x, dy, 0, r / 32)
          path('#123f47', [-32, 4, -28, -15, 1, -30, 32, -13, 34, 6, 21, 23, -5, 31, -27, 18])
          path(
            type === 'grove' ? grad('#62ca8a', '#136e6d', -32, 16) : grad('#78b94a', '#0d7760', -27, 18),
            [-33, 3, -27, -18, -12, -27, 9, -30, 26, -19, 34, 3, 18, 9, 12, 18, 1, 13, -15, 20, -16, 12],
          )
          path('#b1d854', [-30, -8, -20, -23, -9, -19, 3, -33, 23, -20, 6, -24, -5, -12, -16, -16])
          for (let j = 0; j < 6; j++) {
            const X = Math.sin(j * 19) * 21,
              Y = Math.cos(j * 10) * 14
            path('#bbeb6f8c', [X, Y, X + 9, Y - 4, X + 4, Y + 4])
          }
          end()
        }
      } else {
        for (let i = 0; i < 13; i++) {
          const a = i * 2.4,
            s = (palm ? 72 : 42) * (0.72 + 0.27 * Math.cos(i * 7))
          const x = Math.cos(a) * s,
            z = Math.sin(a) * s * 0.67
          at(0, 0, Math.atan2(z, x), Math.hypot(x, z) / 60)
          path('#0b5150', [0, 0, 15, -14, 38, -16, 60, 0, 46, 1, 39, 6, 21, 11], ink, 1)
          path(i % 3 ? '#37ad6b' : '#85c951', [0, 0, 17, -16, 34, -16, 60, 0, 34, -6, 20, 1])
          path('#cde270', [6, -3, 31, -11, 52, -4, 34, -8])
          end()
        }
      }
      if (type === 'tree')
        for (let j = 0; j < 3; j++) {
          at(Math.sin(j * 9) * 36, Math.cos(j * 9) * 13)
          for (let k = 0; k < 5; k++) {
            ctx.rotate(tau / 5)
            oval(0, 4, 3, 5, '#ff8450')
          }
          oval(0, 0, 4, 4, white)
          end()
        }
      end()
    }
    cache.set(type, tile)
    return tile
  }
}
