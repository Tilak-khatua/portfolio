import { CONTACT_STORY, SCENE } from './config'
import { boundsOf, FLOOR, type Bounds, type People, type Spot } from './people'
import { disc, GLYPHS, overlap, page, paperPlane, pawn, tick, word } from './shapes'
import { CONTACT_BEAT, STORIES } from './stories'
import type { HomeAnswer, View } from './store'
import { wire, type Plug } from './wire'

type Point = readonly [x: number, z: number]

export const indiaTime = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date())

export const beatOf = (story: number, beat: number) => story === CONTACT_STORY ? CONTACT_BEAT : STORIES[story][beat]

/** What the crowd forms in every scene, and how much floor it takes up. */
export class Script {
  readonly rings: readonly Point[]
  readonly ringInside: number
  readonly cable: readonly Spot[]
  private readonly ringOutside: number

  constructor(private readonly people: People, private readonly plug: Plug) {
    const { portrait, count } = people
    const roomy = portrait || count < 2000
    this.rings = portrait
      ? [[-4.2, -7.2], [4.2, -7.2], [-4.2, 0], [4.2, 0], [-4.2, 7.2], [4.2, 7.2]]
      : roomy ? [[-6.3, -3.55], [0, -3.55], [6.3, -3.55], [6.3, 3.55], [0, 3.55], [-6.3, 3.55]] : [[-8, -.7], [-3.5, -2.7], [3.5, -2.7], [8, -.7], [4, 2.7], [-4, 2.7]]
    this.ringInside = roomy ? 2.75 : 1.62
    this.ringOutside = roomy ? 3.3 : 2.02
    this.cable = wire(people, plug)
  }

  /** Height of a person, with a little air above. */
  get tallest() { return this.people.size * 1.4 }

  /** Shapes are measured from the middle of people, so leave room for the other half. */
  get elbowRoom() { return this.people.size * .6 }

  home(answer: HomeAnswer | null) {
    const { people } = this
    if (answer === 'who') return people.shape('who', pawn)
    if (answer === 'what') return people.shape('what', overlap)
    if (answer === 'time') return people.shape(`time-${indiaTime()}`, g => word(g, indiaTime(), FLOOR * 1.55, 0, 0, 9, people.stretch))
    return people.name
  }

  board() {
    return this.people.shape('board', g => this.rings.forEach(([x, z]) => disc(g, x, z, this.ringOutside, this.ringInside)))
  }

  glyph({ round, reading }: View) {
    if (reading) return this.people.shape(`read-${reading}`, g => word(g, reading, 6, 0, .2, 8.8))
    if (round >= GLYPHS.length) return this.people.shape('tick', tick)
    return this.people.shape(`glyph-${round}`, GLYPHS[round].draw)
  }

  answer(text: string | null) {
    return this.people.shape(`answer-${text ?? '?'}`, g => word(g, text ?? '?', text ? 17 : 5, 0, 0, 7.4))
  }

  page(calm: boolean) {
    return this.people.shape(calm ? 'calm' : 'template', page(calm, this.people.portrait))
  }

  hello() {
    return this.people.shape('hi', g => word(g, 'hi', 10, 0, 0, 7.4))
  }

  beat(story: number, beat: number, sent: boolean) {
    if (sent) return this.people.shape('sent', paperPlane)
    return this.people.shape(`story-${story}-${beat}`, beatOf(story, beat).draw(this.people.portrait))
  }

  /** The floor a scene needs to show, whatever the screen. */
  bounds(scene: number, view: View): Bounds {
    switch (scene) {
      case SCENE.home: {
        const area = boundsOf(this.home(view.answer))
        return view.answer && view.answer !== 'dance' ? area : { ...area, x1: this.people.dot[0] + .4 }
      }
      case SCENE.guess: return this.people.portrait ? { x0: -7.3, x1: 7.3, z0: -5.8, z1: 7.6 } : { x0: -10.2, x1: 10.2, z0: -4.2, z1: 5.4 }
      case SCENE.facts: return boundsOf(this.board())
      case SCENE.glyph: return { x0: -4, x1: 4, z0: -3.9, z1: 4.1 }
      case SCENE.query: return this.besideYou(scene, boundsOf(this.answer(view.query)))
      case SCENE.calm: {
        const a = boundsOf(this.page(false))
        const b = boundsOf(this.page(true))
        return { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) }
      }
      case SCENE.log: {
        const area = boundsOf(this.cable)
        return { ...area, x0: Math.min(area.x0, this.plug.x - 1.4 * this.plug.scale), z1: Math.max(area.z1, this.plug.z + 1.3 * this.plug.scale) }
      }
      default: return this.besideYou(scene, boundsOf(this.hello()))
    }
  }

  /** Leave room for the red one next to the shape. */
  private besideYou(scene: number, area: Bounds): Bounds {
    const [x, z] = this.you(scene)
    return { ...area, x1: Math.max(area.x1, x + .5), z1: Math.max(area.z1, z + .5) }
  }

  /** Where you wait in each scene until you take over. */
  you(scene: number): Point {
    const { plug, people: { portrait } } = this
    const spots: readonly Point[] = [
      [this.people.dot[0], this.people.dot[1]], [0, portrait ? 7 : 4.6], [0, 0], [3.5, 3.3], [portrait ? 3.4 : 5, 3], [0, portrait ? 6.6 : 4.8],
      [plug.x + 1.6 * plug.scale, plug.z + 2 * plug.scale], portrait ? [0, 5.4] : [4.6, 2.6],
    ]
    return spots[scene]
  }
}
