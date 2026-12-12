# Standalone Setup (SQLite & Concurrency)

CraftingBlueprints provides a fully autonomous, embedded **SQLite** relational storage engine enabled by default. This architecture is purpose-built for standalone Minecraft servers—such as Survival (SMP), Skyblock, RPG realms, Minigames, and creative building worlds—operating on a single Paper, Purpur, or Spigot instance.

Unlike traditional plugins that require external database software or suffer from file-lock exceptions, CraftingBlueprints combines embedded SQLite with **Write-Ahead Logging (WAL)**, asynchronous non-blocking connection pooling, and **Positional Array JSON Serialization** to deliver high-concurrency throughput with zero external dependencies.

---

## Zero-Configuration Standalone Deployment

When you install CraftingBlueprints on a standalone server, no database configuration or credential setup is required. Upon boot, the plugin initializes an embedded SQLite instance backed by HikariCP and creates the database file directly inside your plugin directory:

```text
your-server/
└── plugins/
    └── CraftingBlueprints/
        ├── craftingblueprints.db         # Authoritative SQLite database file
        ├── craftingblueprints.db-wal     # Write-Ahead Log journal (active during runtime)
        └── craftingblueprints.db-shm     # Shared-memory index for concurrent readers
```

### Default Database Configuration

The storage configuration is defined in `plugins/CraftingBlueprints/config.yml`:

```yaml
# ------------------------------------------------------------ #
# DATABASE STORAGE CONFIGURATION
# ------------------------------------------------------------ #

# Storage engine backend: sqlite, mysql, or mariadb (default: sqlite)
database-type: sqlite

# Database name (default: craftingblueprints)
database-name: craftingblueprints

# Table name prefix (default: "cb_", allowed: [a-zA-Z0-9_], max 32 chars)
database-table-prefix: "cb_"

# Preventive SQLite pre-migration backup policy
database-migration-max-backups: 10
database-migration-abort-on-backup-failure: true

# Fail-closed guard: shut down the server if the database schema is newer than this plugin JAR supports
shutdown-server-on-schema-incompatible: true

# ------------------------------------------------------------ #
# CLUSTER & NETWORK ROLES
# ------------------------------------------------------------ #
# Standalone servers operate in standalone mode (leave is-master: false).
# This server does not broadcast multi-server network reload signals.
is-master: false
```

!!! note "Automatic Direct Baseline & Fail-Closed Schema Guard"
    On a fresh installation, CraftingBlueprints installs the complete canonical `V1` baseline schema automatically—creating player profiles (`cb_player_data`), blueprint catalog (`cb_items`), and schema ledgers (`cb_schema_version`). Future upgrades execute sequentially and create a preventive `VACUUM INTO` snapshot in `backups/` first. If a server ever attempts to boot an older plugin JAR against a newer database schema, the fail-closed downgrade guard halts initialization without mutating the database (and cleanly shuts down the server when `shutdown-server-on-schema-incompatible: true`).

---

## WAL Mode & High-Concurrency Pragma Tuning

The primary limitation of traditional SQLite implementations in Minecraft plugins is the `database is locked` error (`SQLiteBusyException`). In standard rollback-journal mode, any write transaction locks the entire database file, causing read operations from player inventory clicks or join checks to fail or stall the server tick loop.

### Traditional Rollback Journal (Blocking)
```mermaid
flowchart LR
    W1["<b>Write Worker</b>"] -->|"Exclusive File Lock"| DB1[("<b>craftingblueprints.db</b><br/>Exclusive Lock Held")]
    R1["<b>100+ Concurrent Readers</b><br/><i>(Player Joins / GUI Clicks)</i>"] -.->|"READ BLOCKED!<br/>SQLiteBusyException"| DB1
```

### CraftingBlueprints WAL Architecture (Non-Blocking Concurrency)
CraftingBlueprints completely eliminates this limitation by configuring SQLite in **Write-Ahead Logging (WAL)** mode backed by high-performance PRAGMAs:

```mermaid
flowchart TD
    subgraph WAL["CraftingBlueprints High-Concurrency WAL Architecture"]
        direction LR
        W2["<b>Write Worker</b>"] -->|Appends Writes| WALFile["<b>.db-wal Journal</b>"]
        WALFile -->|Background Checkpoint| DB2[("<b>craftingblueprints.db</b><br/><i>(Never Locked)</i>")]
        Readers["<b>100+ Concurrent Readers</b><br/><i>(Player Joins / GUI Clicks)</i>"] -->|Point-in-Time Snapshot via .db-shm| DB2
    end
```

### Automated PRAGMA Settings

During pool initialization, CraftingBlueprints applies four critical SQLite connection pragmas:

```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA busy_timeout = 5000;
PRAGMA foreign_keys = ON;
```

### 1. `PRAGMA journal_mode = WAL;` (Write-Ahead Logging)

* **Mechanics**: Instead of modifying the database file directly or writing to a rollback journal, writes are sequentially appended to a companion file (`craftingblueprints.db-wal`).
* **Concurrency Guarantee**: **Readers never block writers, and writers never block readers.** While a background thread writes player profile saves, concurrent threads can read blueprint recipes, menu catalogs, and permissions without waiting.

### 2. `PRAGMA synchronous = NORMAL;` (I/O Optimization)

* **Mechanics**: In `NORMAL` mode, the database engine syncs to disk at critical WAL checkpoint intervals rather than on every single commit.
* **Performance Gain**: Reduces filesystem `fsync()` system calls by over 70%, drastically decreasing disk write latency on solid-state drives (SSDs) and NVMe storage during high player activity bursts.
* **Durability Guarantee**: Fully crash-resistant against application crashes and server process terminations.

### 3. `PRAGMA busy_timeout = 5000;` (Contention Buffer)

* **Mechanics**: If a transaction encounters a transient lock contention during a WAL checkpoint, SQLite will not immediately throw a `database is locked` exception.
* **Resolution**: The connection handler pauses and retries automatically for up to **5,000 milliseconds (5 seconds)**. In practice, internal write tasks complete within 1–3 milliseconds, ensuring zero interrupted user transactions.

### 4. `PRAGMA foreign_keys = ON;` (Referential Integrity)

* **Mechanics**: Enforces SQLite foreign key constraints (`ON DELETE CASCADE`) on every connection, guaranteeing strict relational parity with MySQL and MariaDB.

!!! tip "Single-Connection HikariCP Pool for SQLite"
    In SQLite mode, CraftingBlueprints automatically configures HikariCP with `maximum-pool-size: 1` and `minimum-idle: 1`. Serializing SQLite connections through a single pooled handle paired with WAL mode and `busy_timeout = 5000` completely eliminates `SQLITE_BUSY` write contention while keeping reads non-blocking.

---

## Positional Array JSON Serialization (69% Byte Reduction)

Minecraft servers with active economies and hundreds of unlocked blueprints accumulate thousands of persistent player records. Storing this information using verbose JSON objects introduces massive overhead due to repeating property keys.

CraftingBlueprints solves this by serializing player blueprints into an ultra-compact **3-Element Positional Array** in `cb_player_data`:

$$\text{BlueprintPayload} = [ \text{Index}_0, \text{Index}_1, \text{Index}_2 ] = [ \text{isPermanent}, \text{finishDate}, \text{uses} ]$$

| Index | Field Name | Java / SQL Type | Description & Semantics |
| :---: | :--- | :--- | :--- |
| **0** | `isPermanent` | `Boolean` | `true`: Infinite lifetime. `false`: Gated by time or remaining uses. |
| **1** | `finishDate` | `Long` (Epoch ms) | Expiration timestamp in epoch milliseconds (`0` if unlimited). |
| **2** | `uses` | `Integer` | Remaining crafting iterations allowed (`0` if unlimited or exhausted). |

### Verbose Anti-Pattern vs. Positional Array

#### Verbose Format (Legacy / Naive JSON)
```json
// ❌ Redundant ASCII keys repeated for EVERY unlocked recipe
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
//  Positional array with dual-tier namespaced dictionary keys
{
  "blueprints": {
    "diamond_sword": [true, 0, 0],
    "furnace:cooked_beef": [false, 1731510000000, 25],
    "blast_furnace:nexo:mythril_ingot": [false, 0, 32],
    "ia:rpgweapons:excalibur": [true, 0, 0]
  }
}
```

### Storage Footprint Benchmark

| Format | 1 Blueprint | 100 Blueprints | 250 Blueprints | Space Reduction |
| :--- | :---: | :---: | :---: | :---: |
| **Verbose Object** | ~90 bytes | ~9.2 KB | ~23.0 KB | Baseline |
| **Positional Array** | ~28 bytes | ~2.9 KB | ~7.2 KB | **~69% Reduction** |

### Dual-Tier Namespaces in Dictionary Keys

Rather than adding numeric flags or nested station objects to the array, all workstation and custom item provider specificity is encoded directly into the map key:

1. **Origin Namespace**: Identifies vanilla or third-party items (`diamond_sword`, `ia:weapons:excalibur`, `nexo:ruby_blade`, `mmoitems:SWORD:TITAN`).
2. **Station Constraint Prefix**: Enforces specific workstation routing (`furnace:cooked_beef`, `smoker:cooked_beef`, `blast_furnace:iron_ingot`, `stonecutter:stone_bricks`, `enchant_table:sharpness`). Universal blueprints omit the station prefix.

!!! note "In-Memory $O(1)$ Hash Map Lookups"
    When a player clicks an item in a Crafting Table or Smoker, the engine queries `PlayerDB.cache` using an exact key lookup ($O(1)$ complexity). No array scanning, JSON traversal, or regex evaluation occurs on the main server thread.

---

## Keyed FIFO Task Dispatcher & Concurrency Safety

All database write operations execute on asynchronous background daemon worker threads. To eliminate race conditions (*final de carrera*) where rapid player actions (e.g., shift-crafting or quick inventory clicks) could interleave with pending database flushes:

1. **Keyed Serial Partitioning (Striped Actor Pattern)**: Tasks are partitioned by player `UUID`. For any single player, task $N+1$ never begins until task $N$ has finished executing.
2. **Critical Section Protection (`User.lock`)**: Each player profile encapsulates an internal `ReentrantLock`. In-memory state changes (`addBlueprints`, `tryUse`) and serialization snapshots (`User.toHashMap()`) acquire this lock, preventing torn reads.
3. **Pre-Evaluation Task Gate**: If a background calculation is actively executing for a player, workstation rules intercept further craft attempts with a temporary safety notice (`warning.wait_for_craft`), resolving automatically in microseconds without stalling server TPS.

---

## Custom Database Path (`sqlite-database-path`)

By default, the SQLite database resides in `plugins/CraftingBlueprints/craftingblueprints.db`. If you operate local staging instances or wish to place the database file on a high-speed NVMe or RAM disk, you can configure a custom location using `sqlite-database-path`.

In `plugins/CraftingBlueprints/config.yml`:

```yaml
# ------------------------------------------------------------ #
# ADVANCED SQLITE PATH
# ------------------------------------------------------------ #
# Specify a custom path for the SQLite database file.
# - Absolute paths: "D:/minecraft_data/craftingblueprints.db"
# - Relative paths: resolved relative to the server root (two directories above plugins/)
sqlite-database-path: "run/shared/craftingblueprints.db"
```

### Resolution Rules:

* **Absolute Path**: If the path begins with a drive letter (Windows: `C:\...`) or root slash (Linux: `/mnt/storage/...`), CraftingBlueprints uses that exact path.
* **Relative Path**: Paths are resolved relative to `plugins/CraftingBlueprints/` by default (while paths starting with `run/` resolve relative to the server root).

---

## Live Backup, Restore & Migrating to MySQL / MariaDB

Because SQLite operates in WAL mode with asynchronous transactions, you can safely back up your database while the server is live and players are crafting.

### Option 1: Built-in On-Demand Backup (`/cb db backup`) — Recommended

CraftingBlueprints includes a native, transaction-consistent `VACUUM INTO` snapshot command that runs safely while the server is online:

```text
/cb db backup
```

* Writes a clean, self-contained snapshot to `plugins/CraftingBlueprints/backups/<db>-manual_<yyyyMMdd_HHmmss>.db`.
* Automatically prunes old snapshots according to `database-migration-max-backups` (default: `10`, set `0` for unlimited).
* **Automatic Pre-Migration Safety**: Before any schema upgrade on an existing SQLite database, the plugin also creates an automatic snapshot (`backups/<db>-pre-v<target>.db`). With `database-migration-abort-on-backup-failure: true` (default), upgrades safely abort if the disk is full or unwritable.

### Option 2: External Hot Backup (Server Running)

If you use external backup scripts, either use SQLite's `.backup` command or copy all three database files simultaneously:

1. **SQLite CLI Backup Tool**:
   ```bash
   sqlite3 plugins/CraftingBlueprints/craftingblueprints.db ".backup 'backups/backup_$(date +%Y%m%d_%H%M%S).db'"
   ```

2. **Manual File Copy (All 3 Files)**:
   ```bash
   cp craftingblueprints.db /backup/location/
   cp craftingblueprints.db-wal /backup/location/ 2>/dev/null || true
   cp craftingblueprints.db-shm /backup/location/ 2>/dev/null || true
   ```

!!! warning "Never Copy Only the `.db` File When `.db-wal` Exists!"
    If `.db-wal` is present on disk, active uncommitted transactions reside in the WAL log. Copying only `craftingblueprints.db` without `craftingblueprints.db-wal` will result in an incomplete or outdated database backup. Prefer `/cb db backup` whenever possible.

### Restoring from Backup

1. Safely stop the Minecraft server:
   ```text
   /stop
   ```

2. Navigate to `plugins/CraftingBlueprints/` and remove any lingering journal files:
   ```bash
   rm -f craftingblueprints.db-wal craftingblueprints.db-shm
   ```

3. Replace `craftingblueprints.db` with your verified backup `.db` file (e.g., from `plugins/CraftingBlueprints/backups/`).
4. Start the server. CraftingBlueprints will verify schema integrity on boot and resume operations immediately.

### Scaling Up: Migrating SQLite to MySQL or MariaDB

When your server grows into a multi-server network, you can transfer all player profiles, blueprints, timestamps, and cluster files directly into MySQL or MariaDB from the server console using `/cb db migrate-storage`:

1. Configure your target `database-host`, `database-port`, `database-name`, `database-user`, and `database-password` in `config.yml` (keeping `database-type: sqlite` active while migrating).
2. Preview the migration safely (dry-run):
   ```text
   cb db migrate-storage mysql
   ```
   *(Or `cb db migrate-storage mariadb` for native MariaDB.)*
3. Execute the live migration with verification:
   ```text
   cb db migrate-storage mysql --confirm
   ```
4. Once verification succeeds, change `database-type: mysql` (or `mariadb`) in `config.yml` and restart your server.

---

## Diagnostic Verification (`/cb status` & `/cb db`)

To inspect your SQLite storage engine, schema version, and integrity health:

```text
/cb status
/cb db status
/cb db validate
/cb db history 10
```

* **`/cb status`**: Displays active database engine, schema version (`V1` Baseline / Up to date), table prefix, `config-version`, pool status, and cached blueprint/player counts.
* **`/cb db status`**: Shows detailed row counts (`cb_player_data`, `cb_items`, `cb_cluster_files`), global/node-local schema versions, and connection latency.
* **`/cb db validate`**: Verifies migration checksums, required tables, and runs SQLite `PRAGMA integrity_check` and `PRAGMA foreign_key_check` asynchronously.
* **`/cb db history [limit]`**: Lists applied schema versions with execution times and timestamps.
