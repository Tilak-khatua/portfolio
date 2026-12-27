import type { Cast } from './cast'
import { SCENE, STORY_PITCH } from './config'
import { FIELD_OF_VIEW } from './director'
import { Front } from './front'
import type { Lens } from './lens'
import { clamp } from './math'
import type { Instant } from './picture'
import type { Storyteller } from './storyteller'

const HALF_FIELD = Math.tan(FIELD_OF_VIEW / 2 * Math.PI / 180)
const STORY_FRONT = -9
const nobody = () => false

/** Moves the front across the floor, and lets each person react as it reaches them. */
export class Crossing {
  readonly front = new Front()
  private readonly crossed: Uint8Array
  private last = -1

  constructor(private readonly cast: Cast, private readonly lens: Lens, private readonly storyteller: Storyteller) {
    this.crossed = new Uint8Array(cast.people.count)
    this.front.rings = cast.script.rings
    this.front.bars = cast.people.portrait ? 5 : 10
  }

  step(now: Instant) {
    const { front, lens, crossed } = this
    const { people, travel, store, dials, you, clock, still } = this.cast
    const telling = dials.story > 0
    const farthest = telling ? lens.story.distance : Math.max(lens.frames[now.scene].distance, lens.frames[now.scene + 1].distance)
    const seen = farthest * HALF_FIELD
    front.reachX = Math.max(10, seen * lens.width / lens.height * 1.35)
    front.reachZ = seen / Math.sin(STORY_PITCH * Math.PI / 180) * 1.7
    if (telling) {
      front.mode = 0
      front.progress = dials.story
      const [x, z] = this.storyteller.origin
      front.originX = x
      front.originZ = z
    } else {
      front.mode = now.scene
      front.progress = still ? Math.round(now.part) : clamp((now.part - .1) / .8, 0, 1)
      if (front.progress <= 0) { front.originX = you.x; front.originZ = you.z }
    }

    const id = telling ? STORY_FRONT : now.scene
    const react = id === this.last && !still && !travel.leaping && store.get().phase === 'ready' && front.mode !== SCENE.log
    const dominoes = front.mode === SCENE.glyph
    this.last = id
    for (let i = 0; i < people.count; i++) {
      const over = front.has(people.x[i], people.z[i]) ? 1 : 0
      if (over !== crossed[i]) {
        crossed[i] = over
        if (react && dominoes) {
          people.fallAt[i] = clock.now
          people.riseAt[i] = clock.now + .7 + people.luck[i] * .25
          people.domino[i] = 1
        } else if (react) people.hop[i] = .75 + people.luck[i] * .25
      }
      if (people.riseAt[i] && clock.now > people.riseAt[i]) {
        people.riseAt[i] = 0
        people.fallAt[i] = -1
      }
    }
  }

  /** Until the front arrives, people stay where they are. During the opening they set off a few at a time. */
  waiting(now: Instant): (person: number) => boolean {
    const { front, crossed } = this
    const { people, travel, store, dials, still } = this.cast
    if (dials.load < 1 && !still) return person => dials.load < .12 + people.luck[person] * .42
    if (travel.leaping || still || store.get().phase !== 'ready' || front.progress <= 0 || front.progress >= 1) return nobody
    const onward = dials.story > 0 ? this.storyteller.opening : travel.scene === now.scene + 1
    const side = onward ? 1 : 0
    return person => crossed[person] !== side
  }
}
