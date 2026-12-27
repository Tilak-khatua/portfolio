import { PITCH, STORY_PITCH } from './config'
import { blend, frameFor, STORY_LEAN, type Frame, type Room } from './director'
import { boundsOf, type Bounds } from './people'
import { beatOf, type Script } from './script'
import type { View } from './store'

const NEAREST = 17
const start: Frame = { distance: 30, offsetX: 0, offsetY: 0 }

/**
 * Fits the crowd into whatever space the words leave. The page marks that
 * space with [data-floor], so every screen size is handled by the CSS alone.
 */
export class Lens {
  width = 1
  height = 1
  frames: readonly Frame[] = []
  story: Frame = start
  private goals: readonly Frame[] = []
  private storyGoal: Frame = start
  private readonly floors: ReadonlyMap<string, HTMLElement>
  private readonly observer: ResizeObserver

  constructor(root: HTMLElement, private readonly script: Script, onChange: () => void) {
    this.floors = new Map([...root.querySelectorAll<HTMLElement>('[data-floor]')].map(floor => [floor.dataset.floor ?? '', floor]))
    this.observer = new ResizeObserver(onChange)
    this.floors.forEach(floor => this.observer.observe(floor))
  }

  private room(name: string): Room {
    return this.floors.get(name)?.getBoundingClientRect() ?? { x: 0, y: 0, width: this.width, height: this.height }
  }

  private fit(bounds: Bounds, pitch: number, room: string, lean = 0) {
    const { x0, x1, z0, z1 } = bounds
    const air = this.script.elbowRoom
    const wider = Math.max(-z0, z1) * lean
    const deeper = Math.max(-x0, x1) * lean
    const area = { x0: x0 - air - wider, x1: x1 + air + wider, z0: z0 - air - deeper, z1: z1 + air + deeper }
    return frameFor(area, pitch, this.room(room), this.width, this.height, NEAREST, this.script.tallest)
  }

  measure(view: View, telling: boolean, settle: boolean) {
    this.goals = PITCH.map((pitch, scene) => this.fit(this.script.bounds(scene, view), pitch, String(scene)))
    if (view.story >= 0) {
      const { you } = beatOf(view.story, view.beat)
      const area = boundsOf(this.script.beat(view.story, view.beat, false))
      this.storyGoal = this.fit({
        x0: Math.min(area.x0, you[0]), x1: Math.max(area.x1, you[0]),
        z0: Math.min(area.z0, you[1]), z1: Math.max(area.z1, you[1]),
      }, STORY_PITCH, 'story', STORY_LEAN)
      if (!telling) this.story = this.storyGoal
    }
    if (settle || !this.frames.length) this.frames = this.goals
  }

  /** Drift towards the new framing instead of snapping to it. */
  step(dt: number, still: boolean) {
    const amount = still ? 1 : 1 - Math.exp(-dt * 3.2)
    this.frames = this.frames.map((frame, i) => blend(frame, this.goals[i], amount))
    this.story = blend(this.story, this.storyGoal, amount)
  }

  /** One number that changes whenever the framing of a scene does. */
  offset(scene: number) {
    const { offsetX, offsetY } = this.frames[scene]
    return offsetX + offsetY * 7 + this.story.offsetX * 3 + this.story.offsetY * 11
  }

  dispose() {
    this.observer.disconnect()
  }
}
