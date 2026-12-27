import {
  CapsuleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Fog, Group, HemisphereLight, InstancedMesh, LatheGeometry,
  Mesh, MeshStandardMaterial, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Scene, Shape,
  SpotLight, Vector2, WebGLRenderer, type BufferGeometry, type IUniform,
} from 'three'
import { YOU_COLOR } from './config'
import { FIELD_OF_VIEW } from './director'
import { FRONT_GLSL, type Front } from './front'
import type { People } from './people'

const PERSON = [[.2, 0], [.21, .04], [.18, .34], [.075, .65], [.13, .72], [.15, .81], [.11, .93], [0, .98]] as const
const PLUG_BODY = [[0, 0], [.66, 0], [.76, .08], [.78, .3], [.74, .9], [.52, 1.5], [.3, 1.85], [.26, 2.3], [0, 2.32]] as const

const turned = (profile: readonly (readonly [number, number])[], segments: number) =>
  new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), segments)

interface Paint { from: Color; to: Color }

function buildPlug() {
  const plug = new Group()
  const body = new Group()
  const white = new MeshStandardMaterial({ color: '#f6f5f2', roughness: .42 })
  const steel = new MeshStandardMaterial({ color: '#8d9099', roughness: .35, metalness: .25 })
  const hole = new MeshStandardMaterial({ color: '#15130f', roughness: 1 })
  const add = (group: Group, geometry: BufferGeometry, material: MeshStandardMaterial, x: number, z: number, tilt = 0) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, 1.24, z)
    mesh.rotation.z = tilt
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const half = 1.15
  const round = .42
  const outline = new Shape()
  outline.moveTo(-half + round, -half)
  outline.lineTo(half - round, -half)
  outline.quadraticCurveTo(half, -half, half, -half + round)
  outline.lineTo(half, half - round)
  outline.quadraticCurveTo(half, half, half - round, half)
  outline.lineTo(-half + round, half)
  outline.quadraticCurveTo(-half, half, -half, half - round)
  outline.lineTo(-half, -half + round)
  outline.quadraticCurveTo(-half, -half, -half + round, -half)
  const plate = new ExtrudeGeometry(outline, { depth: .55, bevelEnabled: true, bevelSize: .09, bevelThickness: .09, bevelSegments: 5, curveSegments: 12 })
  add(plug, plate, white, -.75, 0).rotation.y = Math.PI / 2
  for (const z of [-.34, .34]) {
    add(plug, new CylinderGeometry(.15, .15, .02, 24), hole, -.1, z, Math.PI / 2)
    add(body, new CapsuleGeometry(.09, .85, 6, 16), steel, -.35, z, Math.PI / 2)
  }
  add(body, turned(PLUG_BODY, 40), white, .02, 0, -Math.PI / 2)
  plug.add(body)
  return { plug, body }
}

/** Everything that is drawn: one floor, one lamp, a crowd, a plug, and you. */
export class World {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, .1, 400)
  readonly fog = new Fog('#000', 30, 75)
  readonly background = new Color('#000')
  readonly sky = new HemisphereLight('#ffffff', '#8890a0', .9)
  readonly lamp = new SpotLight('#fff3e2', 3, 0, .62, .75, 0)
  readonly you: Mesh
  readonly strings: Mesh[] = []
  readonly plug: Group
  readonly plugBody: Group
  readonly crowd: InstancedMesh
  readonly floorPaint: Paint = { from: new Color(), to: new Color() }
  readonly crowdPaint: Paint = { from: new Color(), to: new Color() }

  private readonly shared: Record<string, IUniform> = {
    uProgress: { value: 0 }, uMode: { value: 0 }, uFar: { value: 1 }, uBars: { value: 10 },
    uOrigin: { value: new Vector2() }, uReach: { value: new Vector2() },
    uRings: { value: Array.from({ length: 6 }, () => new Vector2()) },
  }

  constructor(canvas: HTMLCanvasElement, people: People, light: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFSoftShadowMap
    this.renderer.toneMapping = NeutralToneMapping
    this.scene.fog = this.fog
    this.scene.background = this.background

    const floor = new Mesh(new PlaneGeometry(600, 600), this.painted(new MeshStandardMaterial({ roughness: .95 }), this.floorPaint, false))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true

    this.lamp.castShadow = true
    this.lamp.shadow.mapSize.setScalar(light ? 1024 : 1536)
    this.lamp.shadow.camera.near = 4
    this.lamp.shadow.camera.far = 70
    this.lamp.shadow.bias = -.0006
    this.lamp.shadow.normalBias = .02
    this.lamp.shadow.radius = 3

    const { plug, body } = buildPlug()
    this.plug = plug
    this.plugBody = body

    const red = new MeshStandardMaterial({ color: YOU_COLOR, roughness: .5 })
    this.you = new Mesh(turned(PERSON, 24), red)
    this.you.castShadow = true
    const string = new CylinderGeometry(.028, .028, 1, 6)
    string.rotateX(Math.PI / 2)
    for (let i = 0; i < 6; i++) {
      const mesh = new Mesh(string, red)
      mesh.castShadow = true
      this.strings.push(mesh)
    }

    this.crowd = new InstancedMesh(turned(PERSON, 8), this.painted(new MeshStandardMaterial({ roughness: .6 }), this.crowdPaint, true), people.count)
    this.crowd.castShadow = this.crowd.receiveShadow = true
    this.crowd.frustumCulled = false
    const shade = new Color()
    for (let i = 0; i < people.count; i++) this.crowd.setColorAt(i, shade.setScalar(.78 + .44 * people.luck2[i]))

    this.scene.add(floor, this.sky, this.lamp, this.lamp.target, plug, this.you, this.crowd, ...this.strings)
  }

  /** Let a material take its colour from the front. People change colour whole, not halfway up. */
  private painted(material: MeshStandardMaterial, paint: Paint, people: boolean) {
    material.customProgramCacheKey = () => people ? 'crowd' : 'floor'
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.shared, { uFrom: { value: paint.from }, uTo: { value: paint.to } })
      const position = people ? 'instanceMatrix[3].xz' : '(modelMatrix * vec4(transformed, 1.)).xz'
      shader.vertexShader = `varying vec2 vFloor;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvFloor = ${position};`)}`
      shader.fragmentShader = FRONT_GLSL + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(uFrom, uTo, frontAt(vFloor));')
    }
    return material
  }

  follow(front: Front) {
    const { shared } = this
    shared.uProgress.value = front.progress
    shared.uMode.value = front.mode
    shared.uFar.value = front.far
    shared.uBars.value = front.bars
    ;(shared.uOrigin.value as Vector2).set(front.originX, front.originZ)
    ;(shared.uReach.value as Vector2).set(front.reachX, front.reachZ)
    const rings = shared.uRings.value as Vector2[]
    front.rings.forEach(([x, z], i) => rings[i].set(x, z))
  }

  resize(width: number, height: number, sharpness: number) {
    this.renderer.setPixelRatio(sharpness)
    this.renderer.setSize(width, height, false)
  }

  render() {
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.scene.traverse(object => {
      if (!(object instanceof Mesh)) return
      const { geometry, material } = object as Mesh<BufferGeometry, MeshStandardMaterial>
      geometry.dispose()
      material.dispose()
    })
    this.crowd.dispose()
    this.renderer.dispose()
  }
}
