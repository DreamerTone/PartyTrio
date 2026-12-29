import { animals, hats, type Profile } from './types'
import { sound, volume } from './sound'
export const el = (id: string) => document.getElementById(id)!
export const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const icons = {
  arrow: 'M15 5l-7 7 7 7',
  dice: 'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3ZM8 8h.2M16 8h.2M8 16h.2M16 16h.2M12 12h.2',
  sound: 'M3 9h4l6-5v16l-6-5H3ZM17 8q4 4 0 8M20 5q6 7 0 14',
  mute: 'M3 9h4l6-5v16l-6-5H3ZM17 9l6 6m0-6l-6 6',
  menu: 'M5 6h14M5 12h14M5 18h14',
  people:
    'M2 20v-2a6 5 0 0 1 12 0v2ZM12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM16 4a3 3 0 0 1 0 6M17 13q5 0 5 7h-4',
  plus: 'M12 4v16M4 12h16',
  link: 'M9 8l3-3a5 5 0 1 1 7 7l-3 3M15 16l-3 3a5 5 0 1 1-7-7l3-3M8 16l8-8',
}
export const icon = (id: keyof typeof icons, flip = false) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" style="transform:scaleX(${flip ? -1 : 1})" aria-hidden="true"><path d="${icons[id]}"/></svg>`
export const rotate =
  '<div id="rotate" class="pill">Turn sideways to play ↻</div>'
const choice = (label: string) =>
  `<div class="picker"><button id="${label}Prev" aria-label="Previous ${label}">${icon('arrow')}</button><span id="${label}"></span><button id="${label}Next" aria-label="Next ${label}">${icon('arrow', true)}</button></div>`
const names = [
  'Sunny',
  'Mochi',
  'Chip',
  'Waffles',
  'Mango',
  'Pickle',
  'Bean',
  'Squish',
  'Pogo',
  'Noodle',
]
const rand = (n: number) => Math.floor(Math.random() * n)
export function read(key: string) {
  try {
    return localStorage.getItem('trio:' + key)
  } catch {
    return null
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem('trio:' + key, value)
  } catch {}
}
export const parts = () => Number(read('parts') || 0)
export const profile: Profile = JSON.parse(read('profile') || 'null') || {
  name: names[rand(names.length)],
  animal: 0,
  hat: 0,
}
export function setVolume() {
  const set = (v: number) => {
    volume(v)
    save('volume', String(v))
    el('audio').innerHTML = icon(v ? 'sound' : 'mute')
  }
  const range = el('volume') as HTMLInputElement
  range.value = read('volume') ?? '0.38'
  set(+range.value)
  range.oninput = () => set(+range.value)
  el('audio').onclick = () => (el('volumeBox').hidden = !el('volumeBox').hidden)
}
export const audio = `<button class="round" id="audio" aria-label="Volume"></button>`
export const volumeBox =
  '<div id="volumeBox" class="panel" hidden><label for="volume">Volume</label><input id="volume" type="range" min="0" max="1" step=".01"></div>'
export function setup(
  start: (mode: 'join' | 'solo' | 'host', code: string) => void,
) {
  const param =
    new URL(location.href).searchParams.get('room')?.toUpperCase() || ''
  const invited = /^[A-Z0-9]{5}$/.test(param)
  el('ui').innerHTML = `${rotate}<div class="corner">${audio}</div>${volumeBox}
 <div id="setup"><h1 id="logo">PARTY <span>TRIO</span></h1>
 <div id="custom" class="panel">
 <div class="field"><label for="name">Your name</label><div class="row"><input id="name" maxlength="14" autocomplete="off" spellcheck="false"><button id="random" aria-label="Randomize">${icon('dice')}</button></div></div>
 <div class="picker"><label>Animal</label>${choice('animal')}</div>
 <div class="picker"><label>Hat</label>${choice('hat')}</div>
 <div class="line"></div>
 <button id="make" class="primary">${icon('people')} Make a room</button>
 <div class="row" id="options"><button class="teal" id="join">Join room</button><button id="solo">Play solo</button></div>
 <div id="joinRow" hidden class="row"><button aria-label="Back" id="back">${icon('arrow')}</button><input id="code" placeholder="CODE" aria-label="Room code" maxlength="5"><button id="go" class="teal">Join</button></div>
 </div></div>`
  const field = el('name') as HTMLInputElement,
    code = el('code') as HTMLInputElement
  field.value = profile.name
  const count = Math.min(hats.length, 3 + Math.floor(parts() / 3))
  const refresh = () => {
    el('animal').textContent = animals[profile.animal]
    el('hat').textContent = hats[profile.hat]
  }
  refresh()
  for (const k of ['animal', 'hat'] as const) {
    const max = k === 'animal' ? animals.length : count
    for (const m of [-1, 1])
      el(k + (m === 1 ? 'Next' : 'Prev')).onclick = () => {
        profile[k] = (profile[k] + m + max) % max
        refresh()
      }
  }
  el('random').onclick = () => {
    profile.animal = rand(animals.length)
    profile.hat = rand(count)
    field.value = names[rand(names.length)]
    refresh()
  }
  const enter = (mode: 'solo' | 'host' | 'join') => {
    profile.name = field.value.trim() || 'Sunny'
    save('profile', JSON.stringify(profile))
    const id =
      mode === 'join'
        ? code.value.trim().toUpperCase()
        : Array.from(
            { length: 5 },
            () => 'ABCDEFGHJKMNPQRSTVWXYZ23456789'[rand(30)],
          ).join('')
    if (!/^[A-Z0-9]{5}$/.test(id)) {
      code.value = ''
      code.placeholder = '5 letters'
      code.focus()
      return
    }
    start(mode, id)
  }
  el('make').onclick = () => enter('host')
  el('solo').onclick = () => enter('solo')
  el('go').onclick = () => enter('join')
  el('join').onclick = () => {
    el('options').hidden = true
    el('joinRow').hidden = false
    code.focus()
  }
  el('back').onclick = () => {
    el('options').hidden = false
    el('joinRow').hidden = true
  }
  code.onkeydown = (e) => {
    if (e.key === 'Enter') enter('join')
  }
  if (invited) {
    code.value = param
    el('options').hidden = true
    el('joinRow').hidden = false
    if (
      (
        performance.getEntriesByType(
          'navigation',
        )[0] as PerformanceNavigationTiming
      )?.type === 'reload' &&
      sessionStorage.getItem('trio:seat:' + param)
    )
      enter('join')
  }
}
window.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('button')) sound('click')
})
