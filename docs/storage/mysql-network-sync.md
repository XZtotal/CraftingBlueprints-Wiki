# Multi-Server MySQL & MariaDB Synchronization

Connect multiple Paper/Purpur servers behind **Velocity**, **BungeeCord**, or **RedisBungee** to a shared **MySQL 8.0+** (`database.type: mysql`) or **MariaDB 10.5+** (`database.type: mariadb`) database to synchronize player unlocks, remaining craft uses, and expiration timers across your network.

---

## Multi-Server Network Architecture

Servers sharing a remote database are assigned one of two roles: **Master Node** or **Worker Node**.

```mermaid
flowchart TD
    Proxy["<b>Velocity / BungeeCord Network Proxy</b>"]

    subgraph Nodes["Multi-Server Network Cluster"]
        direction LR
        Hub["<b>Master Node (Hub-01)</b><br/><code>cluster.is-master: true</code><br/>File Watcher Active"]
        Surv["<b>Worker 1 (Survival-01)</b><br/><code>cluster.is-master: false</code>"]
        Sky["<b>Worker 2 (Skyblock-01)</b><br/><code>cluster.is-master: false</code>"]
    end

    DB[("<b>Shared MySQL / MariaDB Database</b><br/><code>craftingblueprints</code>")]

    Proxy --> Hub & Surv & Sky
    Hub -->|Writes Blueprints & Signals| DB
    Surv -->|Polls Sync Signals| DB
    Sky -->|Polls Sync Signals| DB
```

---

## Master vs. Worker Node Roles

To prevent split-brain database divergence and conflicting YAML writes, MySQL and MariaDB deployments enforce strict role separation and **default fail-closed to `cluster.is-master: false` (Worker)**.

*(By contrast, standalone SQLite servers automatically run as Master regardless of `cluster.is-master` because an SQLite file is local to a single instance.)*

!!! important "Single-Master Rule for MySQL / MariaDB Clusters"
    **Exactly ONE server** in your network must set `cluster.is-master: true`. Every other backend server (Hubs, Survival, Skyblock, Factions, Prison) must keep `cluster.is-master: false`.

### Role Comparison Matrix

| Capability / Responsibility | Master Node (`cluster.is-master: true`) | Worker Nodes (`cluster.is-master: false`) |
| :--- | :---: | :---: |
| **Blueprint YAML Compilation** | Allowed — compiles local YAML into database | Blocked — loads directly from database |
| **Database Schema Migrations** | Installs `V1` baseline or upgrades under distributed lock | Zero-lock fast path when up to date; runtime schema fence protects rolling upgrades |
| **Mutating Commands (`/cb preset`, `/cb generate`)** | Allowed | Blocked |
| **Signal Broadcasting (`cb_sync_signals`)** | Emits `BLUEPRINT_RELOAD` (`RELOAD`) & `CLUSTER_FILES_SYNC` (`FILES_UPDATED`) | Read-only signal listener |
| **Cluster Asset Publishing** | Pushes tracked files to `cb_cluster_files` (`/cb cluster push`) | Pulls from `cb_cluster_files` (`/cb cluster pull`) |
| **Player Progression Persistence** | Saves local player data on quit/interval | Saves local player data on quit/interval |
| **Workstation Interception** | Enforces recipe restrictions | Enforces recipe restrictions |

### Configuration Example

#### Master Node (`plugins/CraftingBlueprints/config.yml`)
```yaml
database:
  # Supported engines: sqlite, mysql, mariadb
  type: mysql                  # Use "mariadb" for native MariaDB Connector/J
  table-prefix: "cb_"          # Allowed: [a-zA-Z0-9_], max 32 chars
  mysql:
    host: "mysql.internal.network"
    port: 3306
    name: "craftingblueprints"
    user: "cb_master"
    password: "SecureMasterPasswordHere"
    # TLS/SSL encryption (see MariaDB SSL note below)
    use-ssl: false
    properties: {}
  # HikariCP connection pool tuning
  pool:
    maximum-pool-size: 10
    minimum-idle: 2
    connection-timeout-ms: 30000
    idle-timeout-ms: 600000
    max-lifetime-ms: 1800000
  # Schema migration safety and cluster upgrade protection
  migrations:
    # Max wait (seconds) for distributed schema migration lock on startup (default: 120, min: 5)
    lock-timeout-seconds: 120
    max-backups: 10
    abort-on-backup-failure: true
    # Fail-closed guard: shut down if the database schema is newer than this JAR supports
    shutdown-on-schema-incompatible: true

cluster:
  # Authoritative Master node (exactly one node per cluster)
  is-master: true
```

#### Worker Node (`plugins/CraftingBlueprints/config.yml`)
```yaml
database:
  type: mysql                  # Must match the engine (mysql or mariadb) used on Master
  table-prefix: "cb_"          # Must match Master exactly
  mysql:
    host: "mysql.internal.network"
    port: 3306
    name: "craftingblueprints"
    user: "cb_worker"
    password: "SecureWorkerPasswordHere"
    use-ssl: false
    properties: {}

cluster:
  # Fail-closed Worker default
  is-master: false
```

!!! warning "Restart Required for Engine or Prefix Changes"
    Changing `database.type` or `database.table-prefix` requires a full server restart. Running `/cb reload` logs a warning and keeps the active connection pool running.

!!! note "MariaDB Native Driver & JDBC Security Hardening"
    When `database.type: mariadb` is configured, CraftingBlueprints connects via the native **MariaDB Connector/J** driver (`jdbc:mariadb://`) with bulk statement batching (`useBulkStmts=true`).

    * When `database.mysql.use-ssl: true` on MariaDB, the plugin defaults to `sslMode=trust` so encrypted connections work with self-signed game-host certificates.
    * To enforce strict CA and hostname verification in production, override `sslMode` under `database.mysql.properties`:
      ```yaml
      database:
        mysql:
          use-ssl: true
          properties:
            sslMode: "verify-full"
      ```
    * Dangerous JDBC properties—including `allowLoadLocalInfile`, `allowLocalInfile`, `allowUrlInLocalInfile`, `allowLoadLocalInfileInPath`, `autoDeserialize`, `queryInterceptors`, `statementInterceptors`, `detectCustomCollations`, `socketFactory`, and `serverRSAPublicKeyFile`—as well as JDBC URL injection characters in `host` or `name` are blocked automatically.

!!! tip "Shared Database Table Prefix (`database.table-prefix`)"
    If you share a single MySQL/MariaDB database with other plugins, set `database.table-prefix` (default: `"cb_"`, matching `[a-zA-Z0-9_]`, up to 32 characters). All application tables (`<prefix>player_data`, `<prefix>items`, `<prefix>servers`, `<prefix>reservations`, `<prefix>requests`, `<prefix>sync_signals`, `<prefix>cluster_files`) and migration control tables (`<prefix>schema_version`, `<prefix>node_schema_version`, `<prefix>migration_checkpoints`, `<prefix>schema_lock`) resolve under this prefix. Every node in a cluster must use the exact same prefix.

---

## Schema Baseline & Heartbeat Signal Propagation

On a fresh database, CraftingBlueprints `v1.0.0` installs the canonical schema in a single `V1` baseline migration creating `cb_player_data`, `cb_items`, `cb_servers`, `cb_reservations`, `cb_requests`, `cb_sync_signals`, `cb_cluster_files`, and the migration control tables. Node-local migration tracking in `.local_schema_version` strictly requires the `versions:` prefix.

### Heartbeat Table (`cb_servers`) and Signal Table (`cb_sync_signals`)

* Each active node periodically updates its row in `<prefix>servers`, recording server status in `<prefix>servers.flags` (including `"is_master"`).
* When an administrator runs `/cb reload` or pushes cluster files on the Master node, the Master writes a signal to `cb_sync_signals` with a monotonic `revision` counter so rapid sub-second updates are never missed:
  * Blueprint catalog reload: `signal_id = 'BLUEPRINT_RELOAD'`, `signal_type = 'RELOAD'`.
  * Cluster asset sync: `signal_id = 'CLUSTER_FILES_SYNC'`, `signal_type = 'FILES_UPDATED'`.

```sql
CREATE TABLE IF NOT EXISTS cb_sync_signals (
    signal_id VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    sender_server CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    signal_type VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    payload TEXT,
    revision BIGINT NOT NULL DEFAULT 1,
    last_update DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (signal_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;
```

### Signal Propagation Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    participant Master as Master Node (Hub-01)
    participant DB as MySQL / MariaDB
    participant Worker as Worker Node (Survival-01)

    Admin->>Master: /cb reload
    Master->>Master: Recompile YAML blueprints in memory
    Master->>DB: UPSERT blueprint records in cb_items
    Master->>DB: Emit signal + increment revision in cb_sync_signals
    Worker->>DB: Heartbeat poll checks cb_sync_signals
    DB-->>Worker: New revision detected
    Worker->>DB: Fetch updated blueprint definitions
    Worker->>Worker: Refresh in-memory blueprint catalog & workstation rules
```

No external message broker (Redis, RabbitMQ, or Kafka) is required; cluster signaling runs over the shared SQL database.

---

## HikariCP Connection Pool Tuning

Configure HikariCP under `database.pool` in `config.yml`:

| Parameter (`database.pool.*`) | Default / Recommended | Description |
| :--- | :---: | :--- |
| `maximum-pool-size` | `10` (up to `15`–`20`) | Maximum active and idle connections in the pool. Increase to `15`–`20` on nodes with 150+ concurrent players. |
| `minimum-idle` | `2` (up to `5`) | Minimum idle connections kept warm to absorb join spikes. |
| `connection-timeout-ms` | `30000` (30s) | Maximum wait time for a connection before failing. |
| `idle-timeout-ms` | `600000` (10m) | Maximum idle lifetime before a connection is retired. |
| `max-lifetime-ms` | `1800000` (30m) | Maximum connection lifetime. Keep below MySQL/MariaDB's `wait_timeout` to avoid broken sockets. |

### Engine Defaults & Upgrade Safety

Both MySQL and MariaDB pools enforce:

* **UTC Standardization**: Every connection sets `SET time_zone = '+00:00'` and stores timestamps in millisecond-precision `DATETIME(3)` to prevent JVM timezone/DST drift across regions and avoid the 2038 `TIMESTAMP` limit.
* **InnoDB & `utf8mb4`**: All tables declare `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC` so foreign-key cascades and 4-byte UTF-8 characters (custom resource-pack glyphs and emojis) work across hosts.
* **Batched Prepared Statements**: Enables `cachePrepStmts=true`, `useServerPrepStmts=true`, `tcpKeepAlive=true`, plus `rewriteBatchedStatements=true` (MySQL) or `useBulkStmts=true` (MariaDB).
* **Zero-Lock Fast-Path Startups**: Booting Workers run a read-only schema check before requesting `GET_LOCK`; when the schema is already up to date, startup completes with zero migration lock contention.
* **Fail-Closed Startup Guard & Runtime Schema Fence**: Booting nodes run a read-only downgrade check before issuing any DDL. During live rolling upgrades, a three-state runtime fence (`READY` → `MIGRATION_IN_PROGRESS` → `SCHEMA_INCOMPATIBLE`) pauses database I/O while another node holds a migration lock and permanently fences outdated nodes if the schema version advances—including a final check during shutdown before flushing caches. Online staff with `craftingblueprints.admin.notifications` (or OP) receive alerts, and outdated nodes shut down cleanly when `database.migrations.shutdown-on-schema-incompatible: true`.
* **Corrupted JSON Safeguard**: If a `cb_player_data.blueprints` row fails JSON parsing on load, CraftingBlueprints logs a `SEVERE` error, loads an empty in-memory profile, and marks the profile **read-only for database persistence** so corrupted data is never overwritten with blank records.
* **Custom Properties (`database.mysql.properties`)**: Pass additional safe JDBC parameters (such as `allowPublicKeyRetrieval: true`, `connectTimeout: 10000`, or `sslMode: "verify-full"`) in `config.yml`.

---

## Cross-Server Concurrency & Quick-Relog Safety

When a player switches servers behind a proxy (`/server`, `/hub`, or portal), the disconnect on the source server and join on the target server happen within milliseconds. Without lock coordination, the target server can load stale data or allow double-spending limited blueprint uses.

### Player Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> UNREGISTERED
    UNREGISTERED --> LOADING: Player Join
    LOADING --> LOADED: Load Complete
    LOADED --> QUEUED_FOR_REMOVE: Player Quit
    QUEUED_FOR_REMOVE --> REJOINING: Flush Pending
    REJOINING --> LOADED: Same-Server Rejoin (Cancel Evict)
    QUEUED_FOR_REMOVE --> REMOVED: Evicted & Lock Released
    REMOVED --> UNREGISTERED
```

### 1. `SOFT` Eviction vs. `IMMINENT` Eviction

* **`SOFT` Eviction (Grace Period: 5s)**: On a normal disconnect, the profile stays in memory for 5 seconds (`cache.players.disconnect-grace-period-seconds`). Quick reconnects to the *same* server cancel eviction without extra database round-trips.
* **`IMMINENT` Eviction (Zero-Grace Override: 0s)**: When the player joins a *different* server, the target server inserts a claim in `cb_requests`. The source server cancels the grace period immediately, flushes changes to the database, evicts the profile, and releases the reservation.

### 2. Distributed Reservation Locks (`cb_reservations`)

* Loading a player profile acquires a lease in `cb_reservations`.
* **Lock Retention**: The source server retains its reservation until modified data is confirmed written to `cb_player_data`, then deletes the reservation.
* **Lock-Gated Loading**: While another server still holds the reservation, the target server keeps the player in `LOADING` state and blocks crafting until handover completes cleanly.

### 3. Cross-Server Online Profile Lending & Non-Blocking Reads

* **Admin Commands (`/cb add`, `/cb remove`, `/cb set`)**: When an admin modifies a player who is currently online on another cluster node, the executing node requests the profile via `cb_requests`. If the player is online locally on the owning node and has no pending tasks, that node safely saves any modified state, evicts the cached profile, releases its reservation, and reloads cleanly once the remote node commits and releases the lock.
* **Non-Blocking Read-Only Inspection (`/cb menu <other_player>`)**: Viewing another player's menu performs an asynchronous read-only query without acquiring a `cb_reservations` lock or evicting a remote online player.

---

## Migrating Data Between Engines (`/cb db migrate-storage`)

Migrate an existing SQLite database to MySQL or MariaDB (or copy between MySQL and MariaDB) from the server console (requires `craftingblueprints.admin.db.migrate`):

```text
# 1. Dry-run preview of source, target, and safety checks:
cb db migrate-storage mysql

# 2. Execute paginated copy with post-migration verification:
cb db migrate-storage mysql --confirm
```

Optional flags:

* `--overwrite`: Permits overwriting a non-empty target database (refused by default).
* `--no-cluster-files`: Copies only `player_data` and `items`, skipping `cluster_files`.

---

## Split-Brain Conflict Detection

CraftingBlueprints monitors `<prefix>servers` heartbeats and checks `"is_master"` in `<prefix>servers.flags`. If multiple servers report `cluster.is-master: true`, console warnings and alerts to online admins with `craftingblueprints.admin.notifications` (or OP) are emitted:

```text
[CraftingBlueprints] CONFLICT: Multiple Master nodes detected!
Local Node: [Hub-01] (Master)
Conflicting Remote Node: [Survival-01] (Master)
To prevent data corruption, set 'cluster.is-master: false' on secondary nodes immediately!
```

Follow Incident Scenario 1 in the [Cluster Recovery Runbook](cluster-recovery-runbook.md) to resolve a dual-master conflict.

---

## Diagnostic Verification

Verify database connectivity, schema state, and cluster parity on any Master or Worker node:

| Command | Permission | Purpose |
| :--- | :--- | :--- |
| `/cb status` | `craftingblueprints.admin.status` | Node role, database engine, active table prefix, schema version (`V1` baseline), `config-version`, pool status, latency, and cluster health. |
| `/cb db status` | `craftingblueprints.admin.db.status` | Row counts (`cb_player_data`, `cb_items`, `cb_cluster_files`), global and node-local schema versions, and active distributed lock state (`cb_schema_lock`). |
| `/cb db validate` | `craftingblueprints.admin.db.validate` | Asynchronously verifies migration checksums, checks for schema gaps or failed rows, and confirms required tables exist. |
| `/cb db history [limit]` | `craftingblueprints.admin.db.history` | Lists recent schema migrations with execution time, installer node ID, and UTC timestamp. |
| `/cb cluster status` | `craftingblueprints.admin.cluster.status` | Displays cluster role, file-sync engine state, tracked file counts, and local mirror parity. |
| `/cb cluster diff` | `craftingblueprints.admin.cluster.diff` | Compares local tracked directories against `cb_cluster_files` without modifying files. |
