import * as T from 'three'
import { Batch, accents, ink } from '../../kit/art'
import { position } from '../../kit/world'
import type { State } from '../../kit/types'
import { easel, type Match } from './rules'
import { sheet, paint } from './paint'
import { decode } from './sketch'
function panel(scene: T.Scene, n: number) {
  const { x, z } = easel(n)
  function hang(w: number, h: number, y: number, art: HTMLCanvasElement) {
    const map = new T.CanvasTexture(art)
    map.colorSpace = T.SRGBColorSpace
    map.minFilter = T.LinearFilter
    map.generateMipmaps = false
    const material = new T.MeshBasicMaterial({
      map,
      transparent: true,
      toneMapped: false,
    })
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material)
    mesh.position.set(x, y, z + 0.1)
    scene.add(mesh)
    return { mesh, map }
  }
  const canvas = sheet()
  const pic = hang(4.4, 3.3, 2.45, canvas)
  const banner = document.createElement('canvas')
  banner.width = 640
  banner.height = 92
  const label = hang(4.15, 0.59, 4.5, banner)
  let signature = '',
    text = ''
  return (s: State, d: Match) => {
    const artist = s.players[n]
    pic.mesh.visible = label.mesh.visible = Boolean(artist)
    if (!artist) return
    const gallery = d.stage === 'gallery'
    const chain = d.chains[n] || ['']
    const elapsed = s.phase === 'warm' ? 6 - s.time : 44 - s.time
    const step = Math.max(0, elapsed / 3.6)
    const index = Math.floor(step) % chain.length
    const progress = Math.min(1, Math.floor((step % 1) * 32) / 18)
    const content = gallery ? chain[index] || '' : ''
    const name = artist.profile.name
    const title =
      name + (gallery ? '   •   ' + (index + 1) + ' / ' + chain.length : '')
    if (title !== text) {
      text = title
      const c = banner.getContext('2d')!
      c.clearRect(0, 0, 640, 92)
      c.beginPath()
      c.roundRect(6, 5, 628, 82, 41)
      c.fillStyle = '#211746'
      c.fill()
      c.strokeStyle = '#fff4c5'
      c.lineWidth = 6
      c.stroke()
      c.fillStyle = '#fff4c5'
      c.textAlign = 'center'
      c.font = '52px "Lilita One", sans-serif'
      c.fillText(title, 320, 64, 558)
      label.map.needsUpdate = true
    }
    const sig = n + '|' + content + '|' + (gallery ? progress : -1)
    if (sig === signature) return
    signature = sig
    paint(canvas, decode(content), progress)
    if (!content) {
      const c = canvas.getContext('2d')!
      c.fillStyle = '#' + new T.Color(accents[n]).getHexString()
      c.beginPath()
      c.arc(128, 87, 52, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#221744'
      c.lineWidth = 4
      c.stroke()
      c.fillStyle = '#221744'
      c.textAlign = 'center'
      c.font = 'bold 73px "Lilita One", sans-serif'
      c.fillText(gallery ? '?' : String(n + 1), 128, 111)
      c.font = '19px "Lilita One", sans-serif'
      c.fillText(gallery ? 'Invisible ink' : 'Secret studio', 128, 166)
    }
    pic.map.needsUpdate = true
  }
}

function present(scene: T.Scene, rose: boolean) {
  const b = new Batch()
  if (rose) {
    b.cyl(0x35bf54, 0, -0.26, 0, 0.043, 0.48, 0.014)
    b.oval(0x40d16d, 0.11, -0.28, 0, 0.15, 0.07, 0.06, 0.012, 0, 0, 0.44)
    b.oval(0xff1335, 0, 0.037, 0, 0.2, 0.2, 0.17, 0.024)
    for (let j = 0; j < 6; j++)
      b.setFrame(0, 0, 0, (j * Math.PI) / 3).oval(
        0xff3676,
        0.02,
        0.025,
        0.146,
        0.15,
        0.156,
        0.094,
        0.017,
        -0.36,
      )
  } else {
    b.oval(0xff3424, 0, 0, 0, 0.255, 0.23, 0.243, 0.027)
    b.oval(0xffb9af, -0.09, 0.081, 0.22, 0.058, 0.038, 0.009)
    b.cyl(0x2fcf65, 0, 0.22, 0, 0.115, 0.078, 0.024)
  }
  return b.mesh(scene, false)
}

export function gallery(scene: T.Scene) {
  const panels = [0, 1, 2].map((n) => panel(scene, n))
  const props = [false, true].map((rose) =>
    Array.from({ length: 6 }, () => present(scene, rose)),
  )
  const splat = new Batch()
  for (let i = 0; i < 8; i++)
    splat.oval(
      i % 2 ? 0xff516b : 0xed242c,
      Math.cos(i * 2.39) * 0.38,
      Math.sin(i * 2.39) * 0.39,
      0,
      0.15,
      0.128,
      0.037,
      0.009,
    )
  const hit = Array.from({ length: 6 }, () => splat.mesh(scene, false))
  return (s: State, d: Match) => {
    panels.forEach((show) => show(s, d))
    props.flat().forEach((m) => (m.visible = false))
    hit.forEach((m) => (m.visible = false))
    d.throws.slice(-6).forEach(({ from, to, rose, age }, k) => {
      const target = easel(to)
      const p = s.players[from],
        pos = position(p.id) || p
      const mesh = props[Number(rose)][k]
      const u = Math.min(1, age / 0.64)
      const f = 1 - u
      mesh.visible = age < 0.64 || rose
      mesh.scale.setScalar(age > 0.8 ? (1.2 - age) / 0.4 : 1)
      mesh.position.set(
        pos.x * f + (target.x + 0.33 * (from - 1)) * u,
        (pos.y + 1.3) * f + 2.36 * u + u * f * 5.4,
        pos.z * f + (target.z + 0.48) * u,
      )
      mesh.rotation.set(0, u * 6.28, 6.28 * u)
      if (!rose && age >= 0.64) {
        hit[k].position.copy(mesh.position)
        hit[k].visible = true
        hit[k].scale.setScalar(Math.sin(((age - 0.64) * Math.PI) / 0.56) * 1.5)
      }
    })
  }
}
