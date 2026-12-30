# puts the sound pack into the game: replaces the synthesized gulls and bumps in sound.js, keeps the sea, the weather and the mix
import json, re, os, subprocess, sys
R=sys.argv[1] if len(sys.argv)>1 else '/home/claude/partytrio'; p=R+'/game/sound.js'; t=open(p).read()
def sub(a,b):
    global t; assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
i=t.index("  // How far each sound has to be lifted"); j=t.index("  let push = 1\n")+len("  let push = 1\n"); t=t[:i]+t[j:]; sub("    level *= push\n","")
sub("function enableSound(music) {\n","function enableSound(music) {\n  // Asked for right away, so the very first PLAY already has its sounds.\n  const recorded = fetch('game/sounds/effects.wav').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)\n")
sub("mix ??= pierMix(context, music)","mix ??= pierMix(context, music, recorded)")
sub("function pierMix(ctx, music) {","function pierMix(ctx, music, recorded) {")
i=t.index("  // A short rising cry that breaks downwards"); j=t.index("  function wave(x, giant, scale) {"); t=t[:i]+'''  // Everything the gulls do is one stretch of game/sounds/effects.wav.
  // effects.json says where: start, length and how loud its loudest moment is.
  let effects = null
  recorded?.then(file => file && ctx.decodeAudioData(file)).then(buffer => { effects = buffer }).catch(() => {})

  // `level` is how loud that moment comes out, in dB. The song averages -25,
  // so a bonk stands well clear of it and a footstep stays underneath.
  function clip(name, x, level, rate = 1, delay = 0) {
    if (!effects) return
    const [start, length, loudness] = gullSounds[name]
    const source = ctx.createBufferSource()
    source.buffer = effects
    source.playbackRate.value = rate * random(.955, 1.05)
    const volume = ctx.createGain()
    volume.gain.value = 10 ** ((level + 3 - loudness) / 20) / masterLevel
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan(x)
    source.connect(volume).connect(stereo).connect(master)
    playing.add(source)
    source.onended = () => playing.delete(source)
    source.start(ctx.currentTime + delay, start, length)
  }

  // Red, the small green one and the big sailor each have their own voice.
  // Your own gull is louder than the others.
  const throat = id => [1, 1.2, .83][id] ?? 1
  const mine = (id, level) => id ? level - 6 : level

  function contact(x, surface, wet, height, id) {
    const crate = surface.name?.endsWith('crate')
    if (height == null) {
      clip(random(0, 1) < .5 ? 'step' : 'step2', x, mine(id, -29), crate ? 1.3 : 1)
      if (wet && !surface.name) clip('wet', x, mine(id, -36), 1.25)
      return
    }
    const weight = Math.min(1, height / 120)
    clip(surface === layout.platforms[1] ? 'awning' : crate ? 'crate' : 'land', x, mine(id, -28 + 7 * weight))
    if (wet && !surface.name) clip('wet', x, mine(id, -33 + 9 * weight * wet))
  }

  let nextSquawk = 0
  function jump(x, id) {
    clip('jump', x, mine(id, -26))
    if (ctx.currentTime >= nextSquawk && random(0, 1) < .18) {
      clip(random(0, 1) < .5 ? 'cry' : 'cry2', x, mine(id, -24), throat(id))
      nextSquawk = ctx.currentTime + random(4, 9)
    }
  }
  const flap = (x, beat, id) => clip(beat % 2 ? 'flap' : 'flap2', x, mine(id, -26), beat === 3 ? .82 : 1)
  const skid = (x, wet, id) => clip('skid', x, mine(id, -29), wet ? .9 : 1)
  const lunge = x => clip('lunge', x, -25)
  const dive = x => clip('dive', x, -26)
  function bonk(x, id) {
    clip('bonk', x, -15)
    clip(['awk', 'awk2', 'awk3'][Math.floor(random(0, 2.99))], x, -18, throat(id), .03)
  }
  const stuck = x => clip('stuck', x, -17)
  const pop = x => clip('pop', x, -20)
  const dizzy = (x, id) => clip('woozy', x, mine(id, -24), throat(id))
  function thud(x, speed) {
    const weight = clamp(speed / 570, .07, 1)
    clip('thud', x, -27 + 12 * weight, 1.08 - .1 * weight)
  }
  const chomp = x => clip('chomp', x, -17)
  const toss = x => clip('toss', x, -23)
  // The slide whistle ends as the fry hits the boards.
  const whistle = (x, dropping) => clip('slide', x, -24, dropping ? 1.35 : 1.05, dropping ? 0 : .45)
  function fill(x, number, high) {
    if (number === 8) {
      clip('fanfare', x, -16)
      clip('laugh', x, -18, throat(Math.round((x - 320) / 58) + 1), .5)
    } else clip('ding', x, -18, 2 ** (([0, 2, 4, 5, 7, 9, 11][number - 1] + (high ? 1 : 0)) / 12))
  }
'''+t[j:]
sub("      call(random(35, 605), true)\n","      clip('cry', random(35, 605), -38, random(.8, .95))\n")
i=t.index("  const sounds = { contact, jump"); tail=t[i:]; assert tail.rstrip().endswith("...sounds }\n}"),tail[-80:]
t=t[:i]+"  return { fadeIn, silence, update, contact, jump, flap, skid, wave, thunder, chomp, toss, thud,\n    lunge, dive, bonk, stuck, pop, dizzy, whistle, fill }\n}\n"
sub("master.gain.setTargetAtTime(.65, now, .18)","master.gain.setTargetAtTime(masterLevel, now, .18)")
sub("function pierMix(ctx, music, recorded) {","const masterLevel = .65\n\nfunction pierMix(ctx, music, recorded) {")
open(p,'w').write(t)
b=open(R+'/game/build.mjs').read(); a="  'const gullArt = ' + read('art/gull/gull.json'),\n"; assert b.count(a)==1
if 'gullSounds' not in b: open(R+'/game/build.mjs','w').write(b.replace(a,a+"  'const gullSounds = ' + read('sounds/effects.json'),\n"))
v=open(R+'/game/fight-view.js').read(); a="play('fill', 320 + (id - 1) * 58, value)"; assert v.count(a)==1,v.count(a)
open(R+'/game/fight-view.js','w').write(v.replace(a,"play('fill', 320 + (id - 1) * 58, value, Math.max(...state.scores) > 7 * fryTicks)"))
os.makedirs(R+'/game/sounds',exist_ok=True); subprocess.run(['ffmpeg','-y','-v','error','-i','effects.wav','-ar','32000','-ac','1','-map_metadata','-1','-fflags','+bitexact',R+'/game/sounds/effects.wav'],check=True); open(R+'/game/sounds/effects.json','w').write(open('effects.json').read()+'\n'); print('in place',os.path.getsize(R+'/game/sounds/effects.wav')//1024,'KB')
