<!-- AUTO-GENERATED FROM docs/releases.json BY scripts/generate_changelog.py. DO NOT EDIT MANUALLY. -->

# Changelog

Release history, security advisories, and update notes for **CraftingBlueprints**. The plugin update checker reads this release list automatically from [`releases.json`](releases.json).

**Latest stable version:** `v1.0.0`

---

## v1.0.0 — Initial Release { #v1-0-0 }

**Released:** `2026-12-26` | **Priority:** `NORMAL` | **Minecraft:** `1.18.2` – `26.1.x`

Initial public release of CraftingBlueprints for Paper and Purpur servers (1.18.2 through 26.1.x).

### Added

- Selective and universal (`*`) recipe restriction engine with hierarchical permission groups, modular `configs/` files, world filtering, and OP isolation.
- Workstation interception across Crafting Tables, Minecraft 1.21+ Crafter blocks, Furnaces/Blast Furnaces/Smokers/Campfires, Stonecutters, Anvils, Enchanting Tables, and Brewing Stands with hopper ownership guards.
- Declarative YAML blueprint authoring (`singles`, `packages`, `mysteries`) with permanent, timed, and finite-use durability, reusable templates, and IDE JSON Schema validation.
- In-game physical blueprint map rendering with 26 built-in themes, plus Extended Edition layer-by-layer map customization.
- Built-in interactive menus (`/cb menu`, `/cb shop`, Recipe Viewer, Recipe Sources, Blueprint Info, Admin Catalog, `/cb return`) and Extended Edition custom YAML menus.
- Multi-currency economy (Vault, XP, items, PlayerPoints, CoinsEngine), purchase limits, custom item matching (ItemsAdder, Nexo, Oraxen, MMOItems, EcoItems, MythicMobs), claim automation hooks, and team sharing.
- Standalone SQLite (WAL) and multi-server MySQL/MariaDB synchronization with zero-NFS cluster file mirroring (`/cb cluster`).
- World loot table injection (`/cb loot`), 1-click presets (`/cb preset`), auto-scaffolder (`/cb generate`), static web catalog export (`/cb export`), and priority-aware update checker (`/cb update`).

---
