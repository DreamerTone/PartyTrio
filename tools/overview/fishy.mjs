// node tools/overview/fishy.mjs, then python3 tools/overview/fishy.py.
// Array positions in fishy-ids.json are permanent, including retired art.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { load } from '../test/fishy/load.mjs'
const root = fileURLToPath(new URL('../../', import.meta.url))
const read = path => readFileSync(root+path,'utf8')
const json = path => JSON.parse(read(path))
const idsFile = 'tools/overview/fishy-ids.json'
const ids = existsSync(root+idsFile) ? json(idsFile) : []
const rows = [], used = new Set(), art = 'fishy/art/'
function add(key, group, name, where, source, file, data={}) {
  if (used.has(key)) throw Error('Duplicate '+key)
  used.add(key)
  if (!ids.includes(key)) ids.push(key)
  if (!existsSync(root+file)) throw Error('Missing '+file)
  rows.push({key, number:ids.indexOf(key)+1, group, name, where, source, file, ...data})
}
const names = {alley:'Rainy alley', river:'Floating market', catfish:'Giant catfish'}
const originals = {alley:'1-rain-a.png',river:'2-river-a.png',catfish:'3-catfish-b.png'}
const places = Object.keys(names), books = {}, left = new Set()
for (const book of [...places,'common','letters','soft']) {
  books[book] = json(art+book+'.json')
  for (const key in books[book].pieces) left.add(book+'/'+key)
}
const cut = (book,key,group,name,where,source,extra={}) => {
  const id = book+'/'+key
  if (!left.delete(id)) throw Error('Unknown '+id)
  const [sheet,x,y,w,h,ox,oy] = books[book].pieces[key]
  const file = art+book+(names[book]?'-cats':'')+'-'+sheet+'.webp'
  add(id,group,name,where,source,file,{x,y,w,h,ox,oy,...extra})
}
const label = s => s[0].toUpperCase()+s.slice(1).replaceAll('-',' ')
const newly = key => 'Painted for the game · '+key+'.webp'
const from = (book,mood) => mood==='empty' ? 'From '+originals[book]+' · '+book+'/empty.webp' : newly(book+'/'+mood)
const {things,locals} = load()
const cats = {kitten:'Grey kitten',ginger:'Ginger cat',black:'Black cat',tabby:'Brown tabby',white:'White cat in a hat',lady:'Lady with a fan',tiny:'White kitten',sailor:'Sailor',siamese:'Siamese',cream:'Cream cat'}
const moods = {cats:'At the table',calm:'Straight face',blink:'Blink',sell:'Selling',talk:'Talking',tell:'Giving the lie away',twitch:'Ear twitch',think:'Thinking',liar:'Shouting liar',yum:'Delicious',yuck:'Disgusted',caught:'Caught lying',win:'Celebrating'}
const cast = [...locals.flatMap((group,i)=>group.map(c=>[places[i],c.name])),['common','cream']]
const creamSource = mood => newly('you/cat-'+(1+Math.floor(['calm','blink','sell','tell','think','liar','yum','yuck','caught','win','talk','twitch'].indexOf(mood)/4)))
for (const [i,book] of places.entries()) {
  add('place/'+book,'Places',names[book],'Nights '+(3*i+1)+'–'+(3*i+3),from(book,'empty'),art+book+'.webp',{w:1536,h:1024,scene:book})
}
for (const [book,cat] of cast) {
  for (const [mood,title] of Object.entries(moods)) {
    if ((cat==='cream' && mood==='cats') || (cat!=='cream' && mood==='twitch')) continue
    cut(book,cat+'/'+mood,cats[cat],title,names[book] || 'Playing with friends',cat==='cream'?creamSource(mood):from(book,mood),{cat,mood})
  }
}
for (const [mood,title] of [['blink','Blink'],['angry','A suspicious look'],['open','Swallowing the liar']]) {
  cut('catfish','fish/'+mood,'Catfish faces',title,'Above the last table',from('catfish','fish-'+mood),{fish:true})
}
for (const [book,cat] of cast) cut(book,cat+'/eyes','Eyes in the dark',cats[cat],'Lights out',cat==='cream'?creamSource('calm'):from(book,'calm'))
for (const [key,title] of [['dish','Covered dishes'],['plate','Plates'],['lid','Lids']]) {
  for (const book of places) for (const side of ['left','middle','right','mine']) {
    cut(book,key+'/'+side,title,names[book]+' · '+(side==='mine'?'Yours':label(side)),'At the table',from(book,'dishes'))
  }
}
const titles = {toycrab:'Toy crab',puffer:'Puffer fish',clock:'Alarm clock',duck:'Rubber duck',mouse:'Toy mouse',bone:'Fish bone',can:'Tin can',musicbox:'Music box',cotton:'Cotton wool',plank:'Plain sign',green:'Green sign',red:'Red sign',tag:'Price tag',card:'Story card',menu:'Menu board',crate:'Ice box',bubble:'Speech bubble',tick:'Green tick',cross:'Red cross',badge:'Wooden badge',board:'Board',arrow:'Golden arrow',crown:'Fish crown',tap:'Button tap',lid:'Lid comes off',look:'Inspection',yum:'Happy chewing',yuck:'Disgusted groan',eek:'Startled squeak',lost:'Losing coins',ready:'Dish packed',vote:'Casting a vote',tell:'A tell',swallow:'Catfish swallows',win:'Night won',lose:'Night lost',slide:'Dish sliding',pick:'Picking from the ice',calm:'Steady whiskers',round:'New round',truth:'Honest seller',lie:'Caught lying',twitch:'Ear twitch',spot:'Soft light',puff:'Puff of smoke',dot:'Solid tint',rays:'Rays of light'}
Object.assign(titles,{ring:'Raindrop ripple',drop:'Raindrop',petal:'Falling petal'})
const called = key => titles[key] || label(key)
for (const {name,price} of things) cut('common','thing/'+name,price?'Fish':'Rubbish',called(name),price?'Ice box, stories and plates':'Ice box and plates',newly('things/'+(price?'fish':'rubbish')))
for (const [tag,paws] of [['red','paws'],['green','paws-grey'],['blue','paws-ginger']]) {
  for (const k of ['left','right','pinch','knock','hold-left','hold-right','point','push']) {
    cut('common','paw/'+tag+'/'+k,'Paws',label(tag)+' · '+label(k),'Your side of the table',newly('you/'+paws))
  }
}
for (const tag of ['red','green','blue']) for (const mood of ['calm','blink','tell','twitch']) {
  cut('common','face/'+tag+'/'+mood,'Mirror',label(tag)+' · '+moods[mood],'Selling your dish',tag==='red'?creamSource(mood):from('alley',mood==='twitch'?'tell':mood),{mood})
}
const clue = {soft:'Soft sound',hard:'Hard sound',wet:'Wet sound',nothing:'No smell',sea:'Sea smell',stink:'Bad smell',still:'Still',scratch:'Scratching',wobble:'Wobbling'}
const ui = (group,sheet,keys,where) => {
  for(const key of keys.split(' ')) cut('common','ui/'+key,group,key==='title'?'Fishy Business':called(key),where,newly('ui/'+sheet))
}
ui('Signs and tools','signs','green red plank','Menu, votes and results')
ui('Signs and tools','signs','shake sniff knock lemon cotton musicbox','Judging and packing')
ui('Signs and tools','signs','coin bell mirror','Table and payments')
ui('Signs and tools','more','tick cross arrow crown badge','Hints and rewards')
for (const [key,name] of Object.entries(clue)) cut('common','mark/'+key,'Badges',name,'Story cards and clues',newly('ui/marks'))
ui('Cards and boards','board','crate menu candle notebook','Packing and notes')
ui('Cards and boards','more','bubble card banner tag','Stories and prices')
ui('Title','title','title','Opening screen')
for (const key in books.letters.pieces) {
  const [,size,ch] = key.split('/')
  cut('letters',key,'Letters',({s:'Small',m:'Medium',l:'Large'})[size]+' · '+ch,'Signs, labels and numbers','Alfa Slab One · alfa-slab-one.ttf')
}
for(const key in books.soft.pieces) cut('soft',key,'Light and smoke',called(key.slice(5)),'Light, weather and steam','Generated by tools/art/fishy.py')
for(const book of places) add('life/'+book,'Light and smoke',names[book]+' · Motion mask','Water and lamps','Generated from '+originals[book],art+book+'-life.png',{w:384,h:256})
// The pictures behind the live light: how far away things are, and which way they face.
const wh = file => { const b = readFileSync(root+file); return {w:b.readUInt16LE(26)&16383,h:b.readUInt16LE(28)&16383} }
for(const book of places) add('depth/'+book,'Live light',names[book]+' · How far away',"Mist, rain and the picture's depth",existsSync(root+'docs/look/fishy-business/parts/'+book+'/depth.webp')?newly(book+'/depth'):'Generated from '+originals[book],art+book+'-depth.webp',wh(art+book+'-depth.webp'))
for(const book of [...places,'common']) for(let n=0;n<books[book].sheets;n++) {
  const file = art+book+(names[book]?'-cats':'')+'-'+n+'-relief.webp'
  add('relief/'+book+'-'+n,'Live light',(names[book]||'Dishes, paws and food')+' · Which way it faces '+(n+1),'Lamps, lightning and candle light on fur and metal','Generated by tools/art/fishy.py',file,wh(file))
}
const home = (file,name,w,h,where,extra) => add(file,'Home and sharing',name,where,'From 1-rain-a.png',art+file,{w,h,...extra})
for (const n of [180,512]) home('icon-'+n+'.png','Icon · '+n,n,n,'Home screen')
home('share.jpg','Share picture',1200,630,'Shared links')
home('loading.webp','Peeking under the lid',1760,165,'While loading',{strip:8})
for (const file of readdirSync(root+art+'launch').filter(f=>f.endsWith('.png')).sort()) {
  const [w,h] = file.match(/\d+/g).map(Number)
  home('launch/'+file,'Launch · '+w+' × '+h,w,h,'Opening the installed game')
}
for(const [key,[at,seconds]] of Object.entries(json('fishy/sounds/effects.json'))) {
  const name = key.startsWith('say')?'Sales pitch '+(1+Number(key.at(-1))):clue[key] || called(key)
  add('sound/'+key,'Sounds',name,clue[key]?'Checking a dish':'At the table','Made for the game','fishy/sounds/effects.wav',{at,seconds})
}
for (const [ambience, title] of Object.entries({alley:'Rain on the awning',river:'Lapping water and birds',catfish:'Crickets and frogs'})) {
  add('ambience/'+ambience,'Sounds',title,names[ambience],'Generated in the game','fishy/audio.js',{ambience,at:0,seconds:ambience==='alley'?3:8})
}
for (const book of places) for (const layer of ['band','tune']) {
  add('song/'+book+'/'+layer,'Songs',names[book]+' · '+label(layer),names[book],'Composed for the game','fishy/music/'+book+'-'+layer+'.mp3',{at:.25,seconds:64})
}
if (left.size) throw Error('Unlisted drawings '+[...left])
if (new Set(ids).size!==ids.length) throw Error('Repeated ID')
writeFileSync(root+idsFile,JSON.stringify(ids,null,2)+'\n')
const shaders = Object.fromEntries(readdirSync(root+'fishy/shaders').map(f=>[f,read('fishy/shaders/'+f)]))
const game = ['rules/stage','rules/things','rules/cats','rules/charms','rules/night','rules/hands','rules/minds','paint','pen','table','air','light'].map(n=>read('fishy/'+n+'.js')).join('\n')
// Only the buffer makers, without the game's automatic looping and mixing.
function bufferMaker(fn) {
  const source = read('fishy/audio.js')
  const start = source.indexOf('function '+fn+'(')
  const end = source.indexOf('const source = ctx.createBufferSource()', start)
  if (start<0 || end<0) throw Error('Check the game audio generator '+fn)
  return source.slice(start,end)+'return buffer\n  }'
}
const ambience = `function atmosphere(ctx, place) {
  ${bufferMaker('makeRain')}
  ${bufferMaker('makeNight')}
  return place==='alley' ? makeRain() : makeNight(place)
}`
const template = read('tools/overview/stack.html')
  .replaceAll('Stack Shack','Fishy Business').replaceAll('STACK SHACK','FISHY BUSINESS').replace('../../stack/','../../fishy/')
  .replace('FONT_DATA',()=>readFileSync(root+'game/vendor/press-start-2p.woff2').toString('base64'))
  .replace('FONT_LICENSE',()=>read('game/vendor/press-start-2p.LICENSE'))
  .replace('</header>','<a download href="fishy-business-pieces.xlsx">Spreadsheet</a></header>')
  .replace('</style>',()=>read('tools/overview/fishy.css')+'\n</style>')
  .replace('const {atlas, sounds, shaders, rows} = /* DATA */',()=> 'const rows = '+JSON.stringify(rows)+'\nconst lampArt = '+read(art+'lamps.json')+'\nconst shaders = '+JSON.stringify(shaders))
  .replace('/* GAME */',()=>game+'\n'+ambience)
  .replace('/* GALLERY */',()=>read('tools/overview/fishy-view.js'))
const out = root+'fishy-business/pieces/'
mkdirSync(out,{recursive:true})
writeFileSync(out+'index.html',template)
console.log(rows.length,'pieces')
