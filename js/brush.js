// 地面基向量与镜头解耦，建筑高度、人物骨骼使用竖直屏幕坐标。
const TideView = (() => {
  const yaw = -0.13,
    cos = Math.cos(yaw),
    sin = Math.sin(yaw),
    pitch = 0.61
  function project(x, y) {
    return { x: x * cos - y * sin, y: pitch * (y * cos + x * sin) }
  }
  function inverse(x, y) {
    return { x: x * cos + (y / pitch) * sin, y: (y / pitch) * cos - x * sin }
  }
  function ground(ctx) {
    ctx.transform(cos, pitch * sin, -sin, pitch * cos, 0, 0)
  }
  return { project, inverse, ground, yaw, pitch }
})()

function brushes(ctx) {
  const pi = Math.PI,
    tau = 2 * pi,
    ink = '#0a1931',
    gold = '#f2bb63',
    white = '#fff3c4'
  const palette = ['#40f5e5', '#ff5976', '#ffc455']
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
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
  function curve(c, data, l = 1) {
    ctx.beginPath()
    ctx.moveTo(data[0], data[1])
    ctx.bezierCurveTo(...data.slice(2))
    fill(null, c, l)
  }
  function gem(x, y, r, c) {
    path(c, [x - r, y, x, y - r, x + r, y, x, y + r], ink, 1)
    path('#fff9', [x - r, y, x, y - r, x + r, y, x, y - 1])
  }
  return {
    ctx,
    pi,
    tau,
    ink,
    gold,
    white,
    palette,
    fill,
    oval,
    path,
    rect,
    grad,
    glow,
    at,
    end,
    crystal,
    ring,
    curve,
    gem,
  }
}
