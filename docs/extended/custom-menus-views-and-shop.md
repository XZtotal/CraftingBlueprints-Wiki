!!! tip "Built-In In-Game Menus are 100% Free"
    All built-in player views, the Main Hub (`/cb menu`), and the Auto-Generated Blueprint Shop (`/cb shop`) work out of the box in the free Base Edition (see [In-Game Menus & Catalog](../mechanics/menus-and-catalog.md)).

    Overriding built-in views, authoring custom `shop_categories.yml` cards, and creating custom hub menus (`menus/custom/*.yml`) are **Extended Edition** supporter features. On the free Base Edition, custom YAML menu files safely fall back to the bundled default layouts.

# Built-In Views, Widgets & Custom Shops

This guide covers every built-in `MenuType`, its stateful widgets and paginated entry states, customizing flat shop categories (`shop_categories.yml`), and complete copy-paste examples for custom hubs and themed shops.

---

## Built-In `MenuType` Reference

Every menu declared under `menus:` specifies a `type:` determining which data context and dynamic behaviors are bound to it:

| `MenuType` | Default File (`menus/defaults/`) | Opened By | Purpose |
| :--- | :--- | :--- | :--- |
| `MAIN_HUB` | `main_menu.yml` | `/cb menu` *(default entry)* | Central player dashboard linking to My Blueprints, Blueprint Shop, Locked Discovery, Team Sharing, Balance, and Admin Catalog. |
| `PLAYER_BLUEPRINTS` | `player_menu.yml` | Hub button / `/cb menu <player>` | Recipe-centric catalog showing unlocked & locked restricted recipes with multi-dimensional filtering and Anvil search. |
| `RECIPE_SOURCES` | `recipe_sources.yml` | Left-click in `player_menu` or `/cb info` on a held restricted item | Lists every `Single`, `Package`, and `Mystery` blueprint item that grants the selected recipe. |
| `RECIPE_VIEWER` | `recipe_viewer.yml` | Right-click in `player_menu` or button in `single_info` | Visual 3×3 Crafting, Smelting, Stonecutter, and Smithing recipe viewer with animated tag cycling. |
| `SINGLE_INFO` | `single_info.yml` | `/cb info <id>` or click in shop/sources | Detailed Single Blueprint view (durability, rarity, level cap, station scope, Discovery Compass, live Requirements Checklist). |
| `PACKAGE_INFO` | `package_info.yml` | `/cb info <pkg_id>` | Paginated inspection of all blueprints inside a Package bundle. |
| `MYSTERY_INFO` | `mystery_info.yml` | `/cb info <mystery_id>` | Paginated inspection of a Mystery Scroll's weighted reward pool, drop percentages, and duplicate policy. |
| `CONFIRM_ACTION` | `confirm_action.yml` | `[buy] --confirm` | Atomic confirmation modal displaying itemized primary price, `extra_costs`, discounts, and remaining limits. |
| `SHOP_HOME` | `shop_home.yml` | `/cb shop` | Displays all visible flat 1-level shop categories with per-category completion progress bars. |
| `SHOP_CATEGORY` | `shop_category.yml` | Click category / `/cb shop <cat>` | Paginated buyable blueprints inside a shop category (or global shop search results) with live No-Benefit states. |
| `CUSTOM` | `menus/custom/*.yml` | `/cb menu open <id>` or `[open_menu]` | Arbitrary administrator-created hubs, profession portals, tier trees, or server guides. |

---

## Stateful Widgets Reference (`widget:`)

Bind any layout symbol to a built-in `widget:` to inherit live state icons, automatic context placeholders, and dynamic tooltips while keeping full control over slot position, material, and text:

### Navigation, Filters & Shop Widgets

| Widget Name | Compatible Views | Dynamic Behavior |
| :--- | :--- | :--- |
| `BACK_OR_CLOSE` | All views | Automatically switches between **Back** (when a parent menu exists in the navigation stack) and **Close** (at root). |
| `PAGE_INDICATOR` | All paginated views & `RECIPE_VIEWER` | Exposes `{page}`, `{max_pages}`, and progress/count summary placeholders. |
| `CATEGORY_FILTER` | `PLAYER_BLUEPRINTS` | Cycles `ALL → CRAFTING → SMELTING → POTIONS → ENCHANTMENTS` (states keyed by category name). |
| `STATION_FILTER` | `PLAYER_BLUEPRINTS` | Cycles individual workstations (`CRAFTING`, `SMITHING`, `FURNACE`, `BLAST_FURNACE`, `SMOKER`, `CAMPFIRE`, `STONECUTTER`, `BREWING_STAND`, `ANVIL`, `ENCHANT_TABLE`). |
| `STATE_FILTER` | `PLAYER_BLUEPRINTS` | Cycles unlock modality (`ALL → PERMANENT → TIMED → USES`). |
| `SOURCE_FILTER` | `PLAYER_BLUEPRINTS` | Cycles grant source (`ALL → PERSONAL → GROUP → TEAM_SHARED`). |
| `RARITY_FILTER` | `PLAYER_BLUEPRINTS` | Cycles registered rarity tiers from your `rarities:` registry. |
| `PROGRESS_AND_MISSING_TOGGLE` | `PLAYER_BLUEPRINTS` | Displays `{unlocked}/{total}`, `{progress_bar}`, and cycles locked visibility (`UNLOCKED_ONLY → ALL → LOCKED_ONLY`). |
| `SEARCH_BUTTON` | `PLAYER_BLUEPRINTS`, `SHOP_HOME`, `SHOP_CATEGORY` | Opens the interactive Anvil (or Chat) search prompt and reflects active `{search_query}`. |
| `SORT_ORDER` | `PLAYER_BLUEPRINTS`, `SHOP_HOME`, `SHOP_CATEGORY` | Cycles active sorting order (`TYPE`, alphabetical, rarity, or price/order in shop). |
| `BALANCE_DISPLAY` | `MAIN_HUB`, `SHOP_HOME`, `SHOP_CATEGORY` | Displays the viewer's current formatted balance (`{balance}`). |
| `SHOP_FILTER` | `SHOP_HOME`, `SHOP_CATEGORY` | Cycles shop quick filters (`ALL → BUYABLE_NOW → WITH_BENEFIT → FEATURED`). |

### Inspection, Recipe & Confirmation Widgets

| Widget Name | Compatible Views | Dynamic Behavior |
| :--- | :--- | :--- |
| `BLUEPRINT_PREVIEW` | `SINGLE_INFO`, `CONFIRM_ACTION` | Renders the actual target item, enchanted book, potion, or map blueprint preview. |
| `OWNER_BADGE` | `SINGLE_INFO`, `PACKAGE_INFO`, `MYSTERY_INFO` | Displays the bound owner's `PLAYER_HEAD` when inspecting an owned physical scroll. |
| `RARITY_BADGE` | `SINGLE_INFO`, `PACKAGE_INFO`, `MYSTERY_INFO` | Displays the blueprint's rarity tier from `rarities:`. |
| `PERMANENT_STATUS`, `USES_STATUS`, `TIME_STATUS` | `SINGLE_INFO` | Displays permanence, finite charges, and duration details. |
| `MAX_LEVEL_CAP` | `SINGLE_INFO` | Displays enchantment level cap (`IV (4)` or `Unlimited`). |
| `STATION_SCOPE` | `SINGLE_INFO` | Displays localized workstation scope icon & name when `station != ANY`. |
| `DISCOVERY_COMPASS` | `SINGLE_INFO`, `PACKAGE_INFO`, `MYSTERY_INFO` | Automatically populates `obtain_hint`, shop price, `extra_costs`, limits, and world loot sources. |
| `REQUIREMENTS_CHECKLIST` | `SINGLE_INFO`, `PACKAGE_INFO`, `MYSTERY_INFO` | Evaluates every `requires:` and `economy.buy.requires:` condition live per viewer (`✔` / `✖`). |
| `RECIPE_BUTTON` | `SINGLE_INFO` | Opens `recipe_viewer` when the target has a displayable Bukkit recipe (`has_recipe`). |
| `RECIPE_GRID`, `RECIPE_STATION`, `RECIPE_RESULT` | `RECIPE_VIEWER` | Populates the 3×3 crafting/smelting/stonecutter/smithing ingredients, workstation icon, and result stack. |
| `DUPLICATE_POLICY_BADGE` | `MYSTERY_INFO` | Displays the scroll's duplicate handling policy (`ALLOW`, `REROLL_UNOWNED`, `FALLBACK_SELL_PRICE`). |
| `BUY_BUTTON` | `SINGLE_INFO`, `PACKAGE_INFO`, `MYSTERY_INFO` | Opt-in purchase button (requires `ux.menu.allow-gui-purchase-actions: true`). |
| `CONFIRM_BUTTON`, `CANCEL_BUTTON` | `CONFIRM_ACTION` | Commits the atomic purchase or returns cleanly to the previous menu. |

---

## Paginated Entry States (`content.entries:`)

Paginated menus allow styling each entry independently based on its live state for the viewing player:

### 1. `PLAYER_BLUEPRINTS` (`player_menu.yml`)
* `unlocked_permanent`, `unlocked_timed`, `unlocked_uses`, `unlocked_group`, `unlocked_shared`
* `locked_buyable`, `locked_unbuyable`, `locked_preview` *(generic fallback for locked recipes)*

### 2. `RECIPE_SOURCES` (`recipe_sources.yml`)
* `source_single`, `source_package`, `source_mystery`

### 3. `SHOP_HOME` (`shop_home.yml`)
* `category_entry` *(accessible category card)*, `category_locked` *(shown when player lacks `permission:` and `hide_without_permission: false`)*

### 4. `SHOP_CATEGORY` (`shop_category.yml`)
Evaluated per item in strict priority order:
1. `shop_no_benefit_locked` — Already permanently owned and repeat purchase is disabled (blocks wasted currency).
2. `shop_no_benefit_physical` — Already permanently owned, but physical item purchase (`allow_as_item` / `allow_if_owned`) is permitted with a clear warning.
3. `shop_limit_reached` — Player has reached `economy.buy.max_purchases`.
4. `shop_on_cooldown` — Player is waiting on `economy.buy.cooldown` (live countdown when `update_interval_ticks: 20`).
5. `shop_locked_requirements` — Player does not meet `requires:` or `economy.buy.requires:`.
6. `shop_insufficient_funds` — Player lacks primary currency or `extra_costs` balance.
7. `shop_available` — Ready to purchase now (shows discounts, `extra_costs`, remaining quota, and click hints).

---

## Customizing Flat Shop Categories (`menus/shop_categories.yml`)

While blueprints can declare `shop: "weapons"` (or auto-categorize via `ux.shop.unassigned-buyables-mode`) in the free Base Edition, **CraftingBlueprints Extended** lets you customize category icons, names, custom lore, ordering, fixed slot pinning, permission gates, default sort orders, and even per-category custom menu layouts (`menu_id:`) in `menus/shop_categories.yml`:

```yaml
# yaml-language-server: $schema=./menu.schema.json
# plugins/CraftingBlueprints/menus/shop_categories.yml

shop_categories:
  weapons:
    name: "<gradient:#FF5555:#FFAA00><bold>Masterwork Weapons</bold></gradient>"
    icon: NETHERITE_SWORD
    fallback_material: DIAMOND_SWORD
    glowing: true
    order: 5
    slot: 11                         # Optional fixed slot (0..44) inside shop_home
    sort_default: PRICE_ASC          # ORDER | PRICE_ASC | PRICE_DESC | RARITY_DESC | NAME_ASC
    show_when_empty: false
    lore:
      - "{progress_bar} <gray>({progress_percent}%)</gray>"
      - "<gray>Available:</gray> <green>{buyable_count}</green><gray>/{total_count}</gray>"
      - "<gray>Owned:</gray> <aqua>{owned_count}</aqua>"
      - ""
      - "<yellow>Click to browse weapon schematics!</yellow>"

  vip_vault:
    name: "<gradient:#C084FC:#F472B6><bold>Arcane VIP Vault</bold></gradient>"
    external_item: "nexo:arcane_chest"
    fallback_material: ENDER_CHEST
    glowing: true
    order: 15
    slot: 15
    permission: "myserver.vip.shop"  # Restricts access to VIP players
    hide_without_permission: false   # false = show locked card; true = hide completely
    menu_id: "vip_shop_category"     # Optional custom SHOP_CATEGORY menu layout ID
```

!!! note "Flat 1-Level Categories Only"
    Shop categories are strictly 1 level deep (`^[a-z0-9_-]+$`). Nested slash paths (such as `tools/weapons`) are not supported and will trigger a non-fatal validation warning.

---

## Production Example: Custom RPG Profession Hub (`menus/custom/profession_hub.yml`)

Create a custom entry hub that organizes your server's crafting disciplines and jumps straight into pre-filtered views of `player_menu` or `/cb shop`:

```yaml
# yaml-language-server: $schema=../menu.schema.json
# plugins/CraftingBlueprints/menus/custom/profession_hub.yml

menus:
  profession_hub:
    type: CUSTOM
    templates: [base_theme, standard_pagination]
    title: "<dark_gray><bold>Guild of Artisans</bold></dark_gray>"
    rows: 4

    layout:
      - "#########"
      - "#F#A#E#S#"
      - "#########"
      - "B###P###M"

    items:
      "F":
        material: ANVIL
        glowing: true
        name: "<gold><bold>Blacksmithing &amp; Forging</bold></gold>"
        lore:
          - "<gray>Inspect your crafting &amp; smithing blueprints.</gray>"
          - ""
          - "<yellow>Left-Click:</yellow> <white>My Crafting Recipes</white>"
          - "<yellow>Right-Click:</yellow> <white>Weapons Shop</white>"
        actions:
          left: ["[open_menu] player_menu category=CRAFTING locked=ALL"]
          right: ["[open_shop] weapons"]

      "A":
        material: BREWING_STAND
        glowing: true
        name: "<light_purple><bold>Alchemy &amp; Elixirs</bold></light_purple>"
        lore:
          - "<gray>Browse potion blueprints and locked elixirs.</gray>"
        actions:
          left: ["[open_menu] player_menu category=POTIONS locked=ALL"]
          right: ["[open_shop] potions"]

      "E":
        material: ENCHANTING_TABLE
        glowing: true
        name: "<aqua><bold>Arcane Enchanting</bold></aqua>"
        lore:
          - "<gray>Track tiered enchantment caps and anvil recipes.</gray>"
        actions:
          left: ["[open_menu] player_menu category=ENCHANTMENTS locked=ALL"]
          right: ["[open_shop] enchantments"]

      "S":
        material: EMERALD
        glowing: true
        name: "<green><bold>Blueprint Market</bold></green>"
        lore:
          - "<gray>Open the full Blueprint Shop.</gray>"
        actions:
          left: ["[open_shop]"]

      "P":
        material: NETHER_STAR
        name: "<yellow><bold>Overall Mastery</bold></yellow>"
        lore:
          - "<gray>Unlocked:</gray> <green>{unlocked}</green><gray>/{total}</gray>"
          - "{progress_bar} <gray>({progress_percent}%)</gray>"

      "M":
        material: BOOK
        name: "<white><bold>Full Recipe Index</bold></white>"
        lore:
          - "<gray>View all unlocked and locked recipes.</gray>"
        actions:
          left: ["[open_menu] player_menu"]
```

### Making Your Custom Hub the Default `/cb menu` Screen

To open `profession_hub` automatically whenever players run `/cb menu`, set `ux.menu.entry-menu` in `plugins/CraftingBlueprints/config.yml`:

```yaml
ux:
  menu:
    entry-menu: "profession_hub"
```

Then run:
```bash
/cb validate menus
/cb reload all
```

Players can also open any custom menu directly via `/cb menu open profession_hub` (requires `craftingblueprints.menu.open.profession_hub` or `craftingblueprints.menu.open.*`).

---

## Troubleshooting Custom Menus

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **My edits inside `menus/defaults/` disappeared after reload** | `menus/defaults/` is a read-only plugin-managed layer regenerated on every startup and reload. | Copy the file outside `defaults/` (e.g. `menus/player_menu.yml`), edit that copy, and run `/cb reload menus`. |
| **`[buy]` button in `single_info` does nothing or stays hidden** | Non-shop menus are read-only by default for safety. | Either use `/cb shop` (enabled via `ux.shop.enabled: true`) or opt into non-shop purchase buttons via `ux.menu.allow-gui-purchase-actions: true` in `config.yml`. |
| **Custom menu did not load after editing** | YAML syntax error triggered the atomic fail-safe (keeping the previous valid menus active). | Run `/cb validate menus` or check the server console for the exact line and column error, fix it, and run `/cb reload menus`. |
| **Player cannot open `/cb menu open <id>`** | Missing menu-specific open permission or `permission:` defined on the custom menu. | Grant `craftingblueprints.menu.open.<id>` (or `craftingblueprints.menu.open.*`) and any custom `permission:` node configured on the menu. |
