# Installation & System Requirements

This guide provides the system prerequisites, compatibility specifications, directory layout, and a clean installation workflow for deploying **CraftingBlueprints** on your Minecraft server or multi-server network.

---

## System Requirements & Compatibility Matrix

CraftingBlueprints requires Paper or Purpur (1.18.2–1.21.x, 26.x+). A single `.jar` automatically detects the server version at startup and enables the appropriate features:

| Component | Supported Version / Specification | Technical Notes |
| :--- | :--- | :--- |
| **Server Engine** | **Paper**, **Purpur** (`1.18.2` – `1.21.x`, `26.x+`) | Modern Paper forks are required. Legacy Spigot and CraftBukkit are not supported due to missing Adventure, PersistentDataContainer (PDC), and event lifecycle APIs. Forward-compatible with Minecraft 26.x releases. |
| **Java Runtime (JVM)** | **Java 17**, **Java 21**, or **Java 25+** | Minecraft 1.18.2–1.20.4 requires Java 17+. Minecraft 1.20.5+ and 1.21+ require Java 21+. Paper 26.x runs on Java 25+. The plugin is compiled with a Java 17 bytecode release target, executing natively and forward-compatibly across Java 17, 21, and 25+. |
| **Storage Engine** | **SQLite** (Embedded), **MySQL 8.0+**, or **MariaDB 10.5+** | Single servers run out-of-the-box on embedded SQLite with WAL (Write-Ahead Logging) concurrency. Multi-server networks connect to a shared MySQL (`database.type: mysql`) or native MariaDB (`database.type: mariadb`) database with HikariCP connection pooling. |
| **Network Proxies** | Velocity, BungeeCord, Waterfall | Full support for multi-server networks with instant heartbeat cache synchronization and database-backed cluster file mirroring. |

### Optional Integrations

CraftingBlueprints works standalone and also integrates with:

* **[Vault](https://www.spigotmc.org/resources/vault.34315/)** + Economy Provider (EssentialsX, etc.): Enables buying and selling physical blueprints via `/cb buy` and `/cb sell`.
* **[LuckPerms](https://luckperms.net/)**: Recommended permissions manager for hierarchical recipe progression groups (`craftingblueprints.group.<id>`).
* **[PlaceholderAPI](https://www.spigotmc.org/resources/placeholderapi.6245/)**: Exposes remaining blueprint uses, active unlock counts, rarities, and expiration timers for scoreboards, tablists, and custom chat formats.
* **Custom Item Plugins**: Out-of-the-box support for custom gear and textures from **ItemsAdder**, **Nexo**, **Oraxen**, **MMOItems**, and **EcoItems**.
* **Claim & Team Plugins**: Reflection-isolated support for **WorldGuard**, **GriefPrevention**, **Lands**, **SuperiorSkyblock2**, **BentoBox**, **Parties**, **BetterTeams**, and vanilla Scoreboard teams.

!!! note "Dynamic Version Adapters"
    You do not need to download version-specific JAR files. CraftingBlueprints automatically binds modern Paper capabilities (such as Minecraft 1.21 redstone Crafter block interception, 3-slot Smithing Tables, and Adventure component titles) on compatible versions, while maintaining clean backward compatibility on earlier Paper releases.

---

## Clean 3-Step Installation Flow

Follow this 3-step installation procedure to deploy CraftingBlueprints cleanly on your server:

### Step 1: Place the JAR in `plugins/`
Download the official `CraftingBlueprints-x.x.x.jar` and place it directly into your server's `plugins/` directory:

```text
your-server/
└── plugins/
    └── CraftingBlueprints-x.x.x.jar
```

### Step 2: Start the Server
Start your server executable. During initial boot, CraftingBlueprints automatically generates the primary configuration files, directory hierarchy, and default blueprint templates.

!!! warning "Never Use `/reload` During Installation"
    Do not use the Bukkit `/reload` or `/reload confirm` command when installing or upgrading plugins. Doing so can cause memory leaks, corrupt database connection pools, and break event listeners. Always perform a clean server reboot or use the dedicated `/cb reload` command for plugin configuration updates.

### Step 3: Verify the Console Startup Banner
Review your server console log to verify that CraftingBlueprints initialized successfully. You should see a clean startup banner similar to:

```text
[CraftingBlueprints] Enabling CraftingBlueprints v2.0.0...
[CraftingBlueprints] Detected Server Engine: Paper 1.21.1 (Adapter: Adapter_v1_21_R1)
[CraftingBlueprints] SQLite database connection established: plugins/CraftingBlueprints/crafting_blueprints.db
[CraftingBlueprints] Loaded 3 blueprint groups: default (142 recipes), vip (157 recipes), pro (210 recipes).
[CraftingBlueprints] Successfully registered 42 blueprints from YAML files.
[CraftingBlueprints] CraftingBlueprints enabled successfully.
```

---

## First-Run Directory Anatomy

Upon first launch, CraftingBlueprints provisions an organized directory structure under `plugins/CraftingBlueprints/`:

```text
plugins/CraftingBlueprints/
├── AGENTS.md                   # Auto-generated AI assistant guide (file-management.generate-ai-guides: true)
├── config.yml                  # Primary server configuration (database, restrictions, workstations)
├── blueprint.schema.json       # JSON Schema definition for real-time IDE autocompletion
├── lang/                       # Localized MiniMessage language files (+ AGENTS.md)
│   ├── en_us.yml               # English locale (1:1 key parity)
│   └── es_es.yml               # Spanish locale (canonical default)
├── loot/                       # World chest loot tables and natural injection rules (+ AGENTS.md)
│   └── loot.yml                # Default world loot configuration and reusable pools
├── blueprints/                 # Active declarative YAML blueprint definition files (+ AGENTS.md)
│   ├── blueprint.schema.json   # Local copy for relative YAML schema referencing
│   └── example_blueprints.yml  # Reference definitions with detailed syntax comments
├── menus/                      # Declarative menu definitions & schema (+ AGENTS.md; overrides: Extended)
│   ├── menu.schema.json        # JSON Schema for menu YAML IntelliSense
│   ├── defaults/               # Always-regenerated bundled default menus (read-only reference)
│   ├── presets/                # Optional preset menu themes deployed by /cb preset apply
│   └── custom/                 # Custom admin-authored hubs and menus (Extended Edition)
├── configs/                    # Modular configuration overrides (+ AGENTS.md: groups, restrictions, rarities)
│   └── presets/                # Modular configs deployed by 1-Click Presets
├── presets/                    # Inactive repository for preset packs, folders, and .zip archives
├── exports/                    # Automated diagnostic exports, static web catalog, and manual backups
│   ├── manual_blueprints.yml   # Blueprints created via in-game commands
│   ├── minecraft_recipes.txt   # Runtime dump of all Bukkit recipes detected on server
│   ├── groups_recipes.txt      # Diagnostic audit of group inheritance and recipe matching
│   ├── system_summary.txt      # System metrics, database status, and active rule counts
│   ├── web-export/             # Full admin static web catalog (/cb export web-export)
│   └── web-export-public/      # Public player static web catalog (/cb export web-export-public)
├── backups/                    # Automatic safety snapshots (config, lang, blueprints, SQLite pre-migration)
├── images/                     # Custom visual assets for map drafting (Extended Edition)
└── craftingblueprints.db       # SQLite database file (when database.type: sqlite)
```

### Directory Roles & Functions

* **`AGENTS.md` (Root & Subfolders)**: Automatically generated English instruction guides (`file-management.generate-ai-guides: true`) placed in the plugin root and in `blueprints/`, `menus/`, `loot/`, `configs/`, and `lang/` so AI coding assistants understand exact schemas, naming conventions, and best practices. Set `file-management.generate-ai-guides: false` in `config.yml` to disable or manage custom guides manually.
* **`config.yml`**: The central configuration file (`config-version: 6`). Defines auto-update controls (`updates.*`), general settings (`general.locale`, `general.debug`), OP isolation (`permissions.op-bypass`), blueprint item protections (`items.*`), security guardrails (`security.*`), database credentials (`database.*`), cluster sync (`cluster.*`), recipe restrictions (`restrictions.*`), groups (`groups:`), rarities (`rarities:`), workstations (`stations.*`), and telemetry opt-out (`metrics.enabled`).
* **`lang/`**: The localization directory. Stores all MiniMessage translation files (`en_us.yml`, `es_es.yml`, or custom community locales). The engine dynamically scans this directory and resolves messages per-player based on client locale with fallback to `general.locale` in `config.yml`.
* **`loot/`**: The world loot generation directory. Houses default (`loot.yml`) and modular chest injection tables. Discovers and merges all `.yml` files in this directory to inject blueprints into dungeon chests, trial chambers, and archaeology sites.
* **`blueprints/`**: The directory scanned by the declarative blueprint loader. Place all `.yml` files defining single blueprints (`singles:`), packages (`packages:`), and mystery scrolls (`mysteries:`) here. Files can be organized into arbitrary subfolders (e.g. `blueprints/weapons/`, `blueprints/armor/`).
* **`menus/`**: Houses the auto-regenerated default menu reference files (`menus/defaults/`) and `menu.schema.json`. In **CraftingBlueprints Extended**, administrators can place local overrides (`menus/*.yml`), custom shop category cards (`menus/shop_categories.yml`), and custom hubs (`menus/custom/*.yml`) here; on the free Base Edition, built-in menus run automatically from the bundled defaults.
* **`configs/`**: Modular configuration directory. Any YAML file placed in this folder containing a `groups:`, `restrictions:`, or `rarities:` section is parsed and merged into server memory without modifying `config.yml`.
* **`presets/`**: Inactive preset pack repository. Downloaded or custom `.zip` and folder preset archives reside here safely without affecting the live server until applied via `/cb preset apply`.
* **`exports/`**: Non-destructive diagnostic output folder. Contains automated text audits of server recipes, permission group resolutions, and rolling backups of in-game manual blueprints.
* **`backups/`**: Automatic safety snapshots created prior to config upgrades (`backups/config/`), language file reconciliations (`backups/lang/`), YAML auto-fixes (`backups/blueprints/`), and SQLite schema migrations or `/cb db backup`.

---

## Automatic Configuration & Language Updates

When upgrading CraftingBlueprints to a newer release, the plugin automatically reconciles `config.yml` and `lang/*.yml` without overwriting your customized settings or permission groups:

```yaml
# plugins/CraftingBlueprints/config.yml
config-version: 6
updates:
  auto-update-config: true   # Add new config keys & comments automatically on upgrade
  auto-update-lang: true     # Add missing translation keys to lang/*.yml automatically
  max-backups: 10            # Retained safety snapshots per file under backups/
general:
  debug: false
  locale: "es_es"            # Default server/console fallback language
```

* **Comment-Preserving Merge**: Newly introduced options are inserted in canonical order together with their explanatory comments while preserving your existing values, custom `groups:`, custom `rarities:`, and intentionally empty lists.
* **Legacy Key Migration**: Deprecated configuration keys from v4/v5 releases (such as flat `database-*`, `cluster-file-sync`, `op-bypass`, `item-ownership`, and `integrations.worldguard`) are automatically migrated to their v6 canonical paths on startup or `/cb reload`.
* **Safety Backups & Atomic Writes**: Before modifying `config.yml` or `lang/*.yml`, a timestamped snapshot is saved to `backups/config/` or `backups/lang/` (retaining the latest `updates.max-backups` per file) and updated atomically via temp-file swap.
* **Opt-Out**: Set `updates.auto-update-config: false` or `updates.auto-update-lang: false` if you prefer to manage files strictly manually (for example, under external GitOps pipelines).

---

## Anonymous Telemetry (bStats)

CraftingBlueprints collects anonymous, aggregated usage statistics via **[bStats](https://bstats.org/plugin/bukkit/CraftingBlueprints/35707)** (such as server software, Minecraft/Java version, active storage engine, and enabled features). **Zero personally identifiable information (PII)**—no player names, UUIDs, IP addresses, or blueprint YAML contents—is ever transmitted.

To opt out for CraftingBlueprints specifically, set `metrics.enabled: false` in `config.yml` (or disable globally in `plugins/bStats/config.yml`) and restart your server:

```yaml
metrics:
  enabled: false
```

---

## Post-Install Health Verification

After the server boots, verify system health using built-in administrative diagnostic commands.

### 1. Inspect System Status (`/cb status`)
Execute the status command from your server console or as an operator:

```text
/cb status
```

This diagnostic report provides real-time verification of all core subsystems:

* **Engine & Version Adapter**: Confirms the active Paper version and corresponding capability adapter (`Adapter_v1_21_R1`, `Adapter_v1_20_R3`, or `Adapter_v1_18_R2`).
* **Storage Backend & Schema**: Confirms connection health (`SQLite`, `MySQL`, or `MariaDB`), active table prefix, schema version status (`Baseline` / `Up to date` / `Pending`), loaded `config-version`, connection pool statistics, and round-trip query latency.
* **Blueprint Metrics**: Reports total loaded blueprints across `singles`, `packages`, and `mysteries`.
* **Network Node Role**: Displays whether the server operates as a **Master Node** (`cluster.is-master: true`) or a **Worker Node** (`cluster.is-master: false`).
* **Group & Restriction Counts**: Summarizes loaded permission groups and active recipe restriction patterns.

### 2. Test Configuration Reload (`/cb reload`)
Test the plugin's hot-reload pipeline:

```text
/cb reload
```

This verifies that the configuration loader, group inheritance engine, and restriction parser execute cleanly without errors or console warnings.

---

## Next Steps

Now that CraftingBlueprints is installed and running:

* **Fast-Track Onboarding**: Deploy balanced, production-ready recipe suites in 30 seconds using [1-Click Presets](presets-quickstart.md).
* **Hands-On Quickstart**: Author, grant, and craft your very first custom blueprint in under 3 minutes with our [First Blueprint Tutorial](first-blueprint.md).
* **Learn Progression Gating**: Understand how to gate endgame equipment using the [Recipe Restriction Engine](../progression/recipe-restrictions.md).
