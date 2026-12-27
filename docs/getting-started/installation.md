# Installation & System Requirements

This guide provides the system prerequisites, compatibility specifications, directory layout, and a clean installation workflow for deploying **CraftingBlueprints** on your Minecraft server or multi-server network.

---

## System Requirements & Compatibility Matrix

CraftingBlueprints requires Paper or Purpur. A single `.jar` automatically detects the server version at startup and enables the features supported on that Minecraft release:

| Component | Supported Version / Specification | Technical Notes |
| :--- | :--- | :--- |
| **Server Engine** | **Paper**, **Purpur** (`1.18.2–1.19.x`, `1.20.0–1.20.4`, `1.20.5+` / `1.21.x`, and Minecraft `26.x`) | Paper or Purpur is required; Spigot and CraftBukkit are not supported.<br>• **`1.18.2–1.19.x`**: 2-slot Smithing Table support.<br>• **`1.20.0–1.20.4`**: 3-slot Smithing Table support.<br>• **`1.20.5+` / `1.21.x` & `26.x`**: Full Data Components, 1.21 Crafter block interception, and modern features. |
| **Java Runtime (JVM)** | **Java 17+** (**Java 21 recommended** for `1.20.5+`; **Java 25+** for Paper `26.x`) | Minecraft `1.18.2–1.20.4` requires Java 17+. Minecraft `1.20.5+` and `1.21.x` require Java 21+. Paper `26.x` runs on Java 25+. |
| **Storage Engine** | **SQLite** (Embedded), **MySQL 8.0+**, or **MariaDB 10.5+** | Standalone servers run out of the box on embedded SQLite (`database.type: sqlite`) with WAL concurrency and **automatically run as Master**. Multi-server networks use shared MySQL (`database.type: mysql`) or MariaDB (`database.type: mariadb`), where `cluster.is-master` defaults fail-closed to `false`. |
| **Network Proxies** | Velocity, BungeeCord, Waterfall | Supports multi-server networks with heartbeat cache synchronization and database-backed cluster file mirroring (`cluster.file-sync.enabled`). |

### Optional Integrations (Soft-Dependencies)

CraftingBlueprints runs standalone and integrates with the following optional plugins when installed:

* **Economy**: **[Vault](https://www.spigotmc.org/resources/vault.34315/)** (+ Economy Provider such as EssentialsX), **PlayerPoints**, and **CoinsEngine** for multi-currency blueprint buying and selling (`/cb buy`, `/cb sell`, `/cb shop`).
* **Permissions**: **[LuckPerms](https://luckperms.net/)** (recommended) for hierarchical recipe progression groups (`craftingblueprints.group.<id>`).
* **Placeholders**: **[PlaceholderAPI](https://www.spigotmc.org/resources/placeholderapi.6245/)** for remaining blueprint uses, active unlock counts, rarities, and expiration timers in scoreboards, tablists, and chat.
* **Custom Items & Mobs**: **ItemsAdder**, **Nexo**, **Oraxen**, **MMOItems**, **EcoItems**, and **MythicMobs**.
* **Claims & Teams**: **WorldGuard**, **GriefPrevention**, **Lands**, **Parties**, **BetterTeams**, **SuperiorSkyblock2**, **BentoBox**, and vanilla Scoreboard teams.

!!! note "Single Multi-Version JAR"
    You do not need to download version-specific JAR files. CraftingBlueprints automatically enables version-appropriate features (such as 2-slot vs. 3-slot Smithing Tables, 1.20.5+ Data Components, and 1.21 redstone Crafter interception) based on the running Paper/Purpur version.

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
[CraftingBlueprints] Enabling CraftingBlueprints v1.0.0...
[CraftingBlueprints] Detected Server Engine: Paper 1.21.1
[CraftingBlueprints] SQLite database connection established: plugins/CraftingBlueprints/craftingblueprints.db
[CraftingBlueprints] Loaded 3 blueprint groups: default (142 recipes), vip (157 recipes), pro (210 recipes).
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
│   ├── en_us.yml               # English locale (canonical default)
│   └── es_es.yml               # Spanish locale (1:1 key parity)
├── loot/                       # World chest loot tables and natural injection rules (+ AGENTS.md)
│   └── loot.yml                # Default world loot configuration and reusable pools
├── blueprints/                 # Active declarative YAML blueprint definition files (+ AGENTS.md)
│   ├── blueprint.schema.json   # Local copy for relative YAML schema referencing
│   └── example_blueprints.yml  # Reference definitions (ignored at runtime until copied or renamed)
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
* **`config.yml`**: The central configuration file (`config-version: 1`). Defines auto-update and version-check controls (`updates.*`), general settings (`general.locale: "en_us"`, `general.debug`), OP isolation (`permissions.op-bypass`), blueprint item protections (`items.*`, where `items.ownership.enabled` defaults to `false` so per-blueprint `ownership: true` overrides control binding), security guardrails (`security.*`), database credentials (`database.*`), cluster sync (`cluster.*`), recipe restrictions (`restrictions.*`), groups (`groups:`), rarities (`rarities:`), workstations (`stations.*`), and telemetry opt-out (`metrics.enabled`).
* **`lang/`**: The localization directory. Stores MiniMessage translation files (`lang/en_us.yml`, `lang/es_es.yml`, or custom community locales). Messages resolve per-player using the player's client locale with automatic language-prefix fallback (`en_*` -> `en_us`, `es_*` -> `es_es`), falling back to `general.locale` (`"en_us"`) in `config.yml`.
* **`loot/`**: The world loot generation directory. Houses default (`loot.yml`) and modular chest injection tables. Discovers and merges all `.yml` files in this directory (skipping example filenames) to inject blueprints into dungeon chests, trial chambers, and archaeology sites.
* **`blueprints/`**: The directory scanned by the declarative blueprint loader. Place all `.yml` files defining single blueprints (`singles:`), packages (`packages:`), and mystery scrolls (`mysteries:`) here. Files can be organized into arbitrary subfolders (e.g. `blueprints/weapons/`, `blueprints/armor/`). Reference files matching `example_*`, `example-*`, `*.example.yml`, or `*.example.yaml` (including the bundled `example_blueprints.yml`) are skipped at runtime until copied or renamed.
* **`menus/`**: Houses the auto-regenerated default menu reference files (`menus/defaults/`) and `menu.schema.json`. In **CraftingBlueprints Extended**, administrators can place local overrides (`menus/*.yml`), custom shop category cards (`menus/shop_categories.yml`), and custom hubs (`menus/custom/*.yml`) here; on the free Base Edition, built-in menus run automatically from the bundled defaults.
* **`configs/`**: Modular configuration directory. Any YAML file placed in this folder containing a `groups:`, `restrictions:`, or `rarities:` section is parsed and merged into server memory without modifying `config.yml`.
* **`presets/`**: Inactive preset pack repository. Downloaded or custom `.zip` and folder preset archives reside here safely without affecting the live server until applied via `/cb preset apply`.
* **`exports/`**: Non-destructive diagnostic output folder. Contains automated text audits of server recipes, permission group resolutions, and rolling backups of in-game manual blueprints.
* **`backups/`**: Automatic safety snapshots created prior to config upgrades (`backups/config/`), language file reconciliations (`backups/lang/`), YAML auto-fixes (`backups/blueprints/`), and SQLite schema migrations or `/cb db backup`.

---

## Automatic Configuration, Language & Version Updates

When upgrading CraftingBlueprints to a newer release, the plugin automatically reconciles `config.yml` and `lang/*.yml` without overwriting your customized settings or permission groups, and checks for new releases or security advisories:

```yaml
# plugins/CraftingBlueprints/config.yml
config-version: 1
updates:
  auto-update-config: true           # Add new config keys & comments automatically on upgrade
  auto-update-lang: true             # Add missing translation keys to lang/*.yml automatically
  max-backups: 10                    # Retained safety snapshots per file under backups/
  version-check:
    enabled: true                    # Check https://cb.xztotal.com/releases.json for new releases
    notify-admins-on-join: true      # Notify admins with craftingblueprints.admin.notifications on join
    min-join-notify-priority: "NORMAL"  # Minimum priority for join alerts: NORMAL, RECOMMENDED, or CRITICAL
    check-interval-hours: 6          # Periodic background refresh interval (0 = startup only)
general:
  debug: false
  locale: "en_us"                    # Default server/console fallback language
```

* **Comment-Preserving Merge**: Newly introduced options are inserted in canonical order together with their explanatory comments while preserving your existing values, custom `groups:`, custom `rarities:`, and intentionally empty lists.
* **Safety Backups & Atomic Writes**: Before modifying `config.yml` or `lang/*.yml`, a timestamped snapshot is saved to `backups/config/` or `backups/lang/` (retaining the latest `updates.max-backups` per file) and updated atomically via temp-file swap.
* **Opt-Out**: Set `updates.auto-update-config: false` or `updates.auto-update-lang: false` if you prefer to manage files strictly manually (for example, under external GitOps pipelines).
* **Built-In Update Checker**: When `updates.version-check.enabled: true`, CraftingBlueprints checks `https://cb.xztotal.com/releases.json` on startup and periodically every `check-interval-hours` hours. Administrators with `craftingblueprints.admin.notifications` receive join alerts for releases at or above `min-join-notify-priority` (`NORMAL`, `RECOMMENDED`, or `CRITICAL`). Run `/cb update` to view cached release status or `/cb update check` to trigger a live check.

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

* **Server Version & Update Status**: Confirms the detected Paper/Purpur version, active version feature tier (`1.18.2–1.19.x`, `1.20.0–1.20.4`, or `1.20.5+` / `1.21.x` / `26.x`), and current plugin release status.
* **Storage Backend & Schema**: Confirms connection health (`SQLite`, `MySQL`, or `MariaDB`), active table prefix, schema version status (`Baseline` / `Up to date` / `Pending`), loaded `config-version`, connection pool statistics, and round-trip query latency.
* **Blueprint Metrics**: Reports total loaded blueprints across `singles`, `packages`, and `mysteries`.
* **Network Node Role**: Standalone SQLite always operates as **Master**. On MySQL/MariaDB, displays whether the server operates as a **Master Node** (`cluster.is-master: true`) or a **Worker Node** (`cluster.is-master: false`).
* **Group & Restriction Counts**: Summarizes loaded permission groups and active recipe restriction patterns.

### 2. Test Configuration Reload (`/cb reload`)
Test the plugin's hot-reload pipeline (requires `craftingblueprints.admin.reload`):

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
