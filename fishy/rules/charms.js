// A present for every night you win for the first time. They stay with you, but
// only when you play alone: among friends everybody starts the same.
// The first three belong to shaking, sniffing and knocking, in that order.
const PURSE = 3, COOL = 4, SPARE = 5, HONEST = 8
const charms = [
  { name: 'Good ears', text: ['Shaking is', 'always free'], icon: 'ui/shake' },
  { name: 'Fine nose', text: ['Sniffing is', 'always free'], icon: 'ui/sniff' },
  { name: 'Hard knuckles', text: ['Knocking is', 'always free'], icon: 'ui/knock' },
  { name: 'Fat purse', text: ['8 more coins', 'every night'], icon: 'ui/coin' },
  { name: 'Cool face', text: ['More time when', 'your ear twitches'], icon: 'ui/mirror' },
  { name: 'More cotton', text: ['Two cotton wools', 'every night'], icon: 'ui/cotton' },
  { name: 'More lemons', text: ['Two lemons', 'every night'], icon: 'ui/lemon' },
  { name: 'Spare music', text: ['Two music boxes', 'every night'], icon: 'ui/musicbox' },
  { name: 'Good name', text: ['Honest fish', 'pays you double'], icon: 'ui/bell' }
]
const hasCharm = (s, c, i) => c.id === 0 && (s.charms >> i & 1) === 1
