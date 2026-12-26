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

  // 帧号跟随战斗时钟。打断前摇、技能接普攻时，直接显示当前有效动作。
  function pose(u, time) {
    const step = (seconds) => Math.round(seconds * 30)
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
    } else if (u.moving) {
      // 脚底前后相距 84 厘米，支撑相分别占步态周期的 50% 和 36%。
      const walk = u.slow > 0
      clip = walk ? 'walk' : 'run'
      frame = Math.floor((u.walk * 14 * 20) / (walk ? 84 : 116.667)) % 20
    } else {
      clip = 'idle'
      frame = Math.floor(time * 8 + u.id) % 16
    }
    const aiming = u.wind > 0 || u.swing > 0 || u.casting > 0
    const angle = (aiming ? u.aimFace : u.face) + TideView.yaw
    const direction = (Math.round(((Math.PI / 2 - angle) * 8) / Math.PI) + 16) % 16
    return { clip, frame, direction }
  }

  function draw(ctx, { clip, frame, direction }, scale = 0.5) {
    const img = sheets[direction]?.[clip]
    if (!img?.complete || !img.naturalWidth) return false
    const frames = lanlingAtlas.frames[direction][clip]
    const [x, y, w, h, px, py] = frames[Math.min(frame, frames.length - 1)]
    const ratio = scale / lanlingAtlas.density
    ctx.drawImage(img, x, y, w, h, -px * ratio, -py * ratio, w * ratio, h * ratio)
    return true
  }
  return { pose, draw, ready }
})()
