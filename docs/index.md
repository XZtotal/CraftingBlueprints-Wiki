# CraftingBlueprints Documentation

**CraftingBlueprints** is an enterprise-grade recipe restriction, progression gating, and physical schematic engine engineered for modern Paper and Purpur Minecraft servers (1.18.2 through 1.21.x and 26.x+). 

It bridges game balance, economy sinks, and immersive RPG progression by giving server administrators complete declarative control over what players can craft, smelt, brew, and forge across every in-game workstation.

---

## What is CraftingBlueprints?

In vanilla Minecraft, players instantly unlock and craft recipes as soon as materials touch their inventory. This bypasses server economies, collapses RPG progression tiers, and trivializes endgame gear acquisition.

CraftingBlueprints transforms crafting into an intentional, unlockable discipline:

* **Selective Restriction**: Keep wood, stone, iron, and farming tools 100% free while gating elite gear (Netherite weapons, Beacons, Mending enchantments, Strength II potions) behind physical blueprints or permission groups.
* **Physical & Virtual Blueprints**: Distribute blueprints as tradeable, physical in-game items (parchment scrolls, books, custom models) with finite craft uses or temporal durations, or grant them virtually via permission nodes.
* **Workstation Interception**: Enforces restrictions across 7 distinct crafting workstations—including the Minecraft 1.21 redstone-powered Crafter block, Brewing Stands, Furnaces, and Anvils—with complete anti-exploit and hopper injection protection.
* **Multi-Server Network Architecture**: Built from the ground up for high-traffic networks running Velocity or BungeeCord, offering instant MySQL synchronization and a database-backed zero-NFS cluster file distribution bus.

---

## Project Philosophy & Editions

A guiding principle of CraftingBlueprints is that **the plugin is designed to be 100% free for everyone**. All core gameplay mechanics—including recipe restrictions, all 7 workstation interceptions, automated Crafter blocking, multi-server MySQL synchronization, cluster file distribution, multi-currency economy, all built-in in-game menus and the auto-generated Blueprint Shop, and full in-game map blueprint rendering with all built-in themes—**will always remain completely free and fully accessible in the base version**.

The **Extended Edition** exists exclusively for server administrators and community members who want to **support the ongoing development of the project**. As a token of gratitude for supporters, Extended unlocks deep cosmetic and UI customization: **Map Drafting** (importing custom 128×128 PNG backgrounds, Guilloché security rosettes, custom stamp text, level badges, and Bayer 4×4 dithered typography gradients) and **Custom Menu Configuration** (overriding built-in menus in `menus/*.yml`, custom layouts, custom hubs in `menus/custom/`, custom shop categories in `shop_categories.yml`, resource-pack UI models, conditional states, and declarative actions).

### Edition Comparison Matrix

| Capability / Feature | Base Edition (Free for Everyone) | Extended Edition (Supporter) |
| :--- | :---: | :---: |
| **Complete Recipe Restriction Engine** (Selective & Universal `.*`) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **All 7 Workstation Interceptions** (Crafter, Anvil, Brewing, Smelting, etc.) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **Physical Blueprint Items** (`PAPER`, `BOOK`, CustomModelData, PDC Tags) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **Hierarchical Permission Groups & DAG Cycle Detection** | :white_check_mark: 100% Free | :white_check_mark: Included |
| **1-Click Modality Presets & Scaffolder** (`/cb preset`, `/cb generate`, including `survival_master`) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **Static Web Catalog & Economy Analytics** (`/cb export web-export`) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **Multi-Server MySQL Synchronization & Cluster File Bus** | :white_check_mark: 100% Free | :white_check_mark: Included |
| **Custom Items SPI** (ItemsAdder, Nexo, Oraxen, MMOItems, EcoItems) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **Multi-Currency Economy, Limits, Rarity Registry & PlaceholderAPI** | :white_check_mark: 100% Free | :white_check_mark: Included |
| **Claim Stations & Team Sharing Hooks** (WorldGuard, GriefPrevention, Lands, Skyblock, Parties, BetterTeams) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **All Built-In In-Game Menus & Auto-Generated Shop** (`/cb menu`, `/cb shop`, Recipe Viewer, Info, Admin Catalog) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **In-Game Map Rendering & All 26 Built-In Themes** (`Material.FILLED_MAP` via `map: theme`) | :white_check_mark: 100% Free | :white_check_mark: Included |
| **Custom Menu Configuration (`menus/*.yml`)** (Custom layouts, overriding built-in menus, custom hubs, custom `shop_categories.yml`, resource-pack UI models, custom states & actions) | :x: *(Built-in default menus only)* | :white_check_mark: Supporter Feature |
| **Granular Map Layer Customization (Canonical v2)** (Custom 128×128 PNGs, `raw_image`, Guilloché frames, custom PNG badges & stamps, level badges, free `texts:`, contours & gradients) | :x: *(Built-in preset themes only)* | :white_check_mark: Supporter Feature |

!!! tip "Full Maps & All Built-In Menus Included in the Base Version"
    You do **not** need the Extended Edition to enjoy in-game map blueprints or the full menu & shop suite! In the free base version, enable `images-on-maps: true` to use all 26 built-in themes (`map: steel`, `map: royal`, etc.), and use `/cb menu`, `/cb shop`, the visual 3×3 Recipe Viewer, and `/cb info` right out of the box. Extended unlocks deep YAML customization for both maps and menus.

---

## Core Feature Highlights

### 1. Selective Restriction Engine, Tiered Enchantment Caps & World Filtering
CraftingBlueprints is **permissive by default**. Standard recipes craft without interruption unless explicitly targeted in `restrictions.restricted-items`. Restrict exact items (`beacon`), wildcard patterns (`diamond_*`), regular expressions (`netherite_.*`), workstation prefixes (`potion:strength.*`, `smelt:ancient_debris`, station-isolated `anvil:` / `enchant_table:`), and **tiered enchantment level thresholds** (`enchantment:sharpness@4+`, with full over-vanilla level support and optional `CLAMP_LEVEL` policies). Multi-world servers can scope enforcement and loot injection per world via `worlds:` (`BLACKLIST` / `WHITELIST`).

### 2. 7 Intercepted Workstations
Unlike basic craft-cancellation plugins, CraftingBlueprints intercepts the entire crafting lifecycle across 7 production environments:

1. **Crafting Tables & 2x2 Grids**: Real-time recipe blocking and shift-craft capacity calculation.
2. **Minecraft 1.21 Crafter Blocks**: Redstone-triggered automated crafting interception with fail particles and sound feedback.
3. **Furnaces, Blast Furnaces, Smokers & Campfires**: Smelting restriction with persistent tile container owner tracking and hopper anti-exploit guards.
4. **Stonecutters**: Stone block slicing recipe restrictions.
5. **Anvils**: Differential enchantment level validation, tiered `enchant@level` caps (`BLOCK` or `CLAMP_LEVEL`), and custom max repair cost support.
6. **Enchanting Tables**: Tiered enchantment level caps with `CANCEL`, `STRIP_LOCKED`, or `CLAMP_LEVEL` policies and proactive prepare warnings.
7. **Brewing Stands**: Potion alchemy interception with persistent tile PDC bottle tracking and ingredient refunding.

### 3. Zero-NFS Cluster File Distribution Bus
For multi-server networks, CraftingBlueprints provides a database-backed file synchronization bus (`cb_cluster_files`). Deploy blueprints, modular configurations, or visual assets on your **Master Node**, and every **Worker Node** automatically mirrors changes over MySQL without configuring shared network storage or manual file copying.

### 4. Locked Output Previews & Vanilla Recipe Book Sync
Players immediately understand their progression boundaries:

* **Visual Overlays**: Displays red barrier overlays (`LOCKED_OVERLAY`) or custom lore hints in workstation output slots when an unlearned recipe is placed on the grid.
* **Recipe Book Synchronization**: Automatically removes restricted recipes from the vanilla Minecraft Recipe Book until unlocked, preventing player confusion.

### 5. 1-Click Modality Presets (`/cb preset`) & Static Web Catalog (`/cb export web-export`)
Eliminate the "blank-page problem." Deploy fully balanced, pre-configured progression suites—including the flagship **Survival Master** (`450+` blueprints with modular loot tables), **Hardcore SMP**, **RPG Tiers**, **Skyblock Co-op**, or **OP Prison**—in seconds with built-in economy scaling and zero modification to your global `config.yml`. When ready to share or audit your catalog, generate a self-contained offline/static **Web Catalog & Analytics** site via `/cb export web-export`.

---

## Documentation Roadmap Navigator

Explore the comprehensive customer manual structured across the 7 Core Pillars:

<div class="grid cards" markdown>

-   :material-rocket-launch:{ .lg .middle } __[1. Getting Started](getting-started/installation.md)__

    ---

    System prerequisites (Java 17+, Paper 1.18.2–1.21.x/26.x), 3-step installation, 1-Click presets (`/cb preset`), and authoring your first blueprint in 3 minutes.

-   :material-shield-lock:{ .lg .middle } __[2. Progression Gating & Rules](progression/recipe-restrictions.md)__

    ---

    Pattern-based recipe restrictions, category prefixes (`craft:`, `smelt:`, `potion:`), hierarchical permission groups with DAG cycle checks, OP isolation rules, and modular `configs/`.

-   :material-book-open-page-variant:{ .lg .middle } __3. Blueprint Authoring (Core)__

    ---

    Declarative YAML syntax (`singles:`, `packages:`, `mysteries:`), `default:` cascading, timed durations, craft use limits, reusable templates, and IDE schema validation (`blueprint.schema.json`).

-   :material-palette:{ .lg .middle } __[4. Extended Edition (Map Drafting & Custom Menus)](extended/drafting-overview.md)__

    ---

    *Extended Edition exclusive*: bespoke 128×128 map drafting (custom PNGs, Guilloché rosettes, stamps, gradients) and full declarative [Custom Menu Configuration](extended/custom-menus-overview.md) (`menus/*.yml`, custom hubs, resource-pack UI models, and custom shop categories).

-   :material-hammer-wrench:{ .lg .middle } __[5. Workstations & Player Experience](mechanics/workstations-matrix.md)__

    ---

    Interception rules across 7 workstations, 1.21 Crafter automation, hopper anti-exploit guards, locked preview slots, Main Hub (`/cb menu`), auto-generated Blueprint Shop (`/cb shop`), visual 3×3 Recipe Viewer, and `/cb return`.

-   :material-server-network:{ .lg .middle } __6. Storage & Network Clusters__

    ---

    Standalone SQLite with WAL mode, multi-server MySQL synchronization, Master vs. Worker node architecture, cluster file distribution bus (`/cb cluster`), and failover recovery runbooks.

-   :material-tune:{ .lg .middle } __7. Operations, Reference & Tutorials__

    ---

    Natural chest loot injection (`loot/loot.yml`), static web catalog exports (`/cb export web-export`), comprehensive command & LuckPerms permission references, Vault economy, PlaceholderAPI identifiers, multi-claim stations & team sharing (`/cb share`), step-by-step tutorials, and diagnostic tools (`/cb status`, `/cb validate`).

</div>

---

## Operational Health & Quick Help

* **Run Diagnostics**: Type `/cb status` in your server console to review active engine adapters, database latency, and loaded blueprint counts.
* **Validate Configurations**: Run `/cb validate` at any time to verify YAML syntax, check for ID collisions, and preview lint warnings without altering the live server state.
* **Troubleshooting**: Visit our [Troubleshooting Guide](operations/troubleshooting-runbook.md) or submit an issue on the [Official GitHub Issue Tracker](https://github.com/XZtotal/CraftingBlueprints-Wiki/issues).
