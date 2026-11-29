Tidak akan mengganggu rilis atau PR `#491439` (`v1.3.1`), selama rilis `v1.3.1` di GitHub tidak dihapus.

Yang terjadi pada GitHub Actions di [release.yml](file:///i:/Tauri%20Project/kensidian/.github/workflows/release.yml#L101-L111) saat Anda `push` tag baru (mis. `v1.3.2`):

1. **Build & Publish GitHub Release (`publish-tauri` → `publish-release`):** tetap berjalan dan terbit normal seperti biasa.
2. **Job `publish-winget`:**
   - Jika `WINGET_TOKEN` **belum** diset di Secrets → `publish-winget` otomatis **di-skip**, workflow tetap hijau.
   - Jika `WINGET_TOKEN` **sudah** diset sementara PR `#491439` belum di-merge → hanya job `publish-winget` yang **gagal** (karena `winget-releaser` belum menemukan paket `CandraSP.Kensidian` di `microsoft/winget-pkgs`). Rilis `v1.3.2` di GitHub tetap aman terbit, dan begitu `#491439` di-merge nanti, Anda tinggal klik **Re-run failed jobs** di tab Actions untuk mengirim `v1.3.2` ke WinGet.