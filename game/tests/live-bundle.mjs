// Verify the complete Pages release after publishing, including all lazy games.
// Older chunks are intentionally kept on the server for open tabs.
import { readFileSync, readdirSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { setTimeout as pause } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { open, names } from '../src/kit/types.ts'
const curl = promisify(execFile)
const base = 'https://dreamertone.github.io/PartyTrio/'
const dist = 'dist/'
const release = readFileSync(dist + 'index.html', 'utf8')
  .match(/src="([^"]+.js)"/)[1]
  .split('/')
  .at(-1)
const files = [
  'index.html',
  ...readdirSync(dist + 'party-assets', {
    recursive: true,
    withFileTypes: true,
  })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.parentPath.slice(dist.length) + '/' + entry.name),
]
const size = files
  .map((f) => readFileSync(dist + f).length)
  .reduce((a, b) => a + b, 0)
const request = async (path) =>
  (
    await curl(
      'curl',
      ['-fsSL', '--retry', '2', '--max-time', '25', base + path],
      { encoding: 'buffer', maxBuffer: 8000000 },
    )
  ).stdout
const verify = async (file) => {
  const path = file === 'index.html' ? '?build=' + release : file
  const bytes = readFileSync(dist + file)
  for (let n = 0; n < 3; n++) {
    if (bytes.equals(await request(path))) return
    await pause(2800)
  }
  throw Error('Pages bytes differ from dist for ' + file)
}
assert.deepEqual(open, names)
await verify('index.html')
const pending = files.slice(1)
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (pending.length) await verify(pending.shift())
  }),
)
const config = JSON.parse(
  (await request('rooms.json?build=' + release)).toString(),
)
console.log(
  release,
  open.length,
  'doors',
  files.length,
  'files match',
  size,
  'bytes',
  config.server ? 'Cloudflare rooms enabled' : 'PeerJS rooms',
)
