import { SCENE } from './config'
import { PLUG_REACH, type Instant, type Picture } from './picture'
import type { Script } from './script'
import type { Plug } from './wire'

/** Keeps the words and buttons that belong to things on the floor on top of them. */
export class Pins {
  private readonly rings: readonly HTMLElement[]
  private readonly button: HTMLElement | null

  constructor(root: HTMLElement, private readonly picture: Picture, private readonly script: Script, private readonly plug: Plug) {
    this.rings = [...root.querySelectorAll<HTMLElement>('[data-ring]')]
    this.button = root.querySelector<HTMLElement>('[data-plug]')
  }

  place(now: Instant, pulled: number, width: number, height: number) {
    const { picture, script, plug, button } = this
    const span = (x: number, y: number, z: number, reach: number) => {
      const middle = picture.locate(x, y, z, width, height)
      const edge = picture.locate(x + reach, y, z, width, height)
      return { at: `translate(${middle.x.toFixed(1)}px, ${middle.y.toFixed(1)}px) translate(-50%, -50%)`, reach: Math.hypot(edge.x - middle.x, edge.y - middle.y) }
    }
    if (Math.abs(now.position - SCENE.facts) < 1) {
      this.rings.forEach((label, i) => {
        const [x, z] = script.rings[i]
        const { at, reach } = span(x, 0, z, script.ringInside)
        label.style.setProperty('--ring', `${Math.round(reach * 2)}px`)
        label.style.transform = at
      })
    }
    if (button && Math.abs(now.position - SCENE.log) < 1) {
      const { at, reach } = span(plug.x + (.6 + pulled * PLUG_REACH) * plug.scale, 1.2 * plug.scale, plug.z, 2 * plug.scale)
      const size = Math.max(28, reach)
      button.style.width = `${Math.round(size * 2)}px`
      button.style.height = `${Math.round(size * 1.5)}px`
      button.style.transform = at
    }
  }
}
