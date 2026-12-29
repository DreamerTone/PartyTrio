import * as T from 'three'
import { Batch, ink, shape } from '../../kit/art'
import { clamp } from '../../kit/rules'

export function customer(scene: T.Scene) {
  const head = new T.Group()
  scene.add(head)
  const pink = 0xff5482,
    cream = 0xfff7d5
  const face = new Batch()
  face.oval(pink, 0, 0, 0, 0.67, 0.64, 0.69, 0.033)
  for (const side of [-1, 1]) {
    face.oval(cream, -0.54, 0.07, 0.268 * side, 0.215, 0.26, 0.2, 0.03)
    face.oval(ink, -0.709, 0.08, 0.247 * side, 0.084, 0.15, 0.101)
    face.oval(0xffffff, -0.79, 0.14, 0.247 * side, 0.022, 0.042, 0.03)
    face.oval(
      0xc9286c,
      -0.511,
      -0.109,
      0.449 * side,
      0.069,
      0.063,
      0.115,
      0,
      0,
      side * 0.65,
    )
  }
  face.oval(0xffb24b, -0.651, -0.161, 0, 0.129, 0.138, 0.147, 0.024)
  face.oval(0x571444, -0.779, -0.161, 0, 0.028, 0.075, 0.084)
  for (let j = -2; j <= 2; j++) {
    const z = j * 0.295
    face.oval(
      pink,
      -0.14 + Math.abs(j) * 0.1,
      -0.52,
      z,
      0.49,
      0.199,
      0.17,
      0.024,
      0,
      0.14 * j,
    )
    face.oval(
      pink,
      -0.533 + Math.abs(j) * 0.1,
      -0.45,
      z * 1.13,
      0.139,
      0.149,
      0.148,
      0.02,
    )
  }
  face.mesh(head)
  const hats = [0xffd83d, 0x413182, 0x35ddff].map((tone, i) => {
    const hat = new Batch().cyl(tone, 0, 0.56, 0, 0.45, 0.12, 0.03)
    if (i === 0) hat.oval(tone, 0, 0.675, 0, 0.32, 0.19, 0.32, 0.03)
    if (i === 1)
      hat
        .cyl(tone, 0, 0.727, 0, 0.31, 0.34, 0.025)
        .cyl(0xf82d58, 0, 0.66, 0, 0.325, 0.086)
    if (i === 2)
      hat
        .cyl(tone, 0, 0.733, 0, 0.064, 0.3)
        .oval(0xffd531, 0, 0.896, 0, 0.122, 0.125, 0.12, 0.026)
    return hat.mesh(head)
  })
  const render = scene.onBeforeRender
  scene.onBeforeRender = function (...args) {
    render.apply(this, args)
    const c = args[2].position
    head.visible = !(c.x > 7.7 && Math.abs(c.z) < 4)
  }
  return (t: number, round: number, patience: number) => {
    const i = round % 3
    hats.forEach((hat, n) => (hat.visible = i === n))
    head.position.set(8.35, 1.78 + 0.057 * Math.sin(4 * t), 0)
    head.rotation.set(
      0.1 * Math.sin(t * 4),
      0.22 * Math.sin(1.5 * t),
      0.045 * Math.sin(5 * t),
    )
    if (patience < 0.25) head.rotation.z += 0.17 * Math.sin(t * 35)
  }
}
export function effects(scene: T.Scene) {
  const splat = new Batch()
  splat.cyl(0xff4538, 0, 0.022, 0, 0.89, 0.044, 0.015)
  for (let j = 0; j < 9; j++)
    splat
      .setFrame(0, 0, 0, j * 0.698)
      .oval(0xff4538, 0.727, 0.027, 0, 0.37, 0.027, 0.256)
  splat.setFrame().oval(0xff9e6b, -0.53, 0.062, -0.278, 0.16, 0.016, 0.12)
  const spill = splat.mesh(scene, false)
  const bubbles = new Batch()
  for (let j = 0; j < 7; j++)
    bubbles.oval(
      0xffffff,
      Math.sin(j) * 0.45,
      j * 0.084,
      0.19 * Math.cos(j),
      0.074,
      0.11,
      0.079,
    )
  const steam = bubbles.mesh(scene, false)
  const tray = new Batch()
    .cyl(0xfffcea, 0, -0.078, 0, 0.86, 0.11, 0.02)
    .add(
      shape.ring,
      0x118aff,
      0,
      -0.033,
      0,
      0.781,
      0.781,
      0.193,
      0.01,
      Math.PI / 2,
    )
    .mesh(scene)
  const pops = new Batch()
  for (let j = 0; j < 28; j++)
    pops
      .setFrame(0, 0, 0, j * 2.391)
      .box(
        [0xffd62e, 0xff3a69, 0x51d9bf][j % 3],
        Math.sin(j) * 1.42,
        Math.cos(j) * 0.65,
        1.3,
        0.074,
        0.226,
        0.062,
        0.008,
        j,
        j,
        0,
      )
  const burst = pops.mesh(scene, false)
  return {
    spill,
    tray,
    burst,
    steam,
    grill(t: number, progress: number) {
      steam.visible = progress >= 0
      steam.position.set(-7, 1.39 + ((t * 1.1) % 1), 0)
      steam.rotation.y = t * 2
      steam.scale.setScalar(0.38 + clamp(progress, 0, 1) * 0.69)
    },
  }
}
