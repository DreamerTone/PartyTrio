import * as T from 'three'
import { Batch, ink, shape, accents } from '../../kit/art'
import { position } from '../../kit/world'
import type { Player, State } from '../../kit/types'
import { hidden, fish, banned, cargo, type Match } from './rules'

const gold = 0xffbc35,
  wood = 0xad4f31,
  pale = 0xffe791
function animal(n: number) {
  const b = new Batch()
  const white = 0xfffbde,
    coral = 0xff5573,
    yellow = 0xffdd20
  if (n < 0) {
    b.oval(0x1ec4de, 0, 0, 0, 0.474, 0.27, 0.233, 0.032)
    b.add(
      shape.cone,
      0xff7861,
      0.096,
      0.23,
      0,
      0.13,
      0.25,
      0.124,
      0.02,
      0,
      0,
      0.36,
    )
    b.add(
      shape.cone,
      0x149ede,
      -0.486,
      0,
      0,
      0.239,
      0.314,
      0.125,
      0.029,
      0,
      0,
      -Math.PI / 2,
    )
    b.oval(white, 0, -0.102, 0.089, 0.374, 0.131, 0.164)
    b.oval(0x1977e4, -0.105, 0.016, 0.227, 0.135, 0.07, 0.077, 0.02, 0, 0, 0.34)
    b.oval(white, 0.236, 0.061, 0.213, 0.113, 0.122, 0.072, 0.018)
    b.oval(ink, 0.26, 0.062, 0.274, 0.058, 0.073, 0.028)
    b.oval(coral, 0.444, -0.025, 0.069, 0.075, 0.047, 0.046)
    return b
  }
  if (n === 0) {
    b.oval(0xf445ae, 0, 0.087, 0, 0.413, 0.324, 0.384, 0.032)
    b.oval(0xff8ad4, -0.169, 0.282, 0.16, 0.134, 0.05, 0.107)
    for (let x = -2; x <= 2; x++)
      b.oval(
        0x9935bf,
        x * 0.146,
        -0.19,
        0,
        0.075,
        0.163 + (x % 2) * 0.06,
        0.104,
        0.016,
        0,
        0,
        x * 0.12,
      )
  } else if (n === 1) {
    b.cyl(0xfe473c, 0, 0, 0, 0.401, 0.225, 0.034, Math.PI / 2)
    b.cyl(white, 0, 0, 0.12, 0.335, 0.036, 0.016, Math.PI / 2)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      b.box(
        ink,
        Math.sin(a) * 0.281,
        Math.cos(a) * 0.281,
        0.145,
        0.022,
        0.061,
        0.024,
        0,
        0,
        0,
        -a,
      )
    }
    b.box(ink, -0.06, 0.075, 0.163, 0.043, 0.238, 0.02, 0, 0, 0, 0.63)
    b.box(ink, 0.066, 0.043, 0.164, 0.04, 0.183, 0.024, 0, 0, 0, -1.07)
    b.oval(coral, 0, 0, 0.178, 0.039, 0.039, 0.018)
    for (const side of [-1, 1]) {
      b.oval(
        gold,
        side * 0.318,
        0.332,
        0,
        0.192,
        0.105,
        0.144,
        0.025,
        0,
        0,
        -side * 0.69,
      )
      b.oval(
        ink,
        side * 0.232,
        -0.324,
        0,
        0.06,
        0.106,
        0.063,
        0.02,
        0,
        0,
        0.63 * side,
      )
    }
    return b
  } else {
    b.oval(yellow, 0, -0.113, 0, 0.409, 0.242, 0.317, 0.03)
    b.oval(yellow, 0, 0.17, 0.094, 0.268, 0.258, 0.284, 0.029)
    b.oval(0xff8618, 0, 0.09, 0.369, 0.172, 0.074, 0.12, 0.02)
    b.oval(0xffcd18, -0.342, 0.02, -0.04, 0.11, 0.17, 0.118, 0.012, 0, 0, 0.43)
  }
  for (const side of [-1, 1]) {
    b.oval(ink, side * 0.126, 0.167, 0.344, 0.042, 0.064, 0.037)
    b.oval(white, side * 0.126 - 0.011, 0.192, 0.375, 0.017, 0.021, 0.01)
  }
  return b
}

function placard(scene: T.Scene, w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = Math.ceil((480 * h) / w)
  const mat = new T.CanvasTexture(canvas)
  mat.colorSpace = T.SRGBColorSpace
  const group = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: mat, alphaTest: 0.2, toneMapped: false }),
  )
  scene.add(group)
  let before = ''
  return {
    group,
    label(text: string, color: number) {
      if (before === text + color) return
      before = text + color
      const ctx = canvas.getContext('2d')!
      const height = canvas.height
      ctx.clearRect(0, 0, 480, height)
      ctx.fillStyle = '#1b1440'
      ctx.beginPath()
      ctx.roundRect(0, 0, 480, height, height * 0.42)
      ctx.fill()
      ctx.fillStyle = '#' + new T.Color(color).getHexString()
      ctx.beginPath()
      ctx.roundRect(10, 10, 460, height - 20, height * 0.38)
      ctx.fill()
      ctx.fillStyle = '#1b1440'
      ctx.textAlign = 'center'
      ctx.font = Math.round(0.61 * height) + 'px "Lilita One", sans-serif'
      ctx.fillText(text, 240, height * 0.71, 427)
      mat.needsUpdate = true
    },
  }
}

function chest(scene: T.Scene) {
  const group = new T.Group()
  scene.add(group)
  const base = new Batch()
  base.box(wood, 0, -0.42, 0, 1.16, 0.15, 1.06, 0.024)
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const tone = row === 1 ? 0xe9883e : gold
      base.box(
        tone,
        0,
        -0.282 + row * 0.258,
        sign * 0.492,
        1.135,
        0.252,
        0.099,
        0.018,
      )
      base.box(
        tone,
        sign * 0.53,
        -0.282 + row * 0.258,
        0,
        0.086,
        0.252,
        0.954,
        0.016,
      )
    }
    for (const end of [-1, 1]) {
      base.box(
        wood,
        end * 0.518,
        -0.025,
        sign * 0.49,
        0.128,
        0.883,
        0.151,
        0.019,
      )
      for (const y of [-0.282, 0.266])
        base.oval(pale, end * 0.515, y, sign * 0.578, 0.049, 0.049, 0.021)
    }
    base.box(
      wood,
      0,
      -0.022,
      sign * 0.545,
      0.142,
      0.99,
      0.039,
      0.012,
      0,
      0,
      -0.85,
    )
  }
  for (const side of [-1, 1]) {
    base.box(wood, 0.69 * side, -0.29, 0.21, 0.26, 0.112, 0.232, 0.013)
    base.box(gold, 0.792 * side, -0.29, 0.21, 0.091, 0.169, 0.325, 0.011)
  }
  base.mesh(group)
  const lid = new T.Group()
  lid.position.set(0, 0.374, -0.536)
  group.add(lid)
  const cover = new Batch().box(
    0xec8839,
    0,
    0.058,
    0.535,
    1.23,
    0.158,
    1.15,
    0.024,
  )
  for (const x of [-0.398, 0.398])
    cover.box(wood, x, 0.116, 0.535, 0.164, 0.114, 1.158, 0.016)
  cover.mesh(lid)
  const snow = new Batch()
  for (let k = -2; k <= 2; k++)
    snow.box(
      0x9befff,
      k * 0.218,
      0.202,
      0.66 + (k % 2) * 0.2,
      0.228,
      0.216,
      0.232,
      0.016,
      0.21,
      0.14 * k,
      0.23,
    )
  const cubes = snow.mesh(lid, false)
  const tag = placard(scene, 1.24, 0.487)
  const target = new Batch()
    .add(shape.ring, 0xffeb24, 0, 0, 0, 0.915, 0.915, 0.519, 0.014, Math.PI / 2)
    .mesh(scene, false)
  const spray = new Batch()
  for (let i = 0; i < 5; i++)
    spray.oval(
      0x55c5ff,
      0.42 * Math.sin(i * 3.6),
      i * 0.149,
      0.49 * Math.cos(i * 3.6),
      0.073,
      0.125,
      0.073,
      0.018,
    )
  const drops = spray.mesh(group, false)
  const clue = placard(scene, 2.13, 0.52)
  let specimen: T.Mesh | undefined,
    last = -3
  let openness = 0
  return (
    s: State,
    d: Match,
    n: number,
    t: number,
    me: Player,
    yaw: number,
  ) => {
    const c = d.crates[n]
    group.visible =
      target.visible =
      tag.group.visible =
      clue.group.visible =
        false
    if (!c || (!c.loaded && c.owner !== me.id && hidden(c))) return
    const owner = s.players.findIndex((p) => p.id === c.owner)
    const p = s.players[owner]
    if (
      s.focusTime > 0.1 &&
      s.focus &&
      n !== d.reveal &&
      n !== d.opened &&
      !c.loaded
    )
      return
    group.visible = true
    if (c.loaded) group.position.set(c.x, c.y, c.z)
    else {
      const pos = position(p.id) || p
      const dx = Math.sin(p.angle),
        dz = Math.cos(p.angle)
      // Pass the crate to the free hand if the other side would hit a
      // waiting player or a loaded box on the deck.
      const room = (side: number) => {
        const x = pos.x + side * 1.24 * dz - 0.34 * dx,
          z = pos.z - side * 1.24 * dx - 0.34 * dz
        let clear = Math.min(1.55, z + 5.85)
        for (const q of s.players)
          if (q.id !== c.owner && !hidden(q)) {
            const other = position(q.id) || q
            clear = Math.min(clear, Math.hypot(other.x - x, other.z - z))
          }
        return { x, z, clear }
      }
      const right = room(1),
        left = room(-1)
      const free = right.clear < 1.42 && left.clear > right.clear ? left : right
      group.position.set(free.x, pos.y + 1.22, Math.max(-4.45, free.z))
    }
    const selected = n === d.target && me.id === d.inspector
    const lively = c.tell > 0 && d.arena !== 0
    group.rotation.z =
      c.shake > 0
        ? Math.sin(t * 38) * 0.22
        : lively
          ? Math.sin(t * 28) * 0.12
          : 0
    group.rotation.y = c.loaded ? 0 : p.angle
    group.scale.setScalar(c.loaded ? 1 : 0.88)
    cubes.visible = c.iced
    if (!c.revealed) openness = 0
    else openness = Math.min(1, openness + 0.16)
    lid.rotation.x = -openness * 2.03
    if (c.revealed) {
      const type = c.banned ? d.arena : -1
      if (type !== last) {
        if (specimen) {
          specimen.geometry.dispose()
          specimen.removeFromParent()
        }
        specimen = animal(type).mesh(group, false)
        last = type
      }
      if (specimen) {
        specimen.visible = true
        specimen.position.set(0, 0.99 * openness + 0.045 * Math.sin(t * 6), 0)
        specimen.rotation.y = Math.sin(t * 3) * 0.44 + (c.loaded ? 0 : -p.angle)
      }
    } else if (specimen) specimen.visible = false
    drops.visible = d.arena === 0 && c.tell > 0 && !c.revealed
    drops.position.y = -0.76 - ((t * 1.4) % 1) * 0.46
    const offset = group.position
    tag.group.visible = c.loaded || selected
    tag.group.position.copy(offset)
    tag.group.position.y += c.revealed ? 1.78 : 0.96
    tag.group.rotation.y = s.focusTime > 0 ? 0 : yaw
    const info = c.revealed
      ? c.banned
        ? cargo[d.arena]
        : 'Fish'
      : '#' + (n + 1)
    tag.label(info, selected ? 0xffdd18 : accents[owner])
    target.visible = selected && d.opened < 0
    target.position.set(offset.x, 0.071, offset.z)
    clue.group.visible =
      !c.revealed && ((selected && c.clueTime > 0) || c.tell > 0)
    if (clue.group.visible) {
      clue.group.position.copy(offset)
      clue.group.position.y += 1.6
      clue.group.rotation.y = yaw
      clue.label(
        selected && c.clueTime > 0
          ? c.clue
          : ['Drip!', 'Rattle!', 'Squeak!'][d.arena],
        0xffea6d,
      )
    }
  }
}

export function cargoView(scene: T.Scene) {
  const cases = Array.from({ length: 6 }, () => chest(scene))
  const props = [-1, 0, 1, 2].map((n) => animal(n).mesh(scene))
  const signs = [placard(scene, 2.48, 0.585), placard(scene, 2.96, 0.585)]
  return (t: number, s: State, me: Player, yaw: number) => {
    const d = s.data as Match
    const inside = me.id !== d.inspector && hidden(me)
    props.forEach((m, n) => {
      m.visible = inside && (n === 0 || n - 1 === d.arena)
      const point = n ? banned : fish
      m.position.set(point.x, n === 2 ? 1 : 0.95, point.z)
      m.rotation.y = yaw + 0.14 * Math.sin(t * 2)
      m.rotation.z = 0.11 * Math.sin(t * 3)
    })
    signs.forEach(({ group, label }, n) => {
      group.visible = inside
      if (!inside) return
      const place = n ? banned : fish
      group.position.set(place.x, 1.92, place.z)
      group.rotation.y = yaw
      label(
        n ? cargo[d.arena] + ' • 3' : 'Fish • ' + (s.twist === 5 ? 2 : 1),
        n ? 0xff9b78 : 0xa4f0ea,
      )
    })
    cases.forEach((update, i) => update(s, d, i, t, me, yaw))
  }
}
