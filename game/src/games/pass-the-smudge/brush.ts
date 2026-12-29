import type { Input } from '../../kit/types'
import { sound } from '../../kit/sound'
import { clamp } from '../../kit/rules'
import { colors, decode, encode, type Dot, type Stroke } from './sketch'
import { paint, sheet, damage } from './paint'

// Paint locally at pointer speed. Only the latest compressed postcard travels
// with the regular controls, so a slow connection never stalls a pencil.
export function brush(root: HTMLElement) {
  const paper = sheet(),
    src = sheet()
  paper.id = 'paper'
  const cursor = document.createElement('i')
  cursor.className = 'nib'
  const frame = document.createElement('div')
  frame.className = 'paper-frame'
  const palette = document.createElement('div')
  palette.className = 'paints'
  const ink = colors.map((c, i) => {
    const dab = document.createElement('span')
    dab.style.backgroundColor = c
    dab.dataset.index = String(i)
    dab.onpointerdown = (e) => {
      if (!active || pen) return
      e.preventDefault()
      choose(i)
      sound('pop')
    }
    palette.append(dab)
    return dab
  })
  frame.append(paper, cursor, palette)
  root.append(frame)
  const field = document.createElement('input')
  field.id = 'customPrompt'
  field.placeholder = 'Type a silly subject or leave blank'
  field.maxLength = 42
  field.autocomplete = 'off'
  field.onkeydown = (e) => {
    if (e.key === 'Enter') field.blur()
  }
  root.append(field)
  const events = new AbortController()
  let text = '',
    key = '',
    active = false,
    editing = false,
    changed = false,
    line: Stroke | undefined
  let id = -1,
    pen = false,
    down = false,
    elapsed = 0
  let color = 0,
    x = 128,
    y = 96
  let strokes: Stroke[] = []
  function choose(next: number) {
    color = next
    cursor.style.backgroundColor = colors[color]
    ink.forEach((e, i) => e.classList.toggle('chosen', i === color))
  }
  function redraw() {
    changed = true
    paint(paper, strokes)
  }
  function add(dot: Dot) {
    if (!line) return
    const pts = line.dots,
      last = pts.at(-1)
    if (
      last &&
      Math.hypot(last[0] - dot[0], last[1] - dot[1]) < 0.78 &&
      Math.abs(last[2] - dot[2]) < 1
    )
      return
    pts.push(dot)
    changed = true
  }
  function start() {
    line = { color, dots: [] }
    strokes.push(line)
    sound('brush')
  }
  function point(e: PointerEvent) {
    const r = paper.getBoundingClientRect()
    x = clamp(((e.clientX - r.left) / r.width) * 256, 0, 255)
    y = clamp(((e.clientY - r.top) / r.height) * 192, 0, 191)
    add([x, y, pen ? Math.max(0, Math.min(7, e.pressure * 8)) : 2.9])
  }
  function end(e: PointerEvent) {
    if (e.pointerId !== id) return
    pen = false
    id = -1
    line = undefined
  }
  // A palm beside the sheet must not trigger the thumbstick or Undo either.
  const guard = (e: PointerEvent) => {
    if (pen && e.pointerType === 'touch') {
      e.stopImmediatePropagation()
      if (e.cancelable) e.preventDefault()
    }
  }
  for (const type of ['pointerdown', 'pointermove'] as const)
    window.addEventListener(type, guard, {
      capture: true,
      signal: events.signal,
    })
  paper.oncontextmenu = (e) => e.preventDefault()
  paper.onpointerdown = (e) => {
    if (!active) return
    e.preventDefault()
    if (e.button === 2) {
      choose((color + 1) % colors.length)
      sound('pop')
      return
    }
    if (e.pointerType !== 'pen' && id !== -1) return
    if (e.pointerType === 'pen' && id !== -1 && line === strokes.at(-1))
      strokes.pop()
    pen = e.pointerType === 'pen'
    id = e.pointerId
    if (e.isTrusted) paper.setPointerCapture(id)
    cursor.hidden = true
    start()
    point(e)
    redraw()
  }
  paper.onpointermove = (e) => {
    if (!active || id !== e.pointerId) return
    for (const p of e.getCoalescedEvents?.() || []) point(p)
    point(e)
    redraw()
  }
  paper.onpointerup = paper.onpointercancel = paper.onlostpointercapture = end
  function compress() {
    // Reduce the densest lines first. Keep stroke endpoints and tablet
    // pressure changes, and keep the full-resolution drawing on this device.
    let compact = strokes.map((l) => ({ ...l }))
    let data = encode(compact)
    while (data.length > 2400) {
      const most = Math.max(...compact.map((l) => l.dots.length))
      if (most < 4) {
        compact = compact.slice(0, -1)
      } else
        for (const l of compact)
          if (l.dots.length === most)
            l.dots = l.dots.filter((_, j) => j % 2 === 0 || j === most - 1)
      data = encode(compact)
    }
    return data
  }
  return {
    dispose() {
      events.abort()
    },
    show(k: string, mode: string, initial: string, effect: number, t: number) {
      active = mode === 'draw'
      editing = mode === 'write'
      field.hidden = !editing
      frame.hidden = !['draw', 'peek', 'guess'].includes(mode)
      palette.hidden = !active
      paper.style.pointerEvents = active ? 'auto' : 'none'
      if (key !== k) {
        key = k
        id = -1
        pen = false
        line = undefined
        down = false
        changed = false
        elapsed = 0
        cursor.hidden = true
        choose(0)
        x = 128
        y = 96
        field.value = text = ''
        strokes = decode(initial)
        paint(paper, strokes)
        if (mode === 'peek') paint(src, strokes)
      }
      if (mode === 'peek') damage(paper, src, effect, t)
    },
    sample(i: Input, held: boolean, dt: number, yaw: number) {
      if (editing) {
        if (text !== field.value) {
          text = field.value
          i.prompt = text
        }
        return
      }
      if (!active) return
      const ax = i.x * Math.cos(yaw) - i.z * Math.sin(yaw)
      const ay = i.x * Math.sin(yaw) + i.z * Math.cos(yaw)
      i.x = i.z = 0
      if (id === -1) {
        if (i.special) {
          choose((color + 1) % colors.length)
          sound('pop')
        }
        if (i.jump) {
          strokes.pop()
          line = undefined
          redraw()
          sound('click')
        }
        if (ax || ay || held || i.action) {
          cursor.hidden = false
          x = clamp(x + ax * dt * 128, 0, 255)
          y = clamp(y + ay * dt * 128, 0, 191)
          cursor.style.left = x / 2.56 + '%'
          cursor.style.top = y / 1.92 + '%'
        }
        if (held || i.action) {
          if (!down || !line) start()
          add([x, y, 3])
          redraw()
        } else line = undefined
        down = held
      }
      i.jump = i.action = i.special = false
      elapsed += dt
      if (changed || (elapsed > 0.45 && strokes.length)) {
        i.ink = compress()
        elapsed = 0
        changed = false
      }
    },
  }
}
