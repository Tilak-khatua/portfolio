import gsap from 'gsap'
import { LAST_SCENE } from './config'
import { clamp } from './math'

interface Options {
  track: HTMLElement
  still: boolean
  signal: AbortSignal
  /** Closes the light to nothing (0) and opens it again (1). */
  light: { iris: number }
  onScene: (scene: number) => void
}

/** Slow scrolling that comes to rest on each scene. */
export class Travel {
  position = 0
  scene = 0
  leaping = false
  private height = 1
  private rest = 0
  private touching = false
  private movedAt = 0
  private ride: gsap.core.Tween | null = null
  private leap: gsap.core.Timeline | null = null

  constructor(private readonly options: Options) {
    const { signal } = options
    const interrupt = () => { this.ride?.kill(); this.ride = null; this.movedAt = performance.now() }
    const release = () => { this.touching = false; this.movedAt = performance.now() }
    window.addEventListener('wheel', interrupt, { signal, passive: true })
    window.addEventListener('touchstart', () => { this.touching = true; interrupt() }, { signal, passive: true })
    window.addEventListener('touchend', release, { signal, passive: true })
    window.addEventListener('touchcancel', release, { signal, passive: true })
    window.addEventListener('scroll', () => { if (!this.ride) this.movedAt = performance.now() }, { signal, passive: true })
  }

  private get gap() { return this.height * 2 }

  resize(height: number) {
    this.height = height
    this.options.track.style.height = `${LAST_SCENE * this.gap + height}px`
    window.scrollTo(0, this.rest * this.gap)
  }

  /** Be somewhere at once, without travelling. */
  place(scene: number) {
    this.rest = this.position = this.scene = scene
    window.scrollTo(0, scene * this.gap)
  }

  /** Put the page back where it was, in case it moved behind a story. */
  settle() {
    window.scrollTo(0, this.rest * this.gap)
    this.movedAt = performance.now()
  }

  next(direction: number) {
    this.go(clamp(Math.round(window.scrollY / this.gap) + direction, 0, LAST_SCENE))
  }

  go(scene: number, duration?: number) {
    if (this.leaping) return
    const distance = Math.abs(scene - this.position)
    this.ride?.kill()
    this.ride = null
    if (this.options.still) {
      this.place(scene)
      this.options.onScene(scene)
      return
    }
    if (distance > 1.2) { this.jump(scene); return }
    const from = { y: window.scrollY }
    this.ride = gsap.to(from, {
      y: scene * this.gap,
      duration: duration ?? clamp(distance * 3.4, 1.6, 3.6),
      ease: 'sine.inOut',
      onUpdate: () => window.scrollTo(0, from.y),
      onComplete: () => { this.ride = null; this.rest = scene; this.movedAt = performance.now() },
    })
  }

  /** Long trips don't race through everything in between: the light closes on you and opens somewhere else. */
  private jump(scene: number) {
    this.leaping = true
    this.leap = gsap.timeline({ onComplete: () => { this.leaping = false; this.leap = null; this.movedAt = performance.now() } })
      .to(this.options.light, { iris: 0, duration: .75, ease: 'power2.inOut' })
      .add(() => { this.place(scene); this.options.onScene(scene) }, '+=.12')
      .to(this.options.light, { iris: 1, duration: 1.35, ease: 'power2.inOut' }, '+=.1')
  }

  step(dt: number) {
    if (this.leaping) return
    const { still } = this.options
    const scrolled = clamp(window.scrollY / this.gap, 0, LAST_SCENE)
    if (!still && !this.ride && !this.touching && performance.now() - this.movedAt > 220) {
      const nearest = Math.round(scrolled)
      if (Math.abs(scrolled - nearest) < .004) this.rest = nearest
      else {
        const { rest } = this
        const onward = scrolled > rest ? Math.floor(scrolled - rest + .8) : Math.ceil(scrolled - rest - .8)
        this.go(clamp(rest + onward, 0, LAST_SCENE), 2.8)
      }
    }
    const before = this.position
    const distance = scrolled - before
    const fastest = this.ride ? 9 : .6
    if (still) this.rest = this.position = Math.round(scrolled)
    else this.position += Math.abs(distance) < .0004 ? distance : clamp(distance * 5, -fastest, fastest) * dt

    const way = this.position - before
    if (this.position > this.scene + .11 && way > 0) this.arrive(this.scene + 1)
    else if (this.position < this.scene - .11 && way < 0) this.arrive(this.scene - 1)
    else if (way === 0 && Number.isInteger(this.position) && this.position !== this.scene) this.arrive(this.position)
  }

  private arrive(scene: number) {
    this.scene = clamp(scene, 0, LAST_SCENE)
    this.options.onScene(this.scene)
  }

  stop() {
    this.ride?.kill()
    this.ride = null
  }

  /** Drop any trip that is under way, and come back to this scene afterwards. */
  hold(scene: number) {
    this.stop()
    this.rest = scene
    if (!this.leap) return
    this.leap.kill()
    this.leap = null
    this.leaping = false
    gsap.to(this.options.light, { iris: 1, duration: .5, ease: 'power2.out' })
  }

  dispose() {
    this.stop()
    this.leap?.kill()
  }
}
