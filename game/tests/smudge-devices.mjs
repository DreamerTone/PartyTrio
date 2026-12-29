// node tests/smudge-devices.mjs [phone|ipad|keyboard|controller|pen]
// The same clock and drawing helpers are used in the multiplayer suite.
import { harness } from './browsers.mjs'
import { decode } from '../src/games/pass-the-smudge/sketch.ts'
import assert from 'node:assert/strict'

export const game = 'Pass the Smudge'
export const config = { polling: 25, timeout: 16000 }
export const state = (page) => page.evaluate(() => trio.state)

// Waiting for a human action and moving time forward are deliberately
// separate: guest inputs need time to traverse the local PeerJS channels.
export async function step(host, ticks) {
  const checkpoint = await host.evaluate(
    (n) => {
      const { frame, phase } = trio.state
      trio.advance(n)
      return [frame + n, phase]
    },
    Math.max(2, Math.ceil(ticks)),
  )
  await host.waitForFunction(
    ([goal, phase]) => trio.state.frame >= goal || trio.state.phase !== phase,
    checkpoint,
    config,
  )
}

export async function sync(pages, phase, stage, pass) {
  await Promise.all(
    pages.map((page) =>
      page.waitForFunction(
        ({ phase, stage, pass }) => {
          const s = window.trio?.state
          return (
            s?.phase === phase &&
            (!stage || s.data?.stage === stage) &&
            (pass === undefined || s.data.pass === pass)
          )
        },
        { phase, stage, pass },
        config,
      ),
    ),
  )
}

export async function turn(pages, phase, stage, pass) {
  const host = pages[0]
  const s = await state(host)
  const seconds =
    s.phase === 'warm' && s.data.stage === 'draw' ? s.time - 6 : s.time
  await step(host, seconds * 30 + 2)
  await sync(pages, phase, stage, pass)
  await Promise.all(
    pages.map((p) =>
      p.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => resolve())),
      ),
    ),
  )
}

export async function settle(pages, frames = 3) {
  await pages[0].waitForTimeout(pages.length === 1 ? 85 : 270)
  await step(pages[0], frames)
}

function init() {
  const frame = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (fn) =>
    frame(() => setTimeout(() => fn(performance.now()), 130))
  window.pad = {
    connected: true,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  }
  navigator.getGamepads = () => [pad]
}

export async function controls(page, device) {
  const touch = device === 'touch' || device === 'pen'
  const { width, height } = page.viewportSize()
  const cdp = touch ? await page.context().newCDPSession(page) : null
  const finger = (type, ...touchPoints) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const held = new Set()
  let touching = false
  async function move(x, z) {
    if (touch) {
      const home = { x: width * 0.085, y: height * 0.66 }
      if (!x && !z) {
        if (touching) await finger('touchEnd')
        touching = false
      } else {
        if (!touching) await finger('touchStart', home)
        touching = true
        await finger('touchMove', { x: home.x + x * 65, y: home.y + z * 65 })
      }
    } else if (device === 'pad') {
      await page.evaluate(([x, z]) => (pad.axes = [x, z, 0, 0]), [x, z])
    } else {
      const keys = { w: z < -0.38, a: x < -0.38, s: z > 0.38, d: x > 0.38 }
      for (const k of Object.keys(keys))
        if (keys[k] && !held.has(k)) {
          held.add(k)
          await page.keyboard.down(k)
        }
      for (const k of held)
        if (!keys[k]) {
          held.delete(k)
          await page.keyboard.up(k)
        }
    }
  }
  const stop = () => move(0, 0)
  async function button(n, value) {
    await page.evaluate(
      ([n, v]) => (pad.buttons[n] = { pressed: v, value: +v }),
      [n, value],
    )
  }
  async function tap(key) {
    if (touch) {
      await stop()
      const target = page.locator('[data-pt-button="' + key + '"]')
      await target.waitFor({ state: 'visible', timeout: 5000 })
      const box = await target.boundingBox()
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    } else if (device === 'pad') {
      const n = { jump: 0, special: 1, action: 2 }[key]
      await button(n, true)
      await page.waitForTimeout(120)
      await button(n, false)
    } else
      await page.keyboard.press(
        { jump: 'Space', action: 'e', special: 'q' }[key],
      )
  }
  async function penStroke() {
    // Exercise coalesced samples and an overlapping palm on the same canvas.
    await page.locator('#paper').evaluate((canvas) => {
      const r = canvas.getBoundingClientRect()
      function event(type, x, y, pressure, pointerType = 'pen') {
        return new PointerEvent(type, {
          pointerType,
          pointerId: pointerType === 'pen' ? 12 : 13,
          pressure,
          buttons: type === 'pointerup' ? 0 : 1,
          bubbles: true,
          cancelable: true,
          clientX: r.left + x * r.width,
          clientY: r.top + y * r.height,
        })
      }
      canvas.dispatchEvent(event('pointerdown', 0.14, 0.52, 0.2))
      canvas.dispatchEvent(event('pointerdown', 0.1, 0.93, 0.5, 'touch'))
      canvas.dispatchEvent(event('pointermove', 0.9, 0.93, 0.5, 'touch'))
      canvas.dispatchEvent(event('pointerup', 0.9, 0.93, 0, 'touch'))
      const move = event('pointermove', 0.84, 0.52, 0.86)
      Object.defineProperty(move, 'getCoalescedEvents', {
        value: () => [
          event('pointermove', 0.32, 0.45, 0.24),
          event('pointermove', 0.48, 0.23, 0.38),
          event('pointermove', 0.67, 0.44, 0.85),
          move,
        ],
      })
      canvas.dispatchEvent(move)
      canvas.dispatchEvent(event('pointerup', 0.84, 0.52, 0))
    })
  }
  async function draw(pass) {
    const paper = page.locator('#paper')
    await paper.waitFor({ state: 'visible', timeout: 5500 })
    if (device === 'pad') {
      await button(2, true)
      for (const [x, z] of [
        [1, -0.6],
        [0.75, 0.9],
        [-1, 0.2],
      ]) {
        await move(x, z)
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              ),
            ),
        )
        await settle([page], 5)
      }
      await button(2, false)
      await stop()
      return
    }
    if (device === 'pen') return penStroke()
    const box = await paper.boundingBox()
    const variant = (pass % 4) * 0.04
    const points = [
      [0.18, 0.66],
      [0.32, 0.3],
      [0.42, 0.45],
      [0.59, 0.24 + variant],
      [0.82, 0.54],
      [0.57, 0.74],
      [0.18, 0.66],
    ].map(([x, y]) => ({ x: box.x + x * box.width, y: box.y + y * box.height }))
    if (touch) {
      await finger('touchStart', points[0])
      for (const p of points.slice(1)) await finger('touchMove', p)
      await finger('touchEnd')
    } else {
      await page.mouse.move(points[0].x, points[0].y)
      await page.mouse.down()
      for (const p of points.slice(1)) await page.mouse.move(p.x, p.y)
      await page.mouse.up()
    }
  }
  return { move, stop, tap, draw, device }
}

export async function paper(pages, bindings) {
  const s = await state(pages[0])
  const close = s.players
    .slice(0, pages.length)
    .every((p, n) => Math.hypot(p.x - [0, -6, 6][n], p.z + 3) <= 2.6)
  if (!close) {
    await Promise.all(bindings.map((b) => b.move(0, -1)))
    await settle(pages, 19)
    await Promise.all(bindings.map((b) => b.stop()))
    await settle(pages)
  }
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(
        () => {
          const canvas = document.querySelector('#paper')
          return canvas?.offsetWidth && canvas.style.pointerEvents === 'auto'
        },
        null,
        config,
      ),
    ),
  )
}

export async function draw(pages, bindings, pass) {
  await sync(pages, 'play', 'draw', pass)
  await paper(pages, bindings)
  await Promise.all(bindings.map((b, n) => b.draw(pass + n)))
  const host = pages[0]
  for (let i = 0; i < 5; i++) {
    await settle(pages)
    const { data: d, players } = await state(host)
    if (pages.every((_, n) => d.chains[d.authors[n]][pass]?.length >= 8)) {
      for (let n = 0; n < pages.length; n++) {
        assert.equal(
          d.authors[n],
          (n - pass + players.length * 6) % players.length,
        )
        assert.equal(d.touched[n], true, 'Human brush reached the room')
      }
      return
    }
  }
  throw new Error('Missing stroke in pass ' + pass)
}
export async function series(pages, bindings, shot = async () => {}) {
  const effects = []
  for (let pass = 0; pass <= 5; pass++) {
    await draw(pages, bindings, pass)
    if (pass === 0) await shot('draw')
    if (pass === 5) break
    await turn(pages, 'play', 'peek', pass + 1)
    const { data, time } = await state(pages[0])
    assert.ok(time > (pages.length === 1 ? 4.7 : 4.15) && time <= 5)
    assert.ok(data.chains.every((c) => c[pass].startsWith('#')))
    effects.push(data.effects[pass + 1])
    if (pass === 1) await shot('peek')
    await turn(pages, 'play', 'draw', pass + 1)
  }
  await turn(pages, 'play', 'guess', 5)
  const { data } = await state(pages[0])
  assert.ok(
    data.chains.every(
      (c) => c.length === 6 && c.every((image) => image.startsWith('#')),
    ),
  )
  await turn(pages, 'play', 'gallery', 5)
  return effects
}

export async function gifts(pages, bindings) {
  await Promise.all(
    pages.map((page) => page.waitForSelector('#paper', { state: 'hidden' })),
  )
  for (const key of ['action', 'special']) {
    await Promise.all(bindings.map((b) => b.tap(key)))
    await settle(pages, 4)
    const { data } = await state(pages[0])
    for (const [n] of pages.entries()) {
      assert.ok(
        data.throws.some((t) => t.from === n && t.rose === (key === 'action')),
        key + ' gift from ' + n,
      )
    }
    if (key === 'action') await step(pages[0], 19)
  }
}

async function enter(page, b) {
  const door = await page.evaluate(async (name) => {
    const { doors, open } = await import('/PartyTrio/src/kit/types.ts')
    return open.includes(name) && doors.find((d) => d.name === name)
  }, game)
  assert.ok(door)
  await page.evaluate(() => trio.manual(true))
  // Pass the cannon on its right side. Never teleport or set player state.
  for (const target of [{ x: 4, z: 1 }, { x: 4, z: -6 }, door]) {
    for (let i = 0; i < 12; i++) {
      const { yaw, me } = await page.evaluate(() => ({
        yaw: trio.controls.yaw,
        me: trio.state.players[0],
      }))
      const dx = target.x - me.x,
        dz = target.z - me.z,
        r = Math.hypot(dx, dz)
      if (r < 1.65) break
      const c = Math.cos(yaw),
        s = Math.sin(yaw)
      await b.move((c * dx - s * dz) / r, (s * dx + c * dz) / r)
      await settle(
        [page],
        Math.min(32, Math.max(3, Math.floor((r - 0.7) * 3.8))),
      )
    }
  }
  await b.stop()
  await settle([page], 6)
  assert.equal((await state(page)).players[0].vote, game)
  await step(page, 64)
  await step(page, 2)
  await sync([page], 'warm', 'draw', 0)
}

async function practice(page, b) {
  await paper([page], [b])
  const image = async () => {
    await settle([page])
    return decode((await state(page)).data.chains[0][0])
  }
  await b.draw(0)
  const first = await image()
  assert.equal(first.length, 1)
  assert.ok(first[0].dots.length >= 2)
  if (b.device === 'pen') {
    const dots = first[0].dots
    assert.ok(dots.length >= 5, 'Coalesced samples survived')
    assert.ok(new Set(dots.map(([, , w]) => w)).size > 1, 'Pressure varied')
    assert.ok(
      dots.every(([, y]) => y < 155),
      'Palm was ignored',
    )
    console.log('Pen samples and widths', dots.length, [
      ...new Set(dots.map(([, , w]) => w)),
    ])
  }
  await b.tap('jump')
  await settle([page])
  assert.equal((await image()).length, 0, 'Undo removed the whole stroke')
  await b.tap('special')
  await settle([page])
  await b.draw(1)
  const next = await image()
  assert.notEqual(next[0].color, first[0].color, 'Ink changed')
  console.log(
    'Warm-up verified stroke, undo, color',
    first[0].dots.length,
    'samples',
  )
  await turn([page], 'warm', 'gallery')
  await gifts([page], [b])
}

async function run(launch) {
  const screens = [
    ['phone', 844, 390, 'touch'],
    ['ipad', 1180, 820, 'touch'],
    ['keyboard', 1152, 720, 'keys'],
    ['controller', 1152, 720, 'pad'],
    ['pen', 1180, 820, 'pen'],
  ].filter(([name]) => !process.argv[2] || process.argv[2] === name)
  assert.ok(screens.length, 'Unknown device')
  for (const [name, w, h, device] of screens) {
    const touch = device === 'touch' || device === 'pen'
    const page = await launch(w, h, touch, init)
    if (touch) await page.tap('#solo')
    else await page.click('#solo')
    await page.waitForFunction(
      () => window.trio?.state?.players.length === 3 && trio.controls.enabled,
      null,
      config,
    )
    const b = await controls(page, device)
    const shot = async (label) => {
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
      await page.screenshot({
        path: 'test-results/smudge-' + name + '-' + label + '.png',
      })
    }
    console.log('Device', name, w, h)
    await enter(page, b)
    await practice(page, b)
    if (device !== 'pen') {
      await turn([page], 'play', 'draw', 0)
      const effects = await series([page], [b], shot)
      await gifts([page], [b])
      await shot('gallery')
      const stats = await page.evaluate(() => trio.stats())
      await turn([page], 'twist')
      await page.waitForSelector('.pt-twist')
      console.log(
        'Six drawings, five effects, both gifts, twist',
        name,
        effects,
        stats,
      )
    }
    await page.context().browser().close()
  }
}

if (import.meta.main) await harness(run, 9522)
