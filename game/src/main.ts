import './style.css'
import { bookmark, progress, chapter, stretch } from './kit/checkpoints'
import { direction } from './kit/direction'
import { type State, type Player, idle, doors, cannon, open } from './kit/types'
import { distance } from './kit/rules'
import {
  el,
  setup,
  rotate,
  audio,
  volumeBox,
  profile,
  setVolume,
  icon,
} from './kit/menu'
import { Controls } from './kit/controls'
import { sound, music } from './kit/sound'
import { Room } from './kit/room'
import {
  position,
  preview,
  clear,
  swap,
  play,
  stats,
  activity,
} from './kit/world'
import { rounds } from './kit/rounds'

let controls: Controls, room: Room | undefined
let state: State | undefined,
  id = '',
  choice = '',
  last = performance.now(),
  eventId = 0
let motion = idle()
let checkpoint = 1
const freeLook = (name?: string) => name === 'Inside Job' || name === 'Nest Egg'
const select = (v: string) => {
  choice = v
}
function leave() {
  room?.close()
  room = undefined
  controls.dispose()
  const url = new URL(location.href)
  url.searchParams.delete('room')
  history.replaceState({}, '', url)
  location.reload()
}
function dialog(body = '') {
  room?.pause(Boolean(body))
  if (body) controls.enabled = false
  el('modal').innerHTML = body
    ? '<div class="panel dialog">' +
      body +
      '<button id="close">Back to play</button></div>'
    : ''
  if (body) el('close').onclick = () => dialog()
}
function pause() {
  const trail = state?.game === 'Spin Cycle' ? progress().next : 0
  const message =
    trail > 1
      ? 'Your latest save is chapter ' +
        chapter(trail) +
        ', stretch ' +
        stretch(trail) +
        '. Step on the gold pad in practice to continue.'
      : trail === 1
        ? 'Clear a stretch to save on this device.'
        : ''
  dialog(
    (room?.solo
      ? '<h2>Paused</h2><p>Your game will wait here for you.</p>'
      : '<h2>Take five</h2><p>Friends can keep playing while you’re here.</p>') +
      (message ? '<p>' + message + '</p>' : '') +
      '<button id="exit">Leave room</button>',
  )
  el('exit').onclick = leave
}
async function invite(code: string) {
  dialog(
    `<h2>Room ${code}</h2><img id="qr" alt="Scan to join"><button id="copy" class="primary">${icon('link')} Copy invite link</button>`,
  )
  el('copy').onclick = async () => {
    if (navigator.share)
      try {
        await navigator.share({ url: location.href })
        return
      } catch {}
    try {
      await navigator.clipboard.writeText(location.href)
      el('copy').textContent = 'Link copied!'
    } catch {
      window.prompt('Copy invite link', location.href)
    }
  }
  const qr = await import('qrcode')
  if (el('qr'))
    (el('qr') as HTMLImageElement).src = await qr.toDataURL(location.href, {
      width: 320,
      margin: 2,
      color: { dark: '#1b1440' },
    })
}
function start(mode: 'join' | 'host' | 'solo', code: string) {
  const solo = mode === 'solo'
  if (!solo) {
    const u = new URL(location.href)
    u.searchParams.set('room', code)
    history.replaceState({}, '', u)
  }
  el('ui').innerHTML = `
 <div id="hud">${rotate}<div id="title"><strong id="place"></strong><small id="players"></small></div>
 <div class="corner">${!solo ? '<button class="primary" id="share">' + icon('people') + code + '</button>' : ''}${audio}<button class="round" aria-label="Pause" id="pause">${icon('menu')}</button></div>
 ${volumeBox}<div class="notice" id="event"></div><div id="gameInfo"></div><div id="aim" class="pill"></div><div id="ready" role="status"></div></div>
 <div id="status"></div><div id="rounds"></div><div id="modal"></div>`
  setVolume()
  if (!solo) el('share').onclick = () => invite(code)
  el('pause').onclick = pause
  controls = new Controls(el('controls'))
  controls.enabled = false
  controls.fixed = true
  controls.autoTurn = false
  room = new Room(
    mode,
    code,
    profile,
    (s, user) => {
      if (!state) {
        clear()
        music('')
      }
      if (s.game !== (state?.game || '')) {
        void swap(s.game)
        music(s.game)
        controls.yaw = 0
        controls.pitch = 0.31
        dialog()
      }
      if (
        s.game &&
        s.phase !== state?.phase &&
        (s.phase === 'warm' || s.phase === 'play')
      ) {
        const local = s.players.find((p) => p.id === user)!
        controls.face(s.phase === 'play' && freeLook(s.game) ? local.angle : 0)
      }
      // Games with separate starting islands can orient each practice camera
      // once, when the worker has finished setting up the spawns.
      if (
        s.phase === 'warm' &&
        freeLook(s.game) &&
        s.data.spawnYaw?.[user] !== undefined &&
        (state?.phase !== 'warm' || state.data.spawnYaw?.[user] === undefined)
      )
        controls.face(s.data.spawnYaw[user])
      if (
        s.game === 'Spin Cycle' &&
        (s.phase !== state?.phase || s.round !== state?.round)
      ) {
        if (s.phase === 'warm') checkpoint = progress().next
        else bookmark(s)
      }
      if (s.eventId !== eventId) {
        eventId = s.eventId
        sound(s.event)
      }
      state = s
      id = user
    },
    (message) => {
      el('status').textContent = message
    },
  )
  // Input sampling must continue independently of slow WebGL frames.
  let lastSample = performance.now()
  setInterval(() => {
    const now = performance.now()
    // Facing the van cameras or looking across the islands needs manual
    // panning. Everywhere else, pressing up should always take you up.
    controls.fixed = !freeLook(state?.game)
    controls.studio = Boolean(activity().view?.studio)
    controls.forward = Boolean(activity().view?.forward)
    controls.driving = Boolean(
      activity().view?.ride || activity().view?.fixedAxes,
    )
    motion = controls.enabled
      ? controls.read((now - lastSample) * 0.001)
      : idle()
    if (controls.enabled)
      activity().view?.sample?.(
        motion,
        controls.holdingAction,
        Math.min(0.1, (now - lastSample) * 0.001),
        controls.yaw,
      )
    if (controls.enabled && controls.holdingAction) motion.held = true
    lastSample = now
    if (choice) {
      motion.choice = choice
      choice = ''
    }
    if (
      state?.game === 'Spin Cycle' &&
      state.phase === 'warm' &&
      checkpoint > 1
    )
      motion.checkpoint = checkpoint
    room?.send(motion)
  }, 1000 / 60)
  if (import.meta.env.DEV)
    Object.assign(window, {
      trio: {
        get state() {
          return state
        },
        get id() {
          return id
        },
        stats,
        controls,
        position: () => position(id),
        vehicle: () => activity().view?.vehicle?.clone(),
        manual: (enabled: boolean) => room!.manual(enabled),
        advance: (n: number) => room!.advance(n),
      },
    })
}
function boardHud(s: State, p: Player): [string, string, string, string] {
  const d = doors.find((d) => distance(d, p) < 3.5)
  const can = distance(p, cannon) < 2.7
  const loaded = s.loaded === id
  const q = s.players.find((a) => a.id === s.loaded)
  const ball = distance(p, s.ball) < 2.4
  let tip =
    controls.device === 'touch'
      ? 'Drag on the left to run'
      : 'Run up to the cannon'
  const live = doors.filter((d) => open.includes(d.name))
  if (live.length) {
    const next = live.sort((a, b) => distance(a, p) - distance(b, p))[0]
    tip =
      live.length === 1
        ? direction(p, next, controls.yaw) + ' • Vote at ' + next.name
        : controls.device === 'touch'
          ? 'Drag left stick to a game'
          : 'Walk to a game to vote'
  }
  if (d)
    tip = open.includes(d.name)
      ? p.vote
        ? 'Voting for ' +
          d.name +
          (s.time ? ' • ' + Math.ceil(2 - s.time) : ' • Waiting for friends')
        : 'Step closer to vote'
      : d.name + ' • Coming soon'
  if (ball && !d) tip = 'Kick the beach ball!'
  if (s.loaded && !d && (!q?.bot || can))
    tip = loaded
      ? 'Launch in ' + Math.ceil(s.loadTime) + '…'
      : (q?.profile.name || 'Friend') + ' is loaded • Fire the cannon!'
  else if (can) tip = 'Climb into the cannon'
  return [
    loaded ? '' : can ? (s.loaded ? 'Fire' : 'Climb in') : 'Kick',
    loaded ? 'Launch' : 'Boop',
    tip,
    '',
  ]
}
function label(key: string, value: string) {
  const e = el(key)
  if (e.textContent !== value) e.textContent = value
}
function render(now: number) {
  const dt = Math.min(0.12, (now - last) * 0.001)
  last = now
  const s = state,
    me = s?.players.find((p) => p.id === id)
  if (!s || !me) preview(now * 0.001)
  else {
    const { view, rules } = activity()
    const blocked = rounds(s, me, rules, select, (p) => view?.fact(p, s) || '')
    controls.enabled = !blocked && !el('modal').childElementCount
    el('hud').hidden = blocked
    el('hud').classList.toggle('match', Boolean(s.game))
    el('hud').dataset.game = s.game
    el('controls').classList.toggle('on-board', !s.game)
    // Do not predict movement across a start line until the worker accepts it.
    const i = room?.waiting || !controls.enabled ? idle() : motion
    const [action, special, aim, info] =
      play(s, me, i, controls, now * 0.001, dt) || boardHud(s, me)
    controls.update(action, special, view?.jump)
    label('place', s.game || 'The Boardwalk')
    label(
      'players',
      s.game
        ? s.phase === 'warm'
          ? 'Practice • ' + Math.ceil(s.time) + 's'
          : s.game === 'Spin Cycle'
            ? 'Ch ' + chapter(s.round) + ' • ' + stretch(s.round) + ' / 6'
            : s.game === 'Petty Gods'
              ? s.data.free
                ? 'Sandbox'
                : 'Season ' + s.round + ' / 9'
              : 'Round ' +
                s.round +
                ' / ' +
                (rules?.length?.(s) ?? rules?.rounds)
        : room?.solo
          ? 'Solo • You + 2 bots'
          : s.players.filter((p) => !p.bot).length +
            ' of 3 friends' +
            (s.players.some((p) => p.bot) ? ' + bots' : ''),
    )
    label('event', s.newsTime > 0 ? s.news : '')
    label('aim', aim)
    el('aim').classList.toggle('waiting', !!room?.waiting)
    label(
      'ready',
      room?.waiting
        ? Math.hypot(motion.x, motion.z) > 0.05
          ? 'Release, then move to start'
          : 'Move or act to start'
        : '',
    )
    if (el('gameInfo').innerHTML !== info) el('gameInfo').innerHTML = info
  }
  requestAnimationFrame(render)
}
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && room)
    el('modal').childElementCount ? dialog() : pause()
})
setup(start)
if (!room) setVolume()
requestAnimationFrame(render)
