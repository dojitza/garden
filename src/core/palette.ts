export type RgbColor = readonly [number, number, number]

/** Warm ink used for hand-drawn style silhouettes. */
export const OUTLINE_INK: RgbColor = [46, 36, 30]
/** Cool green-grey mixed into ground pixels that sit in shade. */
export const SHADOW_TINT: RgbColor = [52, 66, 58]

export const SKY_TOP: RgbColor = [142, 188, 206]
export const SKY_HORIZON: RgbColor = [248, 226, 186]

/** Every ramp is ordered from deepest shadow to brightest highlight. */
export const GRASS_RAMP: readonly RgbColor[] = [
  [58, 86, 58],
  [74, 108, 64],
  [94, 132, 74],
  [118, 158, 88],
  [146, 182, 104],
]

export const BARK_RAMP: readonly RgbColor[] = [
  [62, 44, 34],
  [88, 62, 44],
  [114, 82, 56],
  [140, 104, 72],
]

export const FOLIAGE_RAMP: readonly RgbColor[] = [
  [44, 74, 50],
  [62, 98, 60],
  [82, 124, 70],
  [108, 150, 82],
  [138, 178, 100],
]

export const CLOAK_RAMP: readonly RgbColor[] = [
  [96, 54, 60],
  [136, 74, 68],
  [174, 98, 80],
  [210, 130, 98],
]

export const SKIN_RAMP: readonly RgbColor[] = [
  [178, 118, 80],
  [214, 154, 106],
  [242, 198, 148],
]

export const LANTERN_RAMP: readonly RgbColor[] = [
  [216, 152, 60],
  [248, 198, 98],
  [255, 234, 160],
]

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const

export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

export function mixColor(
  from: RgbColor,
  to: RgbColor,
  amount: number,
): RgbColor {
  const t = clamp01(amount)
  return [
    Math.round(from[0] + (to[0] - from[0]) * t),
    Math.round(from[1] + (to[1] - from[1]) * t),
    Math.round(from[2] + (to[2] - from[2]) * t),
  ]
}

/**
 * Lighting rarely reaches the extremes, so shades are picked from a window
 * rather than the raw 0..1 range. Without it every surface flattens onto the
 * brightest step and the art loses its banding.
 */
const SHADE_FLOOR = 0.35
const SHADE_SPAN = 0.8

/** Picks a flat shade from a ramp so lighting reads as pixel-art banding. */
export function pickShade(ramp: readonly RgbColor[], level: number): RgbColor {
  const position = (level - SHADE_FLOOR) / SHADE_SPAN
  const index = Math.min(
    ramp.length - 1,
    Math.max(0, Math.round(position * (ramp.length - 1))),
  )
  return ramp[index]
}

/** Quantizes a value into flat steps, softening seams with an ordered dither. */
export function quantizeIndex(
  level: number,
  steps: number,
  x: number,
  y: number,
): number {
  const threshold = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16 - 0.5
  const scaled = clamp01(level) * (steps - 1) + threshold * 0.85
  return Math.min(steps - 1, Math.max(0, Math.round(scaled)))
}

export function quantize(
  level: number,
  steps: number,
  x: number,
  y: number,
): number {
  return quantizeIndex(level, steps, x, y) / (steps - 1)
}
