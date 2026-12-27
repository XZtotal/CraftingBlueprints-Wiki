# Reusable Templates (Mixins) & Scoping

Authoring dozens of blueprints with identical visual models, price structures, and expiration rules leads to configuration bloat and maintenance errors. If you decide to adjust a tier's price or change a resource pack model ID, editing 50 separate blueprint files is error-prone.

CraftingBlueprints solves this with a **Declarative Template Composition Engine**. You can author modular template mixins, combine them via multi-template inheritance, and rely on deterministic deep-merge precedence.

---

## Defining Templates (`templates:`)

Templates are non-instantiated configuration blocks defined under a `templates:` section. They can reside at the top of any blueprint file or inside dedicated template files (e.g., `blueprints/templates/global_templates.yml`).

A template can declare any subset of blueprint properties:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# ==============================================================================
# CraftingBlueprints - Shared Mixin Templates
# ==============================================================================

templates:
  # ----------------------------------------------------------------------------
  # Visual Mixins (Resource Pack Models & Materials)
  # ----------------------------------------------------------------------------
  visual_ancient_scroll:
    item:
      material: PAPER
      custom_model_data: 1001
      glowing: true

  visual_legendary_relic:
    item:
      material: NETHER_STAR
      custom_model_data: 5002
      glowing: true

  # ----------------------------------------------------------------------------
  # Durability Mixins (Lifecycle Rules)
  # ----------------------------------------------------------------------------
  usage_three_crafts:
    permanent: false
    time: 0
    uses: 3

  usage_weekly_pass:
    permanent: false
    time: 7d
    uses: 0

  usage_permanent:
    permanent: true
    time: 0
    uses: 0

  # ----------------------------------------------------------------------------
  # Economy & Metadata Mixins (Vault & Third-Party Tags)
  # ----------------------------------------------------------------------------
  tier_epic_economy:
    price: 10000.0
    sell_price: 2500.0
    extra:
      tier: "EPIC"
      tradeable: true
      required_guild_rank: "BLACKSMITH"

  tier_legendary_economy:
    price: 35000.0
    sell_price: 8750.0
    extra:
      tier: "LEGENDARY"
      tradeable: false
      required_guild_rank: "GRANDMASTER"

  # ----------------------------------------------------------------------------
  # Trade Policy, Shop & Ownership Mixins (economy:, shop:, ownership:)
  # ----------------------------------------------------------------------------
  market_loot_only:
    ownership: false               # Freely shareable & tradeable (never binds owner)
    economy:
      buy:
        enabled: false             # Keeps price for catalog/EV reference without allowing /cb buy
      sell:
        enabled: true
        use_default_price_ratio: false
    shop:
      hidden: true                 # Excluded from /cb shop GUIs

  market_vip_shop:
    ownership: true                # Always soulbound even if global ownership is disabled
    economy:
      buy:
        enabled: true
        allow_as_item: false       # Prevents VIPs from reselling --item scrolls
        denial_message: "<gold>Requires <yellow>VIP+</yellow> rank to purchase.</gold>"
        requires:
          any_group: ["vip", "mvp"]
        discounts:
          - group: "mvp"
            percent: 20
      sell:
        enabled: false
    shop:
      category: "vip_gear"
      order: 10

  market_daily_composite:
    economy:
      buy:
        enabled: true
        currency: "vault"
        extra_costs:
          - currency: "item:EMERALD"
            amount: 5
          - currency: "xp_levels"
            amount: 10
        max_purchases: 2
        cooldown: "1h"
        limit_period: "24h"
        limit_group: "daily_forge"
        limit_overrides:
          - group: "vip"
            max_purchases: 5
            cooldown: "15m"
      sell:
        enabled: true
        currency: "xp_levels"
```

!!! note "Cross-Version Enchantment Glint (`item.glowing`)"
    Setting `item.glowing: true` works consistently across Minecraft `1.18.2`–`26.x`: on `1.20.5+` it uses the native enchantment glint override component, and on `1.18.2`–`1.20.4` it automatically applies a hidden enchantment fallback with enchantment tooltips hidden.

---

## Single & Multi-Template Inheritance (`templates:`)

Blueprints inherit one or more templates in order using the **`templates:`** list property (always declared as a YAML list):

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  # Single Template Inheritance
  apprentice_dagger:
    templates: [visual_ancient_scroll]
    blueprint: IRON_SWORD
    name: "<green>Apprentice Dagger Blueprint</green>"

  # Multi-Template Mixin Composition
  titan_greatsword:
    templates:
      - visual_legendary_relic
      - tier_legendary_economy
      - usage_three_crafts
    blueprint: NETHERITE_SWORD
    name: "<gradient:#FF0000:#FFAA00><bold>Titan Greatsword Blueprint</bold></gradient>"
    lore:
      - "<gray>A mythical schematic forged in the Nether core."
      - ""
      - "<yellow>Target:</yellow> <white>{blueprint_target}</white>"
      - "<yellow>Guild Rank:</yellow> <gold>{required_guild_rank}</gold>"
      - "<yellow>Charges:</yellow> <aqua>{uses} crafts remaining</aqua>"
      - ""
      - "<green>Purchase Cost:</green> <gold>${price}</gold>"
```

In `titan_greatsword`, the blueprint inherits:

1. `material: NETHER_STAR`, `custom_model_data: 5002`, and `glowing: true` from `visual_legendary_relic`.
2. `price: 35000.0`, `sell_price: 8750.0`, `tier: "LEGENDARY"`, and `required_guild_rank: "GRANDMASTER"` from `tier_legendary_economy`.
3. `permanent: false`, `uses: 3`, and `time: 0` from `usage_three_crafts`.

---

## Hierarchical Lexical Scoping

To keep large configuration repositories organized and avoid accidental naming collisions across departments, templates follow **downward lexical scoping**:

```text
plugins/CraftingBlueprints/blueprints/
├── global_templates.yml             <-- Global Scope: Visible everywhere
├── weapons/
│   ├── weapon_templates.yml         <-- Folder Scope: Visible ONLY in weapons/ and subfolders
│   ├── swords.yml                   <-- Can use global + weapon templates
│   └── legendary/
│       └── mythic_blades.yml        <-- Can use global + weapon templates
└── armor/
    ├── armor_templates.yml          <-- Visible ONLY in armor/
    └── chestplates.yml              <-- CANNOT access weapon_templates!
```

### Lexical Scoping Rules:

1. **Global Templates (Root Scope)**:
   Any template declared in a `.yml` file at the root of `blueprints/` is globally visible to every blueprint across all directories.

2. **Folder-Scoped Templates**:
   A template declared inside a subfolder (e.g. `blueprints/weapons/`) is visible **only** to files inside `blueprints/weapons/` and any of its child folders (e.g. `weapons/legendary/`). It is completely invisible to sibling folders like `armor/` or `potions/`.

3. **Template Shadowing (Nearest-Ancestor Resolution)**:
   If a template with the same name is declared at both the root level and inside a subfolder, blueprints inside that subfolder resolve the **nearest ancestor definition**. The subfolder template shadows the global template.

4. **Out-of-Scope Warning**:
   If a blueprint references a template declared in a sibling or inaccessible folder, the loader ignores the invalid reference and emits an informative warning during `/cb validate`:
   ```text
   [CraftingBlueprints] Warning in 'armor/chestplates.yml' at blueprint 'netherite_chestplate':
   template 'weapon_base' was not found in the current scope.
   Templates declared in 'weapons/' are not accessible outside their directory hierarchy.
   ```

---

## Cascading Deep-Merge Precedence

When CraftingBlueprints compiles a blueprint, it merges settings in order from most general to most specific:

**Folder Defaults (`default:`) → File Defaults (`file_default:`) → Inherited Templates (left to right) → Blueprint Local Config**

```mermaid
flowchart TD
    F["<b>1. Folder Defaults</b><br/><code>default:</code> block cascaded from root"]
    File["<b>2. File Defaults</b><br/><code>file_default:</code> block in active YAML"]
    T["<b>3. Template Mixins</b><br/><code>templates: [T1..TN]</code> cascade"]
    L["<b>4. Local Definition</b><br/>Explicit properties on blueprint"]
    Mem["<b>5. Compiled Blueprint</b><br/>Final in-memory state bound to workstations"]

    F --> File
    File --> T
    T --> L
    L --> Mem
```

### Field-Specific Merge Rules

| Data Type | Target Fields | Merging Behavior |
| :--- | :--- | :--- |
| **Maps / Dictionaries** | `item`, `map`, `extra`, `requires`, `unlock_effects`, `economy`, `shop` | **Recursive Deep-Merge**: Keys defined in later stages overwrite matching keys from earlier stages (including nested `economy.buy` and `economy.sell` mapping blocks). Distinct keys are merged additively. |
| **Lists** | `lore`, `blueprints`, `pool`, `extra_costs`, `discounts`, `bonuses`, `limit_overrides` | **Full Replacement**: A non-empty list declared in a later stage completely replaces any previous list. Lists do not concatenate. |
| **Scalars** | `name`, `blueprint`, `permanent`, `uses`, `time`, `price`, `sell_price`, `station`, `rarity`, `obtain_hint`, `require_sneak`, `ownership` | **Scalar Overwrite**: The latest defined scalar value wins. |
| **Explicit Target** | `blueprint` | **Highest Priority**: An explicit `blueprint:` target declared on the item always overrides any template target. |
| **Inheritance Cutoff** | `inherit: false` | **Reset**: Placed inside `default:` or `file_default:` to discard all inherited parent folder defaults before merging that block. |

### Concrete Merge Example

Consider the following cascade:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# In folder defaults
default:
  price: 5000.0
  item:
    material: PAPER
    glowing: false
  extra:
    guild: "adventurers"
    taxable: true

# In templates:
templates:
  relic_style:
    item:
      material: NETHER_STAR
      glowing: true
    extra:
      tier: "MYTHIC"

# In local blueprint definition:
singles:
  dragon_slayer_blade:
    templates: [relic_style]
    blueprint: NETHERITE_SWORD
    price: 45000.0
    extra:
      taxable: false
```

#### Final Compiled State:

- `blueprint`: `NETHERITE_SWORD` (from local definition)
- `price`: `45000.0` (local override replaced default `5000.0`)
- `item.material`: `NETHER_STAR` (template replaced default `PAPER`)
- `item.glowing`: `true` (template replaced default `false`)
- `extra.guild`: `"adventurers"` (retained from folder defaults)
- `extra.tier`: `"MYTHIC"` (added from template)
- `extra.taxable`: `false` (local override replaced default `true`)

---

## Domain Sanitization on Packages & Mystery Scrolls

Templates can be shared safely across all blueprint types (`singles:`, `packages:`, `mysteries:`).

If a template defines fields that do not apply to the target domain model, CraftingBlueprints **safely ignores the non-applicable fields** without throwing errors or corrupting data:

| Field in Template | Behavior on `SingleItem` | Behavior on `PackageItem` | Behavior on `MysteryItem` |
| :--- | :--- | :--- | :--- |
| `blueprint` | Applied | Ignored | Ignored |
| `permanent`, `uses`, `time` | Applied | Ignored (consumed on open) | Ignored (rolled on open) |
| `blueprints` | Ignored | Applied | Ignored |
| `pool` | Ignored | Ignored | Applied |
| `item`, `price`, `sell_price`, `economy`, `shop`, `ownership`, `require_sneak`, `requires`, `unlock_effects`, `extra` | Applied | Applied | Applied |
| `name`, `lore` | Applied | Applied | Applied |

!!! tip "Shared Visual and Economic Tiers"
    Because templates sanitize domain-specific fields, you can author universal tier templates (such as `tier_legendary`) that define `price`, `sell_price`, `item.custom_model_data`, and `extra.tier`. You can then apply `tier_legendary` across single swords, bundled package kits, and randomized mystery scrolls interchangeably.

---

## Related Guides

* [Declarative YAML Anatomy](blueprint-yaml-anatomy.md) — Folder `default:`, `file_default:`, and core blueprint fields.
* [Blueprint Packs & Packages](blueprint-packages.md) and [Mystery Scrolls](mystery-scrolls.md) — Applying templates to bundles and mystery pools.
* [Custom Menus Overview (Extended)](../extended/custom-menus-overview.md) — The same template system applied to custom menu YAML files.
