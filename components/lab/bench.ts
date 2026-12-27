import { Color, DoubleSide, MeshPhongMaterial, type Group } from 'three'
import { black, brass, ink, ivory, jade, mint, part, porcelain, steel, tau, type Point, type Workshop } from './geometry'

/** A bead-and-rod DNA display over a lit microscope stage. */
function helix(w: Workshop, studio: Group) {
  const stage = part(studio, [0, 0, -0.433])
  w.contact(stage, [0, 0.009, 0], 2.854, 2.926, 0.68)
  w.cylinder(stage, [0, 0.151, 0], 0.91, 0.28, ink)
  w.cylinder(stage, [0, 0.347, 0], 0.842, 0.136, jade, 0.91)
  w.cylinder(stage, [0, 0.487, 0], 0.734, 0.165, black)
  w.cylinder(stage, [0, 0.578, 0], 0.657, 0.063, w.lamp('#8bffc2'))
  w.ring(stage, [0, 0.342, 0], 0.85, 0.042, w.lamp('#6bffb3'))
  w.ring(stage, [0, 0.555, 0], 0.716, 0.034, steel)
  const molecule = part(stage, [0, 0.825, 0])
  const rails: Point[][] = [[], []]
  const n = 15
  for (let i = 0; i < n; i++) {
    const angle = (i / (n - 1)) * tau * 1.45 - 0.065
    const x = Math.cos(angle) * 0.58
    const z = Math.sin(angle) * 0.58
    const y = 0.239 * i
    const left: Point = [x, y, z]
    const right: Point = [-x, y, -z]
    rails[0].push(left)
    rails[1].push(right)
    w.ball(molecule, left, 0.129, '#00a974')
    w.ball(molecule, right, 0.129, '#53e38f')
    w.rod(molecule, left, [0, y, 0], 0.055, i % 2 ? '#efd893' : porcelain)
    w.rod(molecule, right, [0, y, 0], 0.055, i % 2 ? ivory : brass)
  }
  w.path(molecule, rails[0], 0.082, '#006140')
  w.path(molecule, rails[1], 0.082, jade)
  return molecule
}

function rack(w: Workshop, studio: Group) {
  const holder = part(studio, [0.062, 0, 1.227], 0.056)
  w.contact(holder, [0, 0.008, 0], 2.653, 1.119)
  w.block(holder, [0, 0.096, 0], [1.923, 0.17, 0.609], '#bd7641')
  for (const side of [-1, 1]) w.block(holder, [side * 0.891, 0.456, 0], [0.131, 0.69, 0.604], '#d48646')
  w.block(holder, [0, 0.698, 0], [1.945, 0.144, 0.661], '#f6b872')
  const glass = new MeshPhongMaterial({
    color: new Color('#c5fff9'), transparent: true, opacity: 0.27, shininess: 91, depthWrite: false, side: DoubleSide,
  })
  for (const [i, color] of ['#038d70', '#ffb532', '#09afb6', '#87d335'].entries()) {
    const tube = part(holder, [-0.631 + i * 0.42, 0.187, 0])
    w.cylinder(tube, [0, 0.574, 0], 0.145, 1.101, glass)
    w.ring(tube, [0, 1.124, 0], 0.147, 0.03, '#ddf7f1')
    w.cylinder(tube, [0, 1.148, 0], 0.132, 0.156, '#af6c3d')
    w.cylinder(tube, [0, 1.205, 0], 0.136, 0.063, '#e59952')
    const h = [0.81, 0.922, 0.62, 0.706][i]
    w.cylinder(tube, [0, h * 0.5, 0], 0.134, h, color)
    w.rod(tube, [-0.073, 0.655, 0.127], [-0.073, 1.045, 0.127], 0.015, porcelain)
    w.rod(tube, [-0.073, 0.072, 0.127], [-0.073, 0.414, 0.127], 0.015, porcelain)
  }
}

export function succulent(w: Workshop, studio: Group) {
  const pot = part(studio, [0.704, 2.295, 0.319])
  pot.scale.setScalar(0.715)
  w.contact(pot, [0, 0.01, 0], 1.124, 1.124, 0.61)
  w.cylinder(pot, [0, 0.363, 0], 0.355, 0.716, '#d27543', 0.238)
  w.cylinder(pot, [0, 0.679, 0], 0.388, 0.167, '#f2a363')
  w.cylinder(pot, [0, 0.759, 0], 0.334, 0.04, '#453127')
  for (let i = 0; i < 10; i++) {
    const a = i * 2.392
    const t = i / 10
    const leaf = part(pot, [0, 0.747, 0], a)
    leaf.rotation.order = 'YXZ'
    leaf.rotation.x = 1.26 - t * 1.19
    w.ball(leaf, [0, 0.27, 0], 0.16, i % 2 ? '#87d657' : jade).scale.set(0.88, 2.87, 0.45)
  }
}

export function bench(w: Workshop, studio: Group) {
  const base = part(studio)
  w.block(base, [0, -0.496, 0], [7.56, 0.459, 4.201], black, 0.183)
  w.block(base, [0, -0.365, 0], [7.804, 0.242, 4.442], '#217b63', 0.099, true)
  w.block(base, [0, -0.247, 0], [7.791, 0.071, 4.431], w.lamp(mint), 0.029)
  w.block(base, [0, -0.145, 0], [7.922, 0.241, 4.531], '#236250', 0.092)
  w.block(base, [0, -0.053, 0], [7.879, 0.107, 4.487], '#98c7a9', 0.052)
  for (let i = -4; i <= 4; i++) {
    w.block(base, [i * 0.875, 0.0007, 0], [0.021, 0.002, 4.366], '#719e89', 0)
  }
  for (let i = -2; i <= 2; i++) {
    w.block(base, [0, 0.0008, i * 0.875], [7.75, 0.002, 0.022], '#719e89', 0)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      w.block(base, [side * 3.957, -0.148, -0.8 + i * 0.202], [0.021, 0.117, 0.095], black, 0)
    }
    for (const end of [-1, 1]) {
      w.cylinder(base, [side * 3.649, 0.014, end * 1.959], 0.077, 0.031, jade)
      w.block(base, [side * 3.649, 0.033, end * 1.959], [0.102, 0.009, 0.021], steel, 0)
    }
  }
  for (let i = 0; i < 4; i++) {
    w.block(base, [-3.358 + i * 0.185, -0.134, 2.267], [0.089, 0.145, 0.012], brass, 0).rotation.z = -0.483
    w.block(base, [2.575 + i * 0.192, -0.134, 2.267], [0.107, 0.061, 0.014], i > 1 ? mint : ink, 0)
  }
  const biology = part(studio, [-2.681, 0, 0])
  rack(w, biology)
  return { base, biology, molecule: helix(w, biology) }
}
