use crate::error::{AppError, IpcError};
use crate::models::VaultInfo;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, RwLock};

#[derive(Debug, Clone)]
pub struct AppDirs {
    pub data_dir: PathBuf,
}

impl AppDirs {
    pub fn new(data_dir: PathBuf) -> Self {
        Self { data_dir }
    }

    pub fn settings_file(&self) -> PathBuf {
        self.data_dir.join("settings.json")
    }

    pub fn recent_file(&self) -> PathBuf {
        self.data_dir.join("recent.json")
    }

    pub fn project_data_dir(&self, canonical_root: &Path) -> PathBuf {
        let raw = canonical_root.to_string_lossy();
        let clean = raw.trim_start_matches(r"\\?\");
        #[cfg(windows)]
        let key = clean.replace('/', "\\").to_lowercase();
        #[cfg(not(windows))]
        let key = clean.to_string();

        let digest = Sha256::digest(key.as_bytes());
        let hash: String = digest.iter().take(16).map(|b| format!("{:02x}", b)).collect();
        self.data_dir.join("projects").join(hash)
    }
}

pub struct VaultSession {
    pub info: VaultInfo,
    pub root: PathBuf,
    pub canonical_root: PathBuf,
    pub data_dir: PathBuf,
    pub write_lock: Mutex<()>,
    pub git_remote_url: Mutex<Option<Option<String>>>,
    pub _watcher: Mutex<Option<notify::RecommendedWatcher>>,
}

impl VaultSession {
    pub fn new(info: VaultInfo, root: PathBuf, canonical_root: PathBuf, data_dir: PathBuf) -> Self {
        Self {
            info,
            root,
            canonical_root,
            data_dir,
            write_lock: Mutex::new(()),
            git_remote_url: Mutex::new(None),
            _watcher: Mutex::new(None),
        }
    }

    pub fn kensidian_dir(&self) -> PathBuf {
        self.data_dir.clone()
    }

    pub fn workspace_file(&self) -> PathBuf {
        self.kensidian_dir().join("workspace.json")
    }

    pub fn config_file(&self) -> PathBuf {
        self.kensidian_dir().join("config.json")
    }

    pub fn acquire_write_lock(&self) -> Result<std::sync::MutexGuard<'_, ()>, AppError> {
        self.write_lock
            .lock()
            .map_err(|_| AppError::Io("failed to acquire write lock".into()))
    }
}

pub struct AppState {
    pub dirs: AppDirs,
    pub session: RwLock<Option<Arc<VaultSession>>>,
    pub open_lock: tokio::sync::Mutex<()>,
}

impl AppState {
    pub fn new(data_dir: PathBuf) -> Self {
        Self {
            dirs: AppDirs::new(data_dir),
            session: RwLock::new(None),
            open_lock: tokio::sync::Mutex::new(()),
        }
    }

    pub fn get_session(&self) -> Result<Arc<VaultSession>, IpcError> {
        let lock = self
            .session
            .read()
            .map_err(|_| AppError::Io("failed to acquire session read lock".into()))?;

        match lock.as_ref() {
            Some(session) => Ok(Arc::clone(session)),
            None => Err(AppError::NotFound("vault is not open".into()).into()),
        }
    }
}
