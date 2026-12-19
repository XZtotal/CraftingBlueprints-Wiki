# Multi-Server MySQL & MariaDB Synchronization

CraftingBlueprints provides enterprise-grade multi-server synchronization for Minecraft networks running behind **Velocity**, **BungeeCord**, or **RedisBungee**. By connecting all backend Paper or Purpur instances to a centralized **MySQL 8.0+** (`database.type: mysql`) or native **MariaDB 10.5+** (`database.type: mariadb`) database, player progression (unlocked blueprints, remaining craft usage counts, and expiration dates) is seamlessly synchronized across hubs, survival worlds, skyblock realms, and minigames.

---

## Multi-Server Network Architecture

In a distributed network topology, backend server instances are categorized into two distinct operational roles: **Master Node** and **Worker Nodes**.

```mermaid
flowchart TD
    Proxy["<b>Velocity / BungeeCord Network Proxy</b>"]

    subgraph Nodes["High-Traffic Server Network Cluster"]
        direction LR
        Hub["<b>Master Node (Hub-01)</b><br/><code>is-master: true</code><br/>File Watcher Active"]
        Surv["<b>Worker 1 (Survival-01)</b><br/><code>is-master: false</code>"]
        Sky["<b>Worker 2 (Skyblock-01)</b><br/><code>is-master: false</code>"]
    end

    DB[("<b>Shared MySQL Database Cluster</b><br/><code>craftingblueprints</code>")]

    Proxy --> Hub & Surv & Sky
    Hub -->|Writes Blueprints & Signals| DB
    Surv -->|Polls Real-Time Sync| DB
    Sky -->|Polls Real-Time Sync| DB
```

---

## Master vs. Worker Node Roles

To prevent split-brain database divergence, race conditions, and corrupted recipe states, CraftingBlueprints enforces strict role separation across the cluster.

!!! important "The Golden Rule of Network Clusters"
    **Exactly ONE server** in your entire network must be designated as the Master node (`cluster.is-master: true`). Every other backend server (Hubs, Survival, Skyblock, Factions, Prison) must be configured with `cluster.is-master: false`.

### Role Comparison Matrix

| Capability / Responsibility | Master Node (`cluster.is-master: true`) | Worker Nodes (`cluster.is-master: false`) |
| :--- | :---: | :---: |
| **Blueprint YAML Compilation** |  Compiles local YAML files into database | ❌ Blocked (loads directly from MySQL) |
| **Database Schema Migrations** |  Installs direct `V1` baseline or upgrades under distributed lock |  Zero-lock fast path when up to date; runtime schema fence protects rolling upgrades |
| **Mutating Commands (`/cb preset`)** |  Full execution authority | ❌ Blocked (safeguards against divergence) |
| **Scaffolding (`/cb generate`)** |  Compiles & writes rows to MySQL | ❌ Blocked |
| **Signal Broadcasting (`cb_sync_signals`)** |  Emits `BLUEPRINT_RELOAD` / `CLUSTER_FILES_SYNC` | ❌ Read-only signal listener |
| **Cluster Asset Publishing** |  Uploads tracked files to `cb_cluster_files` | ❌ Blocked (pulls from database) |
| **Player Progression Persistence** |  Saves local player data on quit/interval |  Saves local player data on quit/interval |
| **Workstation Interception** |  Enforces recipe restrictions |  Enforces recipe restrictions |

### Configuration Example

#### Master Node (`plugins/CraftingBlueprints/config.yml`):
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
    # Max wait (seconds) for distributed schema migration lock on cluster startup (default: 120, min: 5)
    lock-timeout-seconds: 120
    # Shut down the server (fail-closed) if the database schema is newer than this JAR supports
    shutdown-on-schema-incompatible: true

cluster:
  # Authoritative Master node
  is-master: true
```

#### Worker Node (`plugins/CraftingBlueprints/config.yml`):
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

cluster:
  # Read-only Worker node
  is-master: false
```

!!! note "MariaDB Native Driver & TLS/SSL Hardening"
    When `database.type: mariadb` is configured, CraftingBlueprints connects via the native **MariaDB Connector/J** driver (`jdbc:mariadb://`) with bulk statement batching (`useBulkStmts=true`).
    
    * When `database.mysql.use-ssl: true` on MariaDB, the plugin defaults to `sslMode=trust` so encrypted connections work out-of-the-box with self-signed game-host certificates.
    * To enforce strict CA and hostname certificate verification in production, override `sslMode` in `database.mysql.properties`:
      ```yaml
      database:
        mysql:
          use-ssl: true
          properties:
            sslMode: "verify-full"
      ```
    * Dangerous JDBC properties (such as `allowLoadLocalInfile`, `autoDeserialize`, or custom `socketFactory`) and URL injection characters in `host`/`name` are blocked automatically.

!!! tip "Shared Database Table Prefix (`database.table-prefix`)"
    If you share a single MySQL/MariaDB schema with other plugins, customize `database.table-prefix` (default: `"cb_"`, up to 32 alphanumeric/underscore characters). All application and migration tables automatically resolve under `<prefix>player_data`, `<prefix>items`, `<prefix>cluster_files`, `<prefix>schema_version`, etc. All nodes in a cluster **must** use the exact same prefix.

---

## Heartbeat & Signal Propagation (`cb_sync_signals`)

Whenever an administrator executes `/cb reload` or edits blueprint definitions on the Master node, the changes must immediately propagate to all Worker nodes without requiring a manual `/reload` or server reboot across the network.

CraftingBlueprints accomplishes this via the `cb_sync_signals` database table:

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
    participant DB as MySQL Database
    participant Worker as Worker Node (Survival-01)

    Admin->>Master: /cb reload
    Master->>Master: Recompile YAML blueprints in memory
    Master->>DB: UPSERT blueprint records in cb_items
    Master->>DB: Write sync heartbeat to cb_sync_signals
    Worker->>DB: Polling Task checks cb_sync_signals
    DB-->>Worker: New revision / timestamp detected!
    Worker->>Worker: Refresh in-memory blueprint catalog
    Worker->>DB: Fetch updated blueprint definitions
    Worker->>Worker: Rebind active workstation filters
    Note over Worker: Console: Synced N items from Master
```

!!! note "Zero External Broker Dependency"
    This heartbeat bus functions entirely through standard SQL queries. You do not need to install, configure, or maintain external message brokers such as Redis, RabbitMQ, or Kafka.

---

## HikariCP Connection Pool Tuning (Production Reference)

CraftingBlueprints integrates **HikariCP 5.1.0**, the industry standard for high-performance, low-latency JDBC connection pooling.

### Recommended Production Connection Pool Settings (`database.pool`)

Tune HikariCP directly in `config.yml` under `database.pool:`:

| Parameter (`database.pool.*`) | Default / Recommended | Description |
| :--- | :---: | :--- |
| `maximum-pool-size` | `10` (up to `15`–`20`) | Maximum number of active and idle connections in the pool. For nodes with 150+ concurrent players, increase to `15`–`20`. |
| `minimum-idle` | `2` (up to `5`) | Minimum number of idle connections maintained. Prevents cold-start connection latency during sudden player join spikes. |
| `connection-timeout-ms` | `30000` (30s) | Maximum milliseconds a worker thread will wait for a connection from the pool before throwing a timeout exception. |
| `idle-timeout-ms` | `600000` (10m) | Maximum milliseconds an idle connection is permitted to remain in the pool before being retired. |
| `max-lifetime-ms` | `1800000` (30m) | Maximum lifetime of a connection in the pool. Set strictly below MySQL/MariaDB's `wait_timeout` (typically 8 hours) to prevent broken socket exceptions. |

### Built-in Engine Optimizations & UTC Guarantees

Both MySQL and MariaDB pools automatically configure:

* **UTC Standardization**: Every connection runs `SET time_zone = '+00:00'` and stores timestamps as millisecond-precision `DATETIME(3)` (avoiding the 2038 32-bit `TIMESTAMP` limit and preventing JVM timezone/DST shifts across multi-region nodes).
* **InnoDB & `utf8mb4`**: All tables explicitly use `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC` so foreign-key cascades and 4-byte UTF-8 characters (custom resource-pack glyphs and emojis) work reliably on any host.
* **Batched Prepared Statements**: Enables `cachePrepStmts=true`, `useServerPrepStmts=true`, `tcpKeepAlive=true`, plus `rewriteBatchedStatements=true` on MySQL and `useBulkStmts=true` on MariaDB.
* **Zero-Lock Fast-Path Startups**: When booting Worker nodes against an already up-to-date schema, CraftingBlueprints completes a read-only schema pre-check without acquiring `GET_LOCK`, eliminating boot-storm contention across large clusters.
* **Fail-Closed Startup Guard & Live Runtime Schema Fence**: Before acquiring locks or issuing DDL, booting nodes run a read-only downgrade check so an older JAR never mutates a newer schema. During live rolling upgrades across a multi-server cluster, a three-state runtime fence (`READY` → `MIGRATION_IN_PROGRESS` → `SCHEMA_INCOMPATIBLE`) pauses database reads/writes on older running nodes while another node holds a migration lock, and permanently fences (and safely shuts down when `database.migrations.shutdown-on-schema-incompatible: true`) any outdated node if the schema version advances—including a final pre-flush check during `onDisable()` so rapid rolling restarts can never overwrite newer rows with legacy payloads.
* **Custom Properties (`database.mysql.properties`)**: Pass any additional safe JDBC parameters (such as `allowPublicKeyRetrieval: true`, `connectTimeout: 10000`, or `sslMode: verify-full`) directly in `config.yml`.

---

## Quick-Relog Race Condition Safety

In a proxy network (BungeeCord/Velocity), players frequently switch between servers using `/server`, `/hub`, or portal commands. During a server switch:

1. The player disconnects from the source server (`PlayerQuitEvent`).
2. Concurrently (often within 50 milliseconds), the player connects to the target server (`PlayerJoinEvent`).

Without strict concurrency controls, this creates two catastrophic race conditions:

* **Torn Read**: The target server queries the database before the source server has finished persisting remaining craft counts, causing lost item durability.
* **Double Spend**: A player exploits the 50ms window to craft expensive recipes on both servers simultaneously.

### The 6-State Player Lifecycle State Machine

CraftingBlueprints eliminates cross-server desynchronization using an atomic player lifecycle state machine coordinated between `WaitingManager` and `PlayerDB`:

```mermaid
stateDiagram-v2
    [*] --> UNREGISTERED
    UNREGISTERED --> LOADING: Player Join
    LOADING --> LOADED: Load Worker
    LOADED --> QUEUED_FOR_REMOVE: Player Quit
    QUEUED_FOR_REMOVE --> REJOINING: Push Worker
    REJOINING --> LOADED: Re-Join Event (Cancel Evict)
    QUEUED_FOR_REMOVE --> REMOVED: Evicted
    REMOVED --> UNREGISTERED
```

### 1. `SOFT` Eviction vs. `IMMINENT` Eviction

* **`SOFT` Eviction (Grace Period: 5s)**: When a player disconnects normally from a server, their profile is retained in RAM for 5 seconds (`cache.players.disconnect-grace-period-seconds`). If the player quickly reconnects to the *same* server (e.g. after a client crash or timeout), eviction is cancelled instantly, avoiding unnecessary database round-trips.
* **`IMMINENT` Eviction (Zero-Grace Override: 0s)**: When the player switches to a *different* network server, the target server records a claim in `cb_requests`. The source server detects this claim, **instantly cancels the 5-second grace period (0ms delay)**, pushes modified data to MySQL immediately, and evicts the player profile.

### 2. Distributed Reservation Locks (`cb_reservations`)

* When a server loads a player, it inserts an active lease into `cb_reservations`.
* **Lock Retention Invariant**: The source server retains its reservation lock *until* all in-memory changes are fully written to `cb_player_data`. Only after the write is confirmed does it delete the reservation.
* **Lock-Gated Loading**: If a target server attempts to load a player whose reservation is still held by another server, the player is kept in `LOADING` state, and workstation rules (`CheckCraftUserLoadedRule`) momentarily intercept crafting until the handover completes cleanly.

### 3. Cross-Server Administrative Commands (Safe Profile Borrow)
When an administrator runs `/cb add`, `/cb remove`, or `/cb set` on one server (e.g., Hub) targeting a player who is currently playing on a different backend server (e.g., Survival) or offline:

1. The executing node verifies the player exists in the cluster and requests a temporary lease via `cb_requests`.
2. If the player is online on another node, that node flushes any pending changes, momentarily lends the reservation, and immediately re-acquires the updated profile once the command completes.
3. The executing node persists the change and releases the reservation immediately—ensuring zero race conditions or stale overwrites across nodes.

---

## Migrating Data Between Engines (`/cb db migrate-storage`)

To migrate an existing standalone SQLite server to MySQL or MariaDB (or migrate between MySQL and MariaDB), run the built-in console migrator:

```text
# 1. Preview source, target, and safety checks (dry-run):
cb db migrate-storage mysql

# 2. Execute paginated migration with post-copy verification:
cb db migrate-storage mysql --confirm
```

Optional flags:

* `--overwrite`: Explicitly allows overwriting a non-empty target database (otherwise refused for safety).
* `--no-cluster-files`: Copies only `player_data` and `items`, skipping `cluster_files`.

---

## Split-Brain Conflict Detection

If an administrator accidentally configures multiple servers with `is-master: true`, both nodes would attempt to compile YAML files, run schema migrations, and overwrite database records simultaneously.

CraftingBlueprints continuously monitors the `cb_servers` heartbeat table:

```text
[CraftingBlueprints] CONFLICT: Multiple Master nodes detected!
Local Node: [Hub-01] (Master)
Conflicting Remote Node: [Survival-01] (Master)
To prevent data corruption, set 'is-master: false' on secondary nodes immediately!
```

If this alert appears in your server console, follow the remediation procedure in the [Cluster Recovery Runbook](cluster-recovery-runbook.md).

---

## Diagnostic Verification (`/cb status` & `/cb db`)

To verify network synchronization, schema integrity, and database pool metrics on any Master or Worker server, run:

```text
/cb status
/cb db status
/cb db validate
/cb db history 10
```

* **`/cb status`**: Displays node role, database engine, active table prefix, schema version (`V1` Baseline / Up to date), `config-version`, pool connections, ping latency, and cluster health.
* **`/cb db status`**: Reports detailed row counts (`player_data`, `items`, `cluster_files`), global and node-local schema versions, and active distributed migration lock state (`cb_schema_lock`).
* **`/cb db validate`**: Asynchronously verifies migration checksums, checks for schema version gaps or failed rows, and confirms all required tables exist.
* **`/cb db history [limit]`**: Displays recent schema migrations with execution time, installer node ID, and UTC timestamp.
