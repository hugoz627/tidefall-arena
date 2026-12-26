'use strict'
const $ = (s) => document.querySelector(s)
const $$ = (s) => [...document.querySelectorAll(s)]
const { heroes, items, dt, dist, offset } = Tide
const modal = $('#modal'),
  view = $('#view')
let game,
  scene,
  pick = 0,
  normalPick = 0,
  randomPick,
  brawl = false,
  rolls = 2,
  frame,
  prev,
  lag,
  sound = true,
  audio,
  toastTime = 0
const icons = {
  sound: 'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
  mute: 'M3 9H7L12 4V20L7 15H3ZM16 9L22 15M16 15L22 9',
  pause: 'M7 5H9V19H7ZM15 5H17V19H15Z',
  sword: 'M7 14L17 3 22 2 21 7 10 17M4 11L13 20M3 21L8 16M2 19L5 22',
  wave: 'M2 18Q8 19 10 12T22 7Q17 6 16 12T22 18Q17 22 9 19M3 13Q7 13 9 6',
  spark: 'M12 1L14 9 22 12 14 15 12 23 9 15 1 12 9 9ZM18 2V7M16 4H21',
  shield: 'M12 2L21 6Q21 17 12 22 3 17 3 6ZM12 7V17M8 11H16',
  bow: 'M2 17Q19 17 16 2ZM8 17L22 3M17 3H22V8',
  heal: 'M9 3H15V9H21V15H15V21H9V15H3V9H9ZM4 5L6 3M18 20L20 18',
  burst: 'M2 19L12 6 22 19ZM7 16L12 11 17 16M12 1V3M4 5L6 7M18 7L20 5',
  moon: 'M19 6A9 9 0 1 0 19 18Q7 17 13 5L10 5M18 7L20 11 23 12 20 13 18 17 17 13 14 12 17 11Z',
}
const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
  icons[name] +
  '"/></svg>'
const signs = [
  ['sword', 'wave', 'burst'],
  ['bow', 'sword', 'spark'],
  ['burst', 'shield', 'wave'],
  ['spark', 'moon', 'burst'],
  ['wave', 'heal', 'spark'],
  ['sword', 'bow', 'moon'],
]
const keys = ['Q', 'E', 'R']
function modeArt(red) {
  const sky = red ? '#ff966d' : '#8ffbea',
    side = red ? '#ba526d' : '#218999',
    rock = red ? '#482749' : '#124360'
  const spire = (x, y, s) =>
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    s +
    ')"><path fill="' +
    rock +
    '" d="M-16 5V-46L-24-56 0-106 24-56 16-46V5Z"/><path fill="' +
    sky +
    '" d="M0 4V-44L-18-52H18L9-44V0ZM0-106 20-61 0-65Z"/><path fill="#fff6b9" d="M-9-27V-39L-5-42V-27Z"/></g>'
  return (
    '<svg viewBox="0 0 200 180"><circle cx="112" cy="65" r="48" fill="' +
    sky +
    '"/><path fill="' +
    side +
    '" d="M0 112 44 54 57 79 78 36 107 116 158 50 200 114V180H0Z"/><path fill="' +
    rock +
    '" d="M0 121L70 98 136 111 200 98V180H0Z"/>' +
    (red
      ? spire(83, 101, 0.62) +
        spire(137, 89, 0.82) +
        '<path fill="#ff9577" d="M0 159L160 58 182 76 68 180H28L161 77 160 73 6 172Z"/>' +
        spire(151, 148, 0.87)
      : spire(139, 114, 0.7) +
        spire(108, 109, 1) +
        spire(81, 114, 0.54) +
        '<path fill="#78ffe6" d="M38 106L103 113 169 103 118 125 114 164 99 122Z M87 120L97 125 92 165Z"/><path fill="#45997d" d="M20 117L72 86 97 113 137 88 169 110 117 116 92 121Z"/>') +
    '</svg>'
  )
}
function randomHero() {
  pick =
    randomPick === undefined ? Math.floor(Math.random() * 6) : (pick + 1 + Math.floor(Math.random() * 5)) % 6
  randomPick = pick
}
function select() {
  const h = heroes[pick]
  const current = pick
  Lanling.ready
    .then(() => {
      if (game || pick !== current) return
      const ctx = $('#miniature').getContext('2d')
      ctx.clearRect(0, 0, 240, 240)
      const b = brushes(ctx)
      b.at(120, 209, 0, current === 2 ? 1.52 : 1.78)
      b.oval(0, 1, 46, 12, '#08152d', '#68c6ca', 1.6)
      Lanling.standby(ctx, current)
      b.end()
    })
    .catch(() => console.warn('Portrait preview unavailable'))
  $('#approach').textContent = [
    '近战突进 · 新手推荐',
    '远程输出',
    '前排守护 · 新手推荐',
    '远程控制',
    '治疗支援',
    '近战收割',
  ][pick]
  $('#tip').textContent = [
    '跟兵进场，掠潮贴近后用回澜护身。',
    '站在队友身后射击，用逆焰拉开距离。',
    '举盾冲进人群，用铁壁保护队友。',
    '星爆封路，留闪烁躲开敌方突进。',
    '缚枝留人，靠近受伤队友释放新芽。',
    '绕到侧翼，用终夜追击残血敌人。',
  ][pick]
  $('#standard').classList.toggle('on', !brawl)
  $('#brawl').classList.toggle('on', brawl)
  $('#rosterTitle').textContent = brawl ? '随机英雄' : '选择英雄'
  $('#figure').innerHTML = portrait(pick)
  $('#title').textContent = h.role + ' · ' + h.title
  $('h1').textContent = h.name
  $('#reroll').hidden = !brawl
  $('#reroll').disabled = !rolls
  $('#reroll').textContent = '↻　重新随机　' + rolls + ' / 2'
  $('#picks').innerHTML = heroes
    .map(
      (v, i) =>
        '<button class="pick ' +
        (i === pick ? 'on' : '') +
        '" style="--hero:' +
        v.color +
        '" ' +
        (brawl ? 'disabled' : '') +
        '>' +
        portrait(i, true) +
        '<span>' +
        v.name +
        '</span></button>',
    )
    .join('')
  $$('.pick').forEach(
    (el, i) =>
      (el.onclick = () => {
        pick = normalPick = i
        select()
        tone(460)
      }),
  )
  $('#kit').innerHTML = h.skills
    .map(
      ([label, cd, , desc], i) =>
        '<div class="skill">' +
        icon(signs[pick][i]) +
        '<div><em>' +
        cd +
        ' 秒</em>' +
        keys[i] +
        '　' +
        label +
        '<small>' +
        desc +
        '</small></div></div>',
    )
    .join('')
}
$('#standard').insertAdjacentHTML('beforeend', modeArt(false))
$('#brawl').insertAdjacentHTML('beforeend', modeArt(true))
$('#standard').onclick = () => {
  brawl = false
  pick = normalPick
  select()
  tone(330)
}
$('#brawl').onclick = () => {
  if (!brawl) {
    brawl = true
    if (randomPick === undefined) randomHero()
    else pick = randomPick
    select()
    tone(315)
  }
}
$('#reroll').onclick = () => {
  if (rolls) {
    rolls--
    randomHero()
    select()
    tone(550)
  }
}
function tone(freq, duration = 0.12, last = freq * 0.42, volume = 0.055, type = 'sine') {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  const osc = audio.createOscillator(),
    v = audio.createGain(),
    t = audio.currentTime
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  osc.frequency.exponentialRampToValueAtTime(last, t + duration)
  v.gain.setValueAtTime(volume, t)
  v.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(v).connect(audio.destination)
  osc.start(t)
  osc.stop(t + duration)
}
function sounds() {
  $$('.sound').forEach((el) => {
    el.innerHTML = icon(sound ? 'sound' : 'mute')
    el.setAttribute('aria-pressed', String(sound))
    el.onclick = () => {
      sound = !sound
      sounds()
      tone(480)
    }
  })
}
const clock = (t) =>
  String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0')
const html = (id, s) => {
  if ($(id).innerHTML !== s) $(id).innerHTML = s
}
const label = (id, s) => {
  if ($(id).textContent !== s) $(id).textContent = s
}
function toast(msg, t = 2) {
  toastTime = game.time + t
  label('#notice', msg)
}
function events() {
  for (const e of game.events) {
    if (e.type === 'hit') {
      scene.shake = e.hurt ? 3 : 1.4
      tone(e.hurt ? 104 : 170, 0.14, 46, 0.075, 'triangle')
    }
    if (e.type === 'swing') tone(310, 0.09, 70, 0.023, 'triangle')
    if (e.type === 'cast') {
      scene.shake = e.i === 2 ? 6 : 2
      tone(e.i === 2 ? 86 : 180, 0.34, 710, 0.074, 'triangle')
    }
    if (e.type === 'kill' || e.type === 'objective')
      tone(e.team === 0 ? 620 : 240, 0.5, e.team === 0 ? 920 : 84)
    if (e.type === 'level') {
      toast(game.player.level === 3 ? '升至 3 级 · 终极技已解锁' : '升至 ' + game.player.level + ' 级')
      tone(440, 0.4, 980)
    }
  }
}
function hud() {
  const p = game.player,
    h = heroes[pick]
  const buff = game.buff[0] > 0 ? '　潮兽 ' + Math.ceil(game.buff[0]) + 's' : ''
  html(
    '#clock',
    '<strong>' + game.score[0] + '</strong>　' + clock(game.time) + '　<em>' + game.score[1] + '</em>',
  )
  label(
    '#health',
    innerWidth < 900 || matchMedia('(pointer:coarse)').matches
      ? 'Lv.' + p.level + ' ' + Math.ceil(p.hp) + '/' + p.max
      : p.name + '　Lv.' + p.level + '　' + Math.ceil(p.hp) + ' / ' + p.max,
  )
  $('#hp').style.width = (p.hp / p.max) * 100 + '%'
  $('#xp').style.width = (p.level === 15 ? 1 : p.xp / (100 + p.level * 22)) * 100 + '%'
  label(
    '#kda',
    innerWidth < 900 || matchMedia('(pointer:coarse)').matches
      ? [p.kills, p.deaths, p.assists].join(' / ') + buff
      : p.kills + ' 击杀　' + p.deaths + ' 阵亡　' + p.assists + ' 助攻' + buff,
  )
  label('#shop', '商店  ' + p.gold + '  ◈')
  $('#shop').classList.toggle('ready', p.gold >= 260 && p.gear.length < 6)
  label('#respawn', p.hp ? '' : Math.ceil(p.respawn) + ' 秒后复活')
  if (toastTime <= game.time) label('#notice', '')
  html('#feed', game.feed.map((f) => '<div class="team' + f.team + '">' + f.label + '</div>').join(''))
  guidance()
  $('#attack').style.setProperty('--cool', Math.max(0, p.atk / p.rate) * 360 + 'deg')
  p.cd.forEach((t, i) => {
    const el = $('#skill' + i),
      locked = i === 2 && p.level < 3
    el.classList.toggle('cold', t > 0 || locked)
    el.style.setProperty('--cool', (t / (h.skills[i][1] * p.cdr)) * 360 + 'deg')
    label('#skill' + i + ' b', locked ? '3级' : t > 0 ? t.toFixed(t > 1 ? 0 : 1) : '')
  })
  $('#attack').classList.toggle('cold', p.atk > 0)
}
// 指引随玩家动作推进。跳过后本次页面会话不再弹出。
const coarse = () => matchMedia('(pointer:coarse)').matches
let guide = 0,
  guideSince = 0,
  skipGuide = false,
  cancel = false,
  usedAttack = false,
  usedSkill = false
function guidance() {
  const p = game.player
  const lane = game.map.lanes
    .map((_, i) => i)
    .sort((a, b) => Math.abs(game.map.point(a, p.x).y - p.y) - Math.abs(game.map.point(b, p.x).y - p.y))[0]
  const target = game.locked(game.cores[1])
    ? game.buildings.find((u) => u.team === 1 && u.hp && u.lane === lane && !game.locked(u))
    : game.cores[1]
  const place = brawl ? '长堤' : ['上路', '中路', '下路'][lane]
  const name = target.type === 'core' ? '摧毁敌方潮井' : place + (target.rank ? ' · 击破外塔' : ' · 击破内塔')
  const risk = game.buildings.some((u) => u.team === 1 && u.hp && p.hp && dist(p, u) <= u.range + p.r)
  label('#objective', risk ? '已进入敌塔射程' : name)
  $('#objective').classList.toggle('danger', risk)
  scene.objective = target
  if (skipGuide || guide >= 4) return
  const touch = coarse(),
    age = game.time - guideSince
  usedAttack ||= !!(fire || held.has(' ') || focus || p.atk > 0)
  usedSkill ||= p.cd.some((t) => t > 0)
  const done = [dist(p, p.place) > 78, usedAttack, usedSkill, true]
  if (done[guide] && age >= [0.6, 1, 1, 7][guide]) {
    guide++
    guideSince = game.time
  }
  $('#guide').hidden = guide >= 4
  if (guide >= 4) return
  const tips = [
    touch ? '左下摇杆向右走，也能点地面移动' : '按 D 向右走，或点击地面移动',
    touch ? '按住剑钮普攻，点敌追击，摇杆取消' : '按住空格普攻，点敌追击，移动取消',
    touch ? '拖技能瞄准，松手释放，轻点自动选敌' : '鼠标指向敌人，按住 Q 预览，松开施放',
    '让兵线先扛塔，普攻拆外塔、内塔和潮井',
  ]
  label('#step', guide + 1 + '/4　' + ['金圈是你', '跟随兵线', '施放技能', '推塔取胜'][guide])
  label('#hint', tips[guide])
  label('#skip', guide === 3 ? '完成' : '跳过')
}
$('#skip').onclick = () => {
  skipGuide = true
  $('#guide').hidden = true
}
const held = new Set()
let commands = [],
  mouse,
  walkTo,
  focus,
  stick,
  touchMove,
  aimDrag,
  fire = false
function reset() {
  commands = []
  held.clear()
  mouse = walkTo = focus = stick = touchMove = aimDrag = null
  fire = cancel = false
  $('#cancelAim').hidden = true
  $('#stick i').style.transform = ''
}
function running() {
  return game && game.winner === null && !modal.open
}
function input() {
  const p = game.player
  if (!p.hp) {
    if (aimDrag) releaseAim(true)
    walkTo = focus = null
  }
  if (focus && (!focus.hp || game.locked(focus))) focus = null
  const dx = Number(held.has('d') || held.has('arrowright')) - Number(held.has('a') || held.has('arrowleft'))
  const dy = Number(held.has('s') || held.has('arrowdown')) - Number(held.has('w') || held.has('arrowup'))
  if (dx || dy || touchMove) {
    walkTo = null
    focus = null
  }
  if (walkTo && dist(p, walkTo) < 9) walkTo = null
  const direction = TideView.inverse(dx, dy)
  const move = touchMove
    ? offset(p, touchMove.a, 100)
    : dx || dy
      ? { x: p.x + direction.x * 100, y: p.y + direction.y * 100 }
      : walkTo
  const data = { move, attack: fire || held.has(' '), focus, cancel, ...commands.shift() }
  cancel = false
  return data
}
function loop(now) {
  if (!game || modal.open) return
  lag += Math.min(0.15, (now - prev) / 1000)
  prev = now
  while (lag >= dt && game.winner === null) {
    game.step(input())
    events()
    lag -= dt
  }
  if (aimDrag) aimDrag.aim = aimPoint(aimDrag)
  scene.draw(walkTo, focus, aimDrag)
  hud()
  if (game.winner !== null) {
    finish()
    return
  }
  frame = requestAnimationFrame(loop)
}
function resume() {
  cancelAnimationFrame(frame)
  modal.close()
  prev = performance.now()
  lag = 0
  if (game) frame = requestAnimationFrame(loop)
}
function start() {
  reset()
  tone(240, 0.45, 570)
  game = Tide.create({ pick, brawl })
  guide = guideSince = toastTime = 0
  usedAttack = usedSkill = false
  $('#guide').hidden = skipGuide
  $('#attack span').textContent = coarse() ? '普攻' : '空格 普攻'
  $('#lobby').hidden = true
  $('#battle').hidden = false
  Lanling.prepare(pick, 4, ['idle', 'run']).catch(() => console.warn('Initial pose unavailable'))
  scene = renderer(game, view, $('#map'))
  $('#badge').innerHTML = portrait(pick, true, 'hud')
  $('#actions').innerHTML = heroes[pick].skills
    .map(
      ([name], i) =>
        '<button id="skill' +
        i +
        '">' +
        icon(signs[pick][i]) +
        '<b></b><span>' +
        (coarse() ? '' : keys[i] + ' ') +
        name +
        '</span></button>',
    )
    .join('')
  $$('#actions button').forEach((el, i) => {
    el.onpointerdown = (e) => {
      if (!running() || aimDrag || !ready(i)) return
      el.setPointerCapture(e.pointerId)
      aimDrag = { i, x: e.clientX, y: e.clientY, id: e.pointerId }
      $('#cancelAim').hidden = false
    }
    el.onpointermove = (e) => {
      if (aimDrag?.id !== e.pointerId) return
      const dx = e.clientX - aimDrag.x,
        dy = e.clientY - aimDrag.y
      const r = $('#cancelAim').getBoundingClientRect()
      aimDrag.cancel =
        e.clientX >= r.left - 10 &&
        e.clientX <= r.right + 10 &&
        e.clientY >= r.top - 16 &&
        e.clientY <= r.bottom + 16
      $('#cancelAim').classList.toggle('active', aimDrag.cancel)
      const d = TideView.inverse(dx, dy)
      aimDrag.vector =
        Math.hypot(dx, dy) < 12
          ? null
          : { a: Math.atan2(d.y, d.x), len: Math.min(1, Math.hypot(dx, dy) / 72) }
    }
    el.onpointerup = (e) => {
      if (aimDrag?.id === e.pointerId) releaseAim()
    }
    el.onlostpointercapture = el.onpointercancel = (e) => {
      if (aimDrag?.id === e.pointerId) releaseAim(true)
    }
  })
  scene.draw()
  hud()
  resume()
}
function lobby() {
  cancelAnimationFrame(frame)
  modal.close()
  game = null
  scene = null
  reset()
  $('#battle').hidden = true
  $('#lobby').hidden = false
  rolls = 2
  randomPick = undefined
  if (brawl) randomHero()
  select()
}
function aimPoint(drag) {
  if (drag.key) {
    if (!mouse) return null
    return scene.world(mouse.x, mouse.y)
  }
  const v = drag.vector
  return v ? offset(game.player, v.a, heroes[pick].skills[drag.i][2] * v.len) : null
}
function releaseAim(abort = false) {
  const drag = aimDrag
  aimDrag = null
  $('#cancelAim').hidden = true
  $('#cancelAim').classList.remove('active')
  if (!abort && !drag.cancel && ready(drag.i)) {
    const aim = aimPoint(drag)
    skill(drag.i, aim ? { x: aim.x, y: aim.y } : null)
  }
}
function ready(i) {
  if (!running()) return
  const p = game.player
  if (i === 2 && p.level < 3) {
    toast('3 级解锁终极技')
    return
  }
  if (p.cd[i] > 0 || !p.hp) return
  if (p.stun > 0) {
    toast('眩晕中', 0.65)
    return
  }
  return true
}
function skill(i, aim) {
  const p = game.player
  commands.push({ skill: i, aim })
  if (
    (i === 0 && [0, 2, 5].includes(p.kind)) ||
    (i === 1 && [1, 3].includes(p.kind)) ||
    (i === 2 && p.kind === 5)
  )
    walkTo = focus = null
}
function dialog(title, body, buttons) {
  cancelAnimationFrame(frame)
  reset()
  modal.innerHTML =
    '<h2>' +
    title +
    '</h2>' +
    body +
    '<div class="row">' +
    buttons
      .map(([name], i) => '<button class="' + (i ? 'secondary' : 'gold') + '">' + name + '</button>')
      .join('') +
    '</div>'
  $$('#modal .row button').forEach((b, i) => (b.onclick = buttons[i][1]))
  if (!modal.open) modal.showModal()
}
const back = ['返回选角', lobby],
  retry = ['重新开局', start]
function pause() {
  if (!running()) return
  dialog(
    '对局暂停',
    '<p>' +
      (brawl ? '暮光长堤' : '环潮群岛') +
      '　' +
      clock(game.time) +
      '　' +
      game.score.join('  /  ') +
      '</p><p>' +
      heroes[pick].skills.map(([n, , , s], i) => keys[i] + '　' + n + ' · ' + s).join('<br>') +
      '</p>',
    [['继续战斗', resume], retry, back],
  )
}
function shop() {
  const u = game.player
  dialog(
    '潮市 · ' + u.gold + ' ◈',
    '<p>装备 ' +
      u.gear.length +
      ' / 6　' +
      u.gear.map((i) => items[i][0]).join(' · ') +
      '</p><div id="goods">' +
      items
        .map(
          ([n, d, v]) =>
            '<button ' +
            (u.gold < v || u.gear.length >= 6 ? 'disabled' : '') +
            '><b>' +
            n +
            '　' +
            v +
            ' ◈</b><br>' +
            d +
            '</button>',
        )
        .join('') +
      '</div><p>购买即生效，允许重复购买。商店开启时暂停。</p>',
    [['继续战斗', resume]],
  )
  $$('#goods button').forEach(
    (el, i) =>
      (el.onclick = () => {
        if (game.buy(u, i)) {
          tone(840)
          shop()
          hud()
        }
      }),
  )
}
function finish() {
  tone(game.winner ? 355 : 422, 0.86, game.winner ? 67 : 1020)
  dialog(
    game.winner ? '战败 · 潮井失守' : '胜利 · 潮井已破',
    '<p>' +
      clock(game.time) +
      '　' +
      (brawl ? '暮光长堤' : '环潮群岛') +
      '　' +
      game.score.join('  /  ') +
      '</p><table><thead><tr><th>英雄</th><th>击杀</th><th>阵亡</th><th>助攻</th><th>英雄伤害</th></tr></thead><tbody>' +
      game.actors
        .map(
          (v) =>
            '<tr class="team' +
            v.team +
            '"><td>' +
            v.name +
            (v.bot ? '' : ' · 你') +
            '</td><td>' +
            v.kills +
            '</td><td>' +
            v.deaths +
            '</td><td>' +
            v.assists +
            '</td><td>' +
            Math.round(v.dealt) +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table>',
    [retry, back],
  )
}
$('#play').onclick = start
$('#help').onclick = () =>
  dialog(
    '玩法说明',
    '<p>你与四名 AI 队友从左侧出发。跟随兵线，先拆外塔、再拆内塔。打通任一路即可攻击敌方潮井。靠近己方潮井快速回血。</p><p>键鼠　WASD / 方向键移动，按住空格普攻，点击地面移动或点敌追击。鼠标指向目标，按住 Q / E / R 预览，松开施法，右键取消。X 停止追击。B 打开商店，Esc 暂停。</p><p>触屏　左下摇杆移动，按住剑钮普攻。轻触技能自动瞄准，拖动技能选方向和距离，松手施放，拖入取消区放弃。轻点小地图可远距离移动。</p><p>升至 3 级解锁大招。击杀潮兽可让全队增伤 25%，持续 32 秒。乱斗桥上拾取补给可回血加速。涨潮后击杀领先方的攻城艇逐渐增强。</p>',
    [['知道了', resume]],
  )
$('#pause').innerHTML = icon('pause')
$('#pause').onclick = pause
$('#shop').onclick = shop
$('#attack').innerHTML = icon('sword') + '<span>普攻</span>'
$('#attack').onpointerdown = (e) => {
  fire = true
  e.currentTarget.setPointerCapture(e.pointerId)
  focus = null
}
$('#attack').onlostpointercapture = () => (fire = false)
const joystick = $('#stick')
joystick.onpointerdown = (e) => {
  const b = joystick.getBoundingClientRect()
  stick = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width * 0.32, id: e.pointerId }
  joystick.setPointerCapture(e.pointerId)
  joystick.onpointermove(e)
}
joystick.onpointermove = (e) => {
  if (stick?.id !== e.pointerId) return
  const dx = e.clientX - stick.x,
    dy = e.clientY - stick.y,
    r = Math.min(stick.r, Math.hypot(dx, dy)),
    a = Math.atan2(dy, dx)
  const v = TideView.inverse(dx, dy)
  touchMove = r > 6 ? { a: Math.atan2(v.y, v.x) } : null
  $('#stick i').style.transform = 'translate(' + r * Math.cos(a) + 'px,' + r * Math.sin(a) + 'px)'
}
joystick.onlostpointercapture = () => {
  touchMove = stick = null
  $('#stick i').style.transform = ''
}
view.onpointermove = (e) => {
  if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }
}
view.onpointerdown = (e) => {
  if (!running()) return
  if (aimDrag) {
    if (e.button === 2) releaseAim(true)
    return
  }
  const map = e.currentTarget === $('#map')
  const p = map ? scene.miniWorld(e.clientX, e.clientY) : scene.world(e.clientX, e.clientY)
  focus = map ? null : scene.targetAt(e.clientX, e.clientY)
  if (focus && game.locked(focus)) {
    toast(focus.type === 'core' ? '先拆通一路的两座塔' : '先拆同路外塔', 1.6)
    focus = null
    return
  }
  const margin = brawl ? 154 : 95
  walkTo = focus
    ? null
    : { x: Tide.clamp(65, p.x, game.map.w - 65), y: Tide.clamp(margin, p.y, game.map.h - margin) }
}
$('#map').onpointerdown = view.onpointerdown
view.oncontextmenu = (e) => e.preventDefault()
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase()
  if (!running()) return
  e.preventDefault()
  if (e.repeat) return
  if (k === 'escape' && aimDrag) {
    releaseAim(true)
    return
  }
  if (k === 'x') {
    if (aimDrag) releaseAim(true)
    walkTo = focus = null
    held.delete(' ')
    cancel = true
    return
  }
  if (k === 'escape' || k === 'p') {
    pause()
    return
  }
  if (k === 'b') {
    shop()
    return
  }
  held.add(k)
  const i = keys.indexOf(k.toUpperCase())
  if (i >= 0 && !aimDrag && ready(i)) aimDrag = { i, key: k }
})
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase()
  held.delete(k)
  if (aimDrag?.key === k) releaseAim()
})
modal.oncancel = (e) => {
  e.preventDefault()
  if (!game || game.winner === null) resume()
}
window.addEventListener('blur', pause)
window.addEventListener('resize', () => {
  if (!running()) return
  if (aimDrag) releaseAim(true)
  scene.draw(walkTo, focus)
})
sounds()
select()
