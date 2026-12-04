// The lamp's colours from a hue alone, so a wax can be any colour: ten
// shades of wax, darkest first, and the liquid's one shade on a dark screen
// and on a light one. Worked out in OKLCH, so every hue gets the same
// lightness from shade to shade. lamp.ts works out the same on the GPU: a
// change here goes there too.

// How colourful the wax is at its richest.
export const CHROMA = 0.17

export type Rgb = [number, number, number]

const srgb = (x: number) => {
  const c = Math.min(1, Math.max(0, x))
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055
}

const linear = (l: number, c: number, hue: number): Rgb => {
  const a = c * Math.cos(hue * 2 * Math.PI)
  const b = c * Math.sin(hue * 2 * Math.PI)
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ]
}
const fits = (c: Rgb) => c.every(v => v >= -0.0001 && v <= 1.0001)

// A colour from OKLCH (lightness 0 to 1, chroma, hue in turns) as sRGB, 0 to 1.
// Where the screen can't show that much colour at that lightness, the chroma
// backs off until it can, so no hue clips into a harsh step.
export function oklch(l: number, c: number, hue: number): Rgb {
  let lo = 0
  let hi = c
  if (!fits(linear(l, c, hue))) {
    for (let i = 0; i < 4; i++) {
      const mid = (lo + hi) / 2
      if (fits(linear(l, mid, hue))) lo = mid
      else hi = mid
    }
    c = lo
  }
  return linear(l, c, hue).map(srgb) as Rgb
}

// Shade `i` (0 to 9) of the wax of `hue` (in turns): lighter and richer up
// the shades, drifting a little round the wheel as it brightens, as a lit
// wax does, and stopping short of pale so white text stays readable over it.
export function wax(hue: number, i: number): Rgb {
  const t = i / 9
  const rise = 1 - (1 - Math.min(t / 0.85, 1)) ** 2
  return oklch(0.2 + 0.46 * t, CHROMA * (0.4 + 0.6 * rise), hue + 0.06 * t)
}

// The liquid, tinted by the top's wax: near black on a dark screen, soft
// paper on a light one.
export const roomDark = (hue: number): Rgb => linear(0.135, 0.035, hue).map(srgb) as Rgb
export const roomLight = (hue: number): Rgb => linear(0.915, 0.018, hue).map(srgb) as Rgb

export const css = ([r, g, b]: Rgb) =>
  '#' + [r, g, b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')

// The hue of a CSS hex colour, in turns, for /lava #ff7a1a.
export function hueOf(hex: string): number | undefined {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return undefined
  const lin = [0, 2, 4].map(i => {
    const c = parseInt(m[1]!.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as Rgb
  const [r, g, b] = lin
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m2 = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * l - 2.428592205 * m2 + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m2 - 0.808675766 * s
  return ((Math.atan2(bb, a) / (2 * Math.PI)) % 1 + 1) % 1
}
