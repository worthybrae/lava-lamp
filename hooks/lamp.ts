// The lava lamp as pixel art, drawn on the GPU: the whole lamp is worked
// out once per big pixel (PIXEL points a side) in a small buffer, shaded
// from the two waxes' hues with ordered dithering, then shown blown up with
// hard edges. The wax is solid and lit as a real lamp's is, from the bulb
// beneath: each blob glows at its foot and deepens toward its crown.
// The lamp runs on the person's messages: each one switches the bulb fully
// on, and it stays fully on for an hour after the last message. Then the
// charge falls off slowly, and below a certain charge the bulb can't heat the
// wax at all, so it sits in two cold lumps, one along the top and one along
// the bottom. A message warms the wax within half a minute and every blob
// breaks away; left quiet past the hour, it cools and the blobs sink back
// into their lumps, biggest first. While Claude works the wax runs a little
// faster and swells. Kept between frames: the charge, how long since the last
// message, how far the wax has come, how hot it is, and how busy the chat has
// it.
import type { Buffer } from 'claude-code/shader'
import {
  PI, abs, buffer, clamp, cos, dot, dt, exp, first, floor, max, min, mix, mod,
  picture, pow, scene, shader, sin, size, smoothstep, step, table, values, vec2, vec3, vec4,
} from 'claude-code/shader'

// how many points a side each big pixel is
const PIXEL = 2

// busy: Claude is working (0 or 1, eased by the app); heat: how much it has
// done this turn; top and bottom: the two waxes' hues, in turns round the
// colour wheel; mixed: how far the chat has stirred them together (0 apart,
// 1 mixed); sent: how many messages the person has sent, counting round
// past 1000, so the lamp can tell when a new one goes
const v = values({ busy: [0, 1], heat: [0, 1], top: [0, 1], bottom: [0, 1], mixed: [0, 1], sent: [0, 1000] })

// How long, in seconds, the bulb stays fully on after the last message.
const HOLD = 3600
// How long, in seconds, the charge takes to fall off once the hour is up:
// about two thirds gone 25 minutes later. The big blobs settle about 15
// minutes past the hour, the middling ones about half an hour past, and the
// last bubbles after an hour or so more.
const FALL = 1500
// How long since a message, in seconds, when the lamp first comes on: long
// enough that it starts cold.
const LONG_AGO = 1000000
// How long, in seconds, the wax takes to warm toward the heat the charge
// gives it, and to cool back when the charge falls: it warms quickly once
// the bulb comes on, and cools slower, as wax does.
const WARMS = 10
const COOLS = 180
// How long, in seconds, the lamp takes to follow a change in how busy the
// chat is, so the wax eases into a faster pace and back out rather than
// jumping.
const EASE = 8

// The electricity (x), the message count it last saw (y), and how long
// since the last message (z). A new message turns the bulb fully on; it
// holds for HOLD seconds, then falls off.
const charge: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  const was = charge.at(vec2(0, 0))
  const jolt = step(0.5, abs(v.sent - was.y))
  const since = min(mix(was.z + dt, 0, jolt), LONG_AGO)
  const zap = exp(-max(since - HOLD, 0) / FALL)
  return first ? vec4(0, v.sent, LONG_AGO, 1) : vec4(zap, v.sent, since, 1)
})

// How far the wax has come (x), in seconds at its idle pace once warm; how
// hot the wax is (y), 0 cold in its lumps to 1 fully warm; how much faster
// than idle Claude's work has it going (z); and how much that swells and
// brightens the wax (w), 0 to 1. Cold wax moves at a third of its pace.
const clock: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  const was = clock.at(vec2(0, 0))
  const zap = charge.at(vec2(0, 0)).x
  const target = clamp(zap, 0, 1)
  const toward = mix(COOLS, WARMS, step(was.y, target))
  const hot = mix(was.y, target, 1 - exp(-dt / toward))
  const ease = 1 - exp(-dt / EASE)
  const faster = mix(was.z, 0.4 * v.busy + 0.3 * v.heat, ease)
  const swell = mix(was.w, min(0.4 * v.busy + 0.3 * v.heat, 1), ease)
  const pace = (1 + faster) * mix(0.3, 1, hot)
  return first ? vec4(0, 0, 0, 0) : vec4(mod(was.x + dt * pace * 0.6, 100000), hot, faster, swell)
})

// Per blob: middle x (0 to 1 across), how far it sways, how fast it rises
// and sinks (radians a second), and where in that cycle it starts.
const PATH = table([
  [0.08, 0.04, 0.05, 0.0],
  [0.2, 0.05, 0.037, 2.1],
  [0.33, 0.03, 0.061, 4.0],
  [0.5, 0.06, 0.043, 1.2],
  [0.66, 0.04, 0.055, 5.3],
  [0.8, 0.05, 0.034, 3.1],
  [0.92, 0.04, 0.047, 0.6],
  [0.27, 0.07, 0.029, 5.9],
  // small clumps, quicker than the big blobs
  [0.14, 0.03, 0.07, 1.1],
  [0.41, 0.02, 0.083, 3.6],
  [0.58, 0.04, 0.066, 0.3],
  [0.73, 0.03, 0.091, 2.4],
  [0.86, 0.02, 0.074, 5.0],
  [0.04, 0.03, 0.079, 4.4],
  [0.47, 0.05, 0.058, 2.9],
  [0.96, 0.03, 0.087, 1.7],
])
// Per blob: its size (a share of the window's height), how fast it sways,
// where its sway starts, and which wax it is (1 the top's, 0 the bottom's).
const BODY = table([
  [0.075, 0.11, 0.0, 1],
  [0.09, 0.07, 1.7, 0],
  [0.05, 0.13, 3.3, 0],
  [0.07, 0.09, 4.4, 1],
  [0.06, 0.12, 2.2, 0],
  [0.095, 0.06, 5.1, 1],
  [0.045, 0.1, 0.9, 1],
  [0.065, 0.14, 3.8, 0],
  [0.032, 0.15, 0.4, 0],
  [0.024, 0.19, 2.6, 1],
  [0.016, 0.13, 4.9, 0],
  [0.028, 0.17, 1.2, 1],
  [0.012, 0.16, 3.1, 0],
  [0.02, 0.2, 5.6, 1],
  [0.036, 0.14, 0.7, 0],
  [0.014, 0.18, 4.1, 1],
])
// How warm the lamp must be before each blob breaks away from its layer
// (0 to 1), smallest first, so when the charge falls off the big blobs
// settle first and the small bubbles last.
const LEAVES = table([0.61, 0.64, 0.35, 0.58, 0.38, 0.68, 0.32, 0.42, 0.13, 0.1, 0.07, 0.11, 0.03, 0.08, 0.15, 0.05])
// How much warmer than its mark a blob needs to be to have fully left.
const TEAR = 0.1
// How many blobs: eight big ones and eight smaller clumps of all sizes.
const BLOBS = 16


// The 4×4 ordered-dither thresholds, 0 to 1.
const BAYER = table([
  0.03125, 0.53125, 0.15625, 0.65625, 0.78125, 0.28125, 0.90625, 0.40625, 0.21875, 0.71875, 0.09375, 0.59375, 0.96875, 0.46875, 0.84375, 0.34375,
])

// COLOURS (the same as hooks/color.ts works out for the still picture: a
// change here goes there too)
// How colourful the wax is at its richest.
const CHROMA = 0.17
// A colour from OKLCH (lightness 0 to 1, chroma, hue in turns) as linear RGB.
const linear = (l: number, c: number, hue: number) => {
  const a = c * cos(hue * 2 * PI)
  const b = c * sin(hue * 2 * PI)
  const x = l + 0.3963377774 * a + 0.2158037573 * b
  const y = l - 0.1055613458 * a - 0.0638541728 * b
  const z = l - 0.0894841775 * a - 1.291485548 * b
  const k = vec3(x * x * x, y * y * y, z * z * z)
  return vec3(
    4.0767416621 * k.x - 3.3077115913 * k.y + 0.2309699292 * k.z,
    -1.2684380046 * k.x + 2.6097574011 * k.y - 0.3413193965 * k.z,
    -0.0041960863 * k.x - 0.7034186147 * k.y + 1.707614701 * k.z,
  )
}
// linear RGB to the screen's sRGB, each lane cut to its range
const toScreen = (c: vec3) => {
  const lin = clamp(c, 0, 1)
  return vec3(mix(lin * 12.92, pow(lin, vec3(1 / 2.4)) * 1.055 - 0.055, step(0.0031308, lin)))
}
// 1 where every lane is on screen, else 0
const fits = (c: vec3) => step(max(max(c.x, c.y), c.z), 1.0001) * step(-0.0001, min(min(c.x, c.y), c.z))
// The colour as sRGB; where the screen can't show that much colour at that
// lightness the chroma backs off until it can, so no hue clips into a step.
const oklch = (l: number, c: number, hue: number) => {
  let lo = 0
  let hi = c
  const whole = fits(linear(l, c, hue))
  for (let i = 0; i < 4; i++) {
    const mid = (lo + hi) * 0.5
    const ok = fits(linear(l, mid, hue))
    lo = mix(lo, mid, ok)
    hi = mix(mid, hi, ok)
  }
  return toScreen(linear(l, mix(lo, c, whole), hue))
}
// Shade `i` (0 to 9) of the wax of `hue`: lighter and richer up the shades,
// drifting a little round the wheel as it brightens, and stopping short of
// pale so white text stays readable over it.
const wax = (hue: number, i: number) => {
  const t = i / 9
  const fall = 1 - min(t / 0.85, 1)
  return oklch(0.2 + 0.46 * t, CHROMA * (0.4 + 0.6 * (1 - fall * fall)), hue + 0.06 * t)
}
// END COLOURS

// A level from 0 to 1 as one of `n` palette steps, dithered between steps.
const level = (t: number, n: number, d: number) => min(floor(clamp(t, 0, 1) * (n - 1) + d), n - 1)

const lamp = buffer({ scale: 1 / PIXEL, filter: 'nearest' }, p => {
  const now = clock.at(vec2(0, 0))
  const t0 = now.x
  // how warm the lamp is: cold, all its wax sits in two lumps, one along the
  // top and one along the bottom, and the blobs break away as it warms
  const heat0 = now.y
  // how hot the chat has the wax, eased so it never jumps
  const warm = now.w
  // the still picture's middle says whether the app is light or dark
  const mid = scene.sample(vec2(0.5, 0.5))
  const light = step(0.35, dot(vec3(mid.r, mid.g, mid.b), vec3(0.3, 0.59, 0.11)))
  const aspect = size.x / max(size.y, 1)
  const q = vec2(p.uv.x * aspect, p.uv.y)
  let f = 0
  // how high each point sits within its own blob, -1 at the foot to 1 at the
  // crown, weighted where blobs merge
  let up = 0
  // how much of the top's wax is here: each blob is one wax or the other, and
  // the nearest wax wins, so a far-off blob of the other doesn't speckle it
  let topWax = 0
  let near = 0
  // the two waxes start apart, each in its own half of the lamp, and range
  // further as the chat mixes them, until every blob roams the whole lamp
  const reach = mix(0.28, 0.68, v.mixed)
  for (let i = 0; i < BLOBS; i++) {
    const path = PATH.at(i)
    const body = BODY.at(i)
    const x = (path.x + path.y * sin(t0 * body.y + body.z)) * aspect
    // up and down about its wax's home, slowly: the top's high, the bottom's
    // low, both the middle once mixed
    const home = mix(mix(0.16, 0.8, body.w), 0.48, v.mixed)
    const travel = home - reach * cos(t0 * path.z + path.w)
    // until it has broken away it rests inside its wax's lump
    const leave = LEAVES.at(i)
    const y = mix(mix(0.05, 0.95, body.w), travel, smoothstep(leave, leave + TEAR, heat0))
    // a rising blob is drawn out tall, as warm wax is
    const d = vec2((q.x - x) * 1.15, (q.y - y) * 0.8)
    // hot wax swells a little
    const r = body.x * (1 + 0.06 * warm)
    const fi = (r * r) / max(dot(d, d), 0.0001)
    f += fi
    up += fi * clamp((q.y - y) / r, -1.6, 1.6)
    const wi = fi * fi * fi
    near += wi
    topWax += wi * body.w
  }
  // the bottom's wax pooled at the foot and the top's gathered along the top,
  // each with a slow swell
  const surge = 1 + 0.4 * warm
  const swell = (0.04 * sin(p.uv.x * 7 + t0 * 0.2) + 0.025 * sin(p.uv.x * 13 - t0 * 0.13)) * surge
  // cold, the layers hold all the wax, so they start thick and thin out as
  // the blobs leave them
  const layer = mix(3, 1, heat0)
  const pool = layer * exp(-(p.uv.y - swell) * 15)
  const sway = (0.035 * sin(p.uv.x * 6 - t0 * 0.17 + 1.3) + 0.02 * sin(p.uv.x * 11 + t0 * 0.11)) * surge
  const cap = layer * exp(-(1 - p.uv.y - sway) * 15)
  f += pool + cap
  up = (up - 0.6 * pool - 0.3 * cap) / max(f, 0.0001)
  // as the chat goes on each layer is marbled with the other wax, up to half
  const marble = 0.5 * v.mixed
  const poolW = pool * pool * pool
  const capW = cap * cap * cap
  topWax =
    (topWax + poolW * marble * (0.5 + 0.5 * sin(p.uv.x * 9 + t0 * 0.07)) +
      capW * (1 - marble * (0.5 + 0.5 * sin(p.uv.x * 8 - t0 * 0.06 + 2)))) /
    max(near + poolW + capW, 0.000001)
  f = clamp(f, 0, 16)

  // dither only near the edge between two shades, not across whole bands
  const bayer = BAYER.at(mod(p.cell.x, 4) + 4 * mod(p.cell.y, 4))
  const d = 0.5 + (bayer - 0.5) * 0.6
  // where the two waxes meet they dither into each other; the liquid takes
  // the top's tint
  const hue = mix(v.bottom, v.top, step(bayer, topWax))
  const inside = step(1, f)

  // solid wax lit from the bulb below: brightest at each blob's foot,
  // deeper toward its crown and a little deeper at its sides, so it reads as
  // round; hotter near the pool, cooler near the top
  const side = 1 - smoothstep(1, 2.6, f)
  const tone =
    0.6 - 0.14 * up - 0.2 * side + 0.08 * warm +
    0.2 * exp(-p.uv.y * 3.5) - 0.12 * clamp(p.uv.y, 0, 1)

  // the liquid: one flat shade, with no glow or haze, so nothing looks
  // blurred around the chat
  // greyish enough to be on screen at any hue, so it needs no fitting
  const room = toScreen(mix(linear(0.135, 0.035, v.top), linear(0.915, 0.018, v.top), light))

  const waxRgb = wax(hue, level(tone, 10, d))

  return vec4(mix(room, waxRgb, inside), 1)
})

export default shader({ fps: 30, passes: [charge, clock, lamp, picture(p => lamp.sample(p.uv))] })
