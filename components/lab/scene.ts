import {
  DirectionalLight, Group, HemisphereLight, OrthographicCamera, PCFShadowMap, PointLight, NeutralToneMapping,
  Raycaster, Scene, Vector2, WebGLRenderer,
} from 'three'
import { batch, disposeModel, Workshop } from './geometry'
import { computer } from './computer'
import { scientist } from './scientist'
import { bench } from './bench'
import type { Shot } from './shots'

export function createLab(canvas: HTMLCanvasElement, context?: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.028
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  const world = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 64)
  const root = new Group()
  world.add(root)
  const kit = new Workshop()
  const { base, biology, molecule } = bench(kit, root)
  const { body, head, eyes, bubbles, arm, heart } = scientist(kit, root)
  const { desk, cursor } = computer(kit, root)
  batch(root, [base, biology, desk, body, head, eyes, arm, heart, molecule, cursor, ...bubbles])

  // The little moving lights and the helix must not leave shadows frozen on the tiles.
  for (const item of [molecule, eyes, heart, ...bubbles]) {
    item.traverse(mesh => { mesh.castShadow = false })
  }

  const sky = new HemisphereLight(0xf4fffc, 0xacbbbb, 1.385)
  const key = new DirectionalLight(0xffe8d3, 2.487)
  key.position.set(-6, 10, 6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 2, far: 26 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.radius = 6
  key.shadow.bias = -0.00028
  key.shadow.normalBias = 0.019
  const rim = new DirectionalLight(0xceffff, 1.912)
  rim.position.set(5, 5, -6)
  const display = new PointLight(0x58ffa9, 1.15, 3.8)
  display.position.set(2.079, 2.696, 0.823)
  const beacon = new PointLight(0x38ffba, 1.026, 3.71)
  beacon.position.set(-2.681, 1.269, -0.433)
  const fill = new DirectionalLight(0xffe6de, 0.481)
  fill.position.set(3, 4, 9)
  world.add(sky, key, rim, display, beacon, fill)

  let aspect = 1
  function resize(width: number, height: number, dpr: number) {
    aspect = width / height
    renderer.setSize(Math.round(width * dpr), Math.round(height * dpr), false)
  }

  function theme(dark: boolean) {
    sky.intensity = dark ? 0.798 : 1.385
    key.intensity = dark ? 1.247 : 2.487
    key.color.setHex(dark ? 0xe5eeff : 0xffe8d3)
    rim.intensity = dark ? 2.981 : 1.912
    rim.color.setHex(dark ? 0x75ffd5 : 0xceffff)
    display.intensity = dark ? 3.024 : 1.15
    beacon.intensity = dark ? 2.653 : 1.026
  }

  const left = biology.position.x
  const right = desk.position.x
  let lastDNA = 0
  let lastCode = 0

  // Keep the featured instrument on its plinth as the other pieces fold away.
  function arrange(dna: number, code: number) {
    if (dna === lastDNA && code === lastCode) return
    const focus = dna + code
    const slide = (Math.max(0, focus - 0.29) / 0.71) ** 1.5
    base.scale.set(1 - slide * 0.56, 1, 1 - slide * 0.12)
    // During a direct switch, both instruments share the small platform side by side.
    const spacing = 1.56 * slide
    biology.position.x = left * (1 - slide) - spacing * code
    desk.position.x = right * (1 - slide) + spacing * dna
    beacon.position.x = biology.position.x
    display.position.x = desk.position.x - 0.277
    for (const [object, amount] of [[biology, code], [body, 2 * focus], [desk, dna]] as const) {
      object.visible = amount < 1
      object.scale.setScalar(Math.max(0.001, 1 - amount))
    }
    renderer.shadowMap.needsUpdate = true
    lastDNA = dna
    lastCode = code
  }

  function pick(x: number, y: number) {
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2(x, y), camera)
    const hit = ray.intersectObjects([biology, body, desk])[0]
    if (!hit) return
    let item = hit.object
    while (item.parent && item.parent !== root) item = item.parent
    return item === biology ? 1 : item === desk ? 2 : 0
  }

  function wave(progress: number) {
    // Raise the hand from the shoulder, wave twice, then lower it.
    const amount = Math.sin(Math.min(1, progress * 4, (1 - progress) * 4) * Math.PI * 0.5)
    arm.rotation.x = amount * -1.907
    arm.rotation.z = amount * (-0.354 + 0.294 * Math.sin(progress * Math.PI * 6))
    head.rotation.z = -amount * 0.097
    heart.visible = progress > 0.16 && progress < 0.95
    if (heart.visible) {
      heart.scale.setScalar(Math.min(1, (progress - 0.16) * 8, (0.95 - progress) * 8))
      heart.position.y = 3.058 + progress * 1.327
      heart.quaternion.copy(body.quaternion).invert().multiply(camera.quaternion)
    }
  }

  function draw({ y, yaw, pitch, span, dna, code }: Shot, time: number, greeting = 0) {
    arrange(dna, code)
    // The near corner of the base sweeps down as the camera rises.
    const clearance = Math.max(0, pitch - 0.38) * (5.6 - (dna + code) * 2.5)
    // Side views put the plant or the helix at the back of the stage.
    const side = Math.sin(yaw) ** 4 * (1 - dna - code)
    const target = y + side * 0.26
    const height = (span + clearance + side * 0.135) * Math.max(1, 1.216 / aspect)
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.left = camera.bottom * aspect
    camera.right = camera.top * aspect
    const radius = 17 * Math.cos(pitch)
    camera.position.set(radius * Math.sin(yaw), target + 17 * Math.sin(pitch), radius * Math.cos(yaw))
    camera.lookAt(0, target, 0)
    camera.updateProjectionMatrix()
    wave(greeting)
    molecule.rotation.y = time * 0.49
    head.rotation.y = 0.076 + 0.084 * Math.sin(time * 1.2)
    eyes.scale.y = time % 4.93 > 4.78 ? 0.14 : 1
    cursor.visible = time % 1.217 < 0.94
    bubbles.forEach((bubble, index) => {
      const phase = (time * 0.55 + (index + 1) / 4) % 1
      bubble.position.y = 0.89 + phase * 0.68
      bubble.scale.setScalar(Math.sin(phase * Math.PI) ** 0.5)
    })
    renderer.render(world, camera)
  }

  function dispose() {
    disposeModel(root)
    key.shadow.dispose()
    renderer.dispose()
  }
  return { renderer, resize, theme, draw, pick, dispose }
}
