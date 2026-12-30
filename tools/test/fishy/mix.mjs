// Render the shipping mixer with the loudest calls all happening at once.
// The same seed and offsets let us listen to each part of that mix alone.
import assert from 'node:assert/strict'
import { open, clean } from './lab.mjs'
const l = await open(9896)
try {
  const result = await l.p.evaluate(async () => {
    const rate = 48000, game = { phase:'play', seat:0 }
    const table = { rainy:2.6, under:0, rock:0, talks:()=>false, who:i=>['','kitten','ginger','black'][i], slotOf:i=>i-1 }
    const state = {place:0,phase:T.TALLY,seller:0,cats:[{vote:0},{vote:2},{vote:2},{vote:2}],dish:{lie:false,thing:0}}
    const renders = {}, Native = window.AudioContext, random = Math.random
    try {
      for (const part of ['all','song','rain','thunder','shout','lid','coin','background']) {
        let seed = 19, time = 0, count = 0, decoded = 0
        Math.random = () => ((seed = Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296
        const ctx = new OfflineAudioContext(2,rate * 7,rate)
        Object.defineProperties(ctx,{state:{value:'running'},currentTime:{get:()=>time}})
        window.AudioContext = function () { return ctx }
        const decode = ctx.decodeAudioData.bind(ctx), source = ctx.createBufferSource.bind(ctx)
        ctx.decodeAudioData = async file => { const buffer=await decode(file); decoded++; return buffer }
        ctx.createBufferSource = () => {
          const node=source(), start=node.start.bind(node)
          node.start=(...args)=>{
            const name = node.loop ? node.buffer.duration>60 ? 'song' : node.buffer.duration===3 ? 'rain' : 'ambience'
              : Object.keys(T.sounds).find(key=>T.sounds[key][0]===args[1])
            if (part==='all' || part===name || part==='background' && node.loop) { count++; start(...args) }
          }
          return node
        }
        const audio=T.makeAudio(game,table), update=()=>audio.update(state,1/60,time)
        audio.unlock()
        update()
        for(let i=0;decoded<3 && i<500;i++) await new Promise(r=>setTimeout(r,10))
        if(decoded!==3) throw Error('Missing music or effects')
        update()
        const hear=(type,by=-1,value=0,id=-1)=>audio.hear(state,{type,by,value,id})
        time=2.3
        hear('round',-1,0,1)
        time=2.78
        hear('votes')
        time=3
        hear('lid')
        hear('pay',0,16)
        const buffer=await ctx.startRendering()
        const a=buffer.getChannelData(0), b=buffer.getChannelData(1)
        let peak=0, sum=0, high=0
        const power=i=>(a[i]**2+b[i]**2)/2, windowSize=rate/5
        for(let i=0;i<a.length;i++){
          peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]))
          sum+=power(i)-(i>=windowSize ? power(i-windowSize) : 0)
          if(i>=rate) high=Math.max(high,sum/windowSize)
        }
        renders[part]={count,peak,rms:Math.sqrt(high),dB:10*Math.log10(high)}
      }
    } finally {window.AudioContext=Native; Math.random=random}
    return renders
  })
  console.table(result)
  for (const track of Object.values(result)) assert.ok(track.rms>0 && track.peak<=1)
  assert.equal(result.song.count,2)
  assert.equal(result.shout.count,3)
  assert.equal(result.coin.count,8)
  assert.ok(result.shout.dB >= result.song.dB+3)
  assert.ok(result.all.rms <= 2*result.background.rms)
  await clean(l)
} finally { await l.end() }
