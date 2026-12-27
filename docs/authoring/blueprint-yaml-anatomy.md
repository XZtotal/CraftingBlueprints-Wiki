# Declarative YAML Anatomy & Physical Items

CraftingBlueprints provides a 100% declarative, file-managed configuration system for defining custom crafting schematics. All blueprint definitions are authored in YAML files placed inside your server's `plugins/CraftingBlueprints/blueprints/` directory.

The engine recursively scans this directory and all nested subfolders in deterministic alphabetical order, compiling blueprints into memory and synchronizing them with your storage database.

!!! note "Bundled Example Files Are Skipped Automatically"
    Any file matching `example_*`, `example-*`, `*.example.yml`, or `*.example.yaml` (case-insensitive) is automatically ignored at runtime so bundled templates never affect live servers. Copy or rename `blueprints/example_blueprints.yml` (for example, to `blueprints/my_blueprints.yml`) to activate it.

---

## Anatomy of a Blueprint File

A blueprint configuration file can declare single blueprints (`singles:`), bundled packs (`packages:`), and randomized mystery scrolls (`mysteries:`), along with reusable templates (`templates:`) and directory-wide defaults (`default:`, `file_default:`).

Here is a complete example declaring two distinct single blueprints:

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
    station: smithing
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
    station: crafting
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

| Parameter | Type *(Default)* | Description |
| :--- | :--- | :--- |
| `blueprint` | String *(Required)* | Target material (`DIAMOND_SWORD`), potion (`potion:strong_strength`), enchantment (`enchantment:sharpness` or `enchantment:sharpness@4` — use `enchantment:`, not `enchant:`), or custom item (`ia:weapons:ruby_sword`, `nexo:mythril_axe`). |
| `max_level` | Int *(`0` / Unlimited)* | Maximum enchantment level cap (`>= 1`, supports over-vanilla levels). Equivalent to inline `@level` syntax. |
| `name` | String *(Material)* | Display name shown on items and menus. Supports MiniMessage tags and legacy `&` color codes. |
| `lore` | List\<String\> *(Auto)* | Tooltip lore lines supporting MiniMessage and placeholders (`{blueprint_target}`, `{uses}`, `{time}`, `{price}`, `{max_level_roman}`, `{station}`, `{owner}`). |
| `permanent` | Boolean *(`true`)* | When `true`, grants unlimited permanent crafting access once unlocked. |
| `uses` | Int *(`0`)* | Finite number of craft/smelt/brew operations (`0` = unlimited). Evaluated when `permanent: false`. |
| `time` | String \| Long *(`0`)* | Access duration from unlock (e.g. `1h`, `7d`, `1d12h`, `1mo`, `1y`, or raw ms; `0` = no expiration). |
| `price` | Double *(`0.0`)* | Primary purchase price for `/cb buy <id>` and `/cb shop`. |
| `sell_price` | Double *(`0.0`)* | Sell payout when selling the physical blueprint via `/cb sell`. |
| `rarity` | String *(`null`)* | Canonical rarity ID from `rarities:` (`config.yml` / `configs/*.yml`). Never declare `rarity_order` on blueprints. |
| `station` | String *(`any`)* | Restricts the blueprint to one canonical workstation: `any`, `crafting`, `smithing`, `furnace`, `blast_furnace`, `smoker`, `campfire`, `stonecutter`, `anvil`, `enchant_table`, or `brewing_stand`. |
| `requires` | Map *(`null`)* | AND/OR unlock prerequisites (`all_permanent_blueprints`, `any_permanent_blueprint`, `all_permissions`, `any_permission`, `all_groups`, `any_group`, `min_level`, `min_unlocked_count`, `min_balance`, `papi_conditions`). |
| `obtain_hint` | String *(`null`)* | Optional MiniMessage hint displayed in `/cb info` alongside price, loot tables, and prerequisites. |
| `require_sneak` | Boolean *(Global)* | Requires holding Sneak while right-clicking to redeem. Falls back to `redeem.require-sneak` in `config.yml`. |
| `ownership` | Boolean *(Global)* | Overrides global `items.ownership.enabled` (which defaults to `false`). Controls owner binding and non-owner redemption/sale protection. |
| `unlock_effects` | Map *(Global)* | Unlock audio/visual feedback and rewards (`sound`, `particle`, `title`, `subtitle`, `actionbar`, `broadcast`, `firework`, `xp`, `xp_levels`, `money`, `commands`, `trigger_without_benefit`). |
| `economy` | Map *(`null`)* | Declarative purchase/sale trade policy (`currency`, `buy: { ... }`, `sell: { ... }`). |
| `shop` | Map *(Auto)* | Flat 1-level category routing for `/cb shop` (`{ category, order, featured, hidden, slot, badge }`). |
| `item` | Map *(Domain)* | Physical item appearance (`material`, `custom_model_data`, `item_model`, `glowing`). |
| `templates` | List\<String\> *(`null`)* | Ordered list of reusable template mixins inherited from `templates:` or parent folders. |
| `extra` | Map *(`{}`)* | Custom metadata exposed to PAPI placeholders, PDC tags, and `{key}` lore variables. |

!!! note "Station Constraints vs. Output Matching"
    If an item can be produced at multiple stations (such as smelting iron ore in a standard Furnace or a Blast Furnace), setting `station: blast_furnace` will strictly restrict the recipe to Blast Furnaces while allowing standard furnace operations to remain untouched or governed by separate rules.

---

## Dynamic Lore Placeholders

CraftingBlueprints automatically interpolates dynamic `{placeholder}` tokens inside your `lore:` lines upon item creation and GUI rendering:

### Built-in System Placeholders

| Placeholder | Replacement Description | Example Output |
| :--- | :--- | :--- |
| `{id}` / `{blueprint_id}` | The unique identifier key of the blueprint. | `netherite_chestplate_blueprint` |
| `{blueprint_name}` | The formatted display name of the blueprint (falls back to ID if unnamed). | `Netherite Chestplate Blueprint` |
| `{blueprint_target}` | The target recipe output or material name. | `NETHERITE_CHESTPLATE` |
| `{target_display}` | Humanized target label (including Roman level caps for tiered enchantments). | `Sharpness IV` |
| `{rarity}` | The formatted MiniMessage display string from the `rarities:` registry. | `<gold>Legendary</gold>` |
| `{rarity_id}` | The canonical uppercase rarity identifier. | `LEGENDARY` |
| `{max_level}` | Numeric enchantment level cap (empty when uncapped). | `4` |
| `{max_level_roman}` | Roman numeral enchantment level cap (`I`–`X`, Arabic above 10). | `IV` |
| `{station}` | Configured workstation scope label. | `ANVIL`, `ENCHANT_TABLE`, `ANY` |
| `{permanent}` | Localized boolean indicating permanent unlock status. | `True`, `False` |
| `{time}` | The configured duration (`0` when unlimited). | `7d`, `1h 30m` |
| `{uses}` | The configured number of craft uses (`0` when unlimited). | `3` |
| `{blueprints_count}` | Number of single blueprints contained in a package (`1` on singles, `0` on mysteries). | `5` |
| `{pool_size}` | Number of weighted reward entries in a mystery scroll (`0` on singles/packages). | `4` |
| `{price}` | The configured purchase price. | `25000.00` |
| `{sell_price}` | The configured sell price. | `6250.00` |
| `{buyable}` | Localized boolean indicating whether the blueprint is currently buyable. | `True`, `False` |
| `{sellable}` | Localized boolean indicating whether the blueprint is currently sellable. | `True`, `False` |
| `{ownership}` | Localized effective ownership state honoring per-blueprint `ownership:` and global `items.ownership.enabled`. | `True`, `False` |
| `{owner}` | Bound player username when owned, or the localized unassigned label when unowned. | `Steve`, `Unassigned` |

### Dynamic Ownership Lore & Conditional Line Prefixes

Global item ownership (`items.ownership.enabled` in `config.yml`) defaults to `false`. When ownership is active on an item:

* **Conditional Prefixes (`{?has_owner}` / `{?!has_owner}`)**: Prefix any custom `lore:` line with `{?has_owner}` to render that line **only when the item has a bound owner**, or `{?!has_owner}` to render it **only when unowned**:
  ```yaml
  # yaml-language-server: $schema=./blueprint.schema.json
  singles:
    guild_sword_blueprint:
      blueprint: DIAMOND_SWORD
      ownership: true
      lore:
        - "<gray>A guild-registered forging schematic.</gray>"
        - "{?has_owner}<yellow>Bound Owner:</yellow> <white>{owner}</white>"
        - "{?!has_owner}<green>Unbound — right-click or pick up to claim.</green>"
  ```
* **Automatic Default Owner Line**: For blueprints using default (non-custom) lore, the localized owner line (`item.owner.line`) is automatically appended whenever the item is bound to a player.
* **Live Lore Refresh**: Physical item lore automatically re-renders whenever ownership is assigned (pickup, drop, inventory click, `bind_owner`, or API) or cleared (`/cb item remove-owner`), while preserving display name, map ID, custom model data, `item_model`, and PDC metadata.

---

## Centralized & Modular Rarity Registry (`rarities:`)

Rarities are managed centrally in `config.yml` under `rarities:` and/or inside any modular `.yml`/`.yaml` file in `configs/` (such as `configs/rarities.yml` or `configs/presets/<id>/rarities.yml`). Every entry under `rarities:` **must** be a mapping object:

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

* **Mapping Object Required**: Each rarity entry must declare a mapping with `display` (and optional `color` and `order`). Bare string values are not supported.
* **Single Source of Truth**: Blueprints reference a rarity ID solely via root `rarity: <id>` (never `rarity_order`).
* **Graceful Validation**: Referencing an unregistered rarity ID never crashes loading; `/cb validate` emits a non-fatal lint warning with a closest-match suggestion.

---

## Unlock Prerequisites (`requires:`)

Single blueprints, packages, and mystery scrolls can declare **AND/OR** unlock prerequisites that players must satisfy before redeeming the physical item or purchasing via `/cb buy`:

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
      all_permissions:
        - "ranks.master"              # Must possess ALL listed permissions (AND)
        - "quests.blacksmith.done"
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
      papi_conditions:                # Must be a YAML list
        - "%player_level% >= 30"
        - "%luckperms_primary_group_name% == blacksmith"
```

* **Permanent-Access Equivalence & Enchantment Subsumption**: Blueprint prerequisites (`all_permanent_blueprints` / `any_permanent_blueprint`) are satisfied if the player has **permanent** access via any authoritative source—their personal permanent list, an active permission group (`craftingblueprints.group.<id>`), or global default unlocks. Timed or finite-use blueprints do **not** satisfy permanent blueprint requirements. For tiered enchantments, permanently owning an uncapped enchantment (`sharpness`) or a higher cap (`sharpness@5`) automatically satisfies lower caps (`sharpness@4`).
* **Top-Level Scope Rule for Packages & Mysteries**: Prerequisites are evaluated **exclusively on the top-level item** being redeemed or purchased. Child blueprints inside a `packages:` bundle or `mysteries:` pool do **not** have their own `requires:` checked during parent redemption, allowing bundles and crates to intentionally grant gated schematics.
* **Safe PlaceholderAPI Conditions (`papi_conditions`)**: Must be declared as a YAML list (single-string shorthand is not accepted). Supports `==`, `!=`, `>=`, `<=`, `>`, `<`, `contains`, and `!contains` operators. Operators are parsed before placeholder expansion and unresolved `%...%` tokens fail closed so conditions cannot be bypassed.
* **Bypass Permission**: Players explicitly granted `craftingblueprints.requirements.bypass` bypass all declarative `requires:` and custom condition checks (OP status alone does not grant an accidental bypass).
* **Cycle & Deadlock Detection**: `/cb validate` and `/cb reload` automatically run cycle detection across `all_permanent_blueprints` and AND/OR reachability deadlock checks across `any_permanent_blueprint`, warning immediately if an unsolvable unlock chain exists.

---

## Safe Redemption, Ownership Override, Unlock Effects & Rewards (`require_sneak`, `ownership`, `unlock_effects`)

All three blueprint types (`singles:`, `packages:`, `mysteries:`) and reusable `templates:` support:

* **`require_sneak: true | false`**: Prevents accidental consumption when holding a blueprint item—players must hold Sneak (`Shift`) while right-clicking to redeem. When omitted on a blueprint, falls back to global `redeem.require-sneak` in `config.yml`.
* **`ownership: true | false`**: Overrides global `items.ownership.enabled` (default `false`) for individual blueprints or templates:
  * **`ownership: false`**: Physical items of this blueprint **never** auto-bind an owner on pickup, drop, or inventory click, and are freely tradeable, redeemable, and sellable by any player—even when global ownership is enabled.
  * **`ownership: true`**: Physical items acquire ownership and enforce non-owner redemption/sale protection (honoring `items.ownership.assign-on-*`, `items.ownership.block-*-by-non-owner`, and `craftingblueprints.item.ownership.bypass`), even if global `items.ownership.enabled` is `false`.
* **`unlock_effects:`**: Plays native audio-visual feedback and optionally grants progression or economy rewards when a player unlocks the blueprint via right-click redemption or direct `/cb buy`:
  * **Audio & Particles**: `sound`, `sound_volume`, `sound_pitch`, `particle`, `particle_count` (clamped `1..100`, automatically mapped across Minecraft 1.18–26.x particle aliases).
  * **Messages & Announcements**: `title`, `subtitle`, `actionbar`, and server-wide `broadcast` (MiniMessage strings supporting `<player>`, `<blueprint_name>`, `<blueprint_id>`, `<xp>`, `<xp_levels>`, and `<money>`).
  * **Celebratory Firework**: `firework: true` spawns a zero-damage celebratory firework that never harms nearby players, mobs, item frames, or paintings.
  * **Progression & Economy Rewards**: `xp` (raw XP points, `0..1,000,000`), `xp_levels` (whole XP levels, `0..1,000`), `money` (deposited via Vault when active), and `commands:` (ordered list of console commands supporting `<player>`, `<uuid>`, `<blueprint_id>`, and `<blueprint_name>`).
  * **No-Benefit Guard (`trigger_without_benefit`)**: Defaults to `true`. Set `trigger_without_benefit: false` to restrict effects and rewards strictly to redemptions that actually grant new progression benefit (preventing players from farming rewards on duplicate physical blueprints they already permanently own). Independently, `/cb buy` rejects purchasing a single or package directly when all included blueprints are already permanently owned.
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
        max_purchases: 2              # Per-player cap (0 = unlimited)
        cooldown: "1h"                # Minimum elapsed time between purchases by the same player
        limit_period: "24h"           # Rolling reset window (0 = lifetime cap)
        limit_group: "daily_forge"    # Shared quota & cooldown bucket across multiple blueprints
        limit_overrides:              # Per-group or per-permission limit/cooldown overrides
          - group: "vip"
            max_purchases: 5          # Use 0 for unlimited override
            cooldown: "15m"
        mode: DIRECT_UNLOCK           # Overrides global economy.buy.default-mode (DIRECT_UNLOCK | PHYSICAL_ITEM)
        allow_as_item: false          # Overrides global economy.buy.allow-as-item (blocks --item resale)
        allow_if_owned: false         # Default null allows buying shareable physical copies; set false to block
        bind_owner: true              # Immediately stamps buyer UUID on physical item purchase
        hidden: false                 # Hide from /cb buy tab-completion while remaining purchasable by ID
        worlds: ["world", "market"]   # Case-insensitive world whitelist for purchasing
        available_from: "2026-10-01"  # Optional ISO-8601 UTC start date/timestamp
        available_until: "2026-10-31" # Optional ISO-8601 UTC end date/timestamp
        denial_message: "<gold>Requires <yellow>VIP</yellow> rank to buy this schematic.</gold>"
        requires:                     # Purchase-only prerequisites (do NOT block redeeming a gifted scroll!)
          any_group: ["vip", "mvp"]
        discounts:                    # Lowest resulting price wins (group, permission, percent)
          - group: "mvp"
            percent: 20
      sell:
        enabled: true                 # Explicit toggle independent of sell_price
        currency: "xp_levels"         # Payout currency override (can differ from buy currency)
        use_default_price_ratio: false
        mystery_fallback_only: false  # If true, blocks manual /cb sell while keeping Mystery duplicate refunds active
        worlds: ["market"]
        denial_message: "<red>Only merchants may sell this blueprint.</red>"
        requires:
          all_permissions:
            - "server.merchant"
        bonuses:                      # Highest resulting payout wins (group, permission, percent)
          - permission: "server.merchant"
            percent: 25
```

### Canonical Structure, Ownership & Opt-In Mode
* **Strict Mapping Structure**: `economy.buy` and `economy.sell` must always be declared as YAML mapping objects (for example, `economy: { buy: { enabled: false }, sell: { enabled: true } }`). Bare boolean forms and root economy aliases are not accepted.
* **Ownership & Repeat Physical Purchases**: `economy.buy.allow_if_owned` defaults to `null`, allowing players to purchase shareable physical blueprint copies even when they already permanently own the recipe (set `allow_if_owned: false` to block). However, non-Mystery blueprints (`singles` and `packages`) with effective `ownership: true` cannot be purchased as physical items (`--item` or `mode: PHYSICAL_ITEM`) because owner-bound blueprints cannot be shared.
* **Separate Purchase vs. Redemption Gating**: Placing rank/group gates under `economy.buy.requires` restricts **who can buy** the blueprint from `/cb buy`, while still allowing other players to redeem a physical scroll if gifted or found in world loot.
* **Strict Opt-In Shop Mode**: Set `economy.buy.require-explicit-enabled: true` or `economy.sell.require-explicit-enabled: true` in `config.yml` so blueprints with reference `price` values are only buyable/sellable when `economy.buy.enabled: true` / `economy.sell.enabled: true` is explicitly declared.

---

## Declarative Shop Category Routing (`shop:`)

Any `singles`, `packages`, `mysteries`, `templates`, `default`, or `file_default` entry can declare an optional `shop:` mapping block to control how buyable blueprints appear inside the built-in `/cb shop` GUI (supported in both Base and Extended editions):

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  # Assign to a flat 1-level category
  iron_sword_blueprint:
    blueprint: IRON_SWORD
    price: 500.0
    shop:
      category: "weapons"

  # Full configuration block (inherits category from templates/default if omitted)
  netherite_sword_blueprint:
    blueprint: NETHERITE_SWORD
    price: 25000.0
    shop:
      category: "weapons"             # Flat 1-level ID (no nested '/' paths)
      order: 10                       # Sort priority within category (lower first; default 1000)
      featured: true                  # Highlighted in the FEATURED quick filter
      hidden: false                   # Set true to hide from /cb shop
      slot: null                      # Optional fixed slot (0..44) inside the category grid
      badge: "<gold>★ TOP</gold>"     # Optional promotional MiniMessage badge

  # Hide from /cb shop while keeping /cb buy functional
  secret_admin_scroll:
    blueprint: BEACON
    price: 99999.0
    shop:
      hidden: true
```

* **Mapping Object Only**: `shop:` must be declared as a YAML mapping (`shop: { category: "weapons" }` or `shop: { hidden: true }`). Bare string or boolean shorthands are not accepted.
* **Flat 1-Level Categories**: Category IDs must be single-level slugs (`^[a-z0-9_-]+$`, e.g. `weapons`, `potions`, `raid_gear`). Nested paths containing `/` are not supported and emit a validation warning.
* **Automatic Categorization**: Buyable blueprints without a `shop:` block are automatically routed according to `ux.shop.unassigned-buyables-mode` (`AUTO_STATION` by default, or `OPT_IN`, `UNCATEGORIZED`, `AUTO_FOLDER`). See [In-Game Menus, Shop & Catalog](../mechanics/menus-and-catalog.md) and—for custom category cards and shop layouts—[Built-In Views, Widgets & Custom Shops (Extended)](../extended/custom-menus-views-and-shop.md).

### Custom Placeholders (`extra:`)

Any key-value pair defined under `extra:` (no `properties:` alias) can be directly referenced in your lore using `{key}`:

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
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  relic_sword_blueprint:
    blueprint: NETHERITE_SWORD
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
    CraftingBlueprints can render blueprints as architectural schematics directly on in-game Minecraft maps (`Material.FILLED_MAP`).
    
    * **Standard Edition**: Choose from **25 built-in theme IDs** (`map: { theme: steel }`) including 23 visual gallery presets (Steel, Verdigris, Technical, Amethyst, Royal, Rainbow Astral, and more) plus `default` and `template`. Explore the [Map Blueprints & Themes Guide](map-themes.md) for full configuration steps, tier recommendations, and a complete visual gallery.
    * **Extended Edition**: Unlocks layer-by-layer map customization (custom background PNGs, custom corner frames, custom stamps, level badges, and gradient titles). See the [Technical Drafting Engine Overview](../extended/drafting-overview.md).

---

## Validating Blueprint Configurations

Never restart your production server or guess syntax validity. Use the non-destructive validation CLI (requires `craftingblueprints.admin.validate`):

```text
/cb validate [all|blueprints|menus]
```

### What `/cb validate` Performs:

1. **Recursive Syntax Verification**: Checks all `.yml` files in `blueprints/` for proper YAML formatting and indentation.
2. **Material & Recipe Resolution**: Verifies that every `blueprint:` target exists on your server version and detects typos.
3. **Collision & Dependency Detection**: Confirms that blueprint IDs are unique across all files and folders (enforcing the 255-character ID limit), checks for unregistered `rarity:` IDs with closest-match hints, and detects circular `all_permanent_blueprints` chains and unsolvable AND/OR `any_permanent_blueprint` deadlocks.
4. **Template & Cross-Version Composite Integrity**: Verifies that all referenced mixin templates exist within their lexical scope, and cleanly skips any package or mystery that loses all (or strictly more than half) of its children due to Minecraft version incompatibility.
5. **Zero Database Modifications**: Runs purely in-memory as a dry-run check without updating your database or interrupting active gameplay.

---

## Next Steps

* [Durability, Limits & Expiration](durability-and-limits.md) — Permanent, timed, finite-use, and hybrid blueprints.
* [Reusable Templates (Mixins)](reusable-templates.md) — Share visual, economy, and durability presets across files.
* [Blueprint Packs & Packages](blueprint-packages.md) and [Mystery Scrolls](mystery-scrolls.md) — Bundle unlocks and weighted loot rolls.
* [Custom Items & Third-Party SPI](custom-items-spi.md) — Target ItemsAdder, Nexo, Oraxen, MMOItems, and custom recipes.
* [IDE IntelliSense & Validation](ide-schema-validation.md) — Enable real-time YAML schema validation in VS Code or IntelliJ.
