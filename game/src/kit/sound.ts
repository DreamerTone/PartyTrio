// All sounds are synthesized locally. Open the audio graph during a real gesture,
// including the name screen, so WebKit can resume it before the first round.
let ctx: AudioContext | undefined
let master: GainNode
let noise: AudioBuffer
let level = 0.55
let track = 'off'
let next = 0,
  beat = 0
let timer: number | undefined

function unlock() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = level
    master.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    // Start a silent sample on iOS while user activation is still valid.
    const wake = ctx.createBufferSource()
    wake.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    wake.connect(master)
    wake.start()
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  schedule()
}
for (const type of ['pointerdown', 'touchend', 'keydown']) {
  window.addEventListener(type, unlock, { capture: true, passive: true })
}

export function volume(v: number) {
  level = Math.min(1, Math.max(0, v))
  if (ctx) master.gain.setTargetAtTime(level, ctx.currentTime, 0.018)
}

// Start Hz, end Hz, duration, amplitude, timbre, offset in the sound.
type Note = [
  number,
  number,
  number,
  number,
  ('sine' | 'triangle' | 'square' | 'noise')?,
  number?,
]
function play(
  at: number,
  [from, to, length, gain, wave = 'sine', delay = 0]: Note,
) {
  if (!ctx || !level) return
  const start = at + delay,
    end = start + length
  const env = ctx.createGain()
  env.gain.setValueAtTime(0, start)
  env.gain.linearRampToValueAtTime(gain, start + 0.005)
  env.gain.exponentialRampToValueAtTime(0.0001, end)
  env.connect(master)
  if (wave === 'noise') {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    src.buffer = noise
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, end)
    src.connect(filter).connect(env)
    src.start(start)
    src.stop(end)
  } else {
    const src = ctx.createOscillator()
    src.type = wave
    src.frequency.setValueAtTime(from, start)
    src.frequency.exponentialRampToValueAtTime(to, end)
    src.connect(env)
    src.start(start)
    src.stop(end)
  }
}

const effects: Record<string, Note[]> = {
  take: [
    [322, 720, 0.132, 0.135, 'triangle'],
    [742, 875, 0.135, 0.076, 'sine', 0.07],
  ],
  upgrade: [523, 784, 1046].map((n, i) => [
    n,
    n,
    0.242,
    0.114,
    'triangle',
    i * 0.057,
  ]),
  route: [
    [589, 590, 0.162, 0.084, 'square'],
    [743, 744, 0.204, 0.072, 'triangle', 0.089],
  ],
  go: [
    [155, 247, 0.354, 0.11, 'triangle'],
    [622, 622, 0.156, 0.066, 'square', 0.1],
    [880, 880, 0.285, 0.077, 'triangle', 0.24],
  ],
  blast: [
    [735, 201, 0.153, 0.104, 'triangle'],
    [1364, 472, 0.073, 0.094, 'noise'],
  ],
  shove: [
    [1210, 246, 0.216, 0.163, 'noise'],
    [169, 69, 0.156, 0.115],
  ],
  spray: [
    [2231, 4522, 0.167, 0.148, 'noise'],
    [2128, 1530, 0.101, 0.046],
  ],
  triple: [0, 1, 2].map((i) => [
    910 + i * 122,
    340,
    0.19,
    0.117,
    'triangle',
    i * 0.064,
  ]),
  shield: [
    [176, 352, 0.42, 0.156, 'triangle'],
    [530, 710, 0.421, 0.087, 'sine', 0.09],
    [1056, 1060, 0.55, 0.057, 'sine', 0.118],
  ],
  freeze: [
    [1140, 5870, 0.422, 0.18, 'noise'],
    [2636, 2612, 0.486, 0.053],
    [3550, 3492, 0.4, 0.062, 'sine', 0.069],
  ],
  combo: [
    [1320, 1480, 0.198, 0.068],
    [1570, 1740, 0.213, 0.062, 'triangle', 0.064],
  ],
  ouch: [
    [366, 82, 0.328, 0.15, 'triangle'],
    [924, 147, 0.162, 0.119, 'noise'],
  ],
  wave: [
    [286, 514, 0.554, 0.1, 'triangle'],
    [360, 1964, 0.675, 0.142, 'noise'],
  ],
  boss: [
    [98, 93, 0.768, 0.144, 'square'],
    [382, 86, 0.94, 0.164, 'triangle', 0.142],
    [1198, 241, 0.64, 0.174, 'noise'],
  ],
  save: [659, 784, 988, 1318].map((n, i) => [
    n,
    n,
    0.395,
    0.121,
    'sine',
    i * 0.097,
  ]),
  melt: [
    [590, 121, 0.72, 0.181, 'triangle'],
    [177, 63, 0.631, 0.137, 'sine', 0.283],
    [1049, 276, 0.644, 0.133, 'noise'],
  ],
  build: [
    [320, 127, 0.134, 0.177, 'triangle'],
    [540, 327, 0.096, 0.132, 'triangle', 0.043],
    [2540, 260, 0.137, 0.138, 'noise'],
  ],
  gear: [
    [680, 721, 0.22, 0.148, 'triangle'],
    [1055, 1090, 0.223, 0.09, 'sine', 0.055],
    [1480, 1590, 0.351, 0.124, 'sine', 0.124],
  ],
  bash: [
    [1400, 164, 0.256, 0.243, 'noise'],
    [220, 121, 0.114, 0.091, 'triangle', 0.117],
  ],
  smash: [
    [2710, 316, 0.352, 0.344, 'noise'],
    [196, 66, 0.279, 0.18, 'triangle'],
    [2600, 1140, 0.106, 0.23, 'noise', 0.177],
    [725, 2020, 0.23, 0.113, 'sine', 0.252],
    [1020, 1771, 0.296, 0.111, 'sine', 0.307],
  ],
  job: [
    [392, 392, 0.168, 0.129, 'triangle'],
    [624, 624, 0.235, 0.138, 'triangle', 0.084],
    [778, 778, 0.366, 0.14, 'triangle', 0.158],
  ],
  pose: [
    [620, 832, 0.116, 0.086, 'square'],
    [890, 617, 0.134, 0.065, 'square', 0.09],
  ],
  pie: [
    [520, 1280, 0.311, 0.17, 'noise'],
    [466, 880, 0.23, 0.076, 'triangle'],
  ],
  splat: [
    [830, 91, 0.329, 0.31, 'noise'],
    [280, 129, 0.19, 0.165],
    [980, 350, 0.245, 0.072, 'triangle', 0.17],
  ],
  caught: [
    [1860, 133, 0.33, 0.51, 'noise'],
    [280, 110, 0.19, 0.255],
    [599, 413, 0.3, 0.12, 'triangle', 0.117],
    [412, 94, 0.382, 0.143, 'triangle', 0.28],
  ],
  miss: [
    [988, 360, 0.51, 0.061, 'triangle'],
    [993, 166, 0.45, 0.077, 'noise'],
  ],
  rerun: [
    [244, 1133, 0.323, 0.113, 'triangle'],
    [837, 194, 0.297, 0.133, 'triangle', 0.27],
    [1407, 237, 0.298, 0.074, 'noise', 0.19],
  ],
  throttle: [
    [64, 141, 0.59, 0.112, 'triangle'],
    [132, 280, 0.56, 0.037, 'triangle'],
    [154, 467, 0.48, 0.067, 'noise'],
  ],
  tire: [
    [1715, 410, 0.28, 0.123, 'noise'],
    [767, 494, 0.22, 0.039, 'triangle'],
  ],
  horn: [
    [306, 303, 0.33, 0.09, 'square'],
    [386, 381, 0.35, 0.085, 'square'],
    [306, 297, 0.42, 0.077, 'square', 0.16],
    [450, 441, 0.4, 0.081, 'triangle', 0.16],
  ],
  wipe: [
    [360, 1270, 0.36, 0.17, 'noise'],
    [390, 840, 0.26, 0.076, 'triangle', 0.044],
    [1270, 340, 0.4, 0.17, 'noise', 0.38],
    [840, 370, 0.3, 0.076, 'triangle', 0.44],
  ],
  dash: [
    [410, 3500, 0.27, 0.22, 'noise'],
    [90, 625, 0.19, 0.16, 'triangle'],
  ],
  guard: [
    [485, 401, 0.44, 0.12, 'triangle'],
    [882, 880, 0.34, 0.085, 'sine', 0.06],
  ],
  brush: [
    [2400, 450, 0.21, 0.068, 'noise'],
    [660, 750, 0.123, 0.066, 'triangle'],
  ],
  jump: [
    [270, 870, 0.23, 0.22, 'triangle'],
    [1200, 2400, 0.11, 0.08, 'noise'],
  ],
  land: [
    [130, 52, 0.14, 0.23],
    [500, 130, 0.14, 0.17, 'noise'],
  ],
  emote: [
    [740, 985, 0.12, 0.18, 'triangle'],
    [1110, 1470, 0.2, 0.14, 'triangle', 0.08],
  ],
  fire: [
    [180, 36, 0.68, 0.55],
    [1900, 150, 0.52, 0.48, 'noise'],
    [520, 2150, 0.73, 0.09, 'sine', 0.08],
  ],
  load: [
    [760, 350, 0.13, 0.17, 'triangle'],
    [140, 50, 0.26, 0.28, 'sine', 0.08],
  ],
  boing: [
    [115, 520, 0.22, 0.3, 'triangle'],
    [520, 240, 0.17, 0.14, 'triangle', 0.18],
    [240, 920, 0.33, 0.12, 'triangle', 0.31],
  ],
  kick: [
    [370, 66, 0.19, 0.33],
    [3600, 440, 0.12, 0.2, 'noise'],
  ],
  click: [
    [800, 1200, 0.08, 0.14],
    [1490, 720, 0.05, 0.08, 'triangle'],
  ],
  join: [
    [523, 523, 0.29, 0.19, 'triangle'],
    [659, 659, 0.29, 0.19, 'triangle', 0.08],
    [784, 784, 0.4, 0.18, 'triangle', 0.16],
  ],
  win: [523, 659, 784, 1046, 988, 1175, 1568].map((n, i) => [
    n,
    n,
    0.52,
    0.2,
    'triangle',
    i * 0.115,
  ]),
  vote: [
    [490, 490, 0.16, 0.17, 'triangle'],
    [730, 730, 0.24, 0.19, 'triangle', 0.08],
  ],
  pop: [[390, 1100, 0.12, 0.2]],
  splash: [
    [2300, 300, 0.56, 0.43, 'noise'],
    [370, 1000, 0.15, 0.14, 'sine', 0.1],
    [690, 1610, 0.14, 0.14, 'sine', 0.24],
  ],
  hit: [
    [380, 80, 0.16, 0.27, 'triangle'],
    [800, 170, 0.31, 0.37, 'noise'],
  ],
  throw: [
    [700, 2950, 0.26, 0.24, 'noise'],
    [510, 190, 0.22, 0.11],
  ],
  catch: [
    [290, 140, 0.12, 0.26],
    [550, 790, 0.14, 0.17, 'triangle', 0.045],
  ],
  sizzle: [
    [1400, 5200, 1.25, 0.17, 'noise'],
    [3000, 1900, 0.66, 0.12, 'noise', 0.32],
    [270, 76, 0.12, 0.18],
  ],
  bell: [
    [1397, 1397, 0.91, 0.16],
    [2796, 2796, 0.5, 0.06],
    [1760, 1760, 0.61, 0.12, 'sine', 0.11],
  ],
  dig: [
    [1003, 482, 0.114, 0.147, 'triangle'],
    [2440, 663, 0.083, 0.159, 'noise'],
  ],
  break: [
    [1311, 188, 0.191, 0.18, 'noise'],
    [241, 73, 0.127, 0.136, 'triangle'],
    [1225, 539, 0.126, 0.087, 'noise', 0.069],
  ],
  gem: [
    [988, 988, 0.283, 0.127],
    [1482, 1482, 0.265, 0.09, 'sine', 0.075],
  ],
  gold: [1318, 1568, 1976, 2637].map((n, i) => [
    n,
    n,
    0.316,
    0.089,
    'sine',
    0.062 * i,
  ]),
  rope: [
    [149, 876, 0.379, 0.096, 'triangle'],
    [690, 1273, 0.429, 0.075, 'noise'],
    [133, 84, 0.144, 0.149, 'triangle', 0.31],
  ],
  rain: [0, 1, 2, 3, 4].map((n) => [
    782 + 129 * n,
    371 + 66 * n,
    0.112,
    0.111,
    'sine',
    0.049 * n,
  ]),
  seed: [
    [183, 487, 0.092, 0.16],
    [512, 1144, 0.163, 0.086, 'triangle', 0.047],
  ],
  cow: [
    [128, 166, 0.172, 0.116, 'triangle'],
    [154, 93, 0.373, 0.141, 'triangle', 0.131],
    [879, 896, 0.129, 0.049, 'sine', 0.196],
  ],
  bridge: [139, 165, 179, 211].map((n, i) => [
    n * 1.89,
    n,
    0.135,
    0.144,
    'triangle',
    i * 0.069,
  ]),
  bolt: [
    [6776, 561, 0.452, 0.231, 'noise'],
    [311, 40, 0.375, 0.185, 'triangle'],
    [151, 36, 0.599, 0.128, 'triangle', 0.224],
  ],
  frog: [
    [104, 278, 0.143, 0.137, 'triangle'],
    [230, 69, 0.175, 0.117, 'square', 0.094],
    [356, 106, 0.276, 0.126, 'triangle', 0.226],
  ],
  ping: [
    [987, 987, 0.163, 0.12],
    [1975, 1975, 0.46, 0.069, 'sine', 0.087],
  ],
  dark: [
    [311, 38, 0.426, 0.123, 'triangle'],
    [3800, 112, 0.364, 0.064, 'noise'],
  ],
  door: [
    [1287, 820, 0.063, 0.093, 'triangle'],
    [192, 121, 0.17, 0.125, 'triangle', 0.086],
    [2338, 724, 0.104, 0.103, 'noise', 0.102],
  ],
  sneak: [
    [1321, 410, 0.151, 0.115, 'noise'],
    [167, 145, 0.116, 0.09],
  ],
  grab: [
    [385, 677, 0.13, 0.098, 'triangle'],
    [655, 1123, 0.148, 0.084, 'triangle', 0.058],
  ],
  drop: [
    [231, 76, 0.177, 0.16, 'triangle'],
    [1266, 273, 0.087, 0.109, 'noise'],
  ],
  clear: [349, 440, 523, 698, 880, 1046].map((n, i) => [
    n,
    n,
    0.54,
    0.104,
    'triangle',
    0.067 * i,
  ]),
  bank: [523, 659, 784, 1046].map((n, i) => [
    n,
    n,
    0.341,
    0.107,
    'triangle',
    0.058 * i,
  ]),
  climb: [
    [342, 455, 0.142, 0.079, 'triangle'],
    [440, 760, 0.115, 0.122, 'noise', 0.079],
  ],
  escape: [
    [784, 1481, 0.352, 0.099, 'triangle'],
    [1481, 1481, 0.385, 0.086, 'sine', 0.273],
  ],
  alarm: [0, 1, 2].map((i) => [413, 719, 0.374, 0.091, 'square', i * 0.39]),
  burn: [
    [4557, 384, 0.581, 0.284, 'noise'],
    [548, 78, 0.452, 0.128, 'triangle'],
    [489, 69, 0.451, 0.106, 'sine', 0.091],
  ],
  tick: [[980, 740, 0.08, 0.11]],
}
const suds: Record<string, Note[]> = {
  dash: [
    [2934, 354, 0.227, 0.18, 'noise'],
    [667, 197, 0.136, 0.124, 'triangle'],
  ],
  power: [
    [215, 740, 0.22, 0.145],
    [460, 1180, 0.17, 0.089, 'triangle', 0.065],
    [3166, 1800, 0.204, 0.056, 'noise', 0.129],
  ],
  hit: [
    [192, 51, 0.247, 0.19, 'triangle'],
    [1768, 133, 0.21, 0.18, 'noise'],
  ],
  miss: [
    [245, 149, 0.144, 0.125, 'triangle'],
    [147, 109, 0.127, 0.137, 'triangle', 0.132],
  ],
  fall: [
    [841, 118, 0.567, 0.105, 'triangle'],
    [1245, 197, 0.352, 0.089, 'noise', 0.249],
  ],
  zip: [
    [230, 2789, 0.31, 0.128, 'noise'],
    [380, 981, 0.215, 0.117, 'triangle'],
    [1490, 1452, 0.276, 0.093, 'sine', 0.163],
  ],
  save: [523, 660, 784, 1046].map((f, j) => [
    f,
    f,
    0.32,
    0.145,
    'triangle',
    j * 0.085,
  ]),
}
export function sound(event: string) {
  if (!ctx || !event || document.hidden) return
  if (track === 'Spin Cycle' && suds[event]) {
    for (const note of suds[event]) play(ctx.currentTime, note)
    return
  }
  if (track === 'Side Hustle') {
    const at = ctx.currentTime
    if (event === 'take') {
      play(at, [1538, 1580, 0.115, 0.117])
      play(at, [2010, 2120, 0.223, 0.099, 'sine', 0.072])
      return
    }
    if (event === 'horn') {
      play(at, [348, 532, 0.162, 0.057, 'square'])
      play(at, [445, 698, 0.173, 0.08, 'triangle', 0.091])
      return
    }
    if (event === 'sizzle') {
      play(at, [2960, 714, 0.273, 0.235, 'noise'])
      play(at, [197, 671, 0.128, 0.111, 'triangle', 0.059])
      return
    }
    if (event === 'ouch') {
      for (let j = 0; j < 3; j++)
        play(at, [466, 140, 0.168, 0.09, 'triangle', j * 0.102])
      play(at, [480, 2864, 0.38, 0.168, 'noise'])
      return
    }
  }
  if (track === 'Pillow Fort' && event === 'fire') {
    play(ctx.currentTime, [710, 123, 0.214, 0.455, 'noise'])
    play(ctx.currentTime, [248, 54, 0.322, 0.243, 'triangle'])
    return
  }
  for (const note of effects[event] ?? effects.pop) play(ctx.currentTime, note)
}

// Eight eighth-notes per bar. Play slightly late offbeats on the Boardwalk.
const chords = [
  [48, 52, 55, 57],
  [45, 48, 52, 55],
  [41, 45, 48, 52],
  [43, 47, 50, 53],
]
const hook = [
  [1, -1, 2, 3, -1, 2, 1, -1],
  [-1, 3, -1, 2, 1, -1, -1, -1],
  [3, -1, 2, -1, 1, 2, -1, 3],
  [2, -1, -1, 0, 1, -1, -1, -1],
]
// A bouncing bass line and clinking bottles follow the kitchen rush.
function kitchen(at: number, bar: number, step: number) {
  const root = [48, 53, 55, 48][bar]
  const hz = (x: number) => 440 * 2 ** ((x + root - 69) / 12)
  if (!(step % 2)) {
    const bass = hz([0, -5, 0, -3][step / 2] - 12)
    play(at, [bass * 1.1, bass, 0.35, 0.19, 'triangle'])
    play(at, [170, 60, 0.16, 0.1])
  } else {
    play(at, [4000, 1900, 0.12, 0.032, 'noise'])
    for (const k of [4, 7, 10])
      play(at, [hz(k), hz(k), 0.13, 0.039, 'triangle'])
  }
  const tune = [
    [12, -1, 16, 19, -1, 21, 19, 16],
    [12, -1, 9, 10, 12, -1, -1, 7],
    [10, -1, 14, 10, 7, 9, 10, -1],
    [12, -1, 7, 9, 12, -1, -1, -1],
  ][bar][step]
  if (tune >= 0 && beat % 128 < 96) {
    const n = hz(tune)
    play(at, [n, n, 0.26, 0.088])
    play(at, [n * 3.003, n * 3, 0.084, 0.035])
  }
}
function schedule() {
  if (!ctx || ctx.state !== 'running' || track === 'off' || document.hidden)
    return
  const board = track === ''
  const seed = [...track].reduce((n, c) => n + c.charCodeAt(0), 0)
  const eighth =
    30 / (track === 'Stack Shack' ? 133 : board ? 101 : 118 + (seed % 30))
  next = Math.max(next, ctx.currentTime)
  while (next < ctx.currentTime + 0.21) {
    const bar = Math.floor(beat / 8) % 4,
      step = beat % 8
    const chord = chords[(bar + seed) % 4]
    const hz = (m: number) => 440 * 2 ** ((m + (seed % 7) - 69) / 12)
    const at = next + (board && step % 2 ? 0.034 : 0)
    if (track === 'Side Hustle') {
      // A street band with a syncopated bass, brushed snare and short brass answers.
      const root = [46, 51, 48, 53][bar]
      if ([0, 3, 5, 6].includes(step)) {
        const n = hz(root + [0, 0, 0, 7, 0, 12, 7, 0][step] - 12)
        play(at, [n * 1.06, n, 0.325, 0.157, 'triangle'])
        play(at, [152, 47, 0.162, 0.104])
      }
      if (step === 2 || step === 6) {
        play(at, [3340, 480, 0.159, 0.082, 'noise'])
        play(at, [432, 139, 0.121, 0.067, 'triangle'])
      } else if (step % 2 === 1) play(at, [6423, 4793, 0.091, 0.042, 'noise'])
      if (step === 1 || step === 4 || step === 7) {
        for (const k of [7, bar === 2 ? 15 : 16])
          play(at, [hz(root + k), hz(root + k), 0.136, 0.036, 'triangle'])
      }
      const tune = [
        0, 70, 74, 77, 0, 74, 72, 0, 0, 70, 67, 0, 0, 0, 65, 67, 0, 72, 75, 79,
        0, 82, 79, 75, 72, 0, 69, 0, 65, 0, 0, 0,
      ][beat % 32]
      if (tune && beat % 128 < 96) {
        const n = hz(tune - (beat % 64 >= 32 ? 12 : 0))
        play(at, [n * 0.955, n, 0.267, 0.073, 'triangle'])
        play(at, [2 * n, 2 * n, 0.103, 0.02, 'square', 0.025])
      }
      next += step % 2 ? 0.196 : 0.221
      beat++
      continue
    }
    if (track === 'Spin Cycle') {
      // Six clunks to a revolution. A plucked tune circles back and
      // changes register over four verses, with breaks for the spin drum.
      const beatIn = beat % 12,
        verse = Math.floor(beat / 96) % 4,
        measure = Math.floor(beat / 12) % 8
      const root =
        [50, 47, 43, 45, 50, 47, 43, 45][measure] + [0, 5, 2, -2][verse]
      if (beatIn % 3 === 0) {
        const f = hz(root - 12 + [0, 7, 12, 7][beatIn / 3])
        play(at, [f * 1.14, f, 0.393, 0.169, 'triangle'])
        play(at, [119, 57, 0.153, 0.128])
      }
      if (beatIn % 6 === 3) {
        play(at, [394, 293, 0.132, 0.073, 'triangle'])
        play(at, [4222, 641, 0.19, 0.079, 'noise'])
      }
      if (beatIn % 3 === 2) play(at, [6900, 2208, 0.122, 0.037, 'noise'])
      const note = [0, 7, 12, 16, 11, 14, 7, 9, 4, 7, 2, 0][
        (beatIn + measure * 3) % 12
      ]
      if (
        measure !== 7 &&
        (verse !== 3 || beatIn % 3 === 0) &&
        (beatIn % 3 !== 1 || measure % 2 === 1)
      ) {
        const pitch = hz(
          root + note + (measure === 1 || measure === 5 ? -1 : 0),
        )
        play(at, [pitch * 1.012, pitch, 0.369, 0.067, 'triangle'])
        play(at, [pitch * 2.007, pitch * 2, 0.23, 0.035])
        if (verse === 1 || verse === 2)
          play(at, [
            pitch * 1.492,
            pitch * 1.5,
            0.182,
            0.016,
            'triangle',
            0.133,
          ])
      }
      if (measure === 7 && beatIn > 8)
        play(at, [620, 198, 0.153, 0.061, 'noise'])
      next += [0.168, 0.193, 0.149, 0.16][verse]
      beat++
      continue
    }
    if (track === 'Petty Gods') {
      // A lilting harp in six, with a small wooden flute hiding in the arpeggios.
      const ix = beat % 6,
        root = [48, 53, 57, 55, 52, 50, 53, 55][Math.floor(beat / 6) % 8]
      const minor = [50, 52, 57].includes(root)
      const tune = [0, 7, minor ? 15 : 16, 19, 12, 7][ix]
      const f = hz(root + tune)
      play(at, [f * 1.034, f, 0.53, 0.058, 'triangle'])
      play(at, [f * 2, f * 2, 0.158, 0.019])
      if (!ix) {
        const low = hz(root - 12)
        play(at, [low, low, 0.864, 0.106])
      }
      if (ix === 3) play(at, [163, 76, 0.186, 0.075, 'triangle'])
      if (ix === 2 || ix === 5) play(at, [4177, 2137, 0.112, 0.043, 'noise'])
      const top = [76, 79, 0, 84, 81, 0, 76, 0, 72, 74, 76, 79, 0, 0, 77, 0][
        Math.floor(beat / 3) % 16
      ]
      if (top && beat % 3 === 0 && beat % 144 < 96) {
        const n = hz(top - (beat % 96 < 48 ? 0 : 12))
        play(at, [n * 0.979, n, 0.485, 0.049, 'sine', 0.033])
        play(at, [n * 0.51, n * 0.5, 0.328, 0.022, 'triangle', 0.043])
      }
      beat++
      next += 0.192
      continue
    }
    if (track === 'Inside Job') {
      // Upright bass walking in pairs and brushed snare with a vibraphone reply.
      const base = [38, 41, 43, 37][bar]
      if ([0, 2, 3, 5, 6].includes(step)) {
        const f = hz(base + [0, 0, 7, 12, 0, 7, 3, 0][step])
        play(at, [f * 1.065, f, 0.24, 0.139, 'triangle'])
        play(at, [f * 2, f, 0.063, 0.069])
      }
      if (step === 2 || step === 6) play(at, [3290, 786, 0.25, 0.062, 'noise'])
      else if (step % 2) play(at, [5713, 3642, 0.067, 0.038, 'noise'])
      const key = [
        62, 0, 0, 65, 0, 0, 0, 69, 0, 0, 68, 0, 65, 0, 0, 0, 0, 70, 69, 0, 67,
        0, 0, 62, 0, 0, 0, 61, 64, 0, 69, 0,
      ][beat % 32]
      if (key && beat % 128 < 96) {
        const f = hz(key + (beat % 64 < 32 ? 12 : 0))
        play(at, [f, f, 0.441, 0.075])
        play(at, [f * 3.02, f * 3, 0.106, 0.028])
        play(at, [f, f, 0.22, 0.013, 'sine', 0.219])
      }
      if (step === 4)
        for (const k of [10, 15, 19])
          play(at, [hz(base + k), hz(base + k), 0.309, 0.034, 'triangle'])
      next += step % 2 ? 0.187 : 0.265
      beat++
      continue
    }
    if (track === 'Deep Trouble') {
      // Pick strokes on a 3 + 3 + 2 rhythm, with a second chime echoing down the shaft.
      const base = [45, 41, 50, 43][bar]
      if ([0, 3, 6].includes(step)) {
        const bass = hz(base + (step === 3 ? 7 : 0))
        play(at, [bass * 1.11, bass, 0.352, 0.125, 'triangle'])
        play(at, [129, 53, 0.234, 0.113])
      }
      if (step === 2 || step === 5 || step === 7)
        play(at, [2363, 723, 0.097, 0.077, 'noise'])
      const note = [
        69, 0, 64, 72, 69, 0, 67, 0, 65, 0, 60, 69, 0, 0, 72, 0, 74, 72, 0, 69,
        0, 67, 65, 0, 62, 0, 0, 67, 0, 0, 64, 0,
      ][beat % 32]
      if (note && beat % 128 < 96) {
        const f = hz(note - (beat % 64 >= 32 ? 12 : 0))
        play(at, [f, f, 0.467, 0.076])
        play(at, [f * 2.02, f * 2, 0.23, 0.037, 'sine', 0.037])
        play(at, [f, f, 0.447, 0.021, 'sine', 0.347])
      }
      beat++
      next += 0.216
      continue
    }
    if (track === 'Meltdown') {
      // Truck chimes in two parts over a skipping bass and brushed snare.
      const root = [48, 53, 50, 55][bar]
      if (step === 0 || step === 3 || step === 4 || step === 6) {
        const low = hz(root + (step === 3 || step === 6 ? -5 : -12))
        play(at, [low * 1.05, low, 0.313, 0.164, 'triangle'])
        if (!step) play(at, [179, 46, 0.161, 0.118])
      } else play(at, [3350, 803, 0.134, 0.068, 'noise'])
      const tune = [
        76, 0, 79, 76, 72, 0, 76, 0, 77, 0, 81, 77, 72, 0, 0, 0, 74, 77, 81, 0,
        79, 77, 74, 0, 71, 0, 74, 0, 79, 0, 0, 0,
      ][beat % 32]
      if (tune && beat % 128 < 96) {
        const n = hz(tune - (beat % 64 >= 32 ? 12 : 0))
        play(at, [n, n, 0.53, 0.075])
        play(at, [n * 2.013, n * 2, 0.26, 0.024])
        if (step % 2 === 0)
          play(at, [n / 2, n / 2, 0.36, 0.041, 'triangle', 0.038])
      } else if (step % 2 === 1)
        play(at, [hz(root + 7), hz(root + 7), 0.159, 0.068, 'triangle'])
      beat++
      next += step % 2 ? 0.201 : 0.238
      continue
    }
    if (track === 'Nest Egg') {
      // A whistled round over plucked strings, with a quieter answering voice.
      const root = [50, 47, 55, 52, 50, 47, 55, 45][Math.floor(beat / 8) % 8]
      const bass = hz(root + (step % 4 === 0 ? -12 : -5))
      if (step % 2 === 0) {
        play(at, [bass * 1.08, bass, 0.382, 0.13, 'triangle'])
        play(at, [1300, 260, 0.094, 0.06, 'noise'])
      } else {
        play(at, [hz(root + 7), hz(root + 7), 0.154, 0.058, 'triangle'])
        play(at, [
          hz(root + 14),
          hz(root + 14),
          0.169,
          0.046,
          'triangle',
          0.019,
        ])
      }
      const pattern = [
        74, 78, 81, 0, 83, 81, 78, 74, 71, 0, 74, 78, 0, 0, 0, 0, 74, 71, 67, 0,
        69, 71, 74, 0, 76, 0, 74, 71, 69, 0, 0, 0,
      ]
      const tune = pattern[beat % 32]
      if (tune && beat % 128 < 96) {
        const note = hz(tune + (beat % 64 >= 32 ? -5 : 0))
        play(at, [note * 0.94, note, 0.071, 0.053])
        play(at, [note, note * 1.008, 0.402, 0.063, 'sine', 0.042])
        play(at, [note * 2, note * 1.998, 0.135, 0.024, 'triangle', 0.067])
      } else if (step >= 5) play(at, [1700, 2700, 0.132, 0.042, 'noise'])
      beat++
      next += step % 2 ? 0.203 : 0.246
      continue
    }
    if (track === 'Pillow Fort') {
      // Toy piano in six with a soft kick and an answering music box.
      const bar = Math.floor(beat / 6) % 4,
        i = beat % 6
      const bass = hz([45, 50, 41, 40][bar])
      if (i === 0 || i === 3) {
        play(at, [bass * 1.07, bass, 0.478, 0.162, 'triangle'])
        play(at, [142, 49, 0.231, 0.103])
      }
      const n = hz(
        [69, 74, 65, 64][bar] +
          [0, 7, 12, 10, 7, 3][i] +
          (bar === 3 && i === 5 ? 1 : 0),
      )
      if (beat % 24 !== 23) {
        play(at, [n * 1.004, n, 0.496, 0.067, 'triangle'])
        play(at, [n * 2.52, n * 2.51, 0.174, 0.029])
      }
      if (i === 2 || i === 5) play(at, [2570, 413, 0.152, 0.059, 'noise'])
      next += 0.221
      beat++
      continue
    }
    if (track === 'Act Natural') {
      // A stop-start spy tune, with clanking feet on the off-beats.
      const root = [45, 45, 41, 40][bar]
      const pitch = hz(root + [0, 7, 0, 12, 0, 7, 12, 11][step])
      if ([0, 3, 4, 7].includes(step)) {
        play(at, [pitch * 0.549, pitch * 0.5, 0.33, 0.15, 'triangle'])
        play(at, [170, 53, 0.09, 0.085])
      }
      if (step % 2) {
        play(at, [3451, 399, 0.07, 0.071, 'noise'])
        play(at, [517, 523, 0.055, 0.035, 'square', 0.037])
      }
      if ([0, 2, 3, 6, 7].includes(step) && beat % 64 < 49) {
        const note = hz(
          root + [12, 0, 15, 16, 0, 0, 19, 15][step] + (bar === 1 ? -5 : 0),
        )
        play(at, [note * 1.13, note, 0.199, 0.074, 'triangle'])
        play(at, [note * 2, note * 2, 0.22, 0.027])
      }
      next += step % 2 ? 0.184 : 0.261
      beat++
      continue
    }
    if (track === 'Backseat Drivers') {
      // Fast backbeat, walking bass and little two-note horn replies.
      const root = [43, 48, 50, 43][bar]
      const bass = hz(root + [0, 7, 9, 10, 12, 9, 7, 4][step] - 12)
      play(at, [bass * 1.08, bass, 0.31, 0.157, 'triangle'])
      if (step % 4 === 0) play(at, [167, 55, 0.18, 0.18])
      if (step % 4 === 2) {
        play(at, [3150, 770, 0.179, 0.089, 'noise'])
        play(at, [220, 130, 0.092, 0.076, 'triangle'])
      }
      if (step % 2) play(at, [7620, 4910, 0.084, 0.052, 'noise'])
      if (beat % 64 < 48 && [1, 3, 4, 7].includes(step)) {
        const n = hz(root + [7, 10, 7, 12][bar] + (step === 4 ? 4 : 0))
        play(at, [n * 0.95, n, 0.212, 0.037, 'square'])
        play(at, [n * 1.47, n * 1.5, 0.284, 0.053, 'triangle'])
      }
      beat++
      next += step % 2 ? 0.178 : 0.211
      continue
    }
    if (track === 'Rigged') {
      // Bouncing marimba and a rubber bass, with a ratchet before the downbeat.
      const note = hz(
        chord[[0, 2, 3, 2, 1, 2, 0, 1][step]] + (bar % 2 ? 12 : 0),
      )
      if (step % 2 === 0) {
        play(at, [169, 47, 0.21, 0.14])
        play(at, [note * 0.54, note / 2, 0.32, 0.17, 'triangle'])
      } else {
        play(at, [note * 2.02, note * 2, 0.21, 0.102])
        play(at, [note * 3, note * 3.01, 0.105, 0.051, 'triangle'])
      }
      if (step === 3 || step === 7) {
        play(at, [3800, 150, 0.146, 0.076, 'noise'])
        play(at, [440, 190, 0.12, 0.075, 'triangle', 0.073])
      }
      if (step === 7 && bar === 3)
        for (let j = 1; j <= 3; j++)
          play(at, [1410, 318, 0.059, 0.062, 'noise', j * 0.045])
      next += step % 2 ? 0.189 : 0.224
      beat++
      continue
    }
    if (track === 'Fishy Business') {
      // Pizzicato bass with a muted reed answering on the off-beat.
      const bass = hz(chord[0] - 12)
      const pulse = step === 0 || step === 3 || step === 6
      if (pulse) {
        play(at, [bass * 1.17, bass, 0.28, 0.22, 'triangle'])
        play(at, [420, 1250, 0.042, 0.031, 'noise'])
      } else if (step % 2 === 1) {
        const tone = hz(chord[beat % 3] + (bar % 2 ? 12 : 0))
        play(at, [tone * 1.04, tone, 0.32, 0.037, 'square'])
        play(at, [tone * 1.995, tone * 2, 0.41, 0.039])
      }
      if (!step && bar === 3) play(at, [158, 146, 1.32, 0.089, 'triangle'])
      beat++
      next += 0.292
      continue
    }
    if (track === 'Pass the Smudge') {
      const arp = [0, 2, 1, 3, 0, 1, 2, 3][step]
      const n = hz(chord[arp] + (step % 3 === 2 ? 24 : 12))
      if (step % 4 === 0)
        play(at, [hz(chord[0] - 12), hz(chord[0] - 12), 0.83, 0.15, 'triangle'])
      if (step !== 1 && beat % 16 < 14) {
        play(at, [n, n, 0.68, 0.061])
        play(at, [n * 2.14, n * 2, 0.087, 0.017])
      }
      if (step % 4 === 2) play(at, [2100, 300, 0.28, 0.025, 'noise'])
      next += 0.284
      beat++
      continue
    }
    if (track === 'Stack Shack') {
      kitchen(at + (step % 2 ? 0.047 : 0), bar, step)
      beat++
      next += eighth
      continue
    }
    if (step === 0 || step === 4 || (!board && step === 7)) {
      const f = hz(chord[step === 4 ? 2 : 0] - 12)
      play(at, [f, f, 0.52, 0.13, 'triangle'])
      play(at, [115, 42, 0.21, 0.09])
    }
    if (step === 2 || step === 6) {
      chord.forEach((m, i) =>
        play(at, [hz(m), hz(m), 0.24, 0.044, 'triangle', i * 0.009]),
      )
      play(at, [1800, 680, 0.15, 0.046, 'noise'])
    }
    if (step % 2 || !board) play(at, [6500, 3300, 0.085, 0.029, 'noise'])
    const tone = hook[(bar + Math.floor(beat / 32)) % 4][step]
    if (tone >= 0 && beat % 96 < 64) {
      const f = hz(chord[tone] + 12)
      play(at, [f * 1.007, f, 0.44, 0.086, board ? 'sine' : 'triangle'])
      play(at, [f * 2, f * 2, 0.12, 0.027])
    }
    beat++
    next += eighth
  }
}
export function music(game: string) {
  if (track === game) return
  track = game
  beat = next = 0
  window.clearInterval(timer)
  if (game !== 'off') {
    timer = window.setInterval(schedule, 80)
    schedule()
  }
}
