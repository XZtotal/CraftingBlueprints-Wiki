!!! tip "Built-In In-Game Menus are 100% Free"
    CraftingBlueprints is designed to be free for everyone: the complete suite of built-in menus—including the Main Hub (`/cb menu`), Recipe-Centric Player Catalog, Visual 3×3 Recipe Viewer, Recipe Sources, Auto-Generated Blueprint Shop (`/cb shop`), Blueprint Info views, Admin Catalog (`/cb item list`), and ESC restoration (`/cb return`)—is fully included in the free Base Edition. See [In-Game Menus & Catalog](../mechanics/menus-and-catalog.md).

    The **Extended Edition** is created for users who wish to **support the ongoing development of the project**, unlocking full **Custom Menu Configuration** (`menus/*.yml`): custom ASCII layouts, overriding any built-in menu, creating custom hubs and portals (`menus/custom/*.yml`), customizing shop category cards (`shop_categories.yml`), resource-pack UI models (`custom_model_data`, `item_model`, `hide_tooltip`), reusable menu templates, conditional button states, custom sounds, and declarative click actions.

# Custom Menus Overview & Overrides

In **CraftingBlueprints Extended**, every player-facing inventory GUI is powered by a declarative, Git-friendly YAML configuration system located in `plugins/CraftingBlueprints/menus/`.

Just like `blueprints/`, the custom menu system supports modular subfolders, reusable mixin templates, cascading directory defaults, real-time IDE autocompletion (`menu.schema.json`), live hot-reload without restarting your server, and automatic multi-server synchronization over the Cluster File Distribution Bus.

---

## Edition Boundary & Transparent Fallback

```mermaid
flowchart LR
    subgraph Base["Base Edition (Free for Everyone)"]
        direction TB
        B1["All Built-In Menus Ready Out of the Box"]
        B2["Main Hub, Player Catalog &amp; Recipe Viewer"]
        B3["Auto-Generated Shop (/cb shop) &amp; Info Views"]
        B4["Behavior Toggles in config.yml (ux.menu / ux.shop)"]
    end

    subgraph Extended["Extended Edition (Supporter Upgrade)"]
        direction TB
        E1["Override Any Built-In Menu Layout &amp; Icons"]
        E2["Custom Hubs &amp; Portals (menus/custom/*.yml)"]
        E3["Custom Shop Categories (shop_categories.yml)"]
        E4["Resource-Pack Models, States, Sounds &amp; Actions"]
    end

    Base -->|Extended Edition| Extended
```

### Transparent Fallback
If a server running the free Base Edition contains custom YAML overrides in `menus/` (or deploys a preset that bundles custom menu themes), CraftingBlueprints safely falls back to the built-in default menu layouts. All player commands (`/cb menu`, `/cb shop`, `/cb info`, `/cb return`) continue operating cleanly with zero errors.

---

## Directory Anatomy (`plugins/CraftingBlueprints/menus/`)

The menu directory path is fixed and canonical so tutorials, presets, and multi-server cluster mirroring work identically across every server:

```text
plugins/CraftingBlueprints/menus/
├── menu.schema.json              # Auto-extracted JSON Schema (Draft 7) for IDE IntelliSense
├── defaults/                     # Bundled default menu layouts (Priority 0 — ALWAYS REGENERATED)
│   ├── 00_templates.yml          # Shared default sounds, filler panes, pagination arrows, Back/Close
│   ├── main_menu.yml             # Main Hub (/cb menu)
│   ├── player_menu.yml           # Recipe-Centric Player Catalog
│   ├── shop_categories.yml       # Default flat 1-level shop categories
│   ├── shop_home.yml             # Blueprint Shop Home (/cb shop)
│   ├── shop_category.yml         # Blueprint Shop Category grid
│   ├── single_info.yml           # Single Blueprint inspection (/cb info)
│   ├── recipe_viewer.yml         # Visual 3×3 / Furnace / Stonecutter / Smithing viewer
│   ├── recipe_sources.yml        # Blueprint items that grant a selected recipe
│   ├── package_info.yml          # Package Blueprint inspection
│   ├── mystery_info.yml          # Mystery Scroll pool & odds inspection
│   └── confirm_action.yml        # Atomic purchase confirmation modal
├── presets/                      # Preset menu themes deployed by /cb preset apply (Priority 10)
│   └── <preset_id>/
│       └── ...
├── custom/                       # Your own custom hubs, portals & profession menus (Priority 100)
│   └── forge_hub.yml
└── player_menu.yml               # Direct local override of a built-in menu (Priority 100)
```

---

## Always-Regenerated `menus/defaults/` Rule

!!! warning "Never Edit Files Inside `menus/defaults/`"
    Every file inside `menus/defaults/` (and `menus/menu.schema.json`) is **plugin-managed and overwritten on every server startup and `/cb reload menus`**. This ensures plugin updates always ship fresh default layouts, new widgets, and fixes automatically.

### How to Customize a Built-In Menu Safely

To customize any built-in menu (for example, `main_menu.yml`, `player_menu.yml`, `shop_home.yml`, or `shop_categories.yml`):

1. **Copy** the file from `menus/defaults/` to the root `menus/` folder (for example: copy `menus/defaults/main_menu.yml` to `menus/main_menu.yml`).
2. Update the schema header on Line 1 to match the new relative path (`# yaml-language-server: $schema=./menu.schema.json`).
3. Edit the layout, icons, titles, lore, sounds, or actions as desired.
4. Run `/cb validate menus` to verify syntax and semantics, then `/cb reload menus` to apply live without restarting.

Because files placed directly in `menus/` (or `menus/custom/`) automatically receive **Priority `100`**, your customized copy cleanly overrides both `menus/defaults/` (`0`) and any active preset theme in `menus/presets/<id>/` (`10`). If you ever want to revert to the built-in default, simply delete your local copy and run `/cb reload menus`.

---

## Three-Tier Precedence Model

When multiple files declare the same menu ID (or the same shop category ID under `shop_categories:`), the engine resolves conflicts deterministically by **priority** first, then **alphabetical relative path order (First-Win)**:

| Layer / Directory | Default `priority` | Operational Behavior |
| :--- | :---: | :--- |
| **Built-In Safety Fallback** | `-100` | Embedded safety net guaranteeing core menus never break even if disk files are deleted. |
| **Defaults (`menus/defaults/**`)** | `0` | Shipped reference layouts. Automatically regenerated on startup/reload and overridden by presets or local files. |
| **Presets (`menus/presets/<id>/**`)** | `10` | Optional menu themes deployed via `/cb preset apply`. Automatically yield to local overrides and revert cleanly on `/cb preset remove <id>`. |
| **Local Admin Files (`menus/**`)** | `100` | Your local overrides (`menus/*.yml`) and custom menus (`menus/custom/*.yml`). Always take precedence unless explicitly assigned a lower `priority:`. |

* **Explicit Priority Override**: Any individual menu or shop category may set `priority: <int>` to fine-tune ordering.
* **Tie-Breaker**: If two files define the same lowercase ID at the exact same priority, the alphabetically first relative path wins and the duplicate is logged as a warning in `/cb validate menus`.

---

## Template Composition & Cascading Defaults

Custom menus reuse the exact same modular inheritance engine as `blueprints/`:

```mermaid
flowchart LR
    P["Parent Folder<br/><code>default:</code>"] --> C["Current Folder<br/><code>default:</code>"]
    C --> F["File-Level<br/><code>file_default:</code>"]
    F --> T["Mixin<br/><code>templates:</code>"]
    T --> L["Menu Local<br/>Definition"]
```

### 1. Reusable Templates (`templates:`)
Define shared sounds, filler glass panes, pagination arrows, and click cooldowns once in `menus/00_templates.yml` (visible to all subfolders) and apply them to any menu via `templates: [my_theme, standard_pagination]`:

```yaml
# yaml-language-server: $schema=./menu.schema.json
# plugins/CraftingBlueprints/menus/00_templates.yml

templates:
  dark_forge_theme:
    click_cooldown_ms: 100
    sounds:
      open: { sound: "BLOCK_ANVIL_PLACE", volume: 0.3, pitch: 1.4 }
      click: { sound: "UI_BUTTON_CLICK", volume: 0.7, pitch: 1.2 }
      page_turn: { sound: "ITEM_BOOK_PAGE_TURN", volume: 0.8, pitch: 1.0 }
      error: { sound: "ENTITY_VILLAGER_NO", volume: 0.8, pitch: 0.9 }
      success: { sound: "ENTITY_EXPERIENCE_ORB_PICKUP", volume: 0.8, pitch: 1.3 }
      back: { sound: "UI_BUTTON_CLICK", volume: 0.5, pitch: 0.9 }
    items:
      "#":
        material: BLACK_STAINED_GLASS_PANE
        name: " "
        hide_tooltip: true
```

### 2. Deep-Merge Rules
* **Maps (`sounds`, `items`, `content`, `content.entries`, `extra_slots`)**: Recursively deep-merged—override only the keys you want to change (or set `replace: true` inside an item symbol to replace it completely).
* **Lists (`layout`, `lore`, `actions.<trigger>`, `states`, `item_flags`)**: Replaced cleanly by the most specific declaration.
* **Scalars (`title`, `rows`, `inventory_type`, `update_interval_ticks`, `click_cooldown_ms`, `permission`)**: Overwritten by the most specific declaration.
* **Severing Inheritance**: Add `inherit: false` in a folder `default:` or `file_default:` to start from a clean slate without parent folder defaults.

---

## Live Hot-Reload, Multi-Server Sync & CLI Workflow

### 1. Automatic Hot-Reload
When `file-management.auto-reload.enabled: true` is configured on your server (or Master Node), saving any YAML file inside `menus/` automatically validates and reloads the menu registry after the debounce window, refreshing open player menus without kicking players or losing their navigation stack.

### 2. Atomic Fail-Safe Protection
If a saved YAML file contains a syntax error (such as broken indentation or a stray tab), the reload **aborts atomically**:
* Your previously active menus remain live and unaffected.
* The console reports the exact filename, line number, and column of the syntax error.

### 3. Multi-Server Cluster Distribution
On Velocity/BungeeCord networks running the [Cluster File Distribution Bus](../storage/cluster-file-bus.md) with `cluster.file-sync.enabled: true`, `menus/` is automatically mirrored alongside `blueprints/`, `images/`, `configs/`, and `loot/`. Editing a menu on the **Master Node** mirrors it to every **Worker Node** via MySQL and refreshes open player menus cluster-wide.

### 4. Administrative Commands & Permissions

| Command | Permission | Description |
| :--- | :--- | :--- |
| `/cb validate menus` | `craftingblueprints.admin.validate` | Dry-run linter verifying row widths, undefined layout symbols, unknown materials, broken `[open_menu]` targets, and typos with closest-match suggestions. |
| `/cb reload menus` | `craftingblueprints.admin.reload.menus` | Reloads all files in `menus/`, refreshes open player menus, and pushes changes to Workers if running as Master. |
| `/cb menu open <menu_id> [player]` | `craftingblueprints.admin.menu.open.<menu_id>` *(or `.*`)* | Opens any registered built-in or custom menu ID directly (add `craftingblueprints.admin.menu.others` when targeting another player). |
| `/cb shop [category] <player>` | `craftingblueprints.admin.shop.others` | Opens the blueprint shop home or a specific category for another player. |
| `/cb item list` | `craftingblueprints.admin.item.list` | Opens the administrative blueprint catalog manager (also controls visibility of the Admin Catalog button in `main_menu`). |
| `/cb status` | `craftingblueprints.admin.status` | Reports total loaded menus (core active, preset-themed, and custom menus). |

---

## IDE IntelliSense (`menu.schema.json`)

Every menu YAML file supports real-time autocompletion, enum validation, and hover documentation in VS Code and IntelliJ IDEA via `plugins/CraftingBlueprints/menus/menu.schema.json`:

* **Files at `menus/` root** (e.g. `menus/main_menu.yml`):
  ```yaml
  # yaml-language-server: $schema=./menu.schema.json
  ```
* **Files in subfolders** (e.g. `menus/custom/forge_hub.yml`):
  ```yaml
  # yaml-language-server: $schema=../menu.schema.json
  ```

See [IDE IntelliSense & Schema Validation](../authoring/ide-schema-validation.md) for workspace-wide VS Code and JetBrains mapping snippets.

---

## Next Steps

* **[Menu Layouts, Items, Conditions & Actions](custom-menus-schema.md)**: Complete YAML reference for ASCII grids, resource-pack visual metadata, hybrid `lang:` localization, `when:` predicates, and click actions.
* **[Built-In Views, Widgets & Custom Shops](custom-menus-views-and-shop.md)**: Customize every built-in `MenuType`, bind stateful widgets, configure `shop_categories.yml`, and build custom profession hubs.
