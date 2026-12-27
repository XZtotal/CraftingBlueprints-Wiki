# Tutorial: Multi-Server Cluster Deployment (Velocity / BungeeCord)

This tutorial walks through deploying a **Master-Worker network cluster** behind Velocity or BungeeCord using shared MySQL or MariaDB and the **Cluster File Distribution Bus** (`cb_cluster_files`), keeping player unlocks, YAML blueprints, modular configs, loot tables, menus, and map images synchronized across all backend servers without NFS or manual file copying.

```mermaid
flowchart TD
    Proxy["<b>Velocity / BungeeCord Network Proxy</b>"]

    subgraph Cluster["Multi-Server Paper / Purpur Network Cluster"]
        direction LR
        Hub["<b>Hub-01 (Master)</b><br/><code>cluster.is-master: true</code><br/>Compiles YAML & pushes assets"]
        Surv["<b>Survival-01 (Worker)</b><br/><code>cluster.is-master: false</code><br/>Read-only mirror & local cache"]
        Sky["<b>Skyblock-01 (Worker)</b><br/><code>cluster.is-master: false</code><br/>Read-only mirror & local cache"]
    end

    DB[("<b>Shared MySQL / MariaDB Database</b><br/><code>network_blueprints</code>")]

    Proxy --> Hub & Surv & Sky
    Hub -->|Writes Items, Files & Signals| DB
    DB -->|Polls Signals & Pulls Deltas| Surv
    DB -->|Polls Signals & Pulls Deltas| Sky
```

---

## Prerequisites

1. A shared **MySQL 8.0+** or **MariaDB 10.5+** database reachable from all backend servers.
2. Three Paper/Purpur instances:
   * `Hub` (the single Master node).
   * `Survival` (Worker node 1).
   * `Skyblock` (Worker node 2).
3. CraftingBlueprints installed in `plugins/` on all three servers.
4. *(Optional)* Grant `craftingblueprints.admin.notifications` to network staff so they receive split-brain conflict and schema alerts in-game.

---

## Step 1: Configure Shared MySQL / MariaDB (`config.yml`)

On **all three servers**, configure `database:` in `plugins/CraftingBlueprints/config.yml`:

```yaml
# ============================================================
#                 DATABASE STORAGE CONFIGURATION
# ============================================================
database:
  # Supported engines: sqlite, mysql, mariadb
  type: mysql                  # Use "mariadb" for native MariaDB Connector/J
  table-prefix: "cb_"          # Must match across every node in the cluster
  mysql:
    host: "10.0.0.5"
    port: 3306
    name: "network_blueprints"
    user: "crafting_user"
    password: "SecureProductionPassword123!"
    # For MariaDB with use-ssl: true, sslMode defaults to "trust".
    # Set sslMode: "verify-full" under properties: for strict CA/hostname verification.
    use-ssl: false
    properties: {}
  # HikariCP connection pool tuning
  pool:
    maximum-pool-size: 10
    minimum-idle: 2
    connection-timeout-ms: 30000
    idle-timeout-ms: 600000
    max-lifetime-ms: 1800000
  # Migration safety and cluster upgrade protection
  migrations:
    lock-timeout-seconds: 120
    max-backups: 10
    abort-on-backup-failure: true
    shutdown-on-schema-incompatible: true
```

!!! important "Identical Database & Prefix Across All Nodes"
    Every server must use the exact same `database.mysql.name` and `database.table-prefix` so all nodes share the `V1` baseline tables (`cb_player_data`, `cb_items`, `cb_servers`, `cb_reservations`, `cb_requests`, `cb_sync_signals`, `cb_cluster_files`). Changing `database.type` or `database.table-prefix` later requires a full server restart (`/cb reload` logs a warning and keeps the active pool). If migrating an existing standalone SQLite server, run `cb db migrate-storage mysql --confirm` from the console before switching `database.type`.

---

## Step 2: Configure the Master Node (`Hub`)

On MySQL and MariaDB, `cluster.is-master` defaults fail-closed to `false` (Worker) to prevent accidental split-brain Masters. *(Standalone SQLite servers automatically run as Master regardless of `cluster.is-master`.)*

On the **Hub Server**, enable Master mode and cluster file sync in `plugins/CraftingBlueprints/config.yml`:

```yaml
# ------------------------------------------------------------
# MULTI-SERVER CLUSTER SETTINGS
# ------------------------------------------------------------
cluster:
  # Master Node: compiles YAML into database and publishes tracked files
  is-master: true
  # Cluster File Distribution Bus
  file-sync:
    enabled: true
    sync-on-startup: true
    sync-on-heartbeat: true
    prune-deleted: true
    max-file-size-mb: 10
    gzip-text-files: true
```

!!! caution "Strict Single-Master Rule"
    Set `cluster.is-master: true` on **exactly one** server connected to the shared database. Running multiple Masters triggers dual-master conflict alerts and risks overwriting files in `cb_cluster_files`.

!!! tip "Shared Master Config Rules (`configs/_cluster_master.yml`)"
    Any `groups:`, `rarities:`, `restrictions.restricted-items:`, or `restrictions.exempt-items:` defined in the Master's `config.yml` are automatically mirrored to Workers via the virtual file `configs/_cluster_master.yml`—without sharing node-local `config.yml` credentials.

---

## Step 3: Configure Worker Nodes (`Survival` & `Skyblock`)

Worker nodes stay in fail-closed read-only mirror mode (`cluster.is-master: false`) and pull all five canonical tracked directories (`blueprints/`, `images/`, `configs/`, `loot/`, `menus/`) from `cb_cluster_files`.

On **Survival** and **Skyblock**, set `cluster:` in `plugins/CraftingBlueprints/config.yml`:

```yaml
# ------------------------------------------------------------
# MULTI-SERVER CLUSTER SETTINGS
# ------------------------------------------------------------
cluster:
  # Worker Node: read-only mirror pulling from shared database
  is-master: false
  # Cluster File Distribution Bus
  file-sync:
    enabled: true
    # Download missing/updated assets synchronously on boot before loading items, menus, and maps
    sync-on-startup: true
    # Pull deltas automatically when receiving FILES_UPDATED signals
    sync-on-heartbeat: true
    prune-deleted: true
    max-file-size-mb: 10
    gzip-text-files: true
```

---

## Step 4: Deploy Assets & Verify Cluster Sync

### 1. Boot Servers in Sequence

1. Start **Hub (Master)** first. Confirm in console that the `V1` baseline schema installs cleanly and `cluster.is-master: true` is active.
2. Start **Survival** and **Skyblock** (Workers). Confirm `sync-on-startup: true` pulls tracked assets cleanly during boot.

### 2. Deploy a Preset on the Master Node

On the **Hub Server**, deploy a progression pack:

```text
/cb preset apply rpg_tiers --confirm
```

The Master node:

1. Writes active preset assets into `blueprints/presets/rpg_tiers/`, `configs/presets/rpg_tiers/`, `images/presets/rpg_tiers/`, `loot/presets/rpg_tiers/`, and `menus/presets/rpg_tiers/` (inactive archives in `presets/` stay local).
2. Uploads all new and modified tracked files into `cb_cluster_files` (with GZIP compression applied to all text files and images kept uncompressed).
3. Emits a `CLUSTER_FILES_SYNC` signal (`signal_type = 'FILES_UPDATED'`) with an incremented `revision` into `cb_sync_signals`.

### 3. Observe Automatic Mirroring on Worker Nodes

Within one heartbeat interval, **Survival** and **Skyblock** detect the new signal revision, fetch only changed files in bounded chunks, verify SHA-256 digests, atomically replace files on disk, and reload affected caches (blueprints, map textures, loot, configs, and open menus) with zero server restarts:

```text
[CraftingBlueprints] [ClusterSync] Received CLUSTER_FILES_SYNC (FILES_UPDATED) signal from Hub (Master).
[CraftingBlueprints] [ClusterSync] Manifest check: 10 new files, 0 modified, 0 pruned.
[CraftingBlueprints] [ClusterSync] Synchronized blueprints/presets/rpg_tiers/tier_weapons.yml (SHA-256 verified).
[CraftingBlueprints] [ClusterSync] Synchronized images/presets/rpg_tiers/frame_apprentice.png (SHA-256 verified).
[CraftingBlueprints] [ClusterSync] Synchronized menus/presets/rpg_tiers/tiers_menu.yml (SHA-256 verified).
[CraftingBlueprints] [ClusterSync] Disk parity achieved. Reloading affected caches...
```

*(To trigger a manual push or pull at any time, run `/cb cluster push [--force] [--prune]` on the Master or `/cb cluster pull [--force]` on a Worker.)*

### 4. Verify Cross-Server Player Progression

1. On **Hub**, give a blueprint to Steve:
   ```text
   /cb give Steve rpg_t1_apprentice_sword
   ```
2. Have Steve right-click the blueprint on Hub to unlock it.
3. Steve switches to **Survival** via `/server survival`. The `cb_reservations` handover flushes and transfers Steve's profile immediately, so `rpg_t1_apprentice_sword` is craftable on Survival.
4. Steve crafts the sword (consuming 1 use) and switches to **Skyblock** via `/server skyblock`. Running `/cb info rpg_t1_apprentice_sword` confirms the updated remaining uses match across all servers.

---

## Step 5: Diagnostic Verification

Run these commands on both the Master and Worker nodes to confirm storage and cluster parity:

| Command | Permission | What to Verify |
| :--- | :--- | :--- |
| `/cb status` | `craftingblueprints.admin.status` | Correct node role (`Master` on Hub, `Worker` on Survival/Skyblock), database engine, `V1` schema version, table prefix, and pool health. |
| `/cb db status` | `craftingblueprints.admin.db.status` | Row counts across `cb_player_data`, `cb_items`, and `cb_cluster_files`, schema version parity, and query latency. |
| `/cb cluster status` | `craftingblueprints.admin.cluster.status` | `Distribution Engine: ENABLED`, `Local Mirror State: IN SYNC`, and matching tracked file counts across nodes. |
| `/cb cluster diff` | `craftingblueprints.admin.cluster.diff` | Confirms zero missing or modified tracked files between local disk and `cb_cluster_files`. |
