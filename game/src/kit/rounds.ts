import { chapter, stretch, progress, pace } from './checkpoints'
import { hats, type Player, type State } from './types'
import { picker, type Rules } from './rules'
import { el, escape, parts, read, save } from './menu'
import './rounds.css'

type Submit = (choice: string) => void
let phaseKey = ''
let selected = ''
let keyEvents: AbortController | undefined
let submit: Submit = () => {}
let previousButtons = 0
let previousClock = -1
let root: HTMLElement | undefined

function buttons() {
  const pad = navigator.getGamepads?.().find((p) => p && p.connected !== false)
  return (
    pad?.buttons.reduce(
      (mask, b, i) => (b.pressed ? mask | (1 << i) : mask),
      0,
    ) ?? 0
  )
}

function menuOpen() {
  return document.hidden || !!document.querySelector('#modal:not(:empty)')
}

// Only the human in last place can choose a versus twist. The other two
// players still see both options and the countdown in their own views.
function chooseAt(index: number) {
  if (!root || menuOpen()) return
  root.querySelectorAll<HTMLButtonElement>('[data-choice]')[index]?.click()
}

function installShortcuts() {
  previousButtons = buttons()
  keyEvents = new AbortController()
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || menuOpen()) return
      if (
        e.target instanceof Element &&
        e.target.closest('input,textarea,[contenteditable]')
      )
        return
      if (e.code === 'KeyE') chooseAt(0)
      if (e.code === 'KeyQ') chooseAt(1)
      if (e.code === 'KeyR')
        root?.querySelector<HTMLButtonElement>('#skipWarm')?.click()
    },
    { signal: keyEvents.signal },
  )
}

function label(p: Player) {
  return escape(p.profile.name) + (p.bot ? ' · Bot' : '')
}
function outcome(s: State, final: boolean) {
  if (s.game === 'Petty Gods' && s.data.free) return 'Daydream over'
  if (s.game === 'Pass the Smudge')
    return final ? 'Our gallery' : 'Gallery complete!'
  if (s.game === 'Rigged' && !final && !s.winner)
    return s.news.includes('+1') ? 'Flag shared!' : 'No points'
  if (s.winner === 'team') return final ? 'Team victory!' : 'Team wins!'
  if (!s.winner) return final ? 'So close!' : 'Time’s up!'
  if (s.winner === 'tie') return 'It’s a tie!'
  const winner = s.players.find((p) => p.id === s.winner)
  return winner ? escape(winner.profile.name) + ' wins!' : 'Round over!'
}

// Count once per result, including when a browser rejoins the same results
// screen. Room seat IDs are stable on a reload. A new match clears the marker.
function earn(me: Player, bonus: boolean) {
  const amount = bonus ? 2 : 1
  const reward = bonus ? '+2 parts · ' : '+1 part · '
  const marker = 'trio:reward:' + me.id
  let total = parts()
  let granted = false
  try {
    granted = sessionStorage.getItem(marker) === 'earned'
  } catch {}
  if (!granted) {
    total += amount
    save('parts', String(total))
    try {
      sessionStorage.setItem(marker, 'earned')
    } catch {}
  }
  const upcoming = 3 + Math.floor(total / 3)
  const unlocked = total >= 3 && total % 3 < amount ? hats[upcoming - 1] : ''
  if (unlocked) return reward + escape(unlocked) + ' unlocked!'
  if (hats[upcoming])
    return reward + (3 - (total % 3)) + ' until ' + escape(hats[upcoming])
  return reward + total + ' collected'
}

function keyHint(index: number) {
  const device =
    document.querySelector<HTMLElement>('.pt-input')?.dataset.device
  if (device === 'touch') return ''
  const code = device === 'pad' ? ['X / □', 'B / ○'] : ['E', 'Q']
  return `<kbd aria-hidden="true">${code[index]}</kbd>`
}

function resultView(
  s: State,
  me: Player,
  fact: (p: Player) => string,
  rules?: Rules,
) {
  const points = (p: Player) => (rules?.total ? p.score : p.rounds)
  const gods = s.game === 'Petty Gods',
    sandbox = gods && s.data.free
  const unit =
    s.game === 'Spin Cycle'
      ? 'leg'
      : gods
        ? 'villager'
        : rules?.total
          ? s.game === 'Fishy Business'
            ? 'coin'
            : s.game === 'Side Hustle'
              ? 'dollar'
              : 'point'
          : s.game === 'Inside Job'
            ? 'job'
            : s.game === 'Deep Trouble'
              ? 'dig'
              : s.game === 'Meltdown'
                ? 'tub'
                : 'win'
  const standings = sandbox
    ? s.players
    : [...s.players].sort(
        (a, b) =>
          points(b) - points(a) ||
          Number(b.id === s.winner) - Number(a.id === s.winner),
      )
  const bonus = s.game === 'Inside Job' && s.data.best >= 4
  const reason =
    s.game === 'Spin Cycle'
      ? s.winner === 'team'
        ? 'All four chapters • Everyone made it out!'
        : s.news
      : gods
        ? sandbox
          ? 'Your little people wave goodbye'
          : standings[0].score === standings[1].score
            ? 'Tribes share the lead'
            : 'Biggest tribe • ' +
              standings[0].score +
              ' villagers • ' +
              (standings[0].score - standings[1].score) +
              ' ahead'
        : s.game === 'Inside Job'
          ? me.rounds +
            ' / 9 jobs • ' +
            (me.rounds < 5
              ? 'Reach the loot target in 5 jobs'
              : bonus
                ? 'Bonus haul! Best score ' + s.data.best
                : 'The crew got away!')
          : s.game === 'Deep Trouble'
            ? me.rounds +
              ' / 9 digs • ' +
              (me.rounds >= 5
                ? 'You got the haul home!'
                : 'Need 5 with gems and a survivor')
            : s.game === 'Meltdown'
              ? s.data.won
                ? me.rounds >= 5
                  ? 'The beach is open!'
                  : 'You needed five tubs'
                : s.data.reason || 'Save the last truck to win'
              : s.game === 'Side Hustle'
                ? 'Sunset • $' +
                  standings[0].score +
                  ' after costs • ' +
                  (standings[0].score === standings[1].score
                    ? 'Tied at the top'
                    : '$' +
                      (standings[0].score - standings[1].score) +
                      ' ahead')
                : ''
  const rows = standings
    .map((p) => {
      const won = p.id === s.winner || s.winner === 'team'
      return `<div class="pt-score-row ${won ? 'pt-winner' : ''}">
      <strong>${label(p)}</strong><span>${escape(fact(p))}</span>
      ${sandbox || rules?.unscored ? '' : `<b>${points(p)} ${unit}${points(p) === 1 ? '' : 's'}</b>`}
    </div>`
    })
    .join('')
  return `<section class="pt-end panel">
      <div class="eyebrow">${escape(s.game)} · Results</div>
      <h2>${outcome(s, true)}</h2>
      ${reason ? '<strong class="pt-reason">' + escape(reason) + '</strong>' : ''}
      <div class="pt-standings">${rows}</div>
      ${sandbox ? '' : '<div class="pt-reward">✦ ' + earn(me, bonus) + '</div>'}
      <div class="row">
        <button data-choice="again" class="primary">${keyHint(0)} Again</button>
        <button data-choice="board" class="teal">${keyHint(1)} Boardwalk</button>
      </div>
      <small class="pt-voters" aria-live="polite"></small>
    </section>`
}

function twistView(s: State, me: Player, rules: Rules) {
  const chooser = picker(s, rules)
  const canPick = rules.coop || me.id === chooser.id
  const title =
    s.game === 'Spin Cycle' && s.round % 6 === 0
      ? ['Runaway Sock', 'Hot Press', 'Lint Monster'][s.round / 6 - 1] +
        ' • Vote'
      : rules.coop
        ? 'Vote together'
        : canPick
          ? 'Pick a twist'
          : escape(chooser.profile.name) + ' picks'
  const options = s.options
    .map(
      (id, i) => `
    <button data-choice="${i}" class="pt-twist" ${canPick ? '' : 'disabled'}>
      <span class="pt-picture" aria-hidden="true">${escape(rules.pictures[id])}</span>
      <span>${canPick ? keyHint(i) : ''} ${escape(rules.twists[id])}</span>
    </button>`,
    )
    .join('')
  let recap = 'Round ' + s.round + ' · ' + outcome(s, false)
  if (s.game === 'Spin Cycle') {
    const d = progress()
    const saved = d.next > s.round ? 'Saved' : 'Save unavailable'
    const best = d.records[s.round - 1]
    recap =
      'Ch ' +
      chapter(s.round) +
      ' • ' +
      stretch(s.round) +
      '/6 • ' +
      saved +
      (best ? ' • Best ' + pace(best) : '')
  }
  return `<section class="pt-interlude">
    <div class="pt-recap">${recap}</div>
    <span class="pt-why">${escape(s.news)}</span>
    <h2>${title} <span id="twistClock"></span></h2>
    <div class="pt-choices">${options}</div>
    <small class="pt-voters" aria-live="polite"></small>
  </section>`
}

// Called once per rendered frame. Keep the same buttons under the pointer
// while votes and countdowns arrive over the wire.
export function rounds(
  s: State,
  me: Player,
  rules: Rules | undefined,
  choose: Submit,
  fact: (p: Player) => string,
): boolean {
  const mount = el('rounds')
  const interrupt = s.phase === 'twist' || s.phase === 'results'
  const key = [s.game, s.phase, s.round, me.id, !!rules].join('|')
  submit = choose
  if (key !== phaseKey || root !== mount) {
    keyEvents?.abort()
    root = mount
    phaseKey = key
    previousClock = -1
    selected = ''
    mount.replaceChildren()
    mount.classList.toggle('pt-break', interrupt)
    const trained = 'trained:' + s.game
    if (s.phase === 'play') {
      save(trained, 'yes')
      try {
        sessionStorage.removeItem('trio:reward:' + me.id)
      } catch {}
    }
    if (s.phase === 'warm' && read(trained)) {
      mount.innerHTML = '<button id="skipWarm">Skip warm-up</button>'
      el('skipWarm').onclick = () => submit('skip')
    }
    if (s.phase === 'twist' && rules) mount.innerHTML = twistView(s, me, rules)
    if (s.phase === 'results') mount.innerHTML = resultView(s, me, fact, rules)
    if (mount.childElementCount) {
      for (const button of mount.querySelectorAll<HTMLButtonElement>(
        '[data-choice]',
      )) {
        button.onclick = () => submit(button.dataset.choice!)
      }
      installShortcuts()
    }
  }

  if (mount.childElementCount) {
    const down = buttons(),
      edge = down & ~previousButtons
    previousButtons = down
    if (edge && !menuOpen()) {
      if (edge & 4) chooseAt(0)
      else if (edge & 2) chooseAt(1)
      else if (edge & 8)
        mount.querySelector<HTMLButtonElement>('#skipWarm')?.click()
    }
  }

  if (s.phase === 'warm' && me.vote === 'skip') {
    const skip = mount.querySelector<HTMLButtonElement>('#skipWarm')
    if (skip && !skip.disabled) {
      skip.disabled = true
      skip.textContent = 'Ready!'
    }
  }
  if (!interrupt || !mount.childElementCount) return interrupt

  if (s.phase === 'twist' && previousClock !== Math.ceil(s.time)) {
    previousClock = Math.ceil(s.time)
    el('twistClock').textContent = previousClock + 's'
  }
  const votes = s.players.map((p) => [p.id, p.bot, p.vote])
  const signature = JSON.stringify(votes)
  if (signature !== selected) {
    selected = signature
    for (const button of mount.querySelectorAll<HTMLButtonElement>(
      '[data-choice]',
    )) {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.choice === me.vote),
      )
    }
    const report = mount.querySelector<HTMLElement>('.pt-voters')!
    if (s.phase === 'results') {
      const waiting = s.players.filter((p) => !p.bot && !p.vote)
      report.textContent =
        me.vote && waiting.length
          ? 'Waiting for ' + waiting.map((p) => p.profile.name).join(' & ')
          : ''
    } else if (rules?.coop) {
      report.textContent = s.options
        .map(
          (_, i) =>
            s.players
              .filter((p) => !p.bot && p.vote === String(i))
              .map((p) => p.profile.name)
              .join(', ') || '—',
        )
        .join('　 /　 ')
    }
  }
  return true
}
