// Who may touch what. Alone you have everything. With friends everybody has a
// station of his own, and every morning they all move on by one.
// 1 is the grill, 2 the veggies, 4 cheese, onion rings and the top bun.
const stationOf = kind => recipeOf(kind) ? 1 : kind === CHEESE || kind === RING || kind === CROWN ? 4 : 2
function stationsOf(s, id) {
  const team = [0, 1, 2].filter(i => s.people[i]), place = team.indexOf(id)
  if (team.length < 2 || place < 0) return 7
  const turn = (place + s.day - 1) % team.length
  return team.length === 2 ? [1, 6][turn] : [1, 2, 4][turn]
}
const mayUse = (s, id, kind) => (stationsOf(s, id) & stationOf(kind)) > 0
// Whose piece this is, -1 if everybody could add it.
function ownerOf(s, kind) {
  const team = [0, 1, 2].filter(i => s.people[i])
  return team.length < 2 ? -1 : team.find(id => mayUse(s, id, kind)) ?? -1
}
