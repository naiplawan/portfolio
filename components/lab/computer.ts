import type { Group } from 'three'
import { succulent } from './bench'
import { black, brass, halfPi, ink, ivory, jade, mint, part, steel, type Workshop } from './geometry'

/** Phosphor terminal with a separate cursor so no textures need repainting. */
function terminal(w: Workshop, screen: Group) {
  const bright = w.lamp('#76ff9e')
  const dim = w.lamp('#32aa79')
  w.block(screen, [0, 0, 0], [1.963, 1.458, 0.221], '#47594d', 0.106)
  w.block(screen, [0, 0, 0.052], [1.848, 1.354, 0.199], '#093c35', 0.095, true)
  w.block(screen, [0, 0, 0.064], [1.826, 1.32, 0.2], w.lamp('#0c352f'), 0.099)
  for (const s of [-1, 1]) {
    const chevron = w.block(screen, [-0.274, s * 0.116, 0.174], [0.43, 0.107, 0.016], bright, 0)
    chevron.rotation.z = -s * 0.714
  }
  const blink = part(screen, [0.252, -0.235, 0.174])
  w.block(blink, [0, 0, 0], [0.427, 0.097, 0.019], bright, 0)
  for (let i = 0; i < 3; i++) {
    w.block(screen, [-0.736 + i * 0.105, 0.502, 0.17], [0.062, 0.062, 0.009], i === 0 ? brass : dim, 0)
  }
  w.block(screen, [0.595, 0.507, 0.17], [0.318, 0.026, 0.012], dim, 0)
  w.block(screen, [-0.563, -0.507, 0.17], [0.416, 0.023, 0.012], dim, 0)
  return blink
}

export function computer(w: Workshop, studio: Group) {
  const desk = part(studio, [2.356, 0, 0.037], -0.067)
  const stone = '#d7d6b8'
  const plastic = '#edebcc'
  const dark = '#124d42'
  w.contact(desk, [0, 0.008, 0], 3.182, 4.066, 0.65)
  // Workbench with a pair of storage drawers, recessed pulls and one brass latch.
  w.block(desk, [0, 0.514, 0], [2.065, 1.016, 2.683], dark, 0.084)
  for (const y of [0.31, 0.766]) {
    w.block(desk, [0, y, 1.354], [1.904, 0.402, 0.081], '#1e8068', 0.027)
    w.block(desk, [-0.014, y + 0.023, 1.413], [0.612, 0.096, 0.103], black, 0.031)
    w.block(desk, [-0.014, y + 0.023, 1.469], [0.445, 0.044, 0.023], steel, 0.011)
  }
  w.block(desk, [0.742, 0.77, 1.412], [0.183, 0.092, 0.066], brass)
  w.block(desk, [0, 1.078, 0], [2.602, 0.188, 3.124], '#efc289', 0.058)
  w.block(desk, [0, 1.165, 0], [2.613, 0.094, 3.124], ivory, 0.045)
  const crt = part(desk, [0, 1.215, -0.575])
  w.contact(crt, [0, 0.006, 0], 2.501, 1.981, 0.683)
  w.block(crt, [0, 0.073, 0], [1.837, 0.127, 1.29], ink)
  w.block(crt, [0, 0.229, 0], [2.079, 0.26, 1.444], stone, 0.062)
  w.block(crt, [0, 1.277, -0.254], [2.013, 1.699, 1.18], '#c0c3a4', 0.162)
  w.block(crt, [0, 1.289, 0.17], [2.249, 1.959, 0.68], stone, 0.121)
  w.block(crt, [0, 1.289, 0.401], [2.303, 2.023, 0.569], plastic, 0.127)
  w.block(crt, [0, 1.289, 0.664], [2.318, 2.031, 0.313], ivory, 0.117)
  for (let i = 0; i < 8; i++) {
    w.block(crt, [-0.668 + i * 0.186, 2.27, -0.014], [0.078, 0.021, 0.257], dark, 0)
    w.block(crt, [-0.672 + i * 0.188, 1.372, -0.851], [0.064, 0.665, 0.017], ink, 0)
  }
  w.block(crt, [0, 0.747, -0.851], [0.826, 0.28, 0.02], ivory, 0)
  w.block(crt, [0, 0.747, -0.871], [0.52, 0.064, 0.02], '#9fae9d', 0)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      w.block(crt, [s * 1.01, 1.934 - i * 0.117, -0.433], [0.012, 0.047, 0.38], ink, 0)
    }
  }
  succulent(w, crt)
  const blink = terminal(w, part(crt, [0, 1.403, 0.816]))
  // Bright panel indicators and floppy drive.
  w.block(crt, [-0.729, 0.534, 0.835], [0.4, 0.107, 0.042], ink)
  w.block(crt, [-0.802, 0.534, 0.861], [0.136, 0.04, 0.022], w.lamp(mint), 0.008)
  w.block(crt, [0.271, 0.546, 0.825], [0.744, 0.072, 0.024], '#776b55')
  w.block(crt, [0.836, 0.546, 0.847], [0.188, 0.155, 0.106], '#ff8d39', 0.026)
  w.path(desk, [[0.691, 1.531, -1.222], [1.262, 1.245, -1.274], [1.446, 0.515, -0.8], [1.12, 0.365, -0.5], [0.96, 0.635, -0.368]], 0.049, ink)

  const keys = part(desk, [-0.232, 1.251, 1.024])
  w.contact(keys, [0, -0.034, 0], 2.377, 1.035)
  w.block(keys, [0, 0.048, 0], [1.787, 0.141, 0.818], stone, 0.048)
  w.block(keys, [0, 0.111, 0], [1.657, 0.023, 0.721], '#608579')
  for (let row = 0; row < 4; row++) {
    for (let key = 0; key < 10; key++) {
      if (row === 3 && key > 2 && key < 7) continue
      const color = (!key && !row) ? brass : key === 9 || row === 3 ? jade : ivory
      w.block(keys, [-0.72 + key * 0.16, 0.16, -0.268 + row * 0.179], [0.146, 0.106, 0.147], color, 0.019)
    }
  }
  w.block(keys, [0, 0.16, 0.269], [0.62, 0.106, 0.147], ivory, 0.016)
  w.path(desk, [[0.936, 1.295, 0.938], [1.102, 1.243, 0.531], [1.061, 1.249, 0.112], [0.895, 1.264, -0.016]], 0.021, ink)
  w.contact(desk, [0.923, 1.221, 1.062], 0.612, 0.872)
  w.ball(desk, [0.926, 1.227, 1.054], 0.218, dark).scale.set(0.81, 0.8, 1.12)
  w.block(desk, [0.926, 1.399, 1.004], [0.058, 0.021, 0.125], mint)
  const dial = w.cylinder(desk, [1.047, 0.52, 0.57], 0.135, 0.049, brass)
  dial.rotation.z = halfPi
  return { desk, cursor: blink }
}
