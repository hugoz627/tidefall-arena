// 角色使用局部关节坐标。脚底保持在逻辑坐标，动作只改变姿态。
function unitPainter(g, b) {
  const {
    ctx,
    pi,
    tau,
    at,
    end,
    oval,
    path,
    rect,
    glow,
    grad,
    crystal,
    curve,
    gem,
    ink,
    gold,
    white,
    palette,
  } = b
  function building(u) {
    const core = u.type === 'core',
      c = palette[u.team],
      red = u.team === 1
    const stone = red ? '#924058' : '#216c83',
      light = red ? '#ec9579' : '#81dfcf'
    const z = core ? 1.37 : 1
    at(0, 0, 0, z)
    // 八角形石座逐层收分，明暗面保持同一光向。
    function drum(y, r, d, top, front, rim) {
      const outline = [
        -r,
        y,
        -r * 0.63,
        y - r * 0.42,
        r * 0.5,
        y - r * 0.42,
        r,
        y,
        r * 0.49,
        y + r * 0.42,
        -r * 0.42,
        y + r * 0.42,
      ]
      path(
        front,
        [-r, y, r, y, r, y + d, r * 0.49, y + d + r * 0.42, -r * 0.42, y + d + r * 0.42, -r, y + d],
        ink,
        1.6,
      )
      path('#fff2', [-r, y, -r * 0.42, y + r * 0.42, -r * 0.42, y + r * 0.42 + d, -r, y + d])
      path('#070e2866', [r, y, r * 0.49, y + r * 0.42, r * 0.49, y + r * 0.42 + d, r, y + d])
      path(top, outline, rim, 1.5)
    }
    drum(-12, 54, 13, '#465571', '#263551', '#a6a79a')
    if (!u.hp) {
      for (let j = -2; j <= 2; j++) {
        at(j * 15, -6 + (j % 2) * 10, j * 0.7)
        path('#444c62', [-12, -6, 3, -24, 14, 0, -4, 7], ink, 2)
        end()
      }
      end()
      return
    }
    drum(-22, 47, 9, stone, '#14243d', gold)
    drum(-29, 37, 6, '#151e38', c, white)
    glow(0, -39, 69, c + '64')
    if (core) {
      for (const s of [-1, 1]) {
        at(0, 0)
        ctx.scale(s, 1)
        path(stone, [28, -6, 41, -58, 54, -122, 67, -93, 56, -24], ink, 3)
        path(gold, [32, -7, 55, -121, 56, -69, 44, -22])
        crystal(55, -91, 7, c)
        end()
      }
      oval(0, -85, 43, 55, null, gold, 3)
      oval(0, -85, 39, 50, null, c, 1.5)
      oval(0, -85, 52, 12, null, c, 2)
    } else {
      drum(-72, 28, 41, light, stone, gold)
      for (const s of [-1, 1]) {
        at(0, 0)
        ctx.scale(s, 1)
        path('#24304d', [9, -15, 13, -57, 25, -83, 32, -40, 43, -25, 25, -12], ink, 2)
        path(s < 0 ? white : gold, [10, -13, 18, -64, 25, -84, 22, -37, 31, -19])
        path(light, [24, -63, 35, -30, 26, -37])
        end()
      }
      crystal(0, -37, 7, c)
      drum(-83, 39, 13, '#252d47', stone, gold)
      drum(-88, 31, 7, ink, gold, light)
    }
    const y = core ? -86 : -118
    for (const s of [-1, 1]) {
      at(0, y)
      ctx.scale(s, 1)
      if (!core) {
        const tip = red ? 51 : 38
        path(stone, [4, 48, 24, 7, tip, -37, 45, -5, 32, 30], ink, 2)
        path(gold, [8, 45, 24, 7, tip, -37, 32, 9])
        path(light, [21, 34, 32, 11, 45, -5, 33, 21])
        if (g.brawl) path('#7d3748', [32, 10, 41, 0, 43, 47, 34, 33, 28, 39], gold, 1.5)
      }
      end()
    }
    const bob = Math.sin(g.time * 2.7 + u.id) * 4 + u.swing * 16
    glow(0, y, core ? 88 : 62, c + '9c')
    crystal(0, y + bob, core ? 26 : 18, c)
    if (red) path(null, [-14, y - 8, 0, y + 11, 14, y - 8], white, 2)
    if (g.locked(u)) {
      path('#111835ed', [-12, y - 11, 0, y - 15, 12, y - 11, 10, y + 5, 0, y + 14, -10, y + 5], white, 2)
      gem(0, y - 1, 5, white)
    }
    end()
  }
  function soldier(u) {
    const big = u.cannon,
      red = u.team === 1,
      c = palette[u.team],
      dark = red ? '#ad3850' : '#17748b'
    const a = u.face + TideView.yaw
    const side = Math.cos(a) < 0 ? -1 : 1
    at(0, -4 + Math.sin(g.time * 6 + u.id) * 1.6, 0, u.siege ? 1.38 : big ? 1.02 : 0.84)
    ctx.scale(side, 1)
    path(ink, [-23, -10, 26, -12, 13, 2, -12, 6, -21, 1], ink, 2)
    path(dark, [-21, -12, 28, -15, 11, -3, -14, 1], gold, 1.4)
    path(c, [-25, -18, -2, -10, -17, -5, -32, -10])
    path('#b2baca', [-22, -12, -7, -24, 12, -22, 21, -13, 5, -8], ink, 1.5)
    if (big) {
      at(-4, -21)
      oval(0, 0, 14, 13, dark, ink, 2)
      rect(0, -5, 29, 11, ink)
      rect(1, -3, 26, 4, '#8998a8')
      rect(19, -6, 6, 13, gold)
      rect(27, -4, 3, 8, c)
      crystal(-4, -2, 7, c)
      end()
    } else {
      path(dark, [-15, -20, -12, -31, 0, -38, 14, -32, 16, -17, 3, -11], ink, 2)
      path(c, red ? [-11, -33, -15, -47, 7, -35, 0, -27] : [-16, -32, 4, -41, 12, -32, -5, -27])
      path(ink, [-7, -25, 15, -28, 14, -19, 2, -16])
      path('#fffada', [-3, -24, 15, -25, 7, -21])
      at(9, -12, Math.sin(a) * 0.53)
      path(white, [0, -3, 19, -6, 31 + u.swing * 47, 0, 17, 3, 0, 2], ink, 1.3)
      end()
    }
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
  const suits = ['#15618c', '#9e333e', '#935532', '#562f85', '#136f57', '#3e2b69']
  const cloth = ['#0fbbce', '#ed5927', '#ed9a37', '#9560dc', '#55be5b', '#c82c68']
  function status(u) {
    if (u.shield > 0) {
      curve('#d0ffffaa', [-33, -62, -51, -17, -20, 2, 0, 3], 2)
      curve('#d0ffff99', [33, -62, 51, -17, 20, 2, 0, 3], 2)
    }
    if (u.stun > 0) for (let j = 0; j < 3; j++) gem(Math.cos(g.time * 9 + j * 2.1) * 16, -93, 4, gold)
  }
  function champion(u, rim) {
    if (u.kind === 0 && Lanling && Lanling.draw(ctx, Lanling.pose(u, g.time), 0.5, rim)) {
      status(u)
      return
    }
    const k = u.kind,
      heavy = k === 2,
      mage = k === 3,
      healer = k === 4,
      rogue = k === 5,
      archer = k === 1
    const c = Tide.heroes[k].color,
      dark = suits[k],
      silk = cloth[k],
      team = palette[u.team]
    const a = (u.wind > 0 || u.swing > 0 || u.casting > 0 ? u.aimFace : u.face) + TideView.yaw
    const side = Math.cos(a) < 0 ? -1 : 1,
      v = Math.sin(a),
      back = v < -0.64
    const stride = u.moving ? Math.sin(u.walk) : 0
    const lift = Math.abs(stride) * 3,
      breath = Math.sin(g.time * 3.9 + u.id)
    const wind = Math.max(0, u.wind) / (u.range > 135 ? 0.1 : 0.133)
    const swing = Math.max(0, u.swing) / 0.24,
      cast = Math.max(0, u.casting) / 0.36
    const reach = swing * 0.9 + Math.sin(pi * cast) * 1.16 - wind * 0.67
    const hurt = Math.max(0, u.hit) / 0.15
    const crouch = (rogue ? 9 : 0) + wind * 4 + (u.stun > 0 ? 6 : 0)
    const hip = -33 - lift + crouch,
      shoulder = hip - 21 + breath
    const flowing = (u.moving ? 9 : 0) + Math.sin(g.time * 6 + u.id) * 4 + cast * 12
    const jump = rogue && u.leap > 0 ? 20 * Math.sin((u.leap / 0.3) * pi) : 0
    at(0, -jump, 0, heavy ? 1.1 : healer ? 0.93 : 1)
    ctx.scale(side, 1)
    function limb(x, y, X, Y, r, color) {
      path(null, [x, y, X, Y], ink, r + 3)
      path(null, [x, y, X, Y], color, r)
      path(null, [x - 1, y - 1, X - 1, Y - 2], '#ffffff4a', r * 0.28)
    }
    // 分别求脚、膝、髋的摆动，抬起的一只脚不与地面一起滑动。
    for (const s of [-1, 1]) {
      const q = stride * s,
        foot = s * (rogue ? 14 : 10) + q * 12
      const y = s * 3 + v * q * 5 - Math.max(0, q) * 10
      const knee = foot * 0.65 + 6 + Math.max(0, q) * 6
      limb(s * 5, hip, knee, hip * 0.55, heavy ? 13 : 9, s < 0 ? ink : dark)
      limb(knee, hip * 0.55, foot, y - 4, heavy ? 12 : 8, '#233554')
      path(
        heavy ? gold : '#465372',
        [knee - 6, hip * 0.56, knee, hip * 0.56 - 4, knee + 6, hip * 0.56, foot + 4, y - 5, foot - 3, y - 4],
        ink,
        1.4,
      )
      path(gold, [
        knee - 6,
        hip * 0.56,
        knee + 5,
        hip * 0.56 - 1,
        knee + 4,
        hip * 0.56 + 3,
        knee - 5,
        hip * 0.56 + 4,
      ])
      path('#16223e', [foot - 5, y - 5, foot + 4, y - 7, foot + 12, y, foot - 5, y + 1], ink, 1.6)
    }
    const lean = side * Math.cos(u.recoil) * hurt * 6 + (rogue ? 7 : 0) + reach * 4 + stride * 2
    at(lean, shoulder - hurt * 4, reach * 0.12 - wind * 0.08 + hurt * 0.14)
    // 后侧披风和职业配件。
    const tail = heavy ? 26 : mage ? 48 : rogue ? 63 : 39
    path(
      grad(silk, dark, 0, 40),
      [-11, -5, -21, 8, -tail - flowing, rogue ? 9 : 37, -27, 32, -29, 41, -5, 29, 9, 17],
      ink,
      2,
    )
    path(c, [-11, 1, -20, 16, -tail - flowing, rogue ? 9 : 37, -24, 18])
    path(gold, [-13, 15, -33, 32, -22, 29, -29, 39, -14, 28])
    if (archer) {
      for (let j = 0; j < 3; j++) {
        at(-16 + j * 4, 6, -0.59 + j * 0.15)
        rect(-2, -27, 3, 45, gold)
        path('#ff7041', [-3, -21, -3, -35, 3, -29, 3, -15], ink, 1)
        end()
      }
    }
    if (rogue) path(silk, [-1, -4, -27, -6, -42, -15, -57 - flowing, -13, -40, -22, -23, -12], ink, 1.6)
    if (mage || healer) {
      path(dark, [-9, 9, -29, 46, -4, 38, 8, 46, 22, 36, 8, 10], ink, 2)
      path(healer ? '#e2f8b0' : '#d3b6fd', [-4, 11, -9, 35, 2, 30, 11, 40, 9, 12])
      path(silk, [-6, 12, -23, 39, -10, 33, 0, 18, 13, 35, 19, 32, 8, 11])
    }
    function blade(len) {
      path('#dffffd', [0, -4, len * 0.63, -7, len, -3, len * 0.74, 3, 0, 6], ink, 1.8)
      path(c, [1, 0, len - 1, -3, len * 0.7, 3, 3, 5])
      path(gold, [-6, -12, 1, -7, 6, -13, 3, 0, 6, 12, -6, 7], ink, 1)
      gem(0, 0, 4, dark)
    }
    const hand = 22 + reach * 14 - v * v * 6,
      hy = 9 + v * 13 - cast * 14 - stride * 3
    limb(5, 2, hand, hy, heavy ? 12 : 8, dark)
    if (rogue) {
      at(hand, hy, -0.72 + v * 0.55 + reach)
      blade(32)
      end()
    } else if (heavy) {
      at(hand + 7, hy, -0.28 + reach)
      rect(-3, -33, 6, 47, gold)
      path('#68768a', [-16, -39, 13, -41, 18, -28, 8, -21, -16, -25], ink, 2)
      gem(4, -31, 7, c)
      end()
    }
    // 胸甲、腰封、肩甲。
    const chest = heavy ? 19 : archer ? 10 : 13
    path(
      grad(silk, dark, -6, 19),
      [-chest, -5, 4, -8, chest, -3, chest - 4, 18, 12, 28, -3, 24, -18, 31, -10, 15],
      ink,
      2,
    )
    path(heavy ? '#fee59e' : '#c6dfe2', [-9, -4, 3, 1, chest, -5, 8, 7, 2, 12])
    path(gold, [-11, 14, 10, 16, 11, 20, -11, 18])
    path(team, [-9, -7, 13, -4, 9, 1, -8, -2], ink, 1.2)
    gem(3, 5, 5, c)
    if (heavy)
      for (const s of [-1, 1]) {
        at(s * 16, -2)
        ctx.scale(s, 1)
        path('#986336', [-5, 2, 0, -12, 20, -16, 15, -4, 22, 9, 9, 12], ink, 2)
        path(gold, [-4, 1, 1, -11, 21, -16, 11, -6, 17, 3])
        end()
      }
    // 面部随视向切换侧脸和背面，头饰保留选角立绘的配色。
    at(3 - v * v * 3, -15 + v * 2, stride * 0.075 + wind * 0.1)
    if (archer || k === 0 || healer) {
      path(dark, [-7, -7, -26, -17, -38 - flowing, 0, -25, 1, -34 - flowing, 14, -15, 7, 0, -2], ink, 1.5)
      path(silk, [-8, -10, -26, -19, -38 - flowing, 0, -25, -9, -19, -4])
    }
    oval(0, 0, 14, 15, dark, ink, 2)
    if (!back) {
      at(-v * v * 4, 0)
      path(archer ? '#ffb584' : '#ffdab4', [-6, -9, 12, -8, 15, 5, 8, 13, -2, 11, -8, 4], ink, 1.5)
      for (const x of [3, 12]) {
        oval(x, 3, 1.9, 3.6, ink)
        oval(x + 0.5, 2, 0.9, 1, white)
        path(null, [x - 3, -1, x + 1, 0], ink, 1.4)
      }
      if (heavy || rogue) path(ink, [-7, 3, 6, 8, 15, 5, 10, 14, -5, 12])
      end()
    }
    if (back) path(silk, [-13, -4, -11, 11, -4, 9, 1, 14, 5, 9, 13, 9, 12, -6])
    const fringe = heavy
      ? [-15, 7, -19, -14, 1, -21, 16, -13, 16, 0, 6, -4, -8, 0]
      : rogue
        ? [-16, 9, -17, -15, -22, -26, -3, -17, 9, -19, 19, -4, 11, -9, 4, -1, 3, -7, -7, 5]
        : [
            -14, 11, -21, -4, -13, -5, -19, -14, -7, -13, 0, -22, 13, -14, 18, -3, 9, -9, 3, -2, 2, -9, -8, 2,
            -9, -2,
          ]
    path(grad(c, dark, -19, 7), fringe, ink, 1.6)
    path('#fffe', [-13, -10, -4, -15, 0, -15, -6, -11, -6, -13])
    if (mage) {
      path(
        '#322351',
        [-29, -5, -15, -13, -8, -35, -26, -31, -16, -42, 2, -38, 14, -13, 29, -4, 8, -8, -8, -6],
        ink,
        2,
      )
      path(silk, [-16, -13, 0, -18, 14, -14, 16, -9, -3, -12])
      gem(4, -14, 6, gold)
      crystal(-25, -28, 3, c)
    } else if (healer) {
      for (const s of [-1, 1]) {
        at(s * 12, -8, s * 0.62)
        path('#95ef6e', [0, 9, -6, -11, 0, -22, 5, -9], ink, 1.4)
        for (let j = 0; j < 5; j++) {
          ctx.rotate(tau / 5)
          oval(0, 5, 3, 5, white)
        }
        oval(0, 0, 4, 4, '#ff9f39')
        end()
      }
    } else if (heavy) {
      path(gold, [-14, 3, -24, -20, -11, -10, 4, -14, 16, -5, 5, -6, -6, -3], ink, 1.3)
      gem(5, -9, 5, team)
    } else {
      path(rogue ? '#dc7faf' : gold, [-7, 4, -24, -13, -13, -9, -15, -17, -5, -7], ink, 1.2)
      if (archer) path('#ff9a42', [-11, -10, -19, -21, -18, -33, -10, -23, -6, -8], ink, 1)
    }
    end()
    // 前臂带动武器，挥击与蓄力使用不同曲线。
    const elbow = -16 + reach * 5,
      grip = archer ? 3 - wind * 13 : heavy ? 3 : 5 + reach * 12
    limb(-10, 1, elbow, 14 + stride * 4, heavy ? 14 : 9, dark)
    limb(elbow, 14 + stride * 4, grip, hy + 6, heavy ? 12 : 8, heavy ? '#aaa3a3' : '#486384')
    at(-12, 1)
    path(heavy ? gold : silk, [-11, 3, -7, -7, 5, -6, 11, 2, 0, 9], ink, 1.5)
    path(gold, [-10, 1, -7, -6, 6, -5, 0, -2])
    gem(-1, 2, 4, team)
    end()
    oval(grip, hy + 6, 6, 6, '#21324a', gold, 1)
    if (k === 0 || rogue) {
      at(grip + 4, hy + 6, (rogue ? 0.73 : -0.6) + v * 0.5 - wind * 1.1 + swing * 1.5 - cast)
      blade(rogue ? 36 : 56)
      end()
    } else if (archer) {
      at(hand + 2, hy, v * 0.52)
      path(null, [2, -39, grip - hand, 2, 2, 38], white, 1.3)
      path(gold, [0, -42, 17, -22, 13, 0, 17, 22, 0, 42, 6, 21, 0, 0, 7, -21], ink, 1.6)
      path('#fa5533', [1, -39, 13, -23, 9, -7, 7, -23])
      if (!swing) {
        rect(grip - hand, 0, hand - grip + 28, 2, c)
        gem(29, 0, 5, white)
      }
      end()
    } else if (heavy) {
      at(grip, hy + 6, -0.12 - reach * 0.14)
      path('#2b3b58', [-22, -17, 0, -24, 21, -17, 18, 7, 3, 28, -17, 10], gold, 3)
      path('#7c6553', [-20, -15, 1, -21, 3, 25, -16, 8])
      path(gold, [-19, -11, 0, -3, 18, -12, 5, 6, 3, 19, -4, 5])
      crystal(0, -1, 8, c)
      end()
    } else {
      at(grip + 7, hy + 6, 0.32 + v * 0.4 + swing * 0.8 - wind * 0.5)
      path(null, [0, 23, 0, -43], ink, 7)
      path(null, [0, 23, 0, -43], gold, 3.5)
      glow(0, -45, 27, c + '82')
      if (healer) {
        at(0, -46)
        for (let j = 0; j < 6; j++) {
          ctx.rotate(pi / 3)
          oval(0, 9, 5, 9, j % 2 ? white : '#8fee5c', dark, 1.5)
        }
        end()
      } else {
        path(gold, [0, -33, -13, -39, -15, -53, -5, -61, -8, -47, 5, -39, 14, -47, 10, -36], ink, 1.5)
      }
      crystal(1, -46, 8, c)
      end()
    }
    if (cast) {
      glow(hand, hy, 18 + cast * 21, c + 'c9')
      for (let i = 0; i < 3; i++) {
        const a = cast * 5 + (i * tau) / 3
        gem(hand + 19 * Math.sin(a), hy + 15 * Math.cos(a), 3, white)
      }
    }
    end()
    status(u)
    end()
  }
  return { champion, soldier, beast, building }
}
