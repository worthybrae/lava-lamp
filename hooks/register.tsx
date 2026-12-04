import { atom, read, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import { hueOf } from './color'
import { still } from './still'

// Named waxes for /lava, as hues in degrees: the six the lamp first came in.
const NAMED: Record<string, number> = { lava: 5, ocean: 245, acid: 130, violet: 303, gold: 44, bubblegum: 350 }
// The palettes a chat could have before the waxes took any hue, in order.
const OLD = ['lava', 'ocean', 'acid', 'violet', 'gold', 'bubblegum']

// This chat's two waxes, as hues: empty (-1) until the chat's first start picks them.
const hues = atom({ plugin: 'lava', key: 'hues' } as const, { top: -1, bottom: -1, isChosen: false })
// The waxes as they were kept before: read once, to carry a chat's pair over.
const look = atom({ plugin: 'lava', key: 'look' } as const, { palette: -1, bottom: -1, isChosen: false })
// Whether Claude is working, and how hot this turn runs (0 to 1).
const activity = atom({ plugin: 'lava', key: 'activity' } as const, { isBusy: false, heat: 0 })
// Turns finished and messages sent in this chat.
const progress = atom({ plugin: 'lava', key: 'progress' } as const, { turns: 0, messages: 0 })
// How mixed the waxes are after so many turns: about two thirds by 10, nearly
// all by 30.
const mixedAfter = (turns: number) => 1 - Math.exp(-turns / 10)
// How warm the lamp runs after so many messages: about two thirds by 15.
const talkAfter = (messages: number) => 1 - Math.exp(-messages / 15)
// Kept across sessions while the person has the lamp turned off.
const OFF_KEY = 'off'
// Tools called this turn. Kept here, not in state: only a step in heat redraws.
let calls = 0

const LOOK: ThemeSetArgs = {
  backdrop: { scene: 'lava', glass: { blur: 0, opacity: 0 } },
}

const turns = (degrees: number) => (((degrees / 360) % 1) + 1) % 1
// A random hue, and a second one at least a fifth of the wheel from it, so
// the two waxes never look alike.
const randomHue = () => Math.random()
const awayFrom = (hue: number) => (hue + 0.2 + Math.random() * 0.6) % 1

// The colour a hue reads as, for the reply to /lava.
const NAMES: [number, string][] = [
  [20, 'crimson'], [40, 'red'], [55, 'orange'], [75, 'amber'], [100, 'ochre'], [120, 'olive'],
  [140, 'lime'], [160, 'green'], [180, 'jade'], [205, 'teal'], [230, 'azure'], [260, 'blue'],
  [280, 'indigo'], [300, 'violet'], [320, 'purple'], [340, 'magenta'], [360, 'pink'],
]
const nameOf = (hue: number) => {
  const deg = hue * 360
  return `${NAMES.find(([upTo]) => deg < upTo)?.[1] ?? 'crimson'} (${Math.round(deg)}°)`
}

// A wax as typed: one of the named waxes, degrees round the wheel (200 or
// 200°), or a CSS colour (#ff7a1a).
function hueFrom(word: string): number | undefined {
  if (word in NAMED) return turns(NAMED[word]!)
  const deg = /^(\d+(?:\.\d+)?)°?$/.exec(word)
  if (deg) return turns(Number(deg[1]))
  return hueOf(word)
}

const USAGE = `/lava for two random waxes, or /lava <top> <bottom>, each a name (${Object.keys(NAMED).join(', ')}), degrees round the colour wheel (0 to 360) or a hex colour. /lava off turns the lamp off, /lava on back on`

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    if ((await $.store.get(OFF_KEY)) !== true) {
      const set = await $.theme.set(LOOK)
      $.ui.status(set.isDrawn || /no attached/i.test(set.reason) ? undefined : set.reason)
    }
    await $.command.register({ name: 'lava', description: `Change the lava lamp's waxes: ${USAGE}` })
    const now = await read($, hues)
    if (now.top < 0 || now.bottom < 0) {
      // a chat from before the waxes took any hue keeps the pair it had
      const was = await read($, look)
      const old = (i: number) => (i >= 0 && OLD[i] !== undefined ? turns(NAMED[OLD[i]!]!) : undefined)
      const top = old(was.palette) ?? randomHue()
      const bottom = old(was.bottom) ?? awayFrom(top)
      await update($, hues, () => ({ top, bottom, isChosen: was.isChosen }))
    }
    // a reload mid-turn mustn't leave the lamp stuck hot
    calls = 0
    await update($, activity, () => ({ isBusy: false, heat: 0 }))
    return next(e)
  })

  on('command.run', { command: 'lava' }, async ($, e) => {
    const asked = e.args.trim().toLowerCase().split(/\s+/).filter(Boolean).slice(0, 2)
    if (asked[0] === 'off') {
      await $.store.set(OFF_KEY, true)
      await $.theme.clear()
      return { text: 'The lava lamp is off. /lava on turns it back on; new sessions stay off until then.' }
    }
    // any other /lava turns the lamp back on
    const wasOff = (await $.store.get(OFF_KEY)) === true
    if (wasOff) {
      await $.store.delete(OFF_KEY)
      await $.theme.set(LOOK)
    }
    if (asked[0] === 'on') return { text: wasOff ? 'The lava lamp is on.' : 'The lava lamp is already on.' }
    const picked = asked.map(hueFrom)
    const bad = asked.find((_, i) => picked[i] === undefined)
    if (bad !== undefined) return { text: `I can't read ${bad} as a wax. ${USAGE}` }
    const top = picked[0] ?? randomHue()
    const bottom = picked[1] ?? awayFrom(top)
    await update($, hues, () => ({ top, bottom, isChosen: asked.length > 0 }))
    return { text: `The lamp is ${nameOf(top)} on top and ${nameOf(bottom)} below now.` }
  })

  // what the person says warms the lamp for the rest of the chat; commands
  // and messages the person didn't type don't count
  on('prompt.submit', async ($, e, next) => {
    if (e.command === undefined && !e.isMeta) {
      await update($, progress, p => ({ ...p, messages: (p.messages ?? 0) + 1 })).catch(() => {})
    }
    return next(e)
  })

  // the main conversation's turns alone: a subagent's turn runs inside one of them
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      calls = 0
      await update($, activity, () => ({ isBusy: true, heat: 0 })).catch(() => {})
    }
    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      calls = 0
      await update($, activity, () => ({ isBusy: false, heat: 0 })).catch(() => {})
      await update($, progress, p => ({ ...p, turns: p.turns + 1 })).catch(() => {})
    }
    return next(e)
  })
  on('tool.call', async ($, e, next) => {
    calls++
    const heat = heatOf(calls)
    // only write when the heat steps up, so the lamp isn't redrawn at every call
    // never holds up the tool, and a failed write leaves the lamp as it was
    if (heat !== heatOf(calls - 1)) void update($, activity, a => (a.isBusy ? { ...a, heat } : a)).catch(() => {})
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== 'lava') return next(e)
    const chosen = await read($, hues)
    const top = chosen.top >= 0 ? chosen.top : 0
    const bottom = chosen.bottom >= 0 ? chosen.bottom : awayFrom(top)
    const { isBusy, heat } = await read($, activity)
    const { turns: done, messages = 0 } = await read($, progress)
    const { Shader, Svg } = $.ui.resolve(e)
    return (
      <Shader
        module="./lamp.ts"
        values={{ busy: isBusy ? 1 : 0, heat: isBusy ? heat : 0, top, bottom, mixed: mixedAfter(done), talk: talkAfter(messages) }}
      >
        <Svg source={still(top)} alt="A pixel-art lava lamp: two colours of wax slowly rising, sinking and mixing" />
      </Shader>
    )
  })
}

// How hot a turn runs from the tools it has called: a few steps, so the
// lamp's values change a handful of times a turn, not at every call.
function heatOf(calls: number) {
  return calls >= 12 ? 1 : calls >= 5 ? 0.6 : calls >= 1 ? 0.3 : 0
}
