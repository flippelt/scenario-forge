// The rules profile and firewall flags the editor writes must be what the
// engine (0.4+) reads: scenario `rules` → DCs and roll labels, file
// `firewall`/`saveDC`/`firewallEffect` → the crack's firewall gate.
import { describe, it, expect, vi } from 'vitest'
import { composeCustomScenario, runCommand, makeT } from 'rpgterm-engine'
import { toRuntimeBundle, fromRuntimeBundle } from './serialize'
import { FLAG_GROUPS, KNOWN_FLAG_KEYS } from './flags'
import type { Project } from './types'

const project: Project = {
  theme: 'ibm',
  meta: { id: 'd20m', name: 'd20 Modern', rules: { system: 'd20modern', security: 'average' } },
  files: [
    {
      path: '/vault.dat',
      content: 'segredo',
      meta: { locked: true, security: 'exceptional', firewall: 'Authorization Policy', saveDC: 12, firewallEffect: 'lockout' }
    },
    { path: '/mail.dat', content: 'nota', meta: { locked: true } }
  ],
  translations: {},
  dirPath: null
}

type Fs = Record<string, Record<string, unknown>>

describe('rules profile and firewall parity with the engine', () => {
  it('knows the new flags', () => {
    for (const k of ['security', 'caliber', 'firewall', 'saveDC', 'firewallEffect', 'firewallMessage']) {
      expect(KNOWN_FLAG_KEYS).toContain(k)
    }
    const effect = FLAG_GROUPS.flatMap((g) => g.fields).find((f) => f.key === 'firewallEffect')
    expect(effect?.options).toEqual(['alert', 'lockout', 'trace'])
  })

  it('the engine turns the exported levels into DCs and labels', () => {
    const theme = composeCustomScenario(toRuntimeBundle(project)) as { filesystem: Fs; rules: unknown }
    expect(theme.rules).toEqual({ system: 'd20modern', security: 'average' })
    expect(theme.filesystem['/vault.dat']).toMatchObject({
      crackDC: 35,
      crackLabel: 'Computer Use (Int) — Defeat Computer Security',
      firewall: 'Authorization Policy',
      saveDC: 12,
      firewallEffect: 'lockout'
    })
    expect(theme.filesystem['/mail.dat'].crackDC).toBe(25)
  })

  it('crack asks for the firewall save first', () => {
    const theme = composeCustomScenario(toRuntimeBundle(project)) as { filesystem: Fs }
    const openFirewallPrompt = vi.fn()
    runCommand('crack vault.dat', {
      theme,
      fs: theme.filesystem,
      cwd: '/',
      unlocked: new Set(),
      crackAttempts: new Map(),
      firewallPassed: new Set(),
      openFirewallPrompt,
      openCrackPrompt: vi.fn(),
      t: makeT('en')
    })
    expect(openFirewallPrompt).toHaveBeenCalledWith('/vault.dat', expect.objectContaining({ saveDC: 12 }))
  })

  it('round-trips rules and firewall flags through the bundle', () => {
    const back = fromRuntimeBundle(toRuntimeBundle(project))
    expect(back.meta.rules).toEqual(project.meta.rules)
    expect(back.files.find((f) => f.path === '/vault.dat')?.meta).toEqual(project.files[0].meta)
  })
})
