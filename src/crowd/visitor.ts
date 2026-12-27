import gsap from 'gsap'
import type { Cast } from './cast'
import { SCENE } from './config'
import { remember } from './memory'
import { FLOOR } from './people'
import type { HomeAnswer } from './store'

const ANSWER_LASTS = 9

/** Everything a visitor can do to the crowd. */
export class Visitor {
  private busyUntil = 0
  private answeredUntil = 0

  constructor(private readonly cast: Cast) {}

  get busy() { return this.cast.clock.now < this.busyUntil }

  /** Everyone near you jumps, then everyone near them. */
  ripple() {
    const { isIdle, you, people, clock } = this.cast
    if (!isIdle()) return
    people.wave(clock.now + .05, i => {
      const distance = Math.hypot(people.x[i] - you.goalX, people.z[i] - you.goalZ)
      return distance < 9 ? distance * .07 : -1
    })
  }

  ask(answer: HomeAnswer) {
    const { isIdle, people, script, store, travel, clock, measure } = this.cast
    if (!isIdle()) return
    store.set({ answer })
    this.answeredUntil = clock.now + ANSWER_LASTS
    people.send(script.home(answer))
    if (answer === 'dance') {
      for (let round = 0; round < 4; round++) {
        gsap.delayedCall(round * .9, () => {
          if (travel.scene === SCENE.home) people.wave(clock.now, i => (people.x[i] + FLOOR) * .035 + people.luck[i] * .08)
        })
      }
    }
    measure()
  }

  /** Go back to spelling the name once an answer has been up for a while. */
  tidy() {
    const { store, clock, people, script, travel, measure } = this.cast
    if (!store.get().answer || clock.now < this.answeredUntil || travel.scene !== SCENE.home) return
    store.set({ answer: null })
    people.send(script.home(null))
    measure()
  }

  pick(side: number) {
    const { isIdle, people, store, you, clock } = this.cast
    if (!isIdle() || this.busy) return
    const percent = Math.round(people.teamSize(side) / people.count * 100)
    const right = percent > 50
    const picks = [...store.get().picks, side]
    const hits = store.get().hits + (right ? 1 : 0)
    store.set({ picks, hits, verdict: { percent, right } })
    remember({ picks, hits })
    this.busyUntil = clock.now + 2.4
    you.goalX = (side ? 1 : -1) * people.teamX
    for (let i = 0; i < people.count; i++) if (people.side[i] === side) people.hop[i] = .7 + people.luck[i] * .3
  }

  read(letter: string) {
    const { isIdle, store, people, script, travel, clock } = this.cast
    if (!isIdle() || this.busy) return
    this.busyUntil = clock.now + 2.6
    store.set({ reading: letter, read: store.get().read + 1 })
    remember({ read: store.get().read })
    people.send(script.glyph(store.get()))
    gsap.delayedCall(2.6, () => {
      store.set({ reading: null, round: store.get().round + 1 })
      if (travel.scene === SCENE.glyph && store.get().story < 0) people.send(script.glyph(store.get()))
    })
  }

  query(answer: string) {
    const { isIdle, store, people, script, clock, measure } = this.cast
    if (!isIdle()) return
    store.set({ query: answer })
    people.send(script.answer(answer))
    people.wave(clock.now + 1.2, i => people.luck[i] * .5)
    measure()
  }
}
