import { expect, it } from 'vitest'
import { Controller, identity } from '../src/kit/wire'
import { idle } from '../src/kit/types'

it('retains button edges only through the next physics step', () => {
  const guest = new Controller()
  const host = new Controller()
  guest.write({ ...idle(), jump: true, choice: '0', emote: 3 }, 0)
  guest.write({ ...idle(), x: 0.5, action: true }, 15)
  host.write(guest.read(50)!, 75)
  host.write(guest.read(100)!, 76)
  expect(host.read(80)).toEqual({
    ...idle(),
    jump: true,
    action: true,
    choice: '0',
    emote: 3,
    x: 0.5,
  })
  expect(host.read(115)).toEqual({ ...idle(), x: 0.5 })
})

it('halts a stale stick before relinquishing it to a bot', () => {
  const player = new Controller()
  player.write({ ...idle(), z: 1 }, 0)
  expect(player.read(200)?.z).toBe(1)
  expect(player.read(550)).toEqual(idle())
  expect(player.read(2200)).toBeUndefined()
  player.write({ ...idle(), action: true }, 2450)
  expect(player.read(2451)?.action).toBe(true)
})

it('discards unsampled button presses across a stalled tab', () => {
  const player = new Controller()
  player.write({ ...idle(), action: true, jump: true, z: 1 }, 0)
  player.write(idle(), 2400)
  expect(player.read(2401)).toMatchObject(idle())
})

it('keeps invalid stick, profile and button values out of the simulation', () => {
  const player = new Controller()
  player.write({ ...idle(), x: Infinity, z: 5, emote: -1 }, 0)
  expect(player.read(5)).toEqual({ ...idle(), z: 1 })
  const user = {
    id: 'a'.repeat(24),
    profile: { name: ' Pal ', animal: 2, hat: 1 },
  }
  expect(identity(user)?.profile.name).toBe('Pal')
  expect(identity({ ...user, id: 'other' })).toBeUndefined()
  expect(
    identity({ ...user, profile: { ...user.profile, animal: 30 } }),
  ).toBeUndefined()
})
