# Economy, Placeholders & PDC Item Tags

In modern Minecraft networks, CraftingBlueprints is designed to interoperate seamlessly with the broader server ecosystem. Rather than locking features into an isolated silo, CraftingBlueprints provides three high-performance interoperability channels:

1. **Channel 1 (Multi-Currency Economy, Composite Costs & Limits)**: Buy and sell blueprints using Vault, vanilla XP/levels, physical/custom items, PlayerPoints, CoinsEngine, or custom Java SPI currencies—with atomic composite costs and per-player quotas/cooldowns.
2. **Channel 2 (PlaceholderAPI Expansion)**: Expose real-time player unlocks, remaining uses, expiration timers, and metadata to scoreboards, TAB lists, and custom menus.
3. **Channel 3 (PersistentDataContainer / PDC)**: Read and verify immutable NBT tags stamped directly into physical blueprint items without executing console commands.

```mermaid
flowchart LR
    Model["<b>CraftingBlueprints Model</b><br/>ID, Target, Duration, Uses,<br/>Permanence, price, sell_price"]
    PDC["<b>PDC Serialization</b><br/>Root Tag:<br/><code>craftingblueprints:blueprint</code>"]
    subgraph Targets["Storage &amp; Runtime Entities"]
        direction TB
        Items["<b>In-Game Items</b><br/>Tradeable physical scrolls, bundles &amp; maps"]
        Storage["<b>Database Storage</b><br/>SQLite BLOB / MySQL JSON column"]
    end

    Model --> PDC
    PDC --> Targets
```

---

## Channel 1: Multi-Currency Economy, Composite Costs & Purchase Limits

CraftingBlueprints provides a native **Multi-Currency Economy Engine** with optional soft-dependencies on **Vault**, **PlayerPoints**, and **CoinsEngine**, plus built-in vanilla currencies (`xp`, `xp_levels`, `item:<MATERIAL|custom_id>`) that work **even without Vault installed**.

### 1. Built-In Currencies & Global Aliases (`config.yml`)

| Currency Spec | Provider | Notes |
| :--- | :--- | :--- |
| `vault` *(default)* | Vault Economy | Uses any Vault-compatible economy plugin (EssentialsX, CMI, TNE, etc.). |
| `xp` | Vanilla XP Points | Exact vanilla Minecraft XP level-curve math (zero drift). |
| `xp_levels` *(alias: `levels`)* | Vanilla XP Levels | Whole Minecraft experience levels. |
| `item:<MATERIAL\|custom_id>` | Inventory Item Currency | Matches vanilla materials (e.g. `item:EMERALD`, `item:NETHER_STAR`) or custom items (`item:ia:ruby`, `item:nexo:coin`). Automatically skips CraftingBlueprints scrolls. |
| `playerpoints` | PlayerPoints *(softdepend)* | Deducts/deposits integer points via PlayerPoints. |
| `coinsengine:<id>` | CoinsEngine *(softdepend)* | Uses any CoinsEngine currency ID (e.g. `coinsengine:gems`). |
| `<custom_id>` | Custom `CurrencyProvider` SPI | Registered dynamically by third-party plugins via the [Developer API](developer-api.md). |

You can set the global default currency and define reusable named aliases in `config.yml`:

```yaml
economy:
  enabled: true
  default-currency: "vault"
  currencies:
    gems:
      provider: "coinsengine"
      currency: "gems"
      format: "<amount> Gems"
    emeralds:
      provider: "item"
      item: "EMERALD"
      format: "<amount>x Emerald"
  buy:
    enabled: true
    require-explicit-enabled: false
    allow-as-item: true
    default-mode: "DIRECT_UNLOCK"
  sell:
    enabled: true
    require-explicit-enabled: false
    default-price-ratio: 0.0
```

### 2. Configuring Prices, Composite Costs & Limits

Prices, currencies, composite `extra_costs`, and per-player limits are declared on any blueprint or reusable template in YAML:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  netherite_chestplate_blueprint:
    blueprint: "minecraft:netherite_chestplate"
    name: "<gradient:#434343:#000000><bold>Netherite Plate Blueprint</bold></gradient>"
    permanent: true
    price: 15000.0        # Primary buy cost
    sell_price: 3500.0    # Sell payout value
    rarity: "mythic"      # Canonical rarity ID from rarities: registry
    economy:
      buy:
        enabled: true
        currency: "vault"
        extra_costs:      # Charged atomically alongside primary price
          - currency: "item:EMERALD"
            amount: 5
          - currency: "xp_levels"
            amount: 10
        max_purchases: 1
        cooldown: "24h"
        limit_period: "7d"
        limit_group: "weekly_netherite"
        limit_overrides:
          - group: "vip"
            max_purchases: 3
            cooldown: "6h"
      sell:
        enabled: true
        currency: "vault"
    extra:
      tier: "S+"
      tradeable: true
```

- **Currency Precedence**: `economy.buy.currency` → `economy.currency` → `config.yml` `economy.default-currency` → `"vault"` (and identically for `economy.sell.currency`).
- **Two-Phase Atomic Composite Withdrawal**: When a blueprint defines `economy.buy.extra_costs`, CraftingBlueprints verifies currency availability and aggregated balances across **every** cost before withdrawing anything. If any withdrawal or delivery step fails mid-transaction, all previously deducted currencies are automatically refunded in reverse order.
- **Per-Player Quotas & Cooldowns**: Tracked directly inside the player's consolidated profile (zero extra SQL tables, zero bytes stored for unlimited blueprints). Supports lifetime caps (`limit_period: 0`), rolling windows (`limit_period: "24h"` / `"7d"`), shared quota buckets (`limit_group`), rank overrides (`limit_overrides`, where `max_purchases: 0` grants unlimited), bypass permission `craftingblueprints.buy.limits.bypass` (`default: false`), and `/cb economy reset-limits <player> [id|group:<id>|all]`.
- **Mystery Duplicate Refunds**: `MysteryDuplicatePolicy.FALLBACK_SELL_PRICE` automatically pays out in the mystery scroll's effective sell currency.

!!! tip
    Both `price` and `sell_price` support global scaling during preset deployment via `--price-scale <factor>` and `--sell-ratio <ratio>`. See [Admin Operations](admin-commands.md).

---

### 3. Purchasing Blueprints (`/cb buy`)

Players purchase blueprints using the `/cb buy` command:

```bash
/cb buy <blueprint_id> [--item]
```

- **Permission**: `craftingblueprints.buy` (granted by default); `--item` additionally checks `craftingblueprints.buy.item` and effective `allow_as_item`.
- **Direct Knowledge Unlock (Default)**: Unlocks the blueprint directly in the player's profile (unless `economy.buy.mode` or global `economy.buy.default-mode` is `PHYSICAL_ITEM`).
- **Physical Item Delivery (`--item`)**: Delivers an unredeemed physical blueprint item (respecting `economy.buy.bind_owner` and `ownership:`). Overflow items drop safely at `player.location`.

#### Purchase Execution Logic:

1. Validates that `<blueprint_id>` exists, is effectively buyable, and its primary currency is available.
2. Enforces `allow_as_item`, `economy.buy.worlds`, and `available_from` / `available_until` UTC time windows.
3. Verifies that the player's profile is fully loaded with no pending background tasks.
4. Evaluates purchase-only prerequisites (`economy.buy.requires`) and root unlock prerequisites (`requires:`).
5. Rejects repeat purchases if permanently owned (unless `allow_if_owned: true` on physical item purchases).
6. Enforces per-player `max_purchases` and `cooldown` (honoring `limit_overrides` and `craftingblueprints.buy.limits.bypass`).
7. Applies the best matching `economy.buy.discounts` modifier and fires cancellable `BlueprintBuyEvent` (see [Developer API](developer-api.md)).
8. Validates balances across the primary price and all `extra_costs`, withdraws atomically with reverse-order rollback on failure, delivers the blueprint, records purchase history when limits/cooldowns are configured, plays unlock effects/sound, and confirms the purchase.

---

### 4. Selling Blueprints (`/cb sell`)

Players can liquidate physical blueprint scrolls or vouchers for their configured sell currency:

```bash
/cb sell
```

- **Permission**: `craftingblueprints.sell` (granted by default).
- **Execution Workflow**:
    1. Inspects the `ItemStack` held in the player's main hand and authenticates its PersistentDataContainer tag.
    2. Enforces ownership protection according to the blueprint's effective `ownership:` setting (honoring `craftingblueprints.item.ownership.bypass`).
    3. Evaluates effective sellability (`economy.sell.enabled`, `mystery_fallback_only`, `sell_price` or `default-price-ratio`), `economy.sell.worlds`, `economy.sell.requires`, and `economy.sell.bonuses`.
    4. Verifies the blueprint's effective sell currency is available and fires cancellable `BlueprintSellEvent`.
    5. Removes 1 unit of the item from the main hand, deposits the payout in the resolved sell currency (restoring the item if deposit fails), and confirms the transaction.

---

### 5. Built-In Blueprint Shop (`/cb shop`) & External Shop Freedom

CraftingBlueprints ships a complete, auto-generated **Blueprint Shop (`/cb shop`)** out of the box—complete with flat 1-level categories (`shop:` routing in blueprint YAML), live No-Benefit protection, multi-currency & `extra_costs` support, Anvil search, and atomic confirmation modals (see [In-Game Menus, Shop & Catalog](../mechanics/menus-and-catalog.md), plus [Custom Menus & Custom Shops](../extended/custom-menus-views-and-shop.md) for Extended Edition layout customization).

!!! note "Full Modularity for External Shops (DeluxeMenus, ShopGUI+, Citizens)"
    If your network already runs a dedicated shop infrastructure—such as **DeluxeMenus**, **TrMenu**, **ShopGUI+**, or NPC dialogue engines (**Citizens**)—you can optionally set `ux.shop.enabled: false` in `config.yml` and drive purchases entirely through `/cb buy <id> [--item]`, `/cb sell`, PlaceholderAPI identifiers, and the [Developer API](developer-api.md).

#### Example: DeluxeMenus Blueprint Shop Integration
```yaml
items:
  'netherite_chest_blueprint':
    material: PAPER
    slot: 13
    display_name: '&#FFAA00&lNetherite Chestplate Blueprint'
    lore:
      - '&7Cost: &a$15,000'
      - '&7Status: %craftingblueprints_has_netherite_chestplate_blueprint%'
      - ''
      - '&eClick to purchase physical scroll!'
    left_click_requirement:
      requirements:
        has_money:
          type: '>='
          input: '%vault_eco_balance%'
          output: '15000'
    left_click_commands:
      - '[player] cb buy netherite_chestplate_blueprint --item'
      - '[close]'
```

---

## Channel 2: PlaceholderAPI Expansion

When PlaceholderAPI is installed, CraftingBlueprints registers the identifier `craftingblueprints`.

### Identifier Reference Master Table

All dynamic arguments accept both colon (`:`) and underscore (`_`) separators. The colon syntax (`:`) is strongly recommended to eliminate parsing ambiguity when blueprint identifiers contain underscores (e.g. `diamond_sword_blueprint`).

| Identifier | Type | Output / Example | Description |
| :--- | :---: | :--- | :--- |
| `%craftingblueprints_unlocked_total%`<br>`%craftingblueprints_unlocked_count%` | Integer | `14` | Total number of blueprints unlocked by the viewing player. |
| `%craftingblueprints_has:<id>%`<br>`%craftingblueprints_has_<id>%` | Boolean | `true` / `false` | Whether the player has unlocked blueprint `<id>`. |
| `%craftingblueprints_uses_left:<id>%`<br>`%craftingblueprints_uses_<id>%` | Integer | `3` (`0` if unlimited) | Remaining craft/smelt/brew usages for the blueprint. |
| `%craftingblueprints_time_left:<id>%`<br>`%craftingblueprints_time_<id>%` | String | `2d 5h` (`permanent`) | Formatted remaining time until temporal expiration. |
| `%craftingblueprints_is_permanent:<id>%` | Boolean | `true` / `false` | Whether the blueprint is permanently unlocked for the player. |
| `%craftingblueprints_price:<id>%`<br>`%craftingblueprints_price_<id>%` | Double | `15000.0` | Configured primary purchase cost for blueprint `<id>`. |
| `%craftingblueprints_sell_price:<id>%`<br>`%craftingblueprints_sell_price_<id>%` | Double | `3500.0` | Configured sell value for blueprint `<id>`. |
| `%craftingblueprints_buyable:<id>%` | Boolean | `true` / `false` | Whether blueprint `<id>` is effectively buyable (honoring `economy.buy.enabled`, `price`, `extra_costs`, and opt-in mode). |
| `%craftingblueprints_sellable:<id>%` | Boolean | `true` / `false` | Whether blueprint `<id>` is effectively sellable via `/cb sell`. |
| `%craftingblueprints_can_buy:<id>%` | Boolean | `true` / `false` | Whether the viewing player currently satisfies all purchase guards (worlds, time window, currencies, limits, cooldown, and requirements). |
| `%craftingblueprints_ownership:<id>%` | Boolean | `true` / `false` | Effective physical item ownership state for blueprint `<id>` (per-blueprint override or global default). |
| `%craftingblueprints_purchases:<id>%` | Integer | `2` | Effective purchase count for the viewing player on `<id>` (or its `limit_group`) in the current window. |
| `%craftingblueprints_purchases_left:<id>%` | String / Integer | `3` / `unlimited` | Remaining allowed purchases for the viewing player (`unlimited` when uncapped or bypassed). |
| `%craftingblueprints_buy_cooldown:<id>%` | String | `14m 30s` / `0s` | Remaining purchase cooldown duration for the viewing player (`0s` when ready). |
| `%craftingblueprints_rarity:<id>%`<br>`%craftingblueprints_rarity_<id>%` | String | `<gradient:#00F5FF:#FF4DFF>Mythic</gradient>` | Formatted rarity display string resolved from the centralized `rarities:` registry. |
| `%craftingblueprints_rarity_id:<id>%`<br>`%craftingblueprints_rarity_id_<id>%` | String | `MYTHIC` | Canonical uppercase rarity identifier for blueprint `<id>`. |
| `%craftingblueprints_extra:<id>:<key>%`<br>`%craftingblueprints_extra_<id>_<key>%` | Any | `S+`, `40`, `true` | Reads arbitrary attribute `<key>` from the blueprint's `extra:` YAML sandbox. |

---

### Using PlaceholderAPI Inside Blueprint Prerequisites (`requires.papi_conditions`)

Beyond exposing CraftingBlueprints placeholders to external plugins, you can evaluate **any PlaceholderAPI expansion** as a blueprint unlock prerequisite inside `requires.papi_conditions`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  master_guild_blade:
    blueprint: NETHERITE_SWORD
    permanent: true
    requires:
      papi_conditions:
        - "%player_level% >= 30"
        - "%luckperms_primary_group_name% == blacksmith"
        - "%vault_rank% contains master"
```

* **Supported Operators**: `==`, `!=`, `>=`, `<=`, `>`, `<`, `contains`, `!contains`.
* **Injection-Safe & Fail-Closed**: Operators are parsed from the raw expression *before* expanding placeholders, and any unresolved `%...%` placeholder token fails closed so players cannot spoof or bypass conditions.

---

### High-Performance Caching & TPS Shielding

On large servers with 100+ players, scoreboards and TAB plugins evaluate placeholders at rates between 1 Hz and 20 Hz. If placeholder evaluations trigger synchronous database I/O, main thread tick lag is guaranteed.

CraftingBlueprints implements a multi-tier cache shielding architecture to guarantee **solid 20.0 TPS**:

```mermaid
flowchart TD
    Req["<b>Placeholder Request</b><br/><code>%craftingblueprints_unlocked_count%</code>"]
    CacheCheck{"In Memory Cache?"}
    Fast["<b>Instant Return</b><br/>$\mathcal{O}(1)$ PlayerDB cache query"]
    LoadCheck{"Background SQL Active?"}
    Placeholder["<b>Non-Blocking Return</b><br/>Returns <code>...</code> / <code>0</code> (zero lag)"]
    Trigger["<b>Trigger Async DB Load</b><br/>Fetches row &amp; warms cache"]

    Req --> CacheCheck
    CacheCheck -->|Yes| Fast
    CacheCheck -->|No| LoadCheck
    LoadCheck -->|Yes| Placeholder
    LoadCheck -->|No| Trigger
    Trigger --> Placeholder
```

#### Cache Tuning Settings (`config.yml`):
```yaml
placeholderapi:
  # When false (default), evaluating an uncached blueprint or offline player returns
  # fallback data immediately and schedules an asynchronous background fetch.
  query-database-on-cache-miss: false

  # When false (default), synchronous JDBC database queries on the primary server thread
  # are strictly blocked, preventing tick stalls.
  allow-sync-queries-on-main-thread: false
```

#### Performance Guarantees:

1. **`ReadOnlyPlaceholderCache` (Volatile TTL Cache)**: Snapshots resolved for offline players are stored in an isolated, volatile cache with a 15-second TTL. This completely prevents memory leaks and ensures offline profiles never contaminate `PlayerDB.cache`.
2. **Negative Caching (Tombstones)**: If a requested blueprint ID or player UUID does not exist, a tombstone sentinel is recorded for 10 seconds. Typos or deleted blueprints will not flood MySQL or SQLite with redundant lookups.
3. **Single Resolution Pass**: Internal lookups resolve blueprint references in a single pass, eliminating duplicate database inquiries.

---

## Channel 3: PersistentDataContainer (PDC / NBT) Item Tagging

When physical blueprint items are generated (via `/cb give`, `/cb buy --item`, or loot injection), CraftingBlueprints stamps immutable metadata into the item's `PersistentDataContainer` (PDC).

External plugins can authenticate blueprints, inspect remaining durability, and read custom attributes directly from the `ItemStack` without calling commands or listening to chat.

### 1. Root Authentication Tag

Every physical blueprint item carries the canonical root identification tag (with automatic read compatibility for legacy items):

- **Namespace Key**: `craftingblueprints:blueprint`
- **Data Type**: `PersistentDataType.STRING` (Versioned JSON payload `v: 1`)
- **Payload Structure**:
  ```json
  {
    "v": 1,
    "type": "SINGLE",
    "id": "netherite_chestplate_blueprint",
    "uuid": "4f2a8931-18e3-4c59-b1d6-4e58b10e92fa",
    "visual_key": "cb_map:single:netherite_chestplate_blueprint:perm:technical:bracket:smithing:perm",
    "extra": {
      "origin": "quest_reward"
    }
  }
  ```

    - `v`: Payload schema version (`1`).
    - `type`: Canonical item kind string (`"SINGLE"`, `"PACKAGE"`, `"MYSTERY"`, `"MENU_PROTECTED"`, `"ITEM_RAW_LORE"`, `"LOCKED_PREVIEW"`).
    - `id`: Authoritative catalog blueprint identifier (physical items always reference catalog definitions rather than embedding inline recipe rules).
    - `uuid`: Bound owner player UUID (omitted when unbound/tradeable).
    - `visual_key`: Cross-server map re-linking key (omitted for non-map items).
    - `extra`: Optional per-instance auxiliary metadata object (omitted when empty).

!!! tip "Prefer the Public Java API in Plugins"
    Third-party Java/Kotlin plugins should prefer `CraftingBlueprintsProvider.get().items().inspectItem(item)` instead of parsing raw PDC JSON strings directly. See the [Developer API Guide](developer-api.md).

---

### 2. Extensible Extra Attribute PDC Mappings

All attributes defined inside the blueprint's `extra:` YAML block are injected into the PDC using Bukkit's standard `NamespacedKey("craftingblueprints", sanitizedKey)`:

| Extra YAML Declaration | PDC Key | Bukkit PersistentDataType | Example Value |
| :--- | :--- | :--- | :--- |
| `price: 15000.0` | `craftingblueprints:price` | `PersistentDataType.DOUBLE` | `15000.0` |
| `sell_price: 3500.0` | `craftingblueprints:sell_price` | `PersistentDataType.DOUBLE` | `3500.0` |
| `level_required: 40` | `craftingblueprints:level_required` | `PersistentDataType.INTEGER` | `40` |
| `tradeable: true` | `craftingblueprints:tradeable` | `PersistentDataType.BYTE` | `(byte) 1` |
| `tier: "LEGENDARY"` | `craftingblueprints:tier` | `PersistentDataType.STRING` | `"LEGENDARY"` |

---

### 3. Reading PDC Tags in Third-Party Engines

#### Java / Paper API Example:
```java
import org.bukkit.NamespacedKey;
import org.bukkit.inventory.ItemStack;
import org.bukkit.persistence.PersistentDataContainer;
import org.bukkit.persistence.PersistentDataType;

public class BlueprintAuthenticator {
    private static final NamespacedKey TAG_ROOT = new NamespacedKey("craftingblueprints", "blueprint");
    private static final NamespacedKey TAG_PRICE = new NamespacedKey("craftingblueprints", "price");
    private static final NamespacedKey TAG_TIER = new NamespacedKey("craftingblueprints", "tier");

    public static boolean isBlueprint(ItemStack item) {
        if (item == null || !item.hasItemMeta()) return false;
        return item.getItemMeta().getPersistentDataContainer().has(TAG_ROOT, PersistentDataType.STRING);
    }

    public static double getBlueprintPrice(ItemStack item) {
        PersistentDataContainer pdc = item.getItemMeta().getPersistentDataContainer();
        return pdc.getOrDefault(TAG_PRICE, PersistentDataType.DOUBLE, 0.0);
    }

    public static String getBlueprintTier(ItemStack item) {
        PersistentDataContainer pdc = item.getItemMeta().getPersistentDataContainer();
        return pdc.getOrDefault(TAG_TIER, PersistentDataType.STRING, "COMMON");
    }
}
```

#### Skript Integration Example:
```applescript
on rightclick holding paper:
    set {_pdc} to tag "craftingblueprints:blueprint" of nbt of player's tool
    if {_pdc} is set:
        set {_tier} to tag "craftingblueprints:tier" of nbt of player's tool
        set {_price} to tag "craftingblueprints:price" of nbt of player's tool
        send "&6[Blueprint] &7Tier: &e%{_tier}% &7| Value: &a$%{_price}%" to player
```

---

## Dynamic Lore Variable Interpolation

CraftingBlueprints provides automatic, live string interpolation for blueprint lore templates. When generating items, the engine replaces `{key}` variables with their resolved values:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  dragon_slayer_blade:
    blueprint: "minecraft:diamond_sword"
    name: "<gradient:#FF0055:#FFAA00>Dragon Slayer Blade</gradient>"
    permanent: false
    uses: 5
    price: 8000.0
    sell_price: 2000.0
    rarity: "legendary"
    extra:
      tier: "ANCIENT"
      required_level: 30
    lore:
      - "<gray>Target Recipe:</gray> <white>{blueprint_target}</white>"
      - "<gray>Craft Durability:</gray> <gold>{uses} uses remaining</gold>"
      - "<gray>Rarity:</gray> {rarity}"
      - "<gray>Item Tier:</gray> <yellow>{tier}</yellow>"
      - "<gray>Required Level:</gray> <aqua>{required_level}</aqua>"
      - ""
      - "<yellow>Purchase Cost:</yellow> <green>${price}</green>"
      - "<yellow>Vendor Buyback:</yellow> <gold>${sell_price}</gold>"
```

### Supported Lore Variables

1. **System Metadata**:
    - `{id}`: Blueprint identifier (`dragon_slayer_blade`).
    - `{blueprint_target}` / `{target}`: Target recipe or item (`minecraft:diamond_sword`).
    - `{target_display}`: Humanized target label (e.g. `Sharpness IV` for tiered enchantments).
    - `{max_level}` / `{max_level_roman}`: Numeric or Roman numeral enchantment level cap (`4` / `IV`, or `Unlimited`).
    - `{station}`: Configured workstation scope (`ANVIL`, `ENCHANT_TABLE`, `ANY`).
    - `{permanent}`: Localized permanence boolean (`true`/`false`).
    - `{ownership}`: Localized effective ownership state (`Bound` / `Shareable`) honoring per-blueprint `ownership:`.
    - `{time}`: Formatted duration string (e.g. `2d 12h`).
    - `{uses}`: Configured or remaining craft uses (`5`).
    - `{price}`: Formatted Vault purchase price.
    - `{sell_price}`: Formatted Vault buyback price.
    - `{rarity}`: Formatted MiniMessage rarity display from `rarities:` (`config.yml` or `configs/*.yml`).
    - `{rarity_id}`: Canonical uppercase rarity identifier (`LEGENDARY`).
2. **Arbitrary Extra Attributes**:
    - Any key declared under `extra:` resolves dynamically (case-insensitive), such as `{tier}`, `{required_level}`, or `{category}`.
3. **Safety Fallback**:
    - If an unconfigured placeholder `{unknown}` appears in the lore, the engine preserves the string without throwing exceptions or corrupting item lore.
