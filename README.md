# Kensidian

<p align="right">
  <a href="README.md"><strong>🇬🇧 English</strong></a> &nbsp;|&nbsp;
  <a href="README.id.md">🇮🇩 Indonesia</a>
</p>

<p align="center">
  <img src="logo.png" alt="Kensidian Logo" width="96" height="96" />
</p>

<p align="center">
  <strong>A fast, lightweight local Markdown note-taking app — your coding project companion.</strong><br />
  🌐 <a href="https://kensidian.kenvano.my.id"><strong>kensidian.kenvano.my.id</strong></a>
</p>

<p align="center">
  <a href="https://github.com/candrasp/Kensidian/releases/latest"><img src="https://img.shields.io/github/v/release/candrasp/Kensidian?style=flat-square&label=Release" alt="Latest Release" /></a>
  <a href="https://github.com/candrasp/Kensidian/blob/main/LICENSE"><img src="https://img.shields.io/github/license/candrasp/Kensidian?style=flat-square&label=License" alt="License GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue?style=flat-square" alt="Platform Windows, macOS, Linux" />
</p>

<p align="center">
  <img src="screenshot/kensidian.gif" alt="Kensidian Demo" />
</p>

---

## Why Kensidian?

- **100% Offline-First & Zero Lock-In**: No account, no mandatory cloud, no proprietary database. Every note and devlog lives as plain Markdown (`.md`) on your disk with crash-safe atomic writes.
- **Featherweight Native Speed (Tauri v2 + Rust)**: Powered by a Rust backend and your OS's native webview — instant startup and a fraction of the RAM used by Electron-based note apps.
- **Built as a Developer's Companion (Project Mode)**: Open any coding repository to get an integrated dashboard with live Git status, roadmap/TODO progress, CLI command quick-copy, tech stack detection, and AI-ready devlogs (*Where I Left Off*).
- **Zero Repo Clutter**: In Project Mode, Kensidian stores its internal state and assets outside your repository (`app_data_dir`), keeping your `git status` spotless.
- **Obsidian-Familiar, Zero Bloat**: Rich Markdown editing with smooth Live Preview, WikiLinks, Backlinks, interactive tables, KaTeX math, safe HTML/SVG rendering, and 6 curated color schemes — ready out of the box without plugin overhead.
- **Security & Peace of Mind**: Built-in `DOMPurify` XSS sanitization, automatic sensitive-file & API key leak warnings in Git Status, source-folder deletion guards, and an in-app auto-updater with release notes preview.

---

## 📦 Installation

Download the latest installer for your operating system from **[GitHub Releases](https://github.com/candrasp/Kensidian/releases/latest)**:

### Windows
<a href="https://apps.microsoft.com/detail/9pb30fc530j5">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://get.microsoft.com/images/en-us%20light.svg" />
    <img src="https://get.microsoft.com/images/en-us%20dark.svg" alt="Get it from Microsoft" width="200" />
  </picture>
</a>

- **Microsoft Store *(recommended)*:** Automatic updates managed by the Store.
- **Standalone Installer:** Download the `.exe` (NSIS) or `.msi` installer from **[GitHub Releases](https://github.com/candrasp/Kensidian/releases/latest)** and run it to install.

### macOS (Apple Silicon & Intel)
1. Download the `.dmg` file, open it, and drag **Kensidian.app** into your **Applications** folder.
2. Since the app is not yet signed/notarized with an Apple Developer ID, macOS Gatekeeper may show a warning on first launch. To open it:
   - Go to **System Settings → Privacy & Security → Open Anyway**, **or**
   - Run in Terminal:
     ```bash
     xattr -cr /Applications/Kensidian.app
     ```

### Linux
- **AppImage *(recommended for in-app auto-updates)*:**
  ```bash
  chmod +x Kensidian_*.AppImage
  ./Kensidian_*.AppImage
  ```
- **Debian / Ubuntu (`.deb`):**
  ```bash
  sudo apt install ./Kensidian_*.deb
  ```
  *(Note: `.deb` installations do not support in-app auto-update and must be updated manually via new release packages.)*

---

## ✨ Note-Taking & Markdown Editor Features

### 1. Dual-Mode & Smooth Live Preview
- **Read (View) & Write (Edit) Mode**: Switch instantly with `Ctrl+E` (`Cmd+E` on macOS) or the tab bar button.
- **Accurate Scroll Sync**: Scroll position is synced by source line number — no drift when switching modes.
- **Auto-Save**: Changes are saved automatically after you stop typing. No need to press `Ctrl+S`.
- **Smart Navigation**: Opening existing notes goes straight to View Mode; creating new notes opens Edit Mode.

### 2. Interactive Tables, Callouts, SVG/Mermaid Diagrams & Math
- **Obsidian-Style Callouts**: Supports `> [!TYPE]` admonitions (`note`, `info`, `todo`, `tip`, `warning`, `danger`, `bug`, `quote`, etc.) with custom titles, collapsible `+`/`-` folding, and a selector dropdown in the Format Toolbar.
- **In-Place Tables**: Edit table cells directly in the editor without reverting to raw Markdown, with `Tab`/`Enter` navigation, add/remove rows and columns, **Show Markdown** button, and one-click delete.
- **Code Blocks, SVG & Mermaid Preview**: Syntax highlighting, copy button, live visual preview for **SVG**, and **Mermaid** diagrams (`flowchart`, `sequenceDiagram`, `erDiagram`, `gantt`, `mindmap`, `timeline`, `pie`) with zoom controls (`−`, `100%`, `+`).
- **Math Notation**: Supports mathematical notation rendering with **KaTeX**.

### 3. Multi-Category Checkbox & Task List
Checkboxes are clickable directly in **View** and **Edit** Mode, with expressive task statuses and a *Dropdown Task Picker* in the Format Toolbar:
- `[ ]` **Todo** • `[x]` **Done** • `[/]` **In Progress** • `[-]` **Cancelled**
- `[>]` **Forwarded** • `[i]` **Info** • `[?]` **Question** • `[!]` **Warning**

### 4. Auto Color Code Detection & One-Click Copy
- Automatically detects **HEX**, **RGB/RGBA**, and **HSL/HSLA** color codes inside your notes.
- Displays an interactive *color swatch* next to the code — click to copy the color code to clipboard instantly.

### 5. One-Click Page Copy (AI Agent-Ready)
- The **Copy** button in the top bar (`Ctrl+Shift+C`) copies the entire raw Markdown document to clipboard in one click.
- Perfect for AI Agent workflows — no need to manually select all text (`Ctrl+A` then `Ctrl+C`).

### 6. Auto Outline, Quick Memo, Media & Writing Tools
- **Right Sidebar Outline (`Ctrl+Alt+\`)**: Real-time `H1`–`H6` heading extraction with active heading highlight, smooth scroll, and a built-in case-insensitive heading filter.
- **Multi-Card Memo / Quick Note (`Ctrl+Shift+M`)**: Dedicated `Memo` tab in the left sidebar for per-vault quick notes with pin-to-top sorting, full-reading modal for long notes, native right-click context menu, and two-step delete confirmation.
- **Integrated Image Management**: Paste screenshots from clipboard (`Ctrl+V`) or drag images into the editor (saved to `.kensidian/assets/`), with size controls (25%, 50%, 100% presets, ±50px, or drag *grip handle*).
- **Format Toolbar, Note Link Picker & Quick Search**: Full format toolbar with a **Note Link Picker** (`[Title](path.md)` with relative path resolution), Obsidian-style context menu, minimal editor search panel (`Ctrl+F`), and fuzzy **Quick Switcher** (`Ctrl+O`).

---

## 📂 Vault Organization & Personalization

### 7. Drag & Drop File Tree & Vault Management
- **Free Drag & Drop**: Move files/folders into other folders or directly to **Root** with *floating ghost preview*, visual folder highlight, and import from File Explorer.
- **Multi-Select & Flexible Tab Bar**: Supports multi-file selection (`Ctrl`, `Shift`, *marquee selection*), tab reordering, *overflow menu*, and removing vault history without deleting files on disk.

### 8. File Icon & Color Customization
- Personalize every file and folder via right-click → *Change icon & color*.
- Hundreds of **Lucide** and **FontAwesome Brands** icons (GitHub, Figma, Discord, etc.), accent color palette, and real-time icon search.

### 9. Themes, Color Schemes, Typography & Language
- **Display Mode**: Dark, Light, and Follow System.
- **6 Color Schemes**: *Nord*, *One Dark*, *Tokyo Night*, *Minimal*, *Catppuccin*, and *Sepia*.
- **Typography & Language**: Bundled local fonts (*Inter*, *JetBrains Mono*, *Atkinson Hyperlegible Next*, *Literata*, *Lora*), font size, readable line width, and multi-language UI (**Indonesian** & **English**).

---

## 🧑‍💻 Project Mode (Project Tracker for Solo Developers)

Kensidian can open a **Coding Project Folder** directly from the welcome screen or vault picker with automatic cross-ecosystem detection.

### 10. Integrated Project Dashboard
- **Pinned Memo Strip**: Displays up to 3 pinned **Quick Notes** directly at the top of the Dashboard with inline editing, copy, unpin, and a full-reading modal.
- **AI Agent Bootstrap Detection**: Detects whether the project has AI Agent rule files (`GEMINI.md`, `CLAUDE.md`, `AGENTS.md`, `.cursorrules`, `.github/copilot-instructions.md`) and offers a **Copy Setup Prompt** for step-by-step project planning on new folders.
- **Git Status & Remote Link**: Monitors active branch, last commit, number and list of uncommitted changes (clickable to open), plus a direct link button to the remote repository (GitHub/GitLab).
- **Target Progress & Checklist**: Reads checklists from `ROADMAP.md`, `TODO.md`, `BUG.md`, etc. with progress bar and completed task filter.
- **Latest Version & Release**: Shows the latest release summary directly from `CHANGELOG.md`.
- **Quick Terminal & IDE Access**: Open terminal or detected IDE directly in the project directory.
- **Smart Ignore & Safety Guard**: Automatically hides heavy directories (`node_modules`, `target`, `dist`, `.git`, `.vscode`) and non-Markdown code folders from the file tree, while protecting source folders from accidental deletion.

<p align="center">
  <img src="screenshot/project-mode.webp" alt="Kensidian Project Mode Dashboard" />
</p>

### 11. Coding Session Log (*Devlog*) & AI Agent Context Handoff
- Log coding progress (*Where I Left Off*) to Markdown files in a `devlog/` folder with a date history picker.
- Includes a one-click **Copy Agent Context** button to hand off session summaries and next steps to your AI assistant, plus a ready-made AI Agent prompt for logging sessions automatically.

<p align="center">
  <img src="screenshot/catat-sesi-coding.webp" alt="Coding Session Log Modal and AI Agent Prompt" />
</p>

### 12. Document Guide, CLI Commands & Tech Stack Detection
- **Project Document Guide & Templates**: View the purpose of standard project documents (`DESIGN.md`, `CONTRACT.md`, `DB_SCHEMA.md`, `API_SPEC.md`, `FRONTEND.md`, `BACKEND.md`, `ROADMAP.md`, `CHANGELOG.md`, etc.), generate file templates in one click, or copy an AI Agent prompt.
- **CLI Command Popover**: View and copy `dev`, `build`, `test`, and other commands across ecosystems (JS/TS, Tauri, Rust, Laravel, Go, Python, Flutter, Makefile) in one click.
- **Tech Stack & Dependency Detection**: Automatically detects stack, package manager (`Bun`, `pnpm`, `Yarn`, `npm`), `Monorepo` status, and project dependencies.

---

## 💻 Development (For Developers)

All technical guides for developers — including environment prerequisites, CLI commands (`bun tauri dev`, `bun x tsc --noEmit`, `cargo check`, `bun tauri build`), project architecture, and coding conventions — are available in:

👉 **[DEVELOPMENT.md](DEVELOPMENT.md)**

For the per-version changelog, see **[CHANGELOG.md](CHANGELOG.md)**.

---

## 📄 License

Distributed under the **[GNU General Public License v3.0 (GPL-3.0)](https://github.com/candrasp/Kensidian/blob/main/LICENSE)**.

---

## 🌐 Connect

- **Website:** [kensidian.kenvano.my.id](https://kensidian.kenvano.my.id)
- **Threads:** [@kenvanoprabowo](https://www.threads.com/@kenvanoprabowo)
