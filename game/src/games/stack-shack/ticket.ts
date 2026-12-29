import type { Food, Match } from './rules'
import { rules } from './rules'
import { escape } from '../../kit/menu'
import type { State } from '../../kit/types'

const ingredients: Record<Food, string> = {
  top: '<path fill="#f49b37" d="M4 16 Q2 1 32 1T60 16Q60 19 56 19H8Q4 19 4 16Z"/><path d="M16 10l2-2m6 4 1 1m6-7 2 2m6 4 2-1m6-1-2-2" stroke-width="3" stroke="#fff5c9"/>',
  bottom:
    '<path fill="#ffb940" d="M4 3H60V7Q59 14 49 14H15Q4 14 4 7Z"/><path stroke="#ffe493" d="M10 7H53"/>',
  patty:
    '<rect x="2" y="1" width="60" height="12" rx="6" fill="#95412f"/><path d="M15 2L9 9M26 2L20 9M37 2L31 9M48 2L42 9M59 2L53 9" stroke="#4a2042" stroke-width="3"/>',
  raw: '<rect x="2" y="1" width="60" height="13" rx="6" fill="#ff8882"/>',
  cheese: '<path fill="#ffd824" d="M3 2H61L57 9L48 8L39 14L27 7L8 10Z"/>',
  lettuce:
    '<path fill="#66d343" d="M5 2Q9 0 14 3Q19 0 26 3Q30 0 36 3Q45 0 50 3Q59 0 62 6Q59 15 51 9Q45 14 37 9Q30 16 20 9Q15 14 9 9Q1 13 2 7Z"/>',
}
function burger(order: Food[]) {
  let y = 2
  const layers = order
    .slice()
    .reverse()
    .map((food) => {
      const dy = y
      y += food === 'top' ? 17 : 12
      return (
        '<g transform="translate(1 ' + dy + ')">' + ingredients[food] + '</g>'
      )
    })
  return (
    '<svg class="recipe" viewBox="0 0 66 ' +
    (y + 6) +
    '" stroke="#21173f" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.4" role="img" aria-label="' +
    order.join(', ') +
    '">' +
    layers.join('') +
    '</svg>'
  )
}
const places = ['Hairpin Highway', 'The Salty Skillet', 'Orbital Diner']
export function ticket(s: State, d: Match, device: string, id: string) {
  const warm = s.phase === 'warm',
    time = Math.max(0, Math.ceil(s.time))
  const wins = s.players[0].rounds
  const progress = Math.max(
    0,
    Math.min(100, (s.time / (warm ? 25 : d.limit)) * 100),
  )
  const hand = d.cooks[id].hand
  const held =
    d.carrier === id
      ? 'Tower'
      : hand
        ? (
            {
              bottom: 'Base bun',
              raw: 'Raw patty',
              patty: 'Cooked patty',
              lettuce: 'Lettuce',
              cheese: 'Cheese',
              top: 'Top bun',
            } as const
          )[hand]
        : ''
  const title = warm
    ? 'Build the order before the customer storms out.'
    : escape(d.customer)
  const subtitle = warm
    ? 'Practice'
    : places[d.arena] + (s.twist >= 0 ? ' · ' + rules.twists[s.twist] : '')
  const count = d.stack.length
  const last = s.news || 'Kitchen open!'
  const shift = d.done + '/' + d.total + ' served · ' + wins + ' wins (need 5)'
  const practice =
    device === 'touch'
      ? 'Grab • Grill • Stack • Serve • Throw to pass'
      : (device === 'pad' ? 'X' : 'E') +
        ' grab, grill, stack or serve · ' +
        (device === 'pad' ? 'B' : 'Q') +
        ' throw or steady'
  return `<div class="shift">
 <div class="k-label"><span>${title}</span><b>${time}s</b></div>
 <div class="patience"><i style="width:${progress.toFixed(1)}%;background:${time < 12 ? '#ff5574' : '#ffda39'}"></i></div>
 <div class="k-line">${warm ? practice : subtitle + ' · ' + shift}</div>
 <div class="k-news">${escape(last)}</div>
 </div>
 <div class="ticket">
 <div class="tape"></div><b>ORDER ${warm ? '★' : Math.min(d.total, d.done + 1)}</b>
 ${burger(d.order)}
 <strong>${count} / ${d.order.length} layers</strong>
 ${held ? '<small class="held">Holding<br>' + held + '</small>' : ''}
 </div>`
}
