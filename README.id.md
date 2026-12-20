# Kensidian

<p align="right">
  <a href="README.md">🇬🇧 English</a> &nbsp;|&nbsp;
  <a href="README.id.md"><strong>🇮🇩 Indonesia</strong></a>
</p>

<p align="center">
  <img src="logo.png" alt="Kensidian Logo" width="96" height="96" />
</p>

<p align="center">
  <strong>Aplikasi catatan Markdown desktop lokal yang ringan dan cepat — sekaligus pendamping proyek koding.</strong><br />
  🌐 <a href="https://kensidian.kenvano.my.id"><strong>kensidian.kenvano.my.id</strong></a>
</p>

<p align="center">
  <a href="https://github.com/candrasp/Kensidian/releases/latest"><img src="https://img.shields.io/github/v/release/candrasp/Kensidian?style=flat-square&label=Release" alt="Latest Release" /></a>
  <a href="https://github.com/candrasp/Kensidian/blob/main/LICENSE"><img src="https://img.shields.io/github/license/candrasp/Kensidian?style=flat-square&label=License" alt="License GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue?style=flat-square" alt="Platform Windows, macOS, Linux" />
</p>

<p align="center">
  <img src="screenshot/kensidian.gif" alt="Demo Kensidian" />
</p>

---

## Mengapa Kensidian?

- **100% Offline-First & Tanpa Lock-In**: Tanpa akun, tanpa cloud wajib, tanpa database tertutup. Seluruh catatan dan devlog tersimpan sebagai berkas Markdown (`.md`) biasa di disk Anda dengan *atomic write* yang tahan *crash*.
- **Ringan & Cepat Native (Tauri v2 + Rust)**: Ditenagai backend Rust dan webview bawaan OS — *startup* instan dengan penggunaan RAM jauh lebih kecil dibanding aplikasi berbasis Electron.
- **Dirancang sebagai Pendamping Developer (Mode Proyek)**: Buka repositori koding mana pun untuk mendapatkan dashboard terintegrasi berisi status Git *live*, progres roadmap/TODO, salin cepat perintah CLI, deteksi *tech stack*, serta *devlog* siap AI (*Where I Left Off*).
- **Repo Tetap Bersih (Zero Clutter)**: Di Mode Proyek, Kensidian menyimpan metadata dan aset internalnya di luar repositori (`app_data_dir`), sehingga `git status` Anda tetap bersih.
- **Familiar Seperti Obsidian, Tanpa Bloat**: Penyuntingan Markdown kaya fitur dengan *Live Preview* mulus, WikiLinks, Backlinks, tabel interaktif, matematika KaTeX, render HTML/SVG yang aman, serta 6 skema warna pilihan — siap pakai tanpa kerumitan plugin.
- **Aman & Menenangkan Pikiran**: Sanitasi XSS bawaan dengan `DOMPurify`, peringatan otomatis untuk berkas sensitif & kebocoran API key di Status Git, pengaman penghapusan folder kode sumber, serta *auto-updater* lengkap dengan pratinjau catatan rilis.

---

## 📦 Instalasi

Unduh installer terbaru sesuai sistem operasi Anda dari **[GitHub Releases](https://github.com/candrasp/Kensidian/releases/latest)**:

### Windows
<a href="https://apps.microsoft.com/detail/9pb30fc530j5">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://get.microsoft.com/images/en-us%20light.svg" />
    <img src="https://get.microsoft.com/images/en-us%20dark.svg" alt="Get it from Microsoft" width="200" />
  </picture>
</a>

- **Microsoft Store *(disarankan)*:** Pembaruan ditangani otomatis oleh Store.
- **Installer Standalone:** Unduh berkas `.exe` (NSIS) atau `.msi` dari **[GitHub Releases](https://github.com/candrasp/Kensidian/releases/latest)**, lalu jalankan seperti biasa.

### macOS (Apple Silicon & Intel)
1. Unduh berkas `.dmg`, buka berkas tersebut, lalu seret **Kensidian.app** ke folder **Applications**.
2. Karena aplikasi belum memiliki *Code Signing & Notarization* Apple Developer, macOS Gatekeeper mungkin menampilkan peringatan saat pertama kali dibuka. Untuk membukanya:
   - Buka **System Settings → Privacy & Security → Open Anyway**, **atau**
   - Jalankan perintah berikut di Terminal:
     ```bash
     xattr -cr /Applications/Kensidian.app
     ```

### Linux
- **AppImage *(disarankan agar auto-update di dalam aplikasi berjalan)*:**
  ```bash
  chmod +x Kensidian_*.AppImage
  ./Kensidian_*.AppImage
  ```
- **Debian / Ubuntu (`.deb`):**
  ```bash
  sudo apt install ./Kensidian_*.deb
  ```
  *(Catatan: instalasi melalui `.deb` tidak mendukung auto-update dari dalam aplikasi; pembaruan dilakukan dengan menginstal paket rilis terbaru.)*

---

## ✨ Fitur Catatan & Editor Markdown

### 1. Dual-Mode & Live Preview Halus
- **Mode Baca (View) & Mode Tulis (Edit)**: Beralih seketika dengan pintasan `Ctrl+E` (`Cmd+E` di macOS) atau tombol di bilah tab.
- **Sinkronisasi Scroll Akurat**: Posisi scroll disinkronkan berbasis nomor baris sumber sehingga tidak bergeser saat berpindah mode.
- **Autosave Otomatis**: Perubahan disimpan otomatis secara aman setelah Anda berhenti mengetik, tanpa perlu menekan `Ctrl+S`.
- **Navigasi Cerdas**: Membuka catatan lama otomatis masuk ke Mode View agar siap dibaca; membuat catatan baru langsung masuk ke Mode Edit.

### 2. Tabel Interaktif, Callouts, Diagram SVG/Mermaid & Matematika
- **Callouts Bergaya Obsidian**: Mendukung blok `> [!TYPE]` (`note`, `info`, `todo`, `tip`, `warning`, `danger`, `bug`, `quote`, dll.) lengkap dengan judul kustom, lipatan `+`/`-` (*collapsible*), dan dropdown pemilih tipe di Format Toolbar.
- **Tabel In-Place**: Edit sel tabel langsung di editor tanpa terbongkar menjadi teks mentah, lengkap dengan navigasi `Tab`/`Enter`, tambah/hapus baris dan kolom, tombol **Show Markdown**, serta hapus tabel satu klik.
- **Blok Kode, Pratinjau SVG & Diagram Mermaid**: Dilengkapi *syntax highlighting*, tombol salin kode, pratinjau visual langsung untuk **SVG**, serta diagram **Mermaid** (`flowchart`, `sequenceDiagram`, `erDiagram`, `gantt`, `mindmap`, `timeline`, `pie`) dengan kontrol zoom (`−`, `100%`, `+`).
- **Rumus Matematika**: Mendukung penulisan notasi matematika dengan **KaTeX**.

### 3. Sistem Checkbox & Task List Multi-Kategori
Checkbox dapat diklik langsung di **Mode View** maupun **Mode Edit**, dengan dukungan status tugas ekspresif dan *Dropdown Task Picker* di Format Toolbar:
- `[ ]` **Todo** • `[x]` **Done** • `[/]` **In Progress** • `[-]` **Cancelled**
- `[>]` **Forwarded** • `[i]` **Info** • `[?]` **Question** • `[!]` **Warning**

### 4. Deteksi Kode Warna Otomatis & Salin Sekali Klik
- Mengenali format kode warna **HEX**, **RGB/RGBA**, dan **HSL/HSLA** secara otomatis di dalam catatan.
- Menampilkan kotak pratinjau warna (*color swatch*) interaktif di sebelah kode warna — klik untuk langsung menyalin kode warna ke clipboard.

### 5. Salin Instan Seluruh Halaman (AI Agent-Ready)
- Tombol **Salin** di bilah atas (`Ctrl+Shift+C`) menyalin seluruh isi dokumen Markdown mentah ke clipboard dalam satu klik.
- Praktis untuk alur kerja bersama AI Agent tanpa perlu menyeleksi teks secara manual (`Ctrl+A` lalu `Ctrl+C`).

### 6. Daftar Isi Otomatis (Outline), Memo Cepat, Media & Alat Tulis
- **Outline Sidebar Kanan (`Ctrl+Alt+\`)**: Ekstraksi heading `H1`–`H6` secara real-time dengan highlight heading aktif, *smooth scroll*, serta filter pencarian heading.
- **Memo / Catatan Cepat Multi-Kartu (`Ctrl+Shift+M`)**: Tab `Memo` khusus di sidebar kiri untuk catatan cepat per vault dengan fitur semat ke atas (*pin*), modal baca penuh untuk catatan panjang, menu klik kanan native, dan konfirmasi hapus dua langkah.
- **Manajemen Gambar Terintegrasi**: Tempel screenshot langsung dari clipboard (`Ctrl+V`) atau seret gambar ke editor (tersimpan rapi di `.kensidian/assets/`), lengkap dengan kontrol ukuran visual (preset 25%, 50%, 100%, ±50px, atau drag *grip handle*).
- **Toolbar Format, Pemilih Tautan & Pencarian Cepat**: Format toolbar lengkap dengan **Pemilih Tautan Catatan** (`[Judul](path.md)` dengan resolusi path relatif), context menu bergaya Obsidian, panel pencarian editor (`Ctrl+F`) minimalis, serta **Quick Switcher** (`Ctrl+O`) berbasis pencarian fuzzy.

---

## 📂 Organisasi Vault & Personalisasi

### 7. Pohon Berkas Drag & Drop & Manajemen Vault
- **Drag & Drop Bebas**: Pindahkan berkas/folder masuk ke folder lain atau langsung ke **Root** dengan *floating ghost preview*, visual highlight folder target, dan impor berkas eksternal dari File Explorer.
- **Multi-Seleksi & Tab Bar Fleksibel**: Mendukung seleksi banyak berkas (`Ctrl`, `Shift`, *marquee selection*), penataan ulang tab, *overflow menu*, serta hapus riwayat vault dari daftar sesi tanpa menghapus berkas fisik di disk.

### 8. Kustomisasi Ikon & Warna Berkas
- Personalisasi setiap berkas dan folder melalui menu klik kanan → *Ubah ikon & warna*.
- Tersedia ratusan pilihan ikon **Lucide** dan **FontAwesome Brands** (GitHub, Figma, Discord, dll.), palet warna aksen, serta pencarian ikon real-time.

### 9. Tema, Skema Warna, Tipografi & Bahasa
- **Mode Tampilan**: Gelap (*Dark*), Terang (*Light*), dan Mengikuti Sistem.
- **6 Skema Warna**: *Nord*, *One Dark*, *Tokyo Night*, *Minimal*, *Catppuccin*, dan *Sepia*.
- **Tipografi & Bahasa**: Font lokal bawaan (*Inter*, *JetBrains Mono*, *Atkinson Hyperlegible Next*, *Literata*, *Lora*), ukuran huruf, lebar baris baca, serta antarmuka multi-bahasa (**Indonesia** & **Inggris**).

---

## 🧑‍💻 Mode Proyek (Project Tracker untuk Solo Developer)

Kensidian dapat membuka **Folder Proyek Koding** secara langsung melalui layar awal atau pemilih vault dengan deteksi otomatis lintas ekosistem.

### 10. Dashboard Proyek Terintegrasi
- **Strip Memo Tersemat**: Menampilkan hingga 3 **Catatan Cepat** yang di-pin langsung di bagian atas Dashboard lengkap dengan edit di tempat, salin, lepas sematan, dan modal baca penuh.
- **Deteksi Aturan AI Agent & Setup Proyek**: Mendeteksi keberadaan file aturan AI Agent (`GEMINI.md`, `CLAUDE.md`, `AGENTS.md`, `.cursorrules`, `.github/copilot-instructions.md`) dan menyediakan tombol **Salin Prompt Setup** untuk diskusi perencanaan bertahap pada proyek baru.
- **Status Git & Tautan Remote**: Memantau branch aktif, commit terakhir, jumlah dan daftar perubahan yang belum dicommit (bisa langsung diklik untuk dibuka), serta tombol tautan langsung ke repositori remote (GitHub/GitLab).
- **Progres Target & Checklist**: Membaca checklist dari `ROADMAP.md`, `ROADMAP-BARU.md`, `TODO-PROJEK.md`, `TODO.md`, dan `BUG.md` lengkap dengan progress bar dan filter tugas selesai.
- **Versi & Rilis Terakhir**: Menampilkan ringkasan rilis terbaru langsung dari `CHANGELOG.md`.
- **Akses Cepat Terminal & IDE**: Buka terminal atau IDE yang terdeteksi langsung di direktori proyek.
- **Smart Ignore & Safety Guard**: Otomatis menyembunyikan direktori berat (`node_modules`, `target`, `dist`, `.git`, `.vscode`) serta folder kode non-Markdown dari pohon berkas, dan melindungi folder sumber dari penghapusan tidak sengaja.

<p align="center">
  <img src="screenshot/project-mode.webp" alt="Dashboard Mode Proyek Kensidian" />
</p>

### 11. Catatan Sesi Koding (*Devlog*) & Konteks AI Agent
- Catat progres sesi koding (*Where I Left Off*) ke berkas Markdown di folder `devlog/` dengan pemilih tanggal riwayat sesi.
- Dilengkapi tombol **Salin Konteks Agent** untuk meneruskan ringkasan sesi dan langkah berikutnya ke asisten AI, serta tombol salin prompt AI Agent agar asisten AI dapat menuliskan sesi koding secara otomatis sesuai format dashboard.

<p align="center">
  <img src="screenshot/catat-sesi-coding.webp" alt="Modal Catat Sesi Koding dan Prompt AI Agent" />
</p>

### 12. Panduan Dokumen, Perintah CLI & Deteksi Tech Stack
- **Panduan & Template Dokumen Proyek**: Lihat fungsi dokumen standar proyek (`DESIGN.md`, `CONTRACT.md`, `DB_SCHEMA.md`, `API_SPEC.md`, `FRONTEND.md`, `BACKEND.md`, `ROADMAP.md`, `CHANGELOG.md`, dll.), buat file template 1-klik, atau salin prompt AI Agent.
- **Popover Perintah CLI**: Lihat dan salin perintah `dev`, `build`, `test`, dan lainnya lintas ekosistem (JS/TS, Tauri, Rust, Laravel, Go, Python, Flutter, Makefile) dalam satu klik.
- **Deteksi Tech Stack & Dependensi**: Mengenali stack teknologi, package manager (`Bun`, `pnpm`, `Yarn`, `npm`), status `Monorepo`, serta daftar dependensi proyek secara otomatis.

---

## 💻 Pengembangan (For Developers)

Seluruh panduan teknis untuk pengembang — termasuk prasyarat lingkungan, perintah CLI (`bun tauri dev`, `bun x tsc --noEmit`, `cargo check`, `bun tauri build`), struktur arsitektur proyek, dan konvensi koding — tersedia lengkap di:

👉 **[DEVELOPMENT.md](DEVELOPMENT.md)**

Untuk daftar pembaruan per versi, silakan lihat **[CHANGELOG.md](CHANGELOG.md)**.

---

## 📄 Lisensi

Didistribusikan di bawah lisensi **[GNU General Public License v3.0 (GPL-3.0)](https://github.com/candrasp/Kensidian/blob/main/LICENSE)**.

---

## 🌐 Terhubung

- **Website:** [kensidian.kenvano.my.id](https://kensidian.kenvano.my.id)
- **Threads:** [@kenvanoprabowo](https://www.threads.com/@kenvanoprabowo)
