import { idle, type Input } from './types'
import './controls.css'

type Button = 'jump' | 'action' | 'special' | 'emote'
type Device = 'keys' | 'touch' | 'pad'
type Finger = { id: number; x: number; y: number }
const keyboard: Record<string, Button> = {
  KeyE: 'action',
  KeyQ: 'special',
  Space: 'jump',
}
const walk = ['KeyW', 'KeyA', 'KeyS', 'KeyD']
const arrows = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v))

function analog(x: number, z: number, dead: number) {
  const length = Math.hypot(x, z)
  if (length <= dead) return { x: 0, z: 0 }
  const strength = Math.min(1, (length - dead) / (1 - dead))
  return { x: (strength * x) / length, z: (strength * z) / length }
}

const connectedPad = () =>
  navigator.getGamepads?.().find((p) => p?.connected !== false && !!p)
const padMask = (pad: Gamepad) =>
  pad.buttons.reduce((bits, b, i) => (b.pressed ? bits | (1 << i) : bits), 0)

const jumpIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16L12 8L20 16M4 8L12 0L20 8"/></svg>'
const moodIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.5 14Q12 20 16.5 14M8.5 8V10M15.5 8V10"/></svg>'
const touchButton = (key: Button, label: string, icon = '') =>
  `<button type="button" data-pt-button="${key}" aria-label="${label}">${icon}<span>${label}</span></button>`

/** The caller consumes each edge once, even when two consecutive frames are
 * farther apart than a whole tap. Movement is already in world coordinates. */
export class Controls {
  studio = false
  forward = false
  driving = false
  fixed = false
  autoTurn = true
  yaw = 0
  pitch = 0.31
  device: Device = navigator.maxTouchPoints > 0 ? 'touch' : 'keys'
  private active = true
  private mouseAction?: number
  private ui = document.createElement('div')
  private hints: HTMLElement
  private stick: HTMLElement
  private nub: HTMLElement
  private events = new AbortController()
  private keys = new Set<string>()
  private buttons = new Map<number, HTMLElement>()
  private thumb?: Finger
  private look?: Finger
  private stickX = 0
  private stickZ = 0
  private padButtons = 0
  private started = false
  private blockedButtons = 0
  private blockedStick = false
  private pending = idle()
  private mood = 0
  private lastLook = -Infinity
  private trailing?: number
  private signature = ''
  private mouseX?: number
  private mouseY?: number

  constructor(parent: HTMLElement) {
    this.ui.className = 'pt-input'
    this.ui.innerHTML = `
      <div class="pt-hints"></div>
      <div class="pt-touch">
        <div class="pt-stick"><i></i></div>
        ${touchButton('emote', 'Emote', moodIcon)}
        ${touchButton('jump', 'Jump', jumpIcon)}
        ${touchButton('special', 'Special')}
        ${touchButton('action', 'Action')}
      </div>`
    parent.append(this.ui)
    this.stick = this.ui.querySelector('.pt-stick')!
    this.nub = this.stick.querySelector('i')!
    this.hints = this.ui.querySelector('.pt-hints')!
    const options = { signal: this.events.signal }
    window.addEventListener('keydown', this.keyDown, options)
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), options)
    window.addEventListener('pointerdown', this.pointerDown, options)
    window.addEventListener('pointermove', this.pointerMove, options)
    for (const type of [
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ] as const)
      window.addEventListener(type, (e) => this.release(e.pointerId), options)
    window.addEventListener(
      'contextmenu',
      (e) => {
        if (this.active && !this.blocked(e.target)) e.preventDefault()
      },
      options,
    )
    window.addEventListener('blur', this.reset, options)
    window.addEventListener('pagehide', this.reset, options)
    document.addEventListener('visibilitychange', this.reset, options)
    this.update('', '')
  }

  get enabled() {
    return this.active
  }
  set enabled(value: boolean) {
    if (this.active === value) return
    this.active = value
    this.ui.hidden = !value
    this.reset()
  }
  face(angle: number) {
    this.trailing = undefined
    this.yaw = angle
    this.pitch = 0.31
  }
  dispose() {
    this.enabled = false
    this.events.abort()
    this.ui.remove()
  }

  private reset = () => {
    this.keys.clear()
    this.mouseAction = undefined
    this.padButtons = 0
    // A controller stays physically pressed through a menu, unlike a
    // cancelled touch. Never turn a vote or a resume into the next action.
    const pad = this.started ? connectedPad() : undefined
    this.blockedButtons = pad ? padMask(pad) : 0
    this.blockedStick = !!pad && Math.hypot(pad.axes[0], pad.axes[1]) > 0.17
    this.pending = idle()
    this.trailing = undefined
    this.mouseX = this.mouseY = undefined
    this.look = undefined
    if (this.thumb) this.release(this.thumb.id)
    for (const id of this.buttons.keys()) this.release(id)
  }

  private blocked(target: EventTarget | null) {
    return (
      target instanceof Element &&
      !!target.closest(
        '#ui, input, select, textarea, [contenteditable], button, a, [data-no-look]',
      )
    )
  }

  private press(key: Button, emote = 0) {
    if (key === 'emote') {
      this.mood = emote || (this.mood % 4) + 1
      this.pending.emote = this.mood
    } else this.pending[key] = true
  }

  private keyDown = (e: KeyboardEvent) => {
    if (
      !this.active ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      this.blocked(e.target)
    )
      return
    const code = e.code
    const emote = /^(Digit|Numpad)[1-4]$/.test(code)
      ? Number(code.slice(-1))
      : 0
    if (
      !walk.includes(code) &&
      !arrows.includes(code) &&
      !keyboard[code] &&
      !emote
    )
      return
    e.preventDefault()
    if (e.repeat) return
    this.device = 'keys'
    this.keys.add(code)
    if (emote) this.press('emote', emote)
    else if (keyboard[code]) this.press(keyboard[code])
  }

  private pointerDown = (e: PointerEvent) => {
    if (!this.active || !(e.target instanceof Element)) return
    const target = e.target
    const button = target.closest<HTMLElement>('[data-pt-button]')
    if (!button && this.blocked(target)) return
    e.preventDefault()
    if (button) {
      this.press(button.dataset.ptButton as Button)
      this.buttons.set(e.pointerId, button)
      button.classList.add('pt-held')
    } else if (e.pointerType === 'mouse') {
      this.device = 'keys'
      if (e.button === 0) {
        this.press('action')
        this.mouseAction = e.pointerId
      }
      if (e.button === 2) this.press('special')
      return
    } else {
      this.device = 'touch'
      this.ui.dataset.device = 'touch'
      const finger = { id: e.pointerId, x: e.clientX, y: e.clientY }
      if (finger.x < window.innerWidth / 2) {
        if (this.thumb) return
        this.thumb = finger
        this.stick.classList.add('pt-held')
        this.stick.style.left = finger.x + 'px'
        this.stick.style.top = finger.y + 'px'
      } else {
        if (this.look) return
        this.look = finger
      }
    }
    if (target.hasPointerCapture?.(e.pointerId) === false && e.isTrusted)
      target.setPointerCapture(e.pointerId)
  }

  private turn(dx: number, dy: number) {
    if (this.fixed || (!dx && !dy)) return
    this.lastLook = performance.now()
    this.trailing = undefined
    this.yaw -= dx
    this.pitch = clamp(this.pitch + dy, 0.06, 1.05)
  }
  private pointerMove = (e: PointerEvent) => {
    if (!this.active) return
    if (this.thumb?.id === e.pointerId) {
      const radius = this.stick.offsetWidth * 0.38 || 40
      const d = analog(
        (e.clientX - this.thumb.x) / radius,
        (e.clientY - this.thumb.y) / radius,
        0.065,
      )
      this.stickX = d.x
      this.stickZ = d.z
      this.nub.style.transform = `translate(${d.x * radius}px,${d.z * radius}px)`
    } else if (this.look?.id === e.pointerId) {
      const dx = e.clientX - this.look.x,
        dy = e.clientY - this.look.y
      this.look.x = e.clientX
      this.look.y = e.clientY
      this.turn((dx * 4.2) / innerWidth, (dy * 1.65) / innerHeight)
    } else if (e.pointerType === 'mouse') {
      const dx = e.clientX - (this.mouseX ?? e.clientX),
        dy = e.clientY - (this.mouseY ?? e.clientY)
      this.mouseX = e.clientX
      this.mouseY = e.clientY
      if (this.blocked(e.target) || !(dx || dy)) return
      this.device = 'keys'
      this.turn(dx * 0.005, dy * 0.0035)
    }
  }
  private release(id: number) {
    if (this.mouseAction === id) this.mouseAction = undefined
    if (this.thumb?.id === id) {
      this.thumb = undefined
      this.stickX = this.stickZ = 0
      this.stick.style.removeProperty('left')
      this.stick.style.removeProperty('top')
      this.stick.classList.remove('pt-held')
      this.nub.style.removeProperty('transform')
    }
    if (this.look?.id === id) this.look = undefined
    this.buttons.get(id)?.classList.remove('pt-held')
    this.buttons.delete(id)
  }

  private readPad(dt: number) {
    const pad = connectedPad()
    if (!pad) {
      this.blockedStick = false
      this.blockedButtons = this.padButtons = 0
      return
    }
    const move = analog(pad.axes[0] || 0, pad.axes[1] || 0, 0.17)
    if (!move.x && !move.z) this.blockedStick = false
    if (this.blockedStick) move.x = move.z = 0
    const look = analog(pad.axes[2] || 0, pad.axes[3] || 0, 0.17)
    const pressed = padMask(pad)
    this.blockedButtons &= pressed
    const down = pressed & ~this.blockedButtons
    const edges = down & ~this.padButtons
    this.padButtons = down
    if (edges || move.x || move.z || look.x || look.z) this.device = 'pad'
    if (edges & 1) this.press('jump')
    if (edges & 2) this.press('special')
    if (edges & 4) this.press('action')
    for (let i = 0; i < 4; i++)
      if (edges & (1 << (12 + i))) this.press('emote', i + 1)
    this.turn(look.x * dt * 3.6, look.z * dt * 1.8)
    return move
  }

  read(dt: number): Input {
    if (!this.active || document.hidden) return idle()
    this.started = true
    dt = clamp(dt, 0, 0.12)
    const pad = this.readPad(dt)
    const pressed = (i: number) =>
      Number(this.keys.has(walk[i]) || this.keys.has(arrows[i]))
    const keys = analog(pressed(3) - pressed(1), pressed(2) - pressed(0), 0)
    const move =
      pad && (pad.x || pad.z)
        ? pad
        : this.thumb
          ? { x: this.stickX, z: this.stickZ }
          : keys
    const input = this.pending
    this.pending = idle()

    if (this.fixed) {
      this.face(0)
      input.x = move.x
      input.z = move.z
      return input
    }

    // Keep a held stick direction stable. On release, ease behind the last
    // heading, taking the short arc even across the -pi/+pi seam.
    const moving = !!(move.x || move.z)
    const auto =
      this.autoTurn && !this.look && performance.now() - this.lastLook > 1000
    if (this.forward && auto && !moving) this.trailing = 0
    if (!moving && auto && this.trailing !== undefined) {
      const delta = this.trailing - this.yaw
      this.yaw +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 4))
    }
    if (auto && this.trailing !== undefined)
      this.pitch += (0.31 - this.pitch) * (1 - Math.exp(-dt * 3))
    if (this.studio) {
      // Walk alongside the paintings without swinging the camera behind
      // the easels. The painting cursor must never steer the camera.
      this.trailing = undefined
      if (
        document.body.dataset.paint !== 'gallery' &&
        document.body.dataset.paint !== 'walk'
      )
        this.face(0)
      this.yaw = clamp(this.yaw, -0.48, 0.48)
      this.pitch = clamp(this.pitch, 0.15, 0.43)
      if (auto) {
        this.yaw *= Math.exp(-dt * 4)
        this.pitch += (0.31 - this.pitch) * (1 - Math.exp(-dt * 4))
      }
    }
    if (this.driving) {
      // Look input rotates the camera. Gas and steering stay vehicle-relative.
      this.trailing = undefined
      this.pitch = clamp(this.pitch, 0.12, 0.71)
      this.yaw = clamp(this.yaw, -0.77, 0.77)
      if (auto) {
        this.yaw *= Math.exp(-dt * 5)
        this.pitch += (0.31 - this.pitch) * (1 - Math.exp(-dt * 5))
      }
      input.x = move.x
      input.z = move.z
      return input
    }
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    input.x = c * move.x + s * move.z
    input.z = c * move.z - s * move.x
    if (moving && !this.look) this.trailing = Math.atan2(-input.x, -input.z)
    return input
  }

  get holdingAction() {
    return (
      this.mouseAction !== undefined ||
      this.keys.has('KeyE') ||
      Boolean(this.padButtons & 4) ||
      [...this.buttons.values()].some((b) => b.dataset.ptButton === 'action')
    )
  }

  update(action: string, special: string, jump = 'Jump') {
    const sig = JSON.stringify([this.device, this.fixed, action, special, jump])
    if (sig === this.signature) return
    this.signature = sig
    this.ui.dataset.device = this.device
    const setLabel = (key: Button, text: string) => {
      const button = this.ui.querySelector<HTMLElement>(
        `[data-pt-button="${key}"]`,
      )!
      button.hidden = !text
      button.setAttribute('aria-label', text)
      button.querySelector('span')!.textContent = text
    }
    setLabel('jump', jump)
    setLabel('action', action)
    setLabel('special', special)
    const pad = this.device === 'pad'
    this.hints.replaceChildren()
    for (const [key, verb] of [
      [pad ? 'L stick' : 'WASD', jump === 'Undo' ? 'Brush' : 'Move'],
      [
        pad ? 'R stick' : 'Mouse',
        jump === 'Undo' ? (pad ? '' : 'Draw') : this.fixed ? '' : 'Look',
      ],
      [pad ? 'A / ×' : 'Space', jump],
      [pad ? 'X / □' : 'E', action],
      [pad ? 'B / ○' : 'Q', special],
      [pad ? 'D-pad' : '1–4', 'Emote'],
    ]) {
      if (!verb) continue
      const hint = document.createElement('span')
      if (key === (pad ? 'X / □' : 'E')) hint.className = 'pt-action-key'
      const cap = document.createElement('kbd')
      cap.textContent = key
      hint.append(cap, verb)
      this.hints.append(hint)
    }
  }
}
