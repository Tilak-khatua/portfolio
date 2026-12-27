import gsap from 'gsap'
import type { Cast } from './cast'
import { CONTACT_STORY, sceneOfStory } from './config'
import { FLOOR } from './people'
import { beatOf } from './script'

/** Opens a story: the colours turn inside out from where you stand, and the crowd acts it out. */
export class Storyteller {
  /** Where the colours turn from. */
  origin: readonly [x: number, z: number] = [0, 0]
  /** Opening, rather than closing. */
  opening = false
  private tween: gsap.core.Tween | null = null

  constructor(private readonly cast: Cast) {}

  open(story: number) {
    const { store, travel, enter } = this.cast
    const view = store.get()
    if (view.phase !== 'ready' || (view.story === story && this.opening)) return
    const scene = sceneOfStory(story)
    travel.hold(scene)
    if (travel.scene !== scene || Math.abs(travel.position - scene) > .06) {
      travel.place(scene)
      enter(scene)
    }
    store.set({ story, beat: 0 })
    this.pose()
    this.turn(1, 1.7)
  }

  close() {
    const { store, travel, people, enter } = this.cast
    if (store.get().story < 0) return
    people.stand()
    enter(travel.scene)
    this.turn(0, 1.3, () => {
      travel.settle()
      store.set({ story: -1 })
    })
  }

  tell(beat: number) {
    this.cast.store.set({ beat })
    this.pose()
  }

  /** The letter has been sent, so fold it into a plane. */
  celebrate() {
    const { store, people, script, clock } = this.cast
    const { story, beat } = store.get()
    if (story !== CONTACT_STORY || !this.opening) return
    people.send(script.beat(story, beat, true))
    people.wave(clock.now + 1.6, i => (people.tx[i] + FLOOR) * .05)
  }

  pose() {
    const { store, people, script, you, clock, still, measure } = this.cast
    const { story, beat } = store.get()
    if (story < 0) return
    const moment = beatOf(story, beat)
    people.send(script.beat(story, beat, false))
    people.stand()
    you.goalX = moment.you[0]
    you.goalZ = moment.you[1]
    if (moment.crash && !still) {
      for (let i = 0; i < people.count; i++) {
        if (people.tx[i] <= 0) continue
        people.fallAt[i] = clock.now + 2.6 + people.luck2[i] * .25
        people.riseAt[i] = clock.now + 4.3 + people.luck[i] * 1.2
      }
    }
    measure()
  }

  private turn(to: number, duration: number, done?: () => void) {
    const { you, dials, still } = this.cast
    this.origin = [you.x, you.z]
    this.opening = to === 1
    this.tween?.kill()
    this.tween = gsap.to(dials, { story: to, duration: still ? 0 : duration, ease: 'power1.inOut', onComplete: done })
  }

  dispose() {
    this.tween?.kill()
  }
}
