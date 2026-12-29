// Long run for chapter pacing and rare deadlocks in partner takeover.
import { it, expect } from 'vitest'
import { create, add, register, tick } from '../src/kit/rules'
import { rules, type Spin } from '../src/games/spin-cycle/rules'
const game = 'Spin Cycle'
register(game, rules)
for (const count of [2, 3])
  it(
    count + ' automated players can finish every route',
    () => {
      const attempts = Number(process.env.SPIN_SOAK) || 1
      const seconds: number[] = []
      const stalls = []
      let worst = 0
      const chapter = [0, 0, 0, 0]
      const variety = new Set<string>()
      const start = Number(process.env.SPIN_START) || 0
      for (let run = start; run < start + attempts; run++) {
        const seed = 157 + run * 37
        const s = create()
        for (let i = 0; i < count; i++)
          add(s, 'p' + i, { animal: i, hat: i, name: 'Crew' + i })
        Object.assign(s, { game, phase: 'warm', frame: seed - 1, time: 25 })
        const initial = s.frame
        while (s.phase !== 'results') {
          const d: Spin = s.data
          if (s.phase === 'play') {
            if (d.clock > 53 || s.frame - initial > 30 * 6200) {
              const trouble = {
                seed,
                round: s.round,
                twist: s.twist,
                beat: d.beat + 1,
                title: d.title,
                seconds: d.clock,
                falls: d.riders.map((r) => r.falls),
                at: s.players.map((p) => [p.x, p.z].map(Math.round)),
                pads: d.pads.map((p) => p.on),
              }
              if (stalls.length < 5)
                console.log('Stalled', JSON.stringify(trouble))
              stalls.push(trouble)
              break
            }
            worst = Math.max(worst, d.clock)
            chapter[d.chapter]++
          }
          tick(s, {})
          if (s.phase === 'twist') variety.add(d.title)
        }
        if (s.winner === 'team')
          seconds.push(Math.round((s.frame - initial) / 30))
      }
      console.log(
        'Full automated adventures',
        JSON.stringify({
          count,
          attempts,
          finished: seconds.length,
          shortest: Math.min(...seconds),
          longest: Math.max(...seconds),
          avg: Math.round(seconds.reduce((a, b) => a + b, 0) / seconds.length),
          chapterPlay: chapter.map((n) => Math.round(n / 30 / attempts)),
          longestEncounter: +worst.toFixed(1),
        }),
      )
      expect(stalls).toHaveLength(0)
      expect(seconds).toHaveLength(attempts)
      expect(variety.size).toBeGreaterThanOrEqual(4)
    },
    240000,
  )
