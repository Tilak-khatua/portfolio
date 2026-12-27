import gsap from 'gsap'
import type { Cast } from './cast'
import { SCENE } from './config'
import { remember } from './memory'

/** Pulling the plug really does kill the page: it reloads, and only what was written down comes back. */
export class Outage {
  private timeline: gsap.core.Timeline | null = null

  constructor(private readonly cast: Cast) {}

  pull() {
    const { isIdle, dials, people, store, still, travel, clock } = this.cast
    if (!isIdle()) return
    travel.stop()
    people.stand()
    people.domino.fill(0)
    store.set({ phase: 'falling', pulled: true })
    const { picks, hits, read } = store.get()
    remember({ picks, hits, read, out: Date.now() })
    for (let i = 0; i < people.count; i++) people.fallAt[i] = clock.now + .12 + people.along[i] * .024
    this.timeline = gsap.timeline()
      .to(dials, { plug: 1, duration: still ? 0 : .38, ease: 'back.out(1.6)' })
      .to(dials, { power: .35, duration: .05 }, still ? 0 : .75)
      .to(dials, { power: .9, duration: .05 })
      .to(dials, { power: .15, duration: .05, delay: .12 })
      .to(dials, { power: .6, duration: .04 })
      .to(dials, { power: 0, duration: .35, delay: .18 })
      .add(() => window.location.reload(), '+=.7')
  }

  /** After the reload: everyone is on the floor and the lights are out. */
  wake() {
    const { people, dials, you, plug, travel, script, store } = this.cast
    Object.assign(dials, { load: 1, power: 0, plug: 1 })
    travel.place(SCENE.log)
    people.send(script.cable)
    people.arrive()
    people.fall.fill(1)
    people.fallAt.fill(0)
    you.x = you.goalX = plug.x + 3 * plug.scale
    you.z = you.goalZ = plug.z + 1.9 * plug.scale
    gsap.delayedCall(.7, () => store.set({ phase: 'dark' }))
  }

  restore() {
    const { dials, people, store, still, travel, clock } = this.cast
    if (store.get().phase !== 'dark') return
    remember({ out: 0 })
    store.set({ phase: 'falling', recovered: true })
    this.timeline = gsap.timeline()
      .to(dials, { plug: 0, duration: still ? 0 : .5, ease: 'power3.in' })
      .to(dials, { power: .5, duration: .04 })
      .to(dials, { power: .05, duration: .05, delay: .08 })
      .to(dials, { power: .8, duration: .05, delay: .2 })
      .to(dials, { power: .2, duration: .05 })
      .to(dials, { power: 1, duration: .7, delay: .1 })
      .add(() => {
        for (let i = 0; i < people.count; i++) people.fallAt[i] = -(clock.now + .05 + people.along[i] * .022)
        travel.settle()
        store.set({ phase: 'ready' })
      }, '-=.5')
  }

  dispose() {
    this.timeline?.kill()
  }
}
