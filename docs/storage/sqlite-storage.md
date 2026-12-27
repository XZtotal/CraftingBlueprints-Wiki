# Standalone Setup (SQLite & Concurrency)

CraftingBlueprints includes an embedded **SQLite** storage backend enabled by default for single-server Paper, Purpur, and Spigot deployments (Survival, Skyblock, RPG, Minigames, or staging servers).

SQLite runs with **Write-Ahead Logging (WAL)**, a serialized HikariCP connection pool, and **Positional Array JSON Serialization** so reads do not block writes and no external database server is required.

---

## Zero-Configuration Standalone Deployment

On a fresh standalone server, no external database credentials or setup are needed. At startup, CraftingBlueprints creates the SQLite database inside `plugins/CraftingBlueprints/`:

```text
your-server/
└── plugins/
    └── CraftingBlueprints/
        ├── craftingblueprints.db         # Authoritative SQLite database file
        ├── craftingblueprints.db-wal     # Write-Ahead Log journal (active during runtime)
        └── craftingblueprints.db-shm     # Shared-memory index for concurrent readers
```

### Automatic Master Mode for SQLite

Because an SQLite database file is local to a single server instance, standalone SQLite servers (`database.type: sqlite`) **automatically run as Master** regardless of `cluster.is-master`. Declarative YAML loading, hot-reload file watchers, `/cb preset`, and `/cb generate` work out of the box without editing `cluster.is-master`.

### Default Database Configuration

Storage settings live in `plugins/CraftingBlueprints/config.yml`:

```yaml
# ------------------------------------------------------------ #
# DATABASE STORAGE CONFIGURATION
# ------------------------------------------------------------ #
database:
  # Storage backend: sqlite, mysql, or mariadb (default: sqlite)
  type: sqlite
  # Table name prefix (default: "cb_", allowed: [a-zA-Z0-9_], max 32 chars)
  table-prefix: "cb_"
  sqlite:
    # SQLite file path (relative paths resolve strictly against plugins/CraftingBlueprints/)
    path: "craftingblueprints.db"
  # Schema migration safety and backup policy
  migrations:
    max-backups: 10
    abort-on-backup-failure: true
    # Fail-closed guard: shut down the server if the database schema is newer than this plugin JAR supports
    shutdown-on-schema-incompatible: true

# ------------------------------------------------------------ #
# CLUSTER & NETWORK ROLES
# ------------------------------------------------------------ #
cluster:
  # Ignored in SQLite mode (standalone SQLite automatically operates as Master).
  # In MySQL/MariaDB mode, this defaults fail-closed to false (Worker).
  is-master: false
```

!!! warning "Restart Required for Engine or Prefix Changes"
    Changing `database.type` or `database.table-prefix` requires a full server restart. Running `/cb reload` logs a warning and keeps the active connection pool running.

!!! note "Single `V1` Baseline Schema & Fail-Closed Downgrade Guard"
    On a fresh installation, CraftingBlueprints `v1.0.0` installs the canonical schema in a single `V1` baseline migration covering all application tables (`cb_player_data`, `cb_items`, `cb_servers`, `cb_reservations`, `cb_requests`, `cb_sync_signals`, `cb_cluster_files`) and migration control tables (`cb_schema_version`, `cb_node_schema_version`, `cb_migration_checkpoints`). Node-local migration tracking in `.local_schema_version` strictly requires the `versions:` prefix. Future upgrades run sequentially and create a `VACUUM INTO` snapshot in `backups/` first. If an older plugin JAR boots against a newer schema, the fail-closed downgrade guard halts initialization without mutating the database (and shuts down the server when `database.migrations.shutdown-on-schema-incompatible: true`).

---

## WAL Mode & Concurrency Pragma Tuning

In SQLite's default rollback-journal mode, write transactions lock the database file and can cause concurrent reads to fail with `SQLiteBusyException` (`database is locked`).

### Traditional Rollback Journal (Blocking)
```mermaid
flowchart LR
    W1["<b>Write Worker</b>"] -->|"Exclusive File Lock"| DB1[("<b>craftingblueprints.db</b><br/>Exclusive Lock Held")]
    R1["<b>Concurrent Readers</b><br/><i>(Player Joins / GUI Clicks)</i>"] -.->|"READ BLOCKED<br/>SQLiteBusyException"| DB1
```

### CraftingBlueprints WAL Mode (Non-Blocking Reads)
CraftingBlueprints enables **Write-Ahead Logging (WAL)** along with four SQLite connection pragmas:

```mermaid
flowchart TD
    subgraph WAL["CraftingBlueprints WAL Concurrency"]
        direction LR
        W2["<b>Write Worker</b>"] -->|Appends Writes| WALFile["<b>.db-wal Journal</b>"]
        WALFile -->|Background Checkpoint| DB2[("<b>craftingblueprints.db</b><br/><i>(Not Read-Locked)</i>")]
        Readers["<b>Concurrent Readers</b><br/><i>(Player Joins / GUI Clicks)</i>"] -->|Point-in-Time Snapshot via .db-shm| DB2
    end
```

### Automated PRAGMA Settings

During pool initialization, CraftingBlueprints applies four SQLite pragmas:

```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
PRAGMA foreign_keys = ON;
```

1. **`PRAGMA journal_mode = WAL;`**: Appends writes sequentially to `craftingblueprints.db-wal` instead of locking the main database file. Readers do not block writers, and writers do not block readers.
2. **`PRAGMA synchronous = NORMAL;`**: Syncs to disk at WAL checkpoint intervals rather than on every commit, reducing disk `fsync()` latency while staying crash-safe against server process termination.
3. **`PRAGMA busy_timeout = 5000;`**: Retries transient lock contention (such as during a WAL checkpoint) for up to 5,000 ms instead of immediately throwing `database is locked`.
4. **`PRAGMA foreign_keys = ON;`**: Enforces foreign-key constraints (`ON DELETE CASCADE`) on every connection for relational parity with MySQL and MariaDB.

!!! tip "Single-Connection HikariCP Pool for SQLite"
    In SQLite mode, CraftingBlueprints configures HikariCP with `maximum-pool-size: 1` and `minimum-idle: 1`. Serializing connections through a single pooled handle with WAL mode and `busy_timeout = 5000` prevents `SQLITE_BUSY` write contention while keeping reads non-blocking.

---

## Compact Positional Array JSON Format (~69% Smaller)

All player unlocks are consolidated into the single `cb_player_data.blueprints` JSON column (organized under `"v": 1`, `"craft"`, `"enchant"`, `"potion"`, plus optional `"settings"` and `"purchases"`). Each unlocked blueprint is stored as a 3-element positional array `[isPermanent, finishDate, uses]` instead of repeating field keys on every entry:

| Index | Field Name | Type | Description |
| :---: | :--- | :--- | :--- |
| **0** | `isPermanent` | `Boolean` | `true` for permanent unlock; `false` if gated by time or remaining uses. |
| **1** | `finishDate` | `Long` (Epoch ms) | Expiration timestamp in UTC epoch milliseconds (`0` if permanent or unlimited). |
| **2** | `uses` | `Integer` | Remaining crafting uses allowed (`0` if unlimited or exhausted). |

### Verbose Object vs. Positional Array

#### Verbose Format (Legacy Key-Value JSON)
```json
{
  "blueprints": {
    "diamond_sword": {
      "isPermanent": true,
      "finishDate": 0,
      "uses": 0
    },
    "furnace:cooked_beef": {
      "isPermanent": false,
      "finishDate": 1731510000000,
      "uses": 25
    }
  }
}
```

#### CraftingBlueprints Positional Array Format
```json
{
  "v": 1,
  "craft": {
    "diamond_sword": [true, 0, 0],
    "furnace:cooked_beef": [false, 1731510000000, 25],
    "blast_furnace:nexo:mythril_ingot": [false, 0, 32],
    "ia:rpgweapons:excalibur": [true, 0, 0]
  },
  "enchant": {
    "enchant_table:sharpness": [true, 0, 0]
  },
  "potion": {
    "speed": [true, 0, 0]
  }
}
```

### Storage Footprint Comparison

| Format | 1 Blueprint | 100 Blueprints | 250 Blueprints | Space Reduction |
| :--- | :---: | :---: | :---: | :---: |
| **Verbose Object** | ~90 bytes | ~9.2 KB | ~23.0 KB | Baseline |
| **Positional Array** | ~28 bytes | ~2.9 KB | ~7.2 KB | **~69% reduction** |

### Dual-Tier Namespaces in Dictionary Keys

Workstation and custom item provider specificity is encoded directly into the dictionary key:

1. **Origin Namespace**: Identifies vanilla or third-party items (`diamond_sword`, `ia:weapons:excalibur`, `nexo:ruby_blade`, `mmoitems:SWORD:TITAN`).
2. **Station Constraint Prefix**: Restricts an unlock to a dedicated workstation (`furnace:cooked_beef`, `smoker:cooked_beef`, `blast_furnace:iron_ingot`, `stonecutter:stone_bricks`, `enchant_table:sharpness`). Universal blueprints omit the station prefix.

!!! note "In-Memory Lookup & Corrupted JSON Safeguard"
    * During crafting or smelting, unlocks are checked directly against the in-memory cache by exact key without querying SQLite on the main server thread.
    * **Corrupted JSON Protection**: If a `cb_player_data.blueprints` row fails JSON parsing on load, CraftingBlueprints logs a `SEVERE` error, loads an empty in-memory profile for the session, and marks the profile **read-only for database persistence** so corrupted data is never overwritten with blank progress.

---

## Async Writes & Race-Condition Safety

All database writes execute asynchronously off the main thread:

1. **Per-Player Ordered Queue**: Pending database tasks for the same player UUID execute strictly in FIFO order so rapid clicks or shift-crafts do not overwrite each other.
2. **Thread-Safe Snapshots**: In-memory updates and persistence snapshots are synchronized per player to prevent partial writes.
3. **Busy-Player Guard**: If an async task is actively running for a player, crafting briefly shows `warning.wait_for_craft` until the task completes instead of blocking server ticks.
4. **Non-Blocking Offline Lookups**: Read-only admin inspection (`/cb menu <other_player>`), automated stations, and placeholders query cached or asynchronous read-only profiles without blocking the main thread.

---

## Custom Database Path (`database.sqlite.path`)

By default, SQLite writes to `plugins/CraftingBlueprints/craftingblueprints.db`. To store the file in a subdirectory or on a dedicated volume, set `database.sqlite.path` in `plugins/CraftingBlueprints/config.yml`:

```yaml
database:
  type: sqlite
  sqlite:
    # Relative path (resolves to plugins/CraftingBlueprints/data/craftingblueprints.db)
    # or an absolute path (e.g., "/mnt/nvme/craftingblueprints.db" or "D:/mc_data/craftingblueprints.db")
    path: "data/craftingblueprints.db"
```

### Resolution Rules

* **Relative Path**: Always resolves strictly against `plugins/CraftingBlueprints/`.
* **Absolute Path**: Paths starting with a root slash (Linux/macOS: `/mnt/storage/...`) or drive letter (Windows: `D:\...`) are used as-is.

---

## Live Backup, Restore & Migrating to MySQL / MariaDB

### Option 1: Built-in On-Demand Backup (`/cb db backup`) — Recommended

Create a transaction-consistent `VACUUM INTO` snapshot while the server is online (requires `craftingblueprints.admin.db.backup`):

```text
/cb db backup
```

* Writes a self-contained snapshot to `plugins/CraftingBlueprints/backups/<db>-manual_<yyyyMMdd_HHmmss>.db`.
* Prunes older snapshots according to `database.migrations.max-backups` (default: `10`; set `0` for unlimited).
* **Automatic Pre-Migration Backups**: Before upgrading an existing SQLite schema, CraftingBlueprints creates `backups/<db>-pre-v<target>.db`. With `database.migrations.abort-on-backup-failure: true` (default), upgrades abort if backup creation fails.

### Option 2: External Hot Backup (Server Running)

If you use external backup scripts, either use SQLite's `.backup` command or copy all three files together:

1. **SQLite CLI Backup**:
   ```bash
   sqlite3 plugins/CraftingBlueprints/craftingblueprints.db ".backup 'backups/backup_$(date +%Y%m%d_%H%M%S).db'"
   ```

2. **Manual File Copy (All 3 Files)**:
   ```bash
   cp craftingblueprints.db /backup/location/
   cp craftingblueprints.db-wal /backup/location/ 2>/dev/null || true
   cp craftingblueprints.db-shm /backup/location/ 2>/dev/null || true
   ```

!!! warning "Do Not Copy Only `.db` While `.db-wal` Exists"
    Active uncommitted transactions reside in `craftingblueprints.db-wal`. Copying only `craftingblueprints.db` without its `.db-wal` and `.db-shm` companions produces an incomplete backup. Use `/cb db backup` whenever possible.

### Restoring from Backup

1. Stop the Minecraft server (`/stop`).
2. Inside `plugins/CraftingBlueprints/`, remove lingering journal files:
   ```bash
   rm -f craftingblueprints.db-wal craftingblueprints.db-shm
   ```
3. Replace `craftingblueprints.db` with your backup `.db` file from `plugins/CraftingBlueprints/backups/`.
4. Start the server. CraftingBlueprints verifies schema integrity on boot and resumes normal operation.

### Scaling Up: Migrating SQLite to MySQL or MariaDB

Transfer all player profiles, items, timestamps, and cluster files into MySQL or MariaDB from the server console using `/cb db migrate-storage` (requires `craftingblueprints.admin.db.migrate`):

1. Configure `database.mysql.*` (`host`, `port`, `name`, `user`, `password`, `use-ssl`, `properties`) in `config.yml` while keeping `database.type: sqlite` active.
2. Run a dry-run preview:
   ```text
   cb db migrate-storage mysql
   ```
   *(Use `mariadb` for native MariaDB Connector/J.)*
3. Execute the migration with verification:
   ```text
   cb db migrate-storage mysql --confirm
   ```
4. Change `database.type: mysql` (or `mariadb`) in `config.yml` and perform a full server restart.

---

## Diagnostic Verification

Run these administrative commands to verify SQLite health, schema status, and storage integrity:

| Command | Permission | Purpose |
| :--- | :--- | :--- |
| `/cb status` | `craftingblueprints.admin.status` | Active database engine, node role (auto-Master on SQLite), schema version (`V1` baseline), table prefix, `config-version`, pool status, and cache counts. |
| `/cb db status` | `craftingblueprints.admin.db.status` | Row counts (`cb_player_data`, `cb_items`, `cb_cluster_files`), global/node-local schema versions, and connection latency. |
| `/cb db validate` | `craftingblueprints.admin.db.validate` | Checks migration checksums, required tables, and runs `PRAGMA integrity_check` and `PRAGMA foreign_key_check` asynchronously. |
| `/cb db history [limit]` | `craftingblueprints.admin.db.history` | Lists applied schema migrations with execution durations and timestamps. |
| `/cb cluster status` | `craftingblueprints.admin.cluster.status` | Reports cluster role and file-sync state (used when migrating to a multi-server cluster). |
| `/cb cluster diff` | `craftingblueprints.admin.cluster.diff` | Compares local tracked directories against `cb_cluster_files` (used when `cluster.file-sync.enabled: true`). |
