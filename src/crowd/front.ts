import type { PerspectiveCamera } from 'three'
import { Vector3 } from 'three'
import { clamp, mix, smooth } from './math'

type Point = readonly [x: number, z: number]
export interface Cuts { inside: string; outside: string }

const TAU = Math.PI * 2
const zigzag = (v: number) => Math.abs(v - Math.floor(v) - .5) * 6.4

/**
 * The edge where one scene's colour runs over the next. The floor, the people
 * and the words all obey the same edge, so it exists three times: here for the
 * people, in GLSL for the floor, and as outlines for cutting the text.
 */
export class Front {
  /** Which way the colour travels. It matches the scene being left. */
  mode = 0
  progress = 0
  originX = 0
  originZ = 0
  /** Half of the floor that can be seen, in floor units. */
  reachX = 17
  reachZ = 17
  bars = 10
  rings: readonly Point[] = []

  get far() {
    return Math.hypot(this.reachX, this.reachZ) * 1.5
  }

  private get radius() {
    return this.far * Math.pow(this.progress, 1.6)
  }

  /** Where the straight edge of the dominoes is. */
  get edge() {
    return this.reachX * (-1.3 + 2.6 * this.progress)
  }

  private get slope() {
    const range = this.reachX * .86 + this.reachZ * .5 + 5
    return range * (-1 + 2 * this.progress)
  }

  private bar(index: number) {
    return smooth(this.progress * 1.9 - index / this.bars) * this.reachZ * 2
  }

  has(x: number, z: number) {
    const { progress } = this
    if (progress <= 0) return false
    if (progress >= 1) return true
    switch (this.mode) {
      case 0: return Math.hypot(x - this.originX, z - this.originZ) < this.radius
      case 1: {
        const turn = (Math.atan2(z, x) + Math.PI / 2) / TAU
        return turn - Math.floor(turn) < progress
      }
      case 2: return this.rings.some(([a, b]) => Math.hypot(x - a, z - b) < this.radius)
      case 3: return x < this.edge
      case 4: {
        const index = clamp(Math.floor((x + this.reachX) / (this.reachX * 2) * this.bars), 0, this.bars - 1)
        return index % 2 ? z > this.reachZ - this.bar(index) : z < this.bar(index) - this.reachZ
      }
      case 5: return x * .86 + z * .5 + zigzag((z * .86 - x * .5) * .22) < this.slope
      default: return progress > .5
    }
  }

  private outlines(): readonly (readonly Point[])[] {
    const circle = (x: number, z: number): readonly Point[] => Array.from({ length: 40 }, (_, i): Point => {
      const angle = i / 40 * TAU
      return [x + Math.cos(angle) * this.radius, z + Math.sin(angle) * this.radius]
    })
    const { reachX, reachZ, far } = this
    switch (this.mode) {
      case 0: return [circle(this.originX, this.originZ)]
      case 1: return [[[0, 0], ...Array.from({ length: 37 }, (_, i): Point => {
        const angle = i / 36 * this.progress * TAU - Math.PI / 2
        return [Math.cos(angle) * far, Math.sin(angle) * far]
      })]]
      case 2: return this.rings.map(([x, z]) => circle(x, z))
      case 3: return [[[-far * 2, -far], [this.edge, -far], [this.edge, far], [-far * 2, far]]]
      case 4: {
        const width = reachX * 2 / this.bars
        return Array.from({ length: this.bars }, (_, i): readonly Point[] => {
          const left = i ? i * width - reachX : -far
          const right = i < this.bars - 1 ? (i + 1) * width - reachX : far
          const [top, bottom] = i % 2 ? [reachZ - this.bar(i), far] : [-far, this.bar(i) - reachZ]
          if (this.bar(i) <= 0) return []
          return [[left, top], [right, top], [right, bottom], [left, bottom]]
        })
      }
      case 5: {
        const points: Point[] = []
        const add = (u: number, v: number) => points.push([u * .86 - v * .5, u * .5 + v * .86])
        const steps = Math.ceil(far * .44)
        for (let i = -steps; i <= steps; i++) add(this.slope - zigzag(i * .5), i * .5 / .22)
        add(-far * 2, steps * .5 / .22)
        add(-far * 2, -steps * .5 / .22)
        return [points]
      }
      default: return []
    }
  }

  /** The new colour's area on screen, and everything else, as CSS clip paths. */
  cuts(camera: PerspectiveCamera, width: number, height: number): Cuts {
    const m = camera.matrixWorldInverse.elements
    const depth = ([x, z]: Point) => -(m[2] * x + m[10] * z + m[14]) - .5
    const screen = new Vector3()
    const path: string[] = []
    for (const outline of this.outlines()) {
      const visible: Point[] = []
      outline.forEach((from, i) => {
        const to = outline[(i + 1) % outline.length]
        const a = depth(from)
        const b = depth(to)
        if (a > 0) visible.push(from)
        if (a > 0 !== b > 0) visible.push([mix(from[0], to[0], a / (a - b)), mix(from[1], to[1], a / (a - b))])
      })
      if (visible.length < 3) continue
      const corners = visible.map(([x, z]) => {
        screen.set(x, 0, z).project(camera)
        return `${((screen.x * .5 + .5) * width).toFixed(1)}px ${((.5 - screen.y * .5) * height).toFixed(1)}px`
      })
      path.push(...corners, corners[0], '0px 0px')
    }
    if (!path.length) return { inside: 'inset(100%)', outside: 'none' }
    const shape = path.join(',')
    const frame = `0px 0px,${width}px 0px,${width}px ${height}px,0px ${height}px,0px 0px`
    return { inside: `polygon(0px 0px,${shape})`, outside: `polygon(evenodd,${frame},${shape})` }
  }
}

export const FRONT_GLSL = /* glsl */`
uniform vec3 uFrom, uTo;
uniform float uProgress, uFar, uBars;
uniform int uMode;
uniform vec2 uOrigin, uReach;
uniform vec2 uRings[6];
varying vec2 vFloor;

float barLength(float index) {
  float t = clamp(uProgress * 1.9 - index / uBars, 0., 1.);
  return t * t * (3. - 2. * t) * uReach.y * 2.;
}

float frontAt(vec2 p) {
  if (uProgress <= 0.) return 0.;
  if (uProgress >= 1.) return 1.;
  float radius = uFar * pow(uProgress, 1.6);
  float d = uProgress - .5;
  if (uMode == 0) d = radius - distance(p, uOrigin);
  else if (uMode == 1) d = (uProgress - fract((atan(p.y, p.x) + 1.570796) / 6.283185)) * 6.283185 * length(p);
  else if (uMode == 2) {
    d = -99.;
    for (int i = 0; i < 6; i++) d = max(d, radius - distance(p, uRings[i]));
  }
  else if (uMode == 3) d = uReach.x * (-1.3 + 2.6 * uProgress) - p.x;
  else if (uMode == 4) {
    float index = clamp(floor((p.x + uReach.x) / (uReach.x * 2.) * uBars), 0., uBars - 1.);
    d = mod(index, 2.) > .5 ? p.y - uReach.y + barLength(index) : barLength(index) - uReach.y - p.y;
  }
  else if (uMode == 5) {
    float range = uReach.x * .86 + uReach.y * .5 + 5.;
    float tooth = abs(fract((p.y * .86 - p.x * .5) * .22) - .5) * 6.4;
    d = range * (-1. + 2. * uProgress) - (p.x * .86 + p.y * .5 + tooth);
  }
  return smoothstep(-.03, .03, d);
}
`
