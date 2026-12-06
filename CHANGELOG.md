# Changelog

All notable changes to the Kensidian application will be documented in this file.

## [1.3.6] - 2026-12-05
### Added
- **Sidebar Multi-Card Memo / Quick Note (`LeftSidebar.vue`, `SidebarStickyNote.vue`, `useStickyNote.ts`, `IconButton.vue`, `FileToolbar.vue`):** Added a two-tab switcher (`Files` | `Memo`) in the left sidebar across both General and Project modes with `Tooltip` labels, a real-time accent dot indicator when notes contain text, per-vault `localStorage` multi-card persistence, pin-to-top sorting, copy-to-clipboard, and two-step delete confirmation for non-empty cards.
- **Project Dashboard Pinned Memo Strip (`ProjectPinnedMemoStrip.vue`, `ProjectDashboard.vue`):** Added a synced strip above the Project Dashboard 2×2 grid displaying up to 3 pinned memo cards with matching card styling, inline editing, copy, and unpin actions.
- **Mermaid Diagram Live Preview & Zoom (`mermaid.ts`, `blockPreview.ts`, `editor.css`):** Added lazy-loaded `mermaid` rendering (`erDiagram`, `flowchart`, `sequenceDiagram`, `gantt`, `gitGraph`, `mindmap`, `timeline`, `pie`) with `securityLevel: 'strict'`, `DOMPurify` sanitization, automatic View Mode preview, Edit Mode `Kode | Pratinjau` toggle, zoom controls (`−`, `100%`, `+`), and flat theme-synced styling.
- **Database Schema & API Spec Project Templates (`projectDocsGuide.ts`):** Added stack-agnostic `DB_SCHEMA.md` (with Mermaid `erDiagram` and column table templates) and `API_SPEC.md` entries to Project Document Guides.
- **Coding Sessions Agent Context Handoff (`LastSessionCard.vue`, `projectDevlog.ts`, `id.ts`, `en.ts`):** Added a **Copy Agent Context** button in the Coding Sessions card footer to copy recent session summaries and next steps as a ready-to-paste AI Agent prompt.
- **Additional Local Fonts (`fonts.css`, `SettingsTypographyTab.vue`, `id.ts`, `en.ts`):** Bundled and registered `Atkinson Hyperlegible Next`, `Literata` (optical-size variable), and `Lora` in Settings → Typography for improved reading comfort in View Mode.
- **Note Link Picker & Relative Path Resolution (`NoteLinkDropdown.vue`, `FormatToolbar.vue`, `noteLinks.ts`, `livePreview.ts`, `id.ts`, `en.ts`):** Added a dedicated Note Link picker button in the Format Toolbar to search and insert `[Title](path.md)` links, resolved relative (`./`, `../`) and subfolder note targets, and opened clicked note links in a new tab when not already open.
- **Safe `<br>` Line Breaks in Markdown (`render.ts`):** Converted `<br>` / `<br/>` tags in plain Markdown text into safe `hardbreak` tokens without enabling raw HTML (`html: false`).
- **Microsoft Store Build Guard & Privacy Policy (`useUpdater.ts`, `HelpModal.vue`, `PRIVACY.md`):** Added `VITE_STORE_BUILD=true` (`IS_STORE_BUILD`) to disable internal GitHub auto-update checks and UI buttons for Store distributions, and added `PRIVACY.md`.

### Changed
- **JSON-Based i18n Dictionaries & Community Fallback (`i18n/index.ts`, `i18n/types.ts`, `en.json`, `id.json`):** Migrated localization files to pure JSON (`locales/*.json`) auto-loaded via `import.meta.glob` with `{param}` template interpolation, safe `Intl.NumberFormat` fallback, automatic fallback to English for missing or empty keys, and compile-time `id.json` key parity checking (`AssertIdComplete`).
- **Title Bar Help Button & Coding Sessions Header (`TitleBar.vue`, `LastSessionCard.vue`, `id.ts`, `en.ts`):** Moved the Help (`?`) button to the right side of the Title Bar next to window controls, and updated the Coding Sessions `+` button to a labeled `+ Catatan` / `+ Log` button.
- **Format Toolbar Callout & Task Controls (`FormatToolbar.vue`):** Separated Callout into its own full-sized toolbar button (`MessageSquarePlus`) and unified Task/Checklist options into a single dropdown button (`SquareCheck` + chevron).

### Fixed
- **Devlog Changed Files Localization (`DevlogModal.vue`, `id.ts`, `en.ts`):** Localized the inserted changed-files prefix (`Changed:` / `Ubah:`) and overflow count (`+N more` / `+N lainnya`) using `i18n` instead of hardcoded Indonesian text.
- **Markdown Table Layout, Contrast & Global Font Scaling (`editor.css`, `theme.ts`):** Prevented mid-word breaks inside table cells (`white-space: normal`, `word-break: normal`, `overflow-wrap: normal` with `overflow-wrap: anywhere` scoped to `code`/`a`), added `min-width: 140px` for data columns and horizontal scrolling on `.cm-lp-table`, improved `th` header contrast (`--bg-code` + `2px` bottom border), and tied table `font-size` to `--font-size-text`.
- **Live Preview Block Alignment & Responsive Width (`theme.ts`, `editor.css`):** Aligned left/right edges of blockquotes, callouts, code blocks, SVG preview blocks, tables, horizontal rules, and math blocks with `.cm-line` padding (`6px` left, `2px` right), and constrained `.cm-content` (`width: 100%; min-width: 0; box-sizing: border-box`) so text wraps responsively when resizing sidebars even with wide tables.
- **Editor Tab Indentation & Context-Aware Code Block Insertion (`EditorPane.vue`, `commands.ts`):** Enabled 2-space `Tab` / `Shift+Tab` indentation across plain text and selections (`indentUnit.of('  ')`, `indentMore`, `indentLess`), and preserved list indentation in `insertCodeBlock` while capping non-list indentation at 3 spaces so fenced code blocks stay valid.
- **Tooltip Trigger Conflicts, Viewport Clamping & Vault Picker Tooltip (`Tooltip.vue`, `SidebarFooter.vue`, `NoteLinkDropdown.vue`, `FormatToolbar.vue`):** Replaced `reka-ui` `TooltipTrigger as-child` with a `Teleport`-based hover tooltip that does not block `DropdownMenuTrigger`, added automatic viewport edge clamping and side flipping, and applied it to the sidebar vault switcher.
- **Tab Bar Delete Action Color (`TabBar.vue`):** Separated `text-fg` from the base menu item class so the `Delete` option properly renders with `text-danger`.

## [1.3.5] - 2026-12-03
### Changed
- **External HTTPS Images in CSP (`tauri.conf.json`):** Added `https:` to the `img-src` Content Security Policy directive so external HTTPS images (such as README badges) render in installed production builds.
- **Project Dependencies Link Styling (`ProjectDashboard.vue`):** Styled the dependencies count trigger in the Project Dashboard header with `text-accent` and `hover:underline` to match other interactive links.

### Fixed
- **About Modal Vertical Alignment & Footer Spacing (`HelpModal.vue`):** Centered the About tab content vertically and balanced the footer top and bottom spacing.
- **Dark Theme Bold & Heading Contrast (`themes.css`):** Added palette-matched `--strong` overrides for `minimal`, `tokyonight`, `catppuccin`, and `sepia` dark schemes, and improved `--h5`/`--h6` contrast on `minimal` dark.

## [1.3.4] - 2026-12-02
### Added
- **Obsidian Callouts (Admonitions) Support (`callout.ts`, `calloutPreview.ts`, `render.ts`, `livePreview.ts`, `theme.ts`, `editor.css`):** Added support for Obsidian-style callouts (`note`, `info`, `todo`, `tip`, `success`, `question`, `warning`, `failure`, `danger`, `bug`, `example`, `quote`, and aliases) with custom titles, color-coded icons, and collapsible `+`/`-` folding across both View Mode and Live Preview.
- **Callout Insert Dropdown in Format Toolbar (`FormatToolbar.vue`, `calloutPreview.ts`, `callout.ts`, `id.ts`, `en.ts`):** Added a callout type selector dropdown next to the Quote button to insert a `> [!TYPE]` template or wrap selected lines.
- **Outline Heading Filter (`RightSidebar.vue`, `OutlinePane.vue`, `id.ts`, `en.ts`):** Added a search toggle button in the Outline header to filter document headings case-insensitively with auto-focus, a clear button, and `Escape` key handling.
- **GitHub Community Standards & Governance Docs (`CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/`, `projectDocsGuide.ts`):** Added standard open-source community files along with Issue and Pull Request templates, and registered `CODE_OF_CONDUCT.md` under Governance & Security in Project Document Guides.
- **Two-Panel Settings, UI Typography Controls & Defaults Reset (`SettingsModal.vue`, `SettingsAppearanceTab.vue`, `SettingsTypographyTab.vue`, `settings.ts`, `main.css`, `ProjectDashboard.vue`, `id.ts`, `en.ts`):** Reorganized Settings into a two-panel layout (General, Appearance, Typography) with a **Reset to Default** action (`onedark`, `en`, `view`, `dark`, `Inter Variable`, `JetBrains Mono`, `12px`/`16px`), activated UI font family (`--font-ui`) and UI font size (`--text-xs`/`--text-sm`/`--text-base`) controls, and scaled dashboard card row height (`--dashboard-card-h`) with UI font size.
- **Expanded Icon & Color Picker (`IconColorModal.vue`, `icons.ts`, `colors.ts`, `types.ts`, `themes.css`):** Expanded `IconColor` from 9 to 15 colors (`rose`, `amber`, `lime`, `emerald`, `cyan`, `indigo`), fixed duplicate Nord Dark `--icon-orange`/`--icon-pink` tokens, and added 80+ Lucide icons for notes, productivity, and projects.

### Fixed
- **Code Block Right Border & Copy Button Spacing (`theme.ts`, `blockPreview.ts`):** Added `borderRight` and `paddingRight` to `.cm-lp-codeblock` so code blocks keep a consistent right border on all lines, and adjusted `.cm-lp-codehead` height (`36px`) and `.cm-lp-copy` padding/`lineHeight` so the copy button has balanced spacing from the top border.
- **Tab Switch Scroll Preservation & 10-Tab Limit (`AppShell.vue`, `EditorPane.vue`, `tabs.ts`, `useWorkspace.ts`, `TabBar.vue`, `id.ts`, `en.ts`):** Switched to per-tab `EditorPane` instances kept alive via `invisible pointer-events-none` layering with per-tab `EditorView` routing and reactive content caching so scroll position, cursor, and undo history stay intact when switching tabs; enforced a maximum of 10 open tabs (`MAX_TABS = 10`) including workspace restoration; and tuned `maxVisibleTabs` in `TabBar.vue` for `1366x768` displays.
- **Syntax Highlighting Fallback for Additional Languages (`blockPreview.ts`, `render.ts`, `theme.ts`, `editor.css`):** Enabled `highlight.js` fallback in Live Preview when Lezer has no parsed tokens for an explicit language (`graphql`, `elixir`, `makefile`, `diff`, `nasm` → `x86asm`, `zig` → `rust`, `solidity` → `typescript`) and added `.hljs-addition`, `.hljs-deletion`, `.hljs-meta`, `.hljs-built_in`, `.hljs-type`, and `.hljs-symbol` theme styles.
- **Editor Tab-Switch Race Conditions & Autosave Queue (`EditorPane.vue`, `AppShell.vue`):** Replaced blocking `async` tab-switch saving with per-path save queues (`savingPaths` + `pendingSaves`), guarded `tab.dirty = false` against concurrent edits during `ipc.noteWrite`, and prevented stale `activeContent` overwrites on rapid tab switches.
- **Live Preview & Block Decoration Stability (`livePreview.ts`, `blockPreview.ts`, `inlineDecorations.ts`):** Added `Table` to `SKIP_NODES`, removed `from`/`to` from `TableWidget.eq` using dynamic `posAtDOM` coordinates, unified incremental `syntaxTree` parsing, restricted `HTML_PAIR_RE`/`SPAN_STYLE_RE` from crossing line breaks (preventing `ViewPlugin` crashes), and tightened `FencedCode`/`Table` cursor-reveal boundaries (`touches`) and `HRWidget` layout height.
- **Markdown Parsing & Widget Edge Cases (`imageWidget.ts`, `image.ts`, `checkboxWidget.ts`, `tableEditor.ts`, `mathPreview.ts`):** Added standard `![alt](url)` and Obsidian `![Alt|size]` image rendering with relative `./` path resolution, broken-image placeholders, and `inCode` guards in `imagePreviewExtension` and `checkboxExtension`; added note/heading/block/media transclusion embeds; improved `highlight.js` nested `<span>` parsing; fixed `tableEditor.ts` escaped-pipe parsing and raw Markdown preservation; and fixed `mathPreview.ts` `from` equality and `syntaxTree` tracking.
- **Code Block & Table Typography (`theme.ts`, `editor.css`, `htmlBlockPreview.ts`, `inlineDecorations.ts`):** Scaled code block font size with `--font-size-text`, removed extra bottom margin on `.cm-lp-table table`, and sanitized dangerous inline `style` rules (`position: fixed`, `100vw`/`100vh`, `url(...)`).
- **Coding Sessions Card Readability (`LastSessionCard.vue`, `DevlogSection.vue`, `projectDevlog.ts`, `id.ts`, `en.ts`):** Split semicolon-separated clauses outside parentheses into capitalized bullet points, highlighted inline code and technical tokens as monospace chips, collapsed long parenthetical details and extra items beyond 2 points behind an expand/collapse toggle, separated `Completed` (`accent`) and `Next steps` (`icon-purple`) colors, and updated the devlog agent prompt to use sub-bullets.
- **Light Mode Contrast, Active Tab & Outline Hash Visibility (`themes.css`, `TabItem.vue`, `OutlinePane.vue`):** Darkened `--fg-faint` across all light themes for WCAG AA contrast, changed light `--strong` to neutral dark text, added a top accent indicator (`border-t-2 border-t-accent`) on active tabs, and raised Outline `Hash` icon opacity for clearer hierarchy.
- **Real-Time External File Sync & Watcher Debounce (`AppShell.vue`, `tabs.ts`, `vault.ts`, `vault.rs`):** Auto-reloaded the active clean tab (`!tab.dirty`, guarded by `mtime` and content comparison) and invalidated clean background tab caches on `vault:changed` (debounced 300ms), debounced `vaultStore.refresh()`, and excluded `node_modules` and `target` directories in the Rust file watcher.
- **Project Dashboard Event Guard, License Detection & Agent Prompts (`ProjectDashboard.vue`, `ProjectDocsModal.vue`, `projectDocsGuide.ts`, `projectDevlog.ts`):** Guarded `handleVaultEvents` against empty `vault:changed` payloads (`null`) so dashboard auto-refresh works reliably, updated `LICENSE.md` to `LICENSE` with `ipc.noteRead` existence detection, added stack-agnostic `LICENSE` prompt rules, and updated the devlog prompt to verify facts from `git`, `CHANGELOG.md`, and open checklist targets.
- **Icon & Color Modal Design Alignment (`IconColorModal.vue`):** Standardized modal radius (`rounded-sm`), backdrop (`bg-scrim`), shadow (`shadow-modal`), and primary button text (`text-accent-fg`) to match the rest of the application.

## [1.3.3] - 2026-11-29
### Fixed
- **Binary Asset Write IPC Mismatch (`fs.rs`, `tauri.ts`):** Updated `fs_write_asset` to accept `file_name` and `data: Vec<u8>` matching the frontend `writeAsset` signature, added component name validation, and extracted `prepare_unique_asset_path` shared with `fs_save_asset`.
- **Atomic Note Creation (`note.rs`):** Replaced `exists()` pre-check + `atomic_write` in `note_create` with OS-level `OpenOptions::create_new(true)` to eliminate TOCTOU race conditions on Windows and Unix.
- **Case-Insensitive Non-ASCII Search Offsets (`search.rs`):** Replaced `to_lowercase()` offset calculation with `regex::escape` + `(?i)` so returned byte ranges always align with the original line string.
- **External Modification Conflict Handling (`EditorPane.vue`, `id.ts`, `en.ts`):** Stopped silent disk overwrites on `CONFLICT` errors during note saving and instead notify the user via a warning toast while preserving unsaved editor state.
- **Folder Creation Conflict Detection (`fs.rs`):** Replaced `create_dir_all` with `create_dir` for the target folder in `fs_create_folder` so existing folders properly return `AlreadyExists`.
- **Stateless Markdown Rendering (`render.ts`):** Replaced module-level mutable `activeVaultPath` / `activeDataDir` globals with per-render `RenderEnv` passed through `markdown-it` `env`.
- **Project Mode Image Preview in Editor (`imageWidget.ts`, `EditorPane.vue`):** Passed `dataDir` alongside `vaultPath` into `imagePreviewExtension` so embedded images stored in `app_data_dir` resolve correctly in Edit/Live Preview modes.

## [1.3.2] - 2026-11-29
### Added
- **Safe HTML Block Rendering in Live Preview (`htmlBlockPreview.ts`, `livePreview.ts`, `image.ts`):** Added a `StateField`-based `htmlBlockPreview` CodeMirror extension to render `HTMLBlock` elements (such as `<p align="center">`, `<p align="right">`, `<img>`, `<a>`, `<strong>`) with `DOMPurify` sanitization, local relative image path resolution via `resolveHtmlImageUrl()`, `alt` pill fallback for external images blocked by CSP, internal/external link click handling via `openTarget()`, and `white-space: normal` styling so elements align horizontally in View Mode without interfering with editing in Edit Mode.
- **Sensitive File & API Key Scanner in Git Status (`project.rs`, `models.rs`, `types.ts`, `GitStatusCard.vue`, `id.ts`, `en.ts`):** Added scanning over `uncommitted_files` (up to 50 text files ≤ 256 KiB) to detect sensitive files (`.env`, `.env.*` excluding templates, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`, `id_ed25519`, `*credentials*.json`, `*service-account*.json`) and API key/token patterns (`Private Key`, `Google API Key`, `OpenAI/Anthropic Key`, `GitHub Token`, `AWS Access Key`, `Stripe Live Key`), displaying a red warning banner in the Git Status card without exposing secret contents.

### Changed
- **Project Mode State Storage in `app_data_dir` (`state.rs`, `vault.rs`, `models.rs`, `types.ts`, `image.ts`, `render.ts`, `htmlBlockPreview.ts`, `blockPreview.ts`):** Moved the Project Mode metadata directory (`config.json`, `workspace.json`, `assets/`) from `.kensidian/` at the repository root to `app_data_dir/projects/<sha256-hash>` to prevent dirtying `git status` or accidentally committing/pushing it to remotes (while regular note Vaults continue using `.kensidian/`). Includes `open_lock` serialization in `vault_open`, one-time atomic migration from legacy `.kensidian/` via a staging folder before moving the old `.kensidian/` to Trash upon success, and `VaultInfo.dataDir` support for frontend image asset URL resolution.

### Fixed
- **Windows Terminal Fallback Chain (`project.rs`):** Replaced `cmd /c start powershell` with a sequential fallback chain: Windows Terminal (`wt -d <root>`), PowerShell 7 (`pwsh -NoExit -Command Set-Location`), PowerShell 5 (`powershell -NoExit -Command Set-Location`), Git Bash (`C:\Program Files\Git\bin\bash.exe`), and finally `cmd` as a last resort; all invoked with `CREATE_NO_WINDOW (0x08000000)` to prevent brief black console window flashes.

## [1.3.1] - 2026-11-28
### Added
- **Remote Repository Link in Git Status Card (`GitStatusCard.vue`, `project.rs`, `state.rs`):** Reads the `origin` remote URL once per vault session (cached in `VaultSession` memory), safely converts SSH/HTTPS formats, and renders a direct click-through button to GitHub/GitLab/Remote in the Git Status card header.
- **Project Documents Guide, Templates & Quick Actions (`ProjectDocsModal.vue`, `projectDocsGuide.ts`, `RoadmapCard.vue`, `ChangelogCard.vue`):** Added a `Docs` button in the Project Dashboard header to explain standard project document roles (including the *Design & Specification* category: `DESIGN.md`, `CONTRACT.md`, `FRONTEND.md`, `BACKEND.md` along with 3 writing rules), create template files in 1 click, or copy an AI agent prompt, plus quick actions on the Roadmap and Changelog card empty states.
- **Copy AI Agent Prompt Button in Devlog Modal (`DevlogModal.vue` & `projectDevlog.ts`):** Added a quick *"Auto-log with AI Agent"* banner at the top of the devlog modal to copy a ready-to-use prompt containing the local system date and time, `devlog/` folder creation instructions, and a session format compatible with the dashboard parser.
- **Multi-Ecosystem & Monorepo Tech Stack Detection (`projectStack.ts`):** Added automatic detection for Python, Go, PHP/Laravel, Ruby, Java/Kotlin/Android, Dart/Flutter, Swift, and C/C++, package manager detection (`Bun`, `pnpm`, `Yarn`, `npm`), a `Monorepo` label, and deduplicated dependency aggregation across sub-packages.
- **CLI Commands Popover (`ProjectCliPopover.vue` & `projectCommands.ts`):** Added a `CLI` button in the Project Dashboard header to inspect and copy `dev`, `build`, `test`, and other commands across ecosystems (JS/TS, Tauri, Rust, Laravel, Go, Python, Flutter, Makefile) in one click.
- **Official License File (`LICENSE`):** Added the GNU General Public License v3.0 (`GPL-3.0`) file at the project root.
- **Direct Git Initialization from Dashboard (`project.rs`, `GitStatusCard.vue`, `ProjectDashboard.vue`):** Added the `project_init_git` command (`git init` via `spawn_blocking`) and an **Initialize Git** button in the Git Status card empty state for new projects.

### Changed
- **Presentation Documentation Update (`README.md`):** Restructured `README.md` into product presentation documentation (Markdown editor, vault organization, and Project Mode) complete with screenshots from `screenshot/` and links to the `GPL-3.0` license and `DEVELOPMENT.md`.

### Fixed
- **Dashboard UX for Raw Projects (`GitStatusCard.vue`, `ProjectDashboard.vue`, `ChangelogCard.vue`):** Displays *"No commits yet"* when a repository has no commits, hides the **CLI** button in the header when no commands are detected, and demotes the `Create CHANGELOG.md` button to a secondary style.
- **2-Stage Git Status Detection & `.gitignore` Warning (`project.rs`, `models.rs`, `GitStatusCard.vue`):** Offloaded `git status` execution to `spawn_blocking`, uses full expansion (`-uall`) only when safe so untracked file counts match IDE accuracy (capped at 200 paths in the UI list), and detects missing `.gitignore` or untracked heavy directories (`node_modules`, `target`, `.venv`, etc.) to prevent expensive scans and show a warning in the Git Status card.
- **Multi-Platform Release Workflow (`.github/workflows/release.yml`):** Added `ubuntu-22.04` and `macos-latest` (`universal-apple-darwin`) build matrix targets, Linux system dependencies, cross-platform changelog extraction via `bun`, and a `releaseDraft: true` + `publish-release` job flow so `latest.json` and release assets are published atomically across all OSes.
- **Cross-OS Shortcuts & UI Labels (`platform.ts`, `FileTree.vue`, `HelpModal.vue`, `TabBar.vue`, `SidebarFooter.vue`, `TitleBar.vue`, `RightSidebar.vue`, `FormatToolbar.vue`, `id.ts`):** Added macOS platform detection in `platform.ts` (`⌘`, `⌥`, `⌘⌫`) for dynamic cross-OS shortcut labels, plus `Cmd + Backspace` support for deleting files/folders in `FileTree.vue`.
- **Unix Path Compatibility & Linux Terminal (`paths.rs`, `project.rs`, `ProjectDashboard.vue`):** Fixed `path_starts_with` in `paths.rs` so `/` → `\` separator conversion runs only on Windows (preventing path errors on macOS/Linux), added multi-terminal Linux fallback in `project_open_terminal`, and displayed an error toast if opening the terminal fails.
- **New Project Detection & Explicit Mode (`vault.rs`, `models.rs`, `WelcomeScreen.vue`, `SidebarFooter.vue`):** Expanded automatic project marker detection (Python, Go, PHP, Flutter, Ruby, Java, C/C++, Swift, Makefile) and persisted the `isProject` flag in `.kensidian/config.json` when opening a folder via *"Open project folder..."* so new projects without `.git` still show the Project Dashboard.
- **Selective Project Dashboard Auto-Refresh (`ProjectDashboard.vue`):** Added a `vault:changed` listener with path filtering and a 250ms debounce so deleting or modifying `devlog/`, `CHANGELOG.md`, or target documents automatically refreshes the relevant cards without straining RAM/CPU.
- **Project Dashboard Devlog Card (`LastSessionCard.vue` & `projectDevlog.ts`):** Added a devlog date selector dropdown, displays all sessions for the selected day in a scrollable area, supports multi-line text, and strips raw Markdown syntax for cleaner presentation.
- **Project Dashboard Checklist (`RoadmapCard.vue` & `projectChecklist.ts`):** Prioritizes incomplete tasks at the top of the list (with a *Show completed* option and full scrolling without truncating after the first 8 items), and strips Markdown link syntax `[label](url)` in task text.
- **Project Dashboard UI Polish:** Removed excessive nested cards and pills in the header and Git Status / Last Coding Session cards, fixed the `__project_dashboard__` identifier leak in the title bar, hid note toolbar buttons on the Dashboard tab, refined scrollbars and text contrast, and sorted tech stacks so primary frameworks appear first.
- **Non-Markdown Folder Filtering in Project Mode (`fs.rs`):** Hides folders containing only code/non-Markdown files in the Project Mode file tree using non-blocking recursive traversal (`spawn_blocking`) with short-circuiting and depth limits, while keeping truly empty folders visible.
- **Contextual Right Sidebar Visibility (`AppShell.vue` & `TabBar.vue`):** Hides the right sidebar (*Outline*) and its toggle button when the active tab is the Project Dashboard or an empty tab (`NewTabPage`), without altering the user's `rightSidebarVisible` preference so the sidebar automatically reappears when switching back to a note tab.

## [1.3.0] - 2026-11-24
### Added
- **Project Mode Feature (Project Tracker for Solo Developers):**
  - **Project Mode Distinction & Directory Filtering:** Added an *"Open project folder..."* option to the vault switcher dropdown in the sidebar footer (`SidebarFooter.vue`) and on the welcome screen (`WelcomeScreen.vue`), complete with automatic detection and a project badge (`isProject`).
  - **Smart Ignore for Build & Dependency Directories:** The Rust backend automatically excludes heavy directories such as `node_modules`, `target`, `dist`, `.git`, `.vscode`, and other build folders from file tree traversal and note indexing to keep memory usage low and file-watcher performance optimal.
  - **Directory Deletion Safety Guard:** Added protection to the `fs_delete` command in the Rust backend to prevent accidental deletion of critical source code and project dependency directories.
  - **Git Metadata Integration:** Added the `project_get_git_status` IPC command to quickly read local Git repository status (active branch name, last commit hash, message, author, and timestamp, plus detection of uncommitted changes).
  - **Project Dashboard Interface:** Provided modular dashboard components (`ProjectDashboard.vue`, `GitStatusCard.vue`, `RoadmapCard.vue`, `SessionNoteCard.vue`, and `DevlogModal.vue`) enabling developers to track Markdown roadmap/TODO checklist progress and record coding session logs (*Where I Left Off*) directly into Markdown files.

### Fixed
- **UTF-8 Truncation Handling in Document Search (BUG-01 & BUG-10):**
  - Fixed a potential Rust runtime panic when generating search result snippets in `search.rs` by snapping to valid character boundaries (`floor_char_boundary` and `ceil_char_boundary`) before slicing byte strings, ensuring multi-byte characters (emojis, Asian/non-Latin scripts) no longer crash the application.
  - Aligned search byte-length calculation based on the lowercase query so multi-byte text searches do not overshoot string bounds.
- **Removing Async Blocking on File Writes (BUG-02):**
  - Removed synchronous `thread::sleep` calls inside `atomic_write` (`atomic.rs`) that previously risked temporary UI freezes (Tokio async worker thread starvation).
- **File Watcher Cleanup on Vault Switch/Close (BUG-03):**
  - Added explicit stopping and dropping of the old watcher listener (`*watcher = None`) when closing a vault (`vault_close`) or opening a new one (`vault_open`), preventing memory leaks and duplicate `vault:changed` events.
- **Binary Asset Storage Command Fix (BUG-04):**
  - Rewrote `fs_write_asset` in `fs.rs` to accept all binary file types (PNG, JPG, GIF, WebP images, etc.) and save them to `.kensidian/assets` with automatic unique numbering and write locking (`write_lock`), replacing duplicated logic that mistakenly restricted files to Markdown/text.
- **Note Timestamp Resolution Consistency (BUG-05):**
  - Added a `now_millis()` fallback in `note_write` when the filesystem has coarse mtime granularity (such as FAT32 or NTFS) so the frontend does not falsely detect change conflicts (*false conflict*) on rapid consecutive saves.
- **TOCTOU Race Condition Mitigation in File Operations (BUG-06):**
  - Fixed file/folder existence checks in `fs_create_folder` and `fs_rename` by relying directly on OS error responses to prevent concurrency collisions (TOCTOU).
- **More Reliable Git Status Output Parsing (BUG-07 & BUG-16):**
  - Updated Git status invocation in `project.rs` to use the `-z` format (*NUL-terminated output*) so files with spaces, special characters, or renames (`R`) are parsed accurately without incorrect string truncation.
  - Added `output.status.success()` validation on Git commands (`branch`, `rev-parse`, `status`) so error output on command failure is not misinterpreted as a successful result.
- **Asset Storage Concurrency Synchronization (BUG-08):**
  - Added `write_lock` to `fs_save_asset` in `fs.rs` to prevent race conditions (TOCTOU) when determining unique filenames and copying assets concurrently.
- **Vault Session Deadlock Prevention (BUG-09):**
  - Fixed the `vault_get_current` flow in `vault.rs` by completing vault path iteration and selection before opening a new session, preventing potential lock contention.
- **Cross-Platform Path Normalization (BUG-11):**
  - Adjusted path separator handling in `normalize_path_str` so separator transformation runs only on Windows (`#[cfg(windows)]`), preserving filename integrity on non-Windows platforms.
- **Non-UTF8 File Encoding Warning (BUG-12):**
  - Added explicit encoding checks to `fs_import_external` in `fs.rs` that log a warning to the developer console when importing text files with non-pure UTF-8 encoding.
- **Configuration JSON File Size Limit Protection (BUG-13):**
  - Enabled the `MAX_JSON_BYTES` (1 MiB) safety limit in `store.rs` when loading settings, workspace, and vault configuration files to prevent excessive memory consumption (OOM) from corrupted files.
- **Component-Aware Path Validation (BUG-14):**
  - Replaced plain string prefix path matching with path component-segment comparison (`Path::components()`) in `paths.rs` to prevent pseudo-path traversal outside the vault root (e.g., `C:\foobar` is no longer considered inside `C:\foo`).
- **UNC Path Normalization in File Watcher (BUG-15):**
  - Stripped the Windows verbatim prefix (`\\?\`) from event paths before `.kensidian` folder filtering so file change events are detected consistently across different filesystem drivers.

## [1.2.4] - 2026-11-23
### Added
- **Remove Vault from Session History (Remove from Recent):**
  - Added an option to remove a vault entry from the *recent vaults* list without deleting the physical folder or note files on disk.
  - Added the `vault_remove_recent` Rust backend IPC command with atomic storage (`atomic_write`) and consistent Windows path separator normalization.
  - Added an informative and safe confirmation modal dialog (`RemoveRecentModal.vue`), reassuring users that note files on their computer remain untouched and only the session history reference is cleared.
  - Provided a delete action button (`X` icon) shown on row hover in the sidebar footer vault switcher dropdown (`SidebarFooter.vue`) and on the welcome screen (`WelcomeScreen.vue`).
  - Physically separated the open-vault button and remove-history button elements to prevent event bubbling conflicts that could trigger opening a vault while removing it from history.

## [1.2.3] - 2026-11-20
### Fixed
- **Automatic Number Sequencing in Ordered Lists:**
  - Fixed Live Preview rendering for ordered lists (`1.`, `1.`, `1.`) so numbers are automatically calculated and displayed sequentially (`1.`, `2.`, `3.`, etc.) per CommonMark specifications and Obsidian standards.
  - Fixed the "Ordered List (1.)" toolbar button (`toggleOrderedList`) so when multiple lines are selected and clicked, numbering is ordered sequentially (`1. `, `2. `, `3. `, etc.) while preserving original indentation, and can be toggled off to remove numbers.
- **Table Interaction & Management in Live Preview:**
  - Added a **Delete table** action button in the table footer allowing users to remove the entire table block from the document in one click.
  - Added a **Show Markdown** button next to the table action buttons to directly display and select the table's raw Markdown syntax without layout flicker.
  - Removed automatic transition to raw Markdown when clicking outside the table area, keeping the visual table display stable while interacting with notes.
  - Removed native/floating tooltips on table buttons to prevent floating tooltip glitch bugs on screen.
  - Added support for full table selection shortcut (`Ctrl+A` / `Cmd+A` while a table cell is active) and cross-table selection in the editor, allowing tables to be deleted directly with `Backspace` or `Delete`.

## [1.2.2] - 2026-11-20
### Fixed
- **Vault Opening Optimization & Transition Overlay:** Fixed UI freezes and responsiveness delays when switching or opening vaults by adding a transition overlay (`VaultLoadingOverlay`), deferring workspace configuration parsing until after the load event completes, and deferring recent vault history reads so opening files feels instant.
- **Tab State Consistency on Vault Switch:** Ensured all previous tab and active file states are properly cleared when opening a new vault so the editor does not retain files from the previous vault.
- **Editor Search Rendering (Ctrl+F):** Fixed separation and styling of navigation buttons and the CodeMirror search panel so they do not glitch or overlap when toggled repeatedly.
- **Editor Scroll & Selection:** Aligned editor selection and scroll styling across color themes for better contrast and readability.

## [1.2.1] - 2026-11-20
### Fixed
- **Duplicate Recent Vault Entries:** Fixed vault path normalization in the Rust backend (`vault.rs`) by stripping the Windows verbatim prefix (`\\?\`), preventing the same vault from appearing twice in the recent vaults list.

## [1.2.0] - 2026-11-19
### Security
- **Markdown HTML Sanitization (Anti-Stored XSS):** Integrated comprehensive sanitization using `DOMPurify` on parsed Markdown output (`renderMarkdown`) with a safe profile for HTML, SVG, MathML, `data-*` attributes, and local protocols (`asset:`), preventing potential malicious script execution from notes or release notes.

### Fixed
- **Mouse Selection Highlight in Code Blocks:** Removed CodeMirror's fake `drawSelection()` layer that was hidden behind solid code block backgrounds and switched to native browser selection with semi-transparent styling (`rgba`), making text selection inside code blocks look natural above the code background without obscuring text legibility.
- **SVG Code Block Preview Display (Live Preview):** Fixed messy, vertically stacked SVG preview styling by attaching the `view-content` class, replacing text buttons with crisp SVG icons (checkerboard transparency toggle and copy code), and aligning the segmented toggle buttons ("Code" / "Preview") for smooth mode switching.
- **Document Search (Ctrl + F):** Blocked the built-in WebView browser search bar when pressing `Ctrl + F` and routed it directly to the CodeMirror editor search panel.
- **Search Panel Design:** Redesigned the editor search panel into a modern minimalist floating bar inspired by Obsidian/VS Code with `↑` and `↓` navigation arrow buttons, a proportional non-overlapping `×` close button, and removed cluttering replace inputs and advanced option checkboxes.

### Removed
- **Dead Code Cleanup:** Removed unused legacy components (`NavHeader.vue`, `SidebarTabs.vue`, and `ViewPane.vue`) to slim down bundle size and simplify code maintenance.

## [1.1.9] - 2026-11-19
### Fixed
- **Outline Navigation:** Fixed scroll positioning when clicking a heading in the Outline so the target heading lands directly at the top of the editor viewport (`y: 'start'` with top margin) instead of being obscured or pushed below the screen.
- **Scroll Past End in Editor:** Added CodeMirror's `scrollPastEnd` extension so the end of a document can still be scrolled freely upward during heading navigation.
- **Active Heading Highlight:** Added an active state to the currently selected Outline item so users can track their current heading position.
- **Sticky Tooltip Bug When Dropdown Opens:** Fixed tooltips remaining stuck on screen when a dropdown menu or modal opens by adding automatic tooltip deactivation controls to `IconButton` and `Tooltip`.
- **Standard Tooltip Design:** Replaced all native `title` attributes on Tabs, tab buttons, and the sidebar footer with the custom `Tooltip` component styled to Kensidian's design (`bg-panel-alt`, border, shadow).
- **Tab Bar Layout:** Moved document actions (Copy, Edit/View, more options menu) directly to the right side of the tab bar with proportional spacing so they do not crowd together.
- **Document Deletion Confirmation:** Added a confirmation modal before deleting the active file via the tab bar options menu.
- **File & Folder Count Info:** Moved the total files and folders summary label in the left sidebar to a separate row above the footer without a cramped divider line, complete with an active vault name tooltip.
- **Update Modal (`UpdateModal`):** Improved contrast on the "Download & Install" button so text remains legible across all themes, expanded the release notes area, and added vertical breathing room so text does not touch the bottom border.
- **UTF-8 BOM in Updater Metadata:** Ensured the `latest.json` metadata file is free of BOM characters so the Tauri updater parser does not fail when checking for updates.

## [1.1.8] - 2026-11-18
### Fixed
- Fixed scroll synchronization between Edit and View modes: replaced the ratio-based mechanism with source line-number anchors.
- Empty blank space in CodeMirror after switching modes no longer occurs.
- Scroll position no longer drifts when switching repeatedly between Edit ↔ View modes.
- **Raw Markdown Flicker During Fast Scroll (View Mode):** Eliminated brief flashes of raw Markdown symbols (`###`, `**`, `-`, etc.) when scrolling up/down in long documents by applying a pre-emptive decoration buffer (±3,000 characters outside the viewport).
- **List Typography & Hanging Indent:** Aligned wrapped second and subsequent lines in bullet lists (`•`) and ordered lists (`1.`, `2.`, etc.) cleanly without excessive gaps (hanging indent).
- **List Item Spacing:** Added vertical breathing room between list items so long text blocks do not bunch together.
- **Pseudo-Spacing Around Inline Code:** Adjusted horizontal padding on inline code badges so trailing punctuation (periods, commas, parentheses) sits naturally without blank gaps.
- **Heading Spacing:** Added proportional vertical separation to headings (H1–H6) so they do not sit flush against text or lists below them.
- **In-Place Interactive Tables:** Interactive table editor directly in live preview mode without collapsing into raw Markdown when clicked, complete with Tab/Enter navigation and add/delete row/column buttons.

## [1.1.7] - 2026-11-18
### Fixed
- Fixed automatic release notes extraction in GitHub Actions (replaced bash `awk` with PowerShell for Windows runner compatibility).

## [1.1.6] - 2026-11-17
### Added
- Automatic integration extracting release notes from `CHANGELOG.md` into GitHub Releases and Tauri Updater.
- Rendered release Markdown details directly inside the App Update modal.

## [1.1.5] - 2026-11-17
### Added
- Full note and folder name tooltips on hover in the file tree sidebar.
- Dynamic tooltip positioning to the right of the mouse cursor matching Kensidian's dark visual theme.

## [1.1.4] - 2026-11-17
### Added
- Automatic update pop-up dialog (`UpdateModal`) on app launch when a new release is available.
- Display of release notes (Changelog/Release Notes) directly inside the update dialog using Markdown rendering.
- "Later" option to defer update installation without interrupting workflow.

## [1.1.3] - 2026-11-17
### Fixed
- Improved reactivity of the check-for-updates button in the Help & About modal.
- Added inline status feedback when already on the latest version or when a network error occurs.
- Display of the update release date when a new version is available.

## [1.1.2] - 2026-11-17
### Added
- Automated updater setup via GitHub Actions and the Tauri Updater plugin.
- Minisign signature integration for secure release package downloads.
