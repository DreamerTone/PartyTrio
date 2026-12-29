import { create, add, tick, register, slug, type Rules } from './rules'
import { idle } from './types'
import type { Input, State } from './types'
import { Controller, type Command, type Identity } from './wire'

const loaders = import.meta.glob<{ rules: Rules }>('../games/*/rules.ts')
const ready = new Set<string>()
export async function loadGame(name: string) {
  if (!name || ready.has(name)) return
  const mod = await loaders['../games/' + slug(name) + '/rules.ts']()
  register(name, mod.rules)
  ready.add(name)
}

let world: State
let loaded = ''
let loading = false
let solo = false
let last = 0
let elapsed = 0
let manual = false
let extra = 0
let steps = 0
const controllers = new Map<string, Controller>()
// A running game owns its roster. A new host rebuilds this queue from the
// open PeerJS links so a departed guest never survives host migration.
const waiting = new Map<string, Identity>()

function admit(user: Identity) {
  const { id, profile } = user
  if (!world.players.some((p) => p.id === id)) {
    if (world.players.length >= 3) return
    if (world.phase !== 'board') {
      waiting.set(id, user)
      return
    }
    add(world, id, profile)
  }
  if (!id.startsWith('bot') && !controllers.has(id)) {
    const controller = new Controller()
    controller.write(idle())
    controllers.set(id, controller)
  }
}

function simulate() {
  if (loading) return
  const now = performance.now()
  // Resume a backgrounded worker in bounded batches so a long sleep cannot
  // instantly finish the match. Render and audio clocks never drive the rules.
  if (!manual) elapsed += Math.min(1000, now - last)
  last = now
  let changed = false
  while (elapsed >= 1000 / 30 || extra > 0) {
    if (world.game !== loaded) {
      loading = true
      loadGame(world.game).then(() => {
        loaded = world.game
        loading = false
        last = performance.now()
      })
      break
    }
    if (extra) extra--
    else elapsed -= 1000 / 30
    const inputs: Record<string, Input> = {}
    for (const [id, ctl] of controllers) {
      const sample = ctl.read(now)
      if (sample) inputs[id] = sample
    }
    const phase = world.phase
    tick(world, inputs)
    if (phase !== world.phase) {
      extra = 0
      if (world.phase === 'board') {
        for (const user of waiting.values()) admit(user)
        waiting.clear()
      }
    }
    if (++steps % 2 === 0 || solo) changed = true
  }
  if (changed) self.postMessage(world)
}

self.onmessage = ({ data }: MessageEvent<Command>) => {
  switch (data.type) {
    case 'start':
      world = data.state ?? create()
      solo = data.solo
      admit(data.user)
      if (solo) {
        admit({ id: 'bot1', profile: { name: 'Pip', animal: 1, hat: 1 } })
        admit({ id: 'bot2', profile: { name: 'Dot', animal: 2, hat: 2 } })
      }
      last = performance.now()
      setInterval(simulate, 1000 / 30)
      break
    case 'join':
      admit(data.user)
      break
    case 'control':
      if (!data.input) {
        waiting.delete(data.id)
        controllers.delete(data.id)
      } else controllers.get(data.id)?.write(data.input)
      break
    case 'manual':
      if (import.meta.env.DEV) {
        manual = data.enabled
        last = performance.now()
        elapsed = 0
      }
      break
    case 'advance':
      if (import.meta.env.DEV) {
        extra += data.frames
        simulate()
      }
      break
  }
}
