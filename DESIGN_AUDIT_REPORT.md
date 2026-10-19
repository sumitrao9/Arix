# Arix Personal OS — Frontend Design Audit

**Date:** 2026-08-04
**Scope:** Complete frontend (src/renderer/src/) — layout shell, module registry, stores, styling, command system
**Methodology:** Deep codebase exploration, component inventory, config verification, heuristic evaluation against power-user command-center principles (Linear, Raycast, Arc, Warp, VS Code, Notion)
**Mindset:** Power-user command center, not consumer SaaS. Speed over simplicity. Density over minimalism. Keyboard-first.

---

## Executive Summary

Arix is an ambitious Electron-based personal operating system with **59 registered modules** spanning CRM, outreach, automation, projects, business, team, and system domains. Under the hood the architecture is sound: a single module registry acts as the source of truth, the IPC/preload layer is cleanly separated, and Zustand drives state.

However, the **frontend is a three-way styling mess and an information-architecture overload.** Three incompatible styling systems coexist (inline styles, raw default-Tailwind, and a half-built shadcn-style token library), and Tailwind CSS — though installed — is **currently non-functional** due to a v3-config/v4-postcss mismatch and a missing import. The sidebar dumps 40+ items into 7 flat groups with no search, the right-panel inspector is a 20+ switch case of mostly-placeholder content, and the bottom panel exposes a 21-tab bar (a UX anti-pattern for a power tool).

The single genuinely excellent subsystem is the **command palette** (cmdk + fuse.js), which follows Raycast/Linear patterns. That is the bar the rest of the app should be held to.

**Overall Score: 5.4 / 10** — a promising, well-architected foundation undermined by styling inconsistency, broken tooling, and weak information architecture.

---

## Scorecard

| Category                              | Score | One-line verdict                                                  |
| ------------------------------------- | ----- | ----------------------------------------------------------------- |
| Architecture & Modularity             | 8     | Clean registry-driven design; single source of truth.             |
| Navigation & Information Architecture | 3.5   | 40+ flat sidebar items, no in-sidebar search, overwhelming.       |
| Visual Consistency & Theming          | 2.5   | Three competing style systems; Tailwind broken.                   |
| Accessibility                         | 4     | Inline hover styles, missing ARIA, no focus-visible.              |
| Performance                           | 6.5   | localStorage persistence good; no list virtualization.            |
| Responsiveness                        | 5     | Flex layout OK; sidebars/panels hard-collapse, no real mobile.    |
| State Management                      | 5     | Zustand is right; persistence bolted into store via localStorage. |
| Interaction & Motion                  | 6     | Tasteful transitions in shell; magic numbers everywhere.          |
| Developer Experience                  | 3     | Dead deps, broken Tailwind, no shared design tokens in code.      |
| Command & Keyboard System             | 8.5   | Best-in-class palette + shortcut customizer.                      |

---

## 1. Architecture & Modularity — 8/10

**Strengths**

- module-registry.tsx is the single source of truth (per project constraint). 59 descriptors drive sidebar, dock components, and panel map.
- getSidebarGroups(), getDockComponents(), getPanelMap() are clean derived exports.
- DockLayout cleanly wraps dockview-react; preset layouts (default/sales/automation/research) show thoughtful workflow design.
- Legacy aliases (favorites, explorer, activity, clipboard, snippets, widgets) are hidden from sidebar but retained for IPC/RightPanel backward-compat — pragmatic.

**Weaknesses**

- The registry mixes layer: primary | developer but the sidebar does NOT apply progressive disclosure (developer modules should be hidden from new users per section 2.4). They are all shown.
- 8 phantom ModuleName entries in shared/types.ts have no UI implementation — dead surface area.
- RightPanel still contains a 20+ case switch (activeModule) that mostly returns placeholder "Open the X module..." text. Contextual UI should live in modules, not a giant switch in the shell.

## 2. Navigation & Information Architecture — 3.5/10

**Critical issues**

- Sidebar is a flat wall of 40+ buttons across 7 groups, all expanded by default. No in-sidebar search/filter. Discoverability relies on scrolling or knowing the exact name.
- Collapsed mode (56px) shows icon-only with no labels and no tooltip — discoverability collapses to recognition-only.
- Group headers are toggles, but the Keyboard tab lives at the bottom of the sidebar, far from where a user looks for settings.
- Right-panel inspector is a catch-all; for ~15 modules it renders a generic Tools placeholder. For a power tool this reads as unfinished.
- Bottom panel: 3 base tabs + up to 4 contextual + a 16-item More dropdown = up to 21 entry points. The More menu is the right instinct but the base set is still too wide.
- No breadcrumbs/context indication when navigating deep module content (though BreadcrumbBar.tsx exists — verify it is wired in).

**Recommendation:** Add sidebar fuzzy-search (the fuse.js dep already exists), collapse developer-layer modules behind an Advanced/Dev toggle by default, and move contextual inspector content into each module (remove the RightPanel switch).

## 3. Visual Consistency & Theming — 2.5/10 (Highest-leverage problem)

This is the most serious finding. **Three incompatible styling systems are in active use:**

1. **Inline styles (shell/layout):** Sidebar.tsx, Topbar.tsx, DockLayout.tsx, RightPanel.tsx, BottomActivityPanel.tsx, App.tsx all use style={{...}} with hardcoded magic numbers (borderRadius: 7, fontSize: 9, width: 200, padding: 8px 6px). They reference CSS vars like var(--arix-bg-surface).

2. **Raw default Tailwind palette (newer CRUD modules):** ActivityTimelinePanel.tsx, ClientPortalPanel.tsx, CICDPanel.tsx, ChangeRequestsPanel.tsx use bg-white dark:bg-gray-900, border-gray-200, bg-blue-600 — the default Tailwind blue/gray theme, completely disconnected from the Arix dark/Opera-GX-red glassmorphic identity.

3. **Half-built shadcn-style tokens (components/ui/\*):** Card.tsx, Input.tsx, Tabs.tsx use bg-primary/10, text-foreground, bg-accent — tokens that have NO definition in tokens.css or tailwind.config.js.

**Why Tailwind is currently BROKEN:**

- postcss.config.js uses @tailwindcss/postcss (Tailwind v4) but tailwind.config.js uses the v3 theme.extend format. v4 ignores the JS config by default — so the custom arix.* colors defined there are never generated.
- src/renderer/src/styles/tailwind.css contains the @tailwind directives, but it is NEVER imported anywhere (grep confirms zero imports). Therefore Tailwind utilities are not compiled at all.
- Consequence: the bg-blue-600 / bg-gray-900 classes in the module panels produce NO CSS, so those panels render effectively unstyled/broken. The components/ui/* shadcn tokens resolve to nothing.
- tailwind-merge, class-variance-authority, and all @radix-ui/* packages are installed but UNUSED anywhere (grep: 0 matches). Dead dependencies.

**Token conflict:** tokens.css :root sets --arix-accent: #0a84ff (blue) while tailwind.config.js sets arix.accent: #ff003c (red) and ui.store defaults accentColor/themeMode to #ff003c / opera-gx. Two sources of truth for the same token. The effective accent is red (App forces data-theme=opera-gx), but the :root blue is a latent trap.

**Recommendation (see section 10):** Either (a) properly adopt Tailwind v4 — import tailwind.css, move tokens into CSS @theme, migrate inline styles to utilities, and delete the dead v3 config; or (b) drop Tailwind, standardize on CSS variables + a small utility class set (tokens.css already exists) and a cn() helper. Given the installed deps (cva, tailwind-merge, radix, cmdk), path (a) is strongly preferred.

## 4. Accessibility — 4/10

- Interactive elements rely on onMouseEnter/onMouseLeave for hover (inline), with no :focus-visible and no keyboard focus ring.
- Sidebar/Topbar/RightPanel/DockLayout omit role, aria-label/aria-expanded, and aria-pressed (some present on the keyboard tab, inconsistent).
- Resize handles (RightPanel, BottomActivityPanel) are divs with onMouseDown — no role=separator, no keyboard resize.
- Bottom panel tab bar is a plain button list — should be role=tablist/tab.
- More dropdown and Quick-Settings have no ARIA and no focus trap.
- Color contrast: --arix-text-secondary: rgba(255,255,255,0.6) on dark is borderline; the tokens.css 0.6 / 0.25 alphas on small text risk failing WCAG AA.

**Recommendation:** Adopt Radix primitives (@radix-ui/react-dialog, -dropdown-menu, -tooltip) which are already installed — they handle ARIA/focus traps for free. Add a global :focus-visible outline.

## 5. Performance — 6.5/10

**Strengths**

- Dock layout + sidebar + panels persist to localStorage, giving instant restore with no flicker.
- DockviewReact lazy-renders panels.

**Weaknesses**

- BottomActivityPanel renders heavy modules (Terminal, Editor, Whiteboard, Performance) inside a panel that is often collapsed but still mounted; no virtualization for the jobs list (react-window is installed but unused).
- useKeyboard is global; every keydown likely re-evaluates across many listeners.
- Inline style objects are recreated every render (no useMemo), causing avoidable style recalcs.

## 6. Responsiveness — 5/10

- Flex layout with minWidth:0/minHeight:0 is correct for the desktop shell.
- Below 768px the sidebar is set to width:0; pointer-events:none (tokens.css) — a hard hide, not a drawer. On a narrow window the app loses all navigation.
- RightPanel/BottomPanel auto-collapse below 1000px/600px (good) but there is no tablet/mobile layout or touch affordances. For an Electron desktop app this is acceptable, but the 0px sidebar approach is brittle.

## 7. State Management — 5/10

- Zustand is the right choice and the store shape is reasonable.
- Anti-pattern: persistence is bolted directly into the store via localStorage.getItem/setItem calls inside actions and initializers (e.g., setActiveModule writes arix-active-module; setAccentColor sets a CSS var AND localStorage). This couples the store to the DOM and storage and makes it hard to test/migrate.
- Use zustand/middleware persist instead, with a single partialize map.
- Multiple @ts-ignore / as any casts (useUIStore() as any, window.electron?.ipcRenderer with @ts-ignore) bypass type safety.

## 8. Interaction & Motion — 6/10

- Shell transitions are tasteful (cubic-bezier(0.4,0,0.2,1), 0.2s), glassmorphism via backdrop-filter, shimmer/sync keyframes in globals.css.
- But every animation value is a hardcoded inline constant; there is no shared motion token (Tailwind config DOES define transitionDuration/timingFunction but it is inert — see section 3).
- Drag-to-resize handles work but have no min/max visual affordance beyond the grip icon.

## 9. Command & Keyboard System — 8.5/10 (The bright spot)

- GlobalCommandPalette uses cmdk + fuse.js fuzzy search, Raycast-style inline argument support (CommandArg[]), search history, and previews. Excellent.
- KeyboardShortcutCustomizer lets users remap shortcuts (stored in Zustand/localStorage).
- useKeyboard global hook wires Cmd/Ctrl+K, Ctrl+Space (Spotlight), etc.
- Gap: the command palette is the ONLY escape hatch from the messy sidebar. It should be more prominently surfaced (the Topbar search bar opens it — good — but first-run users aren't told).

## 10. Styling Strategy Recommendation (answers "Tailwind or a better library?")

**Short answer: Tailwind CSS is already your chosen stack — but it is currently misconfigured and non-functional. Do NOT add a different library; finish adopting Tailwind v4 properly.**

Rationale:

- The repo already installs tailwindcss, @tailwindcss/postcss, tailwind-merge, class-variance-authority, and all @radix-ui/* — a textbook shadcn/Tailwind + Radix + cva foundation. These were clearly intended to be the system. Adding MUI, Chakra, or styled-components would duplicate and conflict.
- The shell tokens.css (CSS variables) is actually a good base and maps cleanly onto Tailwind v4 @theme.

**Concrete fix plan (no new deps required):**

1. Import Tailwind. Add import ./styles/tailwind.css (or rename to index.css) to the renderer entry / App.tsx. Without this nothing compiles.
2. Migrate config to v4. Replace tailwind.config.js v3 theme.extend with a CSS @theme block in tailwind.css that re-declares the arix tokens (--color-arix-accent, --color-arix-bg-surface, etc.) so bg-arix-surface, text-arix-secondary work.
3. Delete the default-palette modules blue/gray classes and rewire them to Arix tokens so CRM/CI modules match the shell.
4. Fix components/ui/*: define --primary / --foreground / --accent (or alias them to arix tokens) so the shadcn-style Card/Input/Tabs render. Then actually use them.
5. Adopt cn() (clsx + tailwind-merge) and class-variance-authority for variant-based components — both deps are already present.
6. Use Radix for Dialog, DropdownMenu, Tooltip (deps present) to get ARIA + focus traps free, replacing the hand-rolled click-outside dropdowns.
7. Migrate inline styles to utility classes incrementally, starting with Sidebar/Topbar/RightPanel. Keep tokens.css as the token layer, not a class library.
8. Single source of truth for accent: remove the :root blue in tokens.css or make it match; drive accent solely from the theme + store.

This converts three broken systems into one coherent, type-safe, accessible design system — and unlocks the dead dependencies you already paid for.

---

## Prioritized Action Plan

| Priority | Item                                                                | Effort | Impact   |
| -------- | ------------------------------------------------------------------- | ------ | -------- |
| P0       | Import tailwind.css + migrate to v4 @theme (fix broken styling)     | M      | Critical |
| P0       | Unify accent token (remove :root blue vs config red conflict)       | S      | High     |
| P1       | Sidebar search + collapse developer-layer modules by default        | M      | High     |
| P1       | Replace RightPanel 20-case switch with per-module inspector content | L      | High     |
| P1       | Adopt Radix for Dialog/Dropdown/Tooltip (a11y)                      | M      | High     |
| P2       | Use zustand/persist instead of inline localStorage                  | M      | Med      |
| P2       | Virtualize BottomActivityPanel job list (react-window)              | S      | Med      |
| P2       | Add :focus-visible global + ARIA roles to tab bars/resize handles   | M      | Med      |
| P3       | Remove 8 phantom ModuleName entries / dead deps if unused           | S      | Low      |
| P3       | Responsive sidebar as drawer (not width:0 hide)                     | S      | Low      |

**Validation after changes:** npx tsc --noEmit and npx eslint must pass (per project facts both currently pass at 0 errors); verify modules render with the Arix theme, not default blue/gray.

---

_Audit produced from direct source inspection of src/renderer/src/ (layout, stores, styles, shared, modules) and root config (package.json, tailwind.config.js, postcss.config.js). No code was modified._
