// node tools/overview/stack.mjs. A piece is one drawing or a movement.
// The array position is its permanent number. Only append, even after a cut.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../', import.meta.url))
const read = path => readFileSync(root + path, 'utf8')
const json = path => JSON.parse(read(path))
const list = 'tools/overview/stack-ids.json'

export function buildPieces() {
  const atlas = json('stack/art/atlas.json'), sounds = json('stack/sounds/effects.json')
  const ids = json(list), numbers = new Map(ids.map((key, i) => [key, i + 1]))
  if (numbers.size !== ids.length) throw Error('Duplicate piece number')
  const prior = ids.length
  const rows = [], used = new Set(), keys = new Set()
  const matching = prefix => Object.keys(atlas).filter(k => k.startsWith(prefix))
  const label = k => k.split('/').pop().replace(/([a-z])([A-Z0-9])/g, '$1 $2').replaceAll('-', ' ')
  let group
  function number(key) {
    if (keys.has(key)) throw Error('Duplicate piece ' + key)
    keys.add(key)
    if (!numbers.has(key)) numbers.set(key, ids.push(key))
    return numbers.get(key)
  }
  function add(key, name, frames, extra = {}) {
    for (const k of frames) {
      if (!atlas[k]) throw Error('Missing ' + k)
      used.add(k)
    }
    rows.push({ id: number(key), group, name, frames, ...extra })
  }
  const still = (k, name = label(k), extra) => add(k, name, [k], extra)
  const numbered = (prefix, n) => Array.from({length: n}, (_, i) => prefix + i)
  const series = (prefix, n, name, fps, extra) => add(prefix, name, numbered(prefix, n), {fps, ...extra})
  const scene = (key, name, crop, extra) => add('scene/' + key, name, [], {scene: key, crop, scale: 2, ...extra})
  const menu = ['heel','crown','raw','patty','burnt','rawbacon','bacon','burntbacon','rawegg','egg','burntegg',
    'cheese','lettuce','tomato','pickle','onion','mushroom','ring','avocado','pineapple','chili','hash','pick','plate']
  const names = {heel:'Bottom bun', crown:'Top bun', raw:'Raw patty', burnt:'Burnt patty', rawbacon:'Raw bacon',
    burntbacon:'Burnt bacon', rawegg:'Raw egg', burntegg:'Burnt egg', ring:'Onion ring', pick:'Skewer', hash:'Hash brown'}
  function foods(prefix) {
    for (const food of menu) {
      const key = prefix + food
      if (atlas[key]) still(key, names[food] ?? food, {scale: prefix === 'food/' ? 4 : 2})
    }
  }
  function foxes(size) {
    for (let scarf = 0; scarf < 3; scarf++) {
      const prefix = size + 'fox' + scarf + '/', options = {scarf, scale: size ? 2 : 4}
      const pose = (key, name, moves, fps, extra) => add(prefix + key, name, moves.map(k => prefix + k), {fps, ...options, ...extra})
      pose('stand','Waiting',numbered('stand',4),3.4)
      pose('flip','Flip the patty',['flip0','flip1','flip2','stand0'],4,{flip:true})
      pose('steady','Steady the stack',['steady0','steady1'],9)
      pose('clap/Clap','Clap',['cheer1','clap'],8)
      pose('cheer','Cheer',['cheer0','cheer1'],7)
      pose('sad','Sad',['sad0','sad1'],7)
      for (const [act, moves] of Object.entries({
        'Pick up':['stand0','bend',size ? 'stand1' : 'hold0'], Catch:['stand0','catch',size ? 'stand1' : 'hold0'],
        Throw:[size ? 'stand1' : 'hold0','windup','let','stand0'], Reach:['stand0','reach',size ? 'stand1' : 'hold1'],
        Point:['stand0','point'], Shock:['stand0','shock']
      })) pose(moves[1] + '/' + act, act, moves, act === 'Throw' ? 6 : 2.8)
      for (const [key, title] of [['wait','Fold arms'],['phew','Relief'],['present','Serve']]) pose(key,title,[key,'stand1'],1.3)
      if (size) continue
      for (const [act, title, n, fps] of [['run','Running',8,172/8.5],['hold','Holding',4,3.4],['carry','Carrying',8,158/8.5],['tip','Balancing',2,9]]) {
        pose(act,title,numbered(act,n),fps,{load:act !== 'run'})
      }
      pose('rise','Jump',['crouch','rise','float','fall'],4,{jump:true})
      pose('holdRise','Jump with food',['holdCrouch','holdRise','holdFloat','holdFall'],4,{jump:true, load:true})
      pose('sit/Rest','Rest',['sit','sit','stand0'],1.2)
      pose('slip/Slip','Slip',['run0','slip','shock'],3)
    }
  }
  function guests(size) {
    for (const guest of ['lizard','armadillo','vulture','rabbit','snake','owl']) {
      for (const mood of ['wait','blink','cross','storm','happy','open','chew','hop']) {
        const prefix = size + guest + '/', k = prefix + mood
        const other = {wait:'blink', storm:'cross', chew:'open', open:'chew'}[mood] || 'wait'
        add(k, guest + ' · ' + ({storm:'furious', open:'mouth open'}[mood] ?? mood), [k, prefix + other], {mood, scale: size ? 2 : 4})
      }
    }
  }
  function gauge(size) {
    add(size + 'gauge','Doneness',[size + 'gauge',size + 'needle'],{gauge:true,scale:size === 'mid/' ? 2 : 4})
  }
  function medals(size) {
    for (const kind of ['time','fire','tower']) for (const metal of ['gold','silver','bronze']) {
      still(size + 'medal/' + kind + '-' + metal, metal + ' · ' + kind, {medal:true,scale:size === 'mid/' ? 2 : 4})
    }
  }

  group = 'Big foods'
  add('scene/burger','Stack a burger',['plate','heel','lettuce','patty','cheese','tomato','pickle','crown'].map(k => 'big/' + k), {burger:true,scale:2})
  foods('big/')
  group = 'Your fox'
  foxes('mid/')
  group = 'Guests'
  guests('mid/')
  group = 'Kitchen'
  add('scene/grill','Patty flip',['big/stove','mid/raw','mid/patty','mid/gauge','mid/needle'],{grill:true,scale:2})
  for (const k of ['awning','counter','stove','bowl']) still('big/' + k, label(k), {scale:2})
  add('big/ticket','Order ticket',['big/ticket-top','big/ticket-row','big/ticket-end'],{ticket:true,scale:2})
  for (const [k,title] of [['flame','Grill'],['leaf','Veggies'],['bun','Buns']]) {
    const key = 'big/sign-' + k
    add(key,title,[key,key + '-on'],{fps:1.25,scale:2})
  }
  gauge('mid/')
  still('mid/icon/flip','Turn it',{bob:true,scale:2})
  medals('mid/')
  group = 'Tortoise'
  scene('walk','Walking',[26,260,590,167],{focus:112})
  const expressions = {look:['calm','away','calm','shut'], eat:['open','chew','chew','calm'], sleep:['shut','shut','shut','calm'],
    hungry:['hungry','open'], surprise:['calm','scared'], burnt:['chew','yuck']}
  for (const [key, poses] of Object.entries(expressions)) add('head/' + key,key,poses.map(p => 'head/' + p),{fps:key === 'sleep' ? 1.1 : 2.1,bob:true})
  scene('supper','Supper',[30,138,156,236])
  for (const k of matching('face/')) still(k, 'Supper · ' + label(k), {bob:true})
  for (const k of ['body','bend','neck',...matching('leg/')]) still(k,label(k),{scale:k === 'body' ? 2 : 4})
  group = 'Shack & lamps'
  scene('lights','After dark',[96,0,512,296],{focus:143})
  still('shack','Shack',{scale:2})
  scene('awning','Awning',[236,24,201,91])
  still('cloth','Cloth',{scale:2})
  series('wheel',8,'Windmill',9)
  for (const k of ['lamp',...matching('lantern')]) still(k,label(k),{swing:true})
  group = 'Presents'
  for (const [i, name] of ['Grill','Drum','Picks','Net','Baby','Plates','Heart'].entries()) {
    add('scene/gift' + i,name + ' · gift',[],{gift:i+1})
  }
  for (const k of ['stove','balloon','net','picks','plates','rope','hook']) still(k)
  add('drum','Drum',['drum','drumDown'],{fps:2})
  series('baby',4,'Baby tortoise',8.5)
  group = 'Desert'
  scene('valley','Canyon',[0,80,640,347])
  for (const k of ['range/far','range/near','sand']) still(k,label(k),{scale:2,travel:k === 'sand' ? 24 : k === 'range/far' ? .72 : 1.8})
  for (const k of matching('land/')) still(k)
  for (const k of matching('mark/')) still(k,'Sand ' + label(k))
  for (const size of ['mid/','']) {
    const prefix = size + 'bird/'
    series(prefix + 'run',4,'Roadrunner',16,{scale:size ? 2 : 4})
    for (const k of matching(prefix).filter(k => !used.has(k))) still(k,'Bird · ' + label(k),{scale:size ? 2 : 4})
  }
  group = 'Sky'
  for (const [name,hour,focus] of [['First light',5.7,516],['Sunrise',0,580],['Morning',1,541],['Noon',2,310],['Afternoon',2.7,137],['Golden hour',3,75],['Dusk',4,76],['Night',5,500]]) {
    scene(name,name,[0,0,640,222],{hour,focus})
  }
  still('moon')
  for (const k of matching('cloud/')) still(k,'Cloud ' + label(k),{drift:true,scale:2})
  group = 'Weather'
  scene('rain','Rain & lightning',[0,0,640,270],{focus:110})
  scene('wind','Gusts',[94,16,510,248],{focus:330})
  series('weed',16,'Tumbleweed',20,{roll:true})
  group = 'Small foods'
  foods('mid/')
  foods('food/')
  for (const food of menu) {
    const k = 'food/' + food, title = names[food] ?? food
    if (!atlas[k + '~1']) continue
    add('plate/' + food,title + ' · plate',[k,'food/plate'],{plate:true})
    add('spin/' + food,title + ' · toss',[k,...Array.from({length:15},(_,i) => k + '~' + (i+1))],{spin:true})
  }
  for (const k of matching('splat/')) add(k, label(k) + ' · splat',['food/' + label(k),k],{splat:true})
  for (const k of matching('drop/')) still(k,'Drip · ' + label(k),{drop:true})
  group = 'Small foxes'
  foxes('')
  group = 'Small guests'
  guests('')
  group = 'Buttons & type'
  for (const k of ['title','play','friends','again','day','board','share','copied','x','rule']) still('ui/' + k,label(k),{scale:atlas['ui/' + k][2] > 110 ? 2 : 4})
  add('loading','Loading',[],{loading:true})
  for (const k of matching('line/')) still(k,label(k),{scale:atlas[k][2] > 110 ? 2 : 4})
  for (const name of ['big','small','thumb']) add('ui/button/' + name,name,['ui/button/' + name,'ui/button/' + name + 'Down'],{fps:2})
  still('ui/button/ring')
  for (const k of [...matching('ui/icon/'), ...matching('ui/key-'), ...matching('ui/pad-'), ...matching('ui/you'), ...matching('ui/paw'), ...matching('ui/shelf')]) still(k,label(k))
  for (const k of ['ui/arrowUp','ui/arrowDown']) still(k,label(k),{bob:true})
  add('ui/hand','Tap',['ui/hand0','ui/hand1'],{fps:2})
  for (const k of matching('bubble/')) still(k,'Order · ' + label(k))
  for (const k of [...matching('num/'),...matching('ui/digit')]) still(k,k.startsWith('num/') ? 'Coin ' + label(k) : label(k))
  group = 'Small effects'
  gauge('ui/')
  medals('ui/')
  series('ui/coin',6,'Coin',12)
  series('ui/heart',5,'Heart',6)
  for (const name of ['poof','steam','burst','dust','flame']) series('ui/' + name,name === 'burst' ? 4 : 6,name,name === 'flame' ? 12 : 20,{effect:true})
  for (const k of matching('bit/')) still(k,label(k),{crumb:true})
  // Any new sprite has a review number even before it gets a special loop.
  for (const k of Object.keys(atlas)) if (!used.has(k)) still(k,label(k),{scale:k.startsWith('mid/') ? 2 : 4})
  group = 'Sounds'
  for (const k of Object.keys(sounds)) add('sound/' + k,k,[],{effectName:k})
  group = 'Music'
  for (const file of readdirSync(root + 'stack/music').filter(n => n.endsWith('.mp3')).sort()) {
    const name = file.slice(0,-4)
    add('music/' + name,name,[],{song:file})
  }

  // Give standalone controls their own cards before numbering composites.
  const ordered = [...rows].sort((a,b) => Number(!!a.grill) - Number(!!b.grill))
  // Each pose can also be picked by itself. Repeated frames and drawings
  // that already have a card keep just one number.
  const single = new Set(rows.filter(r => r.frames.length === 1 || r.mood).map(r => r.frames[0]))
  for (const row of ordered) for (const key of row.frames) {
    if (single.has(key)) continue
    single.add(key)
    const id = number('frame/' + key)
    ;(row.parts ??= []).push({id, name: label(key).replace('~',' '), frames:[key], scale:row.scale})
  }
  const shaders = Object.fromEntries(readdirSync(root + 'stack/shaders').sort().map(k => [k, read('stack/shaders/' + k)]))
  const sources = ['stage','food','tower','grill','guests','tortoise','gifts','stations','hands','kitchen'].map(n => 'rules/' + n)
    .concat(['picture','gl','render','day','place','cast','weather']).map(n => read('stack/' + n + '.js')).join('\n\n')
  const data = { atlas, sounds, shaders, rows }
  const html = read('tools/overview/stack.html')
    .replace('FONT_DATA', () => readFileSync(root + 'game/vendor/press-start-2p.woff2').toString('base64'))
    .replace('FONT_LICENSE', () => read('game/vendor/press-start-2p.LICENSE'))
    .replace('/* GAME */', () => sources)
    .replace('/* GALLERY */', () => read('tools/overview/stack-view.js'))
    .replace('/* DATA */', () => JSON.stringify(data).replaceAll('<','\\u003c'))
  mkdirSync(root + 'stack-shack/pieces',{recursive:true})
  if (ids.length !== prior) writeFileSync(root + list, JSON.stringify(ids,null,2) + '\n')
  writeFileSync(root + 'stack-shack/pieces/index.html',html)
  console.log(keys.size + ' pieces, ' + used.size + ' atlas entries, ' + Object.keys(sounds).length + ' sounds')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) buildPieces()
