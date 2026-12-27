import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { LAST_SCENE, LOOKS, PITCH, SCENE, STORY_LOOKS, STORY_PITCH } from './config'
import { blend, MOVES, STORY_LEAN, take, type Frame, type Shot } from './director'
import type { Front } from './front'
import { clamp, mix, smooth } from './math'
import type { People } from './people'
import type { Script } from './script'
import type { Plug } from './wire'
import type { World } from './world'

/** Values that are animated by hand rather than by the crowd. */
export interface Dials { load: number; story: number; iris: number; power: number; plug: number }
export interface You { x: number; z: number; vx: number; vz: number; goalX: number; goalZ: number; walk: number }
export interface Instant {
  position: number
  /** Scene being left, and how far towards the next one, from 0 to 1. */
  scene: number
  part: number
  home: number
  story: number
  beat: number
  lean: number
  still: boolean
}

export const PLUG_REACH = 2.1
const LAMP_DISTANCE = [-13, 17, -9] as const
const colours = (looks: typeof LOOKS) => looks.map(look => ({ floor: new Color(look.floor), crowd: new Color(look.crowd) }))

/** Turns the state of the crowd into a picture. */
export class Picture {
  private readonly looks = colours(LOOKS)
  private readonly storyLooks = colours(STORY_LOOKS)
  private readonly matrix = new Matrix4()
  private readonly turn = new Quaternion()
  private readonly topple = new Quaternion()
  private readonly lean = new Euler()
  private readonly point = new Vector3()
  private readonly scale = new Vector3()
  private readonly ground = new Color()
  private sway = 0

  constructor(
    private readonly world: World, private readonly people: People, private readonly script: Script,
    private readonly plug: Plug, private readonly dials: Dials, private readonly you: You,
  ) {}

  /** How tall one person is drawn. */
  get personScale() { return this.people.size * 1.05 }

  paint(now: Instant, front: Front) {
    const { dials, world } = this
    const open = smooth(dials.load / .75) * this.iris(now)
    const from = dials.story > 0 ? this.looks[now.home] : this.looks[now.scene]
    const to = dials.story > 0 ? this.storyLooks[now.story] : this.looks[Math.min(now.scene + 1, LAST_SCENE)]
    world.floorPaint.from.copy(from.floor)
    world.floorPaint.to.copy(to.floor)
    world.crowdPaint.from.copy(from.crowd)
    world.crowdPaint.to.copy(to.crowd)
    world.follow(front)

    this.ground.copy(from.floor).lerp(to.floor, smooth(front.progress))
    world.background.copy(this.ground).multiplyScalar(.5 * dials.power * open + .004)
    world.fog.color.copy(world.background)
    world.sky.intensity = mix(.012, 1.25, dials.power * open * open)
    world.lamp.intensity = 3.1 * dials.power * mix(.55, 1, open)
    const wide = this.people.portrait || this.people.count < 2000 ? 1 : .72
    world.lamp.angle = mix(.075, wide, open)
    world.lamp.penumbra = mix(.6, .8, open)
    const x = mix(this.you.x, 0, open)
    const z = mix(this.you.z, 0, open)
    const reach = this.people.portrait ? 1.25 : 1
    world.lamp.position.set(x + LAMP_DISTANCE[0] + now.lean * 2.5, LAMP_DISTANCE[1] * reach, z + LAMP_DISTANCE[2])
    world.lamp.target.position.set(x, 0, z)
  }

  private iris({ scene, part, still }: Instant) {
    const blackout = scene === SCENE.log && !still ? smooth((Math.abs(part - .5) - .06) / .4) : 1
    return Math.min(this.dials.iris, blackout)
  }

  placePeople() {
    const { people, world, matrix, turn, topple, lean, point, scale } = this
    const size = this.personScale
    for (let i = 0; i < people.count; i++) {
      const vx = people.vx[i]
      const vz = people.vz[i]
      const stride = Math.min(1, Math.hypot(vx, vz) * .8)
      const down = people.fall[i]
      const hop = people.hop[i] > 0 ? Math.sin(people.hop[i] * Math.PI) * .8 : 0
      const lift = Math.abs(Math.sin(people.walk[i])) * .09 * stride + hop
      lean.set(clamp(vz * .045, -.35, .35), 0, clamp(-vx * .045, -.35, .35) + Math.sin(people.walk[i]) * .1 * stride)
      turn.setFromEuler(lean)
      if (down > 0) {
        const angle = people.luck[i] * Math.PI * 2
        if (people.domino[i]) point.set(0, 0, -1)
        else point.set(Math.cos(angle), 0, Math.sin(angle))
        turn.premultiply(topple.setFromAxisAngle(point, down * 1.5))
      }
      point.set(people.x[i], (lift + down * .12) * size, people.z[i])
      matrix.compose(point, turn, scale.set(size, size * (.88 + people.luck2[i] * .24), size))
      world.crowd.setMatrixAt(i, matrix)
    }
    world.crowd.instanceMatrix.needsUpdate = true
  }

  placeThings(now: Instant) {
    const { world, you, dials, plug, script } = this
    const size = this.personScale
    const pace = Math.min(1, Math.hypot(you.vx, you.vz))
    world.you.position.set(you.x, Math.abs(Math.sin(you.walk)) * .05 * pace, you.z)
    world.you.scale.setScalar(size * 1.5)
    world.you.rotation.set(clamp(you.vz * .05, -.3, .3), 0, clamp(-you.vx * .05, -.3, .3))

    const landed = smooth((.7 - Math.abs(now.position - SCENE.log)) / .55) * (1 - smooth(dials.story * 1.6))
    world.plug.visible = landed > .001
    world.plug.scale.setScalar(plug.scale)
    world.plug.position.set(plug.x, (1 - landed) * 16, plug.z)
    world.plugBody.position.x = dials.plug * PLUG_REACH

    const web = smooth((.3 - Math.abs(now.position - SCENE.facts)) / .25) * dials.power * (1 - smooth(dials.story * 2)) * dials.iris
    world.strings.forEach((string, i) => {
      string.visible = web > .01
      if (!string.visible) return
      const [x, z] = script.rings[i]
      const dx = x - you.x
      const dz = z - you.z
      const distance = Math.hypot(dx, dz) || 1
      const length = Math.max(distance - script.ringInside, .05) * web
      string.position.set(you.x + dx / distance * length / 2, size * .75, you.z + dz / distance * length / 2)
      string.lookAt(x, size * .75, z)
      string.scale.set(1, 1, length)
    })
  }

  shoot(now: Instant, front: Front, frames: readonly Frame[], storyFrame: Frame, width: number, height: number) {
    const { dials, you, people, world } = this
    const eased = smooth(now.part)
    const next = Math.min(now.scene + 1, LAST_SCENE)
    const telling = smooth(dials.story)
    const shot: Shot = { ...blend(frames[now.scene], frames[next], eased), x: 0, y: 0, z: 0, pitch: mix(PITCH[now.scene], PITCH[next], eased), yaw: 0, roll: 0 }
    const bump = now.still ? 0 : Math.pow(Math.sin(Math.PI * now.part), 2)
    if (bump > 0) MOVES[now.scene](shot, { bump, originX: front.originX, originZ: front.originZ, edge: front.edge, youX: you.x, youZ: you.z })
    if (telling > 0) {
      this.sway = mix(this.sway, now.beat % 2 ? -STORY_LEAN : STORY_LEAN, now.still ? 1 : .025)
      Object.assign(shot, blend(shot, storyFrame, telling))
      shot.pitch = mix(shot.pitch, STORY_PITCH, telling)
      shot.yaw += this.sway * telling
    }
    if (dials.load < 1) {
      const pull = smooth((dials.load - .3) / .66)
      shot.x = mix(people.dot[0], shot.x, pull)
      shot.z = mix(people.dot[1], shot.z, pull)
      shot.y = mix(.42, 0, pull)
      shot.pitch = mix(9, shot.pitch, pull)
      shot.yaw = mix(-.35, shot.yaw, pull)
      shot.distance = mix(5.2, shot.distance, pull * pull)
      shot.offsetX *= pull
      shot.offsetY *= pull
    }
    shot.yaw += now.lean * .025
    world.fog.near = shot.distance + 18
    world.fog.far = shot.distance * 1.4 + 64
    take(world.camera, shot, width, height)
  }

  /** Where a spot on the floor is on screen, in pixels. */
  locate(x: number, y: number, z: number, width: number, height: number) {
    this.point.set(x, y, z).project(this.world.camera)
    return { x: (this.point.x * .5 + .5) * width, y: (.5 - this.point.y * .5) * height }
  }
}
