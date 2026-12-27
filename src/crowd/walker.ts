import { Plane, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three'
import type { Cast } from './cast'
import { clamp, mix } from './math'
import { FLOOR } from './people'
import type { Pointer } from './pointer'

/** You: the red one. Walks to wherever the visitor points. */
export class Walker {
  private readonly ray = new Raycaster()
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0)
  private readonly aim = new Vector2()
  private readonly hit = new Vector3()

  constructor(private readonly cast: Cast, private readonly pointer: Pointer, private readonly camera: PerspectiveCamera) {}

  /** Point at the floor. `tall` is the canvas height, which can be more than what is visible on phones. */
  follow(tall: number) {
    const { you, people } = this.cast
    const y = 1 - (1 - this.pointer.y) * window.innerHeight / tall
    this.ray.setFromCamera(this.aim.set(this.pointer.x, y), this.camera)
    if (!this.ray.ray.intersectPlane(this.ground, this.hit)) return
    const deep = people.portrait ? 11 : 7
    you.goalX = clamp(this.hit.x, -FLOOR * .95, FLOOR * .95)
    you.goalZ = clamp(this.hit.z, -deep, deep)
  }

  /** Returns whether you are still walking. */
  step(dt: number) {
    const { you, still } = this.cast
    const dx = you.goalX - you.x
    const dz = you.goalZ - you.z
    const distance = Math.hypot(dx, dz)
    if (still) {
      you.x = you.goalX
      you.z = you.goalZ
      return distance > 0
    }
    const speed = distance > .01 ? Math.min(distance * 5, 13) / distance : 0
    const steer = Math.min(1, dt * 9)
    you.vx = mix(you.vx, dx * speed, steer)
    you.vz = mix(you.vz, dz * speed, steer)
    you.x += you.vx * dt
    you.z += you.vz * dt
    you.walk += dt * distance * 4
    return distance > .01 || Math.hypot(you.vx, you.vz) > .01
  }
}
