import { Box3, Group, Mesh } from 'three'
import { expect, it, vi } from 'vitest'
import { batch, disposeModel, part, Workshop } from '../geometry'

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
