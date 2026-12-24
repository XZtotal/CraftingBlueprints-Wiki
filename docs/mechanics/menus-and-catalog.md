# In-Game Menus, Shop & Catalog

CraftingBlueprints ships a complete, modern suite of in-game inventory GUIs—including a **Main Hub (`/cb menu`)**, a **Recipe-Centric Player Catalog**, a **Visual Recipe Viewer**, a **Recipe Sources browser**, an **Auto-Generated Blueprint Shop (`/cb shop`)**, rich **Blueprint Info views (`/cb info`)**, and an **Administrative Catalog (`/cb item list`)**.

Every menu eliminates item-stealing vulnerabilities, uses zero-flicker asynchronous preloading, supports instant Anvil search input, preserves navigation history across accidental `ESC` keypresses (`/cb return`), and allows quick **right-click anywhere on the background** to step back to the previous screen.

!!! tip "All Built-In Menus are 100% Free — Custom Menu Layouts are Extended"
    * **Base Edition (Free for Everyone)**: Every built-in menu on this page—Main Hub, Player Catalog, Recipe Viewer, Recipe Sources, Auto-Generated Blueprint Shop (including `shop:` blueprint routing and `ux.menu.*` / `ux.shop.*` toggles in `config.yml`), Blueprint Info views, and Admin Catalog—is **100% included** out of the box.
    * **Extended Edition (Supporter Upgrade)**: Unlocks full **Custom Menu Configuration (`menus/*.yml`)** to customize layouts, icons, resource-pack models (`custom_model_data`, `item_model`, `hide_tooltip`), reusable menu templates, custom shop category cards (`shop_categories.yml`), conditional states, sounds, actions, and custom hubs (`menus/custom/*.yml`). See [Custom Menus Overview & Overrides](../extended/custom-menus-overview.md).

---

## 1. Main Hub (`/cb menu`)

By default, running `/cb menu` opens the **Main Hub** (`ux.menu.entry-menu: "main_menu"`), giving players a clean 4-row dashboard with instant access to every progression tool:

```text
/cb menu
```

*(Permission: `craftingblueprints.menu` — Enabled by default for all players).*

| Hub Portal | Behavior |
| :--- | :--- |
| **My Blueprints** | Displays your live `{unlocked}/{total}` progress bar and opens the Recipe-Centric Player Catalog. |
| **Blueprint Shop** | Opens the auto-generated flat-category shop (`/cb shop`), visible whenever `ux.shop.enabled: true` and the player has `craftingblueprints.shop`. |
| **Discover Locked Recipes** | Jumps straight into the Player Catalog pre-filtered to still-locked restricted recipes (`LOCKED_ONLY`). |
| **Team Sharing Toggle** | Toggles personal team blueprint sharing (`/cb share toggle`) in one click when team sharing is active. |
| **Balance Display** | Shows the player's formatted currency balance on the bottom bar. |
| **Admin Catalog** | Visible exclusively to staff with `craftingblueprints.item.list`, opening `/cb item list` directly. |

!!! tip "Skipping the Hub"
    If you prefer `/cb menu` to open the player's blueprint grid directly without the Main Hub, set `ux.menu.entry-menu: "player_menu"` in `config.yml`. Inspecting another player (`/cb menu <player>`) always opens their catalog directly.

---

## 2. Recipe-Centric Player Catalog (`player_menu`)

The player catalog organizes progression around **recipes** rather than duplicating individual scroll variants. Every entry renders the **real target item** (including potion colors and enchanted books):

* **Unlocked Recipes** render with an **enchantment glint** (`glowing`), clearly displaying whether access is **Permanent**, **Timed** (with live countdown), **Finite Uses** (remaining crafts), **Group-Granted**, or **Team-Shared**.
* **Locked Recipes** render **without glint** (non-glowing), displaying their derived rarity, shop price if buyable, and minimum locked enchantment threshold (e.g. `≥ IV`) when partially unlocked.

### Smart Progression Consolidation
* **Enchantment Level Dominance**: Permanently unlocking a higher tier (e.g., `Sharpness IV Permanent`) automatically hides obsolete lower temporary/permanent tiers (`Sharpness III Uses`), while non-permanent grants (such as two different finite-use tiers) stay visible side by side. Locked enchantments consolidate into a single entry showing the next remaining locked threshold rather than spamming one slot per level.
* **Derived Recipe Rarity**: Automatically derives each recipe's rarity badge from its granting `Single` blueprints (falling back to `Package`/`Mystery` sources when no single blueprint exists), enabling accurate rarity filtering and sorting.
* **Configurable Discovery Scope (`ux.menu.locked-discovery-mode`)**:
  * `ALL_RESTRICTED` *(default)*: Displays every restricted recipe on the server, even if no physical blueprint item exists yet (e.g., group-only recipes).
  * `CATALOG_ONLY`: Displays only restricted recipes that have at least one blueprint item capable of granting them.

### Bottom Control Bar & Interactions

All paginated menus follow a unified 6-row layout: rows 1–5 display up to 45 entries, and row 6 houses all controls:

| Control | Click Interactions |
| :--- | :--- |
| **Recipe Entry (Rows 1–5)** | **Left-Click**: Open **Recipe Sources** (all blueprints that grant this recipe).<br>**Right-Click**: Open **Visual Recipe Viewer** directly for this recipe. |
| **Back / Close (Slot 45)** | Returns to the previous menu (or closes if at root). |
| **Category & Station Filter (Slot 46)** | **Left**: Cycle category (`ALL → CRAFTING → SMELTING → POTIONS → ENCHANTMENTS`).<br>**Shift+Left**: Cycle specific workstation (`FURNACE`, `BLAST_FURNACE`, `ANVIL`, `ENCHANT_TABLE`, etc.).<br>**Right**: Reset category & station. |
| **State Filter (Slot 47)** | **Left**: Cycle unlock state (`ALL → PERMANENT → TIMED → USES`). **Right**: Reset. |
| **Previous / Next Page (Slots 48 & 50)** | Fast pagination displaying current `{page}/{max_pages}` in lore. |
| **Progress & Locked Toggle (Slot 49)** | Displays `{progress_bar}` and `{page}/{max_pages}`. **Left**: Cycles locked visibility (`UNLOCKED_ONLY → ALL → LOCKED_ONLY`, requires `craftingblueprints.menu.missing`). **Right**: Reset to `UNLOCKED_ONLY`. |
| **Source Filter (Slot 51)** | **Left**: Cycle grant source (`ALL → PERSONAL → GROUP → TEAM_SHARED`). **Right**: Reset. |
| **Search & Rarity Filter (Slot 52)** | **Left**: Opens **Anvil Search** (or Chat prompt if `ux.menu.text-input-mode: CHAT`).<br>**Shift+Left**: Cycle registered rarity tiers.<br>**Right**: Clear search & rarity. |
| **Sort Order (Slot 53)** | **Left**: Cycle sort (`TYPE → A-Z → Z-A → RARITY DESC → RARITY ASC`). **Right**: Reset. |

---

## 3. Auto-Generated Blueprint Shop (`/cb shop`)

Players browse and buy blueprints across clean **flat 1-level categories** without administrators having to build shop menus manually:

```text
/cb shop [category]
```

*(Permission: `craftingblueprints.shop` — Enabled by default for all players; staff can open for another player with `/cb shop [category] <player>` using `craftingblueprints.shop.others`).*

### Zero-Config Categories & Blueprint `shop:` Routing
By default (`ux.shop.unassigned-buyables-mode: "AUTO_STATION"`), every buyable blueprint automatically appears in a matching category (`crafting`, `smithing`, `smelting`, `stonecutting`, `potions`, `enchantments`, `packages`, `mysteries`).

You can also assign categories, ordering, featured status, or hide items directly in any blueprint or template YAML file (100% supported in both Base and Extended editions):

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  netherite_sword_blueprint:
    blueprint: NETHERITE_SWORD
    price: 15000.0
    shop:
      category: "weapons"         # Flat 1-level category ID (or shorthand: shop: "weapons")
      order: 10                   # Lower numbers appear first
      featured: true              # Highlights item in the FEATURED quick filter
      badge: "<gold>★ TOP</gold>" # Optional promotional badge in shop lore
```

Use `shop: false` (or `shop: { hidden: true }`) to keep a blueprint purchasable via `/cb buy` while hiding it from `/cb shop`.

### Live No-Benefit Protection & Purchase States
Before a player spends currency in `/cb shop`, the shop evaluates live ownership across Singles, Packages, and Mystery pools:

* **Available**: Shows effective discounted price (with original price strikethrough when discounted), composite `extra_costs`, remaining quota, and partial-ownership counts for packages.
* **No Benefit — Already Owned (Blocked)**: If a player already permanently owns the blueprint (or every single item in a package/mystery, including higher permanent enchantment caps), the shop clearly flags it and blocks accidental wasted purchases (unless physical repeat purchase is enabled via `allow_if_owned` / `allow_as_item`, which shows a clear warning).
* **Limit Reached / On Cooldown**: Displays remaining quota or a live ticking cooldown countdown.
* **Locked Requirements / Insufficient Funds**: Clearly highlights unmet prerequisites or missing primary/`extra_costs` balances.

### Shop Interactions
* **Left-Click**: Purchase blueprint (routes through the **Confirmation Modal** by default via `ux.shop.require-confirmation: true`, displaying exact price, `extra_costs`, delivery mode, and remaining limits).
* **Shift + Left-Click**: Purchase as a physical blueprint item (when `allow_as_item: true` and the player has `craftingblueprints.buy.item`).
* **Right-Click**: Open the blueprint's detailed Info menu (`single_info` / `package_info` / `mystery_info`), returning seamlessly to the exact shop category and page on Back.
* **Quick Filters & Search**: Filter categories or items by `ALL`, `BUYABLE_NOW`, `WITH_BENEFIT`, or `FEATURED`, sort by `ORDER`, `PRICE_ASC`, `PRICE_DESC`, `RARITY_DESC`, or `NAME_ASC`, and search globally across the entire shop via Anvil Search.

---

## 4. Recipe Sources, Visual Recipe Viewer & Blueprint Info

### Recipe Sources (`recipe_sources`)
Opened by **Left-Clicking** any recipe in `player_menu`, or by running `/cb info` while **holding any restricted non-blueprint item** (vanilla item, custom item, potion, or enchanted book) in your main hand:
* Lists every `Single`, `Package`, and `Mystery` blueprint in the catalog that can grant that recipe, displaying modality, rarity, and buy price.
* Left-clicking any source opens its full inspection view; admins with `craftingblueprints.item.get` can **Shift + Left-Click** to obtain the physical blueprint item directly.

### Visual Recipe Viewer (`recipe_viewer`)
Opened by **Right-Clicking** any recipe in `player_menu` or clicking the **View Recipe** button inside `single_info`:
* **3×3 Crafting Grids**: Renders exact shaped/shapeless ingredient placements and automatically cycles tag choices (such as any plank or log type) every second.
* **Smelting, Stonecutter & Smithing**: Displays inputs, workstation icon (with cook time & XP), and output stack count.
* **Multi-Recipe Pagination**: Cycle through all matching recipes (e.g. Furnace vs. Blast Furnace) using `<` and `>`.

### Blueprint Inspection (`/cb info [id]`)
Inspecting a Single, Package, or Mystery blueprint displays:
* **Discovery Compass**: Summarizes custom `obtain_hint`, `/cb buy` price & `extra_costs`, limits/cooldowns, world loot tables, and prerequisites.
* **Live Requirements Checklist**: Evaluates every `requires:` and `economy.buy.requires:` condition live for the viewer (`✔` passed / `✖` missing).
* **Metadata Indicators**: Permanence, finite uses, duration, owner head, rarity badge, **Max Enchantment Level Cap** (`IV (4)` or `Unlimited`), **Workstation Scope**, and **Duplicate Policy** (for Mystery Scrolls).

---

## 5. Navigation Stack, Quick Back & ESC Restoration (`/cb return`)

CraftingBlueprints tracks lightweight navigation routes so players never lose their place—even after pressing `ESC` or following a live `/cb reload`:

```mermaid
flowchart TD
    Hub["<b>1. Main Hub</b><br/><code>/cb menu</code>"]
    Cat["<b>2. Player Catalog</b><br/>Filtered to Enchantments"]
    Src["<b>3. Recipe Sources</b><br/>Left-Click Sharpness IV"]
    Info["<b>4. Blueprint Info</b><br/>Inspects Single/Package"]
    Restore["<b>5. ESC Restoration</b><br/>Run <code>/cb return</code> to resume"]

    Hub --> Cat --> Src --> Info
    Info -->|Accidental ESC Pressed| Restore
    Info -->|Right-Click Background / Back Button| Src
```

* **Quick Background Back**: Right-clicking any empty slot or decorative filler pane automatically steps back to the previous menu whenever a parent screen exists in the stack (never accidentally closing the root menu).
* **ESC Session Preservation**: If you accidentally press `ESC`, run `/cb return` (alias `/cb re`) to reopen the exact screen, filters, and page you were viewing.

---

## 6. Menu & Shop Configuration (`config.yml`)

All behavioral toggles live under `ux:` in `plugins/CraftingBlueprints/config.yml` (100% available in both Base and Extended editions):

```yaml
ux:
  menu:
    # Show the Progress & Locked Recipes toggle button in player_menu
    show-missing-toggle: true
    # Play page-turn sound feedback in paginated menus
    page-turn-sound: true
    # Default entry menu opened by /cb menu ("main_menu" hub, "player_menu", or a custom menu ID in Extended)
    entry-menu: "main_menu"
    # Anti-spam click throttle across all GUIs in milliseconds (0 = disabled)
    click-cooldown-ms: 120
    # Keep non-shop menus (player_menu, single_info) strictly read-only by default (independent of /cb shop)
    allow-gui-purchase-actions: false
    # Interactive search & prompt input mode: ANVIL (default, zero XP cost) or CHAT
    text-input-mode: "ANVIL"
    # Maximum characters per lore line before automatic word-wrapping (default: 60; 0 = disabled)
    max-lore-line-length: 60
    # Locked recipes shown in player_menu: ALL_RESTRICTED (default) or CATALOG_ONLY
    locked-discovery-mode: "ALL_RESTRICTED"
  shop:
    # Master toggle for /cb shop and the Shop portal in main_menu
    enabled: true
    # Require confirmation modal before charging currency in /cb shop
    require-confirmation: true
    # How buyables without an explicit shop: block are categorized:
    # AUTO_STATION (default) | OPT_IN | UNCATEGORIZED | AUTO_FOLDER
    unassigned-buyables-mode: "AUTO_STATION"
    # Hide blueprints whose economy.buy.worlds excludes the player's current world
    hide-unavailable-worlds: true
    # Hide blueprints outside their available_from / available_until date window
    hide-outside-availability-window: false
    # Hide items with no progression benefit by default in shop views
    hide-no-benefit-by-default: false
```

---

## 7. Admin Blueprint Catalog (`/cb item list`) & Immutability

Administrators can browse, filter, search, inspect, and edit registered blueprints via:

```text
/cb item list
```

* **Bottom Control Filters**: Filter by **Kind** (`ALL | SINGLE | PACKAGE | MYSTERY`), **Origin** (`ALL | FILE_MANAGED | MANUAL`), and **Anvil Search**.
* **Click Actions**:
  * **Left-Click**: Opens the blueprint modifier menu (for manual DB blueprints) or rejects edits on file-managed YAML blueprints.
  * **Right-Click**: Opens the detailed blueprint info view.
  * **Shift + Left-Click** *(with `craftingblueprints.item.get`)*: Grants the physical blueprint item directly to your inventory.

### File-Managed Immutability & Anti-Steal Protection
1. **File-Managed Blueprints (`blueprints/*.yml`)**: Marked with a read-only file badge. In-game edits are rejected so operator clicks never desync version-controlled YAML files or cluster file sync. Use `/cb item duplicate <source_id> <target_id>` to clone a file-managed blueprint into an editable manual copy.
2. **Zero-Steal Guarantee**: Every GUI icon is stamped with an immutable internal menu protection tag. All clicks, drags, hotbar swaps, offhand swaps, and drops on non-input slots are cancelled, and any stray menu icon detected outside an active menu is purged instantly.

---

## 8. Diagnostics & Troubleshooting

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **`/cb shop` says the shop is disabled or empty** | `ux.shop.enabled` is `false`, `economy.enabled` is `false`, or no blueprints are effectively buyable. | Enable `ux.shop.enabled: true` and `economy.enabled: true` in `config.yml`, ensure blueprints have `price > 0` (or `economy.buy.enabled: true`), and check `ux.shop.unassigned-buyables-mode`. |
| **Locked recipes are not visible in `/cb menu`** | Locked visibility is set to `UNLOCKED_ONLY` by default, or `craftingblueprints.menu.missing` is missing. | Click the center **Progress Book** (Slot 49) to cycle to `ALL` or `LOCKED_ONLY`, and verify `ux.menu.show-missing-toggle: true`. |
| **`/cb return` says "No previous menu"** | No menu has been opened in the current session, or the stack is empty. | Open `/cb menu` or `/cb shop` first. |
| **Cannot edit a blueprint in `/cb item list`** | The blueprint is file-managed (`blueprints/*.yml`). | Edit its YAML file and run `/cb reload blueprints`, or clone it with `/cb item duplicate`. |

---

## Next Steps

* **[Custom Menus Overview & Overrides (Extended Edition)](../extended/custom-menus-overview.md)** — Customize menu layouts, resource-pack models, shop categories, and custom hubs in YAML.
* **[Player Command Guide](../operations/player-commands.md)** — Full command reference for `/cb menu`, `/cb shop`, `/cb info`, and `/cb return`.
* **[Economy, Placeholders & PDC Tags](../operations/integrations-papi-pdc.md)** — Multi-currency pricing, composite costs, and purchase limits.
