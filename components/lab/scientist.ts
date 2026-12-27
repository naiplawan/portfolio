import { DoubleSide, MeshPhongMaterial } from 'three'
import type { Group } from 'three'
import { black, brass, ink, ivory, jade, mint, part, porcelain, type Point, type Workshop } from './geometry'

const skin = '#f3ad76'
const shadow = '#d88457'
const hair = '#342729'
const chestnut = '#493335'
const seams = '#bad8ce'

function portrait(w: Workshop, head: Group) {
  w.block(head, [0, 0, 0], [1.95, 1.66, 1.58], skin, 0.21)
  const eyes = part(head, [0, -0.027, 0.825])
  for (const side of [-1, 1]) {
    const x = side * 0.445
    w.block(head, [side * 0.99, -0.12, 0], [0.23, 0.42, 0.36], skin, 0.1)
    w.block(head, [side * 1.087, -0.13, 0.05], [0.04, 0.24, 0.18], shadow, 0.02)
    w.block(head, [side * 0.625, -0.412, 0.794], [0.293, 0.104, 0.025], '#ed8965')
    w.block(head, [x, 0.27, 0.803], [0.3, 0.069, 0.045], hair, 0.016).rotation.z = -side * 0.075
    w.block(head, [x + side * 0.38, 0.02, 0.41], [0.084, 0.09, 0.88], ink, 0.02)
    // Chunky square frames echo the two rectangular eyes on the original 16px sprite.
    for (const s of [-1, 1]) {
      w.block(head, [x, -0.013 + s * 0.255, 0.891], [0.768, 0.082, 0.089], ink, 0.035)
      w.block(head, [x + s * 0.352, -0.013, 0.891], [0.078, 0.553, 0.089], ink, 0.03)
    }
    w.block(eyes, [x - side * 0.04, 0, 0], [0.131, 0.267, 0.084], black, 0.04)
    w.block(eyes, [x - side * 0.04 - 0.025, 0.065, 0.044], [0.052, 0.063, 0.01], porcelain, 0)
  }
  w.block(head, [0, 0.022, 0.88], [0.17, 0.074, 0.086], ink, 0.02)
  w.block(head, [0, -0.235, 0.804], [0.135, 0.119, 0.136], '#ed9861', 0.036)
  w.path(head, [[-0.172, -0.478, 0.797], [0, -0.546, 0.8], [0.172, -0.478, 0.797]], 0.029, hair)

  // Swept fringe, stepped sideburns and a sculpted back for a full turntable view.
  w.block(head, [0, 0.795, -0.044], [2.07, 0.58, 1.77], hair, 0.155)
  w.block(head, [0, 0.206, -0.638], [2.04, 1.46, 0.57], hair, 0.134)
  for (const side of [-1, 1]) {
    w.block(head, [0.948 * side, 0.43, -0.14], [0.221, 0.775, 1.353], hair, 0.06)
    w.block(head, [0.956 * side, 0.172, 0.403], [0.141, 0.65, 0.261], chestnut)
  }
  w.block(head, [-0.14, 1.052, 0.1], [1.56, 0.34, 1.31], chestnut, 0.106)
  w.block(head, [-0.106, 0.883, 0.74], [1.405, 0.433, 0.488], chestnut, 0.079).rotation.z = 0.11
  w.block(head, [-0.69, 0.648, 0.809], [0.53, 0.436, 0.29], hair, 0.062)
  w.block(head, [-0.155, 0.59, 0.85], [0.592, 0.299, 0.233], hair, 0.044).rotation.z = 0.12
  w.block(head, [0.804, 0.68, 0.768], [0.447, 0.51, 0.331], hair, 0.077)
  w.block(head, [-0.311, 1.204, 0.593], [0.737, 0.21, 0.622], '#553839', 0.054).rotation.z = -0.23
  return eyes
}

function flask(w: Workshop, hand: Group) {
  const bottle = part(hand, [0, -0.438, 0.146])
  const glass = new MeshPhongMaterial({
    color: '#d3fffb', shininess: 74, transparent: true, opacity: 0.33,
    side: DoubleSide, depthWrite: false,
  })
  w.vessel(bottle, [[0, 0], [0.288, 0], [0.341, 0.076], [0.133, 0.503], [0.133, 0.815]], glass)
  w.vessel(bottle, [[0, 0.022], [0.273, 0.022], [0.313, 0.08], [0.196, 0.321], [0, 0.321]], '#00c682')
  w.ring(bottle, [0, 0.811, 0], 0.134, 0.039, porcelain)
  w.ring(bottle, [0, 0.068, 0], 0.315, 0.021, '#8afacf')
  w.path(bottle, [[-0.174, 0.129, 0.264], [-0.111, 0.32, 0.175], [-0.084, 0.417, 0.127]], 0.017, porcelain)
  return [-0.06, 0.065, 0].map((x, i) => w.ball(bottle, [x, 0.953 + i * 0.18, 0], 0.06 - i * 0.01, mint))
}

export function scientist(w: Workshop, studio: Group) {
  const body = part(studio, [-0.217, 0, 0.071], 0.197)
  w.contact(body, [0, 0.008, 0.06], 2.556, 1.972, 0.5)
  for (const side of [-1, 1]) {
    const x = 0.341 * side
    const foot = part(body, [x, 0, 0], side * 0.121)
    w.contact(foot, [0, 0.012, 0.1], 1.157, 1.561, 0.712)
    w.block(foot, [0, 0.087, 0.123], [0.525, 0.157, 0.84], ivory, 0.072)
    w.block(foot, [0, 0.211, 0.123], [0.527, 0.239, 0.84], ink, 0.084)
    w.block(foot, [0, 0.258, 0.403], [0.507, 0.164, 0.274], '#31504b', 0.044)
    w.block(body, [x, 0.626, 0], [0.464, 0.846, 0.55], '#235449', 0.056)
  }
  w.block(body, [0, 1.505, 0], [1.32, 1.505, 0.874], porcelain, 0.114)
  w.block(body, [0, 1.73, 0.4], [0.428, 1.034, 0.104], jade, 0.046)
  w.block(body, [0, 2.287, 0], [0.542, 0.353, 0.526], skin, 0.07)
  for (const side of [-1, 1]) {
    w.block(body, [0.317 * side, 1.185, 0.421], [0.615, 0.997, 0.108], '#e2f5ec', 0.047)
    const lapel = w.block(body, [0.211 * side, 1.926, 0.45], [0.224, 0.873, 0.135], porcelain, 0.03)
    lapel.rotation.z = -side * 0.34
  }
  w.block(body, [0.429, 1.546, 0.519], [0.3, 0.264, 0.05], seams)
  w.block(body, [0.429, 1.607, 0.553], [0.268, 0.071, 0.027], jade, 0)
  w.block(body, [0.403, 1.512, 0.553], [0.18, 0.037, 0.027], ink, 0)
  for (const y of [0.98, 1.234, 1.466]) w.ball(body, [0.095, y, 0.474], 0.037, jade)
  w.block(body, [-0.365, 1.116, 0.493], [0.37, 0.297, 0.06], seams)
  w.block(body, [-0.366, 1.251, 0.529], [0.392, 0.049, 0.056], porcelain)
  w.block(body, [-0.281, 1.328, 0.506], [0.055, 0.199, 0.05], brass)
  const elbow: Point = [-0.814, 1.585, 0.144]
  w.rod(body, [-0.578, 2.034, 0], elbow, 0.263, porcelain)
  w.ball(body, elbow, 0.266, '#e8f8ef')
  w.rod(body, elbow, [-1.027, 1.792, 0.542], 0.238, porcelain)
  w.rod(body, [-1.012, 1.78, 0.512], [-1.059, 1.813, 0.596], 0.243, seams)
  const hand = part(body, [-1.221, 1.86, 0.776])
  w.block(hand, [0, 0, 0], [0.44, 0.334, 0.307], skin, 0.099)
  const bubbles = flask(w, hand)
  w.ball(hand, [0.143, 0.002, 0.208], 0.096, skin)
  const arm = part(body, [0.57, 2.042, 0])
  arm.rotation.order = 'ZXY'
  w.ball(arm, [0, 0, 0], 0.248, porcelain)
  w.rod(arm, [0, 0, 0], [0.287, -0.67, 0.309], 0.25, porcelain)
  w.rod(arm, [0.282, -0.66, 0.303], [0.314, -0.732, 0.36], 0.249, seams)
  w.block(arm, [0.34, -0.826, 0.44], [0.357, 0.315, 0.341], skin, 0.102)
  w.ball(arm, [0.205, -0.81, 0.525], 0.085, skin)
  const heart = part(body, [1.44, 3.12, 0.92])
  const red = w.lamp('#ff5c57')
  const pixels = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']
  pixels.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      if (row[j] === '1') w.block(heart, [(j - 3) * 0.096, (2.5 - i) * 0.096, 0], [0.097, 0.097, 0.095], red, 0)
    }
  })
  w.block(heart, [-0.192, 0.144, 0.05], [0.096, 0.096, 0.02], ivory, 0)
  const head = part(body, [0, 3.123, 0.014], 0.076)
  const eyes = portrait(w, head)
  return { body, head, eyes, bubbles, arm, heart }
}
