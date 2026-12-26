// 只在本地样板入口加载图集。原版与缺少图集时仍可使用旧版画笔。
const Lanling = (() => {
  if (location.hash !== '#lanling' && !document.querySelector('#turntable')) return null

  const sheets = []
  const skill = ['dash', 'spin', 'wave']
  const ready = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'art/lanling/frames.js'
    script.onerror = reject
    script.onload = () => {
      const loads = []
      for (const [direction, clips] of lanlingAtlas.frames.entries()) {
        sheets[direction] = {}
        for (const clip of Object.keys(clips)) {
          const img = new Image()
          sheets[direction][clip] = img
          // 仅预取压缩图，按动作解码，避免强制展开全部朝向。
          loads.push(
            new Promise((loaded, failed) => {
              img.onload = loaded
              img.onerror = failed
              img.src = 'art/lanling/' + clip + '-' + direction + '.webp'
            }),
          )
        }
      }
      Promise.all(loads).then(resolve, reject)
    }
    document.head.append(script)
  })
  ready
    .then(() => {
      if (typeof select === 'function' && !game) select()
    })
    .catch(() => console.warn('Lanling atlas unavailable'))

  // 同一逻辑步可被画多次（包括冲刺残影）。只在跨步时更新朝向和步相。
  const tracks = new WeakMap()
  const heading = (angle) => (Math.round(((Math.PI / 2 - angle - TideView.yaw) * 8) / Math.PI) + 32) % 16
  const turn = (from, to, limit) => (from + Math.max(-limit, Math.min(limit, ((to - from + 24) % 16) - 8)) + 16) % 16
  function pose(u, time) {
    const step = (seconds) => Math.round(seconds * 30)
    const tick = step(time)
    const last = tracks.get(u)
    const elapsed = last ? tick - last.tick : Infinity
    const delta = last ? Math.hypot(u.x - last.x, u.y - last.y) : 0
    const resume = elapsed > 4 || (elapsed === 0 && last.resumed)
    const distance = resume ? 0 : elapsed === 0 ? last.distance : delta
    const moving = u.moving && distance > 0.01 && distance <= 16 * Math.max(1, elapsed) && elapsed <= 4
    const gait = u.slow > 0 ? 'walk' : 'run'
    const stride = gait === 'walk' ? 84 : 42 / 0.36
    const phase = ((resume ? (u.walk || 0) * 14 / stride : last.phase) + (moving && elapsed ? distance / stride : 0)) % 1
    const travel = moving ? (elapsed ? Math.atan2(u.y - last.y, u.x - last.x) : last.travel) : u.face
    const foot = heading(travel)
    const aiming = u.wind > 0 || u.swing > 0 || u.casting > 0
    const goal = aiming ? heading(u.aimFace) : foot
    const direction = !last || u.casting > 0 || u.swing >= 0.239 ? goal : turn(last.direction, goal, 2 * elapsed)
    const legs = !last || !moving ? direction : turn(last.legs, foot, 2 * elapsed)
    tracks.set(u, { x: u.x, y: u.y, distance, tick, direction, legs, phase, travel, resumed: resume })

    let clip, frame
    if (u.wind > 0) {
      clip = 'cut'
      frame = step(0.133 - u.wind)
    } else if (u.swing > 0) {
      clip = 'cut'
      frame = 4 + step(0.24 - u.swing)
    } else if (u.casting > 0) {
      clip = skill[u.castSlot]
      frame = step(0.36 - u.casting)
    } else if (u.hit > 0 || u.stun > 0) {
      clip = 'hurt'
      frame = u.hit > 0 ? step(0.15 - u.hit) : 2
    } else if (moving || (u.moving && resume)) {
      clip = gait
      frame = Math.round(phase * 20) % 20
    } else {
      clip = 'idle'
      frame = Math.floor(time * 8 + u.id) % 16
    }
    const result = { clip, frame, direction }
    if (!moving) return result
    const footFrame = Math.round(phase * 20) % 20
    const rect = lanlingAtlas.frames[legs][gait][footFrame]
    // 用地面投影补偿帧量化与 16 向误差。腾空时逐步释放修正量，急转时重新落脚。
    const support = gait === 'walk' ? 0.5 : 0.36
    const t = phase % 0.5
    const drift = (Math.round(phase * 20) / 20 - phase) * stride
    const a = travel + TideView.yaw
    const z = 21 - Math.min(t, support) * stride, x = phase < 0.5 ? -4.8 : 4.8
    const dx = z * Math.cos(a) + x * Math.sin(a)
    const dy = (z * Math.sin(a) - x * Math.cos(a)) * TideView.pitch
    const anchor = legs === foot && t <= support && Math.floor(footFrame / 10) === Math.floor(phase * 2)
    const shiftX = anchor ? dx - rect[14] / 200 : drift * Math.cos(a)
    const shiftY = anchor ? dy - rect[15] / 200 : drift * Math.sin(a) * TideView.pitch
    result.lower = { clip: gait, frame: footFrame, direction: legs, shiftX, shiftY, anchor, phase }
    return result
  }

  const outlines = new WeakMap()
  function draw(ctx, pose, scale = 0.5, rim) {
    const { frame, direction } = pose
    const clip = pose.lower && pose.clip === 'cut' ? 'strideCut' : pose.clip
    const leg = pose.lower || (clip === 'strideCut' ? { clip: 'run', frame, direction } : pose)
    const top = sheets[direction]?.[clip], bottom = sheets[leg.direction]?.[leg.clip]
    if (!top?.naturalWidth || !bottom?.naturalWidth) return false
    const upper = lanlingAtlas.frames[direction][clip][frame]
    const lower = lanlingAtlas.frames[leg.direction][leg.clip][leg.frame]
    const ratio = scale / lanlingAtlas.density
    const x = leg.shiftX || 0, y = leg.shiftY || 0
    function part(image, rect, i, dx, dy) {
      const [sx, sy, w, h, px, py] = rect.slice(i, i + 6)
      ctx.drawImage(image, sx, sy, w, h, x + dx - px * ratio, y + dy - py * ratio, w * ratio, h * ratio)
    }
    const pivot = clip === 'strideCut' ? 6 : 12
    const dx = (lower[12] - upper[pivot]) * scale / 100
    const dy = (lower[13] - upper[pivot + 1]) * scale / 100
    // 先画两层外缘，再覆盖彩色像素，避免腰线露出描边。轮廓在离线阶段已经简化。
    if (rim) {
      function stroke(rect, i, px, py) {
        if (!outlines.has(rect)) outlines.set(rect, rect.slice(rect.length === 11 ? 10 : 16).map(s => new Path2D(s)))
        ctx.save()
        ctx.translate(x + px - rect[i+4] * ratio, y + py - rect[i+5] * ratio)
        ctx.scale(ratio, ratio)
        ctx.strokeStyle = rim
        ctx.lineWidth = (rim === '#ffe578' ? 3.7 : 2.45) / ratio
        ctx.stroke(outlines.get(rect)[i/6])
        ctx.restore()
      }
      stroke(lower, 6, 0, 0)
      stroke(upper, 0, dx, dy)
    }
    part(bottom, lower, 6, 0, 0)
    part(top, upper, 0, dx, dy)
    return true
  }
  return { pose, draw, ready }
})()
