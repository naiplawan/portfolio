import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry,
  Float32BufferAttribute, Group, LatheGeometry, Material, Mesh, MeshBasicMaterial,
  MeshPhongMaterial, type Object3D, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Point = [number, number, number]
type Finish = Material | string
export const halfPi = Math.PI / 2
export const tau = Math.PI * 2

export const ink = '#182629'
export const black = '#102329'
export const ivory = '#fff4d7'
export const porcelain = '#f5fff9'
export const jade = '#008459'
export const mint = '#53e896'
export const brass = '#ffad38'
export const steel = '#91b6b0'

/** Each group is one independently moving part of the diorama. Y is up, +Z is the front. */
export function part(parent: Group, at: Point = [0, 0, 0], yaw = 0) {
  const node = new Group()
  node.position.set(...at)
  node.rotation.y = yaw
  parent.add(node)
  return node
}

const matte = () => new MeshPhongMaterial({ vertexColors: true, shininess: 5, specular: 0x454545 })
const up = new Vector3(0, 1, 0)

/** Geometry and materials are local to one viewer and disposed on unmount. */
export class Workshop {
  private clay = matte()
  private enamel = new MeshPhongMaterial({ vertexColors: true, shininess: 40, specular: 0x4b4f42 })
  private shadow?: MeshBasicMaterial

  lamp(color: string, intensity = 1) {
    return new MeshBasicMaterial({ color: new Color(color).multiplyScalar(intensity) })
  }

  private mesh(parent: Group, geometry: BufferGeometry, at: Point, finish: Finish, glossy = false) {
    let material
    if (typeof finish === 'string') {
      material = glossy ? this.enamel : this.clay
      const shade = new Color(finish)
      const colors = new Float32Array(geometry.getAttribute('position').count * 3)
      for (let i = 0; i < colors.length; i += 3) shade.toArray(colors, i)
      geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    } else material = finish
    const mesh = new Mesh(geometry, material)
    mesh.position.set(...at)
    mesh.receiveShadow = mesh.castShadow = !material.transparent && !(material instanceof MeshBasicMaterial)
    parent.add(mesh)
    return mesh
  }

  block(parent: Group, p: Point, size: Point, finish: Finish, bevel = 0.03, glossy = false) {
    const geometry = bevel >= 0.02
      ? new RoundedBoxGeometry(...size, bevel > 0.09 ? 2 : 1, bevel)
      : new BoxGeometry(...size)
    return this.mesh(parent, geometry, p, finish, glossy)
  }

  ball(parent: Group, p: Point, radius: number, finish: Finish) {
    return this.mesh(parent, new SphereGeometry(radius, 12, 8), p, finish, true)
  }

  cylinder(parent: Group, p: Point, radius: number, height: number, finish: Finish, foot = radius) {
    return this.mesh(parent, new CylinderGeometry(radius, foot, height, radius < 0.1 ? 10 : radius < 0.3 ? 18 : 32), p, finish, true)
  }

  ring(parent: Group, p: Point, radius: number, tube: number, finish: Finish) {
    const ring = this.mesh(parent, new TorusGeometry(radius, tube, 6, 28), p, finish, true)
    ring.rotation.x = halfPi
    return ring
  }

  vessel(parent: Group, points: [number, number][], finish: Finish) {
    const shape = new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 32)
    return this.mesh(parent, shape, [0, 0, 0], finish, true)
  }

  rod(parent: Group, start: Point, end: Point, radius: number, finish: Finish) {
    const from = new Vector3(...start)
    const vector = new Vector3(...end).sub(from)
    const center = from.addScaledVector(vector, 0.5)
    const rod = this.cylinder(parent, center.toArray(), radius, vector.length(), finish)
    rod.quaternion.setFromUnitVectors(up, vector.normalize())
    return rod
  }

  path(parent: Group, points: Point[], thickness: number, finish: Finish) {
    const spline = new CatmullRomCurve3(points.map(p => new Vector3(...p)))
    const geometry = new TubeGeometry(spline, Math.max(14, points.length * 2), thickness, 6)
    return this.mesh(parent, geometry, [0, 0, 0], finish, true)
  }

  /** Small, soft contact shadows keep objects grounded from every viewing angle. */
  contact(parent: Group, p: Point, width: number, depth: number, opacity = 0.42) {
    if (!this.shadow) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 128
      const ctx = canvas.getContext('2d')!
      const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      gradient.addColorStop(0, '#fff')
      gradient.addColorStop(0.46, '#ffffff99')
      gradient.addColorStop(1, '#ffffff00')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 128, 128)
      this.shadow = new MeshBasicMaterial({
        color: '#06211c', map: new CanvasTexture(canvas), transparent: true, depthWrite: false, vertexColors: true,
      })
    }
    const geometry = new PlaneGeometry(width, depth)
    const tint = Array(4).fill([1, 1, 1, opacity]).flat()
    geometry.setAttribute('color', new Float32BufferAttribute(tint, 4))
    const plane = this.mesh(parent, geometry, p, this.shadow)
    plane.rotation.x = -halfPi
    return plane
  }
}

/** Bake rigid pieces of a part into one draw per finish. Animated subgroups stay independent. */
export function batch(root: Group, moving: Object3D[]) {
  const joints = new Set([root, ...moving])
  root.updateMatrixWorld(true)
  for (const joint of joints) {
    if (!(joint instanceof Group)) continue
    const byFinish = new Map<Material, Mesh<BufferGeometry, Material>[]>()
    function collect(parent: Group) {
      for (const child of parent.children) {
        if (joints.has(child)) continue
        if (child instanceof Group) collect(child)
        if (!(child instanceof Mesh)) continue
        const list = byFinish.get(child.material) ?? []
        list.push(child)
        byFinish.set(child.material, list)
      }
    }
    collect(joint)
    const toLocal = joint.matrixWorld.clone().invert()
    for (const [material, pieces] of byFinish) {
      if (pieces.length < 2) continue
      const geometries = pieces.map(piece => {
        const local = piece.matrixWorld.clone().premultiply(toLocal)
        const geometry = piece.geometry.applyMatrix4(local)
        piece.removeFromParent()
        return geometry.index ? geometry.toNonIndexed() : geometry
      })
      const merged = new Mesh(mergeGeometries(geometries), material)
      merged.castShadow = merged.receiveShadow = pieces[0].castShadow
      joint.add(merged)
    }
  }
}

export function disposeModel(root: Group) {
  const finishes = new Set<Material>()
  root.traverse(child => {
    if (child instanceof Mesh) {
      child.geometry.dispose()
      finishes.add(child.material)
    }
  })
  for (const material of finishes) {
    if (material instanceof MeshBasicMaterial) material.map?.dispose()
    material.dispose()
  }
}
