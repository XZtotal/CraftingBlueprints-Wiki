# Recipe Restriction Engine

The **Recipe Restriction Engine** is the core progression gateway of CraftingBlueprints. It governs which items, recipes, potions, and enchantments require blueprints and which remain freely craftable by all players on your server.

---

## Core Concept: Permissive by Default

Unlike restrictive whitelist-only plugins that lock down every single recipe on startup, CraftingBlueprints is **permissive by default**:

```mermaid
flowchart TD
    Attempt["<b>Player Attempts Craft</b>"]
    Exempt{"Matches<br/><code>exempt-items</code>?"}
    Check{"Matches<br/><code>restricted-items</code>?"}
    Vanilla["<b>Allow Craft Instantly</b><br/>Unrestricted or exempt recipe"]
    BPCheck{"Unlocked Blueprint<br/>&amp; Sufficient Uses?"}
    Allow["<b>Allow Craft</b><br/>Deduct 1 Craft Use"]
    Block["<b>Block Craft</b><br/>Ghost slot &amp; lock warning"]

    Attempt --> Exempt
    Exempt -->|Yes| Vanilla
    Exempt -->|No| Check
    Check -->|No| Vanilla
    Check -->|Yes| BPCheck
    BPCheck -->|Yes| Allow
    BPCheck -->|No| Block
```

1. **Exempt Recipes (`restrictions.exempt-items`)**: Items matching any rule in `restrictions.exempt-items` are **always** freely usable without a blueprint, overriding `restrictions.restricted-items` (including universal `"*"` / `".*"` rules).
2. **Unrestricted Recipes**: If an item does *not* match any pattern defined in `restrictions.restricted-items`, players can craft, smelt, brew, or stonecut it freely without needing a blueprint or permission node. Basic materials (sticks, torches, wooden planks, stone tools, furnaces) remain naturally accessible.
3. **Restricted Recipes**: If an item matches any rule in `restrictions.restricted-items` (and is not exempt), CraftingBlueprints intercepts the workstation and checks whether the player has learned the corresponding blueprint or belongs to an authorized permission group (`craftingblueprints.group.<id>`).
4. **Universal Progression Mode (`"*"` / `".*"` + `exempt-items`)**: If your server design requires gating *every* recipe behind research or unlocks, add `"*"` (or `".*"`) to `restrictions.restricted-items` and list any freely craftable exceptions (such as sticks or wooden planks) under `restrictions.exempt-items`.

---

## Configuration Syntax (`config.yml`)

The restriction rules are configured under the `restrictions:` section in `config.yml` (and supplemented via modular files in `configs/`):

```yaml
# ==============================================================================
# CraftingBlueprints - Recipe Restrictions
# ==============================================================================

restrictions:
  # List of items, materials, potions, or enchantments that require blueprints.
  # Supports exact names, glob wildcards (*), regular expressions (.*),
  # and canonical workstation/category prefixes:
  # craft:, crafting:, smithing:, smelt:, furnace:, blast_furnace:, smoker:,
  # campfire:, stonecutter:, potion:, brewing_stand:, enchantment:, anvil:,
  # enchant_table:, minecraft:
  # To require blueprints for ALL recipes (universal progression mode), include "*" or ".*".
  restricted-items:
    # 1. Exact Material Matching
    - "beacon"
    - "enchanted_golden_apple"
    - "shulker_box"

    # 2. Glob Wildcard & Regular Expressions
    - "diamond_.*"
    - "netherite_.*"
    - "*_sword"

    # 3. Canonical Workstation & Category Prefixes (with Enchantment Level Thresholds)
    - "craft:elytra"
    - "smithing:netherite_.*"
    - "smelt:ancient_debris"
    - "blast_furnace:iron_ingot"
    - "potion:strength.*"
    - "brewing_stand:speed_2"
    - "enchantment:mending"
    - "enchantment:sharpness@4+"      # Levels 1–3 free; Sharpness IV and above restricted everywhere
    - "anvil:protection@4"            # Restricts Protection IV strictly in Anvils
    - "stonecutter:stone_bricks"
    - "enchant_table:silk_touch"
    - "enchant_table:.*@4+"           # Restricts any Level IV+ roll at Enchanting Tables

  # Explicit exceptions always freely usable without a blueprint (overrides restricted-items, including "*" / ".*").
  # Supports exact names, wildcards (*), regex (.*), canonical category/station prefixes,
  # custom item namespaces, and enchantment level constraints.
  exempt-items:
    - "stick"
    - ".*_planks"
    - "ia:custom:free_sword"
    - "enchantment:unbreaking@1-2"
```

!!! important "Nesting Rules in Modular Configs (`configs/`)"
    When splitting restrictions into modular YAML files under `configs/`, you **must** nest `restricted-items:` and/or `exempt-items:` inside a top-level `restrictions:` block. Root-level `restricted-items:` keys outside `restrictions:` are not parsed.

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
Enchantment restriction and exemption rules (`enchantment:`, `anvil:`, `enchant_table:`) support an optional trailing `@` level constraint, covering both vanilla levels and over-vanilla custom levels (e.g. VI, X, 255):

| Rule Syntax | Free vs. Restricted Levels | Example Use Case |
| :--- | :--- | :--- |
| `enchantment:sharpness` | Free: None · Restricted: All (`1..∞`) | Gate the entire Sharpness enchantment behind blueprints. |
| `enchantment:sharpness@4+` | Free: `1–3` · Restricted: `4..∞` | Keep Sharpness I–III free while gating IV, V, and over-vanilla levels. |
| `enchantment:sharpness@4-6` | Free: `1–3`, `7+` · Restricted: `4–6` | Target a specific mid-to-late-game level bracket. |
| `anvil:sharpness@5` | Free: All except `5` · Restricted: `5` (Anvil) | Gate only Sharpness V anvil merges without affecting Enchanting Tables. |

See [Enchanting Tables & Anvil Rules](../mechanics/enchanting-and-anvils.md) for tiered enchantment blueprints and `CLAMP_LEVEL` policies.

### 5. Explicit Exemptions (`restrictions.exempt-items`) & Universal Progression Mode
Items matched by `restrictions.exempt-items` are **always freely usable without a blueprint**, taking priority over `restrictions.restricted-items` (including `"*"` and `".*"`). Exemptions support the full rule syntax: exact names, wildcards, regex, canonical workstation/category prefixes, custom item namespaces (e.g., `ia:custom:free_sword`), and enchantment level bounds.

Do not use negation prefixes like `!` inside `restricted-items`; list exceptions under `restrictions.exempt-items` instead:

```yaml
restrictions:
  restricted-items:
    - "*"
  exempt-items:
    - "stick"
    - "torch"
    - "crafting_table"
    - ".*_planks"
    - "ia:custom:free_sword"
    - "enchantment:unbreaking@1-2"
```

---

## Canonical Workstation & Category Prefixes

By default, an unqualified pattern like `iron_sword` applies across categories. To target specific crafting stations or disciplines, prepend one of the **canonical prefixes**:

| Canonical Prefix | Intercepted Workstations | Evaluation Behavior |
| :--- | :--- | :--- |
| `craft:<pattern>` | **Crafting Tables**, 2×2 Player Grids, 1.21 **Crafter** Blocks, & **Smithing Tables** | Matches crafting and smithing outputs. |
| `crafting:<pattern>` | **Crafting Tables**, 2×2 Player Grids, & 1.21 **Crafter** Blocks *(Station-Isolated)* | Restricts crafting tables and Crafter blocks without affecting Smithing Tables. |
| `smithing:<pattern>` | **Smithing Tables** *(Station-Isolated)* | Restricts Smithing Table upgrades and trims without affecting Crafting Tables. |
| `smelt:<pattern>` | **All Smelting Stations** (Furnaces, Blast Furnaces, Smokers, Campfires) | Intercepts smelting outputs across all cooking blocks and enforces tile ownership against hopper bypasses. |
| `furnace:<pattern>`<br>`blast_furnace:<pattern>`<br>`smoker:<pattern>`<br>`campfire:<pattern>` | **Specific Smelting Station** *(Station-Isolated)* | Scopes smelting rules strictly to that individual smelting station block. |
| `stonecutter:<pattern>` | **Stonecutters** | Restricts stone slicing recipes in the Stonecutter grid. |
| `potion:<pattern>` | **Brewing** *(Any)* | Intercepts potion brewing outputs. Unrestricted potions brew freely; restricted potions require blueprints. |
| `brewing_stand:<pattern>` | **Brewing Stands** *(Station-Isolated)* | Scopes brewing rules strictly to Brewing Stands. |
| `enchantment:<pattern>` | **Anvils & Enchanting Tables** *(Universal)* | Applies across both Anvils and Enchanting Tables. Supports `@level`, `@min+`, and `@min-max` thresholds. |
| `anvil:<pattern>` | **Anvils Only** *(Station-Isolated)* | Restricts anvil combinations and book applications strictly inside Anvils without affecting Enchanting Tables. |
| `enchant_table:<pattern>` | **Enchanting Tables Only** *(Station-Isolated)* | Restricts enchanting options offered at the Enchanting Table without affecting Anvils. |
| `minecraft:<pattern>` | **Vanilla Namespace** | Stripped automatically (`minecraft:diamond_sword` normalizes to `diamond_sword`). |

!!! tip "Namespace Preservation"
    The vanilla `minecraft:` prefix is stripped automatically (`minecraft:diamond_sword` normalizes to `diamond_sword`). Custom item plugin namespaces (`ia:`, `nexo:`, `oraxen:`, `mmoitems:`, `ecoitems:`, `mythicmobs:`) are preserved, allowing you to restrict or exempt custom items such as `ia:mithril_sword` or `ia:custom:free_sword`.

---

## Pipeline Interception Architecture

Every workstation action is evaluated against `exempt-items` and `restricted-items` before any player permissions, blueprint items, or craft uses are queried:

1. **Crafting Tables, Smithing Tables & Inventories**:
   If a recipe is exempt or does not match `restricted-items`, it passes immediately with zero blueprint, group, or database lookups.

2. **Automated 1.21 Crafter Blocks**:
   Redstone crafters producing unrestricted or exempt items (such as iron blocks, paper, or bread) operate at vanilla speeds without permission checks. Only restricted recipes trigger redstone lockouts.

3. **Smelting Stations & Stonecutters**:
   Unrestricted or exempt outputs cook and slice freely without owner checks, locked previews, or use deductions.

4. **Brewing Stands**:
   When a brewing cycle finishes, only output bottles matching restricted potion rules consume player blueprint uses. Unrestricted water bottles and basic potions brew freely.

5. **Anvils & Enchanting Tables**:
   When combining items in an anvil or rolling enchants at an enchanting table, only newly added or upgraded enchantments matching restricted rules (and level thresholds) require blueprints. If the base item already carries that enchantment level, no blueprint check is triggered.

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
