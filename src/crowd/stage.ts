import gsap from 'gsap'
import type { Cast } from './cast'
import { LAST_SCENE, SCENE } from './config'
import { Crossing } from './crossing'
import { Cues } from './cues'
import { Curtain } from './curtain'
import { readFacts } from './facts'
import { Lens } from './lens'
import { recall, remember } from './memory'
import { Outage } from './outage'
import { FLOOR, People, type Obstacle } from './people'
import { Picture, PLUG_REACH, type Dials, type Instant, type You } from './picture'
import { Pins } from './pins'
import { Pointer } from './pointer'
import { Script } from './script'
import { DISPLAY_FONT } from './shapes'
import { Sharpness } from './sharpness'
import { Store, type View } from './store'
import { Storyteller } from './storyteller'
import { Travel } from './travel'
import { Visitor } from './visitor'
import { Walker } from './walker'
import { plugFor } from './wire'
import { World } from './world'

export interface StageOptions {
  root: HTMLElement
  canvas: HTMLCanvasElement
  track: HTMLElement
  /** Go straight to a scene instead of playing the opening. */
  start: number | null
  /** Seconds the opening lasts. */
  opening: number
  /** What to carry over when the crowd is built again for another screen. */
  keep: Partial<View>
}

/** Longest to wait for the lettering before starting without it. */
const FONT_WAIT = 2500

const isLight = (width: number, height: number) => Math.min(width, height) < 560
const isPortrait = (width: number, height: number) => width / height < .8

/** The whole show: one floor, one lamp, a crowd, and you. */
export class Stage {
  readonly store: Store
  readonly visitor: Visitor
  readonly outage: Outage
  readonly storyteller: Storyteller
  readonly still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  private readonly cast: Cast
  private readonly life = new AbortController()
  private readonly pointer = new Pointer(this.life.signal)
  private readonly clock = { now: 0 }
  private readonly dials: Dials = { load: 0, story: 0, iris: 1, power: 1, plug: 0 }
  private readonly you: You = { x: 0, z: 0, vx: 0, vz: 0, goalX: 0, goalZ: 0, walk: 0 }
  private readonly world: World
  private readonly picture: Picture
  private readonly curtain: Curtain
  private readonly lens: Lens
  private readonly crossing: Crossing
  private readonly walker: Walker
  private readonly cues: Cues
  private readonly pins: Pins
  private factsAt = -1
  private opening: gsap.core.Tween | null = null
  private lastPicture = ''
  private readonly sharpness: Sharpness

  static async open(options: StageOptions) {
    await Promise.race([
      document.fonts.load(DISPLAY_FONT, 'Tilak').catch(() => []),
      new Promise(resolve => { window.setTimeout(resolve, FONT_WAIT) }),
    ])
    return new Stage(options)
  }

  private constructor(private readonly options: StageOptions) {
    const { root, canvas, track, start } = options
    const { still, dials, you, clock } = this
    const saved = recall()
    const store = this.store = new Store(saved ? { picks: saved.picks, hits: saved.hits, read: saved.read, round: saved.read, pulled: true, phase: 'falling' } : options.keep)
    if (!saved) remember({ picks: [], hits: 0, read: 0, out: 0 })

    const { clientWidth: width, clientHeight: height } = canvas
    const light = isLight(width, height)
    this.sharpness = new Sharpness(Math.min(window.devicePixelRatio, 2))
    const people = new People(light ? 1000 : 2200, isPortrait(width, height))
    const plug = plugFor(people.portrait)
    const script = new Script(people, plug)

    const scenes = [...root.querySelectorAll<HTMLElement>('[data-scene]')]
    const story = root.querySelector<HTMLElement>('[data-story]')
    if (scenes.length !== LAST_SCENE + 1 || !story) throw new Error('The page is missing a scene')
    this.curtain = new Curtain(root, scenes, story)
    this.world = new World(canvas, people, light)
    this.picture = new Picture(this.world, people, script, plug, dials, you)
    this.lens = new Lens(root, script, () => this.measure())
    const travel = new Travel({ track, still, light: dials, signal: this.life.signal, onScene: scene => this.cues.enter(scene) })
    this.cast = {
      store, people, script, you, plug, dials, travel, clock, still,
      isIdle: () => store.get().phase === 'ready' && !travel.leaping && dials.story === 0,
      enter: scene => this.cues.enter(scene),
      measure: () => this.measure(),
    }
    this.cues = new Cues(this.cast, this.pointer)
    this.pins = new Pins(root, this.picture, script, plug)
    this.visitor = new Visitor(this.cast)
    this.outage = new Outage(this.cast)
    this.storyteller = new Storyteller(this.cast)
    this.crossing = new Crossing(this.cast, this.lens, this.storyteller)
    this.walker = new Walker(this.cast, this.pointer, this.world.camera)

    history.scrollRestoration = 'manual'
    window.addEventListener('resize', () => this.resize(), { signal: this.life.signal })
    canvas.addEventListener('webglcontextrestored', () => { this.lastPicture = '' }, { signal: this.life.signal })
    gsap.ticker.lagSmoothing(100, 16)
    this.resize()
    if (saved) this.outage.wake()
    else this.begin(start)
    this.measure()
    gsap.ticker.add(this.tick)
  }

  /** Whether the screen has changed so much that the crowd should be built again. */
  get outgrown() {
    const { clientWidth: width, clientHeight: height } = this.options.canvas
    const { people } = this.cast
    return isPortrait(width, height) !== people.portrait || (isLight(width, height) ? 1000 : 2200) !== people.count
  }

  get scene() { return this.cast.travel.scene }

  private begin(start: number | null) {
    const { you, dials, cast } = this
    const { people, travel, store } = cast
    const scene = start ?? SCENE.home
    travel.place(scene)
    this.cues.enter(scene)
    you.x = you.goalX
    you.z = you.goalZ
    const ready = () => { dials.load = 1; travel.settle(); store.set({ phase: 'ready' }) }
    if (this.still || start !== null) { people.arrive(); ready(); return }
    for (let i = 0; i < people.count; i++) {
      const angle = people.luck2[i] * Math.PI * 2
      const far = FLOOR * (1.75 + people.luck[i] * .8)
      people.x[i] = Math.cos(angle) * far
      people.z[i] = Math.sin(angle) * far * .9
    }
    const opening = this.opening = gsap.to(dials, { load: 1, duration: this.options.opening, ease: 'none', onComplete: ready })
    const hurry = () => opening.timeScale(4)
    for (const event of ['pointerdown', 'wheel', 'keydown']) window.addEventListener(event, hurry, { signal: this.life.signal, passive: true, once: true })
  }

  private resize() {
    const { lens, options: { canvas } } = this
    const { clientWidth: width, clientHeight: height } = canvas
    if (width !== lens.width || height !== lens.height) {
      lens.width = width
      lens.height = height
      this.world.resize(width, height, this.sharpness.value)
      this.cast.travel.resize(height)
    }
    this.lastPicture = ''
    this.measure()
  }

  private measure() {
    this.lens.measure(this.store.get(), this.dials.story > 0, this.still || this.dials.load < 1)
  }

  calm(amount: number) { this.cues.calm(amount) }
  go(scene: number) { if (this.cast.isIdle()) this.cast.travel.go(scene) }
  next(direction: number) { if (this.cast.isIdle()) this.cast.travel.next(direction) }

  private readonly tick = (_time: number, elapsed: number) => {
    const dt = Math.min(elapsed / 1000, .05)
    const { travel, store, people, plug, isIdle } = this.cast
    const { clock, dials, pointer, lens, crossing, visitor } = this
    clock.now += dt
    pointer.step(dt)
    if (store.get().phase === 'ready' && store.get().story < 0) travel.step(dt)
    lens.step(dt, this.still)
    const now = this.instant()

    if (isIdle()) {
      const resting = Math.abs(now.position - Math.round(now.position)) < .06
      if (pointer.used && resting && !visitor.busy) this.walker.follow(lens.height)
      visitor.tidy()
      if (travel.scene === SCENE.guess && !visitor.busy) this.cues.guess()
    }
    if (Math.abs(travel.position - SCENE.facts) < 1 && clock.now - this.factsAt > .5) {
      this.factsAt = clock.now
      store.set({ facts: readFacts(pointer.travelled, pointer.taps) })
    }

    const walking = dials.plug === 0 && this.walker.step(dt)
    crossing.step(now)
    const obstacles: Obstacle[] = []
    if (dials.plug === 0) {
      const waitingAtTheDot = travel.scene === SCENE.home && !pointer.used
      obstacles.push({ x: this.you.x, z: this.you.z, r: waitingAtTheDot ? .34 : people.size * 2.2 })
    }
    if (travel.scene === SCENE.log && dials.story === 0) {
      obstacles.push({ x: plug.x + (1.1 + dials.plug * PLUG_REACH) * plug.scale, z: plug.z, r: 1.25 * plug.scale })
    }
    const moving = people.step(dt, clock.now, obstacles, crossing.waiting(now))
    if (this.still && store.get().phase === 'ready') people.arrive()
    this.adapt(elapsed)
    this.draw(now, moving || walking || this.still)
    this.settle(now)
  }

  private instant(): Instant {
    const { travel, store } = this.cast
    const view = store.get()
    const scene = Math.min(LAST_SCENE - 1, Math.floor(travel.position))
    return {
      position: travel.position, scene, part: travel.position - scene, home: travel.scene,
      story: Math.max(view.story, 0), beat: view.beat, lean: this.pointer.lean, still: this.still,
    }
  }

  /** Draw a frame, unless it would look exactly like the last one. */
  private draw(now: Instant, moving: boolean) {
    const { picture, world, lens, dials, crossing: { front } } = this
    const { store, travel } = this.cast
    const view = store.get()
    picture.paint(now, front)
    picture.shoot(now, front, lens.frames, lens.story, lens.width, lens.height)
    const { position: eye } = world.camera
    const lean = world.lamp.position.x
    const key = [eye.x, eye.y, eye.z, lean, dials.load, dials.story, dials.iris, dials.power, dials.plug, now.position, lens.offset(now.scene), view.story]
      .map(value => value.toFixed(4)).join()
    if (!moving && key === this.lastPicture) return
    this.lastPicture = key
    picture.placePeople()
    picture.placeThings(now)
    world.render()
    this.curtain.draw(front, world.camera, lens.width, lens.height, {
      ready: view.phase === 'ready' && dials.load >= 1, scene: view.story >= 0 ? travel.scene : now.scene, story: now.story, storyOpen: dials.story > 0, iris: dials.iris,
    })
    this.pins.place(now, dials.plug, lens.width, lens.height)
  }

  private settle(now: Instant) {
    const { store, travel } = this.cast
    const nearest = Math.round(now.position)
    const resting = store.get().phase === 'ready' && !travel.leaping && this.dials.story === 0 && Math.abs(now.position - nearest) < .05
    store.set({ scene: resting ? nearest : -1 })
  }

  /** Resizing wipes the canvas, so this has to come before drawing. */
  private adapt(elapsed: number) {
    if (this.store.get().phase !== 'ready' || document.hidden) return
    if (!this.sharpness.step(elapsed)) return
    this.world.resize(this.lens.width, this.lens.height, this.sharpness.value)
    this.lastPicture = ''
  }

  dispose() {
    gsap.ticker.remove(this.tick)
    this.opening?.kill()
    this.life.abort()
    this.lens.dispose()
    this.outage.dispose()
    this.storyteller.dispose()
    this.cast.travel.dispose()
    this.world.dispose()
  }
}
