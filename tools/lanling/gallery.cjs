// 用正式角色网格重烘选角近景、同尺度合照和多角度动作稿，不读取任何外部美术资产。
const { mkdirSync, mkdtempSync, rmSync } = require('node:fs')
const { resolve } = require('node:path')
const { tmpdir } = require('node:os')
const { execFile } = require('node:child_process')
const run = require('node:util').promisify(execFile)
const sharp = require('sharp')
const bake = process.env.BAKER || '/tmp/tide-bake'
const media = resolve(process.argv[2] || 'test-results/gallery')
const dest = resolve(__dirname, '../../art/crew')
const temp = mkdtempSync(resolve(tmpdir(), 'tidefall-'))
const names = ['澜翎', '炽羽', '礁魁', '弥星', '森铃', '夜枭']
const colors = ['#6fffe9', '#ffa869', '#ffd088', '#d8adff', '#b4ed90', '#fe80ad']
for (const d of [dest, media]) mkdirSync(d, { recursive: true })
async function model(k, clip, frame, angle, scale, tilt = 0.115) {
  const input = resolve(temp, [k, clip, frame, angle, scale, tilt].join('-') + '.webp')
  const { stdout } = await run(bake, [input, clip, frame, angle, scale, tilt].map(String), {
    env: { ...process.env, TIDE_HERO: String(k) },
  })
  const [px, py, x, y] = stdout.trim().split('pivot ')[1].split(' ').map(Number)
  return { input, x, y, foot: (cx, cy) => ({ input, left: Math.round(cx - px), top: Math.round(cy - py) }) }
}
const svg = (w, h, body) =>
  Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`)
const blank = (width, height) => sharp({ create: { width, height, channels: 4, background: '#00000000' } })
async function portrait(k) {
  const { input, x, y } = await model(k, 'idle', 0.07, [19, 18, -15, 15, 18, -13][k], 7, 0.055)
  const face = await blank(2000, 2600)
    .composite([{ input, left: 1000 - x, top: 760 - y }])
    .png()
    .toBuffer()
  const left = await model(k, 'idle', 0, -62, 1, 0.323)
  const right = await model(k, 'idle', 0, 62, 1, 0.323)
  await blank(800, 300)
    .composite([right.foot(200, 230), left.foot(600, 230)])
    .webp({ quality: 87 })
    .toFile(resolve(dest, 'stand-' + k + '.webp'))
  for (const [part, size, top, width] of [
    ['face', 382, 601, 192],
    ['portrait', 812, k === 3 ? 534 : 507, 840],
  ]) {
    await sharp(face)
      .extract({ left: 1000 - size / 2, top, width: size, height: size })
      .resize(width, width)
      .webp({ quality: 94 })
      .toFile(resolve(dest, part + '-' + k + '.webp'))
  }
}
function board(width, height, roles) {
  let body = `<defs><radialGradient id="bg" cx=".5" cy=".34" r=".74">
    <stop stop-color="#3b586a"/><stop offset="1" stop-color="#0b162a"/></radialGradient>
    <radialGradient id="shade"><stop stop-color="#051225" stop-opacity=".8"/><stop offset="1" stop-color="#041526" stop-opacity="0"/></radialGradient>
    </defs><rect width="100%" height="100%" fill="url(#bg)"/>`
  const layers = []
  for (const { layer, k, x, y, title } of roles) {
    body += `<ellipse cx="${x}" cy="${y}" rx="208" ry="29" fill="url(#shade)"/>
      <path d="M${x - 112} ${y + 65}h224" stroke="${colors[k]}" stroke-width="2" opacity=".6"/>
      <text x="${x}" y="${y + 119}" font-family="PingFang SC, sans-serif" fill="${colors[k]}" font-size="36" letter-spacing="5" text-anchor="middle">${title}</text>`
    layers.push(layer.foot(x, y))
  }
  return sharp(svg(width, height, body)).composite(layers)
}
async function produce() {
  const group = []
  for (let k = 0; k < 6; k++) {
    await portrait(k)
    if (process.argv[3] === 'portraits') continue
    const layer = await model(k, 'idle', 0, [12, 25, 7, 10, 14, -12][k], 3.75)
    group.push({ k, x: [369, 979, 1646, 2394, 2978, 3630][k], y: 875, layer, title: names[k] })
    const poses = [
      ['idle', 0, 0, '正面'],
      ['idle', 0, 89, '侧面'],
      ['idle', 0, 185, '背面'],
      ['run', 0.19, 58, '奔跑'],
      ['cut', 4 / 11, 69, '出手'],
      ['dash', 0.06, 29, '一技能'],
      ['spin', 0.23, 5, '二技能'],
      ['wave', 0.32, -28, '终极技'],
      ['hurt', 0.25, 33, '受击'],
    ]
    const rows = []
    for (let i = 0; i < poses.length; i++) {
      const [clip, t, angle, title] = poses[i]
      rows.push({
        layer: await model(k, clip, t, angle, i < 3 ? 3.8 : 3.1),
        k,
        x: 527 + 1055 * (i % 3),
        y: 874 + 1050 * Math.floor(i / 3),
        title,
      })
    }
    await board(3165, 3150, rows)
      .png()
      .toFile(resolve(media, k + '-' + names[k] + '.png'))
  }
  if (group.length) await board(4080, 1060, group).png().toFile(resolve(media, 'six.png'))
}
produce().finally(() => rmSync(temp, { recursive: true, force: true }))
