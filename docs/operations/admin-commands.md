# Admin Operations & Scaffolding

CraftingBlueprints provides a comprehensive administrative command suite designed for production server networks. Built with operational safety as a core principle, administrative commands feature strict argument bounds sanitization, zero-downtime subsystem reloads, non-destructive offline dry-run validation, and automated recipe scaffolding.

---

## Administrative Subcommands Reference Table

All administrative commands require elevated operator status or explicit permission nodes configured through your permission manager (such as [LuckPerms](luckperms-permissions.md)).

| Command | Permission *(Default)* | Description |
| :--- | :--- | :--- |
| **`/cb give <player> <id> [amount]`** | `craftingblueprints.give` *(op)* | Spawns physical blueprint items with bounds validation and overflow drop protection. |
| **`/cb reload [scope]`** | `craftingblueprints.reload` *(op)* | Hot-reloads `all`, `blueprints`, `config`, `lang`, `images`, `exports`, `loot`, or `menus`. |
| **`/cb validate [scope]`** | `craftingblueprints.admin.validate` *(op)* | Dry-run linting across `all`, `blueprints`, or `menus`. |
| **`/cb status`** | `craftingblueprints.admin.status` *(op)* | Shows node role, plugin version & update status, database ping, schema/`config-version`, loaded blueprints/menus, and cluster status. |
| **`/cb update [check]`** | `craftingblueprints.admin.update` *(op)* | Shows missed releases, priority/security advisories, and changelog link (`check` forces a live lookup). |
| **`/cb db <subcommand>`** | `craftingblueprints.admin.db` *(op)* | Runs `status`, `history`, `validate`, `backup`, or console-only `migrate-storage`. |
| **`/cb economy reset-limits <player> [target]`** | `craftingblueprints.admin.economy.reset-limits` *(op)* | Resets per-player purchase caps and cooldowns for one blueprint, `group:<id>`, or `all`. |
| **`/cb generate <source> [flags]`** | `craftingblueprints.admin.generate` *(op)* | Scans Bukkit recipes or ItemsAdder/Nexo/Oraxen items and scaffolds YAML blueprints. |
| **`/cb preset <subcommand> [flags]`** | `craftingblueprints.admin.preset` *(op)* | Runs `list`, `apply`, `remove`, `export`, or `download` for 1-click progression packs. |
| **`/cb item list`** | `craftingblueprints.item.list` *(op)* | Opens the paginated admin blueprint catalog with filters and search. |
| **`/cb item duplicate <source> <target>`** | `craftingblueprints.item.duplicate` *(op)* | Clones an existing blueprint into an editable manual copy (`is_file_managed: false`). |
| **`/cb export [target]`** | `craftingblueprints.admin.export` *(op)* | Generates text audits (`all`, `recipes`, `groups`, `blueprints`, `summary`), full `web-export`, or public `web-export-public`. |

!!! note "RCON & Remote Console Output Guarantee"
    All CraftingBlueprints commands invoked over RCON or control-panel remote consoles mirror their formatted responses directly to the server console—including asynchronous callbacks—so command output is never silently lost after an RCON packet closes.

---

## Detailed Command Specifications

### 1. Blueprint Distribution (`/cb give`)

Awards physical blueprint items to online players. Ideal for quest rewards, donation perks, crate rewards, or administrative interventions.

```bash
# Give 1x Diamond Chestplate Blueprint to player Alex:
/cb give Alex diamond_chestplate

# Give 16x Netherite Sword Blueprints to player Steve:
/cb give Steve netherite_sword 16
```

#### Operational Safeguards & Input Sanitization:

- **Quantity Bounds**: `amount` must be between `1` and `2304` (a full 36-slot inventory of 64-item stacks). Zero, negative, non-numeric, or larger values are rejected immediately.

- **Physical Leftover Preservation (Anti-Loss Protection)**:
  When invoking `inventory.addItem(...)`, any items that cannot fit into the target player's inventory are captured in the leftovers map. The engine **never deletes overflowing items silently**; instead, all unplaced `ItemStack` instances are spawned directly at `player.location` in the world via `world.dropItem(...)` and an inventory full notice is returned.

---

### 2. Zero-Downtime Hot Reloading (`/cb reload`)

Reloads specific subsystems of the plugin in real time without requiring a server restart or the dangerous `/reload` command.

```bash
# Reload all subsystems simultaneously:
/cb reload all

# Reload only blueprint YAML files in blueprints/:
/cb reload blueprints

# Reload only config.yml and recipe book sync:
/cb reload config

# Reload translation locale files in lang/*.yml:
/cb reload lang

# Reload world chest loot tables in loot/:
/cb reload loot

# Reload declarative menu YAML files in menus/ and refresh open player menus:
/cb reload menus

# Regenerate diagnostic reports in exports/:
/cb reload exports

# Clear and re-render map graphics buffers:
/cb reload images
```

!!! warning "Never Use Bukkit `/reload`"
    Running Minecraft's global `/reload` command causes memory leaks, breaks database connection pools (HikariCP), and corrupts player sessions. Always use `/cb reload [target]` for seamless in-game configuration updates.

---

### 3. Dry-Run Configuration Linting (`/cb validate [scope]`)

Performs an in-memory compilation and dry-run syntax audit of every file inside `plugins/CraftingBlueprints/blueprints/`, `plugins/CraftingBlueprints/configs/`, and `plugins/CraftingBlueprints/menus/`.

```bash
# Dry-run validation across blueprints and menus (read-only):
/cb validate

# Validate only blueprint files or only menu files:
/cb validate blueprints
/cb validate menus
```

#### Diagnostic Report Output:
```text
[CraftingBlueprints] === DRY-RUN VALIDATION REPORT ===
[CraftingBlueprints] Scanned 14 files across blueprints/ and configs/.
[CraftingBlueprints] Valid Blueprints: 124 (96 singles, 18 packages, 10 mysteries)
[CraftingBlueprints] Fatal Syntax Errors: 0
[CraftingBlueprints] Skipped Items: 1
  - Skipped 'heavy_core_bp' in 'blueprints/1_21.yml': Material 'HEAVY_CORE' not recognized in this Minecraft version.
[CraftingBlueprints] Duplicate ID Warnings: 1
  - ID 'starter_sword' in 'blueprints/kits/beginner.yml' ignored: already defined in 'blueprints/weapons.yml' (First-Win).
[CraftingBlueprints] Visual Lint Suggestions: 1
  - File 'blueprints/armor.yml' (id: 'netherite_chestplate'): Unknown key 'roseta' under 'frame'. Did you mean 'rosette'?
[CraftingBlueprints] === END VALIDATION REPORT (Zero database modifications made) ===
```

#### Key Capabilities:

- **Zero Database Modification**: `/cb validate` executes strictly in-memory. Database records and active player caches remain untouched.
- **First-Win Collision Reporting**: Detects duplicate IDs across files and reports which file takes priority under alphabetical traversal.
- **Typo Suggestions**: Automatically suggests closest matches for misspelled frame styles, badge types, themes, actions, or rarity IDs.

---

### 4. Health Dashboard & Cluster Diagnostics (`/cb status`)

Displays comprehensive runtime telemetry, database health, memory utilization, and multi-server synchronization status.

```bash
/cb status
```

#### Health Metrics Inspected:

| Component / Metric | Status / Value | Operational Notes |
| :--- | :--- | :--- |
| **Server ID** | `9e7f4c21-b32a-49e0-811d-25a80f83ec10` | Unique node cluster instance |
| **Role** | `Master` (`cluster.is-master: true`) | Primary file watcher &amp; signal coordinator |
| **Database** | `MySQL` / `MariaDB` / `SQLite` (Ping: 4ms \| Pool: 2/10) | Active persistent storage pool & table prefix (`cb_`) |
| **Schema & Config** | `Schema V1 (Up to date)` \| `config-version: 6` | Database migration state (`Baseline`/`Up to date`/`Pending`/`Downgrade`) |
| **File Watcher** | `Active` (`blueprints/` \| 1500ms debounce) | Automatic hot-reload pipeline |
| **Cached Items** | `142 total` (138 file-managed, 4 manual) | In-memory blueprint catalog index |
| **Loaded Menus** | `10 core, 2 custom` | Active declarative menus & shop categories |
| **Storage Exporter** | `Active` (`exports/manual_blueprints.yml`) | Automated YAML synchronization |
| **Map Buffers** | `12 cached / 128 max` (192 KB RAM) | Flyweight palette LRU memory |
| **Network Nodes** | `3 online` (`Hub-01`, `Survival-01`, `Sky-01`)| Synchronized cluster workers |
| **Cluster Health** | `OK` | No split-brain master conflicts detected |

- **Database Ping Latency**: Measures live query latency (`SELECT 1`) to the central database.
- **Node Role Verification**: Confirms whether the instance is acting as an authoritative **Master** or read-only **Worker**.
- **Master Conflict Alert**: Warns if multiple servers have misconfigured `cluster.is-master: true`, preventing database split-brain desynchronization.

---

### 5. Database Diagnostics, Backups & Storage Migration (`/cb db`)

Governed by permission `craftingblueprints.admin.db` (child of `craftingblueprints.admin`, default `op`), the `/cb db` suite provides operational observability and cross-engine migration tooling:

```bash
# Inspect engine, table prefix, schema version, distributed lock, and row counts:
/cb db status

# View recent schema migration history (default: 10 entries):
/cb db history [limit]

# Validate migration checksums, schema gaps, required tables, and SQLite PRAGMA integrity:
/cb db validate

# Create an on-demand live SQLite VACUUM INTO snapshot in backups/:
/cb db backup

# Console-only: Dry-run preview of cross-engine storage migration:
cb db migrate-storage <sqlite|mysql|mariadb>

# Console-only: Execute verified cross-engine storage migration:
cb db migrate-storage <sqlite|mysql|mariadb> --confirm [--overwrite] [--no-cluster-files]
```

#### Migration Safeguards (`migrate-storage`):
- **Console-Only**: Restricted strictly to the server console for operational safety.
- **Dry-Run by Default**: Omitting `--confirm` displays source engine, target engine, configured endpoint/path, and safety checklist without writing any data.
- **Non-Empty Target Protection**: Refuses to write into a populated target database unless `--overwrite` is explicitly supplied.
- **Automatic Verification**: Flushes active caches before copying `player_data`, `items`, and `cluster_files` (unless `--no-cluster-files` is set) in paginated batches, preserves exact UTC timestamps (`created_at`, `last_update`) and `unlocked_count`, and verifies row counts and sampled content/SHA-256 parity afterward.

---

### 6. Per-Player Economy Quotas & Cooldown Reset (`/cb economy`)

Governed by permission `craftingblueprints.admin.economy.reset-limits` (child of `craftingblueprints.admin.economy` / `craftingblueprints.admin`, default `op`), clears per-player purchase limits and cooldown timestamps stored in a player's consolidated profile:

```bash
# Reset all purchase limits and cooldowns for player Alex:
/cb economy reset-limits Alex all

# Reset limits for a specific blueprint (automatically resolves shared limit_group if configured):
/cb economy reset-limits Alex arcane_anvil_blueprint

# Reset a shared quota group directly:
/cb economy reset-limits Alex group:daily_forge
```

---

### 7. In-Game Catalog & Immutability (`/cb item`)

The `/cb item` command suite provides administrative inspection and duplication tools.

```bash
# Opens the paginated administrative catalog:
/cb item list

# Duplicates a blueprint into a manual, editable copy:
/cb item duplicate netherite_chestplate custom_netherite_chestplate
```

#### File-Managed Immutability Invariant:
Blueprints defined in YAML configuration files (`blueprints/`) have their `is_file_managed` flag set to `true`.

- In `/cb item list`, file-managed blueprints display a prominent **`[⚡ File]`** badge in their lore.
- Commands that attempt to modify file-managed blueprints in-game (`/cb item edit`, `/cb item edit-name`, `/cb item edit-lore`, `/cb item delete`) are **strictly blocked**.
- To customize a file-managed blueprint, edit its YAML file directly or use `/cb item duplicate` to create an unmanaged copy.

---

## Automated Recipe Scaffolder (`/cb generate`)

Use `/cb generate` to scan registered Bukkit recipes or external custom item plugins and generate schema-valid blueprint YAML files automatically.

### Command Syntax

```bash
/cb generate <source> [flags]
```

### Supported Sources

| Source Identifier | Source Description | Content Scanned |
| :--- | :--- | :--- |
| `minecraft` | Vanilla Minecraft recipes | All craftable recipes registered in `Bukkit.recipeIterator()`. |
| `weapons` | Built-in category | Swords, axes, bows, crossbows, tridents, maces, shields, arrows. |
| `armor` | Built-in category | Helmets, chestplates, leggings, boots, horse armor, turtle shells. |
| `tools` | Built-in category | Pickaxes, shovels, hoes, fishing rods, flint and steel, shears, brushes. |
| `potions` | Built-in category | All registered potion brewing types (`potion:*`). |
| `enchantments` | Built-in category | All registered vanilla enchantments (`enchantment:*`). |
| `redstone` | Built-in category | Pistons, observers, hoppers, droppers, crafters, redstone components. |
| `food` | Built-in category | Food consumables, golden apples, suspicious stews, bread, cooked meats. |
| `building` | Built-in category | Stairs, slabs, walls, fences, bricks, terracotta, concrete. |
| `all` | Global registry | All craftable items, potions, and enchantments on the server. |
| `<namespace>:<cat>` | Scoped category | Filters a specific namespace (e.g. `minecraft:weapons` or `oraxen:armor`). |
| `itemsadder` | External plugin hook | Scans custom items and recipes registered in ItemsAdder. |
| `nexo` | External plugin hook | Scans custom items and mechanics registered in Nexo. |
| `oraxen` | External plugin hook | Scans custom items and armors registered in Oraxen. |

---

### Command Flags Reference

| Flag / Option | Argument | Default | Operational Behavior |
| :--- | :--- | :---: | :--- |
| `--mode` | `single` \| `package` | `single` | Generates individual blueprints (`singles:`) or bundled packages (`packages:`). |
| `--price-scale` | `<factor>` | `1.0` | Multiplies base economy prices (e.g. `1.5` = +50% cost). |
| `--filter` | `<regex>` | None | Filters generated IDs using a regular expression (e.g. `".*_sword$"`). |
| `--template` | `<name>` | None | Attaches a reusable template mixin from `templates/` to every entry. |
| `--out` | `<path.yml>` | Auto | Specifies destination file relative to `blueprints/` (e.g. `weapons/swords.yml`). |
| `--theme` | `<theme>` | Calibrated | Overrides map visual theme (e.g. `forge`, `royal`, `technical`). |
| `--frame` | `<frame>` | Calibrated | Overrides corner frame style (e.g. `bracket`, `rosette`, `chamfer`). |
| `--prefix` | `<id_prefix>` | None | Prepends a prefix to all generated blueprint IDs to prevent collisions. |
| `--dry-run` | Flag | `false` | Previews matching count and sample IDs without writing to disk or database. |
| `--force` | Flag | `false` | Overwrites destination file and forces First-Win precedence over collisions. |
| `--no-reload` | Flag | `false` | Prevents automatic execution of `/cb reload` after scaffolding completes. |

---

### Scaffolder Examples

#### Example 1: Scaffolding Vanilla Weapons with Price Scaling
```bash
/cb generate weapons --filter ".*_sword$" --price-scale 1.5 --out weapons/swords.yml
```
Scans all sword recipes, scales base economy purchase prices by 1.5x, formats MiniMessage display titles, assigns `forge` map visual schemes, and saves the file to `plugins/CraftingBlueprints/blueprints/weapons/swords.yml`.

#### Example 2: Scaffolding a Tools Package Bundle
```bash
/cb generate tools --mode package --template economy_tier_2 --out kits/starter_tools.yml
```
Generates a package blueprint containing up to 24 tool blueprints bundled into a single item, referencing the `economy_tier_2` template for shared pricing rules.

#### Example 3: Scaffolding Custom Items from ItemsAdder or Nexo
```bash
/cb generate itemsadder:weapons --price-scale 2.0 --out custom/ia_weapons.yml
```
Scans ItemsAdder's internal item registry via zero-dependency reflection, preserves custom item model data (`custom_model_data`), registers the `ia:` item namespace, and writes schema-valid YAML blueprints.

```yaml
# yaml-language-server: $schema=../blueprint.schema.json
# Generated by CraftingBlueprints Auto-Scaffolder
singles:
  ia_ruby_sword:
    blueprint: "ia:ruby_sword"
    name: "<gradient:#FF0055:#FFAA00><bold>Ruby Sword Blueprint</bold></gradient>"
    permanent: true
    price: 3000.0
    sell_price: 750.0
    item:
      material: DIAMOND_SWORD
      custom_model_data: 10042
      glowing: false
```

!!! important "Automatic Schema Header Injection"
    Every file generated by `/cb generate` automatically includes the `# yaml-language-server: $schema=...` directive at line 1, providing immediate IntelliSense, auto-completion, and inline documentation in Visual Studio Code and IntelliJ IDEA.

---

## Update Checker & Security Advisories (`/cb update`)

CraftingBlueprints periodically checks [`releases.json`](../releases.json) to detect newer versions and highlight release priorities (`NORMAL`, `RECOMMENDED`, or `CRITICAL` for security/CVE fixes). If your server is multiple versions behind and any skipped version was marked `CRITICAL`, the alert escalates to `CRITICAL` automatically.

```bash
# View cached update status, missed release highlights, and changelog link:
/cb update

# Force a live check (rate-limited to once every 10 seconds):
/cb update check
```

Configure update checks and admin join notifications in `config.yml`:

```yaml
updates:
  version-check:
    enabled: true
    notify-admins-on-join: true
    min-join-notify-priority: "NORMAL" # NORMAL, RECOMMENDED, or CRITICAL
    check-interval-hours: 6            # 0 = check on startup only
```

| Key | Default | Description |
| :--- | :---: | :--- |
| `enabled` | `true` | Enables automatic startup and periodic checks (`/cb update check` still works on demand when `false`). |
| `notify-admins-on-join` | `true` | Sends a priority-styled banner in chat when a player with `craftingblueprints.admin.notifications` joins. |
| `min-join-notify-priority` | `"NORMAL"` | Minimum priority required for join banners (`"NORMAL"`, `"RECOMMENDED"`, or `"CRITICAL"`). |
| `check-interval-hours` | `6` | Background refresh interval in hours (`0` disables periodic checks). |

---

## Related References

- [Changelog](../changelog.md) — Release notes and security advisories.

- [Player Command Guide](player-commands.md) — Comprehensive guide to player-facing commands.
- [LuckPerms Guide & OP Isolation](luckperms-permissions.md) — Production permission tiers and administrator nodes.
- [World Loot & Chest Injection](world-loot-tables.md) — Intercepting chest loot and trial chambers.
- [Diagnostics & Recipe Exports](diagnostics-and-exports.md) — Automated audit files and system reports in `exports/`.
- [Static Web Catalog (`/cb export web`)](web-catalog-export.md) — Self-contained interactive web catalog, 2D price map, and economy auditor.
