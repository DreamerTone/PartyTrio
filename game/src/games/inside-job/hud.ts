import { escape } from '../../kit/menu'
import { distance } from '../../kit/rules'
import { direction } from '../../kit/direction'
import type { Player, State } from '../../kit/types'
import {
  buttons,
  nearestDoor,
  nearestLoot,
  shadow,
  visible,
  rules,
  type Job,
  type Spot,
} from './rules'
const sites = ['Moon Museum', 'Violet Manor', 'Vault Bakery']
const shade = ['#ff9599', '#69ffcb', '#83ccff']
const sec = (x: number) => Math.max(0, Math.ceil(x)) + 's'
const artifact = ['Idol', 'Gem', 'Cake']
export function hud(
  s: State,
  p: Player,
  device: string,
  yaw: number,
): [string, string, string, string] {
  const d = s.data as Job,
    n = s.players.indexOf(p),
    r = d.crew[n],
    van = d.op === n
  const [act, spec] = buttons(s, p),
    warm = s.phase === 'warm'
  const touch = device === 'touch',
    pad = device === 'pad'
  const jump = touch ? (van ? 'Ping' : 'Jump') : pad ? 'A' : 'Space'
  const use = touch ? act : pad ? 'X' : 'E'
  const power = touch ? spec : pad ? 'B' : 'Q'
  const door = nearestDoor(d, p),
    loot = nearestLoot(d, p),
    carry = d.loot[r.carry]
  const help = d.loot.find((l) => l.big && !l.banked && l.carriers.length === 1)
  const hidden = shadow(d, p) && r.sneak && p.ground
  const burned = r.note.startsWith('Hot')
  const ping = touch ? 'Ping a route' : jump + ' to ping'
  const blackout = touch ? 'Dark cuts nearby lights' : power + ' to cut lights'
  const danger = r.alert > 0.05
  const waiting = d.crew.findIndex((m, i) => i !== d.op && m.carry >= 0)
  const open = d.doors.filter((b) => b.open)
  function towards(target: Spot) {
    return (
      direction(p, target, van ? 0 : yaw) +
      ' • ' +
      Math.ceil(distance(p, target)) +
      'm'
    )
  }
  function objective() {
    if (d.summary) return d.summary
    if (warm && s.time > 21.4)
      return 'One of you sees the map. The others are inside. Talk!'
    if (r.caught > 0)
      return (burned ? 'Toasted' : 'Spotted') + ' • Retry in ' + sec(r.caught)
    if (van) {
      if (!open.length) return 'Fly to a number • Open a door for your crew'
      if (warm && !r.jumped) return jump + ' to mark a route for the crew'
      if (warm && !r.powered)
        return power + ' to cut nearby lights • Crew can sneak'
      if (help && s.players.length === 2)
        return 'Fly to the big prize to help lift'
      if (waiting >= 0)
        return (
          'Help ' + s.players[waiting].profile.name + ' reach the striped exit'
        )
      if (d.bank >= d.quota)
        return d.best >= 4
          ? 'Job safe • Go for a record!'
          : 'Four loot points earn a bonus part'
      return 'Talk them past red beams • Reach the loot target'
    }
    if (danger)
      return hidden
        ? 'Stay hidden • Wait for the guard'
        : 'Spotted! Dodge the red beam'
    if (carry) {
      if (carry.big && carry.carriers.length === 1)
        return s.players.length === 2
          ? 'Call the drone to the other handle'
          : 'Call a friend to the other handle'
      return 'Bring +' + carry.value + ' back to the striped exit'
    }
    if (help && s.players.length === 3)
      return 'Your partner needs help lifting the big prize'
    if (warm) {
      if (!r.powered)
        return (
          (touch ? 'Sneak in shadows' : power + ' to sneak in shadows') +
          ' • Avoid red beams'
        )
      if (!r.jumped) return jump + ' to hop • Grab a gold prize'
    }
    if (d.bank >= d.quota)
      return d.best < 4
        ? 'Job safe • Bank four for an extra part'
        : 'Job safe • Bring back more for the crew'
    return 'Grab loot and run back to the striped exit'
  }
  function guide() {
    if (d.summary)
      return s.round === 9 ? 'Results next' : 'Vote together • Then swap roles'
    if (r.caught && burned) return 'Jump the hot grates!'
    if (r.caught) return 'Next try • Sneak in shadow'
    if (van) {
      if (!open.length && door)
        return (
          (touch ? 'Tap ' + use : use + ' • Open door ' + door.num) +
          ' for the crew'
        )
      if (warm && !r.jumped) return 'Move the camera • ' + ping
      if (warm && !r.powered) return blackout + ' • Tell them to sneak'
      if (help && s.players.length === 2) return 'Big prize • ' + towards(help)
      if (door && !door.open)
        return touch
          ? 'Tap ' + use + ' to let them through'
          : use + ' • Unlock door ' + door.num
      if (door?.timer)
        return (
          'Door ' + door.num + ' locks in ' + sec(door.timer) + ' • ' + ping
        )
      if (!d.cooldown) return blackout + ' • ' + ping
      return d.darkTime
        ? 'Dark for ' + sec(d.darkTime) + ' • Tell them to sneak'
        : ping + ' • Fly to a door to operate it'
    }
    if (carry) {
      if (carry.big && carry.carriers.length === 1)
        return 'Wait here or ' + use + ' to let go'
      if (door && !door.open) return 'Ask the van to open door ' + door.num
      return (
        'Exit • ' +
        towards(d.exit) +
        (door?.timer
          ? ' • Lock in ' + sec(door.timer)
          : touch
            ? ' • Drop to let go'
            : ' • ' + use + ' to drop')
      )
    }
    if (loot)
      return (
        use +
        ' • ' +
        (loot.big ? 'Lift for two' : 'Take ' + artifact[d.arena]) +
        ' +' +
        loot.value
      )
    if (door && !door.open) return 'Ask the van to open door ' + door.num
    if (door?.timer) return 'Door ' + door.num + ' locks in ' + sec(door.timer)
    if (d.pingTime > 0) return 'Van ping • ' + towards(d.ping)
    if (hidden) return 'Stay in shadow • ' + power + ' to sprint'
    if (shadow(d, p)) return power + ' • Hide in this shadow'
    if (
      d.loot.some(
        (l) => !l.banked && !l.carriers.length && visible(d, p, l, yaw),
      )
    )
      return touch
        ? 'Get close to grab the gold'
        : 'Move near gold loot • ' + use + ' to grab'
    return 'Ask the van for a ping • ' + jump + ' to hop'
  }
  const role = van ? 'Van' : 'Runner'
  const event = r.noteTime
    ? r.note
    : s.newsTime > 0 && s.news && s.news !== s.game && s.news !== d.summary
      ? s.news
      : r.note
        ? 'Last • ' + r.note
        : 'Bank loot at the stripes'
  const status = van
    ? d.darkTime
      ? 'Dark ' + sec(d.darkTime)
      : d.cooldown
        ? 'Lights in ' + sec(d.cooldown)
        : 'Power ready'
    : r.caught
      ? 'Caught'
      : hidden
        ? 'Hidden'
        : r.sneak
          ? 'Sneaking'
          : 'Running'
  const team = s.players
    .map((q, j) => {
      const a = d.crew[j]
      const text =
        j === d.op
          ? 'Van'
          : a.caught
            ? 'Caught'
            : a.carry >= 0
              ? 'Loot +' + d.loot[a.carry].value
              : a.alert > 0.02
                ? 'Seen!'
                : a.sneak
                  ? 'Sneak'
                  : 'Run'
      return (
        '<div style="color:' +
        shade[j] +
        '"><span>' +
        escape(q === p ? 'You' : q.profile.name) +
        '</span><b>' +
        text +
        '</b></div>'
      )
    })
    .join('')
  const info =
    '<div class="ij-top"><div><b class="ij-role" style="background:' +
    shade[n] +
    '">' +
    role +
    '</b>' +
    sec(s.time) +
    '<strong>' +
    (d.bank >= d.quota ? 'Safe • ' : 'Loot ') +
    '<span class="ij-haul">' +
    d.bank +
    '/' +
    d.quota +
    '</span></strong><b>' +
    p.rounds +
    (p.rounds >= 5 ? ' won' : '/5 jobs') +
    '</b></div><em>' +
    escape(objective()) +
    '</em><small>' +
    escape(event) +
    '</small></div>' +
    '<aside class="ij-crew"><strong>' +
    escape(s.twist < 0 ? sites[d.arena] : rules.twists[s.twist]) +
    '</strong>' +
    team +
    '</aside>' +
    (van
      ? '<aside class="ij-screen"><div class="ij-feed"></div><span>CAM ' +
        (door ? '• Door ' + door.num : '• Live') +
        '</span></aside>'
      : '') +
    '<aside class="ij-status' +
    (van ? ' ij-van' : '') +
    '"><b>' +
    escape(status) +
    '</b>' +
    (van
      ? ''
      : '<div class="ij-risk"><i style="width:' +
        Math.round(r.alert * 100) +
        '%"></i></div>') +
    '</aside>'
  return [act, spec, guide(), info]
}
