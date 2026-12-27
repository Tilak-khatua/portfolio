import type { PerspectiveCamera } from 'three'
import { MathUtils } from 'three'
import { mix } from './math'
import type { Bounds } from './people'

export const FIELD_OF_VIEW = 28
const HALF_FIELD = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2))

/** How far the camera leans to either side while a story is told. */
export const STORY_LEAN = .14

export interface Room { x: number; y: number; width: number; height: number }
export interface Frame { distance: number; offsetX: number; offsetY: number }
export interface Shot extends Frame { x: number; y: number; z: number; pitch: number; yaw: number; roll: number }

/** How far back, and how far off centre, the camera must be for a shape to fill the room the text leaves. */
export function frameFor(bounds: Bounds, pitch: number, room: Room, width: number, height: number, nearest: number, tall: number): Frame {
  const angle = MathUtils.degToRad(pitch)
  const sin = Math.sin(angle)
  const cos = Math.cos(angle)
  const focal = height / 2 / HALF_FIELD
  let distance = 30
  let centreX = 0
  let centreY = 0
  for (let i = 0; i < 8; i++) {
    let left = Infinity
    let right = -Infinity
    let bottom = Infinity
    let top = -Infinity
    for (const x of [bounds.x0, bounds.x1]) {
      for (const z of [bounds.z0, bounds.z1]) {
        for (const y of [0, tall]) {
          const depth = Math.max(1, distance - y * sin - z * cos)
          const u = x / depth * focal
          const v = (y * cos - z * sin) / depth * focal
          left = Math.min(left, u); right = Math.max(right, u)
          bottom = Math.min(bottom, v); top = Math.max(top, v)
        }
      }
    }
    centreX = (left + right) / 2
    centreY = (bottom + top) / 2
    const fit = Math.max((right - left) / Math.max(room.width, 40), (top - bottom) / Math.max(room.height, 40))
    const wanted = Math.max(nearest, distance * fit)
    if (Math.abs(wanted - distance) < .01) break
    distance = wanted
  }
  return {
    distance,
    offsetX: width / 2 + centreX - (room.x + room.width / 2),
    offsetY: height / 2 - centreY - (room.y + room.height / 2),
  }
}

export const blend = (a: Frame, b: Frame, amount: number): Frame => ({
  distance: mix(a.distance, b.distance, amount),
  offsetX: mix(a.offsetX, b.offsetX, amount),
  offsetY: mix(a.offsetY, b.offsetY, amount),
})

export interface Moment { bump: number; originX: number; originZ: number; edge: number; youX: number; youZ: number }

/** How the camera carries each change of scene. It never drops to the ground. */
export const MOVES: readonly ((shot: Shot, moment: Moment) => void)[] = [
  (s, m) => { s.distance *= 1 - .36 * m.bump; s.x += m.originX * .3 * m.bump; s.z += m.originZ * .3 * m.bump; s.yaw = .26 * m.bump },
  (s, m) => { s.pitch = mix(s.pitch, 82, m.bump); s.yaw = .95 * m.bump; s.distance *= 1 + .1 * m.bump },
  (s, m) => { s.pitch = mix(s.pitch, 76, m.bump); s.distance *= 1 + .8 * m.bump; s.roll = -.2 * m.bump },
  (s, m) => { s.x += m.edge * .35 * m.bump; s.distance *= 1 - .34 * m.bump; s.yaw = -.42 * m.bump },
  (s, m) => { s.pitch = mix(s.pitch, 88, m.bump); s.distance *= 1 + .06 * m.bump },
  (s, m) => { s.roll = .32 * m.bump; s.distance *= 1 - .28 * m.bump; s.x -= 2 * m.bump },
  (s, m) => { s.x = mix(s.x, m.youX, m.bump); s.z = mix(s.z, m.youZ, m.bump); s.distance *= 1 - .35 * m.bump; s.offsetX *= 1 - m.bump; s.offsetY *= 1 - m.bump },
]

export function take(camera: PerspectiveCamera, shot: Shot, width: number, height: number) {
  const angle = MathUtils.degToRad(shot.pitch)
  const flat = Math.cos(angle) * shot.distance
  camera.position.set(shot.x + Math.sin(shot.yaw) * flat, shot.y + Math.sin(angle) * shot.distance, shot.z + Math.cos(shot.yaw) * flat)
  camera.lookAt(shot.x, shot.y, shot.z)
  camera.rotateZ(shot.roll)
  camera.aspect = width / height
  camera.setViewOffset(width, height, shot.offsetX, shot.offsetY, width, height)
  camera.updateMatrixWorld()
}
