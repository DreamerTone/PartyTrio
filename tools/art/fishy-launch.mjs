// node fishy/build.mjs, node tools/art/fishy-launch.mjs, node fishy/build.mjs
// The start screens, the picture for sharing and the icon, straight from the
// game: true pixels, made bigger by whole numbers only.
import { open } from '../test/fishy/lab.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const out = 'fishy/art/launch'
mkdirSync(out, { recursive: true })
// One frame in the game's own pixels. `logo`: with the name of the game on it.
async function frame(port, width, height, logo) {
  const l = await open(port, { width, height })
  try {
    await l.p.evaluate(logo => {
      const { pen, panels, table } = T, draw = panels.draw, { put, say } = pen
      panels.draw = (...a) => {
        if (!logo) return
        pen.put = (name, ...b) => name === 'ui/title' ? put(name, ...b) : null
        pen.say = () => {}
        draw(...a)
        Object.assign(pen, { put, say })
      }
      for (const id of [1, 2, 3]) table.force(id, 'cats')
      __step(90, 50)
    }, logo)
    return (await l.p.screenshot()).toString('base64')
  } finally { await l.end() }
}
const plain = await frame(9867, 590, 410, false), named = await frame(9868, 600, 315, true)
const l = await open(9869, { width: 400, height: 300 })
const make = (picture, w, h, x, y, k, type = 'image/png') => l.p.evaluate(async ([picture, w, h, x, y, k, type]) => {
  const img = new Image()
  img.src = 'data:image/png;base64,' + picture
  await img.decode()
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d', { alpha: false })
  k ??= Math.ceil(Math.max(w / img.width, h / img.height))
  // As centred on x, y as the picture allows.
  const left = Math.max(0, Math.min(img.width - w / k, x - w / k / 2)), top = Math.max(0, Math.min(img.height - h / k, y - h / k / 2))
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(img, -Math.round(left) * k, -Math.round(top) * k, img.width * k, img.height * k)
  return canvas.toDataURL(type, .92).split(',')[1]
}, [picture, w, h, x, y, k, type])
const save = async (file, ...a) => writeFileSync(file, Buffer.from(await make(...a), 'base64'))
try {
  // The ginger cat is in the middle of every one of them.
  for (const [short, long, dpr] of [[820, 1180, 2], [744, 1133, 2], [1024, 1366, 2], [390, 844, 3], [375, 667, 2]]) {
    for (const [w, h] of [[short * dpr, long * dpr], [long * dpr, short * dpr]]) await save(`${out}/${w}x${h}@${dpr}x.png`, plain, w, h, 284, 205)
  }
  await save('fishy/art/share.jpg', named, 1200, 630, 300, 157, 2, 'image/jpeg')
  await save('fishy/art/icon-512.png', plain, 512, 512, 286, 152, 4)
  await save('fishy/art/icon-180.png', plain, 180, 180, 286, 146, 2)
} finally { await l.end() }
