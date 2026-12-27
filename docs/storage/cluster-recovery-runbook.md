# Cluster Recovery & Failover Runbook

This runbook provides step-by-step incident response procedures for administrators operating CraftingBlueprints multi-server clusters.

Each incident covers **Observable Symptoms**, **Root Cause**, **Remediation Procedure**, and **Post-Incident Validation**.

---

## Incident Scenario 1: Dual-Master Conflict (Split-Brain)

### Observable Symptoms

* Console logs and online staff with `craftingblueprints.admin.notifications` (or OP) receive recurring warnings:
  ```text
  [CraftingBlueprints] CONFLICT: Multiple Master nodes detected!
  Local Node: [Hub-01] (Master)
  Conflicting Remote Node: [Survival-01] (Master)
  To prevent data corruption, set 'cluster.is-master: false' on secondary nodes immediately!
  ```
* Blueprint recipes or `cb_cluster_files` entries alternate between different versions.

### Root Cause
More than one server connected to the same MySQL/MariaDB database has `cluster.is-master: true` in `plugins/CraftingBlueprints/config.yml` (causing multiple rows in `cb_servers` to advertise `"is_master"` in `flags`). Both servers compile local YAML files, emit conflicting signals in `cb_sync_signals`, and overwrite `cb_cluster_files`.

### Remediation Procedure

#### Step 1: Choose the Single Authoritative Master
Designate one server (for example, `Hub-01`) as the sole Master node.

#### Step 2: Demote All Secondary Nodes
On every secondary server (`Survival-01`, `Skyblock-01`, etc.):

1. Open `plugins/CraftingBlueprints/config.yml`.
2. Set `cluster.is-master` to `false`:
   ```yaml
   cluster:
     is-master: false
   ```
3. Save the file and reload (`craftingblueprints.admin.reload`):
   ```text
   /cb reload
   ```
   *(Note: if you also changed `database.type` or `database.table-prefix`, a full server restart is required instead of `/cb reload`.)*

#### Step 3: Re-Assert Master State
On the authoritative Master server, push local assets and reload:
```text
/cb cluster push --force --prune
/cb reload
```

### Post-Incident Validation
Run `/cb status` and `/cb cluster status` on the Master and Workers:

* Master reports `Role: Master`.
* All Workers report `Role: Worker`.
* Conflict alerts stop appearing in server logs.

---

## Incident Scenario 2: Worker Node Missing Textures, Menus, or Desync

### Observable Symptoms

* Players on a Worker server see missing texture placeholders on blueprint maps.
* Console logs report missing image, blueprint, loot, config, or menu files:
  ```text
  [CraftingBlueprints] Unable to load custom background image: images/backgrounds/forge.png (File not found on disk)
  ```
* Blueprints, menus (`menus/`), or Master virtual configs (`configs/_cluster_master.yml`) on a Worker are outdated.

### Root Cause
A Worker node fell behind `cb_cluster_files` because:

1. `cluster.file-sync.enabled` or `cluster.file-sync.sync-on-startup` was set to `false`.
2. A transient network drop caused the Worker to miss a `CLUSTER_FILES_SYNC` (`signal_type = 'FILES_UPDATED'`) heartbeat revision.
3. Filesystem permissions blocked writes under `plugins/CraftingBlueprints/` (`blueprints/`, `images/`, `configs/`, `loot/`, `menus/`).

### Remediation Procedure

#### Step 1: Check Mirror Status and Diff
On the affected Worker node:
```text
/cb cluster status
/cb cluster diff
```
Example diff output:
```text
Cluster File Difference Report:

- MISSING: images/backgrounds/forge.png (48.2 KB)
- MISSING: images/stamps/master_stamp.png (12.4 KB)
- MODIFIED: blueprints/weapons/excalibur.yml (1.2 KB)
- MODIFIED: menus/main_menu.yml (2.1 KB)
```

#### Step 2: Force Pull from Database
On the Worker node (`craftingblueprints.admin.cluster.pull`):
```text
/cb cluster pull --force
```
Expected output:
```text
[CraftingBlueprints] Cluster sync complete: 4 downloaded, 0 pruned. Local files are up to date.
```

#### Step 3: Verify Live Reload
The pull automatically clears cached map textures, reloads changed blueprint/loot/config/menu definitions, and refreshes open menus. Inspect a blueprint map or `/cb menu` in-game and confirm `/cb cluster status` reports `IN SYNC`.

---

## Incident Scenario 3: Checksum Mismatch & Download Abort

### Observable Symptoms

* A Worker logs a hash mismatch and discards the download:
  ```text
  [CraftingBlueprints] Checksum mismatch for 'images/presets/rpg/frame.png':
  CalculatedHash (e3b0c442...) != RemoteManifest.sha256 (a8f94c11...)
  Corrupted download discarded. Local file retained.
  ```
* The Worker stays divergent on `/cb cluster diff`.

### Root Cause
The downloaded payload did not match the SHA-256 digest stored in `cb_cluster_files`, usually due to an interrupted JDBC transfer or a manual edit to `cb_cluster_files` in an external SQL client.

### Remediation Procedure

1. On the **Master node**, recompute hashes from local disk and overwrite database rows:
   ```text
   /cb cluster push --force
   ```
2. On the **Worker node**, pull the refreshed files:
   ```text
   /cb cluster pull
   ```
3. Confirm parity on the Worker:
   ```text
   /cb cluster status
   /cb cluster diff
   ```

---

## Incident Scenario 4: MySQL Packet Overflow (`PacketTooBigException`)

### Observable Symptoms

* Running `/cb cluster push` or booting the Master fails with:
  ```text
  com.mysql.cj.jdbc.exceptions.PacketTooBigException:
  Packet for query is too large (18,452,109 > 16,777,216).
  You can change this value on the server by setting the 'max_allowed_packet' variable.
  ```

### Root Cause
A single asset or batched SQL statement exceeds the MySQL/MariaDB server's `max_allowed_packet` limit (often 16 MB by default).

### Remediation Procedure

1. Increase `max_allowed_packet` dynamically on the MySQL/MariaDB server:
   ```sql
   SET GLOBAL max_allowed_packet = 67108864; -- 64 MB
   ```
2. Persist the setting under `[mysqld]` in your database config (`/etc/mysql/mysql.conf.d/mysqld.cnf`, `/etc/my.cnf`, or `my.ini`):
   ```ini
   [mysqld]
   max_allowed_packet = 64M
   ```
3. Verify `cluster.file-sync` limits in `plugins/CraftingBlueprints/config.yml`:
   ```yaml
   cluster:
     file-sync:
       # Cap per-file upload size in MB (default: 10)
       max-file-size-mb: 10
       # GZIP-compress all text files (.yml, .yaml, .json, .txt, .csv, .xml)
       gzip-text-files: true
   ```
4. Re-run the push on the Master node:
   ```text
   /cb cluster push
   ```

---

## Incident Scenario 5: Master Node Failure & Failover

### Observable Symptoms

* The Master server (`Hub-01`) goes offline due to host failure or disk loss.
* Workers keep serving players from cached data and database state, but admins cannot run `/cb preset`, `/cb generate`, or `/cb cluster push`.

### Emergency Failover Procedure

Select a healthy Worker node (for example, `Survival-01`) to promote to Master.

#### Step 1: Pull All Assets While Still a Worker
Because `/cb cluster pull` is restricted to Worker nodes, reconstruct local disk assets from `cb_cluster_files` **before** promoting the server:
```text
/cb cluster pull --force
/cb cluster diff
```
Confirm all tracked files (`blueprints/`, `images/`, `configs/`, `loot/`, `menus/`) are synced locally.

#### Step 2: Promote the Replacement Server to Master
1. Ensure the old Master server is stopped (or set to `cluster.is-master: false` if it recovers later).
2. Open `plugins/CraftingBlueprints/config.yml` on `Survival-01` and set:
   ```yaml
   cluster:
     is-master: true
     file-sync:
       enabled: true
   ```
3. Save and reload:
   ```text
   /cb reload
   ```

#### Step 3: Verify Master Authority
Run `/cb status` and `/cb cluster status` on the newly promoted Master and confirm:
```text
Node Role: Master (Primary File Publisher)
Local Mirror State: IN SYNC
```

---

## Incident Scenario 6: Schema Lock Timeout, Rolling-Upgrade Fence, or Corrupted Player JSON

### Observable Symptoms

* During a multi-server upgrade, a Worker logs a migration lock timeout while waiting for another node to finish migrating.
* An older running node logs a `SEVERE` schema incompatibility alert (`SCHEMA_INCOMPATIBLE`), notifies admins with `craftingblueprints.admin.notifications` (or OP), pauses database access, and shuts down.
* `/cb db validate` reports a checksum mismatch, schema gap, or failed migration audit row.
* Console logs a `SEVERE` JSON parse error for a specific player's `cb_player_data.blueprints` column.

### Root Cause

1. **Migration Lock Timeout**: `database.migrations.lock-timeout-seconds` (default: `120`, minimum `5`) expired while a large backfill was still running.
2. **Mixed Plugin Versions (Runtime Schema Fence)**: A newer plugin JAR upgraded the shared schema while older nodes were still running. When `database.migrations.shutdown-on-schema-incompatible: true`, outdated nodes halt database writes and shut down to prevent legacy payloads from overwriting newer rows.
3. **Node-Local Version Marker**: `.local_schema_version` must start with the `versions:` prefix; files without that prefix are ignored.
4. **Corrupted Player JSON Safeguard**: If a player row's `blueprints` JSON cannot be parsed, the plugin loads an empty in-memory profile and marks it **read-only for DB persistence** so corrupted data is never overwritten automatically.

### Remediation Procedure

1. Inspect database and schema health on an up-to-date node:
   ```text
   /cb db status
   /cb db history 10
   /cb db validate
   ```
2. **For `SCHEMA_INCOMPATIBLE` nodes**: Update `CraftingBlueprints-*.jar` on the fenced node to match the upgraded release and start it normally—do not downgrade the database.
3. **For lock timeouts during large backfills**: Increase `database.migrations.lock-timeout-seconds` (for example, `300`) in `config.yml`, wait for the migrating node to finish, then start remaining Workers.
4. **For corrupted player JSON**: Repair the malformed JSON in `cb_player_data.blueprints` from a backup (or clear the broken row manually) while the player is offline, then have the player reconnect.
5. **For SQLite corruption**: Run `/cb db validate` and, if needed, stop the server and restore from `plugins/CraftingBlueprints/backups/<db>-pre-v<target>.db`.

---

## Emergency Command & Diagnostics Cheat Sheet

| Task | Command | Permission | Target Node |
| :--- | :--- | :--- | :---: |
| **Plugin & Storage Overview** | `/cb status` | `craftingblueprints.admin.status` | Any Node |
| **DB Schema, Rows & Lock State** | `/cb db status` | `craftingblueprints.admin.db.status` | Any Node |
| **Validate Checksums & Integrity** | `/cb db validate` | `craftingblueprints.admin.db.validate` | Any Node |
| **Migration History** | `/cb db history [limit]` | `craftingblueprints.admin.db.history` | Any Node |
| **SQLite Live Snapshot** | `/cb db backup` | `craftingblueprints.admin.db.backup` | SQLite Node |
| **Cluster File Sync Status** | `/cb cluster status` | `craftingblueprints.admin.cluster.status` | Any Node |
| **Inspect File Differences** | `/cb cluster diff` | `craftingblueprints.admin.cluster.diff` | Any Node |
| **Force Push to Database** | `/cb cluster push --force` | `craftingblueprints.admin.cluster.push` | Master Only |
| **Push & Prune Deleted DB Files** | `/cb cluster push --prune` | `craftingblueprints.admin.cluster.push` | Master Only |
| **Force Pull from Database** | `/cb cluster pull --force` | `craftingblueprints.admin.cluster.pull` | Worker Only |
| **Reload Node** | `/cb reload` | `craftingblueprints.admin.reload` | Any Node |
