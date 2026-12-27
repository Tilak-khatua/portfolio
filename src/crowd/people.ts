import { clamp, hash } from './math'
import { word, type Draw } from './shapes'

/** Somewhere to stand, and optionally how far along the cable it is. */
export type Spot = readonly [x: number, z: number, along?: number]
export interface Bounds { x0: number; x1: number; z0: number; z1: number }
export interface Obstacle { x: number; z: number; r: number }

export const FLOOR = 11.4
const RESOLUTION = 48
const NEVER = -1

export function boundsOf(spots: readonly Spot[]): Bounds {
  const bounds = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }
  for (const [x, z] of spots) {
    bounds.x0 = Math.min(bounds.x0, x)
    bounds.x1 = Math.max(bounds.x1, x)
    bounds.z0 = Math.min(bounds.z0, z)
    bounds.z1 = Math.max(bounds.z1, z)
  }
  return bounds
}

/** The crowd: where each person should stand, and how they walk there. */
export class People {
  readonly x: Float32Array
  readonly z: Float32Array
  readonly vx: Float32Array
  readonly vz: Float32Array
  readonly tx: Float32Array
  readonly tz: Float32Array
  readonly along: Float32Array
  readonly walk: Float32Array
  /** 0 standing, 1 flat on the floor. */
  readonly fall: Float32Array
  /** When to fall. -1 is never; other negative times are when to get up. */
  readonly fallAt: Float32Array
  /** When a toppled person gets back up. 0 is not toppled. */
  readonly riseAt: Float32Array
  readonly domino: Uint8Array
  readonly hop: Float32Array
  readonly hopAt: Float32Array
  readonly luck: Float32Array
  readonly luck2: Float32Array
  readonly side: Uint8Array
  readonly name: readonly Spot[]
  /** Where the full stop after the name goes. That one is you. */
  readonly dot: Spot
  readonly size: number
  readonly gap: number
  /** Letters are taller on tall screens. */
  readonly stretch: number
  /** How far from the middle each team stands. */
  readonly teamX: number

  private readonly depth: number
  private readonly pen: CanvasRenderingContext2D
  private readonly known = new Map<string, readonly Spot[]>()
  private teams: [number[], number[]] = [[], []]
  private readonly slot: Int32Array

  constructor(readonly count: number, readonly portrait: boolean) {
    const floats = () => new Float32Array(count)
    this.x = floats(); this.z = floats(); this.vx = floats(); this.vz = floats()
    this.tx = floats(); this.tz = floats(); this.along = floats(); this.walk = floats()
    this.fall = floats(); this.fallAt = floats().fill(NEVER); this.riseAt = floats()
    this.hop = floats(); this.hopAt = floats().fill(NEVER)
    this.luck = floats(); this.luck2 = floats()
    this.domino = new Uint8Array(count)
    this.side = new Uint8Array(count)
    this.slot = new Int32Array(count)
    for (let i = 0; i < count; i++) {
      this.luck[i] = hash(i)
      this.luck2[i] = hash(i + 5000)
      this.walk[i] = this.luck[i] * 9
      this.side[i] = this.luck2[i] > .5 ? 1 : 0
    }

    this.depth = portrait ? 12 : 7
    this.stretch = portrait ? 1.9 : 1.15
    this.teamX = portrait ? 3.8 : FLOOR * .49
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(FLOOR * 2 * RESOLUTION)
    canvas.height = this.depth * 2 * RESOLUTION
    const pen = canvas.getContext('2d', { willReadFrequently: true })
    if (!pen) throw new Error('Canvas is not available')
    this.pen = pen

    let width = 0
    const { spots, gap } = this.fill(g => { width = word(g, 'Tilak', FLOOR * 1.72, -FLOOR * .05, 0, 99, this.stretch) }, .05, .9)
    this.name = spots
    this.gap = gap
    this.size = gap * 2.05
    this.dot = [FLOOR * .88, width * .144 * this.stretch]
  }

  /** Any drawn shape becomes standing room for as many people as fit comfortably. */
  shape(key: string, draw: Draw) {
    const known = this.known.get(key)
    if (known) return known
    const { spots } = this.fill(draw, this.gap * .95, this.gap * 1.25)
    this.known.set(key, spots)
    return spots
  }

  private fill(draw: Draw, tightest: number, loosest: number) {
    const { pen: g, depth } = this
    const { width, height } = g.canvas
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, width, height)
    g.fillStyle = g.strokeStyle = '#000'
    g.setTransform(RESOLUTION, 0, 0, RESOLUTION, width / 2, height / 2)
    draw(g)
    const ink = g.getImageData(0, 0, width, height).data
    const place = (gap: number) => {
      const spots: Spot[] = []
      let row = 0
      for (let z = -depth; z < depth; z += gap * .866, row++) {
        for (let left = -FLOOR; left < FLOOR; left += gap) {
          const x = left + (row % 2) * gap / 2
          const u = Math.round((x + FLOOR) * RESOLUTION)
          const v = Math.round((z + depth) * RESOLUTION)
          if (u > 0 && v > 0 && u < width && v < height && ink[(v * width + u) * 4 + 3] > 128) spots.push([x, z])
        }
      }
      return spots
    }
    let low = .05
    let high = .9
    for (let i = 0; i < 16; i++) {
      const middle = (low + high) / 2
      if (place(middle).length > this.count) low = middle
      else high = middle
    }
    const gap = clamp(high, tightest, loosest)
    return { spots: place(gap).slice(0, this.count), gap }
  }

  /** Give each spot to someone nearby. Anyone left over walks off the edge. */
  assign(spots: readonly Spot[]): readonly Spot[] {
    const { count, x, z, luck, luck2 } = this
    const middleX = spots.reduce((sum, spot) => sum + spot[0], 0) / Math.max(1, spots.length)
    const middleZ = spots.reduce((sum, spot) => sum + spot[1], 0) / Math.max(1, spots.length)
    const distance = Float32Array.from(x, (_, i) => Math.hypot(x[i] - middleX, z[i] - middleZ))
    const nearest = Array.from({ length: count }, (_, i) => i).sort((a, b) => distance[a] - distance[b])
    const chosen = nearest.slice(0, spots.length).sort((a, b) => x[a] + luck[a] * .8 - x[b] - luck[b] * .8)
    const sorted = [...spots].sort((a, b) => a[0] - b[0])
    const places = new Array<Spot>(count)
    chosen.forEach((person, seat) => { places[person] = sorted[seat] })
    for (const person of nearest.slice(spots.length)) {
      const angle = Math.atan2(z[person] + .01, x[person]) + (luck[person] - .5) * .6
      const far = 1 + luck2[person] * .35
      places[person] = [Math.cos(angle) * 26 * far, Math.sin(angle) * (this.portrait ? 40 : 22) * far]
    }
    return places
  }

  send(spots: readonly Spot[]) {
    this.assign(spots).forEach(([x, z, along], i) => {
      this.tx[i] = x
      this.tz[i] = z
      this.along[i] = along ?? 0
    })
  }

  /** Put everyone straight where they are going. */
  arrive() {
    this.x.set(this.tx)
    this.z.set(this.tz)
    this.vx.fill(0)
    this.vz.fill(0)
  }

  /** Hop one after another. A negative delay means that person sits it out. */
  wave(now: number, delay: (person: number) => number) {
    for (let i = 0; i < this.count; i++) {
      const wait = delay(i)
      this.hopAt[i] = wait < 0 ? NEVER : now + wait
    }
  }

  stand() {
    this.fallAt.fill(NEVER)
    this.riseAt.fill(0)
  }

  splitTeams() {
    this.teams = [[], []]
    for (let i = 0; i < this.count; i++) {
      const team = this.teams[this.side[i]]
      this.slot[i] = team.push(i) - 1
      this.seat(i)
    }
  }

  teamSize(side: number) {
    return this.teams[side].length
  }

  switchTeam(person: number, side: number) {
    const from = this.side[person]
    if (from === side) return
    const team = this.teams[from]
    const last = team.pop()
    if (last !== undefined && last !== person) {
      team[this.slot[person]] = last
      this.slot[last] = this.slot[person]
      this.seat(last)
    }
    this.side[person] = side
    this.slot[person] = this.teams[side].push(person) - 1
    this.seat(person)
  }

  private seat(person: number) {
    const slot = this.slot[person]
    const angle = slot * 2.39996
    const radius = .099 * Math.sqrt(2200 / this.count) * Math.sqrt(slot + .5)
    this.tx[person] = (this.side[person] ? 1 : -1) * this.teamX + Math.cos(angle) * radius * (this.portrait ? .95 : 1)
    this.tz[person] = .55 + Math.sin(angle) * radius * (this.portrait ? 1.9 : 1)
  }

  /** Move everyone on by one frame. Returns whether anybody is still moving. */
  step(dt: number, now: number, obstacles: readonly Obstacle[], waiting: (person: number) => boolean) {
    const { x, z, vx, vz, tx, tz, fall, fallAt, hop, hopAt, luck } = this
    const steer = Math.min(1, dt * 7)
    let moving = false
    for (let i = 0; i < this.count; i++) {
      const before = fall[i]
      if (fallAt[i] >= 0) {
        if (now > fallAt[i]) fall[i] = Math.min(1, before + dt * (1.2 + before * 7))
      } else if (fallAt[i] === NEVER) fall[i] = Math.max(0, before - dt * 2.2)
      else if (now > -fallAt[i]) fallAt[i] = NEVER
      if (hopAt[i] >= 0 && now > hopAt[i]) { hop[i] = 1; hopAt[i] = NEVER }
      if (hop[i] > 0) hop[i] = Math.max(0, hop[i] - dt * 1.9)
      if (fall[i] !== before || hop[i] > 0 || hopAt[i] >= 0) moving = true
      if (fall[i] > .05) { vx[i] = vz[i] = 0; continue }
      if (fall[i] === 0 && !this.riseAt[i]) this.domino[i] = 0

      let goalX = tx[i]
      let goalZ = tz[i]
      if (waiting(i)) { goalX = x[i]; goalZ = z[i] }
      for (const o of obstacles) {
        const dx = goalX - o.x
        const dz = goalZ - o.z
        const distance = Math.hypot(dx, dz) || .01
        if (distance < o.r) {
          const push = (o.r - distance) * .85 / distance
          goalX += dx * push
          goalZ += dz * push
        }
      }
      const ex = goalX - x[i]
      const ez = goalZ - z[i]
      const distance = Math.hypot(ex, ez)
      const speed = distance > .001 ? Math.min(distance * 3.2, 8.5 + luck[i] * 5) / distance : 0
      vx[i] += (ex * speed - vx[i]) * steer
      vz[i] += (ez * speed - vz[i]) * steer
      x[i] += vx[i] * dt
      z[i] += vz[i] * dt
      const pace = Math.hypot(vx[i], vz[i])
      this.walk[i] += dt * pace * 3.5 / this.size
      if (pace > .02) moving = true
    }
    return moving
  }
}
