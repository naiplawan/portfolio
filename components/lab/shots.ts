export const shots = [
  { y: 1.46, yaw: 0.413, pitch: 0.361, span: 7.86, dna: 0, code: 0 },
  { y: 1.62, yaw: -0.668, pitch: 0.31, span: 6.68, dna: 1, code: 0 },
  { y: 1.602, yaw: 0.652, pitch: 0.415, span: 6.875, dna: 0, code: 1 },
]
export type Shot = typeof shots[number]

const turn = Math.PI * 2
export const degrees = (yaw: number) => Math.round(((yaw % turn + turn) % turn) * 360 / turn) % 360
export const elevation = (pitch: number) => Math.max(0.14, Math.min(0.72, pitch))

/** Travel the short way around, even after several complete turns of the stage. */
export function interpolate(from: Shot, to: Shot, t: number): Shot {
  if (t <= 0) return from
  if (t >= 1) return to
  const delta = to.yaw - from.yaw
  const weight = t * t * (3 - 2 * t)
  const mix = (a: number, b: number) => a + (b - a) * weight
  return {
    y: mix(from.y, to.y),
    yaw: from.yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * weight,
    pitch: mix(from.pitch, to.pitch),
    span: mix(from.span, to.span),
    dna: mix(from.dna, to.dna),
    code: mix(from.code, to.code),
  }
}
