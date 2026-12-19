# Recipe Restriction Engine

The **Recipe Restriction Engine** is the core progression gateway of CraftingBlueprints. It governs which items, recipes, potions, and enchantments require blueprints and which remain freely craftable by all players on your server.

---

## Core Concept: Permissive by Default

Unlike restrictive whitelist-only plugins that lock down every single recipe on startup, CraftingBlueprints is **permissive by default**:

```mermaid
flowchart TD
    Attempt["<b>Player Attempts Craft</b>"]
    Check{"Matches<br/><code>restricted-items</code>?"}
    Vanilla["<b>Allow Craft Instantly</b><br/>Unrestricted vanilla recipe"]
    BPCheck{"Unlocked Blueprint<br/>&amp; Sufficient Uses?"}
    Allow["<b>Allow Craft</b><br/>Deduct 1 Craft Use"]
    Block["<b>Block Craft</b><br/>Ghost slot &amp; lock warning"]

    Attempt --> Check
    Check -->|No| Vanilla
    Check -->|Yes| BPCheck
    BPCheck -->|Yes| Allow
    BPCheck -->|No| Block
```

1. **Unrestricted Recipes**: If an item does *not* match any pattern defined in `restrictions.restricted-items`, players can craft, smelt, brew, or stonecut it freely without needing a blueprint or permission node. Basic materials (sticks, torches, wooden planks, stone tools, furnaces) remain naturally accessible.
2. **Restricted Recipes**: If an item matches any rule in `restrictions.restricted-items`, CraftingBlueprints intercepts the workstation and checks whether the player has learned the corresponding blueprint or belongs to an authorized permission group (`craftingblueprints.group.<id>`).
3. **Universal Progression Mode (`ALL_RESTRICTED`)**: If your server design requires gating *every* recipe behind research or unlocks, set `restrictions.mode: ALL_RESTRICTED` and list any freely craftable exceptions (such as sticks or wooden planks) under `restrictions.exempt-items`.

---

## Configuration Syntax (`config.yml`)

The restriction rules are configured under the `restrictions:` section in `config.yml` (and supplemented via modular files in `configs/`):

```yaml
# ==============================================================================
# CraftingBlueprints - Recipe Restrictions
# ==============================================================================

restrictions:
  # Enforcement mode:
  # - RESTRICTED_ONLY (default): Only patterns listed under 'restricted-items' require blueprints.
  # - ALL_RESTRICTED: All recipes require blueprints EXCEPT patterns listed under 'exempt-items'.
  mode: RESTRICTED_ONLY

  # List of items, materials, potions, or enchantments that require blueprints (used in RESTRICTED_ONLY mode).
  # Supports exact names, glob wildcards (*), regular expressions (.*),
  # and workstation/category prefixes (craft:, smelt:, potion:, enchant:, anvil:, stonecut:, enchant_table:).
  restricted-items:
    # 1. Exact Material Matching
    - "beacon"
    - "enchanted_golden_apple"
    - "shulker_box"

    # 2. Glob Wildcard & Regular Expressions
    - "diamond_.*"
    - "netherite_.*"
    - "*_sword"

    # 3. Workstation & Category Prefixes (with Enchantment Level Thresholds)
    - "craft:elytra"
    - "smelt:ancient_debris"
    - "smelt:iron_raw"
    - "potion:strength.*"
    - "potion:speed_2"
    - "enchantment:mending"
    - "enchantment:sharpness@4+"      # Levels 1–3 free; Sharpness IV and above restricted everywhere
    - "anvil:protection@4"            # Restricts Protection IV strictly in Anvils
    - "stonecut:stone_bricks"
    - "enchant_table:silk_touch"
    - "enchant_table:.*@4+"           # Restricts any Level IV+ roll at Enchanting Tables

  # Explicit exceptions always freely usable without a blueprint (overrides restricted-items and ALL_RESTRICTED).
  # Supports the exact same exact/wildcard/regex/category syntax as restricted-items.
  exempt-items:
    - "stick"
    - ".*_planks"
```

---

## Pattern Matching Rules

The restriction parser evaluates recipe outputs and ingredients against three pattern matching modes:

### 1. Exact Name Matching
Matches the canonical lowercased Bukkit material name:
```yaml
- "beacon"
- "trident"
- "conduit"
```

* Matches only `minecraft:beacon`, `minecraft:trident`, etc.
* Does not match partial occurrences (e.g. `beacon` does not match `beacon_block`).

### 2. Glob Wildcards (`*`)
Standard shell-style wildcards for intuitive administrative configuration:
```yaml
- "diamond_*"    # Matches diamond_sword, diamond_pickaxe, diamond_helmet, etc.
- "*_sword"      # Matches wooden_sword, iron_sword, diamond_sword, netherite_sword
- "*chestplate"  # Matches iron_chestplate, netherite_chestplate, etc.
```

* The engine automatically translates `*` wildcards into equivalent regular expressions without performance penalties.

### 3. Regular Expressions (`.*`)
For advanced, highly granular progression rules:
```yaml
- "netherite_.*"               # Matches any Netherite item
- "potion:healing_[12]"        # Matches healing level 1 and 2 potions
- "enchantment:protection@3+"  # Restricts Protection III, IV, and any over-vanilla levels
```

### 4. Enchantment Level Thresholds (`@level`, `@min+`, `@min-max`)
Enchantment restriction rules (`enchant:`, `enchantment:`, `anvil:`, `enchant_table:`) support an optional trailing `@` level constraint—seamlessly covering both vanilla levels and over-vanilla custom levels (e.g. VI, X, 255):

| Rule Syntax | Levels Free | Levels Restricted | Example Use Case |
| :--- | :--- | :--- | :--- |
| `enchantment:sharpness` | None | All levels (`1..∞`) | Gate the entire Sharpness enchantment behind blueprints. |
| `enchantment:sharpness@4+` | Levels `1–3` | Level `4` and above (`4..∞`) | Let early-game players enchant Sharpness I–III freely while gating Sharpness IV, V, and over-vanilla levels. |
| `enchantment:sharpness@4-6` | Levels `1–3` & `7+` | Levels `4–6` inclusive | Target a specific mid-to-late-game bracket. |
| `anvil:sharpness@5` | All except `5` | Exact level `5` (Anvil only) | Gate only Sharpness V anvil merges without restricting lower levels or Enchanting Tables. |

See [Enchanting Tables & Anvil Rules](../mechanics/enchanting-and-anvils.md) for tiered `enchant@level` blueprints and `CLAMP_LEVEL` policies.

### 5. Universal Progression Mode (`ALL_RESTRICTED` + `exempt-items`)
To mandate blueprints for all recipes on the server while keeping basic starter items unlocked:
```yaml
restrictions:
  mode: ALL_RESTRICTED
  exempt-items:
    - "stick"
    - "torch"
    - "crafting_table"
    - ".*_planks"
```

---

## Workstation & Category Prefixes

By default, an unqualified pattern like `iron_sword` applies to crafting. To target specific crafting stations or disciplines, prepend the corresponding category prefix:

| Prefix Format | Intercepted Workstations | Evaluation Behavior |
| :--- | :--- | :--- |
| `craft:<pattern>`<br>`item:<pattern>` | **Crafting Tables**, 2x2 Player Grids, 1.21 **Crafter** Blocks | Intercepts standard crafting matrices and automated redstone crafters. |
| `smelt:<pattern>`<br>`furnace:<pattern>` | **Furnaces**, **Blast Furnaces**, **Smokers**, **Campfires** | Intercepts smelting outputs and enforces tile ownership to prevent hopper injection bypasses. |
| `potion:<pattern>`<br>`brew:<pattern>` | **Brewing Stands** | Intercepts potion brewing outputs. Unrestricted potions brew freely; restricted potions require blueprints. |
| `enchant:<pattern>`<br>`enchantment:<pattern>` | **Anvils & Enchanting Tables** *(Universal)* | Applies across both Anvils and Enchanting Tables. Supports `@level`, `@min+`, and `@min-max` thresholds. |
| `anvil:<pattern>` | **Anvils Only** *(Station-Isolated)* | Restricts anvil combinations and book applications strictly inside Anvils without leaking to Enchanting Tables. |
| `stonecut:<pattern>`<br>`stonecutter:<pattern>` | **Stonecutters** | Restricts specific stone slicing recipes from the Stonecutter grid. |
| `enchant_table:<pattern>` | **Enchanting Tables Only** *(Station-Isolated)* | Restricts enchanting options offered at the Enchanting Table without affecting Anvils. |

!!! tip "Namespace Preservation"
    Vanilla `minecraft:` prefixes are stripped automatically (`minecraft:diamond_sword` normalizes to `diamond_sword`). However, custom item namespaces (`ia:`, `nexo:`, `oraxen:`, `mmoitems:`) are strictly preserved, allowing you to restrict custom items like `ia:mithril_sword`.

---

## Pipeline Interception Architecture

Every crafting attempt passes through the `RestrictionEngine` before any player permissions, blueprint items, or craft uses are queried:

1. **Crafting Tables & Inventories**:
   If `!RestrictionEngine.isBlueprintRequired(item, CRAFT_TYPE)`, the recipe passes immediately with **zero performance overhead**. No database queries, group lookups, or use deduction cycles occur.

2. **Automated 1.21 Crafter Blocks**:
   Redstone crafters producing unrestricted items (such as iron blocks, paper, or bread) operate at vanilla speeds without permission checks. Only restricted recipes trigger redstone lockouts.

3. **Brewing Stands**:
   When a brewing cycle finishes, only output bottles matching restricted potion types consume player blueprint uses. Unrestricted water bottles and basic potions brew freely.

4. **Anvils**:
   When combining items or applying books in an anvil, the engine checks whether any resulting enchantment is restricted. If the player already possesses that enchantment level on the base item, no blueprint check is triggered.

---

## World Filtering (`worlds:` in `config.yml`)

Servers hosting multiple worlds on a single instance (e.g., Survival + Creative + Lobby + Event Arenas) can selectively enable or disable CraftingBlueprints by world name without maintaining per-world bypass permissions:

```yaml
worlds:
  # Default enforcement filter for crafting/station restrictions, previews, and recipe book sync.
  # BLACKLIST (default): Active in all worlds EXCEPT those listed below.
  # WHITELIST: Active ONLY in the worlds listed below.
  mode: BLACKLIST
  list:
    - "world_creative"
    - "lobby"

  # Optional independent world filter for natural chest/mob loot injection (loot/*.yml).
  # When inherit: true (default), loot uses worlds.mode and worlds.list above.
  loot:
    inherit: true
    mode: BLACKLIST
    list: []
```

* **Case-Insensitive Matching**: World names match case-insensitively (unrecognized `mode` values default safely to `BLACKLIST`).
* **Independent Loot World Filter (`worlds.loot`)**: Set `worlds.loot.inherit: false` to allow or restrict blueprint loot drops independently from crafting restrictions (for example, letting blueprints drop in dungeon worlds while restricting crafting everywhere).
* **Complete Bypass in Disabled Worlds**:
  1. **All 7 Workstations Bypass Instantly**: Crafting Tables, Smithing Tables, Furnaces/Smokers/Blast Furnaces/Campfires, Stonecutters, Brewing Stands, Automated Crafters, Anvils, and Enchanting Tables operate freely without deducting blueprint uses.
  2. **Previews & Recipe Book Bypass**: Locked preview overlays are not injected and vanilla recipe book discoveries are not hidden in disabled worlds.
  3. **Loot Injection Bypass**: Natural chest/mob blueprint loot generation honors `worlds.loot.*` (and individual loot tables can also set per-table `worlds:` lists in `loot/*.yml`).

---

## In-Game Inspection (`/cb cani`)

Players and administrators can check whether an item requires a blueprint at any time:

```text
/cb cani <item>
```

### Unrestricted Recipe Feedback:
If the queried item does not match any pattern in `restricted-items`, the command reports:

```text
Item: Iron Sword
Status: Unrestricted (Freely craftable by all players)
```

### Restricted Recipe Feedback:
If the item matches a restriction rule, the command reports the required blueprint, the player's unlock status, and remaining craft uses:

```text
Item: Netherite Chestplate
Status: Restricted
Required Blueprint: netherite_armor_pack (or group 'elite')
Unlocked: NO
```

---

## Next Steps

* **Organize Progression Groups**: Learn how to grant sets of restricted recipes via LuckPerms with [Hierarchical Permission Groups](permission-groups.md).
* **Modular Configuration Files**: Separate your restriction rules into multiple files using [Modular Configurations](modular-configs.md).
* **Hands-On Quickstart**: Follow the step-by-step tutorial to create and test a restricted item in [Your First Blueprint](../getting-started/first-blueprint.md).
