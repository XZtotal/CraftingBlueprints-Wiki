# In-Game Menus, Shop & Catalog

CraftingBlueprints includes a complete suite of built-in inventory GUIs: the **Main Hub (`/cb menu`)**, **Recipe-Centric Player Catalog**, **Visual Recipe Viewer**, **Recipe Sources browser**, **Auto-Generated Blueprint Shop (`/cb shop`)**, **Blueprint Info views (`/cb info`)**, and **Admin Catalog (`/cb item list`)**.

All menus enforce item-steal protection, asynchronous preloading, Anvil search input, right-click background back navigation, and ESC session preservation via `/cb return`.

!!! tip "All Built-In Menus are 100% Free — Custom Menu Layouts are Extended"
    * **Base Edition (Free)**: Every built-in menu on this page—Main Hub, Player Catalog, Recipe Viewer, Recipe Sources, Auto-Generated Blueprint Shop (including `shop:` blueprint routing and `ux.menu.*` / `ux.shop.*` toggles in `config.yml`), Blueprint Info views, and Admin Catalog—is **100% included**.
    * **Extended Edition (Supporter Upgrade)**: Unlocks **Custom Menu Configuration (`menus/*.yml`)** to customize layouts, icons, resource-pack models (`custom_model_data`, `item_model`, `hide_tooltip`), reusable templates, custom shop category cards (`shop_categories.yml`), conditional states, sounds, actions, and custom hubs (`menus/custom/*.yml`). See [Custom Menus Overview & Overrides](../extended/custom-menus-overview.md).

---

## 1. Main Hub (`/cb menu`)

By default, `/cb menu` opens the **Main Hub** (`ux.menu.entry-menu: "main_menu"`), a 4-row dashboard linking all progression tools:

```text
/cb menu
```

*(Permission: `craftingblueprints.menu` — enabled by default for all players. Staff inspecting another player via `/cb menu <player>` require `craftingblueprints.admin.menu.others`.)*

| Hub Item | Behavior |
| :--- | :--- |
| **My Blueprints** | Displays your live `{unlocked}/{total}` progress bar and opens the Recipe-Centric Player Catalog (`player_menu`). |
| **Blueprint Shop** | Opens the auto-generated flat-category shop (`/cb shop`), visible when `ux.shop.enabled: true` and the player has `craftingblueprints.shop`. |
| **Discover Locked Recipes** | Shortcut into `player_menu` pre-filtered to still-locked restricted recipes (`LOCKED_ONLY`). |
| **Team Sharing Toggle** | Toggles personal team blueprint sharing (`/cb share toggle`) in one click when team sharing is enabled. |
| **Balance Display** | Conditionally shown on the bottom bar when `ux.shop.enabled: true` and economy is active, displaying the player's formatted currency balance. |
| **Admin Catalog** | Shortcut visible exclusively to staff with `craftingblueprints.admin.item.list`, opening `/cb item list` directly. |

!!! tip "Skipping the Hub"
    Set `ux.menu.entry-menu: "player_menu"` in `config.yml` if you want `/cb menu` to open the player catalog directly. Inspecting another player (`/cb menu <player>`) always opens their catalog directly.

---

## 2. Recipe-Centric Player Catalog (`player_menu`)

The player catalog organizes progression around **recipes** rather than duplicating scroll variants. Each entry renders the target item (including potion colors and enchanted books):

* **Unlocked Recipes** render with an **enchantment glint**, showing whether access is **Permanent**, **Timed** (live countdown), **Finite Uses** (remaining crafts), **Group-Granted**, or **Team-Shared**.
* **Locked Recipes** render **without glint**, displaying derived rarity, shop price when buyable, and minimum locked enchantment threshold (e.g., `≥ IV`) when partially unlocked.

### Progression Consolidation
* **Enchantment Level Dominance**: Permanently unlocking a higher tier (e.g., `Sharpness IV Permanent`) hides obsolete lower tiers, while distinct finite-use tiers remain visible. Locked enchantments consolidate into one entry showing the next locked threshold.
* **Derived Recipe Rarity**: Derives each recipe's rarity badge from its granting `Single` blueprints (falling back to `Package` or `Mystery` sources when no single blueprint exists).
* **Discovery Scope (`ux.menu.locked-discovery-mode`)**:
  * `ALL_RESTRICTED` *(default)*: Displays every restricted recipe on the server, even if no physical blueprint item exists (for example, group-only recipes).
  * `CATALOG_ONLY`: Displays only restricted recipes that have at least one blueprint item capable of granting them.

### Bottom Control Bar & Interactions

Paginated menus use a 6-row layout: rows 1–5 display up to 45 entries, and row 6 holds controls:

| Control | Click Interactions |
| :--- | :--- |
| **Recipe Entry (Rows 1–5)** | **Left-Click**: Open **Recipe Sources** (all blueprints granting this recipe).<br>**Right-Click**: Open **Visual Recipe Viewer** directly. |
| **Back / Close (Slot 45)** | Returns to the previous screen, or closes and clears navigation history if at root. |
| **Category & Station Filter (Slot 46)** | **Left**: Cycle category (`ALL -> CRAFTING -> SMELTING -> POTIONS -> ENCHANTMENTS`).<br>**Shift+Left**: Cycle specific workstation (`CRAFTING`, `SMITHING`, `FURNACE`, `BLAST_FURNACE`, `SMOKER`, `CAMPFIRE`, `STONECUTTER`, `ANVIL`, `ENCHANT_TABLE`, `BREWING_STAND`).<br>**Right**: Reset category and station. |
| **State Filter (Slot 47)** | **Left**: Cycle unlock state (`ALL -> PERMANENT -> TIMED -> USES`). **Right**: Reset. |
| **Previous / Next Page (Slots 48 & 50)** | Pagination showing `{page}/{max_pages}`. |
| **Progress & Locked Toggle (Slot 49)** | Displays `{progress_bar}` and `{page}/{max_pages}`. **Left**: Cycles 3-way locked visibility (`UNLOCKED_ONLY -> ALL -> LOCKED_ONLY`, requires `craftingblueprints.menu.missing`). **Right**: Reset to `UNLOCKED_ONLY`. |
| **Source Filter (Slot 51)** | **Left**: Cycle grant source (`ALL -> PERSONAL -> GROUP -> TEAM_SHARED`). **Right**: Reset. |
| **Search & Rarity Filter (Slot 52)** | **Left**: Opens **Anvil Search** (or chat prompt if `ux.menu.text-input-mode: CHAT`).<br>**Shift+Left**: Cycle registered rarity tiers.<br>**Right**: Clear search and rarity. |
| **Sort Order (Slot 53)** | **Left**: Cycle sort (`TYPE -> A-Z -> Z-A -> RARITY DESC -> RARITY ASC`). **Right**: Reset. |

---

## 3. Auto-Generated Blueprint Shop (`/cb shop`)

Players browse and purchase blueprints across flat 1-level categories without requiring manual shop menus:

```text
/cb shop [category]
```

*(Permission: `craftingblueprints.shop` — enabled by default for all players. Staff opening the shop for another player via `/cb shop [category] <player>` require `craftingblueprints.admin.shop.others`.)*

### Zero-Config Categories & Blueprint `shop:` Routing

By default (`ux.shop.unassigned-buyables-mode: "AUTO_STATION"`), buyable blueprints automatically appear under matching categories (`crafting`, `smithing`, `smelting`, `stonecutting`, `potions`, `enchantments`, `packages`, `mysteries`).

To assign a category, ordering, featured flag, badge, or hidden state on any blueprint or template YAML, use **mapping syntax only** under `shop:`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  netherite_sword_blueprint:
    blueprint: NETHERITE_SWORD
    price: 15000.0
    shop:
      category: "weapons"         # Flat 1-level category ID (mapping syntax required)
      order: 10                   # Lower numbers appear first
      featured: true              # Highlights item in the FEATURED quick filter
      badge: "<gold>★ TOP</gold>" # Optional badge shown in shop lore

  hidden_admin_scroll:
    blueprint: BEACON
    price: 50000.0
    shop:
      hidden: true                # Keeps /cb buy working while hiding from /cb shop
```

*(Inline mapping syntax such as `shop: { category: "weapons" }` or `shop: { hidden: true }` is also valid.)*

### Live Purchase Validation & Ownership Rules

Before spending currency, `/cb shop` evaluates live ownership across Singles, Packages, and Mystery pools:

* **Available**: Displays effective price (with original price strikethrough when discounted), composite `extra_costs`, remaining quota, and partial-ownership counts for packages.
* **No Benefit — Already Owned (Blocked)**: If a player already permanently owns the blueprint (or every entry in a package/mystery, including higher permanent enchantment caps), direct purchases are blocked to prevent wasted currency.
* **Physical Item Ownership Rule**: Non-Mystery blueprints with effective `ownership: true` **cannot be purchased as physical items** (because bound physical items cannot be traded to other players).
* **Limit Reached / Cooldown / Unmet Requirements**: Highlights remaining quota, live cooldown timer, missing prerequisites, or insufficient balances.

### Shop Interactions

* **Left-Click**: Opens the **unified purchase confirmation modal** where the player chooses between:
  * **Direct Unlock** (when available and beneficial), or
  * **Physical Blueprint Item** (when `economy.buy.allow-as-item: true`, the player has `craftingblueprints.buy.item`, and the blueprint is shareable / not blocked by effective `ownership: true`).
* **Shift + Left-Click** *(Admin Only)*: Reserved for staff with **`craftingblueprints.admin.item.get`** inside `shop_category` (and `recipe_sources`) to receive the physical blueprint item directly without spending currency.
* **Right-Click**: Opens the blueprint's detailed Info view (`single_info` / `package_info` / `mystery_info`), returning to the exact shop category and page on Back.
* **Quick Filters & Search**: Filter by `ALL`, `BUYABLE_NOW`, `WITH_BENEFIT`, or `FEATURED`; sort by `ORDER`, `PRICE_ASC`, `PRICE_DESC`, `RARITY_DESC`, or `NAME_ASC`; search globally across the shop via Anvil Search.

---

## 4. Recipe Sources, Visual Recipe Viewer & Blueprint Info

### Recipe Sources (`recipe_sources`)
Opened by **Left-Clicking** any recipe in `player_menu`, or by running `/cb info` while holding any restricted non-blueprint item:
* Lists every `Single`, `Package`, and `Mystery` blueprint capable of granting that recipe, showing modality, rarity, and buy price.
* **Left-Click** opens the blueprint's full info screen; staff with **`craftingblueprints.admin.item.get`** can **Shift + Left-Click** to receive the physical blueprint item directly.

### Visual Recipe Viewer (`recipe_viewer`)
Opened by **Right-Clicking** a recipe in `player_menu` or clicking **View Recipe** inside `single_info`:
* **3×3 Crafting Grids**: Renders shaped and shapeless placements and cycles ingredient tag choices automatically.
* **Smelting, Stonecutter & Smithing**: Displays inputs, workstation icon (with cook time and XP), and output stack count.
* **Multi-Recipe Pagination**: Cycle through multiple matching recipes (for example, Furnace vs. Blast Furnace) using `<` and `>`.

### Blueprint Inspection (`/cb info [id]`)
Displays the **Discovery Compass** (`obtain_hint`, buy price and `extra_costs`, limits/cooldowns, loot tables), **Live Requirements Checklist** (`✔` passed / `✖` missing), and metadata indicators (permanence, finite uses, duration, owner, rarity, max enchantment level cap, workstation scope, and Mystery duplicate policy).

---

## 5. Navigation Stack, Fresh Command Reset & ESC `/cb return`

CraftingBlueprints maintains a per-player navigation stack across menus:

```mermaid
flowchart TD
    Hub["<b>1. Main Hub</b><br/><code>/cb menu</code> (Stack Reset)"]
    Cat["<b>2. Player Catalog</b><br/>Filtered to Enchantments"]
    Src["<b>3. Recipe Sources</b><br/>Left-Click Sharpness IV"]
    Info["<b>4. Blueprint Info</b><br/>Inspects Single / Package"]
    Restore["<b>ESC Pressed</b><br/>Stack preserved — run <code>/cb return</code>"]
    Clear["<b>Close Button / New Top-Level Command</b><br/>Stack cleared cleanly"]

    Hub --> Cat --> Src --> Info
    Info -->|Press ESC| Restore
    Info -->|Right-Click Background / Back| Src
    Info -->|Click Close or run /cb shop| Clear
```

* **ESC Preserves Navigation Stack**: Closing any menu with `ESC` preserves your navigation stack so **`/cb return`** (alias `/cb re`) reopens the exact screen, filters, and page.
* **Fresh Command Reset**: Running any new top-level command (`/cb menu`, `/cb shop`, `/cb info`, `/cb item list`) **resets the navigation stack cleanly**, displaying **Close** instead of a stale **Back** button.
* **Explicit `[close]` Clears History**: Clicking the **Close** button permanently clears navigation history so `/cb return` does not reopen a dismissed session.
* **Quick Background Back**: Right-clicking any empty slot or filler pane steps back one level whenever a parent menu exists in the stack.

---

## 6. Menu & Shop Configuration (`config.yml`)

All built-in menu and shop toggles live under `ux:` in `config.yml` (available in both Base and Extended editions):

```yaml
ux:
  menu:
    show-missing-toggle: true
    page-turn-sound: true
    # Default entry menu for /cb menu ("main_menu", "player_menu", or custom menu ID in Extended)
    entry-menu: "main_menu"
    click-cooldown-ms: 120
    allow-gui-purchase-actions: false
    # Interactive search & prompt input mode: ANVIL (default, zero XP cost) or CHAT
    text-input-mode: "ANVIL"
    max-lore-line-length: 60
    # ALL_RESTRICTED (default) | CATALOG_ONLY
    locked-discovery-mode: "ALL_RESTRICTED"
  shop:
    enabled: true
    require-confirmation: true
    # AUTO_STATION (default) | OPT_IN | UNCATEGORIZED | AUTO_FOLDER
    unassigned-buyables-mode: "AUTO_STATION"
    hide-unavailable-worlds: true
    hide-outside-availability-window: false
    hide-no-benefit-by-default: false
```

---

## 7. Admin Blueprint Catalog (`/cb item list`) & Immutability

Staff with **`craftingblueprints.admin.item.list`** can browse, filter, inspect, and manage registered blueprints via:

```text
/cb item list
```

* **Bottom Control Filters**: Filter by **Kind** (`ALL | SINGLE | PACKAGE | MYSTERY`), **Origin** (`ALL | FILE_MANAGED | MANUAL`), and **Anvil Search**.
* **Click Actions**:
  * **Left-Click** *(requires `craftingblueprints.admin.item.edit`)*: Opens the blueprint editor for manual database blueprints (file-managed YAML blueprints reject in-game edits).
  * **Right-Click**: Opens the detailed blueprint info view.
  * **Shift + Left-Click** *(requires `craftingblueprints.admin.item.get`)*: Grants the physical blueprint item directly to your inventory.

### File-Managed Immutability & Anti-Steal Protection

1. **File-Managed Blueprints (`blueprints/*.yml`)**: Marked with a read-only file badge. In-game edits are rejected so operator clicks never drift from YAML files or cluster file sync. Use `/cb item duplicate <source_id> <target_id>` to clone a file-managed blueprint into an editable manual copy.
2. **Zero-Steal Guarantee**: Every GUI icon carries an immutable menu protection tag. All clicks, drags, hotbar swaps, offhand swaps, and drops on non-input slots are cancelled, and any stray menu icon detected outside an active menu is purged immediately.

---

## 8. Diagnostics & Troubleshooting

### Diagnostic Commands & Reports

* **`/cb status`**: Inspect active menu/shop configuration, economy providers, and registered blueprint counts.
* **`/cb validate`**: Validate YAML blueprints and custom menus (Extended Edition) before reloading.
* **`/cb cani <target>`**: Verify whether a recipe is restricted and unlocked for a player.
* **`exports/`**: Inspect `plugins/CraftingBlueprints/exports/registered_blueprints.txt` and `system_summary.txt` to confirm shop eligibility and catalog entries.

### Common Edge Cases

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **`/cb shop` is disabled or empty** | `ux.shop.enabled` or `economy.enabled` is `false`, or no blueprints have buy pricing enabled. | Enable `ux.shop.enabled: true` and `economy.enabled: true`, verify `price > 0` (or `economy.buy.enabled: true`), and check `ux.shop.unassigned-buyables-mode`. |
| **Cannot buy a blueprint as a physical item in shop modal** | `economy.buy.allow-as-item` is `false`, player lacks `craftingblueprints.buy.item`, or a non-Mystery blueprint has effective `ownership: true`. | Verify `allow-as-item`, player permission, and `ownership` settings. |
| **Locked recipes not visible in `/cb menu`** | Locked visibility starts on `UNLOCKED_ONLY`, or player lacks `craftingblueprints.menu.missing`. | Click the center **Progress Book** (Slot 49) to cycle `UNLOCKED_ONLY -> ALL -> LOCKED_ONLY` and check `ux.menu.show-missing-toggle: true`. |
| **`/cb return` says no previous menu** | History was cleared by clicking **Close** or running a fresh top-level command, or no menu was opened yet. | Open `/cb menu` or `/cb shop`; press `ESC` (instead of Close) when you want `/cb return` to resume later. |
| **Admin cannot edit or grab items in `/cb item list` or `/cb shop`** | Missing `craftingblueprints.admin.item.edit` or `craftingblueprints.admin.item.get`, or blueprint is file-managed (`blueprints/*.yml`). | Grant the corresponding `craftingblueprints.admin.item.*` permission; for file-managed items, edit YAML or use `/cb item duplicate`. |

---

## Next Steps

* **[Custom Menus Overview & Overrides (Extended Edition)](../extended/custom-menus-overview.md)** — Customize menu layouts, resource-pack models, shop categories, and custom hubs in YAML.
* **[Player Command Guide](../operations/player-commands.md)** — Command reference for `/cb menu`, `/cb shop`, `/cb info`, and `/cb return`.
* **[Economy, Placeholders & PDC Tags](../operations/integrations-papi-pdc.md)** — Multi-currency pricing, composite costs, and purchase limits.
