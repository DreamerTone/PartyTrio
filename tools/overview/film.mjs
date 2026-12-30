// films short loops out of the real game with a hand-cranked clock, so every frame is exact
import { chromium } from '/home/claude/lab/node_modules/playwright-core/index.mjs'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'
const root = '/home/claude/serve', T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' }
http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { s.statusCode = 404; return s.end() } s.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream'); s.end(fs.readFileSync(f)) }).listen(9840, '127.0.0.1')
const exe = ['/usr/bin/google-chrome', '/opt/google/chrome/chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)) || fs.readdirSync('/opt/pw-browsers').filter(d => /^chromium-/.test(d)).map(d => `/opt/pw-browsers/${d}/chrome-linux/chrome`)[0]
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), out = '/home/claude/overview/site/clips/'; fs.mkdirSync(out, { recursive: true })
export async function stage() {
  const p = await (await b.newContext({ viewport: { width: 640, height: 427 }, deviceScaleFactor: 1 })).newPage(); const log = []; p.on('pageerror', e => log.push(e.message))
  await p.addInitScript(() => { let cb = null, id = 0; window.__ms = 1000; window.requestAnimationFrame = f => { cb = f; return ++id }; window.cancelAnimationFrame = () => { cb = null }; window.__ready = () => !!cb; window.__step = (n, dt) => { for (let i = 0; i < n; i++) { const f = cb; window.__ms += dt; f && f(window.__ms) } }; window.__grab = dt => { window.__step(1, dt); return document.querySelector('canvas').toDataURL('image/png') } })
  await p.goto('http://127.0.0.1:9840/PartyTrio/'); await p.waitForFunction(() => window.__ready(), null, { polling: 100, timeout: 30000 })
  const step = (n, dt = 1000 / 60) => p.evaluate(([n, dt]) => { __step(n, dt); const f = window.__fight, s = f.state; return { o: s.fry.owner, w: s.winner, t: f.time, h: f.hits.length ? f.hits.at(-1) : null, g: s.gulls.map(g => ({ x: g.x, y: g.y, m: g.mode })), fl: f.flights.length, phase: f.phase } }, [n, dt])
  const film = async (name, seconds, { fps = 30, crop, scale = 2, each, quality = 21 } = {}) => {
    const [x, y, w, h] = crop || [0, 0, 640, 426]; const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-vf', `crop=${w}:${h}:${x}:${y},scale=${w * scale}:${h * scale}:flags=neighbor`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(quality), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out + name + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] })
    const n = Math.round(seconds * fps); for (let i = 0; i < n; i++) { if (each) await each(i); const u = await p.evaluate(([k, dt]) => { __step(k, dt); return __grab(dt) }, [Math.round(60 / fps) - 1, 1000 / 60]); if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)) }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log(name, (fs.statSync(out + name + '.mp4').size / 1024).toFixed(0) + ' KB', log.length ? log : '')
  }
  const set = (...a) => p.evaluate(a => { __fight.state.scores = a.map(v => Math.round(v * 720)) }, a)
  return { p, step, film, set, log }
}
export const done = async () => { await b.close(); process.exit(0) }
