# Declarative YAML Anatomy & Physical Items

CraftingBlueprints provides a 100% declarative, file-managed configuration system for defining custom crafting schematics. All blueprint definitions are authored in YAML files placed inside your server's `plugins/CraftingBlueprints/blueprints/` directory.

The engine recursively scans this directory and all nested subfolders in deterministic alphabetical order, compiling blueprints into memory and synchronizing them with your storage database.

---

## Anatomy of a Blueprint File

A blueprint configuration file can declare single blueprints (`singles:`), bundled packs (`packages:`), and randomized mystery scrolls (`mysteries:`), along with reusable templates (`templates:`) and directory-wide defaults (`default:`, `file_default:`).

Here is a complete, production-ready example declaring two distinct single blueprints:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# ==============================================================================
# CraftingBlueprints - Master Weapons Configuration
# ==============================================================================

singles:
  # ----------------------------------------------------------------------------
  # Netherite Chestplate Blueprint (Permanent Master Schematic)
  # ----------------------------------------------------------------------------
  netherite_chestplate_blueprint:
    blueprint: NETHERITE_CHESTPLATE
    name: "<gradient:#434343:#000000><bold>Netherite Chestplate Blueprint</bold></gradient>"
    lore:
      - "<gray>An ancient smithing schematic recovered from"
      - "<gray>the depths of a Nether Bastion remnant."
      - ""
      - "<yellow>Target:</yellow> <white>{blueprint_target}</white>"
      - "<yellow>Rarity:</yellow> {rarity}"
      - "<yellow>Access:</yellow> <light_purple>Permanent Unlock</light_purple>"
      - ""
      - "<green>Shop Price:</green> <gold>${price}</gold>"
      - "<dark_gray>Right-click in hand to bind this knowledge to your soul.</dark_gray>"
    permanent: true
    time: 0
    uses: 0
    price: 25000.0
    sell_price: 6250.0
    rarity: "legendary"
    station: SMITHING_TABLE
    obtain_hint: "<gray>Found in Nether Bastion treasure chests or purchased via <aqua>/cb buy</aqua>.</gray>"
    require_sneak: true
    requires:
      all_permanent_blueprints:
        - "diamond_chestplate"
      min_level: 15
    unlock_effects:
      sound: "UI_TOAST_CHALLENGE_COMPLETE"
      sound_volume: 1.0
      sound_pitch: 1.0
      particle: "TOTEM_OF_UNDYING"
      particle_count: 25
      firework: true
      xp_levels: 2
      title: "<gold><bold>BLUEPRINT UNLOCKED</bold></gold>"
      subtitle: "<gray>You learned <white><blueprint_name></white></gray>"
      broadcast: "<gold>[Masterwork]</gold> <yellow><player></yellow> unlocked <white><blueprint_name></white>!"
    item:
      material: NETHER_STAR
      custom_model_data: 3001
      glowing: true
    extra:
      category: "armor"
      tradeable: true

  # ----------------------------------------------------------------------------
  # Diamond Pickaxe Blueprint (3-Use Mining Permit)
  # ----------------------------------------------------------------------------
  diamond_pickaxe_permit:
    blueprint: DIAMOND_PICKAXE
    name: "<gradient:#00AAFF:#00FFAA><bold>Diamond Pickaxe Mining Permit</bold></gradient>"
    lore:
      - "<gray>A certified guild permit allowing the forging"
      - "<gray>of heavy diamond excavators."
      - ""
      - "<yellow>Target:</yellow> <white>{blueprint_target}</white>"
      - "<yellow>Charges Remaining:</yellow> <aqua>{uses} crafts</aqua>"
      - ""
      - "<dark_gray>Right-click in hand to claim craft charges.</dark_gray>"
    permanent: false
    time: 0
    uses: 3
    price: 3500.0
    sell_price: 800.0
    rarity: "rare"
    station: CRAFTING_TABLE
    item:
      material: PAPER
      custom_model_data: 1042
      glowing: false
    extra:
      category: "tools"
```

---

## Core Configuration Parameters

Every entry under `singles:` supports the following configuration properties:

| Parameter | Data Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `blueprint` | String | *Mandatory* | The target recipe output, material name (`DIAMOND_SWORD`), potion effect (`potion:strong_strength`), enchantment (`enchantment:sharpness` or tiered `enchantment:sharpness@4`), or custom item identifier (`ia:weapons:ruby_sword`, `nexo:mythril_axe`). |
| `max_level` | Integer | `0` (Unlimited) | For enchantment blueprints, optional maximum enchantment level cap (`>= 1`, unbounded above to support over-vanilla levels like Sharpness VI or X). Equivalent to inline `@level` syntax (`enchantment:sharpness@4`). |
| `name` | String | Material Name | The display name shown in item tooltips and inventory menus. Supports MiniMessage tags (`<gradient:...>`, `<bold>`) and legacy color codes (`&6`, `&l`). |
| `lore` | List<String> | Automatic | Tooltip lore lines describing the blueprint. Supports MiniMessage tags and dynamic placeholders (`{uses}`, `{time}`, `{price}`, `{max_level_roman}`, `{station}`). |
| `permanent` | Boolean | `true` | If `true`, the blueprint provides permanent, unlimited craft access once unlocked. |
| `uses` | Integer | `0` | Finite number of craft/smelt/brew operations allowed. `0` indicates unlimited uses. Only evaluated when `permanent: false`. |
| `time` | String / Long | `0` | Duration of crafting access starting from unlock timestamp (e.g. `1h`, `7d`, `45m`). `0` indicates no time expiration. |
| `price` | Double | `0.0` | Purchase price when buying this blueprint via `/cb buy <id>` or integrated Vault economy shops. |
| `sell_price` | Double | `0.0` | Sell value credited to the player when selling this blueprint via `/cb sell`. |
| `rarity` | String | `null` | Canonical rarity ID defined in `rarities:` (`config.yml` or modular `configs/*.yml`), such as `common`, `rare`, `epic_elite`, `legendary`, or `mythic`. **Never declare `rarity_order` on blueprints**—order and colors are centralized in `rarities:`. |
| `station` | String | `ANY` | Constrains the blueprint to a specific workstation type: `CRAFTING_TABLE`, `BLAST_FURNACE`, `SMOKER`, `FURNACE`, `STONECUTTER`, `BREWING_STAND`, `ANVIL`, `ENCHANTING_TABLE`, or `ANY`. |
| `requires` | Map | `null` | Optional AND/OR unlock prerequisites (`all_permanent_blueprints`, `any_permanent_blueprint`, `permission`, `all_permissions`, `any_permission`, `all_groups`, `any_group`, `min_level`, `min_unlocked_count`, `min_balance`, `papi_conditions`) required before redeeming or buying (`/cb buy`) the blueprint. |
| `obtain_hint` | String | `null` | Optional MiniMessage discovery hint surfaced inside the `/cb info` Discovery Compass alongside auto-derived `/cb buy` price, loot table sources, and prerequisites. |
| `require_sneak` | Boolean | Global | Per-blueprint override for accidental redemption protection. When `true`, players must hold Sneak while right-clicking to redeem. Falls back to `redeem.require-sneak` in `config.yml`. |
| `unlock_effects` | Map | Global | Optional unlock feedback and progression rewards (`sound`, `particle`, `title`, `subtitle`, `actionbar`, `broadcast`, `firework`, `xp`, `xp_levels`, `money`, `commands`, `trigger_without_benefit`). Falls back to `redeem.default-unlock-effects`. |
| `shop` | String \| Boolean \| Map | Auto | Flat 1-level category routing for `/cb shop` (`"weapons"`, `false` to hide, or `{ category, order, featured, hidden, slot, badge }`). Inheritable from `templates:` and `default:`. |
| `item` | Map | Domain Default | Configures the physical `ItemStack` visual appearance (`material`, `custom_model_data`, `item_model`, `glowing`). |
| `template` / `templates` | String / List | `null` | Mixin template reference(s) inherited from `templates/` or parent folders. |
| `extra` | Map<String, Any> | `{}` | Extensible sandbox dictionary for custom metadata (PAPI placeholders, PDC tags, and dynamic lore variables). |

!!! note "Station Constraints vs. Output Matching"
    If an item can be produced at multiple stations (such as smelting iron ore in a standard Furnace or a Blast Furnace), setting `station: BLAST_FURNACE` will strictly restrict the recipe to Blast Furnaces while allowing standard furnace operations to remain untouched or governed by separate rules.

---

## Dynamic Lore Placeholders

CraftingBlueprints automatically interpolates dynamic `{placeholder}` tokens inside your `lore:` lines upon item creation and GUI rendering:

### Built-in System Placeholders

| Placeholder | Replacement Description | Example Output |
| :--- | :--- | :--- |
| `{id}` / `{blueprint_id}` | The unique identifier key of the blueprint. | `netherite_chestplate_blueprint` |
| `{blueprint_target}` / `{target}` | The target recipe output or material name. | `NETHERITE_CHESTPLATE` |
| `{target_display}` | Humanized target label (including Roman level caps for tiered enchantments). | `Sharpness IV` |
| `{max_level}` | Numeric enchantment level cap (`Unlimited` when uncapped). | `4` |
| `{max_level_roman}` | Roman numeral enchantment level cap (`I`–`X`, Arabic above 10). | `IV` |
| `{station}` | Configured workstation scope label. | `ANVIL`, `ENCHANT_TABLE`, `ANY` |
| `{bname}` | The formatted display name of the blueprint. | `Netherite Chestplate Blueprint` |
| `{uses}` | The configured or remaining number of craft uses. | `3` |
| `{time}` | The configured or remaining duration. | `7d`, `1h 30m` |
| `{price}` | The configured purchase price formatted to two decimals. | `25000.00` |
| `{sell_price}` | The configured sell price formatted to two decimals. | `6250.00` |
| `{rarity}` | The formatted MiniMessage display string from the `rarities:` registry. | `<gold>Legendary</gold>` |
| `{rarity_id}` | The canonical uppercase rarity identifier. | `LEGENDARY` |
| `{permanent}` | Localized boolean indicating permanent unlock status. | `Permanent`, `Temporary` |
| `{ownership}` | Localized effective ownership state (`Bound` / `Shareable`) honoring per-blueprint `ownership:`. | `Bound`, `Shareable` |

---

## Centralized & Modular Rarity Registry (`rarities:`)

Rarities are first-class citizens managed centrally in `config.yml` under `rarities:` and/or inside any modular `.yml`/`.yaml` file in `configs/` (such as `configs/rarities.yml` or `configs/presets/<id>/rarities.yml`):

```yaml
rarities:
  common:
    display: "<white>Common</white>"
    color: "#A1A1AA"   # Optional: auto-extracted from display MiniMessage if omitted
    order: 1           # Optional: defaults to YAML declaration order
  epic_elite:
    display: "<gradient:#C084FC:#F472B6>Epic+</gradient>"
    color: "#E879F9"
    order: 5
  mythic:
    display: "<gradient:#00F5FF:#FF4DFF>Mythic</gradient>"
    color: "#00F5FF"
    order: 7
```

* **Short Form**: Simple declarations like `common: "<white>Common</white>"` are also accepted.
* **Single Source of Truth**: Blueprints reference a rarity ID solely via root `rarity: <id>` (never `rarity_order`).
* **Graceful Validation**: Referencing an unregistered rarity ID never crashes loading; `/cb validate` emits a non-fatal lint warning with a closest-match suggestion. Legacy `extra.rarity` / `extra.rarity_tier` attributes remain supported as backwards-compatible fallbacks.

---

## Unlock Prerequisites (`requires:`)

Single blueprints, packages, and mystery scrolls can declare rich **AND/OR** unlock prerequisites that players must satisfy before redeeming the physical item or purchasing via `/cb buy`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  netherite_sword_master:
    blueprint: NETHERITE_SWORD
    permanent: true
    requires:
      # Blueprint prerequisites (permanent ownership required)
      all_permanent_blueprints:
        - "diamond_sword"             # Must own ALL listed targets/catalog IDs permanently (AND)
      any_permanent_blueprint:
        - "netherite_ingot"           # Must own AT LEAST ONE listed target/ID permanently (OR)
        - "ancient_debris_smelt"

      # Permission prerequisites
      permission: "ranks.master"      # Single permission node (AND)
      all_permissions:
        - "quests.blacksmith.done"    # Must possess ALL listed permissions (AND)
      any_permission:
        - "vip.tier2"                 # Must possess AT LEAST ONE listed permission (OR)
        - "guild.forgemaster"

      # Group prerequisites (CraftingBlueprints groups, Vault, & LuckPerms group.<id>)
      all_groups:
        - "blacksmith"                # Must belong to EVERY listed group (AND)
      any_group:
        - "veteran"                   # Must belong to AT LEAST ONE listed group (OR)
        - "elite"

      # Progression, economy & PlaceholderAPI checks (all non-consuming / read-only)
      min_level: 30                   # Minimum Minecraft XP level
      min_unlocked_count: 15          # Minimum total active unlocked blueprints
      min_balance: 10000.0            # Minimum Vault balance (read-only; never deducted)
      papi_conditions:
        - "%player_level% >= 30"
        - "%luckperms_primary_group_name% == blacksmith"
```

* **Permanent-Access Equivalence & Enchantment Subsumption**: Blueprint prerequisites (`all_permanent_blueprints` / `any_permanent_blueprint`) are satisfied if the player has **permanent** access via any authoritative source—their personal permanent list, an active permission group (`craftingblueprints.group.<id>`), or global default unlocks. Timed or finite-use blueprints do **not** satisfy permanent blueprint requirements. For tiered enchantments, permanently owning an uncapped enchantment (`sharpness`) or a higher cap (`sharpness@5`) automatically satisfies lower caps (`sharpness@4`).
* **Top-Level Scope Rule for Packages & Mysteries**: Prerequisites are evaluated **exclusively on the top-level item** being redeemed or purchased. Child blueprints inside a `packages:` bundle or `mysteries:` pool do **not** have their own `requires:` checked during parent redemption, allowing bundles and crates to intentionally grant gated schematics.
* **Safe PlaceholderAPI Conditions (`papi_conditions`)**: Supports `==`, `!=`, `>=`, `<=`, `>`, `<`, `contains`, and `!contains` operators. Operators are parsed before placeholder expansion and unresolved `%...%` tokens fail closed so conditions cannot be bypassed.
* **Cycle & Deadlock Detection**: `/cb validate` and `/cb reload` automatically run cycle detection across `all_permanent_blueprints` and AND/OR reachability deadlock checks across `any_permanent_blueprint`, warning immediately if an unsolvable unlock chain exists.

---

## Safe Redemption, Ownership Override, Unlock Effects & Rewards (`require_sneak`, `ownership`, `unlock_effects`)

All three blueprint types (`singles:`, `packages:`, `mysteries:`) and reusable `templates:` support:

* **`require_sneak: true | false`**: Prevents accidental consumption when holding a blueprint item—players must hold Sneak (`Shift`) while right-clicking to redeem. When omitted on a blueprint, falls back to global `redeem.require-sneak` in `config.yml`.
* **`ownership: true | false`**: Overrides global `items.ownership.enabled` for individual blueprints or templates:
  * **`ownership: false`**: Physical items of this blueprint **never** auto-bind an owner on pickup, drop, or inventory click, and are freely tradeable, redeemable, and sellable by any player—even when global ownership is enabled.
  * **`ownership: true`**: Physical items acquire ownership and enforce non-owner redemption/sale protection (honoring `items.ownership.assign-on-*`, `items.ownership.block-*-by-non-owner`, and `craftingblueprints.item.ownership.bypass`), even if global `items.ownership.enabled` is `false`.
* **`unlock_effects:`**: Plays native audio-visual feedback and optionally grants progression or economy rewards when a player unlocks the blueprint via right-click redemption or direct `/cb buy`:
  * **Audio & Particles**: `sound`, `sound_volume`, `sound_pitch`, `particle`, `particle_count` (clamped `1..100`, automatically mapped across Minecraft 1.18–1.21+ particle aliases).
  * **Messages & Announcements**: `title`, `subtitle`, `actionbar`, and server-wide `broadcast` (MiniMessage strings supporting `<player>`, `<blueprint_name>`, `<blueprint_id>`, `<xp>`, `<xp_levels>`, and `<money>`).
  * **Celebratory Firework**: `firework: true` spawns a zero-damage celebratory firework that never harms nearby players, mobs, item frames, or paintings.
  * **Progression & Economy Rewards**: `xp` (raw XP points, `0..1,000,000`), `xp_levels` (whole XP levels, `0..1,000`), `money` (deposited via Vault when active), and `commands:` (ordered list of console commands supporting `<player>`, `%player%`, `<uuid>`, `<blueprint_id>`, and `<blueprint_name>`).
  * **No-Benefit Guard (`trigger_without_benefit`)**: Defaults to `true`. Set `trigger_without_benefit: false` to restrict effects and rewards strictly to redemptions that actually grant new progression benefit (preventing players from farming rewards on duplicate physical blueprints they already permanently own). Independently, `/cb buy` rejects purchasing a single or package when all included blueprints are already permanently owned.
  * Global defaults can be defined under `redeem.default-unlock-effects` in `config.yml`.

---

## Declarative Economy & Trade Policy (`economy:`)

Beyond simple `price` and `sell_price` numbers, `singles:`, `packages:`, `mysteries:`, and reusable `templates:` can declare an `economy:` policy block controlling **explicit buyability/sellability**, **purchase-only or sale-only prerequisites**, **multi-currency pricing**, **composite multi-costs**, **per-player purchase limits & cooldowns**, **rank discounts/bonuses**, **world & time-window guards**, and **delivery overrides**:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  arcane_anvil_blueprint:
    blueprint: ANVIL
    permanent: false
    uses: 3
    price: 500.0
    sell_price: 5.0
    ownership: true
    economy:
      currency: "vault"               # Default currency for both buy and sell (optional)
      buy:
        enabled: true                 # Explicit toggle independent of price > 0 (allows free claims at price: 0)
        currency: "vault"             # Primary buy currency override
        extra_costs:                  # Additional composite costs charged atomically alongside primary price
          - currency: "item:EMERALD"
            amount: 5
          - currency: "xp_levels"
            amount: 10
        max_purchases: 2              # Per-player cap (alias: max_purchases_per_player; 0 = unlimited)
        cooldown: "1h"                # Minimum elapsed time between purchases by the same player
        limit_period: "24h"           # Rolling reset window (0 = lifetime cap)
        limit_group: "daily_forge"    # Shared quota & cooldown bucket across multiple blueprints
        limit_overrides:              # Per-group or per-permission limit/cooldown overrides
          - group: "vip"
            max_purchases: 5          # Use 0 for unlimited override
            cooldown: "15m"
        mode: DIRECT_UNLOCK           # Overrides global economy.buy.default-mode (DIRECT_UNLOCK | PHYSICAL_ITEM)
        allow_as_item: false          # Overrides global economy.buy.allow-as-item (blocks --item resale)
        allow_if_owned: false         # Allow repeat physical --item purchases even if permanently owned
        bind_owner: true              # Immediately stamps buyer UUID on physical item purchase
        hidden: false                 # Hide from /cb buy tab-completion while remaining purchasable by ID
        worlds: ["world", "market"]   # Case-insensitive world whitelist for purchasing
        available_from: "2026-10-01"  # Optional ISO-8601 UTC start date/timestamp
        available_until: "2026-10-31" # Optional ISO-8601 UTC end date/timestamp
        denial_message: "<gold>Requires <yellow>VIP</yellow> rank to buy this schematic.</gold>"
        requires:                     # Purchase-only prerequisites (do NOT block redeeming a gifted scroll!)
          any_group: ["vip", "mvp"]
        discounts:                    # Lowest resulting price wins
          - group: "mvp"
            percent: 20               # Or multiplier: 0.8
      sell:
        enabled: true                 # Explicit toggle independent of sell_price
        currency: "xp_levels"         # Payout currency override (can differ from buy currency)
        use_default_price_ratio: false
        mystery_fallback_only: false  # If true, blocks manual /cb sell while keeping Mystery duplicate refunds active
        worlds: ["market"]
        denial_message: "<red>Only merchants may sell this blueprint.</red>"
        requires:
          permission: "server.merchant"
        bonuses:                      # Highest resulting payout wins
          - permission: "server.merchant"
            percent: 25               # Or multiplier: 1.25
```

### Convenience Shorthands & Opt-In Mode
* **Shorthands**: Root aliases `buyable: true|false`, `sellable: true|false`, `buy_requires: { ... }`, `sell_requires: { ... }`, and boolean forms `economy.buy: false` / `economy.sell: false` normalize directly into the canonical `economy:` structure and compose seamlessly across templates.
* **Separate Purchase vs. Redemption Gating**: Placing rank/group gates under `economy.buy.requires` restricts **who can buy** the blueprint from `/cb buy`, while still allowing other players to redeem a physical scroll if gifted or found in world loot.
* **Strict Opt-In Shop Mode**: Set `economy.buy.require-explicit-enabled: true` or `economy.sell.require-explicit-enabled: true` in `config.yml` so blueprints with reference `price` values are only buyable/sellable when `economy.buy.enabled: true` / `economy.sell.enabled: true` is explicitly declared.

---

## Declarative Shop Category Routing (`shop:`)

Any `singles`, `packages`, `mysteries`, `templates`, `default`, or `file_default` entry can declare an optional `shop:` block to control how buyable blueprints appear inside the built-in `/cb shop` GUI (100% supported in both Base and Extended editions):

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  # Shorthand: assign directly to a flat 1-level category
  iron_sword_blueprint:
    blueprint: IRON_SWORD
    price: 500.0
    shop: "weapons"

  # Full configuration block (inherits category from templates/default if omitted)
  netherite_sword_blueprint:
    blueprint: NETHERITE_SWORD
    price: 25000.0
    shop:
      category: "weapons"             # Flat 1-level ID (no nested '/' paths)
      order: 10                       # Sort priority within category (lower first; default 1000)
      featured: true                  # Highlighted in the FEATURED quick filter
      hidden: false                   # Set true (or `shop: false`) to hide from /cb shop
      slot: null                      # Optional fixed slot (0..44) inside the category grid
      badge: "<gold>★ TOP</gold>"     # Optional promotional MiniMessage badge

  # Hide from /cb shop while keeping /cb buy functional
  secret_admin_scroll:
    blueprint: BEACON
    price: 99999.0
    shop: false
```

* **Flat 1-Level Categories**: Category IDs must be single-level slugs (`^[a-z0-9_-]+$`, e.g. `weapons`, `potions`, `raid_gear`). Nested paths containing `/` are not supported and emit a validation warning.
* **Automatic Categorization**: Buyable blueprints without a `shop:` block are automatically routed according to `ux.shop.unassigned-buyables-mode` (`AUTO_STATION` by default, or `OPT_IN`, `UNCATEGORIZED`, `AUTO_FOLDER`). See [In-Game Menus, Shop & Catalog](../mechanics/menus-and-catalog.md) and—for custom category cards and shop layouts—[Built-In Views, Widgets & Custom Shops (Extended)](../extended/custom-menus-views-and-shop.md).

### Custom Placeholders (`extra:`)

Any key-value pair defined under `extra:` can be directly referenced in your lore using `{key}`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  alchemist_flask:
    blueprint: POTION
    lore:
      - "<gray>Item Grade:</gray> <gold>{tier}</gold>"
      - "<gray>Requires Level:</gray> <aqua>{min_level}</aqua>"
    extra:
      tier: "MYTHIC"
      min_level: 45
```

When generated, `{tier}` resolves to `MYTHIC` and `{min_level}` resolves to `45`.

---

## Physical Item Representation (`item:` block)

In **CraftingBlueprints Standard Edition**, physical blueprint items delivered to players are standard Minecraft items. You can customize their physical presentation using the `item:` block:

```yaml
item:
  material: NETHER_STAR                # Bukkit Material name
  custom_model_data: 3001              # Integer for 1.18–1.21.3 Resource Packs (ItemsAdder, Nexo, Oraxen)
  item_model: "my_server:blueprint_bp" # Optional 1.21.4+ / 26.x NamespacedKey item_model component
  glowing: true                        # Enchantment glint without displaying enchantment text
```

!!! note "Modern `item_model` Support (Minecraft 1.21.4+)"
    `item_model` accepts a `namespace:key` model identifier for modern Minecraft 1.21.4+ and 26.x resource packs. On older servers (`1.18.2`–`1.21.3`), `item_model` is gracefully ignored so the same YAML file remains cross-version compatible alongside `custom_model_data`.

### Material Fallback Defaults

If the `item:` block or `item.material` is omitted:

- **Single Blueprints**: Defaults to `PAPER`.
- **Package Blueprints**: Defaults to `BOOK`.
- **Mystery Scrolls**: Defaults to `SPONGE`.

```mermaid
flowchart LR
    subgraph Item["Standard Edition Physical Item Structure"]
        direction TB
        M["<b>Material:</b> <code>NETHER_STAR</code>"]
        C["<b>CustomModelData:</b> <code>3001</code>"]
        G["<b>Enchantment Glint:</b> <code>true</code>"]
    end
    subgraph PDC["PersistentDataContainer (PDC Tags)"]
        direction TB
        P1["<code>craftingblueprints:blueprint</code>"]
        P2["<code>craftingblueprints:tier = 'LEGENDARY'</code>"]
    end

    Item --- PDC
```

!!! tip "Custom Resource Packs & ItemsAdder / Nexo"
    By setting `material: PAPER` (or any utility material) and combining it with `custom_model_data`, you can assign custom 2D textures, 3D scroll models, or antique parchment sprites from your server's resource pack.

---

## The Hierarchical Defaults Engine

To eliminate boilerplate repetition across large networks, CraftingBlueprints provides a two-level defaults cascading engine:

```mermaid
flowchart TD
    D1["<b>1. Root Directory Default</b><br/><code>default:</code> block in root <code>blueprints/</code>"]
    D2["<b>2. Subfolder Default</b><br/>Cascading <code>default:</code> block in category folder"]
    D3["<b>3. File Default</b><br/><code>file_default:</code> block applied in active YAML"]
    D4["<b>4. Local Blueprint Definition</b><br/>Explicit keys declared directly on blueprint"]

    D1 --> D2
    D2 --> D3
    D3 --> D4
```

### 1. Folder Defaults (`default:`)
A `default:` block declared in **any** `.yml` file within a directory cascades down to all blueprints in that directory and its nested subfolders:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# blueprints/weapons/defaults.yml
default:
  price: 5000.0
  sell_price: 1250.0
  item:
    material: PAPER
    glowing: true
  extra:
    category: "weapons"
```

Every blueprint defined inside `blueprints/weapons/` (such as `swords.yml`, `axes.yml`) automatically inherits `price: 5000.0`, `material: PAPER`, `glowing: true`, and `category: "weapons"` unless explicitly overridden.

### 2. File Defaults (`file_default:`)
A `file_default:` block applies **only** to the blueprints inside that specific file, overriding any inherited folder default:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# blueprints/weapons/legendary_axes.yml
file_default:
  price: 25000.0
  extra:
    tier: "LEGENDARY"
    category: "axes"
```

### 3. Severing Inheritance (`inherit: false`)
If a subfolder or file represents special content (such as event items, admin tools, or free quest rewards), you can sever the inheritance chain:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# blueprints/weapons/admin_items.yml
file_default:
  inherit: false    # Discards all inherited folder defaults
  price: 0.0        # Starts with a completely clean state
  extra:
    category: "admin"
```

---

## Looking for In-Game Map Graphics?

!!! tip "Map Blueprints & Theme Presets (Standard & Extended)"
    CraftingBlueprints allows rendering blueprints as high-resolution architectural schematics directly on in-game Minecraft maps (`Material.FILLED_MAP`).
    
    * **Standard Edition**: Choose from **26 pre-calibrated themes** (`map: { theme: steel }`) to give each blueprint tier an authentic look (Steel, Verdigris, Technical, Amethyst, Royal, Rainbow Astral). Explore the [Map Blueprints & Themes Guide](map-themes.md) for full configuration steps, tier recommendations, and a complete visual gallery.
    * **Extended Edition**: Unlocks deep, layer-by-layer technical drafting customization (custom background PNGs, bespoke Guilloché security frames, custom wax seals, temporal capsules, and Bayer gradient typography). See the [Technical Drafting Engine Overview](../extended/drafting-overview.md).

---

## Validating & Auto-Fixing Blueprint Configurations

Never restart your production server or guess syntax validity. Use the non-destructive validation CLI:

```text
/cb validate
```

### What `/cb validate` Performs:

1. **Recursive Syntax Verification**: Checks all `.yml` files in `blueprints/` for proper YAML formatting and indentation.
2. **Material & Recipe Resolution**: Verifies that every `blueprint:` target exists on your server version and detects typos.
3. **Collision & Dependency Detection**: Confirms that blueprint IDs are unique across all files and folders (enforcing the 255-character ID limit), checks for unregistered `rarity:` IDs with closest-match hints, and detects circular `all_permanent_blueprints` chains and unsolvable AND/OR `any_permanent_blueprint` deadlocks.
4. **Template & Cross-Version Composite Integrity**: Verifies that all referenced mixin templates exist within their lexical scope, and cleanly skips any package or mystery that loses all (or strictly more than half) of its children due to Minecraft version incompatibility.
5. **Zero Database Modifications**: Runs purely in-memory as a dry-run check without updating your database or interrupting active gameplay.

### Automatic Legacy YAML Migration (`/cb validate --fix`)

If `/cb validate` reports deprecated `map:` visual keys or legacy frame aliases in your blueprint files, you can safely auto-migrate them in place:

```text
/cb validate --fix
```

* Preserves all YAML formatting and comments.
* Creates timestamped safety backups in `plugins/CraftingBlueprints/backups/blueprints/` (retaining the latest 10 snapshots) before writing atomically.
* Re-runs validation automatically afterward so you can confirm zero remaining warnings.
