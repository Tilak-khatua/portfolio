import { clamp, mix } from './math'

/** Where the visitor's mouse or finger is. x and y run from -1 to 1. */
export class Pointer {
  x = 0
  y = 0
  speed = 0
  /** x, but slow. Used to make the light lean. */
  lean = 0
  used = false
  travelled = 0
  taps = 0
  private touch = false
  private movedAt = 0

  constructor(signal: AbortSignal) {
    const track = (event: PointerEvent) => {
      const x = event.clientX / window.innerWidth * 2 - 1
      this.speed = clamp(this.speed + (x - this.x) * 6, -3, 3)
      this.x = x
      this.y = 1 - event.clientY / window.innerHeight * 2
      this.used = true
      this.touch = event.pointerType !== 'mouse'
      this.movedAt = performance.now()
    }
    window.addEventListener('pointermove', event => {
      this.travelled += Math.hypot(event.movementX || 0, event.movementY || 0)
      track(event)
    }, { signal, passive: true })
    window.addEventListener('pointerdown', event => { this.taps++; track(event) }, { signal, passive: true })
  }

  /** The crowd can only watch a finger while it is there. */
  get watched() {
    return this.used && (!this.touch || performance.now() - this.movedAt < 1800)
  }

  step(dt: number) {
    this.lean = mix(this.lean, this.touch ? 0 : this.x, Math.min(1, dt * 2.5))
    this.speed *= Math.exp(-dt * 5)
  }
}
