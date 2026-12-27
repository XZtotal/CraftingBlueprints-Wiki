# Cluster File Distribution Bus (`cb_cluster_files`)

In multi-server Minecraft networks sharing a MySQL or MariaDB database, database rows synchronize immediately, while local disk assets—custom 128×128 map PNG textures (`images/`), blueprint YAML definitions (`blueprints/`), modular configs (`configs/`), loot tables (`loot/`), and declarative YAML menus (`menus/`)—exist on the Master node's filesystem.

Without disk asset mirroring, Worker nodes show missing map textures, outdated menus, and missing loot tables.

CraftingBlueprints provides a **Database File Distribution Bus** via the `cb_cluster_files` table, mirroring tracked files from the Master node to all Worker nodes with SHA-256 verification and atomic disk swaps—without NFS mounts, shared volumes, or external `rsync` jobs.

---

## Zero-NFS Asset Mirroring

Traditional multi-server file sharing methods introduce operational drawbacks:

* **NFS Mounts**: Add network file-lock latency during map reads and create a single point of failure.
* **Shared Docker Volumes**: Require all servers to run on the same physical host.
* **`rsync` Cron Jobs**: Require SSH key management and lag behind live `/cb reload` or `/cb preset apply` changes.

### Traditional External Sync
```mermaid
flowchart LR
    M1["<b>Master Node</b><br/>Local Assets Only"] -.->|"rsync / NFS Share: Latency & Drift"| W1["<b>Worker Nodes</b><br/>Stale Disk & Missing Textures"]
```

### CraftingBlueprints Database Distribution Bus
```mermaid
flowchart LR
    M2["<b>Master Node</b><br/><code>/cb cluster push</code>"] -->|"UPSERT BLOB + SHA-256"| DB[("<b>Shared Database</b><br/><code>cb_cluster_files</code>")]
    DB -->|"Manifest Check & Delta Fetch"| W2["<b>Worker Nodes</b><br/>Identical Local Assets"]
```

---

## Canonical Tracked Directories vs. Protected Local Paths

Cluster file synchronization uses fixed, zero-configuration directory rules across all nodes.

### Five Canonical Tracked Directories

The Master node automatically mirrors these five directories into `cb_cluster_files`:

| Canonical Directory | Category ID | Synced Contents |
| :--- | :---: | :--- |
| `blueprints/` | `BLUEPRINT` / `TEMPLATE` | YAML blueprint definitions, mixin templates (`blueprints/templates/`), and active deployed presets (`blueprints/presets/<id>/`). |
| `images/` | `IMAGE` | Custom 128×128 map backgrounds (`images/backgrounds/`), badges, frames, stamps, and active preset textures (`images/presets/<id>/`). |
| `configs/` | `CONFIG` | Modular config files, active preset config fragments (`configs/presets/<id>/`), and the Virtual Master Config (`configs/_cluster_master.yml`). |
| `loot/` | `LOOT` | World chest injection tables (`loot/**/*.yml`), default `loot/loot.yml`, and active preset loot packs (`loot/presets/<id>/`). |
| `menus/` | `MENU` | Declarative YAML menus, overrides, custom hubs (`menus/custom/`), `shop_categories.yml`, and active preset menus (`menus/presets/<id>/`). |

### Virtual Master Configuration (`configs/_cluster_master.yml`)

Each server keeps its own local `config.yml` because credentials, node identity, and `cluster.is-master` are node-specific. To propagate shared gameplay rules defined in the Master's `config.yml` without overwriting Worker credentials:

1. On startup and `/cb reload`, the Master node inspects four sections of its `config.yml`:
   * `groups:`
   * `rarities:`
   * `restrictions.restricted-items:`
   * `restrictions.exempt-items:`
2. If any of these four sections are non-empty, the Master compiles them into an in-memory virtual file stored in `cb_cluster_files` at `configs/_cluster_master.yml` (category `CONFIG`).
3. During pruning scans, `configs/_cluster_master.yml` is preserved while any of those four sections remain defined, and pruned automatically if all four are cleared on the Master.
4. Worker nodes download `configs/_cluster_master.yml` into `plugins/CraftingBlueprints/configs/_cluster_master.yml` and merge its groups, rarities, restricted items, and exempt items into memory alongside other modular configs.

### Excluded Local-Only Paths

The following files and folders are strictly node-local. They are **never uploaded** by the Master and **never pruned** by Workers:

1. **Node Configuration & Local Database**: `config.yml`, `database.yml`, `craftingblueprints.db`, `paper-global.yml`, `spigot.yml`, `bukkit.yml`.
2. **Backups & Diagnostic Exports**: `backups/`, `exports/`.
3. **Inactive Preset Staging Archives**: `presets/` (inactive `.zip` bundles and raw downloads). Active deployed preset files live inside `blueprints/presets/`, `images/presets/`, `configs/presets/`, `loot/presets/`, and `menus/presets/`.
4. **Temporary, Backup & Hidden Files**: `**/*.tmp`, `**/*.tmp.*`, `**/*.bak`, `**/*.old`, and hidden dotfiles (`.*` such as `.git` or `.DS_Store`).
5. **Local AI Guides**: `AGENTS.md` and `**/AGENTS.md`.

---

## Two-Phase Lightweight Synchronization Protocol

When Master pushes changes (via startup reconciliation, file-watcher auto-reload, `/cb preset`, `/cb reload`, or `/cb cluster push`), it updates `cb_cluster_files` transactionally and emits a signal in `cb_sync_signals` with `signal_id = 'CLUSTER_FILES_SYNC'`, `signal_type = 'FILES_UPDATED'`, and an incremented monotonic `revision`.

Worker nodes transfer only changed files using a two-phase protocol:

```mermaid
sequenceDiagram
    autonumber
    participant W as Worker Node
    participant DB as Shared Database (cb_cluster_files)
    participant Disk as Worker Local Disk

    Note over W,DB: Phase 1: Lightweight Manifest Fetch
    W->>DB: SELECT file_path, sha256, file_size, is_compressed
    DB-->>W: Manifest rows (~few KB)

    Note over W,Disk: Phase 2: Local Hash Comparison
    W->>Disk: Compare remote SHA-256 against local disk
    Disk-->>W: Identify added, modified, and obsolete files

    Note over W,DB: Phase 3: Chunked Delta Fetch & Atomic Write
    W->>DB: Chunked SELECT (<=50 files / <=8 MB per chunk)
    DB-->>W: Binary BLOB payloads for changed files only
    W->>Disk: Verify SHA-256 & atomically replace files
    W->>Disk: Prune obsolete tracked files (if prune-deleted: true)
```

!!! note "Single-File Auto-Reload & Uninitialized Pruning Guard"
    * **Single-File Sync**: When file-watcher auto-reload is enabled on the Master and a single tracked file changes, only that file is uploaded to `cb_cluster_files` before emitting `FILES_UPDATED`.
    * **Uninitialized Cluster Guard**: If a Worker boots when `cb_cluster_files` is completely empty and no Master has published an initial snapshot yet, automatic pruning (`prune-deleted: true`) is skipped with a warning so local files are not accidentally deleted.

### Atomic Disk Replacement

Worker nodes never overwrite active files in place:

1. Write decompressed bytes to a temporary file in the same folder: `filename.tmp.<uuid>`.
2. Verify the SHA-256 digest against the manifest.
3. Replace the target atomically using `ATOMIC_MOVE` (falling back to standard replace if the filesystem does not support atomic move).
4. Remove any leftover temp file on failure so the previous file remains intact.

### Targeted Cache Invalidation Matrix

After mirroring files, Workers reload only the affected subsystems:

| Modified Asset Path | Runtime Invalidation Action |
| :--- | :--- |
| **`images/**/*.png`, `images/**/*.jpg`** | Clears cached map textures and refreshes active map renderers. |
| **`blueprints/**/*.yml`, `blueprints/**/*.yaml`** | Reloads blueprint definitions, clears item caches, and refreshes recipe book bindings. |
| **`loot/**/*.yml`** | Reloads world chest loot pools and injection rules. |
| **`configs/**/*.yml`** | Reloads permission group inheritance, rarities, and crafting restrictions. |
| **`menus/**/*.yml`, `menus/**/*.yaml`** | Reloads declarative menu definitions and live-refreshes open player menus. |

---

## Security & Data Integrity Controls

### 1. Path Traversal & Allowlist Enforcement
Every incoming `file_path` is validated on Workers before downloading or writing:

* Rejects leading slashes (`/` or `\`), absolute paths, drive letters (`C:`), and UNC paths.
* Rejects relative traversal tokens (`..`, `.`), null bytes (`\0`), and control characters.
* Confirms the resolved canonical path stays strictly inside `plugins/CraftingBlueprints/`.
* Enforces the tracked-directory allowlist (`blueprints/`, `images/`, `configs/`, `loot/`, `menus/`) and protected-file denylist (`config.yml`, `database.yml`, `craftingblueprints.db`, etc.) so tampered database rows cannot overwrite node-local files.

### 2. Packet Size Limits & GZIP Compression
* **Single-File Limit**: Files larger than `cluster.file-sync.max-file-size-mb` (default: `10` MB, leaving headroom under standard 16 MB `max_allowed_packet` limits) are skipped with a warning before upload.
* **Chunked Pulls**: Worker downloads split deltas into chunks of at most 50 files and 8 MB per query.
* **GZIP Text Compression**: When `cluster.file-sync.gzip-text-files: true`, **all** text files (`.yml`, `.yaml`, `.json`, `.txt`, `.csv`, `.xml`) are GZIP-compressed before storage with **no minimum size threshold**. Image files (PNG, JPG) stay uncompressed. Worker decompression enforces a strict **16 MiB** uncompressed cap to defend against GZIP-bomb payloads.

### 3. SHA-256 Checksum Verification
Before replacing any local file, the Worker recomputes the SHA-256 digest of the uncompressed payload. If it does not match the database manifest, the temporary file is deleted, the existing local file is kept, and an error is logged.

---

## Configuration Reference (`config.yml`)

Configure cluster roles and file mirroring under `cluster:` in `plugins/CraftingBlueprints/config.yml`:

```yaml
# ------------------------------------------------------------------------------
# CLUSTER & FILE DISTRIBUTION BUS
# ------------------------------------------------------------------------------
# Mirrors the 5 canonical tracked directories:
#   blueprints/, images/, configs/, loot/, menus/
cluster:
  # Role on MySQL/MariaDB clusters (defaults fail-closed to false -> Worker).
  # Standalone SQLite automatically runs as Master regardless of this value.
  is-master: false

  file-sync:
    # Master toggle for database file distribution (default: false; set true on clusters)
    enabled: true

    # Download missing/updated files synchronously on Worker boot before initializing
    # items, menus, and map graphics
    sync-on-startup: true

    # Check for file updates when receiving FILES_UPDATED heartbeat signals
    sync-on-heartbeat: true

    # Delete local files inside tracked directories that were deleted on the Master.
    # Never deletes protected local files or paths outside the 5 tracked directories.
    prune-deleted: true

    # Maximum single file size in MB (default: 10, safe under 16 MB max_allowed_packet)
    max-file-size-mb: 10

    # GZIP-compress all text files (.yml, .yaml, .json, .txt, .csv, .xml) before DB storage.
    # Images (PNG, JPG) stay uncompressed automatically.
    gzip-text-files: true
```

---

## Administrative Commands & Permissions (`/cb cluster`)

| Command | Permission | Allowed Role | Description |
| :--- | :--- | :---: | :--- |
| `/cb cluster status` | `craftingblueprints.admin.cluster.status` | Master & Worker | Shows node role, file-sync status, database latency, tracked file count, and local mirror parity. |
| `/cb cluster push [--force] [--prune]` | `craftingblueprints.admin.cluster.push` | Master Only | Scans the 5 tracked directories and uploads new or modified files to `cb_cluster_files`. `--force` overwrites matching hashes; `--prune` removes DB rows deleted from Master disk. |
| `/cb cluster pull [--force]` | `craftingblueprints.admin.cluster.pull` | Worker Only | Queries the remote manifest and downloads missing or modified files to local disk. `--force` re-downloads all tracked files regardless of local hash match. |
| `/cb cluster diff` | `craftingblueprints.admin.cluster.diff` | Master & Worker | Compares local tracked directories against `cb_cluster_files` without transferring payloads. |

!!! note "Admin Alerts Permission"
    Online staff with `craftingblueprints.admin.notifications` (or OP) receive cluster dual-master conflict and schema incompatibility alerts in-game.

### Example `/cb cluster status` Output (Worker Node)
```text
--------------------------------------------------
 CraftingBlueprints - Cluster File Distribution
--------------------------------------------------
 Node Role: Worker (Read-Only Mirror)
 Distribution Engine: ENABLED
 Database Engine: MYSQL (Ping: 3ms)
 Last Cluster Ping: 2s ago (from Master: Hub-01)
 Tracked Files in DB: 148 files (4.94 MB)
 Local Mirror State: IN SYNC (148/148 matching)
   - Images: 86 textures (3.91 MB)
   - Blueprints: 48 YAML files (0.81 MB)
   - Configs, Loot & Menus: 14 files (0.22 MB)
 Automatic Pruning: ENABLED
--------------------------------------------------
```

### Example `/cb cluster diff` Output
```text
Cluster File Difference Report:

- MISSING: images/backgrounds/forge.png (48.2 KB)
- MODIFIED: blueprints/weapons/excalibur.yml (1.2 KB)
- MODIFIED: menus/main_menu.yml (2.1 KB)
- UNTRACKED: blueprints/test_scrap.yml (0.4 KB)
Total divergent files: 3 to pull, 1 local untracked.
```

---

## Diagnostic Verification

Run these commands on Master and Worker nodes to verify file sync and underlying storage health:

```text
/cb status
/cb db status
/cb cluster status
/cb cluster diff
```

* **`/cb status`** (`craftingblueprints.admin.status`): Verifies active node role, database backend, schema version, and cache state.
* **`/cb db status`** (`craftingblueprints.admin.db.status`): Reports `cb_cluster_files` row counts, schema status, and database latency.
* **`/cb cluster status`** (`craftingblueprints.admin.cluster.status`): Confirms `ENABLED` state, last Master signal, and `IN SYNC` parity.
* **`/cb cluster diff`** (`craftingblueprints.admin.cluster.diff`): Lists any pending missing, modified, or untracked files before running `/cb cluster push` or `/cb cluster pull`.
