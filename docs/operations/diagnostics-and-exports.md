# Diagnostics & Recipe Exports

Use `/cb status`, `/cb update`, `/cb validate`, `/cb debug`, `/cb db`, and `/cb export` to inspect plugin health, check version advisories, validate YAML files, and generate audit reports in `plugins/CraftingBlueprints/exports/`.

---

## In-Game Diagnostics Suite

Administrators can evaluate server health, database performance, and blueprint validity in real time using built-in diagnostic commands.

### 1. System Health Dashboard (`/cb status`)

Permission: `craftingblueprints.admin.status` *(default: `op`)*. Displays a diagnostic summary of the local node, plugin version & update checker status, storage engine, and network cluster.

```bash
/cb status
```

| Component / Metric | Status / Value | Operational Notes |
| :--- | :--- | :--- |
| **Server ID** | `e89f2a1b-4cd3-49fa-9871-38290f84ac12` | Unique node cluster instance |
| **Plugin Version** | `v1.0.0 (Up to date)` | Displays update checker state: `Up to date`, `v<current> -> v<latest> available (/cb update)`, `[RECOMMENDED]`, `[CRITICAL SECURITY UPDATE]`, `Development build`, or `Update check disabled` |
| **Node Role** | `Master` (`cluster.is-master: true`) | Primary file watcher &amp; signal coordinator |
| **DB Engine** | `MySQL` / `MariaDB` / `SQLite` (Ping: 3ms \| Pool: 2/10) | Active storage pool & `database.table-prefix` (`cb_`) |
| **Schema & Config** | `Schema V1 (Up to date)` \| `config-version: 1` | Database migration state (`Baseline` / `Up to date` / `Pending` / `Downgrade`) |
| **File Watcher** | `Enabled` (`blueprints/` \| 1500ms debounce) | Automatic hot-reload pipeline |
| **Cached Items** | `148 total` (142 file-managed, 6 manual) | In-memory blueprint catalog index |
| **Loaded Menus** | `10 core, 2 custom` | Active declarative menus & shop categories |
| **In-Game Export** | `Active` (`exports/manual_blueprints.yml`) | Automated YAML synchronization |
| **Map Buffers** | `16 cached / 128 max` (256 KB JVM) | Flyweight palette LRU memory |
| **Network Nodes** | `3 active` (`Hub-01`, `Survival-01`, `Sky-01`)| Synchronized cluster workers |
| **Cluster Health** | `OK` | Zero split-brain master conflicts |

Run `/cb update [check]` (`craftingblueprints.admin.update`) to view full release highlights, security advisories/CVEs, and changelog/download links whenever `/cb status` reports an available update.

#### Key Diagnostic Metrics:

| Diagnostic Metric | Healthy Threshold | What It Indicates & Troubleshooting |
| :--- | :---: | :--- |
| **Node Role** | `Master` or `Worker` | Confirms whether this instance compiles local YAMLs (`Master`) or operates as a read-only node (`Worker`). |
| **Database Ping** | `< 15ms` | Round-trip query latency to your MySQL or SQLite database. Latency > 50ms indicates network bottlenecks. |
| **Pool Connections**| `2/10` to `5/10` | Active HikariCP connections versus max pool ceiling. High values indicate saturated database worker threads. |
| **Cached Items** | Matches YAML count | Total blueprints registered in memory. Differentiates file-managed items from manual in-game items. |
| **Map Buffers** | `< Max Buffers` | Number of rendered map graphics buffers currently held in RAM cache. Keeps memory footprints negligible. |
| **Cluster Health** | `OK` | Warns if more than one server reports `cluster.is-master: true`, protecting against database overwrites. |

---

### 2. Dry-Run Schema Validator (`/cb validate [all|blueprints|menus]`)

Permission: `craftingblueprints.admin.validate` *(default: `op`)*. Before deploying changes or following a configuration reload, `/cb validate` scans all `.yml` files in `blueprints/`, `configs/`, and `menus/` to detect syntax errors, unresolved items, broken menu layouts, and duplicate IDs.

```bash
/cb validate
/cb validate blueprints
/cb validate menus
```

#### Types of Issues Identified:

1. **Fatal YAML Syntax Errors**:
   Malformed indentation, unescaped characters, or illegal tabs. The validator pinpoints the exact file, line number, and column so you can fix it immediately without crashing your server.

2. **Version Incompatibility Warnings**:
   Identifies recipes or materials that do not exist in the current Minecraft version (e.g. attempting to load 1.21 `MACE` or `HEAVY_CORE` on a 1.20.4 Paper server).

3. **First-Win Collision Warnings**:
   Reports when two different files declare the identical blueprint ID (e.g. `kits/beginner.yml` vs `weapons/swords.yml`). Under the First-Win rule, the alphabetically earlier file takes priority.

4. **Visual, Menu, Rarity & Prerequisite Linting**:
   Validates `map:` blocks and `menus/*.yml` definitions (row widths, undefined layout symbols, unknown widgets/actions/conditions, broken `[open_menu]` targets, and preset `[console_command]` audits), and suggests closest matches for misspelled frame styles, badge types, themes, actions, and unregistered `rarity:` IDs. Also runs cycle detection across `requires.all_permanent_blueprints` and AND/OR reachability deadlock checks involving `requires.any_permanent_blueprint`.

!!! note
    `/cb validate` runs strictly in-memory. It makes **zero modifications to your database** and does not alter loaded blueprints.

---

### 3. Runtime Memory & Task Diagnostics (`/cb debug`)

Permission: `craftingblueprints.admin.debug` *(default: `op`)*. Prints plugin RAM allocation, active item/player/map cache occupancy, and scheduled background task diagnostics.

```bash
/cb debug
```

---

### 4. Database Diagnostics & Schema Audits (`/cb db`)

Use the `/cb db` diagnostic commands (`craftingblueprints.admin.db` / `.db.<subcommand>`) to audit storage health independently of blueprint YAML validation:

* **`/cb db status`**: Reports engine type (`SQLite`, `MySQL`, `MariaDB`), active `database.table-prefix`, pool connections, ping latency, global & node-local schema versions, distributed lock state (`cb_schema_lock`), `config-version`, and table row counts (`player_data`, `items`, `cluster_files`).
* **`/cb db history [limit]`**: Lists applied schema versions from `cb_schema_version` ordered newest-first with plugin version, duration in ms, installer node ID, and UTC timestamp.
* **`/cb db validate`**: Asynchronously audits downgrade protection, migration checksums, schema version gaps, failed audit rows, required tables, and SQLite `PRAGMA integrity_check` + `PRAGMA foreign_key_check`.
* **`/cb db backup`**: Creates an on-demand `VACUUM INTO` snapshot on SQLite in `plugins/CraftingBlueprints/backups/` (on MySQL/MariaDB, advises using `mysqldump` or `mariadb-dump`).

---

## Automated Diagnostic Exporters

Managing dozens of recipe tiers, permission groups, and custom items can make it difficult to audit the full server progression. CraftingBlueprints includes an automated diagnostic export subsystem that compiles human-readable text reports directly into `plugins/CraftingBlueprints/exports/`.

### Zero TPS Impact (Asynchronous Execution)

Generating text dumps of every server recipe, group hierarchy, and custom item inventory can involve thousands of lines of output. To preserve server tick performance:

- All file operations run on asynchronous background threads.
- Exports write via buffered UTF-8 file streams.
- The Minecraft main server thread is never blocked.

---

### Configuration & Triggering

The exporter is configured in `plugins/CraftingBlueprints/config.yml`:

```yaml
in-game-export:
  # Enable the diagnostic and manual blueprint export subsystem
  enabled: true
  directory: "exports"
  file-name: "manual_blueprints.yml"

  # Automatically regenerate all 4 diagnostic text reports upon server boot and /cb reload
  auto-export-on-reload: true

  # Rolling backups for manual in-game blueprints
  backups:
    enabled: true
    interval: 1h
    max-count: 5
```

#### Manual Export Commands:

- Diagnostic text reports require `craftingblueprints.admin.export.diagnostics` (parent: `craftingblueprints.admin.export`, default `op`).
- Static web catalog builds require `craftingblueprints.admin.export.web` (parent: `craftingblueprints.admin.export`, default `op`).

```bash
# Export all 4 diagnostic reports:
/cb export all
# Or via reload:
/cb reload exports

# Export individual reports:
/cb export recipes            # Generates exports/minecraft_recipes.txt
/cb export groups             # Generates exports/groups_recipes.txt
/cb export blueprints         # Generates exports/registered_blueprints.txt
/cb export summary            # Generates exports/system_summary.txt

# Export static web catalogs:
/cb export web-export         # Full admin web catalog in exports/web-export/
/cb export web-export-public  # Public player catalog in exports/web-export-public/
```

!!! tip "Interactive Static Web Catalog & Analytics"
    Need a visual, searchable catalog with 128×128 pixel-art map cards, interactive 2D price positioning, mystery roll simulation, and automated economy audits? Run `/cb export web-export` (full) or `/cb export web-export-public` (public) and see the [Static Web Catalog Guide](web-catalog-export.md).

---

## Generated Export Files

All reports and manual blueprint snapshots are written inside `plugins/CraftingBlueprints/exports/`:

```
plugins/CraftingBlueprints/exports/
├── minecraft_recipes.txt       # Categorized catalogue of all server recipes (up to 11 sections)
├── groups_recipes.txt          # Audit of groups, regex patterns & inheritance
├── registered_blueprints.txt   # Inventory of all registered blueprints and prices
├── system_summary.txt          # Technical report, storage status & coverage audit
└── manual_blueprints.yml       # Auto-synced YAML export of blueprints created in-game
```

### 1. `minecraft_recipes.txt`
Dumps every recipe registered in the Bukkit/Paper runtime, categorized into 11 distinct sections:

- **Shaped Recipes**: Grid matrix, ingredients, result amount, and namespaced keys.
- **Shapeless Recipes**: Ingredient lists and outputs.
- **Furnace / Smelting Recipes**: Smelting inputs, cooking times, and experience rewards.
- **Blasting, Smoking & Campfire Recipes**: Food and ore station recipes.
- **Stonecutting & Smithing Recipes**: Custom trim templates and stonecutter cuts.
- **Potion Brewing Types**: Every valid brewing target (`potion:strength`, `potion:invisibility`).
- **Vanilla Enchantments**: Every registered enchantment with its maximum level (`enchantment:mending`, `enchantment:sharpness`).

*Use Case*: Discovering exact recipe keys and namespaces when configuring selective recipe restrictions in `config.yml`.

---

### 2. `groups_recipes.txt`
Dumps the complete group progression tree, showing which recipes each group grants directly and which are inherited from parent groups.

#### Example Excerpt:
```text
================================================================================
                      GROUPS CONFIGURATION & RECIPES DUMP                       
================================================================================
Generated:       2026-11-20 18:30:00
Total Groups:    3
Permission Root: craftingblueprints.group.<id>
================================================================================

GROUP: vip
--------------------------------------------------------------------------------
Display Name:     "VIP"
Inherited Groups: default
Direct Patterns:  2
  - "iron_ingot"
  - "iron_.*"

Statistics:
  Direct Blueprints Matched:   15
  Inherited Blueprints Gained: 142
  Total Active Blueprints:     157

Unlocked Blueprints (157 total):
  - iron_sword [direct]
  - iron_pickaxe [direct]
  - oak_planks [inherited]
  - stick [inherited]
```

*Use Case*: Verifying that donor ranks or progression tiers correctly inherit base recipes from parent groups without unintended omissions.

---

### 3. `registered_blueprints.txt`
Provides a complete inventory of every blueprint item loaded by the plugin, whether declared in YAML files or created manually in-game:

- **Single Blueprints**: Target item, display title, source origin (`YAML File` vs `In-Game / DB`), rarity tier, economy buy/sell prices, and permission nodes.
- **Package Blueprints**: Bundle display title, source origin, and list of all contained blueprint IDs.
- **Mystery Blueprints**: Pool size, contained rewards, and roll probability weights.

*Use Case*: Auditing server shop economy balance, verifying blueprint IDs, and inspecting rarity distributions.

---

### 4. `system_summary.txt`
A comprehensive technical audit report designed for server administrators and technical support bundles.

#### Metrics Included:

- **Server Environment**: Java runtime version, operating system, server build version.
- **Database Configuration**: Engine type (MySQL/SQLite), connection status, pool statistics, and server UUID.
- **Restriction Engine Coverage**: Total restricted rules, total craftable vanilla materials, potion types, and enchantments.
- **Progression Coverage Audit**: Reports what percentage of all server recipes (`unique_recipes_in_groups / total_server_recipes * 100`) are unlocked across configured groups.

- **JVM Memory & Cache Metrics**: Free memory, total memory, active blueprint count in RAM, and quantized map buffers.

---

## Technical Support & Auditing Best Practices

When opening a support request or reporting a bug on the official issue tracker:

1. Run `/cb export all` to refresh your reports.
2. Run `/cb status` and take a screenshot of your health dashboard.
3. Attach `exports/system_summary.txt` and `exports/groups_recipes.txt` to your support bundle.
4. These files contain **zero sensitive credentials** (database passwords and tokens are automatically redacted).

---

## Related References

- [Static Web Catalog (`/cb export web-export`)](web-catalog-export.md) — Generating a self-contained offline/static web catalog & economy audit site.
- [Admin Operations & Scaffolding](admin-commands.md) — Administrative CLI commands and `/cb validate`.
- [LuckPerms Guide & OP Isolation](luckperms-permissions.md) — Permission nodes and group assignment.
- [Hierarchical Permission Groups](../progression/permission-groups.md) — Defining group inheritance.
- [Modular Configurations](../progression/modular-configs.md) — Modular config merging in `configs/`.
