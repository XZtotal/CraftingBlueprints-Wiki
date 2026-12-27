# World Loot & Chest Injection

CraftingBlueprints injects blueprint items directly into natural Minecraft loot containers—dungeons, Nether fortresses, Bastions, Ancient Cities, 1.21 Trial Chamber Vaults, archaeology sites, fishing treasures, and mob drops—when players open or trigger them (`LootGenerateEvent`).

---

## Event-Driven Loot Generation

- **Native Interception**: Hooks `LootGenerateEvent` directly when a player opens an unopened chest, unlocks a vault, brushes suspicious sand/gravel, fishes, or kills a mob.
- **No Chunk Scanners**: Runs no background chunk-scanning tasks and does not modify world region files ahead of time.

```mermaid
flowchart TD
    Player["<b>1. Container Interaction</b><br/>Opens dungeon chest, vault, or archaeology"]
    Event["<b>2. Loot Event Fires</b><br/>Bukkit <code>LootGenerateEvent</code> dispatched"]
    Pipeline["<b>3. Loot Roll</b><br/>Evaluates weighted pool &amp; builds blueprint item"]
    Loot["<b>4. Chest Loot Populated</b><br/>Container opens containing blueprint"]

    Player --> Event
    Event --> Pipeline
    Pipeline --> Loot
```

---

## Supported Generation Sources & Table Keys

CraftingBlueprints supports every loot table registered in Vanilla Minecraft, custom datapacks, and modded environments. Table keys use namespaced keys (`namespace:path`) and support **exact case-insensitive matches** and **glob wildcards (`*` and `?`)** only—raw regular expressions are not supported.

### Generation Sources Matrix

| Source Category | Namespaced Loot Table Pattern | Typical Blueprint Rewards |
| :--- | :--- | :--- |
| **Dungeons & Mineshafts** | `minecraft:chests/simple_dungeon`<br>`minecraft:chests/abandoned_mineshaft` | `iron_sword`, `shield`, `crossbow`, `rpg_dungeon_chest` |
| **Desert & Jungle Temples** | `minecraft:chests/desert_pyramid`<br>`minecraft:chests/jungle_temple` | `tnt`, `golden_apple`, `diamond_pickaxe` |
| **Nether Fortresses & Bastions** | `minecraft:chests/nether_bridge`<br>`minecraft:chests/bastion_*` | `brewing_stand`, `potion:fire_resistance`, `netherite_chestplate` |
| **Ancient Cities & End Cities** | `minecraft:chests/ancient_city`<br>`minecraft:chests/end_city_treasure` | `elytra`, `shulker_box`, `enchantment:mending`, `netherite_sword` |
| **1.21 Trial Chambers** | `minecraft:chests/trial_chambers/*`<br>`minecraft:chests/trial_chambers/reward_ominous` | `mace`, `wind_charge`, `heavy_core` |
| **1.20+ Archaeology** | `minecraft:archaeology/*`<br>`minecraft:archaeology/desert_pyramid` | `sniffer_egg`, `pottery_shard`, ancient utility blueprints |
| **Fishing Treasures** | `minecraft:gameplay/fishing/treasure` | `heart_of_the_sea`, `trident`, `fishing_rod` |
| **Boss & Mob Drops** | `minecraft:entities/wither_skeleton`<br>`minecraft:entities/warden`<br>`minecraft:entities/ender_dragon` | `netherite_sword`, `enchantment:soul_speed`, rare trophies |

!!! note
    Wildcard patterns like `minecraft:chests/bastion_*` automatically match all Bastion Remnant loot tables, including `bastion_treasure`, `bastion_other`, `bastion_bridge`, and `bastion_hoglin_stable`.

---

## Declarative Configuration Architecture (`loot/`)

All world loot injection settings are defined declaratively within the **`plugins/CraftingBlueprints/loot/`** directory:

* **Disabled by Default (`loot/loot.yml`)**: Ships with `loot.enabled: false` by default so bundled sample blueprint IDs do not inject items or log missing-blueprint warnings on a fresh installation. Set `loot.enabled: true` after configuring your blueprint IDs or applying a preset.
* **Modular File Ingestion**: Loads strictly from `plugins/CraftingBlueprints/loot/*.yml` and `*.yaml` (including subdirectories such as `loot/presets/<id>/`; root `loot.yml` is not loaded), merging settings, pools, and table mappings across files.
* **Automatic Example Exclusion**: Template and example files matching `example_*`, `example-*`, `*.example.yml`, or `*.example.yaml` are automatically skipped.
* **Rolls & Entry Counts**: Both pool `rolls:` and entry `count:` accept either an integer scalar (`rolls: 2`, `count: 3`) or a `{ min, max }` mapping (both default to `1..1`).
* **Global & Per-Table World Filtering**:
  * Controlled in `config.yml` by **`worlds.loot.*`** (`inherit`, `mode`, `list`). When `worlds.loot.inherit: true` (default), loot follows the root `worlds.mode` and `worlds.list`; set `inherit: false` to maintain an independent `BLACKLIST` or `WHITELIST` exclusively for natural loot generation.
  * Any entry under `tables:` may also declare an optional `worlds:` list (e.g., `worlds: ["world", "world_nether"]`, matched case-insensitively) to restrict that specific loot table mapping to selected worlds.

```yaml
# plugins/CraftingBlueprints/config.yml
worlds:
  mode: BLACKLIST
  list: []
  loot:
    inherit: true
    mode: BLACKLIST
    list: []
```

### Complete Production Example (`loot/loot.yml`)

```yaml
# ==============================================================================
# CraftingBlueprints - World Loot Generation Engine (loot/loot.yml)
# ==============================================================================

loot:
  # Master toggle for world loot injection (ships as false by default; set true after configuring pools)
  enabled: false

  # Engine runtime settings (snake_case keys)
  settings:
    # Maximum number of blueprint items that can generate in a single container
    max_blueprints_per_container: 2

    # If container is full, replace low-value vanilla items with generated blueprints
    replace_trash_if_full: true

    # Vanilla materials considered low-value trash eligible for replacement
    trash_materials:
      - ROTTEN_FLESH
      - BONE
      - STRING
      - COBBLESTONE
      - GRAVEL
      - GUNPOWDER

    # Whether player Luck (Luck attribute / Luck effect / Potion of Luck) increases chances
    luck_affects_chance: true

    # Scaling factor applied per Luck point (0.05 = +5% relative chance per Luck point)
    luck_modifier: 0.05

    # Sound played to the player when discovering a blueprint in a container
    rare_find_sound: true
    rare_find_sound_effect: "UI_TOAST_CHALLENGE_COMPLETE"

  # ----------------------------------------------------------------------------
  # Reusable Loot Pools
  # rolls and entry count accept either an integer (e.g. rolls: 2) or { min, max }
  # ----------------------------------------------------------------------------
  pools:
    tier1_basic:
      rolls: { min: 1, max: 1 }
      chance: 0.25
      entries:
        - blueprint: "iron_sword"
          weight: 40
        - blueprint: "shield"
          weight: 35
        - blueprint: "crossbow"
          weight: 25
          count: { min: 1, max: 2 }

    dungeon_arcane:
      rolls: { min: 1, max: 2 }
      chance: 0.30
      entries:
        - blueprint: "diamond_sword"
          weight: 15
        - blueprint: "diamond_chestplate"
          weight: 10
        - blueprint: "golden_apple"
          weight: 5
        - blueprint: "potion:strength"
          weight: 20

    mythic_vault:
      rolls: 1
      chance: 0.40
      entries:
        - blueprint: "netherite_chestplate"
          weight: 10
        - blueprint: "elytra"
          weight: 15
        - blueprint: "shulker_box"
          weight: 25
        - blueprint: "enchantment:mending"
          weight: 20

  # ----------------------------------------------------------------------------
  # Table Mappings (exact names or glob wildcards * and ? only; no raw regex)
  # ----------------------------------------------------------------------------
  tables:
    "minecraft:chests/simple_dungeon":
      worlds: ["world"]          # Optional: restrict this table mapping to specific worlds
      pools:
        - pool_ref: "tier1_basic"
        - chance: 0.08
          entries:
            - blueprint: "golden_apple"
              weight: 10

    "minecraft:chests/abandoned_mineshaft":
      pools:
        - pool_ref: "tier1_basic"

    "minecraft:chests/desert_pyramid":
      pools:
        - pool_ref: "tier1_basic"
        - chance: 0.15
          entries:
            - blueprint: "tnt"
              weight: 50
            - blueprint: "golden_apple"
              weight: 20

    "minecraft:chests/nether_bridge":
      pools:
        - chance: 0.35
          entries:
            - blueprint: "brewing_stand"
              weight: 30
            - blueprint: "potion:fire_resistance"
              weight: 40

    "minecraft:chests/bastion_*":
      pools:
        - chance: 0.45
          entries:
            - blueprint: "netherite_chestplate"
              weight: 10
            - blueprint: "diamond_pickaxe"
              weight: 30

    "minecraft:chests/ancient_city":
      pools:
        - pool_ref: "mythic_vault"

    "minecraft:chests/end_city_treasure":
      pools:
        - pool_ref: "mythic_vault"

    "minecraft:chests/trial_chambers/*":
      pools:
        - chance: 0.35
          entries:
            - blueprint: "mace"
              weight: 5
            - blueprint: "wind_charge"
              weight: 40

    "minecraft:archaeology/*":
      pools:
        - chance: 0.20
          entries:
            - blueprint: "sniffer_egg"
              weight: 10

    "minecraft:gameplay/fishing/treasure":
      pools:
        - chance: 0.15
          entries:
            - blueprint: "heart_of_the_sea"
              weight: 20
            - blueprint: "trident"
              weight: 10

    "minecraft:entities/wither_skeleton":
      pools:
        - chance: 0.05
          entries:
            - blueprint: "netherite_sword"
              weight: 10
```

---

## Weighted Pool Probabilities & Luck Scaling

Each entry in a pool has an integer `weight`. Its chance of being selected when the pool rolls is `entry_weight / total_pool_weight`.

When `luck_affects_chance: true` is enabled, the player's Luck attribute scales the pool's `chance` using:

`effective_chance = base_chance * (1 + luck * luck_modifier)`

For example, with `chance: 0.25` (25%), `luck_modifier: 0.05`, and a Potion of Luck (`Luck = 2`), the effective chance becomes `0.25 * 1.10 = 0.275` (27.5%).

---

## Capacity & Overflow Resolution

Minecraft containers possess finite slot capacities (e.g. single chest: 27 slots, double chest: 54 slots). If vanilla world generation completely fills a container before blueprints are evaluated, CraftingBlueprints resolves capacity conflicts using a three-tier resolution hierarchy:

```mermaid
flowchart TD
    CapCheck{"Chest Slots Available?"}
    Direct["<b>Direct Placement</b><br/>Appends to container loot"]
    TrashCheck{"replace_trash_if_full: true?"}
    DropWorld["<b>Drop Naturally</b><br/>Spawns at container coords"]
    Scan["<b>Scan Container</b><br/>Search for <code>trash_materials</code>"]
    Found{"Trash Found?"}
    Replace["<b>Replace Trash</b><br/>Substitutes trash item with blueprint"]

    CapCheck -->|Yes| Direct
    CapCheck -->|No| TrashCheck
    TrashCheck -->|No| DropWorld
    TrashCheck -->|Yes| Scan
    Scan --> Found
    Found -->|Yes| Replace
    Found -->|No| DropWorld
```

1. **Direct Placement**: If the container has vacant slots remaining, the blueprint item is appended directly to the container's generated loot list.
2. **Trash Replacement**: If the container is completely full and `replace_trash_if_full: true`, the engine scans the container's generated items and replaces the first matching material from `trash_materials` (such as `ROTTEN_FLESH` or `BONE`) with the generated blueprint.
3. **World Drop Fallback**: If the container is completely full and contains no trash materials, the blueprint item is dropped naturally at the container's location so no blueprint is ever lost.

!!! important "Unbound Ownership Guarantee"
    All blueprints generated in loot containers, vaults, or archaeology sites are created with **unbound ownership**. Any player who loots the chest can pick up, trade, inspect, or redeem the blueprint item without ownership restrictions.

---

## Administrative CLI Commands (`/cb loot` & `/cb reload loot`)

Administrators can reload loot files, run virtual drop simulations, and roll pools directly from chat or console.

### Commands Reference

| Command | Permission *(Default: `op`)* | Description |
| :--- | :--- | :--- |
| `/cb reload loot` | `craftingblueprints.admin.reload.loot` | Reloads all `.yml`/`.yaml` files in `loot/` and recompiles active pools and table matchers. |
| `/cb loot test <table_key> [iterations] [luck]` | `craftingblueprints.admin.loot.test` | Runs an async simulation of loot rolls without modifying world blocks (default `10000` iterations, clamped `1..1000000`; optional `[luck]` defaults to `0.0`). |
| `/cb loot roll <pool_id> [player]` | `craftingblueprints.admin.loot.roll` | Rolls a pool once and gives the blueprint item directly to a player (drops at their feet if inventory is full). |

### In-Game Drop Simulation (`/cb loot test`)

Before deploying changes to a live server, simulate thousands of chest generations to verify exact hit rates and item distributions:

```bash
# Default 10,000 iterations at 0.0 luck:
/cb loot test minecraft:chests/trial_chambers/reward_ominous

# Custom iteration count (1..1,000,000) and Luck value:
/cb loot test minecraft:chests/trial_chambers/reward_ominous 50000 0.0
```

#### Example Output:
```text
--- Loot Simulation Report ---
Table: minecraft:chests/trial_chambers/reward_ominous
Iterations: 50000 (14 ms)
Chests with blueprint loot: 17482 (34.96%)
Total blueprints generated: 17482 (avg: 0.35/chest)
Blueprint distribution:
  • wind_charge: 15542 times (31.08% of chests)
  • mace: 1940 times (3.88% of chests)
```

!!! tip
    Use `/cb loot test` with different luck values (e.g. `/cb loot test <table_key> 10000 3.0`) to verify how donor perks, Luck potions, or beacon effects influence blueprint drops.

### Manual Pool Sampling (`/cb loot roll`)

To test specific pools or award custom drops during events or quests:

```bash
/cb loot roll mythic_vault PlayerName
```

The engine rolls the specified pool using its configured weights and places the resulting physical blueprint item directly into the player's inventory (or drops it at their feet if full).

---

## Operational Runbook & Diagnostics

### Troubleshooting Checklist

1. **Blueprints Never Appear in Containers**:
    - Verify that `loot.enabled: true` is set in `plugins/CraftingBlueprints/loot/loot.yml` (it ships disabled by default).
    - Check `worlds.loot` (and `worlds`) in `config.yml`, plus any per-table `worlds:` list, to confirm the target world is enabled.
    - Check `/cb loot test <table_key>`: if the simulation reports 0 blueprints generated, ensure the table key matches using exact names or glob wildcards (`*`, `?`).
    - Run `/cb reload loot` and verify that the console confirms the loot tables reloaded without errors.
2. **"Unknown Blueprint ID" Warnings in Console**:
    - Verify that the `blueprint:` ID in your loot file exactly matches a registered blueprint ID in `blueprints/`.
    - Check casing: blueprint IDs in CraftingBlueprints are lowercase.
3. **Containers Losing Items**:
    - Ensure `replace_trash_if_full: true` only contains disposable items (`ROTTEN_FLESH`, `BONE`, `COBBLESTONE`, `GRAVEL`) in `trash_materials`. Never add diamonds, enchanted books, or armor templates to `trash_materials`.

---

## Related References

- [Tutorial: Gating Netherite Gear Behind Bastion Chests](tutorials/smp-netherite.md) — End-to-end SMP loot setup walkthrough.
- [Admin Operations & Scaffolding](admin-commands.md) — Administrative CLI commands and recipe generation.
- [Player Command Guide](player-commands.md) — In-game player commands for blueprint inspection.
- [LuckPerms Guide & OP Isolation](luckperms-permissions.md) — Permission nodes and operator isolation rules.
- [Declarative YAML Anatomy](../authoring/blueprint-yaml-anatomy.md) — Defining blueprint items and properties.
