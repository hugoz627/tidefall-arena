// 每个职业首次出现才读取索引。每页图只含一个动作和一个朝向，离线入口使用普通脚本和图片。
const tideAtlases = []
const Lanling = (() => {
  const skill = ['dash', 'spin', 'wave']
  const directory = (kind) => (kind ? 'art/crew/' + kind + '/' : 'art/lanling/')
  const indexes = []
  const pages = new Map()
  const queue = []
  const pending = new Set()
  const limit = (matchMedia('(pointer: coarse)').matches ? 28 : 48) * 1024 * 1024
  const stats = { bytes: 0, peak: 0, limit, loaded: 0, evicted: 0, waiting: 0, drawn: 0, failed: 0 }
  let active = 0
  function index(kind) {
    if (indexes[kind]) return indexes[kind]
    const script = document.createElement('script')
    script.src = directory(kind) + 'frames.js'
    indexes[kind] = new Promise((resolve, reject) => {
      script.onerror = reject
      script.onload = () => {
        if (!kind) tideAtlases[0] = lanlingAtlas
        resolve(tideAtlases[kind])
      }
    })
    document.head.append(script)
    return indexes[kind]
  }
  // 限制同时读取的页数和持有的 RGBA 估算量，不强制预解码整页。浏览器自身缓存与合成纹理另计。
  function pump() {
    while (active < 3 && queue.length) {
      active++
      const { key, item, resolve } = queue.shift()
      const img = new Image()
      new Promise((loaded, failed) => {
        img.onload = loaded
        img.onerror = failed
        img.src = key
      })
        .then(() => {
          const bytes = img.naturalWidth * img.naturalHeight * 4
          for (const [url, page] of pages) {
            if (stats.bytes + bytes <= limit) break
            if (!page.image) continue
            page.image.removeAttribute('src')
            pages.delete(url)
            stats.bytes -= page.bytes
            stats.evicted++
          }
          item.image = img
          item.bytes = bytes
          stats.bytes += bytes
          stats.peak = Math.max(stats.peak, stats.bytes)
          stats.loaded++
        })
        .catch(() => {
          stats.failed++
          console.warn('Sprite load failed', key)
        })
        .finally(() => {
          img.onload = img.onerror = null
          active--
          pending.delete(item.done)
          resolve()
          pump()
        })
    }
  }
  function page(kind, direction, clip) {
    const key = directory(kind) + clip + '-' + direction + '.webp'
    let item = pages.get(key)
    if (item) {
      pages.delete(key)
      pages.set(key, item)
    } else {
      item = {}
      item.done = new Promise((resolve) => queue.push({ key, item, resolve }))
      pages.set(key, item)
      pending.add(item.done)
      pump()
    }
    return item
  }
  function prepare(kind, direction, clips) {
    return Promise.all([index(kind), ...clips.map((clip) => page(kind, direction, clip).done)])
  }
  async function settle() {
    await Promise.all(indexes)
    while (pending.size) await Promise.all(pending)
  }
  // 选角只读立绘、小像和常驻站姿，进场后再读实际出现角色的动作。
  const stills = Array.from({ length: 6 }, (_, kind) => {
    const img = new Image()
    img.src = 'art/crew/stand-' + kind + '.webp'
    return img
  })
  function standby(ctx, kind, left = false) {
    const img = stills[kind]
    if (!img?.naturalWidth) return false
    ctx.drawImage(img, left ? 400 : 0, 0, 400, 300, -100, -115, 200, 150)
    return true
  }
  const ready =
    location.hash === '#lanling' || document.querySelector('#turntable')
      ? prepare(0, 3, ['idle'])
      : Promise.all(stills.map((img) => img.decode()))
  ready.catch(() => console.warn('Sprite index unavailable'))
  const widthRatio = [1, 0.95, 1.37, 0.91, 0.94, 1.035]
  const depthRatio = [1, 0.95, 1.22, 0.92, 0.94, 0.96]

  // 同一逻辑步可被画多次（包括冲刺残影）。只在跨步时更新朝向和步相。
  const tracks = new WeakMap()
  const heading = (angle) => (Math.round(((Math.PI / 2 - angle - TideView.yaw) * 8) / Math.PI) + 32) % 16
  const turn = (from, to, limit) =>
    (from + Math.max(-limit, Math.min(limit, ((to - from + 24) % 16) - 8)) + 16) % 16
  function pose(u, time) {
    const step = (seconds) => Math.round(seconds * 30)
    const kind = u.kind || 0
    const tick = step(time)
    const last = tracks.get(u)
    const elapsed = last ? tick - last.tick : Infinity
    const delta = last ? Math.hypot(u.x - last.x, u.y - last.y) : 0
    const resume = elapsed > 4 || (elapsed === 0 && last.resumed)
    const distance = resume ? 0 : elapsed === 0 ? last.distance : delta
    const moving = u.moving && distance > 0.01 && distance <= 16 * Math.max(1, elapsed) && elapsed <= 4
    const gait = u.slow > 0 ? 'walk' : 'run'
    const stride = depthRatio[kind] * (gait === 'walk' ? 84 : 42 / 0.36)
    const phase =
      ((resume ? ((u.walk || 0) * 14) / stride : last.phase) + (moving && elapsed ? distance / stride : 0)) %
      1
    const travel = moving ? (elapsed ? Math.atan2(u.y - last.y, u.x - last.x) : last.travel) : u.face
    const foot = heading(travel)
    const aiming = u.pending || u.swing > 0 || u.casting > 0
    const goal = aiming ? heading(u.aimFace) : foot
    // 预取下一次出手方向，防止人物转向途中刚好错过释放帧。
    if (u.pending && goal !== last?.direction) page(kind, goal, !kind && moving ? 'strideCut' : 'cut')
    const direction =
      !last || u.casting > 0 || u.swing >= 0.239 ? goal : turn(last.direction, goal, 2 * elapsed)
    const legs = !last || !moving ? direction : turn(last.legs, foot, 2 * elapsed)
    tracks.set(u, { x: u.x, y: u.y, distance, tick, direction, legs, phase, travel, resumed: resume })

    let clip, frame
    // 远程 0.1 秒前摇减去三步后可能残留极小正值，以模拟中的待发目标为准。
    if (u.pending) {
      clip = 'cut'
      frame = u.range > 135 ? 1 + step(0.1 - u.wind) : step(0.133 - u.wind)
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
    const result = { kind, clip, frame, direction }
    if (!moving) return result
    const footFrame = Math.round(phase * 20) % 20
    const rect = tideAtlases[kind]?.frames[legs][gait][footFrame]
    // 用地面投影补偿帧量化与 16 向误差。腾空时逐步释放修正量，急转时重新落脚。
    const support = gait === 'walk' ? 0.5 : 0.36
    const t = phase % 0.5
    const drift = (Math.round(phase * 20) / 20 - phase) * stride
    const a = travel + TideView.yaw
    const z = 21 * depthRatio[kind] - Math.min(t, support) * stride
    const x = (phase < 0.5 ? -4.8 : 4.8) * widthRatio[kind]
    const dx = z * Math.cos(a) + x * Math.sin(a)
    const dy = (z * Math.sin(a) - x * Math.cos(a)) * TideView.pitch
    const anchor =
      !!rect && legs === foot && t <= support && Math.floor(footFrame / 10) === Math.floor(phase * 2)
    const shiftX = anchor ? dx - rect[14] / 200 : drift * Math.cos(a)
    const shiftY = anchor ? dy - rect[15] / 200 : drift * Math.sin(a) * TideView.pitch
    result.lower = { clip: gait, frame: footFrame, direction: legs, shiftX, shiftY, anchor, phase }
    return result
  }

  const outlines = new WeakMap()
  function draw(ctx, pose, scale = 0.5, rim) {
    const { frame, direction, kind = 0 } = pose
    const clip = !kind && pose.lower && pose.clip === 'cut' ? 'strideCut' : pose.clip
    const leg = pose.lower || (clip === 'strideCut' ? { clip: 'run', frame, direction } : pose)
    const atlas = tideAtlases[kind]
    const top = page(kind, direction, clip).image
    const bottom =
      clip === leg.clip && direction === leg.direction ? top : page(kind, leg.direction, leg.clip).image
    if (!atlas || !top || !bottom) return false
    const upper = atlas.frames[direction][clip][frame]
    const lower = atlas.frames[leg.direction][leg.clip][leg.frame]
    const ratio = scale / atlas.density
    const x = leg.shiftX || 0,
      y = leg.shiftY || 0
    function part(image, rect, i, dx, dy) {
      const [sx, sy, w, h, px, py] = rect.slice(i, i + 6)
      ctx.drawImage(image, sx, sy, w, h, x + dx - px * ratio, y + dy - py * ratio, w * ratio, h * ratio)
    }
    const pivot = clip === 'strideCut' ? 6 : 12
    const dx = ((lower[12] - upper[pivot]) * scale) / 100
    const dy = ((lower[13] - upper[pivot + 1]) * scale) / 100
    // 先画两层外缘，再覆盖彩色像素，避免腰线露出描边。轮廓在离线阶段已经简化。
    if (rim) {
      function stroke(rect, i, px, py) {
        if (!outlines.has(rect))
          outlines.set(
            rect,
            rect.slice(rect.length === 11 ? 10 : 16).map((s) => new Path2D(s)),
          )
        ctx.save()
        ctx.translate(x + px - rect[i + 4] * ratio, y + py - rect[i + 5] * ratio)
        ctx.scale(ratio, ratio)
        ctx.strokeStyle = rim
        ctx.lineWidth = (rim === '#ffe578' ? 3.7 : 2.45) / ratio
        ctx.stroke(outlines.get(rect)[i / 6])
        ctx.restore()
      }
      stroke(lower, 6, 0, 0)
      stroke(upper, 0, dx, dy)
    }
    part(bottom, lower, 6, 0, 0)
    part(top, upper, 0, dx, dy)
    return true
  }
  const previous = new WeakMap()
  function paint(ctx, u, time, rim) {
    const current = pose(u, time)
    if (!indexes[u.kind]) index(u.kind).catch(() => console.warn('Sprite index unavailable'))
    if (draw(ctx, current, 0.5, rim)) {
      previous.set(u, current)
      stats.drawn++
      return true
    }
    // 只记上次姿态，不另存纹理引用。加载新方向时保持上帧，首次出场可用待机页过渡。
    stats.waiting++
    const last = previous.get(u)
    if (last && draw(ctx, last, 0.5, rim)) return true
    return standby(ctx, u.kind, Math.cos(u.face + TideView.yaw) < 0)
  }
  function preview(kind, slot, angle) {
    page(kind, heading(angle), skill[slot])
  }
  return { preview, pose, draw, paint, standby, prepare, settle, ready, stats }
})()
