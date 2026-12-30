// WEBKIT=/path/to/pw_run.sh node tools/test/fishy/soak.mjs [seconds]
// Keep one page, one mixer and one WebGL context for the whole run.
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { open, night, clean, wait } from './lab.mjs'

if (!process.env.WEBKIT) throw Error('Set WEBKIT to the Playwright WebKit executable')
const duration = Number(process.argv[2] || 600)
const l = await open(9889, {width:1180, height:820}), {p} = l
// Process memory includes WebKit's caches. Count the actual live GPU
// resources separately so allocator high water marks cannot hide a leak.
function resident() {
  const processes = execFileSync('ps',['-eo','pid=,ppid=,rss='],{encoding:'utf8'}).trim().split('\n')
    .map(row=>row.trim().split(/\s+/).map(Number))
  const owned = new Set([process.pid])
  let size
  do {
    size = owned.size
    for (const [pid,parent] of processes) if (owned.has(parent)) owned.add(pid)
  } while (owned.size!==size)
  return Math.round(processes.reduce((sum,[pid,,rss])=>sum+(owned.has(pid)?rss:0),0)/1024)
}
try {
  // Count relative to a complete first place, including its late relief maps.
  await wait(p,()=>T.ready && T.pictures.size===0)
  await p.touchscreen.tap(6,6)
  await p.evaluate(()=>{
    const gl=T.gl, counts=window.live={}
    for (const kind of ['Texture','Framebuffer','Buffer']) {
      counts[kind]=0
      for (const [op,delta] of [['create',1],['delete',-1]]) {
        const f=gl[op+kind].bind(gl)
        gl[op+kind]=(...args)=>{counts[kind]+=delta; return f(...args)}
      }
    }
  })
  const start=performance.now(), samples=[], baseline=new Map()
  do {
    const n = [1,4,7,2,5,8,3,6,9][samples.length%9]
    await night(p,n)
    await wait(p,()=>T.ready && T.pictures.size===0)
    const data=await p.evaluate(()=>{
      const {game,gl,controls,paint}=T
      const pixel=new Uint8Array(4)
      const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      // Advance the game at 60 Hz, drawing a sample every second or on
      // the next phase change. Don't let a faster click skip a reveal.
      const t=performance.now()
      let frames=0
      while(game.phase==='play' && frames<650) {
        const s=game.s, h=T.hint(s,0)
        if(h) controls.send(h.what,h.which)
        const phase=s.phase
        for(let j=0;j<55 && s.phase===phase;j++) T.run(1)
        __step(1,83)
        frames++
      }
      if(game.phase!=='over') throw Error('Stuck on '+game.s.phase)
      flush()
      const elapsed=performance.now()-t
      const place=T.pen.place
      for(const name of T.placeNames) for(const file of T.filesOf(name)) {
        if (paint.has(file.replace(/\.\w+$/,''))!==(name===place)) throw Error(file)
      }
      return {place,frames,ms:+(elapsed/frames).toFixed(2),...live,width:gl.canvas.width,error:gl.getError(),pending:T.pictures.size,coins:T.table.coins.length,notes:T.table.notes.length}
    })
    assert.equal(data.pending,0)
    assert.equal(data.error,0)
    const counts=[data.Texture,data.Framebuffer,data.Buffer]
    if(!baseline.has(data.place)) baseline.set(data.place,counts)
    assert.deepEqual(counts,baseline.get(data.place))
    await clean(l)
    const sample={n,t:Math.round((performance.now()-start)/1000),rssMiB:resident(),...data}
    samples.push(sample)
    console.log(JSON.stringify(sample))
  } while(performance.now()-start < duration*1000)
  // Compare runs at the same places, after all three songs have decoded.
  for(const place of baseline.keys()) {
    const group=samples.slice(3).filter(s=>s.place===place)
    if(group.length<2) continue
    const mid=Math.floor(group.length/2)
    const median=(list,k)=>list.map(s=>s[k]).sort((a,b)=>a-b)[Math.floor(list.length/2)]
    for(const k of ['ms','rssMiB']) console.log(place,k,median(group.slice(0,mid),k),median(group.slice(-mid),k))
  }
} finally { await l.end() }
