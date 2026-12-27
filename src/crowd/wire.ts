import { hash } from './math'
import type { People, Spot } from './people'

export interface Plug { x: number; z: number; scale: number }

export function plugFor(portrait: boolean): Plug {
  return portrait ? { x: -5.4, z: 6.4, scale: 1.5 } : { x: -5.4, z: 2.75, scale: 1 }
}

/** A power cable made of people, snaking away from the plug. */
export function wire(people: People, plug: Plug): readonly Spot[] {
  const { portrait, count, gap } = people
  const radius = portrait ? 3.1 : 2.08
  const right = portrait ? 5.4 : 7.6
  const left = portrait ? -5.6 : -8
  const start = plug.x + 2.42 * plug.scale
  const bend = Math.PI * radius
  const first = right - start
  const back = right - left
  const pace = gap * 1.05
  // Wide enough that the whole crowd fits on the floor.
  const across = Math.max(4, Math.round(count * pace / (first + bend * 2 + back * 1.9)))

  const at = (distance: number): readonly [x: number, z: number, dx: number, dz: number] => {
    let s = distance
    if (s < first) return [start + s, plug.z, 1, 0]
    s -= first
    if (s < bend) {
      const t = s / radius
      return [right + Math.sin(t) * radius * .9, plug.z - radius + Math.cos(t) * radius, Math.cos(t), -Math.sin(t)]
    }
    s -= bend
    if (s < back) return [right - s, plug.z - 2 * radius, -1, 0]
    s -= back
    if (s < bend) {
      const t = s / radius
      return [left - Math.sin(t) * radius * .9, plug.z - 3 * radius + Math.cos(t) * radius, -Math.cos(t), -Math.sin(t)]
    }
    return [left + s - bend, plug.z - 4 * radius, 1, 0]
  }

  return Array.from({ length: count }, (_, i): Spot => {
    const along = Math.floor(i / across) * pace
    const lane = (i % across - (across - 1) / 2) * gap * 1.02
    const [x, z, dx, dz] = at(along)
    return [x - dz * lane + (hash(i) - .5) * .04, z + dx * lane + (hash(i + 5000) - .5) * .04, along]
  })
}
