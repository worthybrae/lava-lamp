import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

// The engine's side of what the mod calls: a store kept in a map, a theme
// that draws.
function engine(on: On) {
  const kept = new Map<string, unknown>()
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'lava' } }))
  on('store.get', (_, e) => ({ value: kept.get(e.key) }))
  on('store.set', (_, e) => (kept.set(e.key, e.value), { value: undefined }))
  on('store.delete', (_, e) => (kept.delete(e.key), { value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'lamp' } }))
  on('theme.clear', () => ({ value: { isDrawn: true, requestId: 'lamp' } }))
  on('ui.status', () => ({ value: undefined }))
  return kept
}

// /lava as typed at the prompt
const lava = (args: string) => ({ command: 'lava', args, origin: { kind: 'human' }, presentation: {} }) as never

test('/lava takes a name, degrees or a hex colour for each wax', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect((await $.command.run(lava('ocean 30'))).text).toBe(
    'The lamp is blue (245°) on top and red (30°) below now.',
  )
  expect((await $.command.run(lava('200° #00ff00'))).text).toBe('The lamp is teal (200°) on top and green (142°) below now.')
})

test('/lava says what it could not read', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect((await $.command.run(lava('plaid'))).text).toContain("can't read plaid")
})

test('a random pair keeps the two waxes apart on the wheel', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (let i = 0; i < 20; i++) {
    const text = (await $.command.run(lava(''))).text ?? ''
    const [top, bottom] = [...text.matchAll(/\((\d+)°\)/g)].map(m => Number(m[1]))
    const gap = Math.abs(top! - bottom!)
    expect(Math.min(gap, 360 - gap)).toBeGreaterThan(70)
  }
})

test('/lava off turns the lamp off for new sessions, /lava on back on', async ($, on) => {
  const kept = engine(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect((await $.command.run(lava('off'))).text).toContain('off')
  expect(kept.get('off')).toBe(true)
  expect((await $.command.run(lava('on'))).text).toBe('The lava lamp is on.')
  expect(kept.has('off')).toBe(false)
})
