# Fast-Track Onboarding: 1-Click Presets (`/cb preset`)

Use `/cb preset` to deploy ready-to-play blueprint packs (restrictions, permission groups, blueprints, and world loot tables) in one command without editing `config.yml`.

---

## How Presets Work

1. **Ready to Play**: Deploy a complete progression pack with pre-configured prices, durabilities, and permission tiers.
2. **Inactive Staging**: Packs placed in `presets/` stay inactive until applied with `--confirm`.
3. **Zero `config.yml` Mutation**: Presets write modular files into `blueprints/presets/`, `configs/presets/`, `images/presets/`, `loot/presets/`, and `menus/presets/`, leaving `config.yml` untouched.
4. **Clean Removal**: Run `/cb preset remove <id>` to uninstall an active preset and remove all of its files and loaded rules.

!!! note "Master Node Requirement"
    Standalone SQLite servers automatically run as Master. On multi-server networks using MySQL/MariaDB synchronization, mutating preset commands (`/cb preset apply`, `/cb preset remove`, `/cb preset export`, and `/cb preset download`) must be executed on the designated **Master Node** (`cluster.is-master: true`). Worker nodes (`cluster.is-master: false`) reject these commands to prevent database desynchronization.

!!! warning "Community Preset Command Guard (`security.allow-preset-commands`)"
    For security, third-party/community presets containing `unlock_effects.commands` or custom menu `[console_command]` actions are stripped by default. To deploy a trusted community preset that executes console commands, you must explicitly enable `security.allow-preset-commands: true` in `config.yml` **and** pass `--allow-commands` to `/cb preset apply`.

---

## Built-In Modality Presets Catalog

CraftingBlueprints ships with **5** ready-to-use presets accessible via `/cb preset list`:

| Preset ID | Contents | Progression Style |
| :--- | :--- | :--- |
| `survival_master` | **450 blueprints** across multi-file gear, architecture, redstone, stations, alchemy, all 40 enchantments, packages, mysteries, and 5 loot tables | **Complete Survival Suite**: Vanilla basics & woods stay free; exotic woods, iron/diamond/netherite gear, redstone, stations, potions, and enchantments scale across 6 map themes (`steel` → `verdigris` → `technical` → `amethyst` → `royal` → `rainbow_astral`). Includes loot-only `FALLBACK_SELL_PRICE` world mysteries and `ALLOW` shop mysteries. ([Live Admin Catalog Demo :material-open-in-new:](../demo/web-export/index.html){ target="_blank" rel="noopener" }) |
| `hardcore_smp` | **42 blueprints** (`36` singles, `4` packages, `2` mysteries, `4` templates) | **Hardcore SMP Survival**: Wood, stone, and leather stay free; `default` unlocks iron gear, `veteran` unlocks utility tools; Diamond, Netherite, Mending, and combat potions require blueprints. |
| `rpg_tiers` | **34 blueprints** (`28` singles, `4` packages, `2` mysteries, `5` templates) | **RPG Tiers (T1–T5)**: Basic tools in `default`, intermediate armor in `warrior`, and rare artifacts, enchanted weapons, and alchemy scrolls gated behind tiered blueprints. |
| `skyblock_coop` | **28 blueprints** (`22` singles, `4` packages, `2` mysteries, `4` templates) | **Skyblock Co-op**: Island basics, farming, and basic redstone stay free; Diamond/Netherite tools, Beacons, Shulker Boxes, and advanced redstone require team-unlocked blueprints. |
| `prison_ranks` | **26 blueprints** (`22` singles, `2` packages, `2` mysteries, `4` templates) | **OP Prison Ranks**: Rank progression (`default` → `rank_b` → `rank_c` → `rank_prestigious`) gating high-tier pickaxes, Fortune tools, Beacons, and mining schematics. |

!!! note "Built-In Loot Packs & Multi-Version Compatibility"
    All built-in presets ship balanced default world loot tables under `loot/` (deployed automatically to `loot/presets/<id>/` unless `--skip-loot` is passed). Targets from newer Minecraft versions (e.g., 1.19–1.21+ items in `survival_master`) are gracefully skipped on older Paper servers with zero errors.

---

## CLI Command Workflow

The `/cb preset` command suite uses the parent permission `craftingblueprints.admin.preset` with granular child permissions for each action:

| Command | Granular Permission | Purpose |
| :--- | :--- | :--- |
| `/cb preset list` | `craftingblueprints.admin.preset.list` | Lists built-in presets and local packs in `presets/`. |
| `/cb preset apply <id> [flags]` | `craftingblueprints.admin.preset.apply` | Previews (`--dry-run`) or deploys (`--confirm`) a preset. |
| `/cb preset remove <id>` | `craftingblueprints.admin.preset.remove` | Uninstalls an active preset and removes its files and rules. |
| `/cb preset export <source> [flags]` | `craftingblueprints.admin.preset.export` | Packages blueprints and optional configs/assets into `presets/`. |
| `/cb preset download <https_url> [flags]` | `craftingblueprints.admin.preset.download` | Downloads and validates a `.zip` or `.yml` preset into `presets/`. |

### 1. Discover Available Presets (`/cb preset list`)
Inspect all built-in modality presets and local packages in your `presets/` folder:

```text
/cb preset list
```

The output displays preset identifiers, author tags, template counts, and blueprint breakdowns.

### 2. Preview Deployment with `--dry-run`
Before modifying any files, execute a dry-run to preview the impact of the preset:

```text
/cb preset apply hardcore_smp --dry-run
```

The dry-run simulates the installation and reports:

* Number of blueprint files and definitions created.
* Number of templates loaded.
* Groups and recipe restrictions scheduled for registration.
* Any ID collisions or file overwrites that would occur.
* **Guarantee**: `--dry-run` makes zero changes to your files or database.

### 3. Deploy Production Preset (`--confirm`)
When you are satisfied with the dry-run output, apply the preset with the `--confirm` flag:

```text
/cb preset apply hardcore_smp --confirm
```

The engine deploys blueprint definitions to `blueprints/presets/hardcore_smp/`, writes modular configurations to `configs/presets/hardcore_smp/`, deploys world loot tables to `loot/presets/hardcore_smp/`, reloads runtime caches, and broadcasts synchronization signals across your network.

---

## Customizing Deployment with Modifier Flags

You can customize pricing, usage counts, and file naming during deployment using modifier flags:

| Flag | Parameter Format | Operational Behavior |
| :--- | :--- | :--- |
| `--dry-run` | *(None)* | Previews the deployment without writing files or modifying database state. |
| `--confirm` | *(None)* | Executes the deployment and commits files to disk and storage. |
| `--price-scale <factor>` | `1.25`, `1.5`, `0.5` | Multiplies base economy prices (and proportional sell prices) recursively across all blueprints in the preset (e.g., `1.25` = +25%, `0.85` = −15%). |
| `--sell-ratio <0..1>` | `0.25`, `0.50` | Sets `sell_price` as a fixed ratio of the purchase price (e.g. `0.25` = 25% of buy price). |
| `--uses-scale <factor>` | `2.0`, `0.5` | Scales finite craft uses on limited-use blueprints (e.g., doubling a 5-use scroll to 10 uses). |
| `--time-scale <factor>` | `2.0`, `0.5` | Scales temporal expiration durations (e.g., doubling a `24h` temporary blueprint to `48h`). |
| `--theme <theme>` | `steel`, `royal`, etc. | Overrides the visual map theme on declared `map:` blocks in the preset. |
| `--frame <frame>` | `bracket`, `rosette`, etc. | Overrides the visual map frame on declared `map:` blocks in the preset. |
| `--out <relative_path>` | `custom/pack.yml` | Customizes the output path within `blueprints/`. |
| `--filter <regex>` | `diamond_.*`, `.*sword` | Selectively deploys only blueprints matching the regex while preserving required parent templates, package/mystery dependencies, and pruning excluded blueprint references from preset loot files. |
| `--prefix <name>` | `smp_`, `season2_` | Prefixes all blueprint IDs, template references, loot pool IDs, and folder paths with `<name>` to prevent ID collisions (preserving `-` separator on kebab-case presets). |
| `--skip-config` | *(None)* | Deploys blueprint item definitions while skipping modular `configs/` files (`groups.yml`, `restrictions.yml`, `rarities.yml`). |
| `--skip-loot` | *(None)* | Deploys blueprint definitions while skipping modular world loot tables in `loot/`. |
| `--skip-menus` | *(None)* | Deploys blueprint definitions while skipping optional preset menu themes in `menus/`. |
| `--allow-commands` | *(None)* | Permits deploying `unlock_effects.commands` and menu `[console_command]` actions from third-party presets when `security.allow-preset-commands: true` is also enabled in `config.yml`. |
| `--force` | *(None)* | Overwrites target files if they already exist on disk. |

### Example: Scaled Deployment
To deploy `rpg_tiers` with 50% higher economy prices, double craft uses, and a custom folder prefix:

```text
/cb preset apply rpg_tiers --confirm --price-scale 1.5 --uses-scale 2.0 --prefix season1_
```

---

## The Zero `config.yml` Mutation Guarantee

A core design principle of CraftingBlueprints is **clean configuration isolation**:

```text
plugins/CraftingBlueprints/
├── config.yml                         # 100% UNTOUCHED (Server global settings)
├── blueprints/
│   └── presets/
│       └── hardcore_smp/              # Deployed blueprint files
│           ├── templates.yml
│           ├── weapons.yml
│           └── armor.yml
├── configs/
│   └── presets/
│       └── hardcore_smp/              # Modular configuration files
│           ├── groups.yml             # Modality permission groups
│           ├── restrictions.yml       # Modality restricted-items
│           └── rarities.yml           # Optional preset rarity overrides
├── loot/
│   └── presets/
│       └── hardcore_smp/              # Modular world chest & mob loot tables
│           └── loot.yml
└── menus/
    └── presets/
        └── hardcore_smp/              # Optional preset menu themes (Extended Edition; Priority 10)
            └── ...
```

When a preset is applied:

1. Blueprint files are written to `blueprints/presets/<id>/`.
2. Permission groups, recipe restrictions, and rarities are written to `configs/presets/<id>/`.
3. World loot tables are written to `loot/presets/<id>/` (unless `--skip-loot` is passed), and optional preset menu files are written to `menus/presets/<id>/` (unless `--skip-menus` is passed).
4. The engine merges `config.yml` with the modular files in `configs/presets/<id>/` in memory, deduplicating identical entries.
5. **`config.yml` is never modified or rewritten.** Your existing comments, custom settings, and formatting remain 100% preserved.

!!! tip "Exporting Shareable Presets (`/cb preset export`)"
    When packaging your own presets with `/cb preset export <source>`, you can bundle modular configs, custom images, world loot tables, and custom menus using `--include-config`, `--include-images`, `--include-loot`, and `--include-menus`.

---

## Clean Uninstallation (`/cb preset remove`)

If you want to remove an applied preset, CraftingBlueprints provides a complete, zero-leftover uninstallation command:

```text
/cb preset remove hardcore_smp
```

### Uninstallation Workflow:

1. **Target Identification**: Identifies all files associated with the preset in `blueprints/presets/<id>/`, `configs/presets/<id>/`, `images/presets/<id>/`, `loot/presets/<id>/`, and `menus/presets/<id>/`.
2. **Disk Cleanup**: Safely removes the corresponding preset subdirectories from disk.
3. **Database & Cluster Purge**: Prunes the preset's blueprints from the central database, removes corresponding records from `cb_cluster_files` (when `cluster.file-sync.enabled: true`), and broadcasts reload signals to Worker nodes.
4. **Memory Refresh**: Purges associated permission groups, restriction rules, and loot tables from memory, restoring server progression to its prior state with **zero leftover keys**.

---

## Next Steps

* **Author Custom Blueprints**: Learn the YAML schema to create custom blueprints from scratch in [Your First Blueprint](first-blueprint.md).
* **Configure Recipe Rules**: Deep-dive into pattern matching and station prefixes in [Recipe Restrictions](../progression/recipe-restrictions.md).
* **Set Up Permission Tiers**: Build multi-tier progression trees with [Hierarchical Permission Groups](../progression/permission-groups.md).
