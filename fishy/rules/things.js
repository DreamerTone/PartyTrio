// Everything that can lie under a lid. Each thing gives three signs: how it
// sounds when you shake it, how it smells, and what answers when you knock.
// sound: 0 soft, 1 hard, 2 wet. smell: 0 nothing, 1 the sea, 2 it stinks.
// life: 0 still, 1 scratches, 2 wobbles.
const SOUND = 0, SMELL = 1, LIFE = 2
const things = [
  // The fish. That's also what you can say it is, and what it costs.
  { name: 'sardine', price: 2, signs: [0, 2, 0] },
  { name: 'crab', price: 3, signs: [1, 1, 1] },
  { name: 'octopus', price: 4, signs: [2, 1, 2] },
  { name: 'oyster', price: 4, signs: [1, 1, 0] },
  { name: 'salmon', price: 5, signs: [0, 1, 0] },
  { name: 'eel', price: 6, signs: [2, 0, 2] },
  { name: 'lobster', price: 6, signs: [1, 1, 2] },
  { name: 'koi', price: 8, signs: [2, 1, 2] },
  // The rubbish.
  { name: 'boot', price: 0, signs: [1, 2, 0] },
  { name: 'sock', price: 0, signs: [0, 2, 0] },
  { name: 'duck', price: 0, signs: [0, 0, 0] },
  { name: 'clock', price: 0, signs: [1, 0, 2] },
  { name: 'rat', price: 0, signs: [0, 2, 1] },
  { name: 'puffer', price: 0, signs: [2, 1, 0] },
  { name: 'can', price: 0, signs: [1, 0, 0] },
  { name: 'bone', price: 0, signs: [1, 1, 0] },
  { name: 'toycrab', price: 0, signs: [1, 0, 1] },
  { name: 'frog', price: 0, signs: [2, 2, 2] },
  { name: 'slime', price: 0, signs: [2, 0, 0] },
  { name: 'mouse', price: 0, signs: [0, 0, 2] }
]
const fishes = 8, isFish = thing => thing < fishes
// Cotton wool makes it sound soft, lemon takes the smell away, the music box
// puts it to sleep. A trick always works on the sign with the same number.
const tricks = ['cotton', 'lemon', 'musicbox']
const signsOf = (thing, trick = -1) => things[thing].signs.map((v, k) => k === trick ? 0 : v)
// How many of the three signs would give this story away?
const misfits = (thing, trick, claim) => signsOf(thing, trick).reduce((n, v, k) => n + (v !== things[claim].signs[k]), 0)
