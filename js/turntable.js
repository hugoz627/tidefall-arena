// 独立看样页和实战共用同一组位图，预览不启动战斗模拟。
const canvas = document.querySelector('#turntable')
const ctx = canvas.getContext('2d')
const output = document.querySelector('output')
const controls = document.querySelector('#clips')
const playback = document.querySelector('#playback')
const all = document.querySelector('#all')
const names = {
  idle: '待机',
  walk: '走步',
  run: '奔跑',
  cut: '普攻',
  strideCut: '走砍',
  dash: '掠潮',
  spin: '回澜',
  wave: '沧海决',
  hurt: '受击',
}
const sequence = [
  ['idle', 0, 2],
  ['idle', 1, 3],
  ['walk', 3, 2.43],
  ['run', 4, 2.65],
  ['run', 6, 1.33],
  ['cut', 3, 1.6],
  ['strideCut', 4, 1.6],
  ['dash', 4, 1.8],
  ['spin', 1, 1.8],
  ['wave', 3, 1.8],
  ['hurt', 1, 1.4],
  ['idle', 1, 1.5],
]
const stills = stillPivots.map((_, i) => {
  const img = new Image()
  img.src = 'art/lanling/still-' + i + '.webp'
  return img
})
let clip = 'idle',
  direction = 1,
  frame = 0,
  paused = true,
  detail = true
let start = performance.now(),
  reel = null,
  drag
const length = () => lanlingAtlas.frames[direction][clip].length
const fps = () => ({ idle: 8, walk: (20 * 176 * 0.59) / 84, run: (20 * 176) / 116.667 })[clip] || 30
function show() {
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.translate(640, 604)
  ctx.save()
  ctx.scale(1, 0.24)
  const shade = ctx.createRadialGradient(0, 0, 10, 0, 0, 170)
  shade.addColorStop(0, '#0a1126ad')
  shade.addColorStop(1, '#0a112600')
  ctx.fillStyle = shade
  ctx.fillRect(-175, -175, 350, 350)
  ctx.restore()
  // 预留大招举剑的高度，手机窄屏按可见范围限制剑尖。
  const scale = Math.min(
    innerWidth <= 680 && clip !== 'idle' ? 2.18 : 3.04,
    { wave: 2, cut: 2.37, strideCut: 2.37 }[clip] || 3.04,
  )
  if (detail) {
    const [px, py] = stillPivots[direction]
    ctx.scale(scale / 4, scale / 4)
    ctx.drawImage(stills[direction], -px, -py)
    output.textContent = '高清定帧　' + direction * 22.5 + '°'
  } else {
    if (!Lanling.draw(ctx, { clip, frame, direction }, scale)) {
      const request = [clip, frame, direction].join()
      Lanling.prepare(0, direction, clip === 'strideCut' ? [clip, 'run'] : [clip]).then(() => {
        if (request === [clip, frame, direction].join() && !detail && paused && !Lanling.stats.failed) show()
      })
    }
    output.textContent = names[clip] + '　' + direction * 22.5 + '°　' + (frame + 1) + ' / ' + length()
  }
  for (const button of controls.children)
    button.setAttribute('aria-pressed', button.value === (detail ? 'detail' : clip))
  playback.textContent = paused ? '播放' : '暂停'
  all.setAttribute('aria-pressed', reel !== null)
}
function animate(now) {
  if (!paused) {
    if (reel !== null) {
      while (now - start >= sequence[reel][2] * 1000) {
        start += sequence[reel][2] * 1000
        reel = (reel + 1) % sequence.length
      }
      const [action, facing, duration] = sequence[reel]
      const age = Math.max(0, now - start) / 1000
      clip = action
      direction = reel === 1 ? (1 + Math.floor((age * 16) / duration)) % 16 : facing
    }
    // 攻击和受击之间保留收势停留时间，单个动作始终按战斗帧率演示。
    const time = Math.max(0, now - start) / 1000
    const single = !['idle', 'walk', 'run'].includes(clip)
    const elapsed = single ? time % (clip === 'hurt' ? 0.7 : clip === 'cut' ? 0.8 : 0.9) : time
    frame = Math.floor(elapsed * fps())
    frame = single ? Math.min(frame, length() - 1) : frame % length()
    show()
  }
  requestAnimationFrame(animate)
}
function rotate(index) {
  reel = null
  direction = ((index % 16) + 16) % 16
  show()
}
Promise.all([Lanling.ready, ...stills.map((img) => img.decode())])
  .then(() => {
    document.querySelector('#detail').onclick = () => {
      clip = 'idle'
      frame = 0
      paused = detail = true
      reel = null
      show()
    }
    for (const [key, label] of Object.entries(names)) {
      const button = document.createElement('button')
      button.textContent = label
      button.value = key
      button.onclick = () => {
        detail = false
        clip = key
        frame = 0
        start = performance.now()
        paused = false
        reel = null
      }
      controls.append(button)
    }
    playback.onclick = () => {
      detail = false
      if (paused) start = performance.now() - (frame * 1000) / fps()
      paused = !paused
      reel = null
      show()
    }
    document.querySelector('#step').onclick = () => {
      detail = false
      paused = true
      reel = null
      frame = (frame + 1) % length()
      show()
    }
    all.onclick = () => {
      detail = false
      start = performance.now()
      paused = false
      reel = 0
    }
    document.querySelector('#left').onclick = () => rotate(direction - 1)
    document.querySelector('#right').onclick = () => rotate(direction + 1)
    canvas.onpointerdown = (event) => {
      drag = { x: event.clientX, direction }
      canvas.setPointerCapture(event.pointerId)
    }
    canvas.onpointermove = (event) => {
      if (drag) rotate(drag.direction + Math.round((event.clientX - drag.x) / 32))
    }
    canvas.onlostpointercapture = () => {
      drag = null
    }
    window.onkeydown = (event) => {
      if (event.key === 'ArrowRight') rotate(direction + 1)
      if (event.key === 'ArrowLeft') rotate(direction - 1)
      if (event.code === 'Space') {
        event.preventDefault()
        playback.click()
      }
    }
    window.addEventListener('resize', show)
    show()
    requestAnimationFrame(animate)
  })
  .catch(() => {
    output.textContent = '未能读取 art/lanling 图集'
  })
