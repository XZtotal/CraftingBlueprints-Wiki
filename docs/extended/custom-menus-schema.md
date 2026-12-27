!!! tip "Built-In In-Game Menus are 100% Free"
    All built-in player and admin menus work out of the box in the free Base Edition (see [In-Game Menus & Catalog](../mechanics/menus-and-catalog.md)).

    Customizing layouts, item visuals, conditional states, sounds, and declarative actions in `menus/*.yml` is an **Extended Edition** supporter feature. On the free Base Edition, custom YAML overrides in `menus/` safely fall back to the bundled default menus.

# Menu Layouts, Items, Conditions & Actions

This reference documents the complete declarative YAML syntax supported inside `plugins/CraftingBlueprints/menus/**/*.yml` (validated by `menu.schema.json`).

---

## Top-Level Menu Properties

Every entry under `menus:` supports the following core properties:

```yaml
# yaml-language-server: $schema=./menu.schema.json
menus:
  my_custom_hub:
    type: CUSTOM                     # MAIN_HUB | PLAYER_BLUEPRINTS | SHOP_HOME | SHOP_CATEGORY | SINGLE_INFO | RECIPE_VIEWER | RECIPE_SOURCES | PACKAGE_INFO | MYSTERY_INFO | CONFIRM_ACTION | CUSTOM
    priority: 100                    # Optional explicit precedence override
    templates: [base_theme]          # Ordered list of template names (strictly a list)
    title: "<dark_gray><bold>Blacksmith Guild</bold></dark_gray>"
    inventory_type: CHEST            # CHEST (default, 1-6 rows) | HOPPER (5 slots) | DROPPER (9 slots)
    rows: 4                          # Optional explicit row count for CHEST (inferred from layout if omitted)
    permission: "guild.blacksmith"   # Optional permission gate required to open (for CUSTOM menus)
    update_interval_ticks: 20        # Live periodic refresh in ticks (0 = off; minimum active = 10)
    click_cooldown_ms: 120           # Per-player anti-spam click throttle in ms (0 = disabled)

    sounds:                          # Each slot is strictly { sound, volume, pitch } or false
      open: { sound: "BLOCK_CHEST_OPEN", volume: 0.4, pitch: 1.4 }
      click: { sound: "UI_BUTTON_CLICK", volume: 0.7, pitch: 1.2 }
      page_turn: { sound: "ITEM_BOOK_PAGE_TURN", volume: 0.8, pitch: 1.0 }
      error: { sound: "ENTITY_VILLAGER_NO", volume: 0.8, pitch: 0.9 }
      success: { sound: "ENTITY_EXPERIENCE_ORB_PICKUP", volume: 0.8, pitch: 1.3 }
      back: { sound: "UI_BUTTON_CLICK", volume: 0.5, pitch: 0.9 }

    progress_bar:                    # Optional custom styling for {progress_bar}
      length: 10
      filled_char: "█"
      empty_char: "█"
      filled_color: "<green>"
      empty_color: "<dark_gray>"

    layout:
      - "#########"
      - "#W#A#T#S#"
      - "#########"
      - "B#######X"

    extra_slots:                     # Optional numeric slot overrides (takes precedence over layout)
      4:
        material: ANVIL
        name: "<gold><bold>Forge Overview</bold></gold>"
```

### Strict YAML Schema Rules
- **`templates:`**: Strictly a YAML list of template names.
- **Inheritance reset**: Use `inherit: false` in `default:` or `file_default:` to sever parent folder defaults.
- **`sounds.<slot>`**: Strictly an object `{ sound, volume, pitch }` or `false` (`open`, `click`, `page_turn`, `error`, `success`, `back`).
- **`actions:`**: Strictly `Map<Trigger, List<String>>` (each trigger maps to a YAML list of action strings).
- **`when:`**: Strictly a single `String` expression using `!`, `&&`, and `||` (YAML lists of conditions are not supported).
- **`states`, `layout`, `item_flags`**: Strictly YAML lists.

### ASCII `layout:` Rules
Each character in `layout:` maps directly to a symbol defined under `items:` (or `content.symbol` for paginated grids):

* **`CHEST`**: 1 to 6 rows; every row must be **exactly 9 characters** wide.
* **`HOPPER`**: 1 row of **5 characters**.
* **`DROPPER`**: 3 rows of **3 characters** (9 slots total).
* **Empty Space**: Use a symbol with `material: AIR` or omit the symbol if you want a truly empty slot. Remember that right-clicking any empty non-input slot or pure decorative filler pane acts as a quick **Back** shortcut when a previous menu exists in the session stack.
* **`extra_slots:`**: Maps explicit numeric slot indexes (`0`–`53`) to item definitions, taking precedence over whatever character occupies that slot in `layout:`.

---

## Item Visual Specification (`items:` & `content.entries:`)

Every static button, conditional state variant, paginated entry template, and `empty_item` shares the exact same item schema:

| Key | Type *(Default)* | Description & Cross-Version Behavior |
| :--- | :--- | :--- |
| `material` | String *(`PAPER`)* | Bukkit `Material` name or dynamic token (`{target_material}`, `{blueprint_item}`, `{station_icon}`, `{recipe_result}`). |
| `fallback_material` | String *(`PAPER`)* | Fallback material if `material` does not exist on older Minecraft versions (e.g. `SPYGLASS` → `COMPASS`). |
| `external_item` | String *(`null`)* | Custom item reference (`ia:ns:id`, `nexo:id`, `oraxen:id`, `mmoitems:type:id`). Falls back to `material` if absent. |
| `custom_model_data` | Int *(`null`)* | Positive integer `CustomModelData` for Minecraft 1.18–1.21.3 resource packs. |
| `item_model` | String *(`null`)* | Minecraft 1.21.4+ / 26.x `namespace:key` item model ID (ignored on older versions). |
| `skull_texture` | String *(`null`)* | Base64 skin texture or Mojang skin URL applied to `PLAYER_HEAD`. |
| `skull_owner` | String *(`null`)* | Player username, UUID, or token (`{player}`, `{target_player}`, `{owner}`) for `PLAYER_HEAD`. |
| `glowing` | Boolean *(`false`)* | Adds visual enchantment glint across Paper 1.18.2–26.x without showing enchantment text. |
| `hide_tooltip` | Boolean *(`false`)* | Hides the item tooltip on Minecraft 1.20.5+ (ideal for resource-pack UI fillers). |
| `item_flags` | List\<String\> *(All hidden)* | Bukkit `ItemFlag` names (normalized automatically across versions). |
| `amount` | Int \| String *(`1`)* | Fixed stack count or placeholder (`{page}`, `{uses}`), clamped to `1..64`. |
| `color` | String *(`null`)* | Hex `#RRGGBB` tint for leather armor or potion icons. |
| `name` | String *(`null`)* | MiniMessage literal or `lang:<key>`. Default italic styling is suppressed automatically. |
| `lore` | List\<String\> *(`[]`)* | MiniMessage lines or `lang:<key>`. Wraps automatically using `ux.menu.max-lore-line-length` (default `60`). |
| `inherit_item` | String *(`null`)* | Copies visual/action properties from another symbol in the same menu (e.g. `inherit_item: "#"`). |
| `widget` | String *(`null`)* | Binds a built-in stateful widget (see [Built-In Views & Widgets](custom-menus-views-and-shop.md)). |
| `states` | List\<Object\> *(`[]`)* | Ordered conditional variants evaluated top-to-bottom (`when:` string expression / `fallback: true`). |
| `actions` | Map\<Trigger, List\<String\>\> *(`{}`)* | Click actions per trigger (`left`, `right`, `shift_left`, `shift_right`, `middle`, `any`). |

### Resource-Pack UI Example (`hide_tooltip`, `item_model` & `custom_model_data`)

```yaml
# yaml-language-server: $schema=./menu.schema.json
templates:
  rp_ui_theme:
    items:
      "#":
        material: PAPER
        custom_model_data: 9001
        item_model: "myserver:ui/transparent_slot"
        name: " "
        hide_tooltip: true
      "<":
        states:
          - when: "has_previous_page"
            external_item: "nexo:ui_arrow_left"
            fallback_material: ARROW
            name: "<gold><bold>← Previous Page</bold></gold>"
            lore:
              - "<gray>Page <white>{page}</white>/<white>{max_pages}</white></gray>"
            actions:
              left: ["[previous_page]"]
          - fallback: true
            inherit_item: "#"
```

---

## Hybrid Localization (`lang:`), Conditional Lore & Placeholders

### 1. Per-Player Localization (`lang:`) vs. Literal MiniMessage
* Prefix any `title`, `name`, or `lore` line with `lang:` (for example, `title: "lang:menu.main_hub.title"`) to resolve the string dynamically from `lang/<locale>.yml` in each viewer's Minecraft client language.
* Omit `lang:` to render a literal MiniMessage string directly (for example, `name: "<gradient:#FFAA00:#FFD700><bold>Royal Forge</bold></gradient>"`).
* If a `lang:` key contains line breaks (`\n`), it automatically splits into clean individual lore lines.

### 2. Conditional Lore Lines (`{?flag}` & `{?!flag}`)
Prefix any lore line with `{?flag}` to display it **only** when `flag` is true/non-empty, or `{?!flag}` to display it only when false/empty. Omitted lines leave **zero blank gaps**:

```yaml
# yaml-language-server: $schema=./menu.schema.json
lore:
  - "{?has_rarity}<gray>Rarity:</gray> {rarity}"
  - "{?is_buyable}<green>Shop Price:</green> <gold>{buy_price_formatted}</gold>"
  - "{?!is_buyable}<dark_gray>Loot &amp; Quest Exclusive</dark_gray>"
  - "{?has_recipe}<yellow>Right-Click:</yellow> <gray>View Recipe</gray>"
```

### 3. PlaceholderAPI Support
When PlaceholderAPI is installed, any `%placeholder%` inside menu titles, item names, or lore lines is automatically expanded for the viewing player. Untrusted dynamic strings (such as search queries or player nicknames) are safely escaped to prevent MiniMessage tag injection.

---

## Conditional States (`states:` & `when:`)

Items can dynamically change icon, glow, lore, and click actions based on live player or menu conditions. Conditions evaluate top-to-bottom and render the first matching entry (falling back to `fallback: true`):

```yaml
# yaml-language-server: $schema=./menu.schema.json
items:
  "S":
    states:
      - when: "can_open_shop && permission:myserver.vip"
        material: DIAMOND
        glowing: true
        name: "<aqua><bold>VIP Blueprint Shop</bold></aqua>"
        lore:
          - "<gray>Browse discounted VIP schematics!</gray>"
        actions:
          left: ["[open_shop]"]
      - when: "can_open_shop"
        material: EMERALD
        glowing: true
        name: "lang:menu.main_hub.shop.name"
        lore:
          - "lang:menu.main_hub.shop.description"
        actions:
          left: ["[open_shop]"]
      - fallback: true
        inherit_item: "#"
```

### Supported Condition Predicates
`when:` is strictly a single `String` expression combining predicates with `!` (negation), `&&` (AND), and `||` (OR):

| Category | Supported Predicates |
| :--- | :--- |
| **Navigation & Pagination** | `has_previous_page`, `has_next_page`, `has_previous_menu`, `is_empty` |
| **Main Hub & Shop** | `shop_enabled`, `can_open_shop`, `team_sharing_enabled`, `is_sharing_enabled`, `has_benefit`, `has_partial_owned`, `has_discount`, `has_extra_costs`, `has_badge`, `has_remaining_limit`, `has_category_permission`, `is_all_owned`, `is_featured`, `can_buy_as_item`, `can_confirm_unlock`, `can_confirm_item`, `is_search_mode` |
| **Player Catalog State** | `showing_missing`, `can_toggle_missing`, `has_search`, `has_station_filter`, `has_rarity_filter`, `is_locked_only_view`, `category == <CAT>`, `state == <STATE>`, `source == <SRC>`, `rarity == <ID>` |
| **Blueprint Context** | `is_permanent`, `has_uses`, `has_time`, `has_owner`, `is_owner`, `is_enchantment`, `has_max_level`, `has_station`, `has_recipe`, `has_sources`, `has_locked_level_threshold`, `has_rarity`, `has_requirements`, `is_buyable`, `can_buy`, `gui_purchase_enabled`, `is_file_managed`, `has_catalog_info` |
| **Permissions & PAPI** | `permission:<node>`, `papi:<placeholder> <op> <value>` (operators: `==`, `!=`, `>=`, `<=`, `>`, `<`) |

---

## Click Triggers & Declarative Action Whitelist

Configure click handlers per mouse/keyboard trigger under `actions:`:

* **Triggers**: `left`, `right`, `shift_left`, `shift_right`, `middle`, `any`.

```yaml
# yaml-language-server: $schema=./menu.schema.json
actions:
  left:
    - "[sound] UI_BUTTON_CLICK 0.8 1.2"
    - "[open_menu] player_menu category=ENCHANTMENTS locked=ALL"
  right:
    - "[open_shop] enchantments"
```

### Complete Action Whitelist

| Group | Action Syntax | Behavior |
| :--- | :--- | :--- |
| **Navigation** | `[open_menu] <menu_id> [key=value ...]` | Opens any registered core or custom menu, optionally passing filter parameters (e.g. `category=POTIONS`, `station=ANVIL`, `locked=LOCKED_ONLY`, `source=PERSONAL`, `rarity=legendary`). |
| | `[open_shop] [category]` | Opens `shop_home` or jumps directly to a flat shop category (`shop_category`). |
| | `[open_info] [blueprint_id]` | Opens `single_info`, `package_info`, or `mystery_info` for the clicked entry or explicit ID. |
| | `[open_sources] [recipe_key]` | Opens `recipe_sources` listing all blueprints that grant the clicked recipe (or explicit `recipe_key`). |
| | `[open_recipe] [blueprint_id]` | Opens the visual `recipe_viewer` for the clicked recipe or explicit ID. |
| | `[open_admin_catalog]` | Opens `/cb item list` (verifies `craftingblueprints.admin.item.list`). |
| | `[toggle_team_sharing]` | Toggles the player's team sharing preference (`/cb share toggle`) and refreshes the menu. |
| | `[back]` / `[close]` / `[refresh]` | Navigates to the previous menu in the stack, closes the GUI (**`[close]` permanently clears the navigation stack and `/cb return` history**), or re-renders live state. |
| **Pagination** | `[next_page]`, `[previous_page]`, `[first_page]`, `[last_page]`, `[set_page] <n>` | Controls pagination across paginated menus and multi-recipe viewers. |
| **Filters & Search** | `[cycle_category]`, `[set_category] <cat>`, `[cycle_station]`, `[set_station] <st>`, `[cycle_state]`, `[set_state] <st>`, `[cycle_source]`, `[set_source] <src>`, `[cycle_rarity]`, `[set_rarity] <id>`, `[cycle_sort]`, `[set_sort] <sort>`, `[cycle_missing]`, `[set_missing] <UNLOCKED_ONLY\|ALL\|LOCKED_ONLY>`, `[cycle_shop_filter]`, `[set_shop_filter] <filter>`, `[search]`, `[clear_search]`, `[reset_filters]` | Controls interactive catalog/shop filters and triggers the Anvil (or Chat) search prompt. |
| **Economy** | `[buy] [blueprint_id] [--item] [--confirm\|--no-confirm]` | Initiates an atomic purchase through the economy engine (routing through `confirm_action` by default unless `--no-confirm` is set). In non-shop menus, requires `ux.menu.allow-gui-purchase-actions: true` in `config.yml`. |
| | `[confirm] [--unlock\|--item]` / `[cancel]` | Used inside `confirm_action` to commit a direct unlock (`--unlock`), physical item delivery (`--item`), or abort the confirmation. |
| **Feedback** | `[message] <minimessage\|lang:key>`<br>`[actionbar] <minimessage\|lang:key>`<br>`[sound] <sound> [volume] [pitch]` | Sends localized chat/actionbar feedback or plays a sound effect to the clicking player. |
| **Commands** | `[player_command] <cmd>` | Dispatches a command as the clicking player (strictly respecting their permissions). |
| | `[console_command] <cmd>` | Dispatches a command from the server console. |

!!! warning "Preset Supply-Chain Security Guard (`[console_command]`)"
    Third-party/community presets downloaded via `/cb preset download` or applied from `presets/` have all menu `[console_command]` actions **stripped automatically by default**. To deploy a trusted third-party preset that uses `[console_command]`, you must explicitly set `security.allow-preset-commands: true` in `config.yml` **and** pass `--allow-commands` to `/cb preset apply`.

---

## Validation & Diagnostics

Always verify edited menu files before reloading on a live server:

```bash
# Dry-run validate all menu layouts, symbols, materials, and actions:
/cb validate menus

# Reload menus live without restarting the server:
/cb reload menus
```

* If you make a typo in an action name (such as `[next_pag]`), material, or widget name, `/cb validate menus` pinpoints the exact file and path and provides a **"Did you mean?"** suggestion automatically.
* If a `layout:` row has the wrong width or references an undefined symbol character, the validator flags it cleanly before players ever open the GUI.

---

## Next Steps

* **[Built-In Views, Widgets & Custom Shops](custom-menus-views-and-shop.md)**: Explore every `MenuType`, stateful widget, shop category card option, and production hub examples.
* **[Custom Menus Overview & Overrides](custom-menus-overview.md)**: Review precedence layers, templates, and cluster file mirroring.
