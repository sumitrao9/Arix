// Centralized keyboard shortcut registry.
// Supports user overrides via the `customShortcuts` UI store field.
//
// Combo format: lowercase tokens joined by '+', e.g. 'mod+k', 'mod+shift+s', 'mod+1'.
// 'mod' maps to Ctrl (Windows/Linux) or Cmd (macOS).

export interface Combo {
  mod: boolean
  shift: boolean
  alt: boolean
  key: string
}

export interface ShortcutDef {
  id: string
  label: string
  defaultCombo: string
  /** Whether this shortcut is user-customizable from settings */
  customizable?: boolean
}

export const SHORTCUTS: ShortcutDef[] = [
  {
    id: 'command-palette',
    label: 'Open Command Palette (search + commands)',
    defaultCombo: 'mod+k',
    customizable: true
  },
  {
    id: 'quick-open',
    label: 'Open Quick Switcher (navigate modules)',
    defaultCombo: 'mod+p',
    customizable: true
  },
  {
    id: 'spotlight',
    label: 'Spotlight Search',
    defaultCombo: 'mod+space',
    customizable: true
  },
  {
    id: 'go-home',
    label: 'Go to Dashboard',
    defaultCombo: 'mod+1',
    customizable: true
  },
  {
    id: 'go-leads',
    label: 'Go to Leads & CRM',
    defaultCombo: 'mod+2',
    customizable: true
  },
  {
    id: 'go-inbox',
    label: 'Go to Inbox',
    defaultCombo: 'mod+3',
    customizable: true
  },
  {
    id: 'go-campaigns',
    label: 'Go to Campaigns',
    defaultCombo: 'mod+4',
    customizable: true
  },
  {
    id: 'go-discovery',
    label: 'Go to Discovery',
    defaultCombo: 'mod+5',
    customizable: true
  },
  {
    id: 'go-enrichment',
    label: 'Go to Enrichment',
    defaultCombo: 'mod+6',
    customizable: true
  },
  {
    id: 'go-automations',
    label: 'Go to Workflows',
    defaultCombo: 'mod+7',
    customizable: true
  },
  {
    id: 'go-jobs',
    label: 'Go to Job Queue',
    defaultCombo: 'mod+8',
    customizable: true
  },
  {
    id: 'go-browser',
    label: 'Go to Browser',
    defaultCombo: 'mod+9',
    customizable: true
  },
  {
    id: 'force-sync',
    label: 'Force sync all IMAP accounts',
    defaultCombo: 'mod+shift+s',
    customizable: true
  },
  {
    id: 'bookmark',
    label: 'Bookmark current browser page',
    defaultCombo: 'mod+d',
    customizable: true
  },
  {
    id: 'reload-tab',
    label: 'Reload active browser tab',
    defaultCombo: 'mod+r',
    customizable: true
  },
  {
    id: 'help',
    label: 'Toggle keyboard shortcuts help',
    defaultCombo: '?',
    customizable: false
  }
]

export function parseCombo(combo: string): Combo {
  const parts = combo.toLowerCase().split('+')
  const c: Combo = { mod: false, shift: false, alt: false, key: '' }
  for (const p of parts) {
    if (p === 'mod') c.mod = true
    else if (p === 'shift') c.shift = true
    else if (p === 'alt') c.alt = true
    else c.key = p
  }
  return c
}

export function comboToString(combo: Combo): string {
  const parts: string[] = []
  if (combo.mod) parts.push('mod')
  if (combo.shift) parts.push('shift')
  if (combo.alt) parts.push('alt')
  parts.push(combo.key)
  return parts.join('+')
}

export function eventToCombo(e: KeyboardEvent): Combo {
  const key = e.key === ' ' ? 'space' : e.key.toLowerCase()
  return {
    mod: e.ctrlKey || e.metaKey,
    shift: e.shiftKey,
    alt: e.altKey,
    key
  }
}

/** Human-readable label for a combo, e.g. 'mod+k' -> 'Ctrl/⌘ + K' */
export function comboLabel(combo: string): string {
  const c = parseCombo(combo)
  const mod = navigator.platform.toLowerCase().includes('mac') ? '⌘' : 'Ctrl'
  const parts: string[] = []
  if (c.mod) parts.push(mod)
  if (c.shift) parts.push('Shift')
  if (c.alt) parts.push('Alt')
  const keyLabel = c.key === 'space' ? 'Space' : c.key.length === 1 ? c.key.toUpperCase() : c.key
  parts.push(keyLabel)
  return parts.join(' + ')
}
