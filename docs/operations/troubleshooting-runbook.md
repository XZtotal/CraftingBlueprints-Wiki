# Incident Troubleshooting Runbooks

When operational issues occur on a production server, administrators need rapid, deterministic diagnostics and actionable remediation steps rather than vague advice.

This troubleshooting guide is structured as **six incident runbooks** covering the most common operational challenges encountered in CraftingBlueprints deployments. All administrative diagnostic commands (`/cb status`, `/cb validate`, `/cb reload`, `/cb update`, `/cb cluster`, `/cb db`) require `craftingblueprints.admin.*` or their corresponding granular node (`craftingblueprints.admin.status`, `.validate`, `.reload`, `.update`, etc.).

---

## Diagnostic Runbook 1: YAML Syntax & Indentation Errors

### Symptoms

- Server console logs BoostedYAML parsing exceptions during startup or upon executing `/cb reload`.
- Blueprints in a specific YAML file are missing from `/cb menu` and `/cb item list`.
- Error logs contain messages such as:
  ```text
  [CraftingBlueprints] Failed to parse blueprint file 'blueprints/weapons.yml':
  org.simpleyaml.exceptions.InvalidConfigurationException: ScannerException: mapping values are not allowed here at line 14, column 18
  ```

### Root Cause Analysis

1. **Tab Indentation**: YAML syntax forbids ASCII tab characters (`\t`). A text editor accidentally inserted a tab instead of spaces.
2. **Missing Colon**: A property key is missing its trailing colon (e.g. `permanent true` instead of `permanent: true`).
3. **Mismatched List Indentation**: List dashes (`-`) are aligned incorrectly with parent mapping keys.
4. **Unquoted Special Characters**: MiniMessage or legacy color tags containing colons, quotes, or brackets without surrounding double quotes (e.g. `name: <red>Sword: Tier 1</red>` instead of `name: "<red>Sword: Tier 1</red>"`).

### Remediation Workflow

#### Step 1: Run In-Game Syntax Validation
Execute the built-in validator to isolate the exact file, line, and column of the syntax defect:
```bash
/cb validate
```

#### Step 2: Interpret the Error Pointer
The validator prints a clear pointer identifying the broken line:
```text
[CraftingBlueprints] Validation Error in 'blueprints/weapons.yml':
Line 14, Column 18:
  13 |   infernal_blade:
  14 |     name: "<red>Infernal Blade
       -------------------------^ (Unclosed string literal)
```

#### Step 3: Enable IDE IntelliSense
To eliminate syntax defects during authoring, add the schema directive at the very top of your YAML file:
```yaml
# yaml-language-server: $schema=./blueprint.schema.json
```
This enables real-time schema validation and red squiggly underlines in VS Code and IntelliJ IDEA. See [IDE Schema Validation](../authoring/ide-schema-validation.md).

#### Step 4: Reload
Once corrected, reload the engine without restarting the server:
```bash
/cb reload
```

---

## Diagnostic Runbook 2: SQLite "Database is Locked" Exceptions

### Symptoms

- Server console outputs SQL exceptions when players disconnect or unlock blueprints:
  ```text
  org.sqlite.SQLiteException: [SQLITE_BUSY] The database file is locked (database table is locked)
      at org.sqlite.core.DB.execute(DB.java:860)
  ```

- Player blueprint progress occasionally fails to persist across server restarts.

### Root Cause Analysis

1. **Journal Mode Contention**: By default, legacy SQLite operates in `DELETE` or `ROLLBACK` journal mode, which acquires an exclusive file lock during write transactions, blocking all concurrent read threads.
2. **Slow Storage or Network Mount**: The SQLite database file resides on a slow HDD, an external USB drive, or a network-attached filesystem (NFS/SMB) that introduces write latency.
3. **Antivirus or Backup Scanning**: An external process (such as Windows Defender or a scheduled backup script) holds an open OS file handle on `craftingblueprints.db`.

### Remediation Workflow

#### Step 1: Verify SQLite Engine & Integrity
CraftingBlueprints automatically configures SQLite with a single-connection HikariCP pool, `PRAGMA journal_mode = WAL`, `PRAGMA synchronous = NORMAL`, `PRAGMA busy_timeout = 5000`, and `PRAGMA foreign_keys = ON`. Verify database health and integrity directly from in-game or console:

```bash
/cb db status
/cb db validate
```

To create a safe live backup before troubleshooting further:
```bash
/cb db backup
```

#### Step 2: Check External Locks & Storage Media
Ensure `plugins/CraftingBlueprints/` resides on a local high-speed SSD or NVMe drive and that no external process (antivirus, raw `cp` backup script, or another server instance) holds a lock on `craftingblueprints.db`. Never run SQLite across network file shares (NFS/SMB). For multi-server networks, migrate to **MySQL** or **MariaDB** via `cb db migrate-storage mysql --confirm`. See [Multi-Server MySQL & MariaDB Synchronization](../storage/mysql-network-sync.md).

---

## Diagnostic Runbook 3: Operator Bypass Confusion

### Symptoms

- Server operators (OPs) test crafting a restricted recipe and find it is completely unlocked, leading them to believe the restriction engine is broken.
- Conversely, operators report being unable to craft recipes or seeing contradictory outputs from `/cb cani`.

### Root Cause Analysis

1. **Wildcard OP Permissions**: On Paper servers, operators are automatically granted the wildcard node `*`. This grants `craftingblueprints.admin.bypass`, which permits crafting all restricted recipes without possessing blueprints.
2. **`permissions.op-bypass` Configuration State**: The setting `permissions.op-bypass` in `config.yml` controls whether server operators ignore recipe restrictions.

### Remediation Workflow

#### Step 1: Configure OP Isolation in `config.yml`
To ensure server administrators experience exact player progression during gameplay testing, set `permissions.op-bypass: false`:

```yaml
# ------------------------------------------------------------
# PERMISSION & OPERATOR RULES
# ------------------------------------------------------------
permissions:
  # If false, server operators (OPs) MUST possess blueprints to craft
  # restricted recipes, guaranteeing authentic gameplay testing.
  op-bypass: false
```

#### Step 2: Negate the Admin Bypass Node in LuckPerms
If operators inherit the `*` permission via LuckPerms, explicitly negate the bypass node on the admin group:
```bash
/lp group admin permission set craftingblueprints.admin.bypass false
```

#### Step 3: Test with a Non-OP Account
For definitive verification:

1. Temporarily remove OP: `/deop YourUsername`.
2. Execute `/cb cani <item>` to inspect actual permissions.
3. Test crafting in a 3x3 grid.

---

## Diagnostic Runbook 4: Automated Hopper & Furnace Smelting Exploits

### Symptoms

- Players without smelting blueprints use hoppers to funnel raw iron, gold, or ancient debris into furnaces placed by other players, bypassing smelting restrictions.
- Locked smelting items produce smelted outputs into output hoppers without requiring player interaction.

### Root Cause Analysis

1. In Minecraft, block entities (Furnaces, Blast Furnaces, Smokers) can be automated via redstone and hoppers without an active player inventory click event.
2. The furnace tile was placed before CraftingBlueprints was installed, or tile ownership tracking was not configured.

### Remediation Workflow

#### Step 1: Understand Tile PDC Ownership Tracking
CraftingBlueprints stamps an immutable tile metadata tag (`craftingblueprints:owner`) into the furnace block entity when placed by a player. The furnace operates under the crafting rights of its registered owner.

Inspect the owner of any workstation block:

1. Stand looking directly at the furnace.
2. Execute:
   ```bash
   /cb owner
   ```

3. The chat displays the registered owner UUID and username.

#### Step 2: Enable Hopper Rejection Guards
Open `plugins/CraftingBlueprints/config.yml` and verify hopper anti-exploit rules under `stations.smelting:`:

```yaml
stations:
  smelting:
    enabled: true
    restrict-furnace: true
    restrict-blast-furnace: true
    restrict-smoker: true
    restrict-campfire: true
    # Track player ownership of hoppers feeding into furnaces.
    # Unowned hoppers cannot smelt restricted recipes.
    track-hoppers: true
    fail-effect: true
```

#### Step 3: Test Hopper Enforcement

1. Place a hopper pointing into the top of a blast furnace.
2. Drop raw ancient debris into the hopper as an unpermitted player.
3. Observe that the item remains in the hopper or is rejected, and the blast furnace does not ignite.

---

## Diagnostic Runbook 5: Blank Maps or Broken Textures (Extended Edition)

### Symptoms

- Blueprints in player inventories render as empty vanilla ocean/land maps, green fields, or missing magenta-and-black textures.
- Custom background images or frame borders configured in `map:` are missing on Worker servers.

### Root Cause Analysis

1. **`items.images-on-maps` Disabled**: The map drafting compositor is toggled off in `config.yml`.
2. **Missing PNG Assets on Worker Disks**: The Master server configured custom background PNGs in `images/backgrounds/`, but `cluster.file-sync.enabled` was disabled or files were never synced to Worker nodes.
3. **Invalid Image Dimensions**: Custom textures are not exactly 128×128 pixels, or use unsupported color palettes (CMYK instead of sRGB/RGBA).

### Remediation Workflow

#### Step 1: Verify Master Map Settings
Open `plugins/CraftingBlueprints/config.yml` and confirm map rendering is active:
```yaml
items:
  images-on-maps: true
```

#### Step 2: Verify Image Resolution & Color Space
Check all custom PNG images placed under `plugins/CraftingBlueprints/images/`:

- **Dimensions**: Must be exactly **128 × 128 pixels**.
- **Color Format**: **sRGB / 32-bit RGBA** (with standard 8-bit alpha channel). Non-standard color profiles cause Java `ImageIO` to fail silently.

#### Step 3: Synchronize Cluster Assets via Database Bus
In a multi-server MySQL/MariaDB cluster, verify that your primary node has `cluster.is-master: true`, all Worker nodes keep `cluster.is-master: false` (the fail-closed default for MySQL/MariaDB), and `cluster.file-sync.enabled: true` is enabled on all nodes.

Inspect drift, push from Master, or pull on Worker:
```bash
# Compare local disk against database manifest
/cb cluster diff

# On Master: push local blueprints/, images/, configs/, loot/, menus/ to MySQL
/cb cluster push

# On Worker: pull latest mirrored assets from MySQL
/cb cluster pull
```

#### Step 4: Refresh Map Renderers
Force the map graphics engine to re-render all active canvas buffers:
```bash
/cb reload
```
Players holding blueprint maps will see the graphics update instantly without re-logging.

---

## Diagnostic Runbook 6: Ignored Example Files, Default Loot, Ownership & Cluster Master Role

### Common Configuration Gotchas

| Symptom | Root Cause | Remediation |
| :--- | :--- | :--- |
| **Edits to `example_blueprints.yml` do not load** | Any file starting with `example_` in `blueprints/` is intentionally ignored at runtime so starter templates never pollute production catalogs. | Rename or copy the file to a non-`example_` filename (e.g. `blueprints/server_blueprints.yml`) and run `/cb reload`. |
| **World chest loot never spawns blueprints** | The default `loot/loot.yml` ships with `loot.enabled: false`. | Set `loot.enabled: true` in `plugins/CraftingBlueprints/loot/loot.yml` and reload with `/cb reload loot`. Verify drop rates with `/cb loot test <table_key> 100`. |
| **MySQL server rejects `/cb preset apply` or ignores local YAML edits** | On MySQL/MariaDB, `cluster.is-master` defaults to `false` (fail-closed Worker mode) to prevent split-brain writes. Standalone SQLite servers automatically run as Master regardless of this setting. | Set `cluster.is-master: true` on **one** designated Master node in your MySQL/MariaDB network, keep `false` on all Workers, and restart or reload. |
| **Players can trade or redeem each other's physical scrolls** | `items.ownership.enabled` defaults to `false` so physical blueprints are freely tradeable out of the box. | Set `items.ownership.enabled: true` in `config.yml` for global player binding, or add `ownership: true` on individual blueprints/templates to override the global default. |
| **Want to inspect web catalog exports or check for security advisories** | Outdated command syntax or disabled update alerts. | Use `/cb export web-export` (full admin catalog) or `/cb export web-export-public` (player-safe catalog). Check plugin updates and advisories with `/cb update` or `/cb update check` (`craftingblueprints.admin.update`), and configure join alerts under `updates.version-check.*` (`craftingblueprints.admin.notifications`). |
