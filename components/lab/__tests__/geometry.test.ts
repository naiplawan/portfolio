import { Box3, Group, Mesh, MeshBasicMaterial, Texture } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { expect, it, vi } from 'vitest'
import { batch, disposeModel, part, Workshop } from '../geometry'

it('skips texture coordinates only for the solid workshop finishes', () => {
  const root = new Group()
  const kit = new Workshop()
  const textured = new MeshBasicMaterial({ map: new Texture() })
  const clay = kit.block(root, [0, 0, 0], [1, 1, 1], '#fff')
  const enamel = kit.ball(root, [1, 0, 0], 0.5, '#888')
  const printed = kit.block(root, [2, 0, 0], [1, 1, 1], textured)
  for (const mesh of [clay, enamel]) {
    expect(mesh.geometry.hasAttribute('color')).toBe(true)
    expect(mesh.geometry.hasAttribute('uv')).toBe(false)
  }
  expect(printed.geometry.hasAttribute('uv')).toBe(true)
  disposeModel(root)
})

it.each([0.02, 0.09, 0.15, 0.8])('shares solid block vertices at bevel %d without changing the surface', bevel => {
  const root = new Group()
  const size: [number, number, number] = [1, 0.5, 1.2]
  const expected = new RoundedBoxGeometry(...size, bevel > 0.09 ? 2 : 1, bevel)
  const { geometry } = new Workshop().block(root, [0, 0, 0], size, '#fff', bevel)
  expect(geometry.getAttribute('position').count).toBeLessThan(expected.getAttribute('position').count)
  const expanded = geometry.toNonIndexed()
  for (const key of ['position', 'normal']) {
    expect(expanded.getAttribute(key).array).toEqual(expected.getAttribute(key).array)
  }
  expanded.dispose()
  expected.dispose()
  disposeModel(root)
})

it('retains shared vertices and triangle order when batching different geometry layouts', () => {
  const root = new Group()
  const kit = new Workshop()
  const finish = new MeshBasicMaterial()
  const round = kit.block(root, [0, 0, 0], [1, 1, 1], finish)
  const box = kit.block(root, [1, 0, 0], [1, 1, 1], finish, 0)
  expect(round.geometry.index).toBeNull()
  const count = round.geometry.getAttribute('position').count
  const indices = Array.from(box.geometry.index!.array, index => index + count)
  const vertices = count + box.geometry.getAttribute('position').count
  batch(root, [])
  expect(root.children).toHaveLength(1)
  const { geometry } = root.children[0] as Mesh
  expect(geometry.getAttribute('position').count).toBe(vertices)
  expect(Array.from(geometry.index!.array)).toEqual([...Array.from({ length: count }, (_, i) => i), ...indices])
  disposeModel(root)
})

it('merges rigid pieces into their joint without losing nested transforms or moving meshes', () => {
  const root = new Group()
  const kit = new Workshop()
  const base = part(root, [1, 0, 0], 0.44)
  const head = part(base, [0, 4, 0], 0.2)
  const ear = part(head, [1, 0, 0], 0.45)
  ear.scale.setScalar(0.4)
  const face = kit.block(head, [0, 0, 0], [2, 1, 1], '#ffd58a')
  kit.block(ear, [0.3, 0, 0], [1, 1, 1], '#ffa782', 0)
  const eye = kit.block(head, [0.5, 0, 0.55], [0.12, 0.32, 0.1], '#000000')
  const before = new Box3().setFromObject(root, true)
  batch(root, [head, eye])
  const after = new Box3().setFromObject(root, true)
  expect(after.min.distanceTo(before.min)).toBeLessThan(1e-6)
  expect(after.max.distanceTo(before.max)).toBeLessThan(1e-6)
  expect(head.children.filter(child => child instanceof Mesh)).toHaveLength(2)
  expect(eye.parent).toBe(head)
  expect(face.parent).toBeNull()
  const cleanup = vi.spyOn(eye.material, 'dispose')
  disposeModel(root)
  expect(cleanup).toHaveBeenCalledTimes(1)
})
