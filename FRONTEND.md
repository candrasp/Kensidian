# FRONTEND.md — Kensidian

Frontend specification for an Obsidian-style Markdown note-taking app for a **Coding Agent**.
Stack: **Tauri 2 + Vue 3 + TypeScript + Tailwind CSS v4 + Lucide + Font Awesome (brands only) + CodeMirror 6**.

> The application name (**Kensidian**) is only the `APP_NAME` constant in `src/lib/constants.ts`. Change it in that single place.

---

## 0. How to Use This Document

1. This document is the **single source of truth for the frontend**. The backend (Rust) is in `BACKEND.md`; the IPC contract in **§12** must be identical in both documents.
2. If there is a conflict between sections, priority order is: **§1 Principles → §12 IPC Contract → other sections**.
3. Work **sequentially by Phase (§17)**. Do not jump to the next phase's features before the current phase's "Done when" criteria are met.
4. **MUST** = exact requirement. **FORBIDDEN** = disallowed under any circumstances. **OPTIONAL** = may be omitted.
5. Values labeled **(reference)** are starting points measured from Obsidian screenshots. They may be calibrated **once** via design tokens in §5, and **must not** be hardcoded in components.
6. If something is not specified, follow Obsidian desktop behavior. When in doubt, choose the **simpler and lower-RAM** option, then record it in `DECISIONS.md`.

---

## 1. Goals, Principles, and Non-Goals

### 1.1 Goal
A desktop note-taking application based on **folders (vaults) containing `.md` files**, with an Obsidian-like UI (layout, modals, colors), used to **store and read AI agent outputs** as well as human notes.

### 1.2 Principles (MUST)
1. **Lightweight.** The main reason this app exists: Obsidian (Electron) uses >300 MB RAM. See budget in §14.
2. **Markdown files are the source of truth.** The frontend does not store note content elsewhere.
3. **The frontend does not touch the filesystem.** All reads/writes go through IPC (§12). FORBIDDEN to use `@tauri-apps/plugin-fs` in the frontend.
4. **Untrusted content.** Note contents may be written by agents. Render Markdown **without raw HTML** (§10.3).
5. **Obsidian-like**: layout, dimensions, modals, colors, keyboard shortcuts.
6. **Indonesian UI**, all text via `src/lib/i18n/id.ts` (§16.2).
7. **Fully offline.** Fonts, icons, and all assets are bundled locally. FORBIDDEN to load anything from a CDN.

### 1.3 Non-Goals (FORBIDDEN in v1)
- Community plugin / theme system
- Sync / publish / collaboration
- Canvas, whiteboard, graph view (graph view = future phase idea outside this document)
- Mobile version
- Text color / background / text alignment (`align`) in the toolbar: pure Markdown does not support them and HTML is disabled for security

---

## 2. Tech Stack (MUST)

| Need | Library | Notes |
|---|---|---|
| Desktop shell | `@tauri-apps/api` v2, `@tauri-apps/plugin-opener`, `@tauri-apps/plugin-dialog` | Custom window without OS decorations |
| Framework | Vue 3.5+ `<script setup lang="ts">` | **No Vue Router** (single window, tab-based navigation) |
| Language | TypeScript `strict: true` | FORBIDDEN to use `any` except with an explanatory comment |
| Build | Vite + `@vitejs/plugin-vue` | Package manager: **bun** (pnpm/npm allowed) |
| CSS | **Tailwind CSS v4** via `@tailwindcss/vite` | **No** `tailwind.config.js`; tokens via `@theme` in CSS |
| State | Pinia | Large lists use `shallowRef`, not deep `ref` |
| UI icons | `lucide-vue-next` | Import **per icon**; `stroke-width` 1.75 |
| Brand icons | `@fortawesome/vue-fontawesome` + `@fortawesome/free-brands-svg-icons` + `@fortawesome/fontawesome-svg-core` | **Brands only** (TikTok, YouTube, etc.). Import per icon |
| Editor | CodeMirror 6: `@codemirror/state`, `view`, `commands`, `language`, `lang-markdown`, `search`, `autocomplete`, `@lezer/highlight` | Code-block languages via `@codemirror/language-data` (lazy) |
| View renderer | `markdown-it` + custom plugins (§10) | `html: false` MUST |
| Code highlighting (view) | `highlight.js/lib/core` + limited language list | js, ts, json, bash, python, html(xml), css, yaml, sql, markdown, rust |
| Frontmatter | `yaml` (small parser) | Used by Properties panel |
| Headless components | `reka-ui` (Dialog, DropdownMenu, ContextMenu, Tooltip, Popover) | Styled entirely with Tailwind |
| Utilities | `@vueuse/core`, `@tanstack/vue-virtual` | Virtual scroll for tree & search results |
| Fonts | `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono` | Bundled locally |

### 2.1 Locked Versions (stable as of 14 Nov 2026)
The versions below **must not be changed** unless explicitly requested by the user. `package.json` uses exact versions (no `^`/`~`). Peer dependencies were verified compatible on the date above.

| Package | Version |
|---|---|
| `@tauri-apps/api`, `@tauri-apps/cli` | 2.12.4 |
| `@tauri-apps/plugin-opener` / `plugin-dialog` | 2.7.3 / 2.8.4 |
| `vue` | 3.5.45 |
| `typescript` / `vue-tsc` | 7.0.2 / 3.3.14 |
| `vite` / `@vitejs/plugin-vue` | 8.3.8 / 6.0.11 |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 |
| `pinia` | 4.1.0 |
| `lucide-vue-next` | 1.0.0 |
| `@fortawesome/fontawesome-svg-core`, `free-brands-svg-icons` | 7.3.1 |
| `@fortawesome/vue-fontawesome` | 3.3.3 |
| `@codemirror/state` / `view` / `commands` | 6.7.6 / 6.43.15 / 6.11.1 |
| `@codemirror/language` / `lang-markdown` / `language-data` | 6.13.1 / 6.5.2 / 6.5.2 |
| `@codemirror/search` / `autocomplete` | 6.7.2 / 6.20.4 |
| `@lezer/highlight` | 1.2.5 |
| `markdown-it` / `@types/markdown-it` | 15.0.3 / 14.2.0 |
| `highlight.js` / `yaml` | 11.12.0 / 2.9.1 |
| `reka-ui` | 2.11.0 |
| `@vueuse/core` / `@tanstack/vue-virtual` | 15.0.0 / 3.13.52 |
| `@fontsource-variable/inter`, `jetbrains-mono` | 5.3.0 |

Note: the minor version of `@tauri-apps/*` (2.12) must match the Rust `tauri` crate in `src-tauri` (`BACKEND.md`).

**FORBIDDEN**: Monaco, Element Plus/Vuetify/PrimeVue/other heavy UI component libraries, `vue-i18n`, full Lodash, moment/dayjs (use `Intl`), Shiki, state libraries other than Pinia, CSS-in-JS.

---

## 3. Project Setup and Configuration

### 3.1 Initialization
All versions are **locked exactly** (no `^`/`~`) per §2.1. The `--exact` flag is required so `package.json` does not use ranges. Each command is written **on a single line** (no `\` continuation) so it works in cmd, PowerShell, and bash.
```bash
bun create tauri-app kensidian --template vue-ts
cd kensidian
```
1. Lock template-provided packages to §2.1 versions:
```bash
bun add --exact vue@3.5.45 @tauri-apps/api@2.12.4
bun add -d --exact @tauri-apps/cli@2.12.4 vite@8.3.8 @vitejs/plugin-vue@6.0.11 typescript@7.0.2 vue-tsc@3.3.14
```
2. Application dependencies:
```bash
bun add --exact pinia@4.1.0 reka-ui@2.11.0 @vueuse/core@15.0.0 @tanstack/vue-virtual@3.13.52 markdown-it@15.0.3 yaml@2.9.1 highlight.js@11.12.0 lucide-vue-next@1.0.0
bun add --exact @fortawesome/fontawesome-svg-core@7.3.1 @fortawesome/vue-fontawesome@3.3.3 @fortawesome/free-brands-svg-icons@7.3.1 @fontsource-variable/inter@5.3.0 @fontsource-variable/jetbrains-mono@5.3.0
bun add --exact @codemirror/state@6.7.6 @codemirror/view@6.43.15 @codemirror/commands@6.11.1 @codemirror/language@6.13.1 @codemirror/lang-markdown@6.5.2 @codemirror/language-data@6.5.2 @codemirror/search@6.7.2 @codemirror/autocomplete@6.20.4 @lezer/highlight@1.2.5
bun add --exact @tauri-apps/plugin-opener@2.7.3 @tauri-apps/plugin-dialog@2.8.4
bun add -d --exact tailwindcss@4.3.5 @tailwindcss/vite@4.3.5 @types/markdown-it@14.2.0
```

### 3.2 `vite.config.ts`
```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 500 },
})
```

**`tsconfig.json`**: the `@/*` alias must also be registered for TypeScript (the alias in `vite.config.ts` is only known to Vite). Add **only** the `paths` block to the template's default `compilerOptions`; leave other options unchanged:
```json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```
- **FORBIDDEN** to use `baseUrl`: removed in TypeScript 7 (error `TS5102`). `paths` with `./src/*` prefix is sufficient.
- `strict: true` remains enabled. If `import.meta.env` is not recognized, ensure `src/vite-env.d.ts` (containing `/// <reference types="vite/client" />`) exists and is included in `include`.

### 3.3 `src-tauri/tauri.conf.json` (window section — MUST)
```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Kensidian",
  "identifier": "app.kensidian.desktop",
  "build": {
    "beforeDevCommand": "bun run dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "bun run build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "Kensidian",
        "width": 1200,
        "height": 800,
        "minWidth": 720,
        "minHeight": 480,
        "maximized": true,
        "decorations": false,
        "shadow": true,
        "resizable": true,
        "visible": false,
        "backgroundColor": "#1e1e1e"
      }
    ],
    "security": {
      "csp": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: asset: http://asset.localhost; font-src 'self' data:; connect-src 'self' ipc: http://ipc.localhost",
      "assetProtocol": { "enable": true, "scope": [] }
    }
  }
}
```
Required behavior:
- `maximized: true` → **window immediately fills the screen on launch**.
- `decorations: false` → OS title bar removed; frontend renders its own `TitleBar` (§7.1).
- `visible: false` + `backgroundColor` → window is shown only after Vue finishes mounting, **without a white flash** (see §3.5).
- `assetProtocol.scope` is left empty; the backend dynamically adds scope to the currently open vault folder (see `BACKEND.md`). Images in notes are loaded via `convertFileSrc`.

### 3.4 `src-tauri/capabilities/default.json`
```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "core:window:allow-show",
    "core:window:allow-minimize",
    "core:window:allow-toggle-maximize",
    "core:window:allow-is-maximized",
    "core:window:allow-close",
    "core:window:allow-destroy",
    "core:window:allow-start-dragging",
    "core:window:allow-set-title",
    "opener:default",
    "dialog:default"
  ]
}
```

### 3.5 `src/main.ts` (MUST follow order)
```ts
import { createApp, nextTick } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './styles/main.css'
import { isTauri } from '@/lib/ipc'
import { useSettingsStore } from '@/stores/settings'

const app = createApp(App)
app.use(createPinia())
await useSettingsStore().load()   // apply theme/font BEFORE mount (prevent flash)
app.mount('#app')

await nextTick()
if (isTauri) {
  const { getCurrentWindow } = await import('@tauri-apps/api/window')
  await getCurrentWindow().show()
}
```
Production additions (MUST, only when `import.meta.env.PROD`):
- Default `contextmenu` is prevented across the document (we use our own `ContextMenu.vue`), **except** on `<input>`/`<textarea>`.
- `F5`, `Ctrl+R`, `Ctrl+Shift+R`, `F12`, `Ctrl+P` (browser defaults) are prevented; `Ctrl+P` is used by Command Palette.
- `user-select: none` for UI chrome; `user-select: text` only in `.cm-content`, `.view-content`, and inputs.

### 3.6 `index.html`
```html
<!doctype html>
<html lang="id" data-theme="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Kensidian</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```
`data-theme="dark"` on HTML prevents theme flash. The `settings` store overrides it when loaded.

---

## 4. Folder Structure (MUST match exactly)

```
src/
  main.ts
  App.vue
  styles/
    main.css            # @import tailwind, tokens, @theme, base
    editor.css          # CodeMirror + view prose
    fonts.css           # @fontsource imports
  lib/
    constants.ts        # APP_NAME, file size limits, etc.
    ipc/
      index.ts          # exports `ipc` (Tauri or mock) + isTauri
      types.ts          # all IPC contract types (§12)
      tauri.ts          # typed invoke() implementation
      mock.ts           # in-memory implementation for browser dev
    markdown/
      render.ts         # markdown-it factory
      wikilink.ts       # [[...]] and ![[...]] rules
      highlightMark.ts  # ==text== rule
      frontmatter.ts    # split + parse YAML
      highlight.ts      # highlight.js core + languages
    editor/
      createEditor.ts   # create single EditorView
      statePool.ts      # LRU EditorState per tab (§9.3)
      theme.ts          # CM theme from CSS tokens
      commands.ts       # toggleBold, setHeading, etc.
      wikilinkComplete.ts
      livePreview.ts    # Phase 5
    icons/
      registry.ts       # allowed icon list (§5.8)
    i18n/id.ts
    keymap.ts           # centralized shortcut definitions
    path.ts             # vault-relative path utils ('/' separator) + name validator
    fuzzy.ts            # fuzzy subsequence matching (palette, quick switcher)
    format.ts           # number/date formatting via Intl
  stores/
    vault.ts  tabs.ts  ui.ts  settings.ts  commands.ts  toasts.ts  sync.ts
  composables/
    useResizable.ts  useShortcuts.ts  useAutosave.ts  useVaultEvents.ts  useRovingFocus.ts
  components/
    layout/  AppShell.vue  TitleBar.vue  LeftSidebar.vue  SidebarTabs.vue
             FileToolbar.vue  SidebarFooter.vue  ResizeHandle.vue
             StatusBar.vue  RightSidebar.vue  WelcomeScreen.vue
    tree/    FileTree.vue  FileTreeItem.vue  ItemIcon.vue
    tabs/    TabBar.vue  TabItem.vue  NewTabPage.vue
    pane/    NavHeader.vue  FormatToolbar.vue  EditorPane.vue  ViewPane.vue
             PropertiesPanel.vue  ConflictBanner.vue
    search/  SearchPanel.vue
    modals/  ModalHost.vue  CommandPalette.vue  QuickSwitcher.vue
             SettingsModal.vue  SettingsBackup.vue  IconPickerDialog.vue
             PromptDialog.vue  ConfirmDialog.vue  HelpModal.vue
    ui/      IconButton.vue  Tooltip.vue  ContextMenu.vue  DropdownMenu.vue
             Toast.vue  Kbd.vue  Toggle.vue  SelectBox.vue
src-tauri/               # outside scope of this document (BACKEND.md)
```

Rules:
- One component per file, **PascalCase** name, `<script setup lang="ts">` first, then `<template>`. No `<style>` unless strictly necessary (prefer Tailwind utilities).
- Import alias `@/` for `src/`.
- Components in `modals/` and `SettingsModal` MUST be loaded with `defineAsyncComponent` (code-splitting).

---

## 5. Design System

### 5.1 Color tokens (`src/styles/main.css`)

**MUST** pattern: raw values per theme in `:root[data-theme]`, then registered into Tailwind via `@theme inline`. That way **no `dark:` prefix** is needed in components; switching themes only changes the `data-theme` attribute.

```css
@import "tailwindcss";
@import "./fonts.css";

/* ---------- 1. Raw values per theme ---------- */
:root,
:root[data-theme="dark"] {
  color-scheme: dark;
  --bg-app:        #1e1e1e;   /* main background (editor) */
  --bg-panel:      #262626;   /* sidebar, tab bar, status bar */
  --bg-panel-alt:  #2a2a2a;
  --bg-code:       #161616;   /* code blocks */
  --bg-hover:      rgba(255,255,255,.06);
  --bg-selected:   rgba(255,255,255,.10);
  --bg-scrim:      rgba(0,0,0,.60);   /* dark backdrop behind modals */
  --line:          #363636;           /* border */
  --line-strong:   #4a4a4a;
  --fg:            #dadada;
  --fg-muted:      #999999;
  --fg-faint:      #666666;
  --accent:        #7f6df2;           /* hsl(254 80% 68%) */
  --accent-hover:  #9486f5;
  --accent-soft:   rgba(127,109,242,.20);
  --accent-fg:     #ffffff;
  --danger:        #fb464c;
  --success:       #44cf6e;
  --warning:       #e0ac00;
  --selection:     rgba(127,109,242,.35);

  /* headings in view/editor (calibrated from screenshot) */
  --h1: #7c9cff;
  --h2: var(--fg);  --h3: var(--fg);  --h4: var(--fg);  --h5: var(--fg);  --h6: var(--fg-muted);

  /* code syntax (single set used by CodeMirror and highlight.js) */
  --syn-comment:  #7f848e;
  --syn-keyword:  #c678dd;
  --syn-string:   #98c379;
  --syn-number:   #d19a66;
  --syn-function: #61afef;
  --syn-type:     #e5c07b;
  --syn-heading:  #e8a45a;   /* ### markers in source mode */
  --syn-marker:   #56b6c2;   /* list/quote markers */
  --syn-link:     #7c9cff;
  --syn-meta:     #7f848e;
}

:root[data-theme="light"] {
  color-scheme: light;
  --bg-app: #ffffff;  --bg-panel: #f6f6f6;  --bg-panel-alt: #efefef;  --bg-code: #f3f3f3;
  --bg-hover: rgba(0,0,0,.05);  --bg-selected: rgba(0,0,0,.09);  --bg-scrim: rgba(0,0,0,.35);
  --line: #e0e0e0;  --line-strong: #c8c8c8;
  --fg: #222222;  --fg-muted: #5c5c5c;  --fg-faint: #ababab;
  --accent: #705dcf;  --accent-hover: #5f4cc0;  --accent-soft: rgba(112,93,207,.15);  --accent-fg: #ffffff;
  --danger: #e93147;  --success: #08b94e;  --warning: #bb8a00;  --selection: rgba(112,93,207,.25);
  --h1: #3d5fd4;  --h2: var(--fg); --h3: var(--fg); --h4: var(--fg); --h5: var(--fg); --h6: var(--fg-muted);
  --syn-comment: #8a8f98; --syn-keyword: #a626a4; --syn-string: #50a14f; --syn-number: #986801;
  --syn-function: #4078f2; --syn-type: #c18401; --syn-heading: #c2410c; --syn-marker: #0184bc;
  --syn-link: #3d5fd4; --syn-meta: #8a8f98;
}

/* ---------- 2. Register as Tailwind utilities ---------- */
@theme inline {
  --color-app: var(--bg-app);
  --color-panel: var(--bg-panel);
  --color-panel-alt: var(--bg-panel-alt);
  --color-code: var(--bg-code);
  --color-hover: var(--bg-hover);
  --color-selected: var(--bg-selected);
  --color-scrim: var(--bg-scrim);
  --color-line: var(--line);
  --color-line-strong: var(--line-strong);
  --color-fg: var(--fg);
  --color-fg-muted: var(--fg-muted);
  --color-fg-faint: var(--fg-faint);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-soft: var(--accent-soft);
  --color-accent-fg: var(--accent-fg);
  --color-danger: var(--danger);
  --color-success: var(--success);
  --color-warning: var(--warning);
}

/* ---------- 3. Non-color tokens ---------- */
@theme {
  --font-ui:   "Inter Variable", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-text: "Inter Variable", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono Variable", ui-monospace, "Cascadia Code", Consolas, monospace;

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 16px;

  --shadow-modal: 0 10px 40px rgba(0,0,0,.45);
  --shadow-menu:  0 4px 16px rgba(0,0,0,.35);

  --ease-ui: cubic-bezier(.2,0,0,1);
}

/* ---------- 4. Dimensions (reference) as CSS variables ---------- */
:root {
  --titlebar-h: 32px;
  --header-h: 40px;          /* sidebar tabs row, tab bar, nav header */
  --file-toolbar-h: 36px;
  --footer-h: 40px;
  --statusbar-h: 24px;
  --sidebar-w: 220px;        /* default; controlled by store, not CSS */
  --right-sidebar-w: 280px;
  --tree-row-h: 28px;
  --tree-indent: 16px;
  --file-line-width: 900px;  /* measured ±950px on 1178px pane */
  --icon-s: 16px;
  --icon-m: 18px;
  --icon-stroke: 1.75;
  --font-size-ui-s: 12px;
  --font-size-ui-m: 13px;
  --font-size-ui-l: 15px;
  --font-size-text: 16px;    /* overridden by settings.fontSize */
}
```

**Color calibration:** the values above are Obsidian dark defaults. The theme colors in the reference screenshot look slightly bluish; sample exact values with a color picker on: editor background, sidebar, border, and H1 heading, then **update only in `:root[data-theme="dark"]`**.

### 5.2 Typography

| Element | Font | Size | Weight | Line-height |
|---|---|---|---|---|
| General UI (sidebar, tabs, status) | `--font-ui` | 13px (`ui-m`); status bar 12px (`ui-s`) | 400 | 1.4 |
| Active tab title | `--font-ui` | 13px | 500 | — |
| Note body | `--font-text` | `settings.fontSize` (default 16px) | 400 | 1.5 |
| Code & source mode | `--font-mono` | 0.875em | 400 | 1.6 |
| Command palette input | `--font-ui` | 15px (`ui-l`) | 400 | — |


---


Heading scale (relative to body size): H1 `1.802em` / H2 `1.602em` / H3 `1.424em` / H4 `1.266em` / H5 `1.125em` / H6 `1em`; heading weight 700 (H1–H3) and 600 (H4–H6); top margin `1.2em`, bottom `0.4em`. Colors from `--h1`..`--h6`.

### 5.3 Radius, borders, shadows
- Icon buttons: `rounded-sm` (4px). Inputs & menu items: `rounded-sm`. Toolbar card/pill: `rounded-md` (8px). Modals: `rounded-lg` (10px).
- Borders are always `1px solid var(--line)`. Dividers between panels (sidebar|content) use a 1px border, not shadows.
- Shadows are only for modals (`shadow-modal`) and menus/popovers (`shadow-menu`). All other elements are **flat**.

### 5.4 Icon button interaction (`IconButton.vue`)
- Hit target **28×28px**, icon 16px (`--icon-s`), color `fg-muted`.
- Hover: `bg-hover` + icon color `fg`. Active/toggle-on: `bg-selected` + icon `fg`. Disabled: `opacity-40`, no hover.
- Keyboard focus: `outline: 2px solid var(--accent); outline-offset: 1px` (`:focus-visible` only).
- Props: `icon` (Lucide component), `label` (string, **MUST**, used as `aria-label` and tooltip text), `active?`, `disabled?`, `size?` (`s|m`).
- Tooltip (Reka `Tooltip`): 500ms delay, appears below, bg `panel-alt`, border `line`, 12px text, shows shortcut via `<Kbd>` if present.

### 5.5 Z-index (fixed)
`titlebar 50` · `resize-handle 40` · `dropdown/popover/context-menu 110` · `modal 100` · `tooltip 120` · `toast 130`.

### 5.6 Motion
- Hover/color: `transition-colors duration-100`.
- Modal: fade 100ms (scrim) + scale `0.98→1` 120ms. Sidebar collapse/expand: width 150ms `--ease-ui`.
- Respect `prefers-reduced-motion: reduce` → all durations 0.
- FORBIDDEN: animations >200ms and animations on layout properties other than sidebar width.

### 5.7 Scrollbar
Custom thin scrollbar (WebKit & Firefox): 10px width, thumb `rgba(128,128,128,.3)` (hover `.5`), transparent track, no arrow buttons. Applies globally except format toolbar (hidden).

### 5.8 Icons
- **Lucide** for all UI icons. All allowed icons (including custom folder and file icons) are registered in `src/lib/icons/registry.ts` as a static map `{ name: Component }`. **FORBIDDEN** to dynamically import the entire Lucide package (breaks tree-shaking).
- **Font Awesome** only for folder brand icons. Initial registry examples: `tiktok`, `youtube`, `instagram`, `github`, `x-twitter`, `telegram`, `whatsapp`, `discord`, `figma`.
- Icon reference types stored in data:
```ts
export type IconRef = { set: 'lucide' | 'fa-brands'; name: string }
export type IconColor = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'pink' | 'gray'
export interface ItemStyle { icon?: IconRef; color?: IconColor }   // style for one folder/file; key = relative path ('' = vault root)
```
- Icon not found in registry → fallback `Folder` (no error).
- Icon colors **only** from the 9 `IconColor` names. Per-theme values: `--icon-{name}` in `:root[data-theme]`, registered via `@theme inline` (`text-icon-red` utilities, etc.). No hex in components. Labels (in `id.ts`): Merah, Oranye, Kuning, Hijau, Toska, Biru, Ungu, Merah muda, Abu-abu.

#### UI icon mapping (MUST)
| Function | Lucide |
|---|---|
| Sidebar tabs: Files / Search / Bookmarks | `Folder` / `Search` / `Bookmark` |
| Toggle left sidebar | `PanelLeft` |
| Toggle right sidebar | `PanelRight` |
| New note | `SquarePen` |
| New folder | `FolderPlus` |
| Sort | `ArrowUpDown` |
| Auto-reveal active file | `ScanEye` |
| Collapse all / Expand all | `ChevronsDownUp` / `ChevronsUpDown` |
| Folder chevron | `ChevronRight` (rotated 90° when open) |
| New tab | `Plus` |
| Close tab | `X` |
| Tab list | `ChevronDown` |
| Back / Forward | `ArrowLeft` / `ArrowRight` |
| To view mode / to edit mode | `BookOpen` / `Pencil` |
| More menu | `MoreVertical` |
| Settings | `Settings` |
| Help | `CircleHelp` |
| Switch vault | `ChevronsUpDown` |
| Window: min / max / restore / close | `Minus` / `Square` / `Copy` / `X` |

---
## 6. Layout and Window

### 6.1 Structure (following reference screenshot)

```
┌───────────────────────────────────────────────────────────────┐
│ TitleBar 32px   [ centered title ]             [ _  ▢  ✕ ]    │
├───────────────┬───────────────────────────────────────────────┤
│ SidebarTabs   │ TabBar 40px: [tab][tab][+]      [⌄] [▯panel]  │
│  📁 🔍 🔖  ▯  ├───────────────────────────────────────────────┤
│ FileToolbar   │ NavHeader 40px: [←][→]            [📖] [⋮]    │
│  ✎ 📁+ ⇅ ◎ ⌃  │ FormatToolbar 36px (edit mode only)           │
│               │ ┌───────────────────────────────────────────┐ │
│ FileTree      │ │ EditorPane / ViewPane (own scroll)        │ │
│ (virtual)     │ │   centered content, max --file-line-width │ │
│               │ └───────────────────────────────────────────┘ │
├───────────────┤                      StatusBar 24px (bottom-right)
│ Footer 40px   │                                               │
│ [vault ⇅] ? ⚙ │                                               │
└───────────────┴───────────────────────────────────────────────┘
```

Key notes from the screenshot:
- **No vertical ribbon.** The ribbon's role is replaced by the `SidebarTabs` row inside the left sidebar.
- **StatusBar does not span full width**; it is anchored at the **bottom-right of the main column** (position absolute, `right:0; bottom:0`, `bg-panel`, 1px top and left borders). The content scroll container has `padding-bottom: 32px` so the last line is not covered.
- Sidebar footer (vault name, help, settings) is at the **bottom of the left sidebar**, not in the status bar.
- Right sidebar is **hidden by default** (toggle on the right of TabBar).

### 6.2 `AppShell.vue`
- Root: `div.h-screen.w-screen.flex.flex-col.bg-app.text-fg.overflow-hidden`.
- Contents: `TitleBar` → `div.flex.flex-1.min-h-0` containing `LeftSidebar`, `ResizeHandle`, `main` (column: `TabBar`, pane area `relative flex-1 min-h-0`), `ResizeHandle`, `RightSidebar`.
- `ModalHost`, `Toast` teleported to `body`.
- When `vault.current === null` → render `WelcomeScreen` replacing the entire `div.flex.flex-1` (TitleBar stays).

### 6.3 Resizable sidebars (`ResizeHandle.vue` + `useResizable.ts`)
| Property | Left sidebar | Right sidebar |
|---|---|---|
| Default | 220px | 280px |
| Min | 160px | 200px |
| Max | `min(480px, window.innerWidth - 420px)` | same |
| Collapse | width → 0, `overflow-hidden`, 150ms transition | same |

- Handle hit area **5px** (transparent), visual line **1px** `line`. Hover/drag: line becomes `accent`, cursor `col-resize`.
- Drag uses Pointer Events + `setPointerCapture`; update width via `requestAnimationFrame`; save to store on `pointerup` (not on every move).
- **Double-click** handle = reset to default.
- When left sidebar is collapsed, `TabBar` shows the `PanelLeft` button at its left edge.

---

## 7. Component Specifications

### 7.1 `TitleBar.vue`
- Height `--titlebar-h` (32px), `bg-panel`, 1px `line` bottom border, `data-tauri-drag-region` on the container **and** title element.
- Title (centered, 12px, `fg-muted`, truncate): `{active note name} - {vault name} - {APP_NAME}`. Without active note: `{vault name} - {APP_NAME}`. Without vault: `APP_NAME`. The same title is set via `getCurrentWindow().setTitle()` (300ms debounce) for the taskbar.
- Right: three control buttons, each **46×32px**, 14px icon, **not** a drag-region.
  - Minimize → `win.minimize()`. Maximize/Restore → `win.toggleMaximize()`; `Square` icon when not maximized, `Copy` when maximized (checked via `isMaximized()` + `onResized` listener). Close → `win.close()` (triggers flush flow in §9.4).
  - Hover: `bg-hover`; Close hover specifically `bg-danger` with white icon.
- Double-click title area = toggle maximize.

### 7.2 `SidebarTabs.vue`
- Height `--header-h`, padding `0 8px`, `flex items-center gap-1`.
- Left: 3 `IconButton`s (Berkas `Folder`, Cari `Search`, Bookmark `Bookmark`). Active = `active`. Tooltip: "Berkas", "Cari (Ctrl+Shift+F)", "Bookmark".
- Right (`ml-auto`): `PanelLeft` "Sembunyikan sidebar (Ctrl+\\)".
- `role="tablist"`; left/right arrow navigation (roving tabindex).

### 7.3 `FileToolbar.vue` (only when Berkas tab is active)
- Height 36px, `px-2 gap-1`. Buttons in order: **Catatan baru** (`SquarePen`, Ctrl+N), **Folder baru** (`FolderPlus`), **Urutkan** (`ArrowUpDown`, dropdown), **Buka otomatis file aktif** (`ScanEye`, toggle), **Ciutkan semua** (`ChevronsDownUp`).
- Sort (DropdownMenu, `Check` mark on active option): `Nama (A → Z)`, `Nama (Z → A)`, `Diubah (terbaru → terlama)`, `Diubah (terlama → terbaru)`. **Folders always above files.** Selection saved in `workspace.sortOrder`.
- Auto-reveal active → whenever active tab changes, tree expands the file's parent folders, scrolls to its row, and highlights it.
- Collapse all → clear `expanded`.
- New folder → `PromptDialog` (title "Folder baru", initial value "Folder baru"), created in selected folder (or root).
- New note → create `Tanpa judul.md` (if exists: `Tanpa judul 1.md`, `2`, …) in selected folder (or root), open in active tab **edit mode**, then tree row enters rename mode (input focused, name selected). After Enter/Esc, focus moves to editor.

### 7.4 `FileTree.vue` / `FileTreeItem.vue`
**Data & rendering**
- `FileEntry` loaded **lazily per folder** via `fs_list_dir` when a folder is first opened. Root is loaded when vault opens.
- Flat row list (`visibleRows`) computed from `expanded` + `tree` (Map dir → entries); rendered with `@tanstack/vue-virtual` (overscan 10).
- Only folders and `.md` files are shown in v1. File names are shown **without extension**.
- Row: height **28px**, `padding-left = 8px + depth × 16px`. Content order: chevron (16px box, folders only) → 16px icon (`ItemIcon`: icon + color from `itemStyles[path]`; unstyled folder = `Folder`; file without custom icon = no icon) → name (13px, truncate).
- Hover `bg-hover`; active item (note open in active tab) `bg-selected` + `fg` text; selected item in another tab `bg-hover`.

**Mouse interactions**
- Click folder = toggle. Click file = open in **active tab** (if already open in another tab → focus that tab).
- Ctrl/Cmd+click or middle-click = open in **new tab**.
- Right-click **row** → ContextMenu (right-clicked row becomes menu target):
  - File: `Buka di tab baru`, `Salin path`, `Tampilkan di file manager`, separator, `Ubah ikon…`, `Ubah warna ikon` (submenu), `Hapus ikon`, separator, `Ubah nama` (F2), `Hapus` (danger).
  - Folder: `Catatan baru`, `Folder baru`, separator, `Salin path`, `Tampilkan di file manager`, separator, `Ubah ikon…`, `Ubah warna ikon` (submenu), `Hapus ikon`, separator, `Ubah nama` (F2), `Hapus` (danger). Folders do not have `Buka di tab baru`.
- Right-click **empty tree area** (below last row) → ContextMenu: `Catatan baru`, `Folder baru`, separator, `Ubah ikon…` (target = vault root, path `''`).
- `Catatan baru` / `Folder baru` use the same action as `FileToolbar` buttons (§7.3), with target folder = right-clicked folder, or root for empty area; target folder expands then new row enters inline rename mode.
- "Tampilkan di file manager" calls `reveal_in_file_manager` (§12).
- **Icon styles** (`ItemStyle`, saved per vault via `item_style_set`):
  - `Ubah ikon…` → `IconPickerDialog` (Reka Dialog, lazy-loaded): search field (autofocused) filters registry names, 8-column grid of 20px icons; click icon = save `{ ...oldStyle, icon }` and close. `Batal` button.
  - `Ubah warna ikon` → submenu of 9 `IconColor` colors (12px circle `bg-icon-{name}` + label, checkmark on active color). **Disabled** if item has no icon (file without custom icon). Selecting a color saves `{ ...oldStyle, color }`.
  - `Hapus ikon` → `item_style_set(path, null)`: removes both icon **and** color (reverts to default). **Disabled** if item has no style.
- **Inline rename**: row turns into `<input>` (`.md` extension is not edited). Validation: non-empty, no `\ / : * ? " < > |`, does not end with dot/space, no collision with existing names (case-insensitive). Failure → `danger` input border + error tooltip; pressing Enter again does not send to backend.
- **Delete**: `ConfirmDialog` ("Hapus '{nama}'?", body: "Item dipindahkan ke tempat sampah."), danger button "Hapus". Non-empty folder: show item count if available. Defaults to **trash**, not permanent delete.
- **Drag & drop** (HTML5 DnD): rows `draggable`; target folder highlighted `bg-accent-soft` + `accent` outline; empty tree area = root target; cannot drop onto self/descendants; hovering 600ms over closed folder → auto-expand. Action = `fs_rename(from, to)`. If a tab is open on a moved path → `tabs.renamePath(from, to)`.

**Keyboard interactions** (`role="tree"`, `role="treeitem"`, `aria-expanded`, `aria-level`): ↑/↓ move focus; → open folder / enter first child; ← close folder / go to parent; Enter open file; F2 rename; Delete delete; Home/End first/last.

**Empty state**: vault with no notes → centered text "Vault masih kosong" + "Catatan baru" button.

### 7.5 `SidebarFooter.vue`
- Height 40px, 1px top border, `px-2`, `flex items-center`.
- Left: vault button (`ItemIcon` for `itemStyles['']`, default `Folder`, + 13px vault name, truncate, + `ChevronsUpDown` icon, `rounded-sm hover:bg-hover`). Click → DropdownMenu (expands upward): recent vaults list (checkmark on active), separator, `Buka folder sebagai vault…`, `Buat vault baru…`.
- Right (`ml-auto`): `CloudUpload` "Sinkronkan ke R2" (§7.15), `CircleHelp` "Bantuan" → `HelpModal`; `Settings` "Pengaturan (Ctrl+,)" → `SettingsModal`.

### 7.6 `TabBar.vue` / `TabItem.vue`
- Bar: height 40px, `bg-panel`, `px-2 pt-1.5`, 1px `line` bottom border.
- Tab: height 32px, `px-3`, `rounded-t-md`, `min-w-[80px] max-w-[200px]`, equal-width flex-shrink down to min, then bar **scrolls horizontally** (vertical mouse wheel converted to `scrollLeft`, no visible scrollbar).
  - Active: `bg-app`, 1px `line` border (no bottom border), `fg` text weight 500. Inactive: transparent, `fg-muted` text, hover `bg-hover`.
  - Title = filename without extension; empty tab = "Tab baru". Tooltip = full path.
  - 16px `X` button on the right; shown on hover/active. When `dirty`, a 6px `fg-muted` dot replaces `X` until hovered.
  - Middle-click = close. Drag to reorder (HTML5 DnD, 2px `accent` insertion indicator).
  - Right-click: `Tutup`, `Tutup tab lain`, `Tutup tab di kanan`, `Salin path`, `Tampilkan di sidebar`.
- After tabs: `Plus` button "Tab baru (Ctrl+T)".
- Far right (`ml-auto`): `ChevronDown` "Daftar tab" (DropdownMenu of all tabs; checkmark on active) and `PanelRight` "Sidebar kanan".
- `role="tablist"`/`role="tab"`, `aria-selected`.

### 7.7 `NewTabPage.vue`
Tab without a file. Vertically & horizontally centered content, gap 12px, 15px text, `accent` color (hover underline), order: `Buat catatan baru` (Ctrl+N) · `Buka catatan` (Ctrl+O) · `Lihat berkas terbaru` (expands max 5 items from `workspace.recent`) · `Tutup` (Ctrl+W).

### 7.8 `NavHeader.vue`
- Height 40px, `bg-app`, no border, `px-3`. Shown only when active tab has a file.
- Left: `ArrowLeft` "Kembali (Ctrl+Alt+←)" and `ArrowRight` "Maju (Ctrl+Alt+→)"; disabled when tab history is empty. Center empty (following screenshot).
- Right: mode button and `MoreVertical`.
  - Edit mode → `BookOpen` icon, tooltip "Beralih ke mode view (Ctrl+E)". View mode → `Pencil` icon, tooltip "Beralih ke mode edit (Ctrl+E)".
  - `⋮` menu: `Cari di catatan` (Ctrl+F, edit only), `Mode source`/`Mode live preview` (edit only), `Bookmark`, `Salin path`, `Tampilkan di sidebar`, `Tampilkan di file manager`, separator, `Hapus catatan` (danger).

### 7.9 `FormatToolbar.vue`
- **Shown only** when tab is in edit mode **and** `settings.showFormatToolbar`. Container: `mx-3 mb-2 h-9 rounded-md border border-line bg-panel px-1.5 flex items-center justify-between overflow-x-auto` (scrollbar hidden, inner `min-w-max`).
- All buttons `IconButton size="s"`; those with a small `ChevronDown` 10px = dropdown. Each action calls a function in `lib/editor/commands.ts` on the active `EditorView` then returns focus to the editor.
- Order and actions (MUST):

| ID | Icon | Label | Action | Shortcut | Phase |
|---|---|---|---|---|---|
| undo | `Undo2` | Urungkan | history undo | Mod-Z | 3 |
| redo | `Redo2` | Ulangi | history redo | Mod-Shift-Z / Mod-Y | 3 |
| clear | `Eraser` | Hapus format | strip `** * ~~ == ` ` ` and `<u>` on selection; remove `#` prefix on line | — | 3 |
| h2 | text "H2" | Judul 2 | toggle `## ` on line | — | 3 |
| h3 | text "H3" | Judul 3 | toggle `### ` | — | 3 |
| hn | text "Hn" ▾ | Judul lain | dropdown: Paragraf, H1, H4, H5, H6 | — | 3 |
| bold | `Bold` | Tebal | toggle `**` | Mod-B | 3 |
| italic | `Italic` | Miring | toggle `*` | Mod-I | 3 |
| strike | `Strikethrough` | Coret | toggle `~~` | Mod-Shift-X | 3 |
| underline | `Underline` | Garis bawah | toggle `<u>…</u>` | Mod-U | 3 |
| highlight | `Highlighter` | Sorot | toggle `==` | Mod-Shift-H | 3 |
| code | `Code` | Kode inline | toggle `` ` `` | — | 3 |
| codeblock | `SquareCode` | Blok kode | insert ```` ``` ```` block | — | 3 |
| link | `Link` | Tautan | wrap selection `[teks](url)`, cursor/selection on `url` | Mod-K | 3 |
| table | `Table` | Tabel | insert 3-column × 2-row template | — | 3 |
| task | `ListChecks` | Daftar tugas | toggle `- [ ] ` | — | 3 |
| list | `List` ▾ | Daftar | dropdown: Bullet `- `, Bernomor `1. `, Tugas, Kutipan `> ` | — | 3 |
| focus | `Maximize2` / `Minimize2` | Mode fokus | toggle `ui.focusMode` (hide both sidebars and TabBar; Esc exits) | F11 | 3 |

- Inline toggle behavior: if selection is already wrapped in markers → unwrap; if selection is empty → insert marker pair with cursor in the middle; if cursor is inside a word → wrap that word.
- Active button state (B/I highlighted when cursor is on bold/italic text) **OPTIONAL** (Phase 6).
- **Not built** (see §1.3): font color, background color, text alignment, superscript/subscript, comments, "format painter". Attachment (`Paperclip`) **OPTIONAL**, outside v1.

### 7.10 `EditorPane.vue` and `ViewPane.vue`
- One pane displays one active tab; `EditorPane` and `ViewPane` are switched via `v-if` based on `tab.mode` (not `v-show`: unmount unused DOM to save RAM).
- **EditorPane**: scrolling is handled by CodeMirror's `.cm-scroller` (so CM line virtualization works), not an outer div. Content width is set on `.cm-content`: `max-width: var(--file-line-width); margin: 0 auto; padding: 16px 32px 48px`.
- **ViewPane**: `.view-content` div scrolls itself, `mx-auto w-full max-w-(--file-line-width) px-8 pt-4 pb-12`.
- When `settings.readableLineLength === false` → `max-width: none` and horizontal padding 48px.
- Scroll position is saved per tab (`TabState.scrollTop`) and restored when the tab is activated.

### 7.11 `StatusBar.vue`
- Height 24px, 12px, `fg-muted`, `flex items-center gap-3 px-2`. Shown only when there is an active note.
- Items (left → right): `{n} backlink` (click opens right sidebar Backlink tab; Phase 5, non-interactive before then), `{n} kata`, `{n} karakter`, file watcher indicator (8px dot `success` if `vault.watching`, `fg-faint` otherwise; tooltip "Memantau perubahan file" / "Pemantau file tidak aktif").
- Numbers formatted with `Intl.NumberFormat('id-ID')` (e.g. `3.131`).
- Words = `text.trim() ? text.trim().split(/\s+/).length : 0`; characters = `text.length`. Computed from **entire content** (including frontmatter). Edit mode: 300ms debounce from CM document. Documents >500,000 characters: display "—".
- Obsidian's "Sync" dot is **replaced** by the watcher indicator above (customization point).

### 7.12 `WelcomeScreen.vue`
Shown only when there is no active vault (first launch or last vault not found). Centered card 440px wide, `bg-panel`, border, `rounded-lg`, `p-8`: `APP_NAME` title (24px, 600), short text, primary button `Buka folder sebagai vault` (bg `accent`, text `accent-fg`), secondary button `Buat vault baru` (border `line`), then recent vaults list (click = open). **If `vault_get_current()` returns a vault, this screen is skipped and the app opens that vault directly.**

### 7.13 Modals

**`ModalHost.vue`**: one active modal from `ui.modal`; `ConfirmDialog`/`PromptDialog` may stack on top of another modal. Scrim `bg-scrim`; close with Esc or clicking scrim. Focus is trapped inside (Reka Dialog) and restored to the previous element on close. Animations §5.6.

**`CommandPalette.vue`** (Ctrl+P)
- Width `min(700px, 90vw)`, `top: 15vh`, `rounded-lg`, `bg-app`, border `line`, `shadow-modal`.
- 44px borderless input, 15px, placeholder "Ketik perintah…". List `max-h-[50vh]`, 36px rows: icon (optional) + name + `Kbd` shortcut on the right. Selected row `bg-selected`.
- Filter: fuzzy subsequence in `lib/fuzzy.ts` (score: word start > consecutive > scattered). ↑/↓ select, Enter run, Esc close. Footer 28px, 12px `fg-faint`: `↑↓ pilih · ↵ jalankan · esc tutup`.
- Source: `stores/commands.ts` with shape `{ id, name, icon?, shortcut?, when?: () => boolean, run: () => void | Promise<void> }`. Commands with `when()` false are hidden.

**`QuickSwitcher.vue`** (Ctrl+O)
- Same shell as CommandPalette; placeholder "Cari catatan…".
- Source: `vault.noteIndex` (from `vault_list_notes`), fuzzy-matched on **name** then path. Row: name (bold) + parent folder (`fg-muted`, right). Max 50 rows. Empty query → show `workspace.recent`.
- Enter = open in active tab; Ctrl+Enter = new tab. If query has no exact match, last row `Buat "{query}"` creates a new note (name sanitized per §7.4 rules).

**`SettingsModal.vue`** (Ctrl+,)
- Size `w-[min(1000px,92vw)] h-[min(700px,86vh)]`, `rounded-lg`. Left nav 220px `bg-panel` + right border; right scrollable content `p-8`. `X` button top-right.
- Sections: **Umum**, **Editor**, **Tampilan**, **Cadangan** (R2, §7.15), **Pintasan** (read-only, from `keymap.ts`), **Tentang** (version, `APP_NAME`).
- Setting row: left name (14px) + description (12px `fg-muted`), right control; 1px `line` bottom border between rows, 12px vertical padding.
- Full settings list is in §11.1 (`Settings`). Changes **apply immediately** and auto-save (400ms debounce). Exception: **Cadangan** section uses an explicit `Simpan` button (§7.15).

**`PromptDialog.vue`**: width 420px; title, label, input, inline error message (`danger`), `Batal` & `OK` buttons. Props: `title`, `label`, `initial`, `validate(v): string | null`, `confirmText`. Enter = OK.

**`ConfirmDialog.vue`**: width 420px; title, message, `Batal` & confirm button (`danger` if `danger: true`). Initial focus on `Batal` for danger actions.

**`HelpModal.vue`**: grouped list of all shortcuts (from `keymap.ts`), plus app version.

### 7.14 Common UI Components
- **`ContextMenu` / `DropdownMenu`** (Reka): min width 200px, `bg-panel-alt`, border `line`, `rounded-md`, `shadow-menu`, 4px padding. 28px items, `px-2`, `rounded-sm`, 16px left icon, 13px label, `Kbd` shortcut right; highlight `bg-hover`; `danger` variant colored `danger`; 1px `line` separator with 4px margin.
- **`Toast`**: top-right below TitleBar, width 320px, max 3 stacked, `bg-panel-alt` + border + `rounded-md`, auto-dismiss 4s (errors 8s), types `info|success|error` with colored left icon. API: `useToasts().push({ type, message })`.
- **`Kbd`**: `font-mono text-[11px] px-1 rounded-sm border border-line bg-panel-alt text-fg-muted`; `Mod` displayed as `Ctrl` (Win/Linux) or `⌘` (macOS).
- **`Toggle`**: 36×20px, on `bg-accent`, off `bg-line-strong`, 16px white knob.
- **`SelectBox`**: 28px button `rounded-sm border border-line bg-panel` + Reka dropdown.
- **`PropertiesPanel`** (Phase 5, view mode): collapsible `Properti` block above content when frontmatter is present. Rows `key` (`fg-muted`) → `value`; `tags` rendered as chips `rounded-full bg-accent-soft text-accent px-2 text-xs`. Read-only.
- **`ConflictBanner`**: above pane; `bg-warning/15`, bottom border `warning`; text "File ini diubah di luar aplikasi."; buttons `Muat ulang dari disk`, `Timpa dengan versi saya`, `Simpan sebagai salinan`.

### 7.15 Cloudflare R2 Backup (UI)
**One-way** backup (local → R2) and **manual only**: no auto-sync (not on save, close, or schedule). Frontend never contacts R2; everything goes through IPC (§12.3, §12.4), so CSP `connect-src` stays unchanged.

**Button in `SidebarFooter`** (`IconButton`, `CloudUpload` icon):
- Disabled when no vault is open.
- Not configured (`!config.hasCredentials` or `endpoint`/`bucket` empty): click opens `SettingsModal` at **Cadangan** section.
- Ready: click calls `sync_start`. While `running`, icon becomes `LoaderCircle` (`animate-spin`, only while running), tooltip `Menyinkronkan… {done}/{total}`; click calls `sync_cancel` (safe, resumable).
- Idle tooltip: `Sinkronkan ke R2` + line `Terakhir: {date}` (`Intl.DateTimeFormat('id-ID')`) if `lastResult` exists.
- Finished (`sync:finished`) → toast: `ok` "Sinkron selesai: {uploaded} file diunggah, {unchanged} tidak berubah."; `partial` "Sinkron selesai dengan {n} masalah." (`warning` type); `cancelled` "Sinkron dibatalkan."; `failed` message per `error` (§15.2).

**`Cadangan` section (`SettingsBackup.vue`)**, setting rows per §7.13:
- `Endpoint R2` (text, placeholder `https://<account-id>.r2.cloudflarestorage.com`), `Bucket`, `Awalan folder di bucket` (optional; when first filled, initial value = vault name).
- `Access Key ID` and `Secret Access Key` (`type="password"`, `autocomplete="off"`). If `hasCredentials`, fields are empty and show "Tersimpan"; secret is **never** sent back from backend. Buttons `Simpan kredensial` (`sync_credentials_set`) and `Hapus kredensial` (`ConfirmDialog`, `sync_credentials_clear`).
- Buttons `Simpan` (`sync_config_save`) and `Tes koneksi` (`sync_test`; inline result: green "Terhubung" or error message §15.2).
- Info text (12px `fg-muted`): "Cadangan menyalin file ke R2 secara manual, satu arah. File yang dihapus di komputer tidak dihapus dari R2."
- **Sinkron terakhir** box: timestamp, uploaded/unchanged counts, and collapsible `issues` list (max 50 rows, remainder "dan {n} lainnya").

**`stores/sync.ts` (`useSyncStore`)**: state `config: SyncConfig | null`, `running`, `progress: SyncProgress | null`, `lastResult: SyncResult | null`. Actions: `loadConfig()`, `saveConfig(input)`, `setCredentials(id, secret)`, `clearCredentials()`, `test()`, `start()`, `cancel()`, `refresh()` (`sync_status`). `listen('sync:progress')` and `listen('sync:finished')` are registered once at boot. `loadConfig()` + `refresh()` are called whenever a vault opens. Secrets live only in form component state and are cleared immediately after `setCredentials` completes.

---

## 8. Edit Mode and View Mode

| Aspect | **view** mode | **edit** mode |
|---|---|---|
| Component | `ViewPane` | `EditorPane` (CodeMirror 6) |
| Content | Rendered HTML (§10), read-only | Raw Markdown, editable |
| Format toolbar | hidden | shown (if enabled) |
| Icon in NavHeader | `Pencil` | `BookOpen` |
| Text selection | allowed | allowed |

Rules (MUST):
1. Mode is stored **per tab** (`TabState.mode`). New tabs from opened files use `settings.defaultNoteMode` (**default: `view`**). Newly created notes use `edit`.
2. Switching modes: NavHeader button, **Ctrl+E**, or "Alihkan mode edit/view" command. Switching modes **saves first** (flushes autosave) if `dirty`.
3. Scroll position is preserved proportionally (`scrollTop / scrollHeight`) when switching modes.
4. Edit sub-modes: **Source** (v1 default) and **Live Preview** (Phase 5). Global choice in `settings.editMode`, toggleable via `⋮` menu.
5. **View mode receives live updates**: when a file changes on disk (e.g. written by an agent) and the tab is in view mode or not `dirty`, content is silently reloaded while preserving scroll position (§15).
6. View mode: internal wikilink → open in active tab (Ctrl+click = new tab); `http(s)`/`mailto` links → `openUrl` (plugin-opener); unresolved wikilinks styled `.is-unresolved`, click → `ConfirmDialog` "Buat catatan '{nama}'?".
7. View mode: task list checkboxes are **clickable** and write back to the file (Phase 5), using the `data-line` attribute (§10.2).

---

## 9. Editor (CodeMirror 6)

### 9.1 Instance and state pool
- **Only one `EditorView`** for the entire app, created when the first edit-mode tab appears, and `destroy()`ed if no edit tab is active for >60 seconds.
- Each tab stores its `EditorState` in `statePool.ts` (LRU, max **8**). Switching tabs: save old tab's state, `view.setState(newTabState)` (undo history preserved). Tabs outside the 8 most recent lose undo history and are recreated from content when activated.

### 9.2 Extensions (MUST)
`history`, `drawSelection`, `highlightActiveLine` (`bg-hover` color), `EditorView.lineWrapping`, `closeBrackets` (`[ ( { \` " '`), `markdown({ base: markdownLanguage, codeLanguages })` with `insertNewlineContinueMarkup` on Enter, `syntaxHighlighting` with `HighlightStyle` from `--syn-*` tokens, `autocompletion` (wikilink source only), `search`, keymaps: `defaultKeymap`, `historyKeymap`, `searchKeymap`, `closeBracketsKeymap`, format shortcuts (§7.9), Tab = `indentMore`, Shift-Tab = `indentLess`. Mutable options use **Compartment**: theme/font size, line numbers, spellcheck (`contentAttributes`), edit sub-mode.
- CM theme (`theme.ts`) reads CSS tokens via `var(--...)` so switching themes does not rebuild the editor. Cursor: 2px `accent`; selection: `--selection`; active line: `--bg-hover`; gutter (when enabled): `fg-faint`, no background.
- Source mode styling: heading markers `#` in `--syn-heading`, list/quote markers `--syn-marker`, inline code in `--font-mono` with `bg-code`, code blocks use languages from `language-data` (lazy-loaded).

### 9.3 Document synchronization
- FORBIDDEN to copy the full text into Pinia on every keystroke. The store only holds `dirty` and `docVersion` (counter). Text is read from `view.state.doc.toString()` when needed (save, word count).

### 9.4 Autosave (`useAutosave.ts`)
- Triggers: `settings.autosaveMs` debounce (default 1000ms) after last change; **also** on: Ctrl+S, tab switch, mode switch, window blur, and window close.
- Saving: `note_write(path, content, expectedMtime)`; `tab.mtime` is always populated when `dirty` (content was loaded), so `expectedMtime` is never `null`. Success → `tab.mtime = result.mtime`, `dirty = false`.
- `CONFLICT` failure → show `ConflictBanner` (§15.1). Other failures → error toast, `dirty` stays true, retry after 2s, 5s, 15s, then stop until next edit.
- Window close: `getCurrentWindow().onCloseRequested(async (e) => { e.preventDefault(); await flushAll(2000); await win.destroy() })`. If flush fails within 2 seconds, show `ConfirmDialog` "Ada perubahan yang belum tersimpan. Tutup tetap?".

### 9.5 Wikilink autocomplete
- Triggered after `[[`. Source `vault.noteIndex`, fuzzy. Accept → insert `Name]]` (if name is not unique in vault, insert relative path without `.md`).
- Popup: `bg-panel-alt`, border, `rounded-md`, `shadow-menu`, `max-height: 240px`, 28px rows.

### 9.6 Size limits
| File size | Behavior |
|---|---|
| ≤ 2 MB | normal |
| > 2 MB – 10 MB | **Source only**: Live Preview, autocomplete, and view rendering disabled; info banner "File besar, beberapa fitur dimatikan" |
| > 10 MB | not opened; error toast "File terlalu besar untuk dibuka" |

Constants in `lib/constants.ts` (`LARGE_FILE_BYTES = 2 * 1024 * 1024`, `MAX_FILE_BYTES = 10 * 1024 * 1024`).

---

## 10. View Mode Renderer

### 10.1 `markdown-it` configuration (`lib/markdown/render.ts`)
```ts
const md = new MarkdownIt({ html: false, linkify: true, breaks: true, typographer: false })
```
- `html: false` is **MUST and must not be changed**.
- `breaks: true` so a single newline renders as a line break (default Obsidian behavior).

### 10.2 Custom plugins
| Feature | Syntax | Output |
|---|---|---|
| Wikilink | `[[target]]`, `[[target\|alias]]`, `[[target#heading]]` | `<a class="internal-link" data-href="target#heading">alias/target</a>`; no target found → add `is-unresolved` |
| Image embed | `![[image.png]]` | `<img>` from vault path (§10.3); note embeds **not** supported → render as regular wikilink |
| Highlight | `==text==` | `<mark>` |
| Underline | exact `<u>text</u>` | `<u>` (only this tag is whitelisted; other HTML tags remain plain text) |
| Task list | `- [ ]`, `- [x]` | `<input type="checkbox" disabled data-line="N">` + class on `li` |
| Heading IDs | all headings | `id` = slug (lowercase, spaces → `-`, strip punctuation; duplicates get `-1`, `-2`) |
| `data-line` | all block tokens | `data-line` attribute = `token.map[0]` (0-based source line number) |
| Code block | ```` ```lang ```` | `<div class="code-block"><span class="code-lang">Lang</span><button class="code-copy" aria-label="Salin kode">…</button><pre><code>…</code></pre></div>`; language label at **top-right** per reference screenshot; copy button appears on hover |

Events (internal link click, copy code, task toggle) are handled via **event delegation** on `.view-content`. FORBIDDEN to use inline `onclick` attributes (disallowed by CSP).

### 10.3 Security (MUST)
1. Note content is treated as **untrusted**. `v-html` may ONLY receive `renderMarkdown()` output.
2. All text inserted by custom rules MUST go through `md.utils.escapeHtml`.
3. Allowed link schemes: `http:`, `https:`, `mailto:`, and internal/relative. Other schemes (`javascript:`, `data:`, `file:`, `vbscript:`) → rendered as text, not links. External links: `rel="noopener noreferrer"`, opened via `openUrl`, never navigated inside the WebView.
4. Images: only vault-relative paths (converted to asset URLs via `convertFileSrc`). `http(s)` images are **not loaded** (blocked by CSP and privacy); display a `bg-code` placeholder box with text "Gambar eksternal diblokir" and `alt`.
5. Required tests (must render as safe text, no execution): `<img src=x onerror=alert(1)>`, `[x](javascript:alert(1))`, `<script>alert(1)</script>`, `![[<script>]]`, `[[a"onmouseover="x]]`.

### 10.4 Render flow
`renderMarkdown(source, ctx) → { html, headings: {level, text, id, line}[] }`. Results memoized by `(path, mtime)`. Frontmatter is stripped by `frontmatter.ts` (regex `^---\n[\s\S]*?\n---\n?` at start of file) before rendering and passed to `PropertiesPanel`.

### 10.5 Styling (`styles/editor.css`, `.view-content` class)
- Headings: §5.2 scale, `--h1..--h6` colors. Paragraphs: margin `0 0 1em`.
- Lists: bullet `•`, indent `1.5em`, item spacing `0.25em`. Task lists: no bullet; 16px `rounded-sm` checkbox, `line-strong` border; checked `bg-accent` with white ✓; checked text `fg-muted` + strikethrough.
- Blockquote: 2px `accent` left border, `1em` left padding, `fg-muted` text.
- Table: `border-collapse: collapse`, cell `border: 1px solid var(--line)`, padding `6px 13px`, header weight 600 with `bg-panel`.
- `hr`: 1px `line` top border, margin `2em 0`.
- Inline code: `bg-code`, `rounded-sm`, padding `0.1em 0.35em`, `--font-mono` `0.875em`.
- Code block: `bg-code`, `rounded-md`, 1px `line` border, padding `12px 16px`, `overflow-x: auto`, `--font-mono` `0.875em`, line-height 1.6, `--syn-*` token colors (highlight.js: `.hljs-keyword` etc. manually mapped to variables, **not** built-in highlight.js themes).
- `mark`: `background: rgba(255, 208, 0, .4)`, `fg` color, `rounded-sm`.
- Links: `accent`, hover underline; `.internal-link` same; `.is-unresolved`: `fg-faint` with dashed underline.
- Images: `max-width: 100%`, `rounded-sm`.

---

## 11. State Management (Pinia)

### 11.1 Core types
```ts
export type NoteMode = 'view' | 'edit'
export type SortOrder = 'name-asc' | 'name-desc' | 'mtime-desc' | 'mtime-asc'

export interface Settings {
  theme: 'dark' | 'light' | 'system'        // default 'dark'
  accentColor: string | null                // null = use theme token
  fontUi: string | null
  fontText: string | null
  fontMono: string | null                   // null = default token
  fontSize: number                          // 12–24, default 16
  readableLineLength: boolean               // default true
  lineWidth: number                         // 600–1400, default 900
  defaultNoteMode: NoteMode                 // default 'view'
  editMode: 'source' | 'live'               // default 'source' (becomes 'live' after Phase 5)
  autosaveMs: number                        // 500–5000, default 1000
  showFormatToolbar: boolean                // default true
  showLineNumbers: boolean                  // default false
  spellcheck: boolean                       // default false
  confirmDelete: boolean                    // default true
}

export interface TabState {
  id: string                                // crypto.randomUUID()
  path: string | null                       // null = New tab
  mode: NoteMode
  scrollTop: number
  cursor: { anchor: number; head: number } | null
  history: string[]                         // per-tab path history (Obsidian-style)
  historyIndex: number
  dirty: boolean                            // NOT saved to workspace
  mtime: number | null                      // NOT saved to workspace
}

export interface Workspace {
  version: 1
  leftSidebar:  { visible: boolean; width: number; activeTab: 'files' | 'search' | 'bookmarks' }
  rightSidebar: { visible: boolean; width: number; activeTab: 'backlinks' | 'outline' }
  tabs: Omit<TabState, 'dirty' | 'mtime'>[]
  activeTabId: string | null
  expandedFolders: string[]
  sortOrder: SortOrder
  autoReveal: boolean
  recent: string[]                          // max 20 paths
  bookmarks: string[]
}
```
Settings are stored **globally** (via `settings_load/save`, in app config). Workspace is stored **per vault** (via `workspace_load/save`). Custom folder icons are in `VaultConfig` (§12).

### 11.2 Stores and APIs (MUST)
**`useSettingsStore`**: `load()`, `update(patch)` (apply immediately: set `data-theme`, font/accent/size variables, then save with 400ms debounce). Custom accent → set `--accent` inline on `<html>`; `--accent-hover = color-mix(in srgb, var(--accent), white 15%)`; `--accent-soft = color-mix(in srgb, var(--accent) 20%, transparent)`. `system` theme follows `prefers-color-scheme`.

**`useVaultStore`**: state `current: VaultInfo | null`, `tree` (`shallowRef<Map<string, FileEntry[]>>`, key = folder path, `''` = root), `expanded: Set<string>`, `noteIndex: NoteRef[]`, `watching: boolean`, `indexing: boolean`, `itemStyles: Record<string, ItemStyle>`. Actions: `openVault(path)`, `closeVault()`, `loadDir(path)`, `createNote(dir)`, `createFolder(dir, name)`, `rename(from, to)`, `remove(path)`, `setItemStyle(path, style | null)`, `handleEvent(e: VaultEvent)`. After `rename`/`remove` succeeds, `itemStyles` is reloaded via `vault_config_load` (backend migrates keys, §12.6); frontend does not mutate keys itself.
- `handleEvent`: collect affected paths, **150ms debounce**, then reload only already-loaded parent folders; update `noteIndex` incrementally (not full reload); forward to `tabs` if path is open (§15).

**`useTabsStore`**: state `tabs: TabState[]`, `activeId`. Getters `activeTab`, `activePath`. Actions:
- `openPath(path, { newTab?: boolean })`: if `newTab` is false and path is already open in another tab → activate that tab; otherwise on active tab: truncate forward history, push path, `historyIndex++`, load content. Empty/New tab active → reuse it.
- `openNewTab()`, `closeTab(id)` (flush first; if last tab closed → create a New tab, not a blank screen), `closeOthers(id)`, `closeRight(id)`, `activate(id)`, `toggleMode(id?)`, `back()`, `forward()`, `reorder(from, to)`, `renamePath(from, to)` (also for folders: replace prefix), `removePath(path)` (affected tabs become New tabs).
- Inactive Nth tabs **do not load content** until activated (lazy).

**`useUiStore`**: `modal`, `focusMode`, sidebar visibility and width (synced to `workspace`), `sidebarTab`.
**`useCommandsStore`**: command registry (§7.13). **`useToastsStore`**: toast queue.

### 11.3 Persistence
- `workspace_save` is called with **500ms debounce** after structural changes (tabs, sidebars, expanded, sort, recent, bookmarks). `scrollTop`/`cursor` are only updated on tab switch/close and `beforeunload`, not on every scroll.
- Load: `workspace_load` → restore tabs (only active tab loads content), `expandedFolders` (loaded lazily when tree renders), sidebar widths.

### 11.4 Boot sequence (MUST)
1. `main.ts`: install Pinia → `await useSettingsStore().load()` (apply theme/font **before** `app.mount`) → mount → `window.show()` (§3.5).
2. `vault_get_current()`; if present → `openVault` (skip Welcome screen); otherwise → `WelcomeScreen`.
3. `workspace_load` → restore tabs/sidebars → load active tab content.
4. `vault_list_notes` (for QuickSwitcher/wikilinks) loaded in the background **after** first paint (`requestIdleCallback`).
5. Start listening to `vault:changed` events (§12).

---

## 12. IPC Contract (Frontend ⇄ Rust Backend)

> This section **must be identical** to `BACKEND.md`. Any changes must be made in both documents in the same commit.

### 12.1 Conventions
- **Paths** are always **relative to vault root**, `/` separator, no leading `/`. Root = `''`. Note paths **include** `.md` (`Riset/Ide.md`). Frontend **never** sends/receives absolute paths except `VaultInfo.path`.
- **Timestamps** (`mtime`) = epoch milliseconds (`number`).
- Command names **snake_case**; JS arguments **camelCase** (Tauri converts).
- Errors returned as `IpcError` objects (§12.2). Frontend wraps them in `IpcException`.
- Backend normalizes names to Unicode **NFC** and rejects paths escaping the vault (`..`).

### 12.2 Types (`src/lib/ipc/types.ts`)
```ts
import type { ItemStyle } from '@/lib/icons/registry'

export interface VaultInfo   { path: string; name: string }          // absolute path: only for display & convertFileSrc
export interface FileEntry   { path: string; name: string; kind: 'file' | 'folder'; mtime: number; size: number }
export interface NoteRef     { path: string; name: string; mtime: number }   // name = without .md
export interface NoteContent { content: string; mtime: number; size: number }
export interface SearchHit   { path: string; name: string; line: number; snippet: string; ranges: [number, number][] }   // line: 1-based; ranges: UTF-16 offsets (JS string index) in snippet, [start, end)
export interface BacklinkRef { path: string; name: string; line: number; context: string }
export interface VaultConfig { itemStyles: Record<string, ItemStyle> }

export type VaultEvent = {
  kind: 'create' | 'modify' | 'delete' | 'rename'
  path: string
  from?: string                    // only for 'rename'
  origin: 'self' | 'external'      // 'self' = written via IPC by this app
}

export type IpcErrorCode =
  'NOT_FOUND' | 'CONFLICT' | 'EXISTS' | 'DENIED' | 'TOO_LARGE' | 'INVALID_NAME' | 'IO' |
  'SYNC_NOT_CONFIGURED' | 'SYNC_AUTH' | 'SYNC_NETWORK' | 'SYNC_BUSY'
export interface IpcError { code: IpcErrorCode; message: string }

// R2 Backup (§12.3, §12.4)
export interface SyncConfigInput { endpoint: string; bucket: string; prefix: string }
export interface SyncConfig extends SyncConfigInput { hasCredentials: boolean }   // hasCredentials: read-only
export interface SyncProgress {
  phase: 'scanning' | 'uploading'
  done: number; total: number              // file count
  bytesDone: number; bytesTotal: number    // only files needing upload
  current: string | null                   // relative path being processed
}
export interface SyncIssue { path: string; kind: 'too_large' | 'changed_during_sync' | 'read_failed' | 'upload_failed' }
export interface SyncResult {
  status: 'ok' | 'partial' | 'cancelled' | 'failed'   // 'ok' only when issues is empty
  error: IpcErrorCode | null               // populated when status is 'failed'
  uploaded: number; unchanged: number; bytesUploaded: number
  issues: SyncIssue[]
  startedAt: number; finishedAt: number    // epoch ms
}
export interface SyncStatus { running: boolean; progress: SyncProgress | null; lastResult: SyncResult | null }
```

### 12.3 Command list (MUST)
| Command | Arguments | Result | Possible errors | Notes |
|---|---|---|---|---|
| `settings_load` | — | `Settings \| null` | IO | `null` = never saved |
| `settings_save` | `settings: Settings` | `void` | IO | |
| `vault_list_recent` | — | `VaultInfo[]` | — | max 10, most recent first |
| `vault_get_current` | — | `VaultInfo \| null` | — | last vault still existing on disk |
| `vault_open` | `path: string` (absolute) | `VaultInfo` | NOT_FOUND, DENIED | set asset scope, start watcher + indexer |
| `vault_create` | `parentPath: string, name: string` | `VaultInfo` | EXISTS, INVALID_NAME, DENIED | create folder then open |
| `vault_close` | — | `void` | — | stop watcher |
| `vault_config_load` | — | `VaultConfig` | IO | folder/file icon styles |
| `item_style_set` | `path: string, style: ItemStyle \| null` | `void` | NOT_FOUND, IO | `null` = remove style. Replaces `vault_config_save`: frontend **never** writes the whole config (prevents read-modify-write races) |
| `workspace_load` / `workspace_save` | — / `workspace: Workspace` | `Workspace \| null` / `void` | IO | per vault |
| `fs_list_dir` | `path: string` | `FileEntry[]` | NOT_FOUND | **only** direct children; folders + `.md`; unsorted (frontend sorts); ignore hidden items (`.` prefix) |
| `vault_list_notes` | — | `NoteRef[]` | — | all `.md` in vault |
| `note_read` | `path: string` | `NoteContent` | NOT_FOUND, TOO_LARGE, IO | TOO_LARGE if >10 MB |
| `note_write` | `path: string, content: string, expectedMtime: number` | `{ mtime: number }` | CONFLICT, NOT_FOUND, IO | `CONFLICT` if disk mtime ≠ `expectedMtime` (required, never `null`). **Atomic** write (temp file + rename); see §12.6 |
| `note_create` | `path: string, content?: string` | `{ mtime: number }` | EXISTS, INVALID_NAME, IO | auto-create parent folders |
| `fs_create_folder` | `path: string` | `void` | EXISTS, INVALID_NAME | |
| `fs_rename` | `from: string, to: string` | `void` | NOT_FOUND, EXISTS, INVALID_NAME | also used for moving. `itemStyles` keys (folders: all descendants) moved in the same operation |
| `fs_delete` | `path: string, toTrash: boolean` | `void` | NOT_FOUND, DENIED | default `toTrash = true`. Related `itemStyles` keys removed |
| `reveal_in_file_manager` | `path: string` | `void` | NOT_FOUND | |
| `search_query` | `query: string, caseSensitive: boolean, limit: number` | `SearchHit[]` | — | full-text (SQLite FTS5); frontend uses `limit = 100` |
| `backlinks_get` | `path: string` | `BacklinkRef[]` | — | |
| `backlinks_count` | `path: string` | `number` | — | for StatusBar; number of **notes** linking (not line count) |
| `sync_config_load` | — | `SyncConfig` | IO | per vault; `endpoint`/`bucket`/`prefix` empty if unconfigured |
| `sync_config_save` | `config: SyncConfigInput` | `void` | INVALID_NAME, IO | validates endpoint (https, `*.r2.cloudflarestorage.com` host), bucket, prefix |
| `sync_credentials_set` | `accessKeyId: string, secretAccessKey: string` | `void` | IO | stored in OS keyring; write-only, never returned |
| `sync_credentials_clear` | — | `void` | IO | |
| `sync_test` | — | `void` | SYNC_NOT_CONFIGURED, SYNC_AUTH, SYNC_NETWORK | writes small `{prefix}/.kensidian-check` object to verify write permission |
| `sync_start` | — | `void` | NOT_FOUND, SYNC_NOT_CONFIGURED, SYNC_BUSY | returns immediately; runs in background; progress via events |
| `sync_cancel` | — | `void` | — | safe to call anytime |
| `sync_status` | — | `SyncStatus` | — | to restore UI (e.g. after reopening vault) |

### 12.4 Events from backend
| Event | Payload | Description |
|---|---|---|
| `vault:changed` | `VaultEvent[]` | Sent **in batches** (backend debounces ±100ms). Frontend listens with `listen()` once when vault opens |
| `vault:watching` | `boolean` | File watcher status → `vault.watching` |
| `index:status` | `{ indexing: boolean }` | `true` while search index builds/updates in background → `vault.indexing`; `SearchPanel` shows "Mengindeks catatan…" (12px `fg-faint`) and re-runs search when `false` |
| `sync:progress` | `SyncProgress` | Max 4 times per second |
| `sync:finished` | `SyncResult` | Exactly once per `sync_start` |

`origin: 'self'` events for `modify` on an open tab are **ignored** (mtime is already updated from `note_write` result).

### 12.5 Wrapper and mock
- `ipc/index.ts` exports a typed `ipc` object (one function per command, e.g. `ipc.noteRead(path)`) and `isTauri` (`'__TAURI_INTERNALS__' in window`). Implementation: `tauri.ts` if `isTauri`, otherwise `mock.ts`. Env var `VITE_MOCK_IPC=1` forces mock.
- `IpcException extends Error { code: IpcErrorCode }`. Components **do not** call `invoke` directly; only through `ipc`.
- **`mock.ts` MUST** (so frontend can be developed and tested in browser without backend): in-memory vault with ±40 notes across 4 folder levels, containing wikilinks (some unresolved), frontmatter + tags, task lists, tables, multi-language code blocks, one very long note (±300 KB), one note with §10.3 security test payloads. Simulated latency 30–120ms. Secret button in Settings > Tentang (`import.meta.env.DEV` only): "Simulasikan perubahan eksternal" triggers `vault:changed`. Mock also simulates R2: in-memory config, `sync_start` emits ±20 `sync:progress` events over ±3s then `sync:finished` (one sample `issues`), `sync_test` succeeds.
- Wikilink resolution runs in the **frontend** using `noteIndex`: match name (without `.md`, case-insensitive) or relative path; if multiple candidates, prefer same folder as source note, then shortest path.

### 12.6 Backend behavior guarantees (concurrency and `.kensidian/`)
Binding on `BACKEND.md`. Goal: no race conditions between commands, between commands and watcher, or between app and external writers (agents).

1. **One write lock per vault.** All commands that mutate disk or config (`note_write`, `note_create`, `fs_create_folder`, `fs_rename`, `fs_delete`, `item_style_set`) run sequentially under one mutex. Read commands (`note_read`, `fs_list_dir`, `vault_list_notes`, `search_query`, `backlinks_*`) do not acquire the lock.
2. **Conditional write.** Inside the lock: write to temp file, read original file's mtime **right before** rename, compare with `expectedMtime`; mismatch → discard temp file and return `CONFLICT`. The remaining window (external writer writing between check and rename) is tiny and cannot be closed without OS file locks; accepted.
3. **`origin` determination.** Before rename, backend records a write fingerprint (size + content hash, computed with `std`) in `self_writes[path]` (inside the lock). When the watcher flushes a batch (after debounce), a `create`/`modify` event gets `self` **only if** the disk file's fingerprint at that moment matches the record; otherwise `external`. Records are removed on match or after 5 seconds. For `fs_rename`/`fs_delete`/`fs_create_folder`, backend records a `(kind, path)` token consumed once by the matching event. This ensures external writes following app writes are never mislabeled `self`.
4. **Single-writer indexer.** The index is only updated by initial scan and the watcher event pipeline on one thread; commands never write to the index directly.
5. **`.kensidian/`** at vault root holds `config.json` (`VaultConfig`), `workspace.json`, `sync.json` (`SyncConfigInput`), `sync-manifest.json`, and `index.db` (SQLite FTS5). Created on `vault_open` if missing. Watcher, `fs_list_dir`, `vault_list_notes`, search, and backlinks **ignore all of** `.kensidian/` (so index writes do not trigger events). `index.db` is cache only: corrupted or schema mismatch → delete and rebuild. JSON files are written atomically under the write lock (except `sync-manifest.json`, written only by the sync task). `Settings` (global) is stored in the app data folder, not in the vault.
6. **R2 sync only reads the vault.** Does not acquire the write lock, so it never blocks saving. Only one sync runs at a time (`SYNC_BUSY`). Files modified while being read are not recorded as uploaded and are reported as `changed_during_sync`. `vault_open`/`vault_close` cancel any running sync. Details in `BACKEND.md` §11.

---

## 13. Keyboard Shortcuts

`Mod` = Ctrl (Windows/Linux) or ⌘ (macOS). All defined centrally in `lib/keymap.ts` as `{ id, keys, commandId, scope: 'global' | 'editor' }` and automatically displayed in `HelpModal` and `Kbd`.

| Shortcut | Action | Scope |
|---|---|---|
| Mod-P | Open Command Palette | global |
| Mod-O | Open Quick Switcher | global |
| Mod-N | New note | global |
| Mod-T | New tab | global |
| Mod-W | Close active tab | global |
| Ctrl-Tab / Ctrl-Shift-Tab | Next / previous tab | global |
| Mod-E | Toggle edit/view mode | global |
| Mod-S | Save now | global |
| Mod-, | Open Settings | global |
| Mod-\\ | Hide/show left sidebar | global |
| Mod-Alt-\\ | Hide/show right sidebar | global |
| Mod-Shift-F | Open Search tab in sidebar | global |
| Mod-Alt-← / → | Back / Forward in tab history | global |
| F11 | Focus mode | global |
| F2 | Rename selected item in tree | tree |
| Delete | Delete selected item in tree | tree |
| Esc | Close modal / exit focus mode / cancel rename | global |
| Mod-F | Find in note | editor |
| Mod-B / Mod-I / Mod-U | Bold / Italic / Underline | editor |
| Mod-Shift-X | Strikethrough | editor |
| Mod-Shift-H | Highlight | editor |
| Mod-K | Insert link | editor |
| Mod-Z / Mod-Shift-Z / Mod-Y | Undo / Redo | editor |
| Tab / Shift-Tab | Indent / outdent | editor |

Rule: single `keydown` listener on `window` (capture phase) via `useShortcuts.ts`. When a modal is open, only `Esc`, `Mod-P`, `Mod-O` (toggle respective modal) are active. `editor` scope is handled by **CodeMirror keymap**, not the global listener. Shortcuts already claimed by WebView (Ctrl+P print, etc.) are `preventDefault()`ed.

---

## 14. Performance Budget (MUST be measured)

The reason this project exists is lower RAM than Obsidian (>300 MB). The numbers below are **targets**; measure on a real machine and record results in `PERF.md` at the end of each phase.

| Metric | Target | How to measure |
|---|---|---|
| Total RAM of all app processes (including WebView), idle, ±1,000-note vault, 3 open tabs | **≤ 150 MB** (Windows) | Task Manager / `Get-Process` summed |
| RAM after 30 minutes of use (open/close 100 notes) | increase ≤ 30 MB over idle | same |
| Window visible after process start | ≤ 800 ms | `main.ts` timing log |
| Initial JS bundle (excluding lazy chunks) | ≤ 400 KB gzip | `vite build` + `rollup-plugin-visualizer` |
| Open 100 KB note to first render | ≤ 100 ms | `performance.measure` |
| Switch tab (cached state) | ≤ 50 ms | same |
| Typing latency | < 16 ms per keystroke | Performance panel |
| Scroll tree with 10,000 rows | 60 fps | Performance panel |

Rules (MUST):
1. Large lists (tree, search results, QuickSwitcher) always use **virtual scroll**.
2. Single `EditorView`; other tabs' states stored in LRU (§9.1).
3. `shallowRef`/`markRaw` for large Maps/arrays and CodeMirror objects; never make CM objects reactive.
4. `SettingsModal`, `CommandPalette`, `QuickSwitcher`, `HelpModal`, `language-data`, extra `highlight.js` languages, and Live Preview are **lazy-loaded**.
5. No `watch` with `deep: true` on large structures. No continuously running `setInterval` without need.
6. Icons imported per icon; **FORBIDDEN** `import * as icons from 'lucide-vue-next'`.
7. Fonts bundled with only used subsets (`latin` + `latin-ext`), `woff2` format.
8. Heavy work (indexing, search, backlink counting) lives in Rust, not JavaScript.
9. Transitions limited to §5.6; no animations running while idle.
10. Avoid `box-shadow`/`backdrop-filter` on large areas.

---

## 15. Error Handling and Edge Cases

### 15.1 External changes (e.g. agent writing to a file)
Applies when `vault:changed` (`origin: 'external'`) touches a path open in a tab:

| Event | Tab not `dirty` | Tab `dirty` |
|---|---|---|
| `modify` | Silently reload (`note_read`); edit mode: replace doc via `addToHistory: false` transaction, preserve cursor (clamped to new length); view mode: re-render, preserve scroll. No toast. | `tab.conflict = true` → show `ConflictBanner`. Autosave **paused** until resolved. |
| `delete` | Banner "File ini telah dihapus." with `Simpan ulang` (`note_create` with tab content) and `Tutup tab` | same, but `Simpan ulang` marked primary |
| `rename` (`from` → `path`) | `tabs.renamePath(from, path)` (including tab history) | same |

`ConflictBanner` actions:
- **Muat ulang dari disk**: discard local changes, `note_read`, replace document.
- **Timpa dengan versi saya**: `note_read` to get latest mtime, then `note_write` with that mtime.
- **Simpan sebagai salinan**: `note_create('{nama} (salinan).md', localContent)` then reload original file from disk.

### 15.2 Error → message mapping (toast, unless stated inline)
| Code | Message |
|---|---|
| NOT_FOUND | "File atau folder tidak ditemukan." |
| CONFLICT | (handled by `ConflictBanner`, no toast) |
| EXISTS | "Nama sudah dipakai." (on rename/create: inline) |
| DENIED | "Akses ditolak oleh sistem." |
| TOO_LARGE | "File terlalu besar untuk dibuka." |
| INVALID_NAME | "Nama tidak valid." (inline) |
| IO | "Gagal membaca atau menulis file." |
| SYNC_NOT_CONFIGURED | "Cadangan R2 belum diatur." (action: open Settings > Cadangan) |
| SYNC_AUTH | "R2 menolak kredensial atau izin bucket." |
| SYNC_NETWORK | "Tidak dapat terhubung ke R2." |
| SYNC_BUSY | "Sinkron sedang berjalan." |

### 15.3 Other cases
- **Vault not found at boot** (folder moved/deleted): toast "Vault tidak ditemukan", show `WelcomeScreen` with recent vaults list.
- **Switch vault**: `flushAll()` first, save old workspace, close all tabs, load new vault workspace.
- **Empty note**: view mode shows centered `fg-faint` text "Catatan kosong. Tekan Ctrl+E untuk mulai menulis."
- **Render failure** (exception in renderer): `ViewPane` shows raw content in `<pre>` + banner "Gagal merender catatan".
- **Uncaught error** in component: global `onErrorCaptured` → toast "Terjadi kesalahan tak terduga" + `console.error`; app must not go blank.
- **Names with trailing spaces or forbidden characters** are rejected in frontend (validator in `lib/path.ts`) before calling IPC.
- **Burst of events** (agent writing hundreds of files): 150ms debounce in `handleEvent` and single reload per folder; must not freeze UI.

---

## 16. Accessibility, i18n, and Code Conventions

### 16.1 Accessibility
- All icon buttons have `aria-label`. Interactive elements are keyboard-reachable; logical Tab order (TitleBar → sidebar → tabs → pane).
- Visible focus: 2px `accent` outline on `:focus-visible`.
- Roles: `tree/treeitem`, `tablist/tab`, `dialog` (Reka), `menu/menuitem`.
- Minimum 4.5:1 text contrast for `fg` and `fg-muted` on `app`/`panel` (re-check after color calibration).
- Respect `prefers-reduced-motion`.

### 16.2 i18n
- UI language: **Indonesian**. All UI strings come from `lib/i18n/id.ts` (plain object; functions for parameterized strings). FORBIDDEN to put UI strings in templates.
```ts
const n = (v: number) => new Intl.NumberFormat('id-ID').format(v)
export const t = {
  files: 'Berkas', search: 'Cari', bookmarks: 'Bookmark',
  newNote: 'Catatan baru', newFolder: 'Folder baru', sort: 'Urutkan',
  autoReveal: 'Buka otomatis file aktif', collapseAll: 'Ciutkan semua',
  newTab: 'Tab baru', back: 'Kembali', forward: 'Maju',
  toView: 'Beralih ke mode view', toEdit: 'Beralih ke mode edit',
  settings: 'Pengaturan', help: 'Bantuan', untitled: 'Tanpa judul',
  vaultEmpty: 'Vault masih kosong',
  words: (v: number) => `${n(v)} kata`,
  chars: (v: number) => `${n(v)} karakter`,
  backlinks: (v: number) => `${n(v)} backlink`,
} as const
```
- Dates/numbers via `Intl` (`lib/format.ts`). Date libraries are not used.

### 16.3 Code conventions
- TypeScript `strict`; no `any`; IPC types imported from `lib/ipc/types.ts`.
- Components: `<script setup lang="ts">`; typed props (`defineProps<{...}>()`); typed emits.
- Tailwind: use utilities and **semantic tokens** (`bg-panel`, `text-fg-muted`, `border-line`). FORBIDDEN hex/`rgb()` in templates; FORBIDDEN arbitrary pixel values when a §5.1 variable exists (`h-(--titlebar-h)` is allowed). Repeated patterns (>3 times) extracted into components, not long `@apply` rules.
- Naming: components `PascalCase.vue`, composables `useXxx.ts`, stores `useXxxStore`, constants `UPPER_SNAKE`.
- No leftover `console.log`; use `console.error` only for real errors.
- Pure functions (render, fuzzy, path, toggle commands, statePool) MUST have **Vitest** unit tests, especially §10.3 security tests.

---

## 17. Development Phases and Done Criteria

### Phase 0 — Scaffold
Tauri + Vue + Tailwind v4 project runs; tokens (§5.1), local fonts, `ipc` + `mock.ts`, §4 folder structure, §3.3 window config.
**Done when:**
- [ ] `bun run tauri dev` opens a **maximized window, no OS title bar, no white flash**.
- [ ] `bun run dev` in browser runs with mock IPC.
- [ ] Toggling `data-theme` dark↔light updates all colors without reload.

### Phase 1 — Shell and layout
`TitleBar`, `LeftSidebar` (tabs + footer, placeholder content), `ResizeHandle`, `TabBar`, `StatusBar`, `WelcomeScreen`, sidebar width/visibility persistence.
**Done when:**
- [ ] Appearance matches reference screenshot (layout, row heights, colors) at 1366×768 window.
- [ ] Sidebars resize (min/max, double-click reset) and collapse; window control buttons and TitleBar double-click work.
- [ ] Sidebar widths persist across restarts.

### Phase 2 — Vault, tree, and tabs
`vault` store, `FileTree` (virtual, lazy, DnD, rename, delete, context menu), `FileToolbar`, full `TabBar`, `NewTabPage`, back/forward history, workspace save/load.
**Done when:**
- [ ] All §7.3, §7.4, §7.6 interactions work and are keyboard-operable.
- [ ] Closing and reopening the app restores tabs, expanded folders, order, and active tab.
- [ ] 10,000-row tree in mock stays at 60 fps.

### Phase 3 — Editor and view
`EditorPane` (CM6 source mode), `ViewPane` (markdown-it §10), mode toggle, `NavHeader`, `FormatToolbar` (§7.9), autosave, `StatusBar` word count, wikilinks (render + click), file size limits.
**Done when:**
- [ ] Edit/view mode works per tab; Ctrl+E and button stay in sync; proportional scroll preserved.
- [ ] Autosave works; closing window while `dirty` loses no data.
- [ ] All §7.9 toolbar buttons work per table.
- [ ] **All §10.3 security tests pass** (Vitest).
- [ ] 300 KB note in mock opens in ≤ 100 ms and typing stays smooth.

### Phase 4 — Modals and commands
`ModalHost`, `CommandPalette`, `QuickSwitcher`, `SettingsModal`, `PromptDialog`, `ConfirmDialog`, `HelpModal`, `keymap.ts` + `useShortcuts`, `Toast`.
**Done when:**
- [ ] All §13 shortcuts work and appear in `HelpModal`.
- [ ] All §11.1 settings apply immediately and persist across restarts.
- [ ] Focus is trapped in modals and returns to the originating element on close.

### Phase 5 — Agent integration and advanced features
`vault:changed` events + `ConflictBanner` (§15.1), `SearchPanel`, backlinks, `RightSidebar` (Backlink + Outline), `PropertiesPanel`, bookmarks, custom folder icons (including FA brands), task checkboxes in view mode, wikilink autocomplete, find-in-note (Mod-F), **Live Preview**.
**Done when:**
- [ ] External file write (agent simulation) updates view tab without losing scroll position; conflicts on `dirty` tabs handled without data loss.
- [ ] 200 files changing at once do not freeze the UI.
- [ ] Live Preview can be disabled and is not loaded when unused (lazy).
- [ ] R2 backup (§7.15): sync button, Cadangan section, progress, cancellation, and result toast work in mock mode; secrets never appear in global state or logs.

### Phase 6 — Polish
Light theme, accessibility audit, `FormatToolbar` overflow into `⋯` menu, active state of format buttons, full performance audit.
**Done when:**
- [ ] All §14 targets achieved and recorded in `PERF.md`.
- [ ] No hex/`rgb()` in templates (`grep` clean).
- [ ] §16.1 accessibility checklist passes.

---

## 18. Customization Points, Assumptions, and Open Questions

### 18.1 Intentional differences from Obsidian
| Area | Obsidian | Kensidian |
|---|---|---|
| Runtime | Electron | Tauri 2 (OS WebView + Rust) |
| StatusBar | Sync indicator | File watcher indicator |
| Format toolbar | Community plugin | Built-in; no text color/alignment/comments |
| HTML in notes | Rendered | **Not rendered** (agent data security) |
| Community plugins / themes | Yes | No |
| Default mode on opening note | Edit | **View** (configurable) |
| Folder icons | Plugin | Built-in (Lucide + FA brands) |
| Sidebar tabs | Vertical ribbon | Tab row inside sidebar (per screenshot) |

### 18.2 Assumptions used in this document (correct if wrong)
1. **"Directly full view window"** is interpreted as: window **maximized** on launch (§3.3), and notes opened in **view mode** by default (§8). If only one was intended, simply change `maximized` or `settings.defaultNoteMode`.
2. App name **Kensidian**; only `.md` files are shown in the tree in v1.
3. Theme colors = Obsidian dark defaults as starting point; **calibrated from screenshot** (§5.1).
4. Primary platform: Windows. Linux/macOS tested after Phase 3.
5. UI is Indonesian-only in v1.

### 18.3 Open questions (record answers in `DECISIONS.md`)
1. Which other parts of Obsidian should be customized (besides StatusBar and toolbar)?
2. Is a special display needed for agent data (e.g., highlighting `agent`, `sumber`, `tanggal` properties in frontmatter)?
3. Is write-access restriction needed for certain folders so they are not overwritten by humans/agents?

---

_End of FRONTEND.md_
