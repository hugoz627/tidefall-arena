// 静态地形预绘一次，场上单位、弹道与粒子随镜头重绘。
function renderer(g, canvas, mini) {
  const { w, h, mid, base, lanes } = g.map
  const sea = document.createElement('canvas')
  const { dist, angle, clamp, offset, heroes } = Tide
  const { brawl, player } = g,
    pi = Math.PI,
    tau = pi * 2
  sea.width = w
  sea.height = h
  let ctx = sea.getContext('2d'),
    seed = 4763
  const rand = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
  const ink = '#101933',
    gold = '#efbc66',
    white = '#fff5ca',
    cyan = '#4af9df',
    pink = '#ff6474'
  const palette = [cyan, pink, '#ffc455']
  function fill(c, s, l = 1) {
    if (c) {
      ctx.fillStyle = c
      ctx.fill()
    }
    if (s) {
      ctx.strokeStyle = s
      ctx.lineWidth = l
      ctx.stroke()
    }
  }
  function oval(x, y, r, ry, c, s, l) {
    ctx.beginPath()
    ctx.ellipse(x, y, r, ry, 0, 0, tau)
    fill(c, s, l)
  }
  function path(c, d, s, l = 1) {
    ctx.beginPath()
    ctx.moveTo(d[0], d[1])
    for (let i = 2; i < d.length; i += 2) ctx.lineTo(d[i], d[i + 1])
    if (c) ctx.closePath()
    fill(c, s, l)
  }
  function rect(x, y, width, height, c) {
    ctx.fillStyle = c
    ctx.fillRect(x, y, width, height)
  }
  function grad(a, b, y1, y2) {
    const v = ctx.createLinearGradient(0, y1, 0, y2)
    v.addColorStop(0, a)
    v.addColorStop(1, b)
    return v
  }
  function glow(x, y, r, c) {
    const v = ctx.createRadialGradient(x, y, 0, x, y, r)
    v.addColorStop(0, c)
    v.addColorStop(1, c.slice(0, 7) + '00')
    oval(x, y, r, r, v)
  }
  function at(x, y, a = 0, s = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(s, s)
  }
  const end = () => ctx.restore()
  function crystal(x, y, r, c) {
    at(x, y, 0, r / 10)
    path(c, [0, -17, 10, 0, 0, 16, -10, 0], ink, 1)
    path('#fff9', [0, -17, -10, 0, 0, -2, 10, 0])
    path('#0a183355', [0, -2, 10, 0, 0, 16])
    path('#fff', [0, -16, 3, -4, 0, -3, -6, -1])
    end()
  }
  function ring(x, y, r, c, width, dash = []) {
    ctx.setLineDash(dash)
    oval(x, y, r, r, null, c, width)
    ctx.setLineDash([])
  }
  function stone(x, y, s) {
    at(x, y, rand() * 0.8 - 0.4, s)
    oval(4, 8, 19, 13, '#071b2a69')
    path('#193347', [-17, -1, -10, -13, 8, -16, 18, -6, 15, 8, 5, 14, -16, 9])
    path(brawl ? '#805579' : '#47717a', [-17, -1, -10, -13, 8, -16, 18, -6, 10, 5, -4, 5])
    path(brawl ? '#d67785' : '#81a894', [-14, -6, -8, -13, 8, -16, 14, -10, 0, -10])
    end()
  }
  function plant(x, y, s) {
    at(x, y, rand() * tau, s)
    oval(0, 8, 28, 25, '#08202e55')
    for (let i = 0; i < 10; i++) {
      ctx.rotate(2.4)
      const r = 17 + rand() * 28
      path(i % 2 ? '#126057' : '#164b53', [-9, 2, -10, -r * 0.55, 0, -r, 9, -r * 0.5, 6, 3])
      path(i % 2 ? '#439965' : '#28846e', [0, -r, -10, -r * 0.55, -3, -6])
      path('#91c67a', [0, -r, -2, -r * 0.7, -6, -r * 0.74])
    }
    for (let i = 0; i < 5; i++) {
      ctx.rotate(1.26)
      path('#72b875', [-6, 0, 0, -19, 7, -6, 4, 0])
    }
    if (rand() < 0.34)
      for (let i = 0; i < 6; i++) {
        ctx.rotate(1.05)
        oval(0, 7, 3, 7, '#ffae63')
      }
    end()
  }
  function floor(x, y, r) {
    at(x, y, 0, r / 100)
    for (let i = 0; i < 16; i++) {
      ctx.rotate(tau / 16)
      path(i % 2 ? '#436179' : '#527786', [-18, -96, 18, -96, 14, -74, -14, -74], ink, 1)
      path('#d5aa65', [-17, -95, 0, -99, 18, -95, 0, -94])
    }
    ring(0, 0, 67, '#d4b47399', 2)
    end()
  }
  function land() {
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    rect(0, 0, w, h, brawl ? grad('#381f4a', '#a94c65', 0, h) : grad('#164c62', '#12727b', 0, h))
    for (let i = 0; i < 3600; i++) {
      const x = rand() * w,
        y = rand() * h,
        r = 4 + rand() * 58
      path(null, [x, y, x + r * 0.5, y - 4, x + r, y], rand() < 0.5 ? '#ffedbf26' : '#05244435', rand() * 4)
    }
    if (!brawl) {
      const isle = [
        67, 710, 285, 405, 604, 150, 1110, 71, 1650, 142, 2150, 71, 2696, 150, 3015, 405, 3233, 710, 3290, 1100,
        3170, 1483, 2722, 1931, 2200, 1980, 1650, 1882, 1100, 1980, 578, 1931, 130, 1483, 10, 1100,
      ]
      for (const [s, l] of [
        ['#a2faff77', 64],
        ['#29939a', 55],
        ['#0c314a', 42],
        ['#486d6d', 22],
      ])
        path(null, [...isle, 67, 710], s, l)
      path(grad('#346b5c', '#204d52', 0, h), isle)
      for (let i = 0; i < 1200; i++) {
        const x = rand() * w,
          y = rand() * h
        oval(x, y, 10 + rand() * 70, 6 + rand() * 33, rand() < 0.5 ? '#a3efbf09' : '#091d3910')
      }
      // 两片浅湾与潮兽祭坛
      for (const u of g.units.filter((v) => v.type === 'beast')) {
        oval(u.x, u.y, 360, 226, '#256065', '#56857a', 14)
        oval(u.x, u.y, 303, 200, grad('#13465c', '#168c90', u.y - 200, u.y + 200), '#63b5a6', 5)
        for (let i = 0; i < 70; i++) {
          const x = rand() * 460 - 230,
            y = rand() * 235 - 117
          oval(u.x + x, u.y + y, rand() * 31, 2, '#a7ffe433')
        }
        floor(u.x, u.y, 127)
        for (let i = 0; i < 18; i++)
          stone(u.x + 313 * Math.cos(i * 1.2), u.y + 205 * Math.sin(i * 1.2), 0.7 + rand() * 1.05)
      }
    } else {
      for (let i = 0; i < 62; i++) {
        const x = rand() * w,
          y = rand() < 0.5 ? rand() * 108 : h - rand() * 108
        glow(x, y, 80, '#fc697e77')
        stone(x, y, rand() * 2.5 + 1)
        crystal(x, y - 28, 20, '#ff806f')
      }
      rect(0, 121, w, h - 242, '#261d39')
      rect(0, 141, w, h - 282, grad('#473653', '#7b546a', 143, h - 143))
      for (let i = 0; i < 2; i++)
        for (let x = 0; x < w; x += 86) {
          const y = i ? h - 150 : 150
          rect(x, y - 23, 84, 48, '#28213b')
          rect(x, y - 24, 83, 33, '#866381')
          rect(x, y - 24, 83, 4, '#ed9e81')
          if (x % 344 === 0) {
            floor(x, y, 48)
            crystal(x, y - 22, 19, '#ff7664')
            glow(x, y - 22, 55, '#ff774cb5')
          }
        }
    }
    const size = brawl ? 382 : 214
    for (const lane of lanes) {
      for (const [add, c] of [
        [26, '#162e40aa'],
        [20, brawl ? '#c78780' : '#97a489'],
        [14, brawl ? '#583e5a' : '#426360'],
        [0, brawl ? '#705670' : '#66877e'],
      ])
        path(null, lane.flat(), c, size + add)
      for (let j = 1; j < lane.length; j++) {
        const [x, y] = lane[j - 1],
          [x2, y2] = lane[j],
          a = Math.atan2(y2 - y, x2 - x)
        at(x, y, a)
        const len = Math.hypot(x2 - x, y2 - y)
        for (let row = -2; row < 2; row++) {
          for (let d = 38 + Math.abs(row % 2) * 29; d < len; d += 82) {
            const r = size / 4,
              Y = row * r
            path(
              rand() < 0.5 ? '#fff1cc12' : '#0618380b',
              [d - 37, Y + 2, d + 28, Y + 2, d + 40, Y + 14, d + 40, Y + r - 3, d - 38, Y + r - 3],
              '#1d405024',
              1,
            )
          }
        }
        for (let d = 94; d < len; d += 184) {
          for (const s of [-1, 1])
            path(
              null,
              [d - 9, s * (size / 2 - 26), d, s * (size / 2 - 16), d + 9, s * (size / 2 - 26)],
              '#ffe39899',
              3,
            )
        }
        end()
      }
    }
    for (let i = 0; i < 5200; i++) {
      const x = rand() * w,
        y = rand() * h
      if (y > 126 && y < h - 126)
        oval(x, y, 1 + rand() * 4, 1 + rand() * 2, rand() < 0.65 ? '#1220341f' : '#fff5c623')
    }
    if (!brawl) {
      for (let i = 0; i < 460; i++) {
        const x = rand() * w,
          y = rand() * h
        const free = lanes.every(
          (_, l) => Math.abs(y - g.map.point(l, x).y) > (l !== 1 && (x < 700 || x > w - 700) ? 221 : 155),
        )
        if (!free || x < 320 || x > w - 320 || g.units.some((u) => u.type === 'beast' && dist(u, { x, y }) < 260))
          continue
        for (let j = 0; j < 3; j++) {
          const X = x + rand() * 82 - 41,
            Y = y + rand() * 64 - 32
          if (j !== 1) plant(X, Y, 0.46 + rand() * 1.15)
          else stone(X, Y, 1.1 + rand() * 1.8)
        }
      }
    }
    for (const u of g.buildings) {
      floor(u.x, u.y, u.type === 'core' ? 148 : 79)
      if (u.type !== 'tower') continue
      for (const side of [-1, 1]) {
        const x = u.x + (u.team ? 100 : -100),
          y = u.y + side * (brawl ? 195 : 122)
        at(x, y, 0, 0.84)
        oval(12, 9, 32, 12, '#0815314d')
        oval(0, 0, 18, 10, ink, gold, 2)
        rect(-3, -87, 6, 87, gold)
        crystal(0, -89, 6, gold)
        ctx.scale(u.team ? -1 : 1, 1)
        path(u.team ? '#c73c5c' : '#148997', [2, -78, 31, -71, 68, -78, 54, -58, 65, -40, 24, -38, 2, -45], ink, 2)
        path(palette[u.team], [3, -76, 29, -69, 65, -75, 32, -63, 3, -72])
        path(white, [16, -59, 29, -66, 43, -60, 32, -47, 28, -55])
        end()
      }
    }
    floor(w / 2, mid, brawl ? 154 : 98)
    at(w / 2, mid)
    for (let i = 0; i < 8; i++) {
      ctx.rotate(pi / 4)
      path('#efcb8988', [-6, -19, 0, -58, 6, -19, 0, -9])
    }
    end()
  }
  land()
  ctx = canvas.getContext('2d')
  const scene = {
    shake: 0,
    draw,
    world: (x, y) => ({ x: camX + (x - width / 2) / scale, y: camY + (y - height / 2) / scale }),
  }
  let width,
    height,
    scale,
    camX = player.x,
    camY = player.y
  function building(u, c) {
    const core = u.type === 'core',
      r = core ? 63 : 39,
      bob = Math.sin(g.time * 2 + u.id) * 4
    oval(0, 12, r * 1.24, r * 0.92, '#0a162f88')
    if (!u.hp) {
      for (let i = 0; i < 6; i++) {
        ctx.rotate(pi / 3)
        oval(0, 21, 11, 14, '#354756', ink, 2)
      }
      return
    }
    for (let i = 0; i < 8; i++) {
      at(0, 0, (i * pi) / 4, r / 45)
      path('#34405a', [-20, -31, 0, -53, 20, -31, 12, -23, -12, -23], ink, 2)
      path(gold, [-12, -35, 0, -51, 12, -35, 0, -43])
      end()
    }
    oval(0, 0, r * 0.88, r * 0.69, ink, gold, 3)
    oval(0, -6, r * 0.7, r * 0.52, c)
    if (!core) {
      path('#485d73', [-28, -6, -20, -51, -33, -80, 34, -80, 21, -52, 28, -6, 0, 6], ink, 3)
      path('#7892a0', [-28, -6, -20, -51, -32, -78, 0, -59, 0, 6])
      path('#213450', [0, 6, 0, -59, 33, -77, 19, -49, 28, -6])
      path(gold, [-28, -9, 0, -3, 28, -9, 22, 1, 0, 8, -22, 2])
      crystal(0, -31, 10, c)
      oval(0, -76, 32, 15, ink, gold, 4)
    }
    const dy = core ? -65 : -99
    for (const s of [-1, 1]) {
      at(0, dy + 30)
      ctx.scale(s * (core ? 1.5 : 0.96), core ? 1.55 : 1)
      path('#253452', [5, 8, 26, -14, 35, -45, 43, -18, 33, 4, 0, 15], ink, 2)
      path(gold, [7, 4, 24, -15, 35, -46, 34, -13, 28, -3])
      end()
    }
    glow(0, dy, core ? 98 : 60, c + '77')
    crystal(0, dy + bob, core ? 35 : 19, c)
    if (core) ring(0, dy + bob, 45, c, 2, [5, 8])
    if (g.locked(u)) {
      at(0, dy)
      path('#192d43cc', [-13, -10, 0, -15, 13, -10, 10, 6, 0, 14, -10, 6], white, 2)
      end()
    }
  }
  function soldier(u, c) {
    const big = u.cannon
    at(0, 0, 0, u.siege ? 1.55 : big ? 1.12 : 0.87)
    oval(0, 5, 18, 11, '#0a1c3977')
    ctx.rotate(u.face)
    path('#27344b', [-20, -15, 4, -12, 18, 0, 4, 12, -20, 15, -9, 0], ink, 2)
    for (const s of [-1, 1]) {
      path(c, [-21, 17 * s, -4, 7 * s, 7, 10 * s, -5, 14 * s])
      path(gold, [-10, 14 * s, 7, 6 * s, 13, 9 * s])
    }
    if (big) {
      rect(2, -5, 21, 10, ink)
      rect(15, -6, 5, 12, gold)
    } else path('#deeced', [10, -5, 28 + u.swing * 38, 0, 10, 5], ink, 1)
    oval(0, 0, 13, 12, u.team ? '#9f4856' : '#22788d', ink, 2)
    path('#111d36', [-6, -9, 7, -9, 12, 0, 7, 9, -6, 9, 0, 0])
    path(c, [0, -7, 7, -6, 8, 5, 0, 7, 4, 0])
    if (u.siege) crystal(-4, 0, 7, gold)
    end()
  }
  function beast(u) {
    oval(0, 3, 55, 32, '#0d233e88')
    for (const s of [-1, 1]) {
      at(0, 0, Math.sin(g.time * 4) * 0.1)
      ctx.scale(s, 1)
      for (let j = 0; j < 3; j++)
        path('#b56f50', [18, j * 12 - 21, 48, j * 13 - 20, 53, j * 14 - 7, 34, j * 12 - 8], ink, 3)
      path('#ee824f', [23, -14, 48, -55, 69, -44, 74, -12, 59, -30, 43, -2], ink, 3)
      path(gold, [46, -53, 61, -61, 69, -44, 56, -46])
      end()
    }
    oval(0, -16, 40, 35, '#783d43', ink, 3)
    path('#ee835b', [-36, -22, -23, -46, 0, -59, 27, -42, 36, -24, 0, -3], ink, 3)
    crystal(0, -40, 14, '#ffdd6a')
    path(ink, [-26, -10, 0, -4, 26, -10, 16, 6, -15, 6])
    for (const x of [-13, 13]) oval(x, -4, 6, 4, '#ffef9b')
  }
  function champion(u, c) {
    const k = u.kind,
      hair = heroes[k].color,
      step = u.moving ? Math.sin(u.walk) : 0
    const dark = ['#146084', '#b03b42', '#956039', '#6644a1', '#168469', '#523359'][k]
    const a = u.face,
      side = Math.cos(a) < 0 ? -1 : 1
    oval(0, 8, 29, 15, '#05142e77')
    oval(0, 5, 29, 15, null, c, 2)

    at(0, Math.abs(step) * -3, 0, k === 2 ? 1.14 : 1)
    at(0, -6, a)
    path(dark, [-6, -16, -40, -22 + step * 6, -27, 0, -40, 21 + step * 6, -6, 12], ink, 2)
    path(hair, [-8, -11, -40, -22 + step * 6, -12, -12, -27, 0, -35, 16, -15, 8])
    end()
    for (const s of [-1, 1]) {
      oval(9 * s + step * s * 4, 7, 7, 8, ink)
      oval(9 * s + step * s * 4, 6, 5, 5, '#465172')
    }
    oval(0, -7, 16, 19, dark, ink, 3)
    path(gold, [-15, -3, 0, 0, 15, -3, 13, 2, 0, 5, -13, 2])
    for (const s of [-1, 1]) {
      path(k === 2 ? '#8c919a' : dark, [s * 5, -22, s * 27, -27, s * 20, -6, s * 9, -9], ink, 2)
      path(gold, [s * 6, -22, s * 27, -27, s * 20, -19])
    }
    crystal(0, -8, 6, hair)
    at(0, -10, a + (u.swing > 0 ? (u.swing * 6 - 0.7) * side : 0))
    const l = u.swing > 0 ? 7 : 0
    ctx.translate(23 + l, 0)
    if (k === 0 || k === 5) {
      for (const s of k === 5 ? [1, -1] : [1]) {
        at(0, s * 9, -s * 0.54, k === 5 ? 0.79 : 1)
        path('#fafff9', [-5, -5, 19, -5, 35, -1, 20, 5, -5, 4], ink, 2)
        path(hair, [0, -1, 32, -1, 21, 4, 0, 4])
        rect(-3, -11, 4, 22, gold)
        crystal(1, 0, 4, hair)
        end()
      }
    } else if (k === 1) {
      path(null, [-5, -30, 11, 0, -5, 30, -5, -30], white, 2)
      path(gold, [-6, -33, 15, -9, 15, 9, -6, 33, 6, 2, 6, -2], ink, 1)
      path(hair, [0, -3, 26, 0, 0, 3])
    } else if (k === 2) {
      path('#708396', [-12, -25, 5, -24, 16, 0, 5, 24, -12, 24, -2, 0], gold, 3)
      crystal(4, 0, 9, hair)
    } else {
      path(null, [-13, 23, 10, -17], gold, 5)
      glow(10, -17, 19, hair + 'aa')
      if (k === 4)
        for (let j = 0; j < 5; j++) {
          at(10, -17, (j * tau) / 5)
          oval(0, 7, 5, 8, white)
          end()
        }
      else oval(10, -17, 12, 12, dark, gold, 3)
      crystal(10, -17, 8, hair)
    }
    end()
    at(side * 2, -31, step * 0.085)
    ctx.scale(side, 1)
    if (k === 4 || k === 0 || k === 5) oval(-20, -9, 11, k === 0 ? 20 : 12, dark, ink, 2)
    oval(0, 0, 21, 20, dark, ink, 3)
    path(k === 1 ? '#f1a679' : '#ffdeb4', [-12, -8, 16, -7, 19, 6, 11, 14, 3, 17, -12, 10], ink, 1.7)
    for (const x of [-3, 13]) {
      oval(x, 3, 3, 5, ink)
      oval(x + 1, 2, 1.3, 1.7, '#fff')
    }
    if (k === 5 || k === 2) path(ink, [-13, 4, 3, 9, 20, 5, 17, 14, 4, 19, -11, 13])
    const hairShape = [
      [-21, 9, -21, -16, -8, -24, 7, -22, 23, -12, 22, 0, 9, -8, 2, -3, 3, -10, -14, 1, -10, -6],
      [-20, 8, -26, -19, -12, -16, -10, -27, 15, -19, 25, -8, 14, -12, 17, -5, 6, -9, -9, -2, -9, -9],
      [-19, 5, -27, -24, -11, -17, 2, -26, 15, -16, 24, -25, 19, -2, 1, -6, -12, -5],
      [-21, 12, -21, -16, 0, -24, 17, -17, 24, 4, 13, -7, 6, -4, 4, -10, 1, -5, -12, -4, -14, 17],
      [-22, 5, -21, -11, -12, -22, 5, -25, 21, -14, 24, -1, 11, -8, 2, -5, 4, -11, -13, -4],
      [
        -20, 7, -28, -16, -23, -14, -25, -24, -8, -17, -1, -26, 7, -20, 24, -24, 18, -15, 26, -11, 10, -5, 13, -11,
        -12, -2,
      ],
    ][k]
    path(grad(hair, dark, -21, 1), hairShape, ink, 1.7)
    path('#ffffffa8', [-17, -13, -10, -20, 2, -21, -7, -18, -10, -14, -11, -17])
    for (const s of [-1, 1]) {
      if (k === 4) {
        oval(s * 17, -13, 6, 6, white)
        oval(s * 17, -13, 3, 3, gold)
      } else path(gold, [s * 15, -9, s * 28, k === 3 ? -24 : -17, s * 21, 1, s * 15, -5], ink, 1)
    }
    if (k === 3 || k === 2) crystal(3, -13, 6, hair)
    end()
    end()
    if (u.shield > 0) {
      oval(0, -13, 39, 40, '#bdefff26', '#c3faff', 2)
      ring(0, -13, 42, '#f9ffff', 1, [19, 24])
    }
    if (u.stun > 0) for (let j = 0; j < 3; j++) crystal(Math.cos(g.time * 9 + j * 2.1) * 16, -54, 3, gold)
  }
  function text(str, x, y, c, size) {
    ctx.textAlign = 'center'
    ctx.font = 'bold ' + size + 'px sans-serif'
    ctx.lineWidth = 3.5
    ctx.strokeStyle = '#091e30'
    ctx.strokeText(str, x, y)
    ctx.fillStyle = c
    ctx.fillText(str, x, y)
  }
  function health(u, c, bars) {
    if (!u.hp) return
    const hero = u.type === 'hero',
      m = u.type === 'minion'
    if (m && u.hp >= u.max) return
    let y = u.type === 'core' ? -141 : u.type === 'tower' ? -143 : hero ? -66 : m ? -26 : -80
    const width = m ? 30 : hero ? 66 : 92,
      height = m ? 4 : 7
    if (hero) {
      while (bars.some((b) => Math.abs(b.x - u.x) < width + 2 && Math.abs(b.y - u.y - y) < 24)) y -= 25
      bars.push({ x: u.x, y: u.y + y })
    }
    at(u.x, u.y)
    if (hero) text(u.name + ' ' + u.level, 0, y - 4, u === player ? '#ffe987' : '#fff', 13)
    if (u === player) c = '#abff75'
    rect(-width / 2 - 1, y - 1, width + 2, height + 2, ink)
    rect(-width / 2, y, (width * u.hp) / u.max, height, c)
    if (hero) {
      for (let i = 1; i < 5; i++) rect(width * (i / 5 - 0.5), y, 1, height, '#06122c88')
      if (u.shield > 0) rect(-width / 2, y + height, width * Math.min(1, u.shield / u.max), 3, '#ebffff')
    }
    end()
  }
  function effects(f) {
    const t = f.t / f.life,
      p = 1 - t,
      r = f.r
    at(f.x, f.y)
    ctx.globalAlpha = Math.min(1, t * 2.6)
    const c = f.color
    if (f.kind === 'text') text(f.text, f.dx || 0, -74 - p * 52, c, 18 + p * 4)
    if (f.kind === 'line') {
      ctx.rotate(f.a)
      const d = f.width * t
      path(c + '88', [0, -d, r, -d * 0.4, r + d, 0, r, d * 0.4, 0, d])
      path('#fff', [0, 0, r * 0.72, -d * 0.3, r, 0, r * 0.72, d * 0.3])
    }
    if (f.kind === 'ring' || f.kind === 'burst') {
      const a = r * (1 - t * t)
      glow(0, 0, a + 2, c + '29')
      ring(0, 0, a, c, t * 6 + 1)
      ring(0, 0, a * 0.93, '#ffffffe0', t * 1.8 + 1, [22, 9])
    }
    if (f.kind === 'zone') {
      const phase = ((f.life - f.t) / f.wait) % 1
      if (f.kindId === 1) {
        for (let i = 0; i < 9; i++) {
          const x = Math.cos(i * 2.4) * r * 0.73,
            y = Math.sin(i * 2.4) * r * 0.61
          const d = (phase + i * 0.36) % 1
          at(x + 85 * (1 - d), y - 159 * (1 - d), 0.49)
          path('#ff9350b0', [-7, 0, 0, -74, 7, 0])
          path('#ffe9a5', [-4, 0, 0, -41, 4, 0])
          crystal(0, 0, 6, '#ff7744')
          end()
        }
      } else if (f.kindId === 0) {
        for (let i = 0; i < 3; i++) {
          at(0, 0, phase * 1.4 + (i * tau) / 3)
          ctx.beginPath()
          ctx.arc(0, 0, r * 0.92, -1.2, 0.38)
          ctx.bezierCurveTo(r * 0.72, -r * 0.58, r * 0.18, -r * 0.12, r * 0.33, r * 0.03)
          ctx.quadraticCurveTo(r * 0.2, -r * 0.25, Math.cos(-1.2) * r * 0.92, Math.sin(-1.2) * r * 0.92)
          fill('#5beeddaa', '#baffff', 3)
          end()
        }
      } else {
        for (let i = 0; i < 10; i++) {
          at(0, 0, g.time * 0.4 + (i * tau) / 10)
          if (f.kindId === 4) {
            oval(0, r * 0.53, r * 0.08, r * 0.39, '#adff781f', '#cdffa688', 2)
            oval(0, r * 0.85, 4, 8, '#e6ffbf')
          } else {
            const x = Math.sin((2 * tau) / 5) * r * 0.8,
              y = Math.cos((2 * tau) / 5) * r * 0.8
            if (i % 2 === 0) path(null, [0, r * 0.8, x, y], '#ebd2ffb5', 3)
            crystal(0, r * (0.8 - phase * 0.4), 8, '#f2c2ff')
          }
          end()
        }
      }
      oval(0, 0, r, r, c + '1a', f.enemy ? pink : cyan, 3)
      ctx.rotate(g.time)
      ring(0, 0, r * 0.91, c, 4, [32, 12])
      for (let i = 0; i < 8; i++) {
        ctx.rotate(pi / 4)
        crystal(0, r * 0.79, 7, c)
      }
    }
    if (f.kind === 'spark' || f.kind === 'burst') {
      ctx.rotate(f.a || 0)
      for (let i = 0; i < 11; i++) {
        ctx.rotate(2.4)
        const d = r * p * (i % 2 ? 0.68 : 1)
        path(i % 3 ? c : white, [d, -3, d + t * 22, 0, d, 3])
      }
    }
    if (f.kind === 'slash') {
      ctx.rotate(f.a + (p - 0.5) * 1.6)
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.89, -1.22, 0.79)
      ctx.arc(0, 0, r * 0.89 - 15, 0.79, -0.88, true)
      ctx.fillStyle = c + 'b0'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.91, -1, 0.82)
      fill(null, 'white', 3)
    }
    end()
  }
  function map() {
    const main = ctx
    ctx = mini.getContext('2d')
    const mw = mini.width,
      mh = mini.height
    ctx.clearRect(0, 0, mw, mh)
    const sx = mw / w,
      sy = mh / h
    at(0, 0)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const lane of lanes)
      path(
        null,
        lane.flatMap(([x, y]) => [x * sx, y * sy]),
        brawl ? '#83536a' : '#365564',
        brawl ? mh * 0.56 : mw * 0.045,
      )
    for (const u of [...g.units, ...g.supplies].sort(
      (a, b) => (a.type === 'hero' ? 1 : 0) - (b.type === 'hero' ? 1 : 0),
    )) {
      if (u.hp === 0 || u.t > 0) continue
      const x = u.x * sx,
        y = u.y * sy
      const c = u === player ? '#fff76e' : palette[u.team] || '#96ff8a'
      const r = mw * (u.type === 'minion' ? 0.006 : u.type === 'core' ? 0.032 : u.type === 'hero' ? 0.021 : 0.015)
      if (u.type === 'tower') rect(x - r, y - r, r * 2, r * 2, c)
      else oval(x, y, r, r, c, u.type === 'minion' ? null : ink, 1.4)
    }
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.strokeRect(
      (camX - width / scale / 2) * sx,
      (camY - height / scale / 2) * sy,
      (width / scale) * sx,
      (height / scale) * sy,
    )
    end()
    ctx = main
  }
  function draw(walk, focus, aim) {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (width !== innerWidth || height !== innerHeight || canvas.width !== Math.round(width * ratio)) {
      width = innerWidth
      height = innerHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      mini.width = mini.clientWidth * 2
      mini.height = mini.clientHeight * 2
    }
    scale = Math.max(width / w, height / h, Math.min(width / 1100, height / 725), Math.min(width, height) / 660)
    if (height > width) scale = Math.max(width / 764, height / 1540)
    const halfW = width / (2 * scale),
      halfH = height / (2 * scale)
    camX += 0.2 * (clamp(halfW, player.x, w - halfW) - camX)
    camY += 0.2 * (clamp(halfH, player.y, h - halfH) - camY)
    camX = clamp(halfW, camX, w - halfW)
    camY = halfH > h / 2 ? mid : clamp(halfH, camY, h - halfH)
    scene.shake *= 0.82
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.fillStyle = ink
    ctx.fillRect(0, 0, width, height)
    ctx.translate(
      width / 2 + Math.sin(g.time * 78) * scene.shake,
      height / 2 + Math.sin(g.time * 57) * scene.shake,
    )
    ctx.scale(scale, scale)
    ctx.translate(-camX, -camY)
    if (halfH > h / 2) {
      at(0, 0)
      ctx.scale(1, -1)
      ctx.drawImage(sea, 0, 0)
      end()
      at(0, 2 * h)
      ctx.scale(1, -1)
      ctx.drawImage(sea, 0, 0)
      end()
      rect(0, -h, w, h, grad('#06152aff', '#221335bc', -h * 0.28, 0))
      rect(0, h, w, h, grad('#221335bc', '#06152aff', h, h * 1.28))
    }
    ctx.drawImage(sea, 0, 0)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const u of g.buildings)
      if (u.hp && u.team && dist(player, u) < 520) {
        oval(u.x, u.y, u.range + player.r, u.range + player.r, '#ff344416', '#ff8c7788', 2)
        ring(u.x, u.y, u.range + player.r - 6, '#ffce9daa', 2, [9, 20])
      }
    if (player.hp) ring(player.x, player.y, player.range, '#ddffff55', 1.5, [8, 7])
    if (walk) ring(walk.x, walk.y, 11, white, 3)
    if (focus) ring(focus.x, focus.y, focus.r + 10, pink, 3)
    if (aim) {
      const r = heroes[player.kind].skills[aim.i][2]
      oval(player.x, player.y, r, r, '#68ffff20', cyan, 2)
      if (aim.aim) {
        path(null, [player.x, player.y, aim.aim.x, aim.aim.y], cyan, 6)
        ring(aim.aim.x, aim.aim.y, 33, white, 2)
      }
    }
    for (const s of g.supplies) {
      oval(s.x, s.y, 40, 28, '#071a35aa', '#cdb085', 3)
      if (s.t > 0) text(Math.ceil(s.t), s.x, s.y + 7, white, 17)
      else {
        glow(s.x, s.y, 70, '#8dff95be')
        rect(s.x - 6, s.y - 23, 12, 40, '#b9ffb3')
        rect(s.x - 20, s.y - 9, 40, 12, '#b9ffb3')
      }
    }
    for (const f of g.fx) if (f.kind === 'zone') effects(f)
    const visible = g.units
      .filter(
        (u) =>
          (u.hp || u.type === 'tower' || u.type === 'core') &&
          Math.abs(u.x - camX) < halfW + 150 &&
          Math.abs(u.y - camY) < halfH + 175,
      )
      .sort((a, b) => a.y - b.y)
    for (const f of g.fx) if (f.kind === 'ring' || f.kind === 'burst') effects(f)
    for (const u of visible) {
      const c = palette[u.team]
      at(u.x, u.y)
      if (u.type === 'hero') champion(u, c)
      else if (u.type === 'minion') soldier(u, c)
      else if (u.type === 'beast') beast(u)
      else building(u, c)
      if (u.hit > 0) glow(0, -8, u.r * 1.6, '#fff9d599')
      end()
    }
    for (const s of g.shots) {
      at(s.x, s.y, angle(s, s.target))
      path(s.color, [-s.r * 5, 0, 0, -s.r, s.r, 0, 0, s.r])
      oval(0, 0, s.r * 0.7, s.r * 0.7, 'white')
      end()
    }
    for (const f of g.fx) if (['spark', 'line', 'slash'].includes(f.kind)) effects(f)
    const bars = []
    for (const u of visible) health(u, palette[u.team], bars)
    if (player.hp) {
      at(player.x, player.y)
      path('#ffe185', [-10, -97, 10, -97, 0, -85], ink, 2)
      oval(0, 5, 35, 20, null, '#ffe585', 2)
      end()
    }
    for (const f of g.fx) if (f.kind === 'text') effects(f)
    map()
  }
  return scene
}
