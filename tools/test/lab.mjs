// Opens the built Stack Shack in a real browser with a clock I hold in my hand.
// Needs playwright-core (npm install playwright-core in tools/test) and any Chromium. CHROME=/path/to/chrome overrides the search.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'
const need = createRequire(import.meta.url), { chromium, webkit } = (() => { for (const n of ['playwright-core', 'playwright', '/home/claude/lab/node_modules/playwright-core']) try { return need(n) } catch {} throw Error('npm install playwright-core first') })()
const root = new URL('../../', import.meta.url).pathname.replace(/\/$/, ''), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' }
const names = ['s', 'day', 'place', 'cast', 'picture', 'draw', 'advance', 'clock', 'stage', 'newKitchen', 'stepKitchen', 'stackHeight', 'render', 'atlas', 'second', 'dayLength', 'addLayer', 'addFood', 'seatGuest', 'whatNow', 'controls', 'air', 'hud', 'game', 'room', 'audio', 'camera', 'weather', 'tutor', 'tray', 'hint', 'hand', 'packHand', 'makeBot', 'towerTop', 'landOn', 'closeup', 'stationsOf']
export async function lab({ port = 9841, width = 1180, height = 820, dpr = 2, pathName = 'stack-shack', extra = '', ...o } = {}) {
  const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/PartyTrio/, ''); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; r.end(); return } r.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream')
    if (f.endsWith('fishy-business/index.html') && pathName === 'fishy-business') {
      const html = fs.readFileSync(f, 'utf8'), i = html.lastIndexOf('</script>')
      return r.end(html.slice(0, i) + '\n' + extra + html.slice(i))
    }
    if (f.endsWith('stack-shack/index.html')) { let t = fs.readFileSync(f, 'utf8'); const i = t.lastIndexOf('</script>'); t = t.slice(0, i) + '\nwindow.T = {' + names.map(n => `get ${n}() { try { return ${n} } catch { return undefined } }`).join(', ') + ', set s(v) { s = v } }\n' + extra + t.slice(i); return r.end(t) } fs.createReadStream(f).pipe(r) }).listen(port)
  const exe = process.env.CHROME || ['/usr/bin/google-chrome', '/opt/google/chrome/chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)) || (fs.existsSync('/opt/pw-browsers') ? fs.readdirSync('/opt/pw-browsers') : []).filter(d => /^chromium-/.test(d)).map(d => `/opt/pw-browsers/${d}/chrome-linux/chrome`)[0] || undefined
  const b = process.env.WEBKIT ? await webkit.launch({ executablePath: process.env.WEBKIT })
    : await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: true, ...o }), p = await c.newPage(), log = []
  p.on('pageerror', e => log.push('ERR ' + e.message)); p.on('console', m => m.type() === 'error' && log.push('LOG ' + m.text()))
  await c.addInitScript(() => { let cb = null, id = 0; window.__ms = 1000; window.requestAnimationFrame = f => { cb = f; return ++id }; window.cancelAnimationFrame = () => { cb = null }; window.__ready = () => !!cb; window.__step = (n, dt = 1000 / 60) => { for (let i = 0; i < n; i++) { const f = cb; window.__ms += dt; f && f(window.__ms) } } })
  await p.goto(`http://127.0.0.1:${port}/PartyTrio/${pathName}/`)
  await p.waitForFunction(() => window.__ready() && window.T, null, { polling: 100, timeout: 30000 }).catch(() => {})
  const step = (n, ms) => p.evaluate(([n, ms]) => __step(n, ms), [n, ms ?? 1000 / 60])
  // the art itself, one picture pixel per art pixel, enlarged
  const shot = async (file, zoom = 2, pre = "", page = p) => { const url = await page.evaluate(([z, pre]) => { __step(1, 0.001); eval(pre); const c = document.querySelector('canvas'), o = document.createElement('canvas'); o.width = c.width * z; o.height = c.height * z; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; T.draw(); x.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL("image/png") }, [zoom, pre]); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')) }
  const end = async () => { await b.close(); server.close() }
  return { p, step, shot, log, end, c, b }
}
