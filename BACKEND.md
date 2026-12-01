# BACKEND.md — Kensidian Backend Specification (Rust / Tauri 2)

This document is the **single source of truth for the backend**. Document language: **English**. Code and identifier names: **English**. Its counterpart is `FRONTEND.md` (UI and screen behavior).

## 0. How to Use This Document

1. The IPC contract in **§12 is identical** to `FRONTEND.md` §12. That section is copied from `FRONTEND.md`; if it changes, update `FRONTEND.md` first and copy it over in the same change.
2. Priority on conflict: **current user command → §12 → other sections of this document → `FRONTEND.md`** (for UI behavior only).
3. **MUST** and **FORBIDDEN** are binding. **Target** refers to metrics that must be measured (§14).
4. Agent behavior rules (do not run commands without being asked, do not fabricate APIs, report honestly) follow `GEMINI.md`. Since `GEMINI.md` is written for Vue/TypeScript, the Rust equivalent is in **§13**.
5. This document only references crate function names that were verified in the crate source (14 Nov 2026). For any other API: **read its definition first, do not guess**.
6. Crate versions are pinned exactly (§2). Change them only upon user request.

---

## 1. Overview and Principles (MUST)

The backend is the Rust process inside the Tauri application. It serves the frontend over IPC, watches the vault directory, builds the search index, and backs up the vault to Cloudflare R2 on user command.

1. **The backend is the only component that touches disk and network.** The frontend does not use `plugin-fs`, does not `fetch` R2 directly, and does not store secrets.
2. **All paths from the frontend are relative to the vault root** and strictly validated (§6). Paths escaping the vault are rejected.
3. **Never lose user data.** Atomic writes, conditional writes (`expectedMtime`), move-to-trash by default, and no silent destructive operations.
4. **Note contents are untrusted** (may be written by an agent). The backend treats contents strictly as text; it never executes, evaluates, or passes them to a shell.
5. **Low RAM usage** (the reason this project exists, see `FRONTEND.md` §14): no polling, no idle timers, streaming for large files, small SQLite cache.
6. **R2 backup is one-way and manual.** No automatic sync under any circumstances (§11).
7. **Avoidable race conditions are eliminated.** Single write lock per vault, single index writer, and `origin` classification based on content fingerprints (§8, §9).
8. No `unsafe`, no `unwrap()`/`expect()` in non-test code (§13).

---

## 2. Tech Stack (MUST, pinned versions)

Latest stable versions on crates.io as of **14 Nov 2026**, pinned with `=` in `Cargo.toml`. `Cargo.lock` **must** be committed.

| Need | Crate | Version | Notes |
|---|---|---|---|
| Desktop shell | `tauri` | `2.12.5` | `protocol-asset` feature (for `assetProtocol`, `FRONTEND.md` §3.3) |
| Build | `tauri-build` | `2.7.4` | build-dependency. If `cargo check` rejects its pairing with `tauri`, follow the pairing used by the `create-tauri-app` template |
| Plugin | `tauri-plugin-opener` | `2.7.3` | used from Rust for `reveal_item_in_dir` |
| Plugin | `tauri-plugin-dialog` | `2.8.4` | used by frontend to pick folders |
| Serialization | `serde` (`derive` feature), `serde_json` | `1.0.229`, `1.0.154` | |
| Errors | `thiserror` | `2.0.21` | |
| Async & IO | `tokio` (`rt`, `fs`, `io-util`, `sync`, `time` features) | `1.54.1` | **not** the `full` feature |
| Streams | `tokio-util` (`io` feature) | `0.7.20` | `ReaderStream`, `CancellationToken` |
| File watcher | `notify`, `notify-debouncer-full` | `8.2.2`, `0.7.0` | debouncer-full depends on `notify` 8.2 |
| Index | `rusqlite` (`bundled` feature) | `0.42.0` | FTS5 enabled on bundled build (`libsqlite3-sys` 0.40.0 builds with `-DSQLITE_ENABLE_FTS5`) |
| Trash | `trash` | `5.3.0` | `trash::delete(path)` |
| Unicode | `unicode-normalization` | `0.1.26` | NFC |
| Directory walk | `walkdir` | `2.5.0` | |
| Hashing | `sha2` | `0.11.1` | SHA-256 for sync manifest |
| Credentials | `keyring` | `4.2.0` | default `v1` features (Windows Credential Manager, macOS Keychain, Secret Service on Linux) |
| HTTP | `reqwest` | `0.13.5` | `default-features = false`, features `native-tls`, `stream`, `system-proxy` |
| S3 signing | `rusty-s3` | `0.11.0` | `default-features = false`, `rustcrypto` feature; generates presigned URLs only, no HTTP |
| URL | `url` | `2.5.8` | `Url` type for `rusty-s3` |
| Dev | `tempfile` | `3.27.0` | dev-dependency for testing (§16) |

Rationale:
- **R2 via `rusty-s3` + `reqwest`**, instead of `aws-sdk-s3`: the AWS SDK is heavy to compile and bloats binary size. R2 is S3-compatible, and we only need `PutObject`.
- **`reqwest` with `native-tls`**: `reqwest` 0.13's default `rustls` feature uses `aws-lc-rs` (heavy C build). `native-tls` uses SChannel on Windows (primary platform). On Linux, OpenSSL dev packages are required.
- **`rusqlite` `bundled`**: SQLite is compiled with the app, ensuring consistent version and FTS5 across all OSes. Requires a C compiler (MSVC Build Tools are already required for Tauri).

Verification status: version availability and API names have been checked in crate sources. **Feature combinations have not been compiled yet**; Phase B0 must run `cargo check` and report the result (§17).

**FORBIDDEN**: `aws-sdk-*`, `tauri-plugin-fs`, `tauri-plugin-http`, `tokio` `full` feature, `anyhow`, `chrono`/`time` (use `std::time`), `once_cell`/`lazy_static` (use `std::sync::OnceLock`), `parking_lot` (use `std::sync`), `rayon`, `regex` (hand-written scanner in `links.rs`), `async-trait`, logging libraries (v1), and adding crates without asking the user.

---

## 3. Project Setup and Configuration

### 3.1 `src-tauri/Cargo.toml` (dependencies section, MUST)
```toml
[dependencies]
tauri = { version = "=2.12.5", features = ["protocol-asset"] }
tauri-plugin-opener = "=2.7.3"
tauri-plugin-dialog = "=2.8.4"
serde = { version = "=1.0.229", features = ["derive"] }
serde_json = "=1.0.154"
thiserror = "=2.0.21"
tokio = { version = "=1.54.1", default-features = false, features = ["rt", "fs", "io-util", "sync", "time"] }
tokio-util = { version = "=0.7.20", features = ["io"] }
notify = "=8.2.2"
notify-debouncer-full = "=0.7.0"
rusqlite = { version = "=0.42.0", features = ["bundled"] }
trash = "=5.3.0"
unicode-normalization = "=0.1.26"
walkdir = "=2.5.0"
sha2 = "=0.11.1"
keyring = "=4.2.0"
reqwest = { version = "=0.13.5", default-features = false, features = ["native-tls", "stream", "system-proxy"] }
rusty-s3 = { version = "=0.11.0", default-features = false, features = ["rustcrypto"] }
url = "=2.5.8"

[build-dependencies]
tauri-build = "=2.7.4"

[dev-dependencies]
tempfile = "=3.27.0"

[profile.release]
opt-level = "s"
lto = "thin"
strip = true
```
Note: `lto = "thin"` is chosen so release builds remain reasonable on machines with limited RAM.

### 3.2 Bootstrap (`lib.rs`)
Order in `run()`:
1. `tauri::Builder::default()`, register `opener` and `dialog` plugins.
2. `manage(AppState::new())`; `setup` prepares `AppDirs` (`app_data_dir()`, created if missing).
3. `invoke_handler(generate_handler![...])` containing **all** §12.3 commands (no more).
4. On app exit (`RunEvent::Exit`): run `vault_close` logic best-effort (stop watcher, cancel sync, checkpoint WAL).
5. No business logic in `lib.rs`.

### 3.3 Permissions and CSP
- Backend **does not** define `AppManifest`; app commands are callable from the main window.
- `capabilities/default.json` follows `FRONTEND.md` §3.4. Frontend permissions are only `opener` (open URL) and `dialog` (pick folder). **No** `fs:*` or `http:*` permissions.
- CSP follows `FRONTEND.md` §3.3 and **does not change** for R2, because R2 is contacted only from Rust.
- `vault_open` configures `asset_protocol_scope()` (§7.1).

---

## 4. Module Structure and State

```
src-tauri/
  build.rs  Cargo.toml  tauri.conf.json  capabilities/default.json
  src/
    main.rs              # only calls lib::run()
    lib.rs               # builder, plugins, state, invoke_handler
    constants.rs         # all constants (§13)
    error.rs             # IpcErrorCode, IpcError, AppError, From<io::Error>
    models.rs            # §12.2 types (serde)
    state.rs             # AppState, VaultSession
    commands/            # thin: validate args → call module → map error
      mod.rs  vault.rs  fs.rs  note.rs  search.rs  backlinks.rs  store.rs  sync.rs
    vault/               # paths, names, write lock, note cache, icon config
      mod.rs  paths.rs  names.rs  lock.rs  self_writes.rs  notes_cache.rs  config.rs
    storage/             # local storage outside the vault
      mod.rs  atomic.rs  app_dirs.rs  recent.rs  json_store.rs
    watcher/
      mod.rs  normalize.rs  classify.rs  reconcile.rs
    index/
      mod.rs  db.rs  schema.rs  scan.rs  apply.rs  query.rs  links.rs  resolve.rs  snippet.rs
    sync/
      mod.rs  config.rs  credentials.rs  plan.rs  manifest.rs  upload.rs  run.rs
```

Rules:
- `commands/*` only validate and map. Logic lives in modules.
- One file, one responsibility; size limits in §13.

### 4.1 State
```rust
struct AppState {
    dirs: AppDirs,                                   // app_data_dir
    session: RwLock<Option<Arc<VaultSession>>>,      // std::sync::RwLock
}
struct VaultSession {
    info: VaultInfo,
    root: PathBuf,                                   // user-provided path
    canonical_root: PathBuf,                         // canonicalized on open
    write_lock: Mutex<()>,                           // single write lock (§8.4)
    self_writes: Mutex<SelfWrites>,                  // §8.4
    cache: RwLock<NotesCache>,                       // known notes + folders (§9)
    index: IndexHandle,                              // channel to indexer thread + read connection (§10)
    watcher: WatcherHandle,                          // §9
    sync: SyncManager,                               // §11
}
```
- Commands clone `Arc<VaultSession>` at the start (`NOT_FOUND`, message "vault is not open", if absent) and use it until completion. Switching vaults mid-command is safe: the in-flight command finishes on its old session.
- Every command touching disk or SQLite: `async fn` wrapping blocking work in `tauri::async_runtime::spawn_blocking`.
- Mutexes are **never** held across `.await`. Lock order when multiple are needed: `write_lock` → `self_writes` → `cache`. Poisoned mutexes are recovered via a `lock()` helper (not `unwrap`).

---

## 5. Errors and Type Mapping

### 5.1 Errors
```rust
#[derive(Serialize)] #[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum IpcErrorCode { NotFound, Conflict, Exists, Denied, TooLarge, InvalidName, Io,
                    SyncNotConfigured, SyncAuth, SyncNetwork, SyncBusy }
#[derive(Serialize)]
struct IpcError { code: IpcErrorCode, message: String }
```
- `AppError` (thiserror) has `code()`; all commands return `Result<T, IpcError>`.
- `From<io::Error>`: `NotFound → NOT_FOUND`, `PermissionDenied → DENIED`, `AlreadyExists → EXISTS`, others → `IO`.
- `message`: English, brief, for debugging. **Must not** contain absolute paths, secrets, or presigned URLs. UI uses the code mapping in `FRONTEND.md` §15.2.

### 5.2 Serde
- IPC structs: `#[serde(rename_all = "camelCase")]`.
- String enums: `FileEntry.kind` and `VaultEvent.kind`/`origin` → `lowercase`; `SyncProgress.phase` and `SyncResult.status` → `lowercase`; `SyncIssue.kind` → `snake_case`.
- `mtime` and similar timestamps: `i64` epoch milliseconds. `size`: `u64` (safe below 2^53 for JS).
- `Settings` and `Workspace` are treated as **opaque** (`serde_json::Value`); the backend does not modify, add, or remove fields (§7.3).

---

## 6. Path and Name Validation (`vault/paths.rs`, `vault/names.rs`)

### 6.1 Relative path rules (MUST)
`validate_rel(&str) -> Result<RelPath, AppError>` runs in **every** command before touching disk. Vault root = empty string `''`.

1. Normalize to **NFC** first, then validate.
2. Separator is `/` only. Reject `\`, leading `/`, trailing `/`, `//`, control characters (including NUL), and empty, `.`, or `..` components → `INVALID_NAME`.
3. Reject components **starting with `.`** (hidden items and `.kensidian` are reserved) → `INVALID_NAME`.
4. Reject characters `< > : " | ? *` in any component, Windows device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`, case-insensitive, with or without extension), and components ending in `.` or space. These rules apply on **all OSes** so vaults remain portable and match the frontend validator.
5. Component length ≤ `NAME_MAX_CHARS` (255), total ≤ `PATH_MAX_CHARS` (1024).
6. Note = file with `.md` extension (case-insensitive). Backend always creates lowercase `.md`. File operations (`note_*`) whose path does not end in `.md` → `INVALID_NAME`.

### 6.2 Safe resolution to absolute path
`resolve(session, rel) -> PathBuf`:
1. Join `canonical_root` with `rel`.
2. If path exists: `canonicalize`, then verify `starts_with(canonical_root)`; otherwise → `DENIED`.
3. If path does not exist yet (creating file/folder): `canonicalize` the **nearest existing ancestor**, verify `starts_with(canonical_root)`, then append remaining components.
4. Items that are symlinks or reparse points (Windows: `FILE_ATTRIBUTE_REPARSE_POINT` via `std::os::windows::fs::MetadataExt`) are **skipped** in listings, scans, and sync; direct operations on such items → `DENIED`.

### 6.3 Absolute → relative path
For watcher events: `strip_prefix(canonical_root)`, join components with `/`, NFC. Watcher is registered on `canonical_root` so path prefixes stay consistent.

---

## 7. Vault and Local Storage

### 7.1 Vault lifecycle
`vault_open(path)` (MUST follow this order):
1. Validate: absolute path, exists, is directory → `NOT_FOUND`/`DENIED`.
2. Close old session if any (cancel sync, stop watcher, close indexer, checkpoint WAL, `forbid_directory` on old asset scope).
3. Create `.kensidian/` if missing; delete leftover temp files `.*.kensidian-*.tmp` older than 10 minutes.
4. Configure asset scope: `app.asset_protocol_scope().allow_directory(root, true)` then `forbid_directory(root/.kensidian, true)`.
5. **Start watcher first** (§9), then scan vault (walk + `stat`, without reading contents) to build `NotesCache` (notes and folders). Because event processing is idempotent, no changes are missed between the two.
6. Open `index.db` and send `FullScan` job to the indexer thread (background, §10).
7. Record in recent vaults (§7.2), store session, return `VaultInfo`. `vault_open` **does not** wait for indexing to finish.

`vault_create(parentPath, name)`: validate `name` (§6.1 items 2–5, no leading `.`) → `INVALID_NAME`; create folder with `create_dir` (`EXISTS` if already present); then run `vault_open` for that path.

`vault_close`: same as step 2, then clear session.

`VaultInfo.name` = last path component.

### 7.2 App data location (`app_data_dir()`)
| File | Contents |
|---|---|
| `settings.json` | `Settings` (global, opaque) |
| `recent.json` | `VaultInfo[]` (absolute paths), max `RECENT_VAULTS_MAX` (10), newest first |

- `vault_list_recent` returns `recent.json` as-is (without filtering missing directories).
- `vault_get_current` returns the first entry whose directory **still exists**, otherwise `null`. This command **does not** open the vault.
- On vault open: move to front, deduplicate by path (case-insensitive on Windows), truncate to 10.

### 7.3 Files inside `.kensidian/`
| File | Contents | Written by |
|---|---|---|
| `config.json` | `{ "version": 1, "itemStyles": { path: ItemStyle } }` | `item_style_set` (under write lock) |
| `workspace.json` | `Workspace` (opaque) | `workspace_save` (under write lock) |
| `sync.json` | `{ "version": 1, "endpoint", "bucket", "prefix" }` | `sync_config_save` (under write lock) |
| `sync-manifest.json` | sync manifest (§11.8) | sync task only |
| `index.db` (+ `-wal`, `-shm`) | SQLite index | indexer thread only |

JSON storage rules (`storage/json_store.rs`), applying to `settings_load`/`settings_save` and `workspace_load`/`workspace_save`:
- All writes are **atomic** (§8.2).
- `settings_save`/`workspace_save` accept a `serde_json::Value` JSON object; max size `MAX_JSON_BYTES` (1 MiB) → `TOO_LARGE`.
- `*_load`: missing file → `null`. Corrupt JSON → rename to `{name}.corrupt-{epochMs}.json`, return `null` (frontend uses defaults). Keep at most 3 `corrupt` files, delete older ones.
- `vault_config_load` when `config.json` is missing or corrupt → `{ itemStyles: {} }` (corrupt file renamed as above).

### 7.4 `item_style_set(path, style)`
- Runs under write lock.
- `style = null`: remove key `path` (without checking existence, so stale keys can be cleaned up).
- `style != null`: `path` must be `''` or an existing path (`NOT_FOUND` otherwise). `icon.set` ∈ {`lucide`, `fa-brands`}; `icon.name` matches `^[a-z0-9-]{1,64}$`; `color` is one of the 9 `IconColor` values. Otherwise → `INVALID_NAME`.
- Key migration (under the same lock as the file operation): `fs_rename(from, to)`: key `from` → `to`, keys prefixed with `from/` → `to/` + remainder. `fs_delete(path)`: delete key `path` and all keys prefixed with `path/`.
- External renames or deletes do not migrate keys; stale keys are harmless and cleaned up via `item_style_set(path, null)`.

---

## 8. File Operations and Writing

### 8.1 Common command pattern
1. Acquire session (§4.1). 2. `validate_rel` all paths (§6). 3. Write operations: acquire `write_lock`. 4. Execute in `spawn_blocking`. 5. Map errors (§5).

### 8.2 Atomic write (`storage/atomic.rs`)
`atomic_write(target, bytes, precheck)`:
1. Create temp file in the **same folder**: `.{name}.kensidian-{pid}-{counter}.tmp` (starts with `.`, so ignored by watcher and listings).
2. Write all bytes, `sync_all()`.
3. Run `precheck` (e.g., mtime check, §8.3) — on failure → delete temp file, return error.
4. `std::fs::rename(temp, target)` (replaces target; on Windows Rust's `rename` overwrites existing files).
5. If any step fails → delete temp file; target **remains unchanged**.
6. Windows: `rename` can fail transiently due to antivirus or indexer (`PermissionDenied`/sharing violation). Retry up to 3 times with 20, 50, 100 ms delays before giving up (`DENIED` or `IO`).

### 8.3 Per-command behavior
| Command | Behavior |
|---|---|
| `fs_list_dir(path)` | `read_dir`; return folders and `.md` files (not symlinks, not starting with `.`); `mtime`/`size` from `metadata` (folders: `size = 0`). Not a directory or missing → `NOT_FOUND`. Names returned as-is from disk |
| `vault_list_notes` | from `NotesCache` (no disk read) → `NoteRef[]` |
| `note_read(path)` | `metadata`: `size > MAX_NOTE_BYTES` (10 MiB) → `TOO_LARGE` before reading; read bytes, invalid UTF-8 → `IO`; strip leading UTF-8 BOM. Contents are **not** normalized (CRLF preserved) |
| `note_write(path, content, expectedMtime)` | under lock: file must exist (`NOT_FOUND`; "Save As" uses `note_create`); `content > 10 MiB` → `TOO_LARGE`; register fingerprint in `self_writes` (§8.4); `atomic_write` with `precheck` = read original file's mtime right before rename and compare with `expectedMtime` (ms) → mismatch = `CONFLICT`; return `{ mtime }` from `stat` of final file. Bytes written verbatim as received |
| `note_create(path, content?)` | under lock: `EXISTS` if present; create parent folders (`create_dir_all`, each component already validated); `atomic_write`; register fingerprint and `create` token; return `{ mtime }` |
| `fs_create_folder(path)` | under lock: `EXISTS` if present; `create_dir_all`; `create` token |
| `fs_rename(from, to)` | under lock: `from` must exist; `to` must not exist (`EXISTS`), **unless** differing only in case on the same entry. Notes must remain `.md`. Moving a folder into its own descendant → `INVALID_NAME`. `std::fs::rename`; `rename` token; migrate icon keys (§7.4); cache and index are updated via watcher events (§9), not by the command |
| `fs_delete(path, toTrash)` | under lock: root (`''`) or `.kensidian` → `DENIED`. `toTrash = true`: `trash::delete`; **if it fails → `IO`, never silently fall back to permanent delete**. `toTrash = false`: `remove_file`/`remove_dir_all`. `delete` token; remove icon keys |
| `reveal_in_file_manager(path)` | `resolve` then `tauri_plugin_opener::reveal_item_in_dir`; missing → `NOT_FOUND` |

### 8.4 Write lock and `self_writes` (anti-race core)
- `write_lock` is a single `Mutex<()>` per session. All write commands (§12.6 item 1) hold it for the entire operation; read commands do not.
- `SelfWrites`:
  ```rust
  struct Fingerprint { size: u64, hash: u64 }            // content hash: std::hash::DefaultHasher
  struct SelfWrites {
      files: HashMap<String, (Fingerprint, Instant)>,    // path → our write fingerprint
      ops: Vec<(OpKind, String, Option<String>, Instant)>, // one-shot create/rename/delete tokens
  }
  ```
- **MUST order inside lock**: (1) compute content fingerprint, (2) register in `files`/`ops`, (3) then `rename`/disk operation. This ensures the watcher never sees an event before the record is registered.
- TTL `SELF_WRITE_TTL_MS` = 5000. Expired entries are pruned on every insert and whenever the watcher flushes a batch.
- Usage by watcher: §9.5.

---

## 9. Watcher and Events

### 9.1 Pipeline
`notify-debouncer-full` (timeout `WATCH_DEBOUNCE_MS` = 100 ms, recursive on `canonical_root`) → handler sends batch over `std::sync::mpsc` to a single **event worker thread** → normalize → derive event kind → classify `origin` → update `NotesCache` → send job to indexer → emit `vault:changed`.
The debouncer handler must do no heavy work (forward only).

### 9.2 Normalization and filtering
Events are dropped if the path: is inside or equal to `.kensidian`, has a component starting with `.`, or (for files) is not `.md`. Paths are converted to relative NFC (§6.3). Temp files `.*.tmp` are already filtered by the `.` rule.

### 9.3 Deriving event kind (cache as truth)
The kind from `notify` is only a hint of **which path was touched**. Final kind is determined from `NotesCache` and current disk state (`symlink_metadata`):

| On disk | In cache | Result |
|---|---|---|
| yes | no | `create` |
| yes | yes | `modify` (files only; folder `modify` is dropped) |
| no | yes | `delete` |
| no | no | dropped |

- **Rename**: `from → to` pair from debouncer (`RenameMode::Both`). If `from` is in cache and `to` is on disk and not in cache → `rename` event (single event for a folder) and cache is updated (for folders: all descendant keys move prefix). Incomplete pairs are treated as `delete` + `create`.
- **New external folder** (e.g., copied folder containing files): on folder `create`, walk its subtree, add all notes and folders to cache, and emit `create` for the folder and each note inside.
- **Deleted folder**: single `delete` event for the folder; all descendant keys removed from cache.

### 9.4 Emit
Batches are emitted as `vault:changed` with `VaultEvent[]`, chunked per `EVENT_CHUNK_SIZE` (500) events. Each batch preserves processing order. Cache and indexer are updated **before** emit.

### 9.5 `origin` classification (race-free)
Performed when flushing a batch (not when raw events arrive):
1. `create`/`modify` on file `P`: if `self_writes.files[P]` exists and is unexpired, compute **current** file fingerprint; **match** → `self` (entry removed); **mismatch or no entry** → `external`.
2. `create`/`delete`/`rename` (file or folder) with an unexpired `(kind, path[, to])` token → `self` (token consumed **once**); otherwise `external`.
3. Consequence: an external write following an app write (different content) is never misclassified as `self`. An external write with identical content is treated as `self` (harmless: content is the same).

### 9.6 Status and recovery
- `vault:watching` = `true` once watcher is active.
- Watcher error or overflow: emit `vault:watching = false`, run **reconcile** (`watcher/reconcile.rs`): rescan vault, compare with cache, emit synthetic `create`/`modify`/`delete` events (`origin: external`; `modify` if `mtime` or `size` differs), then attempt to reattach watcher; on success → `vault:watching = true`.
- Watcher and worker stop when the session closes (drop).

---

## 10. Index, Search, and Backlinks

### 10.1 File and version
`.kensidian/index.db`, `PRAGMA user_version = 1`. Version mismatch or corrupt file → delete `index.db`, `-wal`, `-shm`, and rebuild. The index is strictly a cache.

### 10.2 Schema
```sql
CREATE TABLE notes (
  id INTEGER PRIMARY KEY,
  path TEXT NOT NULL UNIQUE,
  name_lower TEXT NOT NULL,           -- name without .md, lowercase, NFC
  mtime INTEGER NOT NULL,
  size INTEGER NOT NULL,
  indexed INTEGER NOT NULL DEFAULT 0  -- 1 = content indexed
);
CREATE INDEX notes_name ON notes(name_lower);

CREATE TABLE lines (
  id INTEGER PRIMARY KEY,
  note_id INTEGER NOT NULL,
  line INTEGER NOT NULL,              -- 1-based, counting blank lines
  text TEXT NOT NULL
);
CREATE INDEX lines_note ON lines(note_id);

CREATE VIRTUAL TABLE lines_fts USING fts5(
  text, content='lines', content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);
CREATE TRIGGER lines_ai AFTER INSERT ON lines BEGIN
  INSERT INTO lines_fts(rowid, text) VALUES (new.id, new.text);
END;
CREATE TRIGGER lines_ad AFTER DELETE ON lines BEGIN
  INSERT INTO lines_fts(lines_fts, rowid, text) VALUES ('delete', old.id, old.text);
END;

CREATE TABLE links (
  note_id INTEGER NOT NULL,
  line INTEGER NOT NULL,
  target_norm TEXT NOT NULL,
  target_name TEXT NOT NULL,
  context TEXT NOT NULL
);
CREATE INDEX links_target ON links(target_name);
CREATE INDEX links_note ON links(note_id);
```
- No foreign keys or `ON DELETE CASCADE`. **Explicit** deletion in a single transaction: `DELETE FROM lines WHERE note_id = ?` (triggers `lines_ad`), `DELETE FROM links WHERE note_id = ?`, then the `notes` row.
- Search uses the `unicode61` tokenizer: matches per word with prefix, **does not** match mid-word substrings (e.g., "ana" does not match "banana"). This is a v1 limitation (§18.2).

### 10.3 Connections and pragmas
- Two connections: **writer** (owned by indexer thread) and **reader** (`Mutex<Connection>`, used by `search_query`/`backlinks_*` in `spawn_blocking`).
- Pragmas: `journal_mode=WAL`, `synchronous=NORMAL`, `cache_size=-8192` (8 MiB), `mmap_size=0`, `busy_timeout=2000`. On session close: `PRAGMA wal_checkpoint(TRUNCATE)`.

### 10.4 Indexer thread (single writer)
- One thread blocking on `IndexJob` channel: `FullScan`, `Upsert(path)`, `Remove(path)`, `RemovePrefix(dir)`, `RenamePath{from,to}`, `RenamePrefix{from,to}`, `Shutdown`. Job sources are only: `vault_open` (`FullScan`) and the watcher event processor (§9). **Commands never write to the index.**
- `FullScan`: compare `NotesCache` with `notes` table. New notes or changed `(mtime, size)` → `Upsert`; rows without a cache match → delete.
- `Upsert(path)`: `stat`; read content (skip if `size > INDEX_MAX_NOTE_BYTES` = 5 MiB: `notes` row remains with `indexed = 0`); single transaction: delete old `lines`/`links`, insert new rows, set `indexed = 1`.
- Indexed lines: split on `\n` (strip trailing `\r`), skip empty or whitespace-only lines, truncate to `INDEX_MAX_LINE_CHARS` (2000) chars. Frontmatter is indexed.
- `RenamePrefix`: `UPDATE notes SET path = ?to || substr(path, length(?from) + 1) WHERE substr(path, 1, length(?from) + 1) = ?from || '/'` (no `LIKE`, since `%` and `_` are valid in filenames). `name_lower` does not change on folder rename.
- `index:status` event: `{ indexing: true }` when queue is non-empty, `{ indexing: false }` when empty (debounced 150 ms to prevent flicker).

### 10.5 `search_query(query, caseSensitive, limit)`
1. Clamp `limit` to 1..=`SEARCH_MAX_LIMIT` (500). Empty query after `trim` → `[]`.
2. Tokenize: split on Unicode whitespace; double-quoted text becomes **one phrase**. Max `SEARCH_MAX_TERMS` (10) tokens; excess ignored.
3. FTS5 expression: wrap each token in `"..."` (doubling internal quotes); append `*` (prefix) to the **last non-phrase token**. Join tokens with spaces (implicit AND). Example: `foo bar` → `"foo" "bar"*`.
4. Query pattern (must pass §16 smoke test):
   ```sql
   SELECT n.path, l.line, l.text
   FROM lines_fts JOIN lines l ON l.id = lines_fts.rowid JOIN notes n ON n.id = l.note_id
   WHERE lines_fts MATCH ?1
   ORDER BY lines_fts.rank, n.path, l.line
   LIMIT ?2
   ```
5. `caseSensitive = true`: fetch `min(limit × 5, 2000)` rows, filter out rows not containing **all** tokens as exact-case substrings; truncate to `limit`.
6. Each result becomes `SearchHit { path, name, line, snippet, ranges }`; `name` = filename without `.md`. While indexing is in progress, results may be incomplete (frontend is notified via `index:status`).

### 10.6 Snippets and `ranges` (`index/snippet.rs`)
- Operate on `Vec<char>` of the line. Case-insensitive matching uses `simple_lower(c)`: `c.to_lowercase()` if it yields a single char, otherwise `c` (keeps indices aligned).
- Match ranges = all occurrences of each token (no special prefix handling, plain substring). Because FTS ignores diacritics, a line can match without ranges (e.g., `cafe` ↔ `café`): empty `ranges` is fine.
- If line length ≤ `SNIPPET_MAX_CHARS` (200) after `trim` → full line. Otherwise a 200-char window containing the first range, starting 40 chars before the range (clamped), with `…` at truncated start/end.
- `ranges` are **UTF-16 code unit** offsets (JS string indices) **inside the final `snippet`**, including leading `…`, half-open `[start, end)`. Computed from prefix sum of `char::len_utf16()`.

### 10.7 Link extraction (`index/links.rs`)
Hand-written per-line scanner (no `regex`):
1. Ignore lines inside fenced code blocks (lines starting with ≤ 3 spaces then ``` or `~~~`, until matching fence) and text inside inline code (`` `...` ``).
2. Find `[[ ... ]]` on a single line, including `![[ ... ]]` (embeds count as links).
3. Link content → target: cut at first `|` (alias), then at first `#` (heading/block), `trim`. Empty (e.g., `[[#Heading]]`) → ignore.
4. `target_norm` = NFC, replace `\` with `/`, strip `.md` suffix (case-insensitive), lowercase. `target_name` = last segment of `target_norm`.
5. `context` = trimmed line, truncated to 200 chars with `…`.

### 10.8 Link resolution and backlinks (`index/resolve.rs`)
Resolution rules match frontend: match by name (without `.md`, case-insensitive) or relative path.
1. **Candidates** for link `L` from source `S`: all notes `N` with `N.name_lower = L.target_name` and (`L.target_norm` contains no `/`, **or** `N`'s path without `.md` lowercase equals `L.target_norm`, **or** ends with `/` + `L.target_norm`).
2. **Pick**: candidate in the same folder as `S`; if none, shortest path (char count); on tie, lexicographical path order.
3. `backlinks_get(P)`: fetch `links` with `target_name = lower_name(P)`; for each link resolve from its source; keep if it resolves to `P` and source ≠ `P` (self-links excluded). One `BacklinkRef` per occurrence, ordered by source path then `line`. Unknown `P` → `[]`.
4. `backlinks_count(P)`: count of **distinct source notes** from the same result.

---

## 11. Cloudflare R2 Backup

### 11.1 v1 Scope
| Yes | No (v1) |
|---|---|
| One-way upload local → R2, **only when user clicks button** | Automatic, scheduled, or on-close sync |
| Upload only new or changed files | In-app restore (download) |
| Resume after interruption (manifest) | Deleting objects in R2 when files are deleted/renamed locally |
| All non-hidden files (notes, images, attachments) + `.kensidian/config.json` | Multipart upload (files > 100 MiB are skipped) |
| Cancel anytime | Client-side encryption |

Because objects are never deleted, locally deleted or renamed files remain in R2 (safe as backup, though the bucket may retain old copies). Object keys mirror the vault structure, so manual restore is simply copying back from the R2 dashboard or an S3 tool like rclone.

### 11.2 Cloudflare-side setup (done by user, menu names may vary)
1. Create an R2 bucket (private).
2. Create an R2 API token with **Object Read & Write** permission, scoped to that bucket.
3. Copy: S3 endpoint (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`), **Access Key ID**, and **Secret Access Key** (shown only once).
4. Enter in Settings > Backup (`FRONTEND.md` §7.15).

### 11.3 Configuration and credentials
- **Non-secret** per vault in `.kensidian/sync.json`: `endpoint`, `bucket`, `prefix`.
  - `endpoint`: `https` scheme, host ending in `.r2.cloudflarestorage.com`, no path, query, or credentials in URL.
  - `bucket`: 3–63 chars, lowercase letters, digits, and `-`, not starting/ending with `-`.
  - `prefix`: max 200 chars, no leading or trailing `/`, no `..`, no control chars; may be empty. Violation → `INVALID_NAME`.
- **Secrets** globally in OS keyring: single entry (service `kensidian`, user `r2`) containing JSON `{ "id", "secret" }`. `hasCredentials` = entry exists. Keyring unavailable (e.g., Linux without Secret Service) → `IO`, message "credential store unavailable".
- Secrets are **never**: sent to frontend, written to any file (including `.kensidian/`, which is backed up), or included in error messages or events. Read from keyring only during `sync_start`/`sync_test`, dropped after the run.

### 11.4 Client and object keys
- `Bucket::new(endpoint, UrlStyle::Path, bucket, "auto")`, `Credentials::new(id, secret)`.
- Object key = `prefix + "/" + relativePathNFC` (without `prefix`: just relative path).
- Each upload: `PutObject::new(&bucket, Some(&creds), key).sign(Duration::from_secs(SYNC_URL_EXPIRY_SECS))` produces a presigned URL; sent with `reqwest` `PUT`.
- `reqwest::Client` created once per run: `connect_timeout(15s)`, `read_timeout(60s)`, `redirect(Policy::none())`.
- `Content-Length` **must** be set explicitly (including for empty files, `0`); `Content-Type` from extension via a small lookup map in code (`md` → `text/markdown; charset=utf-8`, `png`, `jpg`/`jpeg`, `gif`, `webp`, `svg`, `pdf`, `json`, `txt`; otherwise `application/octet-stream`).
- **All** `reqwest` errors MUST have `.without_url()` called before converting to a message: presigned URLs contain credentials and signature in the query string.

### 11.5 File scope
Walk from root with `walkdir` (without following symlinks):
- Skip: symlinks/reparse points, entries starting with `.` (including `.git`, `.obsidian`, `.trash`) and all of `.kensidian/` **except** `.kensidian/config.json`.
- Include all other regular files, regardless of extension.
- `size > SYNC_MAX_FILE_BYTES` (100 MiB) → `too_large` issue (not uploaded).

### 11.6 Plan (`sync/plan.rs`)
`scanning` phase (`done`/`total` = files checked):
1. Load manifest (§11.8). If manifest `target` ≠ current `endpoint|bucket|prefix` → treat manifest as empty.
2. For each file: manifest entry with matching `(size, mtime)` → **unchanged** (no hash computed). Otherwise compute SHA-256 (streaming); matches manifest `sha256` → unchanged (update entry's `size`/`mtime`); different or no entry → add to upload list with its hash.
3. `bytesTotal` = sum of upload list sizes.

### 11.7 Upload (`sync/upload.rs`, `sync/run.rs`)
`uploading` phase (`done`/`total` = files in upload list):
1. Concurrency `SYNC_CONCURRENCY` = 4 (`Semaphore` + `JoinSet`). Files are **not** loaded fully into memory: `tokio::fs::File` → `ReaderStream` → `reqwest::Body::wrap_stream`.
2. Per file: initial `stat` → upload while computing streaming SHA-256 → final `stat`. If `(size, mtime)` changed **or** stream hash ≠ plan hash → `changed_during_sync` issue, **not** recorded in manifest (will be re-uploaded on next sync). This handles non-atomic writes by agents during read.
3. Success (HTTP 2xx) → record `{ size, mtime, sha256 }` in manifest and increment `bytesDone`.
4. Retries: network errors, timeouts, HTTP 5xx, 429 → up to `SYNC_MAX_ATTEMPTS` (3) with 1, 2, 4 s backoff (cancellation-aware). Final failure → `upload_failed` issue.
5. Fatal errors abort the entire run: HTTP 401/403 → `SYNC_AUTH`; missing bucket (404 `NoSuchBucket`) → `SYNC_NOT_CONFIGURED`; `SYNC_ABORT_AFTER_FAILURES` (5) **consecutive** network failures → `SYNC_NETWORK`. Result `failed` with `error` set.
6. File read failure (permissions, OS lock) → `read_failed` issue, continue to next file.
7. Cancellation (`sync_cancel`): `CancellationToken`; in-flight uploads abort on next chunk (aborted PUT creates no object). Result `cancelled` with partial counts.
8. Progress: `sync:progress` at most every `SYNC_PROGRESS_MS` (250 ms); one `sync:finished` at the end.

### 11.8 Manifest (`.kensidian/sync-manifest.json`)
```json
{ "version": 1, "target": "<endpoint>|<bucket>|<prefix>",
  "files": { "<relativePath>": { "size": 0, "mtime": 0, "sha256": "<hex>" } },
  "lastResult": null }
```
- Atomically written by the sync task every `SYNC_MANIFEST_FLUSH_EVERY` (25) uploads, on completion, and on cancellation. A crash between upload and flush → file is re-uploaded (safe because `PUT` is idempotent).
- Entries for locally deleted files are retained (objects remain in R2).
- `sync_status.lastResult` is read from here.

### 11.9 Commands
- `sync_config_load`: read `sync.json` + check keyring → `SyncConfig`.
- `sync_config_save`: validate §11.3, write `sync.json` (under write lock).
- `sync_credentials_set/clear`: keyring.
- `sync_test`: `PUT` empty object `{prefix}/.kensidian-check`. 403 → `SYNC_AUTH`, `NoSuchBucket` or empty config → `SYNC_NOT_CONFIGURED`, network → `SYNC_NETWORK`.
- `sync_start`: no vault → `NOT_FOUND`; missing config or credentials → `SYNC_NOT_CONFIGURED`; already running → `SYNC_BUSY`. If valid, spawn on `tauri::async_runtime::spawn` and return immediately.
- `sync_cancel`, `sync_status`: per §12.3. Only one run per session (`SyncManager` holds token and last progress).

---

## 12. IPC Contract (Frontend ⇄ Rust Backend)

> This section is **identical** to `FRONTEND.md` §12 (copied 14 Nov 2026). Do not edit here.

> This section **must be identical** to `BACKEND.md`. On any change, update both documents in the same commit.

### 12.1 Conventions
- **Paths** are always **relative to the vault root**, `/` separator, no leading `/`. Root = `''`. Note paths **include** `.md` (`Riset/Ide.md`). The frontend **never** sends/receives absolute paths except `VaultInfo.path`.
- **Timestamps** (`mtime`) = epoch milliseconds (`number`).
- Command names are **snake_case**; JS arguments are **camelCase** (Tauri converts).
- Errors are returned as `IpcError` objects (§12.2). The frontend wraps them into `IpcException`.
- The backend normalizes names to Unicode **NFC** and rejects paths escaping the vault (`..`).

### 12.2 Types (`src/lib/ipc/types.ts`)
```ts
import type { ItemStyle } from '@/lib/icons/registry'

export interface VaultInfo   { path: string; name: string }          // absolute path: display & convertFileSrc only
export interface FileEntry   { path: string; name: string; kind: 'file' | 'folder'; mtime: number; size: number }
export interface NoteRef     { path: string; name: string; mtime: number }   // name = without .md
export interface NoteContent { content: string; mtime: number; size: number }
export interface SearchHit   { path: string; name: string; line: number; snippet: string; ranges: [number, number][] }   // line: 1-based; ranges: UTF-16 offsets (JS string indices) inside snippet, [start, end)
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
  bytesDone: number; bytesTotal: number    // files needing upload only
  current: string | null                   // relative path currently being processed
}
export interface SyncIssue { path: string; kind: 'too_large' | 'changed_during_sync' | 'read_failed' | 'upload_failed' }
export interface SyncResult {
  status: 'ok' | 'partial' | 'cancelled' | 'failed'   // 'ok' only when issues is empty
  error: IpcErrorCode | null               // set when status is 'failed'
  uploaded: number; unchanged: number; bytesUploaded: number
  issues: SyncIssue[]
  startedAt: number; finishedAt: number    // epoch ms
}
export interface SyncStatus { running: boolean; progress: SyncProgress | null; lastResult: SyncResult | null }
```

### 12.3 Command list (MUST)
| Command | Arguments | Return | Possible errors | Notes |
|---|---|---|---|---|
| `settings_load` | — | `Settings \| null` | IO | `null` = never saved |
| `settings_save` | `settings: Settings` | `void` | IO | |
| `vault_list_recent` | — | `VaultInfo[]` | — | max 10, newest first |
| `vault_get_current` | — | `VaultInfo \| null` | — | last vault still on disk |
| `vault_open` | `path: string` (absolute) | `VaultInfo` | NOT_FOUND, DENIED | set asset scope, start watcher + indexer |
| `vault_create` | `parentPath: string, name: string` | `VaultInfo` | EXISTS, INVALID_NAME, DENIED | create folder then open |
| `vault_close` | — | `void` | — | stop watcher |
| `vault_config_load` | — | `VaultConfig` | IO | folder/file icon styles |
| `item_style_set` | `path: string, style: ItemStyle \| null` | `void` | NOT_FOUND, IO | `null` = remove style. Replaces `vault_config_save`: frontend **never** writes the whole config (prevents read-modify-write races) |
| `workspace_load` / `workspace_save` | — / `workspace: Workspace` | `Workspace \| null` / `void` | IO | per vault |
| `fs_list_dir` | `path: string` | `FileEntry[]` | NOT_FOUND | direct children **only**; folders + `.md`; unsorted (frontend sorts); ignore hidden items (leading `.`) |
| `vault_list_notes` | — | `NoteRef[]` | — | all `.md` in vault |
| `note_read` | `path: string` | `NoteContent` | NOT_FOUND, TOO_LARGE, IO | TOO_LARGE if >10 MB |
| `note_write` | `path: string, content: string, expectedMtime: number` | `{ mtime: number }` | CONFLICT, NOT_FOUND, IO | `CONFLICT` if disk mtime ≠ `expectedMtime` (required, never `null`). **Atomic** write (temp file + rename); see §12.6 |
| `note_create` | `path: string, content?: string` | `{ mtime: number }` | EXISTS, INVALID_NAME, IO | auto-creates parent folders |
| `fs_create_folder` | `path: string` | `void` | EXISTS, INVALID_NAME | |
| `fs_rename` | `from: string, to: string` | `void` | NOT_FOUND, EXISTS, INVALID_NAME | also used for moving. `itemStyles` keys (folder: all descendants) are migrated in the same operation |
| `fs_delete` | `path: string, toTrash: boolean` | `void` | NOT_FOUND, DENIED | default `toTrash = true`. Related `itemStyles` keys are also removed |
| `reveal_in_file_manager` | `path: string` | `void` | NOT_FOUND | |
| `search_query` | `query: string, caseSensitive: boolean, limit: number` | `SearchHit[]` | — | full-text (SQLite FTS5); frontend uses `limit = 100` |
| `backlinks_get` | `path: string` | `BacklinkRef[]` | — | |
| `backlinks_count` | `path: string` | `number` | — | for StatusBar; count of **notes** linking here (not line count) |
| `sync_config_load` | — | `SyncConfig` | IO | per vault; `endpoint`/`bucket`/`prefix` empty if unconfigured |
| `sync_config_save` | `config: SyncConfigInput` | `void` | INVALID_NAME, IO | validates endpoint (https, `*.r2.cloudflarestorage.com` host), bucket, prefix |
| `sync_credentials_set` | `accessKeyId: string, secretAccessKey: string` | `void` | IO | stored in OS keyring; write-only, never returned |
| `sync_credentials_clear` | — | `void` | IO | |
| `sync_test` | — | `void` | SYNC_NOT_CONFIGURED, SYNC_AUTH, SYNC_NETWORK | writes small object `{prefix}/.kensidian-check` to verify write permission |
| `sync_start` | — | `void` | NOT_FOUND, SYNC_NOT_CONFIGURED, SYNC_BUSY | returns immediately; runs in background; progress via events |
| `sync_cancel` | — | `void` | — | safe to call anytime |
| `sync_status` | — | `SyncStatus` | — | for restoring UI (e.g., after vault reopen) |

### 12.4 Events from backend
| Event | Payload | Description |
|---|---|---|
| `vault:changed` | `VaultEvent[]` | Sent **in batches** (backend debounces ±100ms). Frontend subscribes with `listen()` once on vault open |
| `vault:watching` | `boolean` | File watcher status → `vault.watching` |
| `index:status` | `{ indexing: boolean }` | `true` while search index is building/updating in background → `vault.indexing`; `SearchPanel` shows "Mengindeks catatan…" (12px `fg-faint`) and re-runs search when it becomes `false` |
| `sync:progress` | `SyncProgress` | Max 4 times per second |
| `sync:finished` | `SyncResult` | Exactly once per `sync_start` |

`origin: 'self'` events for `modify` on the currently open tab are **ignored** (mtime is already updated from `note_write` result).

### 12.5 Wrapper and mock
- `ipc/index.ts` exports a typed `ipc` object (one function per command, e.g., `ipc.noteRead(path)`) and `isTauri` (`'__TAURI_INTERNALS__' in window`). Implementation: `tauri.ts` if `isTauri`, otherwise `mock.ts`. Env var `VITE_MOCK_IPC=1` forces mock.
- `IpcException extends Error { code: IpcErrorCode }`. Components **do not** call `invoke` directly; only via `ipc`.
- **`mock.ts` MUST** (so frontend can be developed and tested in browser without backend): in-memory vault with ±40 notes across 4 folder levels, containing wikilinks (some unresolved), frontmatter + tags, task lists, tables, multi-language code blocks, one very long note (±300 KB), one note with §10.3 security test payload. Simulated latency 30–120ms. Secret button in Settings > About (`import.meta.env.DEV` only): "Simulate external change" triggers `vault:changed`. Mock also simulates R2: in-memory config, `sync_start` emits ±20 `sync:progress` over ±3 seconds then `sync:finished` (one sample `issues`), `sync_test` succeeds.
- Wikilink resolution is done on the **frontend** using `noteIndex`: match name (without `.md`, case-insensitive) or relative path; if multiple candidates, pick same folder as source note, then shortest path.

### 12.6 Backend behavior guarantees (concurrency and `.kensidian/`)
Binding on `BACKEND.md`. Goal: no race conditions between commands, between commands and watcher, or between the app and external writers (agents).

1. **Single write lock per vault.** All commands modifying disk or config (`note_write`, `note_create`, `fs_create_folder`, `fs_rename`, `fs_delete`, `item_style_set`) run sequentially under one mutex. Read commands (`note_read`, `fs_list_dir`, `vault_list_notes`, `search_query`, `backlinks_*`) do not acquire the lock.
2. **Conditional write.** Inside the lock: write to temp file, read original file's mtime **right before** rename, compare with `expectedMtime`; mismatch → discard temp file and return `CONFLICT`. The remaining window (external writer writing between check and rename) is tiny and cannot be closed without OS file locks; accepted.
3. **`origin` determination.** Before rename, backend records its write fingerprint (size + content hash, computed with `std`) in `self_writes[path]` (inside the lock). When the watcher flushes a batch (after debounce), a `create`/`modify` event gets `self` **only if** the file's current fingerprint on disk matches the record; otherwise `external`. Records are removed on match or after 5 seconds. For `fs_rename`/`fs_delete`/`fs_create_folder`, backend records a one-shot `(kind, path)` token consumed by the matching event. Thus, an external write following an app write is never misclassified as `self`.
4. **Single-writer indexer.** The index is updated only by the initial scan and watcher event pipeline on a single thread; commands never write to the index directly.
5. **`.kensidian/`** at the vault root holds `config.json` (`VaultConfig`), `workspace.json`, `sync.json` (`SyncConfigInput`), `sync-manifest.json`, and `index.db` (SQLite FTS5). Created on `vault_open` if missing. Watcher, `fs_list_dir`, `vault_list_notes`, search, and backlinks **ignore all of** `.kensidian/` (so index writes do not trigger events). `index.db` is strictly a cache: corrupt or schema mismatch → delete and rebuild. JSON files are written atomically under the write lock (except `sync-manifest.json`, written only by the sync task). `Settings` (global) is stored in the app data folder, not in the vault.
6. **R2 sync only reads the vault.** It does not acquire the write lock, so it never blocks saving. Only one sync runs at a time (`SYNC_BUSY`). Files modified while being read are not recorded as uploaded and are reported as `changed_during_sync`. `vault_open`/`vault_close` cancel any running sync. Details in `BACKEND.md` §11.

---

## 13. Rust Code Rules (MUST)

Rust equivalent of `GEMINI.md`. Agents **do not run commands** (`cargo`, `git`, etc.) unless explicitly requested by the user in the current message; write the exact command and reason, then wait.

| Unit | Limit |
|---|---|
| `.rs` file (excluding `#[cfg(test)]`) | ≤ **250 lines** |
| Single function | ≤ **30 lines** |
| Function parameters | ≤ **4** (more → use a struct) |
| Nesting depth | ≤ **3** (use early return and `?`) |
| Files modified in one task | ≤ **5** |

Rules:
1. FORBIDDEN: `unsafe`, `unwrap()`, `expect()`, `panic!`, `todo!`, `unimplemented!`, `dbg!`, `println!`/`eprintln!` in non-test code. Fallible slice indexing must use `get()`.
2. All errors map to `AppError` (§5); no silently swallowed errors.
3. Blocking work (disk, SQLite, hashing) only in `spawn_blocking` or dedicated threads; **never hold a mutex across `.await`**.
4. Lock order: `write_lock` → `self_writes` → `cache`. Only the indexer thread writes to SQLite.
5. No magic numbers: all limits in `constants.rs` (table below).
6. No premature abstractions (traits/generics for single use), no dead code, no comments repeating the code (comments explain **why** only).
7. Do not fabricate crate APIs. Read their definitions in crate sources before use; if unsure, say "I'm not sure" and ask.
8. Do not add crates or change versions (§2) without user approval.
9. IPC contract §12 is not changed unilaterally: if a needed command is missing from the table, stop and ask.

### Constants (`constants.rs`)
| Name | Value |
|---|---|
| `NAME_MAX_CHARS` / `PATH_MAX_CHARS` | 255 / 1024 |
| `MAX_NOTE_BYTES` | 10 MiB |
| `MAX_JSON_BYTES` | 1 MiB |
| `RECENT_VAULTS_MAX` | 10 |
| `WATCH_DEBOUNCE_MS` / `EVENT_CHUNK_SIZE` | 100 / 500 |
| `SELF_WRITE_TTL_MS` | 5000 |
| `INDEX_MAX_NOTE_BYTES` / `INDEX_MAX_LINE_CHARS` | 5 MiB / 2000 |
| `SEARCH_MAX_TERMS` / `SEARCH_MAX_LIMIT` / `SNIPPET_MAX_CHARS` | 10 / 500 / 200 |
| `SYNC_MAX_FILE_BYTES` | 100 MiB |
| `SYNC_CONCURRENCY` / `SYNC_MAX_ATTEMPTS` / `SYNC_ABORT_AFTER_FAILURES` | 4 / 3 / 5 |
| `SYNC_PROGRESS_MS` / `SYNC_MANIFEST_FLUSH_EVERY` / `SYNC_URL_EXPIRY_SECS` | 250 / 25 / 600 |

### Post-coding check
Without running commands: check IDE diagnostics (rust-analyzer) for all modified files and fix all errors and warnings from new code. Final report uses `GEMINI.md` §7 format with a `Rust check:` line (one of: diagnostics clean / not yet verified / N issues remaining) and suggests the user run `cargo check` and `cargo clippy`. FORBIDDEN to claim passing if not verified.

---

## 14. Performance and Resource Budgets

Numbers below are **targets** measured in Phase B5 (reference: i3 laptop, 8 GB RAM, 1,000 notes ±3 KB).

| Metric | Target |
|---|---|
| Rust process RAM when idle (1,000-note vault, index complete) | ≤ 40 MB |
| Additional RAM during sync (4 parallel uploads) | ≤ 30 MB |
| `vault_open` return (scan phase, no content) | ≤ 300 ms (1,000) / ≤ 1.5 s (10,000) |
| Full background indexing | ≤ 5 s (1,000 notes) |
| `search_query` | ≤ 80 ms p95 |
| `backlinks_get` / `backlinks_count` | ≤ 30 ms |
| `note_read` (100 KB) / `note_write` (including fsync) | ≤ 10 ms / ≤ 50 ms |
| 200 files changed simultaneously | `vault:changed` batch sent ≤ 500 ms after debounce |
| Sync scan, 1,000 unchanged files | ≤ 2 s (`stat` only) |

Rules:
1. No polling and no idle timers: event-driven watcher, indexer blocks on channel, sync runs only on demand.
2. SQLite cache 8 MiB, `mmap_size=0`.
3. Fixed threads: debouncer, event worker, indexer. Everything else uses Tauri's blocking pool.
4. Large files are always streamed (sync) or rejected (`TOO_LARGE`); no unbounded full-file reads.

---

## 15. Error Handling and Edge Cases

| Situation | Behavior |
|---|---|
| Vault folder deleted/moved while open | watcher error → `vault:watching = false`; subsequent commands `NOT_FOUND` |
| Disk full while writing | `IO`; temp file cleaned up; target unchanged |
| File locked by OS (antivirus, Windows indexer) | `rename` retried 3× (§8.2), then `DENIED`/`IO` |
| Non-UTF-8 note | `note_read` → `IO` (not lossy-read to avoid corrupting file on save) |
| Symlink or reparse point | skipped in listing/scan/sync; direct operations → `DENIED` |
| NFD filename on disk (Linux) | displayed as-is; new names created by backend are always NFC (§6) |
| Many simultaneous events | chunked by `EVENT_CHUNK_SIZE`; cache and index updated before emit |
| Corrupt `index.db` or schema version mismatch | deleted and rebuilt; search temporarily empty (`index:status` active) |
| Keyring unavailable | `IO` "credential store unavailable"; sync cannot start |
| Switch or close vault while sync is running | sync is cancelled first (result `cancelled`) |
| Switch vault while old command is running | old command finishes on its old session `Arc` |
| Two app instances on the same vault | unsupported in v1 (no cross-process locking beyond SQLite); see §18.2 |

---

## 16. Testing

The backend includes the following tests as part of the tasks (do not add tests outside this list). Use `tempfile` for temporary filesystems.

**Unit (`cargo test`)**
1. `validate_rel`: `..`, absolute, `\`, Windows device names, leading `.`, NFC vs NFD, length limits.
2. `resolve`: symlinks escaping vault rejected; new paths inside vault accepted.
3. `atomic_write` + `note_write`: success, `CONFLICT` on mtime mismatch, temp file cleaned up on failure.
4. `origin` classification: self write → `self`; external write with different content after our write → `external`; `rename`/`delete` tokens consumed once; TTL expiry.
5. Icon key migration on file/folder rename and delete.
6. FTS expression builder: doubled quotes, prefix on last token, 10-token limit, phrases.
7. `snippet`/`ranges`: correct UTF-16 offsets for emojis and combining characters; windowing and `…`.
8. Link extraction: fenced code blocks, inline code, aliases, headings, embeds, `[[#Heading]]`.
9. Link resolution: same folder preferred, shortest path, lexicographical tie-break; self-links excluded.
10. Sync plan: unchanged via `(size, mtime)`, unchanged via hash, new file, different target clears manifest, `.kensidian` files other than `config.json` skipped.
11. Sync error messages contain neither `X-Amz-` nor secrets.
12. **FTS5 smoke test**: create `lines_fts` on bundled SQLite, run §10.5 query pattern (MATCH + JOIN + `rank`) and delete via trigger.

**Manual (requires R2 account)**: `sync_test` succeeds; upload file with spaces and Unicode characters in its name; mid-sync cancellation; re-run and verify only changed files are uploaded; wrong credentials → `SYNC_AUTH`. If R2 rejects an unsigned `Content-Type` header, add it to `PutObject::headers_mut()` so it is included in the signature.

---

## 17. Development Phases

Work sequentially; finish one phase completely before the next (B4 may run in parallel after B1).

### Phase B0 — Skeleton
`Cargo.toml` (§3.1), `lib.rs`, `error.rs`, `models.rs`, `state.rs`, `constants.rs`, stub all §12.3 commands returning `NOT_FOUND`.
**Done when:**
- [ ] `cargo check` is clean with pinned versions (report if `reqwest`/`rusty-s3` feature combinations need adjustment).
- [ ] Frontend (non-mock) can invoke every command and receive a formatted `IpcError`.

### Phase B1 — Vault and file operations
`paths`, `names`, `atomic`, `write_lock`, `self_writes`, `vault_*`, `fs_*`, `note_*`, `reveal_in_file_manager`, `settings_*`, `workspace_*`, icon config.
**Done when:**
- [ ] Tests §16 items 1–3 and 5 pass.
- [ ] Opening a vault, creating/renaming/deleting (to trash) notes and folders work; icon styles persist and migrate on rename.
- [ ] Images in vault render via `asset://`; `.kensidian/` is unreadable via asset scope.

### Phase B2 — Watcher and events
Pipeline §9, `NotesCache`, `origin` classification, reconcile.
**Done when:**
- [ ] Test §16 item 4 passes.
- [ ] Writing from an external editor emits `external`; saving from the app emits `self`; copying a folder with 100 notes emits `create` events for all of them.
- [ ] 200 files changing simultaneously do not freeze the UI and batches arrive per §14.

### Phase B3 — Index, search, backlinks
Schema, indexer, `search_query`, `backlinks_*`, `index:status`.
**Done when:**
- [ ] Tests §16 items 6–9 and 12 pass.
- [ ] Search and backlinks meet §14 targets; renaming a folder does not trigger content re-indexing.
- [ ] Deleting `index.db` and reopening the vault rebuilds the index without errors.

### Phase B4 — R2 Backup
`sync/*`, `sync_*` commands, keyring.
**Done when:**
- [ ] Tests §16 items 10–11 pass and manual R2 tests pass.
- [ ] Clicking sync twice in a row: the second run only scans and uploads nothing.
- [ ] Secrets are not found in any file in the vault or in error messages.
- [ ] Additional RAM during sync meets §14.

### Phase B5 — Polish and measurement
Measure all §14 targets and record in `PERF.md` (results, hardware, versions). Fix any misses.

---

## 18. Decisions, Assumptions, and Open Questions

### 18.1 Binding decisions
See also `DECISIONS.md`.
1. Index at `.kensidian/index.db` (user decision).
2. `origin` based on content fingerprint, matched when flushing batch.
3. Single write lock per vault; `expectedMtime` required; no per-folder write restriction in v1.
4. R2 backup: one-way, manual, no deletions in R2, no in-app restore.
5. R2 client = `rusty-s3` + `reqwest` (`native-tls`), credentials in OS keyring.

### 18.2 Assumptions (please correct if wrong)
1. `Settings` and `Workspace` are treated as opaque by the backend; validation and migration live in the frontend. `Settings` is global in the app data folder, `Workspace` is per-vault in `.kensidian/`.
2. Backlinks are counted per **source note**; embeds `![[...]]` count as links.
3. Search uses the `unicode61` tokenizer (words and prefixes), without mid-word matching.
4. One bucket may be shared by multiple vaults; default folder prefix = vault name (filled by frontend).
5. Backup includes **all** non-hidden files (including images/attachments), not just `.md`, plus `.kensidian/config.json`. `workspace.json` and `index.db` are not backed up.
6. One app instance per user.
7. `line` in `SearchHit` and `BacklinkRef` is 1-based.

### 18.3 Open questions
1. Does **restore from R2** (download back to vault) need to be in-app? (v1: no, manual restore.)
2. Should locally deleted or renamed files **also be deleted in R2** (mirror mode)? (v1: no.)
3. Should `Settings` be backed up as well? (v1: no.)
