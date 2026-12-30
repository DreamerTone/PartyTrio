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
const rows = [], used = new Set(), art = 'fishy/art/', pix = 'fishy/pix/'
function add(key, group, name, where, source, file, data={}) {
  if (used.has(key)) throw Error('Duplicate '+key)
  used.add(key)
  if (!ids.includes(key)) ids.push(key)
  if (!existsSync(root+file)) throw Error('Missing '+file)
  rows.push({key, number:ids.indexOf(key)+1, group, name, where, source, file, ...data})
}
const names = {alley:'Rainy alley', river:'Floating market', catfish:'Giant catfish'}
const places = Object.keys(names), books = {}, left = new Set()
const folder = book => book==='soft' ? art : pix
for (const book of [...places,'world','common','letters','soft']) {
  books[book] = json(folder(book)+book+'.json')
  for (const key in books[book].pieces) left.add(book+'/'+key)
}
function take(book,key) {
  if (!left.delete(book+'/'+key)) throw Error('Unknown or repeated '+book+'/'+key)
  const sizes = books[book].pieces[key]
  // Soft light and smoke still have just one size.
  const [sheet,x,y,w,h,,ox,oy] = book==='soft' ? sizes.slice(0,5) : sizes.reduce((a,b)=>a[5]>b[5]?a:b)
  const file = folder(book)+book+'-'+sheet+'.webp'
  if (!existsSync(root+file)) throw Error('Missing '+file)
  return {file,x,y,w,h,dx:Math.round((ox||0)/2.5),dy:Math.round((oy||0)/2.5)}
}
// Keep each big letter's number when its smaller sizes retire.
const letterID = key => 'letters/letter/l/'+key.slice(7)
function cut(book,key,group,name,where,extra={}) {
  const {file,x,y,w,h} = take(book,key)
  const id = book==='letters' ? letterID(key) : book+'/'+key
  add(id,group,name,where,book+'.json · '+key,file,{x,y,w,h,...extra})
}
const label = s => s[0].toUpperCase()+s.slice(1).replaceAll('-',' ')
const {things,locals} = load()
const cats = {kitten:'Grey kitten',ginger:'Ginger cat',black:'Black cat',tabby:'Brown tabby',white:'White cat in a hat',lady:'Lady with a fan',tiny:'White kitten',sailor:'Sailor',siamese:'Siamese',cream:'Cream cat'}
const moods = {cats:'At the table',calm:'Straight face',blink:'Blink',sell:'Selling',talk:'Talking',tell:'Giving the lie away',twitch:'Ear twitch',think:'Thinking',liar:'Shouting liar',yum:'Delicious',yuck:'Disgusted',caught:'Caught lying',win:'Celebrating'}
const cast = [...locals.flatMap((group,i)=>group.map(c=>[places[i],c.name])),['common','cream']]
const sceneSize = {w:Math.round(1536/2.5),h:Math.round(1024/2.5)}
for (const [i,scene] of places.entries()) {
  add('place/'+scene,'Places',names[scene],'Nights '+(3*i+1)+'–'+(3*i+3),'Live table · '+names[scene],pix+'world.json',{...sceneSize,scene})
}

// A moving character has one number. All poses use the same origin so the
// feet stay put. The same offsets join cut-up branches and layer faces.
function together(place,key,name,parts,extra={},id='world/'+place+'/'+key) {
  const left = Math.min(...parts.map(p=>p.dx)), top = Math.min(...parts.map(p=>p.dy))
  const layers = parts.map(p=>({...p,dx:p.dx-left,dy:p.dy-top}))
  const w = Math.max(...layers.map(p=>p.dx+p.w)), h = Math.max(...layers.map(p=>p.dy+p.h))
  const file = (key.startsWith('face/')?parts.at(-1):parts[0]).file
  add(id,names[place],name,names[place],'world.json · '+place+'/'+key,file,{w,h,layers,...extra})
}
const walkers = {
  alley: {
    back0:'Red umbrella walking away', back1:'Gold umbrella walking away', back2:'White umbrella walking away',
    front0:'Blue coat and red umbrella', front1:'Scarf and gold umbrella', front2:'Tan coat and red umbrella'
  },
  river:['Cat with a flower basket','Cat with a striped tail','Cat in a white coat','Cat in a red coat','Cat with an umbrella','Cat in a blue coat'],
  catfish:['Cat with a lantern','Cat carrying fruit','Cat with a basket']
}
const castNames = {
  cook:'Cook stirring the pot', trade:'Trading fish', 'look-left':'Cat at the left window',
  'look-right':'Cat at the right window', sleep:'Sleeping cat', wave:'Waving cat'
}
const faces = {left:'Looking left',right:'Looking right',blink:'Blinking',angry:'A suspicious look',open:'Swallowing the liar'}
for (const place of places) {
  const keys = Object.keys(books.world.pieces).filter(k=>k.startsWith(place+'/')).map(k=>k.slice(place.length+1))
  const part = key => take('world',place+'/'+key)
  const draw = (key,title) => cut('world',place+'/'+key,names[place],title,names[place])
  const list = head => keys.filter(k=>k.startsWith(head+'/')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
  const heads = head => [...new Set(list(head).map(k=>k.split('/').slice(0,-1).join('/')))]
  const lake = place==='catfish'
  if (lake) {
    const body = part('fish'), looks = Object.keys(faces).map(mood=>part('face/'+mood))
    together(place,'fish','Giant catfish',[body,...looks.map((p,i)=>({...p,frame:i+1}))],
      {poses:[0,1,0,2,3,0,4,5],fps:1.4})
    // Keep individual expressions addressable like the other cats' moods.
    Object.entries(faces).forEach(([mood,title],i)=>{
      together(place,'face/'+mood,title,[body,looks[i]],{},'catfish/fish/'+mood)
    })
    together(place,'under','Belly and fins',list('under').map(part))
    draw('village','Village on his back')
  }
  for (const kind of ['walk','cast','boat','koi']) for (const key of heads(kind)) {
    const who = key.split('/')[1], n = Number(who)+1
    const parts = list(key).map((k,frame)=>({...part(k),frame}))
    const poses = parts.map(p=>p.frame)
    if (kind==='boat'||kind==='koi') poses.push(...poses.slice(1,-1).reverse())
    let title, fps
    if (kind==='walk') {
      title = walkers[place][who]
      fps = 4.4
    } else if (kind==='cast') {
      title = lake ? ['Cat at the food stall','Cat carrying a fish','Cat with a red fan','Cat with a basket of fish','Cat playing music'][who] : castNames[who]
      fps = who==='cook' || who==='wave' ? 2.4 : 1
    } else if (kind==='boat') {
      title = 'Market boat '+n
      fps = 2
    } else {
      title = ['Red and white koi','Spotted koi','Golden koi'][who]
      fps = 5
    }
    together(place,key,title,parts,{poses,fps})
  }
  // Four fish on the market stall sway on strings just like the willows.
  let strand = 0, fish = 0
  for (const key of heads('hang/willow')) {
    const hanging = place==='river' && [1,3,4,5].includes(Number(key.split('/').at(-1)))
    together(place,key,hanging?'Hanging fish '+(++fish):'Willow strand '+(++strand),list(key).map(part))
  }
  // The river teapot and vase are painted on the wood. Only a few pixels
  // pass in front of the cats, so keep those details on the same table.
  if (place==='river') together(place,'table','Table with teapot and vase',[part('table'),...list('tall').map(part)])
  const pieces = {
    still:['Street stalls','Riverbank','Lake at night'][places.indexOf(place)],
    plank:'Table extension','hang/fish':'Wooden fish sign','hang/dots':'Distant lights',
    'hang/net':'Fishing net','hang/ours':'Table lantern','hang/ours/0':lake?'Lotus candle':'Table lantern',
    'hang/ours/1':'Table lantern','over/bridge':'Bridge','over/sky':lake?'Moon':'Setting sun',
    'over/whisker-left':'Left whisker','over/whisker-right':'Right whisker',
    'hang/thing/0':'Left hanging basket','hang/thing/1':'Left fishing net',
    'hang/thing/2':'Right fishing net','hang/thing/3':'Right hanging basket'
  }
  if (place!=='river') pieces.table='Table'
  if (lake) Object.assign(pieces,{'tall/0':'Bottle','tall/1':'Lotus flower'})
  for (const [key,title] of Object.entries(pieces)) if (keys.includes(key)) draw(key,title)
  for (const [head,title] of Object.entries({'hang/lamp':'Hanging lantern','hang/squid':'Drying squid',
    'float/lamp':'Floating lantern','float/lily':'Water lily','float/reed':'Reeds',seat:'Boat at the table'})) {
    list(head).forEach((k,i)=>{
      const pad = head==='float/lily' && books.world.pieces[place+'/'+k].at(-1)[4]<12
      draw(k,(pad?'Lily pad':title)+' '+(i+1))
    })
  }
}
for (const [book,cat] of cast) {
  for (const [mood,title] of Object.entries(moods)) {
    if ((cat==='cream' && mood==='cats') || (cat!=='cream' && mood==='twitch')) continue
    cut(book,cat+'/'+mood,cats[cat],title,names[book] || 'Playing with friends',{cat,mood})
  }
}
for (const [book,cat] of cast) cut(book,cat+'/eyes','Eyes in the dark',cats[cat],'Lights out')
for (const [key,title] of [['dish','Covered dishes'],['plate','Plates'],['lid','Lids']]) {
  for (const book of places) for (const side of ['left','middle','right','mine']) {
    cut(book,key+'/'+side,title,names[book]+' · '+(side==='mine'?'Yours':label(side)),'At the table')
  }
}
const titles = {toycrab:'Toy crab',puffer:'Puffer fish',clock:'Alarm clock',duck:'Rubber duck',mouse:'Toy mouse',bone:'Fish bone',can:'Tin can',musicbox:'Music box',cotton:'Cotton wool',plank:'Plain sign',green:'Green sign',red:'Red sign',tag:'Price tag',card:'Story card',menu:'Menu board',crate:'Ice box',bubble:'Speech bubble',tick:'Green tick',cross:'Red cross',badge:'Wooden badge',board:'Board',arrow:'Golden arrow',crown:'Fish crown',tap:'Button tap',lid:'Lid comes off',look:'Inspection',yum:'Happy chewing',yuck:'Disgusted groan',eek:'Startled squeak',lost:'Losing coins',ready:'Dish packed',vote:'Casting a vote',tell:'A tell',swallow:'Catfish swallows',win:'Night won',lose:'Night lost',slide:'Dish sliding',pick:'Picking from the ice',calm:'Steady whiskers',round:'New round',truth:'Honest seller',lie:'Caught lying',twitch:'Ear twitch',spot:'Soft light',puff:'Puff of smoke',dot:'Solid tint',rays:'Rays of light'}
Object.assign(titles,{ring:'Raindrop ripple',drop:'Raindrop',petal:'Falling petal'})
const called = key => titles[key] || label(key)
for (const {name,price} of things) cut('common','thing/'+name,price?'Fish':'Rubbish',called(name),price?'Ice box, stories and plates':'Ice box and plates')
for (const tag of ['red','green','blue']) {
  for (const k of ['left','right','pinch','knock','hold-left','hold-right','point','push']) {
    cut('common','paw/'+tag+'/'+k,'Paws',label(tag)+' · '+label(k),'Your side of the table')
  }
}
for (const tag of ['red','green','blue']) for (const mood of ['calm','blink','tell','twitch']) {
  cut('common','face/'+tag+'/'+mood,'Mirror',label(tag)+' · '+moods[mood],'Selling your dish',{mood})
}
const clue = {soft:'Soft sound',hard:'Hard sound',wet:'Wet sound',nothing:'No smell',sea:'Sea smell',stink:'Bad smell',still:'Still',scratch:'Scratching',wobble:'Wobbling'}
const ui = (group,keys,where) => {
  for(const key of keys.split(' ')) cut('common','ui/'+key,group,key==='title'?'Fishy Business':called(key),where)
}
ui('Signs and tools','green red plank','Menu, votes and results')
ui('Signs and tools','shake sniff knock lemon cotton musicbox','Judging and packing')
ui('Signs and tools','coin bell mirror','Table and payments')
ui('Signs and tools','tick cross arrow crown badge','Hints and rewards')
for (const [key,name] of Object.entries(clue)) cut('common','mark/'+key,'Badges',name,'Story cards and clues')
ui('Cards and boards','crate menu candle notebook','Packing and notes')
ui('Cards and boards','bubble card banner tag','Stories and prices')
for (const key of Object.keys(books.letters.pieces).sort((a,b)=>ids.indexOf(letterID(a))-ids.indexOf(letterID(b)))) {
  cut('letters',key,'Letters',key.slice(7),'Signs, labels and numbers')
}
for(const key in books.soft.pieces) cut('soft',key,'Light and smoke',called(key.slice(5)),'Light, weather and steam')
for(const book of places) add('wet/'+book,'Live light',names[book]+' · Reflections','Water and wet wood','Wet surfaces',pix+book+'-wet.png',sceneSize)
for(const book of [...places,'common']) for(let n=0;n<books[book].sheets;n++) {
  const file = pix+book+'-'+n+'-relief.webp', b = readFileSync(root+file)
  const w = b.readUInt16LE(26)&16383, h = b.readUInt16LE(28)&16383
  add('relief/'+book+'-'+n,'Live light',(names[book]||'Food and tools')+' · Light and shade '+(n+1),'Light on fur, wood and metal','Surface of '+book+'-'+n+'.webp',file,{w,h})
}
ui('Title','title','Opening screen')
const home = (file,name,w,h,where,extra) => add(file,'Home and sharing',name,where,'Fishy Business · Rainy alley',art+file,{w,h,...extra})
for (const n of [180,512]) home('icon-'+n+'.png','Icon · '+n,n,n,'Home screen')
home('share.jpg','Share picture',1200,630,'Shared links')
home('loading.webp','Peeking under the lid',880,96,'While loading',{strip:8})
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
const game = ['rules/stage','rules/things','rules/cats','rules/charms','rules/night','rules/hands','rules/minds','paint','pen','table','air','world','light'].map(n=>read('fishy/'+n+'.js')).join('\n')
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
  .replace('const {atlas, sounds, shaders, rows} = /* DATA */',()=> 'const rows = '+JSON.stringify(rows)+'\nconst books = '+JSON.stringify(books)+'\nconst {world:worldArt, letters:letterArt} = books\nconst shaders = '+JSON.stringify(shaders))
  .replace('/* GAME */',()=>game+'\n'+ambience)
  .replace('/* GALLERY */',()=>read('tools/overview/fishy-view.js'))
const out = root+'fishy-business/pieces/'
mkdirSync(out,{recursive:true})
writeFileSync(out+'index.html',template)
console.log(rows.length,'pieces')
