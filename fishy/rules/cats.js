// The nine cats who live at the three places, three at each: left, middle,
// right. `lie` how often he lies although he has a fish, `fit` how well he
// chooses a story that fits, `nerve` how often it shows when he lies, `jumpy`
// how often it shows although it's true, `wit` how well he judges, `trust` how
// much he believes from the start, `nose` which sign he likes to look at.
const locals = [
  [
    { name: 'kitten', lie: .3, fit: .35, nerve: .95, jumpy: .4, wit: .35, trust: .5, nose: SMELL },
    { name: 'ginger', lie: .65, fit: .45, nerve: .8, jumpy: .12, wit: .45, trust: .35, nose: SOUND },
    { name: 'black', lie: .35, fit: .7, nerve: .5, jumpy: .05, wit: .7, trust: -.3, nose: LIFE }
  ], [
    { name: 'tabby', lie: .5, fit: .6, nerve: .8, jumpy: .25, wit: .5, trust: .4, nose: LIFE },
    { name: 'white', lie: .7, fit: .75, nerve: .55, jumpy: .2, wit: .6, trust: .2, nose: SMELL },
    { name: 'lady', lie: .45, fit: .9, nerve: .4, jumpy: .15, wit: .8, trust: -.1, nose: SOUND }
  ], [
    { name: 'white kitten', lie: .5, fit: .7, nerve: .7, jumpy: .45, wit: .6, trust: .3, nose: SOUND },
    { name: 'sailor', lie: .7, fit: .85, nerve: .45, jumpy: .15, wit: .75, trust: 0, nose: SMELL },
    { name: 'siamese', lie: .6, fit: 1, nerve: .28, jumpy: .2, wit: .92, trust: -.15, nose: LIFE }
  ]
]
const localAt = (s, id) => locals[s.place][(id + 2) % 3]
// Nobody's at his best on the first nights, and they go easy on somebody who
// has just lost.
const sharpness = s => Math.min(1, .3 + .1 * (s.night - 1)) * (1 - .45 * s.ease)
