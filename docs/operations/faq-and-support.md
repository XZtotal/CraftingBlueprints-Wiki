# Frequently Asked Questions & Support

This guide compiles the most common questions asked by server administrators and network operators, followed by official guidelines for reporting bugs and generating diagnostic support bundles.

---

## Administrator Frequently Asked Questions

### Section 1: Performance & Scale

#### 1. Does CraftingBlueprints impact server tick rates (TPS) during heavy crafting?
**No.** Recipe lookups, permission checks, and player unlocks are checked directly in memory, while all SQLite/MySQL operations run asynchronously on background threads without blocking the main server tick.

#### 2. How many active blueprints can a single server support?
Thousands of active blueprints can run concurrently. Compiled restriction patterns and in-memory lookup maps keep crafting checks fast regardless of catalog size.

#### 3. Will PlaceholderAPI evaluations cause scoreboard lag?
**No.** The PlaceholderAPI expansion reads directly from in-memory caches. For offline players or uncached blueprints, the engine returns fallback values immediately and queues an asynchronous background fetch into an isolated volatile cache. Database queries on the main thread are strictly blocked by default. See [Economy & Placeholders](integrations-papi-pdc.md).

---

### Section 2: Economy, Shops & Custom Menus

#### 4. Does CraftingBlueprints include a built-in `/cb shop` GUI and customizable menus?
**Yes!** CraftingBlueprints ships a full suite of built-in menus—including the **Main Hub (`/cb menu`)**, **Recipe-Centric Player Catalog**, **Visual 3×3 Recipe Viewer**, **Recipe Sources**, and the **Auto-Generated Blueprint Shop (`/cb shop`)** with flat 1-level categories (`shop:` in blueprint YAML) and live No-Benefit protection—**100% free in the Base Edition**.

- Want to customize menu layouts, icons, resource-pack UI models, custom hubs (`menus/custom/*.yml`), or custom `shop_categories.yml` cards? **CraftingBlueprints Extended** unlocks full declarative YAML menu configuration under `menus/`.
- Prefer to keep using **DeluxeMenus**, **TrMenu**, or **ShopGUI+**? Simply set `ux.shop.enabled: false` in `config.yml` and continue using `/cb buy <id> [--item]`, `/cb sell`, and PlaceholderAPI identifiers.

#### 5. What is the difference between `/cb buy <id>` and `/cb buy <id> --item`?

- **`/cb buy <id>` (Direct Unlock)**: Deducts the configured currency (Vault, XP/levels, physical items, PlayerPoints, CoinsEngine, or composite `extra_costs`) and immediately unlocks the recipe knowledge in the player's account. No inventory space is required.
- **`/cb buy <id> --item` (Physical Voucher)**: Deducts the configured cost and delivers a physical, tradeable blueprint item (paper, scroll, or map) to the player's inventory. The player can trade it, sell it in an auction house, or right-click to study it later.

#### 6. Can players sell blueprints back to the server?
**Yes.** When a blueprint declares `sell_price: <amount>` (or uses `economy.sell.default-price-ratio`) in YAML, players holding the physical blueprint item can execute `/cb sell` to liquidate it for its configured sell currency.

---

### Section 3: Recipe Restrictions & Gating

#### 7. How does CraftingBlueprints handle shift-crafting?
When a player shift-clicks a restricted recipe, CraftingBlueprints calculates the maximum craftable quantity based on available matrix ingredients, remaining player uses (for finite blueprints), and available inventory space. The engine crafts the exact maximum permitted amount and deducts corresponding charges atomically, preventing item loss and duplication.

#### 8. Does CraftingBlueprints modify the Vanilla Recipe Book?
**Yes.** CraftingBlueprints features automatic Recipe Book synchronization. When a player unlocks a blueprint, the corresponding recipe is dynamically added to their vanilla recipe book. If a temporal blueprint expires or runs out of charges, the recipe is immediately removed.

#### 9. Why can my server operators craft restricted recipes without blueprints?
By default, operators inherit the wildcard permission `*`, which grants `craftingblueprints.admin.bypass`, and `permissions.op-bypass` defaults to `true`. To enforce authentic progression testing for staff, set `permissions.op-bypass: false` in `config.yml` (and negate bypass nodes in your permission plugin if OP inherits `*`). See [Troubleshooting Runbooks](troubleshooting-runbook.md).

#### 10. Why aren't my `example_blueprints.yml` or default `loot/loot.yml` working?
- **`example_*` blueprint files**: Files prefixed with `example_` under `blueprints/` are intentionally ignored at runtime so sample files do not pollute your live catalog. Rename the file (e.g. `my_blueprints.yml`) and run `/cb reload`.
- **Default `loot/loot.yml`**: World loot injection ships with `loot.enabled: false` by default. Set `enabled: true` in `plugins/CraftingBlueprints/loot/loot.yml` and run `/cb reload loot`.

#### 11. Are physical blueprint items bound to a player by default?
**No.** `items.ownership.enabled` defaults to `false` in `config.yml` so physical scrolls and maps are freely tradeable out of the box. You can enable player binding globally (`items.ownership.enabled: true`) or per blueprint/template via `ownership: true` (and explicitly opt individual blueprints out with `ownership: false`).

---

### Section 4: Multi-Version Paper & Station Mechanics

#### 12. Which Minecraft server versions are supported?
CraftingBlueprints officially supports **Paper, Purpur, and compatible forks** from Minecraft **1.18.2 up to 1.21.x** (and upcoming releases). Multi-version compatibility adapters dynamically handle changes to potion data models, recipe APIs, and sound registries.

#### 13. Is the Minecraft 1.21 Crafter block supported?
**Yes.** CraftingBlueprints natively intercepts redstone-triggered auto-crafting from the 1.21 Crafter block (`CrafterCraftEvent`). When an automated craft fails due to recipe gating, the Crafter plays redstone fail particles and click sounds, preventing automated progression bypasses.

#### 14. Are custom items from ItemsAdder, Nexo, and Oraxen supported?
**Yes.** CraftingBlueprints includes a native `ItemIdentifierProvider` SPI that resolves custom items via exact plugin hooks (`ia:`, `nexo:`, `oraxen:`). This ensures custom items can be gated without colliding with base vanilla materials (e.g. custom ruby swords vs vanilla diamond swords). See [Custom Items Tutorial](tutorials/custom-gear.md).

---

### Section 5: Multi-Server Clusters, Updates & Maintenance

#### 15. What is the difference between a Master node and a Worker node?

- **Standalone SQLite (Auto-Master)**: When `database.type: sqlite` is used, CraftingBlueprints **automatically runs as Master** (since SQLite is strictly local to one server), regardless of `cluster.is-master`.
- **MySQL / MariaDB Master Node (`cluster.is-master: true`)**: The single designated primary server in a shared MySQL/MariaDB network. Compiles YAML blueprints into the shared database, deploys presets, pushes cluster files (`/cb cluster push`), and broadcasts reload signals.
- **MySQL / MariaDB Worker Node (`cluster.is-master: false`, fail-closed default)**: Read-only mirror servers (Survival, Skyblock, Minigames). Workers mirror compiled recipes, configuration fragments, and map graphics from the database and can inspect or pull synced files via `/cb cluster diff` and `/cb cluster pull`.

#### 16. Do I need an NFS shared drive to run multi-server clusters?
**No.** CraftingBlueprints includes a built-in **Cluster File Distribution Bus** (`cluster.file-sync.enabled: true`). All blueprint YAML files, modular configurations, loot tables, declarative menus, and custom map PNG textures synchronize across servers through the shared MySQL/MariaDB database via `/cb cluster push|pull|diff` with zero NFS or rsync dependencies. See [Network Cluster Tutorial](tutorials/network-cluster.md).

#### 17. What happens if MySQL or MariaDB connection drops temporarily?
CraftingBlueprints maintains an in-memory runtime cache for all active blueprints and online players. If MySQL or MariaDB becomes temporarily unreachable, active gameplay and crafting operations continue uninterrupted from cache. HikariCP handles automatic background reconnection.

#### 18. Can I migrate an existing SQLite server to MySQL or MariaDB without losing player progress?
**Yes.** Configure your target `database.mysql.*` credentials in `config.yml` (while keeping `database.type: sqlite` active), preview the transfer from the console with `cb db migrate-storage mysql` (or `mariadb`), and execute it with `cb db migrate-storage mysql --confirm`. The migrator transfers all player unlocks, blueprint items, timestamps, and cluster files with automatic post-copy verification.

#### 19. How do I check for plugin updates or security advisories?
Run `/cb update` (cached status and missed release highlights) or `/cb update check` (live check, requires `craftingblueprints.admin.update`). Automatic startup/periodic checks and severity-filtered admin join banners (`craftingblueprints.admin.notifications`) are configured under `updates.version-check.*` in `config.yml` (`enabled`, `notify-admins-on-join`, `min-join-notify-priority`, `check-interval-hours`). `/cb status` (`craftingblueprints.admin.status`) also displays the current update status.

#### 20. Will upgrading the plugin overwrite my custom `config.yml`, `groups:`, or `lang/*.yml`?
**No.** By default (`updates.auto-update-config: true` and `updates.auto-update-lang: true`), CraftingBlueprints performs a non-destructive, comment-preserving merge that adds new configuration and translation keys while preserving your custom values, custom `groups:`, custom `rarities:`, and comments, saving timestamped backups in `backups/config/` and `backups/lang/` first.

#### 21. What data does bStats collect, and how do I opt out?
CraftingBlueprints collects strictly anonymous, aggregated usage telemetry via **[bStats](https://bstats.org/plugin/bukkit/CraftingBlueprints/35707)** (Minecraft/Java version, storage engine, enabled stations, and blueprint counts—zero PII, no player names, UUIDs, IPs, or YAML contents). Set `metrics.enabled: false` in `config.yml` (or disable globally in `plugins/bStats/config.yml`) and restart the server to opt out.

---

## Technical Support & Bug Reporting Guidelines

If you encounter unexpected behavior or suspect a bug, our development team is ready to investigate. To ensure swift resolution, please follow these reporting guidelines.

### Official Issue Tracker
Submit all bug reports, documentation corrections, and feature proposals to our official GitHub repository:

- **Repository**: [`XZtotal/CraftingBlueprints-Wiki`](https://github.com/XZtotal/CraftingBlueprints-Wiki)
- **Tracker**: [GitHub Issues](https://github.com/XZtotal/CraftingBlueprints-Wiki/issues)

---

### Pre-Submission Checklist

Before opening an issue, please verify:

1. **Latest Build**: Confirm you are running the latest release of CraftingBlueprints.
2. **Schema Validation**: Run `/cb validate` in-game to ensure the issue is not caused by a YAML syntax error.
3. **Existing Issues**: Search open and closed issues on GitHub to see if your issue has already been addressed.
4. **Isolate Conflicts**: Test if the issue reproduces without conflicting third-party menu or recipe plugins.

---

### Mandatory Diagnostic Bundle Collection

When submitting an issue, attach the following **four essential diagnostic components**:

#### 1. System Status Output
Execute the status command from the server console (requires `craftingblueprints.admin.status`) and paste the output:
```bash
/cb status
```
*Captures: Engine version, update status, server software (Paper/Purpur), Java runtime version, database backend, and Master/Worker node role.*

#### 2. Automated Diagnostic Dump (`/cb export all`)
Generate a complete, non-sensitive audit dump of your server's registered recipes, groups, and restriction rules (or `/cb export web-export` for the interactive catalog bundle):
```bash
/cb export all
```
Attach the generated file located at:
`plugins/CraftingBlueprints/exports/system_summary.txt`

#### 3. Console Logs with Debug Mode Enabled
Temporarily activate verbose logging to capture the exact event sequence:

1. Open `plugins/CraftingBlueprints/config.yml` and set:
   ```yaml
   general:
     debug: true
   ```

2. Reload via `/cb reload` (`craftingblueprints.admin.reload`).
3. Reproduce the bug in-game.
4. Copy the relevant console snippet (from `logs/latest.log`) and wrap it in a code block.
5. Revert `general.debug: false` once logs are captured.

#### 4. Minimal Reproducible Blueprint Snippet
Provide a minimal YAML snippet that demonstrates the unexpected behavior (e.g. a single blueprint entry or restriction rule). Ensure your snippet starts with the schema header:
```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  bug_reproduction_item:
    blueprint: "minecraft:diamond_sword"
    name: "<red>Test Item</red>"
    permanent: true
```
