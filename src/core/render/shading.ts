import { SKY_HORIZON, SKY_TOP, mixColor, quantizeIndex } from '../palette.ts'
import type { RgbColor } from '../palette.ts'
import type { ShadowCaster, SurfacePattern } from '../types.ts'

const SKY_BAND_COUNT = 6
const SHADOW_STEPS = 3
const NOISE_SIZE = 64

/** Precomputed sky bands, so filling the background allocates nothing. */
export const SKY_BANDS: readonly RgbColor[] = Array.from(
  { length: SKY_BAND_COUNT },
  (_, index) => mixColor(SKY_TOP, SKY_HORIZON, index / (SKY_BAND_COUNT - 1)),
)

/**
 * A tiny tiling value-noise table. Sampling a table keeps per-pixel texture
 * cheap while staying deterministic across the browser and the terminal.
 */
const NOISE = (() => {
  const table = new Float32Array(NOISE_SIZE * NOISE_SIZE)
  for (let y = 0; y < NOISE_SIZE; y += 1) {
    for (let x = 0; x < NOISE_SIZE; x += 1) {
      const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
      table[y * NOISE_SIZE + x] = value - Math.floor(value)
    }
  }
  return table
})()

function noise(x: number, y: number): number {
  const ix = (Math.floor(x) % NOISE_SIZE) + NOISE_SIZE
  const iy = (Math.floor(y) % NOISE_SIZE) + NOISE_SIZE
  return NOISE[(iy % NOISE_SIZE) * NOISE_SIZE + (ix % NOISE_SIZE)]
}

/**
 * Per-material texture modulation around 1. Values above 1 push a fragment up
 * the shade ramp, values below push it down, which reads as painted detail.
 */
export function surfaceVariation(
  pattern: SurfacePattern,
  x: number,
  y: number,
  z: number,
): number {
  switch (pattern) {
    case 'ground': {
      const patch = noise(x * 3.2, z * 3.2)
      const blade = noise(x * 7.5 + 31, z * 7.5 + 17)
      const clump = patch < 0.14 ? -0.1 : 0
      return 0.9 + patch * 0.1 + clump + (blade > 0.9 ? 0.07 : 0)
    }
    case 'bark':
      return 0.84 + noise(y * 5.5, x * 5.5 + z * 3) * 0.16
    case 'foliage':
      return 0.82 + noise(x * 3 + y * 7, z * 3 + y * 3) * 0.26
    case 'cloth':
      return 0.97
  }
}

/** Quantized blob shade where standing objects meet the ground. */
export function shadowStrength(
  x: number,
  z: number,
  shadows: readonly ShadowCaster[],
): number {
  let strongest = 0

  for (const shadow of shadows) {
    const dx = x - shadow.x
    const dz = z - shadow.z
    const distanceSquared = dx * dx + dz * dz
    if (distanceSquared >= shadow.radius * shadow.radius) continue

    const falloff = 1 - Math.sqrt(distanceSquared) / shadow.radius
    strongest = Math.max(strongest, falloff * shadow.strength)
  }

  if (strongest <= 0) return 0
  return (Math.round(strongest * SHADOW_STEPS) / SHADOW_STEPS) * 0.5
}

/** Index into {@link SKY_BANDS} for a background pixel. */
export function skyBandIndex(x: number, y: number, height: number): number {
  return quantizeIndex(y / Math.max(1, height - 1), SKY_BAND_COUNT, x, y)
}
