// Title, playing, the night is over. Empty seats belong to the cats.
// So many coins make you really rich.
const purseFor = 80
function makeGame(controls, hooks) {
  const saved = (key, value) => { try { return +localStorage.getItem('fishy-' + key) || value } catch { return value } }
  const save = (key, value) => { try { localStorage.setItem('fishy-' + key, value) } catch { /* Private window. */ } }
  // Everybody keeps his own secrets, so there's one player to a screen.
  const inputs = [controls, null, null]
  const game = {
    phase: 'title', age: 0, s: null, inputs, room: null, unlocked: saved('night', 1), night: 1, ease: saved('ease', 0),
    menu: false, lesson: false, quiet: !!saved('quiet', 0), charms: saved('charms', 0), gifts: [], note: { id: -1, at: -9 }, start, join, update, press, buttons, seen, watch, medals, won: n => prizes[n] || 0, get seat() { return game.room?.seat ?? 0 }
  }
  // With friends every night is at another place.
  const together = [2, 5, 8, 3, 6, 9]
  let spare = 0
  game.night = game.unlocked
  const friends = () => game.room?.connected

  // A notebook about every cat: how often he lied, and what his face did.
  let book = {}, prizes = {}
  try { game.gifts = JSON.parse(localStorage.getItem('fishy-gifts')) || [] } catch { /* None waiting. */ }
  try { prizes = JSON.parse(localStorage.getItem('fishy-prizes')) || {} } catch { /* None yet. */ }
  try { book = JSON.parse(localStorage.getItem('fishy-book')) || {} } catch { /* A new one, then. */ }
  function seen(name) { return book[name] ??= { dishes: 0, lies: 0, told: 0, shy: 0 } }
  function watch(name, { lie, tells }) {
    const n = seen(name)
    n.dishes++
    if (lie) n.lies++
    if (tells) n[lie ? 'told' : 'shy']++
    save('book', JSON.stringify(book))
  }
  function buttons() {
    const leave = { name: 'x', piece: 'ui/plank', text: 'Leave' }
    if (game.phase === 'title') {
      if (friends()) return [{ name: 'play', piece: 'ui/green', text: 'Play' }, { name: 'share', piece: 'ui/plank', text: 'Share' }, leave]
      return game.room?.status ? [leave] : [{ name: 'play', piece: 'ui/green', text: 'Play' }, { name: 'friends', piece: 'ui/plank', text: 'Friends' }]
    }
    if (friends()) return [leave, { name: 'next', piece: 'ui/green', text: 'Next place' }]
    return [{ name: 'home', piece: 'ui/plank', text: 'Home' }, { name: 'next', piece: 'ui/green', text: game.s.winner === game.seat ? 'Next night' : 'Try again' }]
  }
  const demo = () => newNight(Math.floor(Math.random() * 4e9), [true, false, false], game.night, 0)
  function start(sync, people = [true, false, false]) {
    const next = newNight(Math.floor(Math.random() * 4e9), people, sync ? together[sync.match % together.length] : game.night, sync ? 0 : game.ease, sync ? 0 : game.charms)
    if (sync) sync.begin(sync.match + 1, next)
    join(sync, false, next)
  }
  function join(sync, again, local) {
    game.s = sync ? sync.state : local
    change('play')
    // Something new tonight? Then there's a sheet of paper on the table first.
    if (!sync && freshNews[game.s.night] && !saved('new' + game.s.night, 0)) {
      game.lesson = 'new'
      save('new' + game.s.night, 1)
    }
    hooks.start()
  }
  function change(phase) {
    game.phase = phase
    game.age = spare = 0
    controls.reset()
  }
  function medals(s) { return [s.winner === game.seat, !s.cats[game.seat].caught, s.cats[game.seat].coins >= purseFor] }
  function press(name, which) {
    if (name === 'menu' || name === 'on') return game.menu = name === 'menu'
    if (name === 'mute') {
      save('quiet', (game.quiet = !game.quiet) ? 1 : 0)
      return hooks.quiet()
    }
    // The four rules come up before the very first night, and whenever asked for.
    if (name === 'rules' || (name === 'play' && !saved('taught', 0) && !game.room.status)) {
      game.lesson = name
      return save('taught', 1)
    }
    if (name === 'gift') {
      save('charms', game.charms |= 1 << game.gifts[which])
      save('gifts', JSON.stringify(game.gifts = []))
      game.lesson = false
      name = 'play'
    }
    if ((name === 'play' || name === 'next') && game.gifts.length && !game.room.status) return game.lesson = 'gift'
    if (name === 'got') {
      name = game.lesson
      game.lesson = false
      if (name === 'rules' || name === 'new') return
    }
    if (name === 'note') return game.note = game.note.id === which && hooks.clock() - game.note.at < 6 ? { id: -1, at: -9 } : { id: which, at: hooks.clock() }
    if (name === 'play' || name === 'next') return game.room.press(name === 'play' ? 'play' : 'again')
    if (name === 'home' || (name === 'x' && game.phase === 'over')) {
      if (name === 'x' || game.room.status) game.room.press('x')
      game.menu = false
      game.s = demo()
      change('title')
      return hooks.start()
    }
    if (name === 'earlier' && game.night > 1) game.night--
    if (name === 'later' && game.night < game.unlocked) game.night++
    if (name === 'earlier' || name === 'later') {
      game.s = demo()
      return hooks.start()
    }
    game.room.press(name)
  }
  function finish() {
    const won = game.s.winner === game.seat
    if (!friends()) {
      if (won) {
        game.night = game.s.night + 1
        if (game.night > game.unlocked) {
          save('night', game.unlocked = game.night)
          // Three presents to choose from, none of them twice, no tricks before there are any.
          const left = charms.map((_, i) => i).filter(i => !(game.charms >> i & 1) && (game.night > 2 || i < SPARE || i >= HONEST))
          game.gifts = Array.from({ length: Math.min(3, left.length) }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0])
          save('gifts', JSON.stringify(game.gifts))
        }
        prizes[game.s.night] = medals(game.s).reduce((n, on, i) => n | (on ? 1 << i : 0), prizes[game.s.night] || 0)
        save('prizes', JSON.stringify(prizes))
      }
      save('ease', game.ease = clamp(game.ease + (won ? -.25 : .35), 0, 1))
    }
    change('over')
    hooks.over(won)
  }
  function update(seconds, hear) {
    game.age += seconds
    const sync = game.room.sync
    if (game.phase !== 'play' || ((game.menu || game.lesson) && !sync)) return
    let steps
    if (sync) {
      for (const e of sync.replay()) hear(game.s, e)
      steps = sync.due(seconds, performance.now())
    } else {
      spare += seconds
      steps = Math.floor(spare / dt)
      spare -= steps * dt
    }
    for (let i = 0; i < steps && game.s.winner < 0; i++) {
      const hands = [0, 0, 0]
      hands[game.seat] = controls.sample()
      for (const e of sync ? sync.step(hands[game.seat], inputs) : stepNight(game.s, hands)) hear(game.s, e)
    }
    if (game.s.winner >= 0 && (!sync || sync.over)) finish()
  }
  controls.act = press
  game.s = demo()
  return game
}
