// 本地高分辨率出图，与游戏图集共用造型、动作和摄影机。只在开发机运行。
const fs = require('node:fs')
const path = require('node:path')
const { promisify } = require('node:util')
const { execFile } = require('node:child_process')
const sharp = require('sharp')
const run = promisify(execFile)
const bake = process.env.BAKER || '/tmp/lanling-bake'
const target = path.resolve(process.argv[2])
const work = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'lanling-'))
fs.mkdirSync(target, { recursive: true })

async function pose(name, t, angle, density, tilt = 0.323) {
  const input = path.join(work, [name, t, angle, density, tilt].join('-') + '.webp')
  const { stdout } = await run(bake, [input, name, t, angle, density, tilt].map(String))
  const [px, py] = stdout.trim().split('pivot ')[1].split(' ').map(Number)
  return (x, y) => ({ input, left: x - px, top: y - py })
}
async function group(count, max, fn) {
  let i = 0
  await Promise.all(
    Array.from({ length: max }, async () => {
      while (i < count) await fn(i++)
    }),
  )
}
function ground(width, height, feet) {
  const shadow = feet
    .map(
      ([x, y, r]) =>
        '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + r * 0.17 + '" fill="url(#shadow)"/>',
    )
    .join('')
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <radialGradient id="sky" cx=".5" cy=".4" r=".7">
        <stop stop-color="#516677"/><stop offset="1" stop-color="#1b293b"/>
      </radialGradient>
      <radialGradient id="shadow">
        <stop stop-color="#06101a" stop-opacity=".8"/><stop offset="1" stop-color="#0d1821" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#sky)"/>${shadow}
  </svg>`)
}
async function still() {
  const feet = [
    [807, 1230, 413],
    [1595, 1230, 470],
    [2676, 1230, 435],
  ]
  const front = await pose('idle', 0, 0, 6, 0.106)
  const side = await pose('idle', 0, 90, 6, 0.106)
  const rear = await pose('idle', 0, 180, 6, 0.106)
  await sharp(ground(3490, 1390, feet))
    .composite([front(807, 1230), side(1595, 1230), rear(2676, 1230)])
    .png()
    .toFile(path.join(target, 'views.png'))
  // 近看用同一待机首帧重烘，单独留在看样页，不计入对局开销。
  const views = []
  await group(16, 3, async (i) => {
    const layer = (await pose('idle', 0, i * 22.5, 4))(0, 0)
    fs.copyFileSync(layer.input, path.resolve(__dirname, '../../art/lanling/still-' + i + '.webp'))
    views[i] = [-layer.left, -layer.top]
  })
  fs.writeFileSync(
    path.resolve(__dirname, '../../art/lanling/still.js'),
    '// 近看帧脚底坐标，每厘米四像素。\nconst stillPivots = ' + JSON.stringify(views) + '\n',
  )
}
async function movie() {
  const backdrop = ground(1920, 1080, [[960, 921, 325]])
  const shots = []
  let scale = 3.61
  const add = (clip, direction, frame) => shots.push([clip, direction, frame, scale])
  function idle(duration, facing) {
    for (let i = 0; i < duration; i++) add('idle', facing, (Math.floor((i * 8) / 30) % 16) / 16)
  }
  idle(60, 1)
  for (let i = 0; i < 96; i++) add('idle', (1 + Math.floor(i / 6)) % 16, (Math.floor((i * 8) / 30) % 16) / 16)
  for (let i = 0; i < 73; i++) add('walk', 3, (Math.floor(((i / 30) * 176 * 0.59 * 20) / 84) % 20) / 20)
  for (let i = 0; i < 120; i++)
    add('run', i < 80 ? 4 : 6, (Math.floor(((i / 30) * 176 * 20) / 116.667) % 20) / 20)
  for (const [clip, count, dirs] of [
    ['cut', 12, [3, 1, 4]],
    ['dash', 11, [3, 4]],
    ['spin', 11, [2, 4]],
    ['wave', 11, [4, 2]],
    ['hurt', 5, [1, 3]],
  ]) {
    scale = clip === 'wave' ? 3.03 : 3.61
    for (const dir of dirs) {
      idle(6, dir)
      for (let i = 0; i < count; i++) add(clip, dir, i / (count - 1))
      idle(12, dir)
    }
  }
  idle(30, 1)
  const unique = [...new Map(shots.map((s) => [s.join(), s])).values()]
  const files = new Map()
  await group(unique.length, 6, async (i) => {
    const [clip, dir, t, density] = unique[i]
    const fn = path.join(work, i + '.png')
    const layer = await pose(clip, t, 22.5 * dir, density)
    await sharp(backdrop)
      .composite([layer(960, 921)])
      .png({ compressionLevel: 1 })
      .toFile(fn)
    files.set(unique[i].join(), fn)
  })
  shots.forEach((s, i) => fs.linkSync(files.get(s.join()), path.join(work, 'shot' + i + '.png')))
  await run('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-framerate',
    '30',
    '-i',
    work + '/shot%d.png',
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '14',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    path.join(target, 'motion.mp4'),
  ])
}
;(async () => {
  try {
    if (process.argv[3] !== 'movie') await still()
    if (process.argv[3] !== 'still') await movie()
  } finally {
    fs.rmSync(work, { recursive: true, force: true })
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
