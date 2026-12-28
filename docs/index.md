# CraftingBlueprints Documentation

**CraftingBlueprints** is a recipe restriction and blueprint progression plugin for Paper and Purpur Minecraft servers (`1.18.2–1.19.x`, `1.20.0–1.20.4`, `1.20.5+` / `1.21.x`, and Minecraft `26.x`). It lets administrators gate crafting, smelting, brewing, stonecutting, enchanting, and smithing recipes behind physical blueprints or permission groups.

---

## Core Capabilities

* **Selective Restriction**: Keep early-game recipes (wood, stone, iron) free while gating late-game gear (Netherite, Beacons, Mending, Strength II potions) behind blueprints or permission groups.
* **Physical & Virtual Blueprints**: Distribute blueprints as tradeable items (paper, books, custom models, or maps) with permanent, timed, or limited-use access, or grant them through permission groups.
* **7 Intercepted Workstations**: Enforces rules across Crafting Tables, 1.21 Crafter blocks, Furnaces/Smokers/Blast Furnaces/Campfires, Stonecutters, Anvils, Enchanting Tables, and Brewing Stands—with hopper protection.
* **Multi-Server Sync**: Supports Velocity/BungeeCord networks with shared MySQL/MariaDB synchronization and database-backed file mirroring.

---

## Editions

All core gameplay mechanics—recipe restrictions, all 7 workstations, multi-server sync, multi-currency economy, all built-in in-game menus and the Blueprint Shop, and in-game map rendering with all built-in themes—are **100% free in the Base Edition**.

The **Extended Edition** is a supporter upgrade that unlocks cosmetic and UI customization: **custom map drafting** (custom 128×128 PNG backgrounds, custom corner frames, custom stamps and badges, level badges, and gradient titles) and **custom menu configuration** (overriding built-in menus in `menus/*.yml`, custom layouts, custom hubs in `menus/custom/`, custom `shop_categories.yml`, resource-pack UI models, conditional states, and click actions).

### Edition Comparison Matrix

| Capability / Feature | Base Edition (Free) | Extended Edition (Supporter) |
| :--- | :---: | :---: |
| **Recipe Restriction Engine** (Selective & Universal `.*`) | :white_check_mark: Included | :white_check_mark: Included |
| **All 7 Workstation Interceptions** (Crafter, Anvil, Brewing, Smelting, etc.) | :white_check_mark: Included | :white_check_mark: Included |
| **Physical Blueprint Items** (`PAPER`, `BOOK`, CustomModelData, PDC Tags) | :white_check_mark: Included | :white_check_mark: Included |
| **Hierarchical Permission Groups & OP Isolation** | :white_check_mark: Included | :white_check_mark: Included |
| **1-Click Presets & Scaffolder** (`/cb preset`, `/cb generate`, including `survival_master`) | :white_check_mark: Included | :white_check_mark: Included |
| **Static Web Catalog & Economy Audit** (`/cb export web-export`, `/cb export web-export-public`) | :white_check_mark: Included | :white_check_mark: Included |
| **Multi-Server MySQL Sync & Cluster File Bus** | :white_check_mark: Included | :white_check_mark: Included |
| **Custom Items & Mobs Integration** (ItemsAdder, Nexo, Oraxen, MMOItems, EcoItems, MythicMobs) | :white_check_mark: Included | :white_check_mark: Included |
| **Multi-Currency Economy (Vault, PlayerPoints, CoinsEngine), Purchase Limits, Rarities & PlaceholderAPI** | :white_check_mark: Included | :white_check_mark: Included |
| **Claim Stations & Team Sharing** (WorldGuard, GriefPrevention, Lands, Skyblock, Parties, BetterTeams) | :white_check_mark: Included | :white_check_mark: Included |
| **All Built-In In-Game Menus & Blueprint Shop** (`/cb menu`, `/cb shop`, Recipe Viewer, Info, Admin Catalog) | :white_check_mark: Included | :white_check_mark: Included |
| **In-Game Map Rendering & All 25 Built-In Themes** (`FILLED_MAP` via `map: { theme: <name> }`) | :white_check_mark: Included | :white_check_mark: Included |
| **Custom Menu Configuration (`menus/*.yml`)** (Custom layouts, menu overrides, custom hubs, custom `shop_categories.yml`, resource-pack UI models, states & actions) | :x: *(Built-in defaults only)* | :white_check_mark: Supporter Feature |
| **Layer-by-Layer Map Customization (Canonical v2)** (Custom 128×128 PNGs, `raw_image`, custom frames/badges/stamps, level badges, free `texts:`, contours & gradients) | :x: *(Built-in themes only)* | :white_check_mark: Supporter Feature |

!!! tip "Maps & Built-In Menus Are Included in the Base Version"
    You do **not** need Extended to use map blueprints or in-game menus. Enable `items.images-on-maps: true` in `config.yml` to use all 25 built-in themes (`map: { theme: steel }`, `map: { theme: royal }`, etc.), and use `/cb menu`, `/cb shop`, the 3×3 Recipe Viewer, and `/cb info` out of the box. Extended unlocks deep YAML customization for both maps and menus.

---

## Core Feature Highlights

### 1. Selective Restriction Engine, Exemptions, Tiered Enchantment Caps & World Filtering
CraftingBlueprints is **permissive by default**. Standard recipes craft without interruption unless explicitly targeted in `restrictions.restricted-items` (and any item listed in `restrictions.exempt-items` stays freely usable, even in universal `"*"` / `".*"` mode). Restrict exact items (`beacon`), wildcard patterns (`diamond_*`), regular expressions (`netherite_.*`), canonical workstation prefixes (`potion:strength.*`, `smelt:ancient_debris`, `stonecutter:stone_bricks`, station-isolated `anvil:` / `enchant_table:`), and **tiered enchantment level thresholds** (`enchantment:sharpness@4+`, with full over-vanilla level support and optional `CLAMP_LEVEL` policies). Multi-world servers can scope enforcement and loot injection per world via `worlds:` (`BLACKLIST` / `WHITELIST`).

### 2. 7 Intercepted Workstations
Unlike basic craft-cancellation plugins, CraftingBlueprints intercepts the entire crafting lifecycle across 7 production environments:

1. **Crafting Tables & 2x2 Grids**: Real-time recipe blocking and shift-craft capacity calculation.
2. **Minecraft 1.21 Crafter Blocks**: Redstone-triggered automated crafting interception with fail particles and sound feedback.
3. **Furnaces, Blast Furnaces, Smokers & Campfires**: Smelting restriction with persistent tile container owner tracking and hopper anti-exploit guards.
4. **Stonecutters**: Stone block slicing recipe restrictions.
5. **Anvils**: Differential enchantment level validation, tiered `enchantment` level caps (`BLOCK` or `CLAMP_LEVEL`), and custom max repair cost support.
6. **Enchanting Tables**: Tiered enchantment level caps with `CANCEL`, `STRIP_LOCKED`, or `CLAMP_LEVEL` policies and proactive prepare warnings.
7. **Brewing Stands**: Potion alchemy interception with persistent tile PDC bottle tracking and ingredient refunding.

### 3. Zero-NFS Cluster File Distribution Bus
For multi-server networks, CraftingBlueprints provides a database-backed file synchronization bus (`cb_cluster_files`). Deploy blueprints, modular configurations, or visual assets on your **Master Node**, and every **Worker Node** automatically mirrors changes over MySQL without configuring shared network storage or manual file copying.

### 4. Locked Output Previews & Vanilla Recipe Book Sync
Players immediately understand their progression boundaries:

* **Visual Overlays**: Displays red barrier overlays (`LOCKED_OVERLAY`) or custom lore hints in workstation output slots when an unlearned recipe is placed on the grid.
* **Recipe Book Synchronization**: Automatically removes restricted recipes from the vanilla Minecraft Recipe Book until unlocked, preventing player confusion.

### 5. 1-Click Presets (`/cb preset`) & Static Web Catalog (`/cb export web-export`)
Deploy pre-configured progression packs—including **Survival Master** (`450` blueprints with modular loot tables), **Hardcore SMP**, **RPG Tiers**, **Skyblock Co-op**, or **OP Prison**—in one command without modifying `config.yml`. Generate an offline admin catalog (`/cb export web-export`) or a sanitized public player site (`/cb export web-export-public`) at any time—or explore the [Live Admin Web Catalog Demo (`survival_master`) :material-open-in-new:](demo/web-export/index.html){ target="_blank" rel="noopener" }.

---

## Documentation Roadmap

<div class="grid cards" markdown>

-   :material-rocket-launch:{ .lg .middle } __[1. Getting Started](getting-started/installation.md)__

    ---

    Requirements (Java 17+, Paper 1.18.2–1.21.x/26.x), installation, 1-Click presets (`/cb preset`), and your first blueprint.

-   :material-shield-lock:{ .lg .middle } __[2. Progression Gating & Rules](progression/recipe-restrictions.md)__

    ---

    Recipe restriction patterns, station prefixes (`craft:`, `smelt:`, `potion:`), hierarchical permission groups, OP isolation, and modular `configs/`.

-   :material-book-open-page-variant:{ .lg .middle } __[3. Blueprint Authoring (Core)](authoring/blueprint-yaml-anatomy.md)__

    ---

    YAML syntax (`singles:`, `packages:`, `mysteries:`), `default:` cascading, durations, use limits, templates, built-in map themes, and IDE schema validation.

-   :material-palette:{ .lg .middle } __[4. Extended Edition (Map Drafting & Custom Menus)](extended/drafting-overview.md)__

    ---

    *Extended Edition*: custom 128×128 map layers (custom PNGs, frames, stamps, gradients) and [Custom Menu Configuration](extended/custom-menus-overview.md) (`menus/*.yml`, custom hubs, resource-pack UI models, and custom shop categories).

-   :material-hammer-wrench:{ .lg .middle } __[5. Workstations & Player Experience](mechanics/workstations-matrix.md)__

    ---

    Interception rules across 7 workstations, 1.21 Crafter automation, hopper anti-exploit guards, locked preview slots, Main Hub (`/cb menu`), auto-generated Blueprint Shop (`/cb shop`), visual 3×3 Recipe Viewer, and `/cb return`.

-   :material-server-network:{ .lg .middle } __[6. Storage & Network Clusters](storage/sqlite-storage.md)__

    ---

    Standalone SQLite with WAL mode, multi-server MySQL synchronization, Master vs. Worker node architecture, cluster file distribution bus (`/cb cluster`), and failover recovery runbooks.

-   :material-tune:{ .lg .middle } __[7. Operations, Reference & Tutorials](operations/player-commands.md)__

    ---

    Natural chest loot injection (`loot/loot.yml`), static web catalog exports (`/cb export web-export`), command & LuckPerms permission references, multi-currency economy, PlaceholderAPI, claim stations & team sharing (`/cb share`), [tutorials](operations/tutorials/smp-netherite.md), and diagnostics (`/cb status`, `/cb validate`).

</div>

---

## Operational Health & Quick Help

* **Run Diagnostics**: Type `/cb status` in your server console to review active server version support, update status, database latency, and loaded blueprint counts.
* **Check for Updates**: Run `/cb update [check]` to view version status and security advisories (automatic checks run via `updates.version-check`).
* **Validate Configurations**: Run `/cb validate` at any time to verify YAML syntax, check for ID collisions, and preview lint warnings without altering the live server state.
* **Troubleshooting & FAQ**: Visit the [Troubleshooting Guide](operations/troubleshooting-runbook.md), [FAQ & Support Guidelines](operations/faq-and-support.md), or submit an issue on the [Official GitHub Issue Tracker](https://github.com/XZtotal/CraftingBlueprints-Wiki/issues).
