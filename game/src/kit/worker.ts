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
let localId = ''
let paused = false
let waitingForInput = false
let releaseStick = false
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

const moving = (i: Input) => Math.hypot(i.x, i.z) > 0.05

function acting(i: Input) {
  return (
    (!releaseStick && moving(i)) ||
    i.jump ||
    i.action ||
    i.special ||
    i.choice ||
    i.ink ||
    i.prompt
  )
}

function simulate() {
  if (loading || paused) return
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
    const inputs: Record<string, Input> = {}
    for (const [id, ctl] of controllers) {
      const sample = ctl.read(now, solo ? 250 : undefined)
      if (sample) inputs[id] = sample
    }
    // An absent input means “use the bot” to tick(). A solo player always
    // owns their seat. A stalled browser also stops the whole solo clock.
    if (solo && !inputs[localId] && !extra) {
      elapsed = 0
      break
    }
    if (solo || world.players.length === 1) inputs[localId] ??= idle()
    if (waitingForInput) {
      const input = inputs[localId]
      if (extra || acting(input)) waitingForInput = false
      // Let a saved checkpoint reach the practice pad before the first move.
      else if (
        world.phase === 'warm' &&
        input.checkpoint &&
        input.checkpoint > world.data.save
      )
        inputs[localId] = { ...idle(), checkpoint: input.checkpoint }
      else {
        elapsed = 0
        break
      }
    }
    if (extra) extra--
    else elapsed -= 1000 / 30
    const phase = world.phase
    const setup = phase === 'warm' && !world.data.started
    const writing = world.data.stage === 'write'
    // An arena can change camera yaw, so a held thumb might suddenly have a
    // different world direction. Require neutral or a fresh button edge.
    const held = solo && moving(inputs[localId])
    if (solo && setup) {
      const { checkpoint, choice } = inputs[localId]
      inputs[localId] = { ...idle(), checkpoint, choice }
    }
    tick(world, inputs)
    // Give the player time to read the scene. Move or act to start, with
    // that first input going straight into the game. Writing is optional.
    if (
      solo &&
      ((setup && world.phase === 'warm') ||
        (world.phase === 'play' &&
          (phase !== 'play' || (writing && world.data.stage === 'draw'))))
    ) {
      waitingForInput = world.data.stage !== 'write'
      releaseStick = held
    }
    if (phase !== world.phase) {
      extra = 0
      if (world.phase === 'board') {
        for (const user of waiting.values()) admit(user)
        waiting.clear()
      }
    }
    if (++steps % 2 === 0 || solo) changed = true
  }
  if (changed)
    self.postMessage(waitingForInput ? { ...world, waiting: true } : world)
}

self.onmessage = ({ data }: MessageEvent<Command>) => {
  switch (data.type) {
    case 'start':
      world = data.state ?? create()
      solo = data.solo
      localId = data.user.id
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
      if (paused) break
      if (
        waitingForInput &&
        data.id === localId &&
        data.input &&
        !moving(data.input)
      )
        releaseStick = false
      if (!data.input) {
        waiting.delete(data.id)
        controllers.delete(data.id)
      } else controllers.get(data.id)?.write(data.input)
      break
    case 'pause':
      if (solo) {
        paused = data.enabled
        controllers.set(localId, new Controller())
        last = performance.now()
        elapsed = extra = 0
      }
      break
    case 'manual':
      if (import.meta.env.DEV) {
        manual = data.enabled
        last = performance.now()
        elapsed = 0
      }
      break
    case 'advance':
      if (import.meta.env.DEV && !paused) {
        extra += data.frames
        simulate()
      }
      break
  }
}
