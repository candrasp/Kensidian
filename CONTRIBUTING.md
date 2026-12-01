# Contributing to Kensidian

Thank you for your interest in contributing to Kensidian!

## Prerequisites

- [Bun](https://bun.sh/)
- [Rust](https://www.rust-lang.org/tools/install) (stable toolchain)
- Tauri 2 system prerequisites for your OS (Windows WebView2 / macOS Xcode CLT / Linux WebKitGTK)

## Local Development

```bash
bun install
bun run tauri dev
```

## Verification Before Opening a PR

Run type-checking and Rust compilation checks before submitting changes:

```bash
bun x tsc --noEmit
cargo check --manifest-path src-tauri/Cargo.toml
```

## Guidelines

- Keep pull requests focused on a single feature or bug fix.
- Follow existing Vue 3 (`<script setup lang="ts">`), strict TypeScript, and Rust conventions.
- Use semantic theme tokens in templates/styles instead of hardcoded hex/RGB colors.
- Update `CHANGELOG.md` under `[Unreleased]` or the current version if appropriate.
- By contributing, you agree that your contributions will be licensed under the **GPL-3.0** license (see `LICENSE`).
