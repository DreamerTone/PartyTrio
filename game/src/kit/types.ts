export const animals = ['Gull', 'Cat', 'Bear', 'Bunny']
export const hats = ['Cap', 'Bucket', 'Beanie', 'Pirate', 'Halo']
export type Profile = { name: string; animal: number; hat: number }
export type Input = {
  x: number
  z: number
  jump: boolean
  action: boolean
  held?: boolean
  special: boolean
  emote: number
  choice?: string
  ink?: string
  prompt?: string
  checkpoint?: number
}
export const idle = (): Input => ({
  x: 0,
  z: 0,
  jump: false,
  action: false,
  special: false,
  emote: 0,
})
export type Point = { x: number; y: number; z: number }
export type Body = Point & { vx: number; vy: number; vz: number }
export type Player = Body & {
  id: string
  profile: Profile
  bot: boolean
  angle: number
  emote: number
  mood: number
  wins: number
  score: number
  rounds: number
  cool: number
  stat: number
  vote: string
  ground: boolean
}
export type Phase = 'board' | 'warm' | 'play' | 'twist' | 'results'
export type State = {
  players: Player[]
  frame: number
  game: string
  phase: Phase
  ball: Body
  loaded: string
  loadTime: number
  focus: Point | null
  focusTime: number
  event: string
  eventId: number
  news: string
  newsTime: number
  time: number
  round: number
  twist: number
  options: number[]
  winner: string
  leader: string
  data: any
}
export const names = [
  'Fry Fight',
  'Stack Shack',
  'Pass the Smudge',
  'Fishy Business',
  'Rigged',
  'Backseat Drivers',
  'Act Natural',
  'Pillow Fort',
  'Nest Egg',
  'Meltdown',
  'Side Hustle',
  'Deep Trouble',
  'Inside Job',
  'Petty Gods',
  'Spin Cycle',
]
export const open: string[] = [
  'Fry Fight',
  'Stack Shack',
  'Pass the Smudge',
  'Fishy Business',
  'Rigged',
  'Backseat Drivers',
  'Act Natural',
  'Pillow Fort',
  'Nest Egg',
  'Meltdown',
  'Side Hustle',
  'Deep Trouble',
  'Inside Job',
  'Petty Gods',
  ...(import.meta.env?.DEV ? ['Spin Cycle'] : []),
]
export const doors = names.map((name, i) => ({
  name,
  x: i < 5 ? (i - 2) * 8 : i < 10 ? -20 : 20,
  z: i < 5 ? -16 : ((i % 5) - 2) * 6.6,
}))
export const cannon = { x: 0, z: 0 }
export const trampoline = { x: -8, z: 4 }
