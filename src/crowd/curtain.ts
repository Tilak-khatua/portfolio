import type { PerspectiveCamera } from 'three'
import { LOOKS, SCENE, STORY_LOOKS, LAST_SCENE, type Look } from './config'
import type { Front } from './front'
import { clamp } from './math'

interface Moment {
  ready: boolean
  /** The scene being left, or the one a story belongs to. */
  scene: number
  story: number
  storyOpen: boolean
  iris: number
}

/** Cuts the words along the front: the old scene's on one side, the new scene's on the other. */
export class Curtain {
  private readonly worn = new WeakMap<HTMLElement, string>()
  private ink = ''

  constructor(private readonly root: HTMLElement, private readonly scenes: readonly HTMLElement[], private readonly story: HTMLElement) {
    scenes.forEach((scene, i) => this.dress(scene, LOOKS[i]))
  }

  private dress(element: HTMLElement, look: Look) {
    element.style.setProperty('--ink', look.ink)
    element.style.setProperty('--ground', look.floor)
  }

  private wear(element: HTMLElement, visible: boolean, clip = 'none', opacity = 1) {
    const outfit = visible ? `${clip}|${opacity}` : ''
    if (this.worn.get(element) === outfit) return
    this.worn.set(element, outfit)
    element.style.visibility = visible ? 'visible' : 'hidden'
    element.style.clipPath = clip
    element.style.opacity = String(opacity)
  }

  draw(front: Front, camera: PerspectiveCamera, width: number, height: number, moment: Moment) {
    const { ready, scene, story, storyOpen, iris } = moment
    const { progress: k, mode } = front
    const crossing = ready && k > 0 && k < 1
    const blackout = mode === SCENE.log && !storyOpen
    const { inside, outside } = crossing && !blackout ? front.cuts(camera, width, height) : { inside: 'none', outside: 'none' }
    const lit = Math.pow(iris, 3)

    this.scenes.forEach((element, i) => {
      if (!ready) this.wear(element, false)
      else if (storyOpen) this.wear(element, i === scene && k < 1, outside)
      else if (i === scene) {
        if (blackout) this.wear(element, k < .34, 'none', clamp(1 - k * 3, 0, 1) * lit)
        else if (mode === SCENE.facts && k > 0) this.wear(element, k < .2, outside, clamp(1 - k * 5, 0, 1))
        else this.wear(element, k < 1, outside, lit)
      } else if (i === scene + 1) {
        if (blackout) this.wear(element, k > .66, 'none', clamp(k * 3 - 2, 0, 1) * lit)
        else this.wear(element, k > 0, k < 1 ? inside : 'none', lit)
      } else this.wear(element, false)
    })
    this.wear(this.story, ready && storyOpen, k < 1 ? inside : 'none')

    const turned = k > (mode === SCENE.home ? .4 : .5)
    const look = storyOpen && k > .45 ? STORY_LOOKS[story] : LOOKS[turned && !storyOpen ? Math.min(scene + 1, LAST_SCENE) : scene]
    if (storyOpen) this.dress(this.story, STORY_LOOKS[story])
    if (look.ink !== this.ink) {
      this.ink = look.ink
      this.dress(this.root, look)
    }
  }
}
