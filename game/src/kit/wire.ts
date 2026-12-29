import {
  animals,
  hats,
  idle,
  type Input,
  type Profile,
  type State,
} from './types'

// Players retain the last stick direction while waiting for the next sample.
// Button edges survive both the render-to-network and network-to-tick boundaries.
export class Controller {
  private pending = idle()
  private last = -Infinity

  write(input: Input, now = performance.now()) {
    // A tap queued before the browser went to sleep must never fire on wake.
    const before = now - this.last > 500 ? idle() : this.pending
    this.pending = {
      x: Number.isFinite(input.x) ? Math.max(-1, Math.min(1, input.x)) : 0,
      z: Number.isFinite(input.z) ? Math.max(-1, Math.min(1, input.z)) : 0,
      jump: input.jump === true || before.jump,
      held: input.held === true || undefined,
      action: input.action === true || before.action,
      special: input.special === true || before.special,
      emote:
        Number.isInteger(input.emote) && input.emote >= 1 && input.emote <= 4
          ? input.emote
          : before.emote,
      checkpoint:
        typeof input.checkpoint === 'number' &&
        Number.isInteger(input.checkpoint) &&
        input.checkpoint >= 1 &&
        input.checkpoint <= 24
          ? input.checkpoint
          : before.checkpoint,
      ink:
        typeof input.ink === 'string' &&
        input.ink.length <= 2400 &&
        /^[A-Za-z0-9_#-]*$/.test(input.ink)
          ? input.ink
          : before.ink,
      prompt:
        typeof input.prompt === 'string'
          ? input.prompt.trim().slice(0, 42)
          : before.prompt,
      choice:
        typeof input.choice === 'string' && input.choice
          ? input.choice.slice(0, 64)
          : before.choice,
    }
    this.last = now
  }

  read(now = performance.now(), timeout = 2050) {
    if (now - this.last > timeout) return
    const pending = this.pending
    this.pending = { ...idle(), x: pending.x, z: pending.z, held: pending.held }
    return now - this.last > 500 ? idle() : pending
  }
}

export type Identity = { id: string; profile: Profile }

export function identity(data: unknown): Identity | undefined {
  const user = data as Identity | null
  if (typeof user?.id !== 'string' || !/^[a-f0-9]{24}$/.test(user.id)) return
  const p = user.profile
  if (
    typeof p?.name !== 'string' ||
    !Number.isInteger(p.hat) ||
    !Number.isInteger(p.animal)
  )
    return
  if (!(p.animal in animals) || !(p.hat in hats)) return
  return {
    id: user.id,
    profile: {
      name: p.name.trim().slice(0, 20) || 'Pal',
      animal: p.animal,
      hat: p.hat,
    },
  }
}

export type Command =
  | { type: 'start'; user: Identity; solo: boolean; state?: State }
  | { type: 'join'; user: Identity }
  | { type: 'control'; id: string; input?: Input }
  | { type: 'pause'; enabled: boolean }
  | { type: 'manual'; enabled: boolean }
  | { type: 'advance'; frames: number }
