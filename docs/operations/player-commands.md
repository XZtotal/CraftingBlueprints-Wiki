# Player Command Guide

Reference for all player-facing `/cb` commands: browsing menus and the shop, inspecting blueprints, checking crafting eligibility, buying/selling, and managing team sharing.

---

## Player Subcommands Reference Table

All player subcommands can be executed using the `/cb`, `/craftingblueprints`, or `/blueprints` command alias.

| Command | Permission *(Default)* | Description |
| :--- | :--- | :--- |
| **`/cb menu [player \| open <id> [player]]`** | `craftingblueprints.menu` *(true)*<br>*(+ `.admin.menu.others` / `.admin.menu.open.<id>`)* | Opens the entry menu (Main Hub by default), another player's catalog, or a specific registered menu ID. |
| **`/cb shop [category] [player]`** | `craftingblueprints.shop` *(true)*<br>*(+ `.admin.shop.others`)* | Opens the auto-generated flat-category Blueprint Shop or jumps straight to a category. |
| **`/cb return`** | `craftingblueprints.return` *(true)* | Re-opens the previous menu from your navigation stack or restores an ESC-closed menu. |
| **`/cb cani [item]`** | `craftingblueprints.cani` *(true)* | Checks whether you can craft, smelt, stonecut, brew, or enchant the held or named item. |
| **`/cb info [id]`** | `craftingblueprints.info` *(true)*<br>*(+ `.info.id`)* | Inspects a held blueprint, opens Recipe Sources for a held restricted item, or inspects any blueprint by ID. |
| **`/cb buy <id> [--item]`** | `craftingblueprints.buy` *(true)*<br>*(+ `.buy.item`)* | Purchases blueprint access (or a physical item with `--item`) using its configured currency and `extra_costs`. |
| **`/cb sell`** | `craftingblueprints.sell` *(true)* | Sells the physical blueprint item held in your main hand for its configured sell currency. |
| **`/cb owner [--uuid]`** | `craftingblueprints.owner` *(true)* | Displays the bound owner (or raw UUID with `--uuid`) of the physical blueprint item held in hand. |
| **`/cb share [on\|off\|toggle\|status]`** | `craftingblueprints.share` *(true)* | Toggles or checks blueprint sharing with your party or team. |

!!! note
    All player commands adapt dynamically to each player's client language (e.g. `en_us` or `es_es`) or fall back to `general.locale` in `config.yml` (default `"en_us"`, loading from `lang/en_us.yml` and `lang/es_es.yml`), rendering via Kyori Adventure MiniMessage formatting.

---

## Detailed Command Specifications

### 1. Main Hub & Personal Progression Menu (`/cb menu`)

Opens your configured entry menu (**Main Hub** by default via `ux.menu.entry-menu: "main_menu"`, or directly into your Recipe-Centric Player Catalog when configured as `"player_menu"`).

```bash
# Open the Main Hub (or configured entry menu):
/cb menu

# Open another player's progression catalog (requires craftingblueprints.admin.menu.others):
/cb menu Steve

# Open a specific registered or custom menu ID (requires craftingblueprints.admin.menu.open.<id>):
/cb menu open profession_hub
```

Running `/cb menu`, `/cb shop`, or `/cb info` performs a **Fresh Command Reset**—it clears any stale navigation history so the newly opened menu starts cleanly without unrelated back links.

#### Player Catalog Capabilities:

- **Category & Station Filters**: Left-click to cycle `ALL → CRAFTING → SMELTING → POTIONS → ENCHANTMENTS`, Shift+Left-click to filter individual workstations (`FURNACE`, `BLAST_FURNACE`, `ANVIL`, `ENCHANT_TABLE`, etc.), or right-click to reset.
- **Progress & 3-State Locked Toggle**: Displays your `{unlocked}/{total}` progress bar and cycles locked recipe visibility (`UNLOCKED_ONLY → ALL → LOCKED_ONLY`, requiring `craftingblueprints.menu.missing`). Unlocked recipes glow; locked recipes render non-glowing with real target icons.
- **State, Source, Rarity & Anvil Search**: Filter by modality (`PERMANENT`, `TIMED`, `USES`), grant source (`PERSONAL`, `GROUP`, `TEAM_SHARED`), derived rarity tier, or instant Anvil text search.
- **Quick Recipe Inspection**: **Left-Click** any recipe to open **Recipe Sources** (all Singles/Packages/Mysteries granting that recipe); **Right-Click** to open the **Visual 3×3 Recipe Viewer** directly.

---

### 1b. Auto-Generated Blueprint Shop (`/cb shop`)

Opens the flat-category **Blueprint Shop** where players can browse buyable schematics, inspect live No-Benefit protections, filter by `BUYABLE_NOW` / `WITH_BENEFIT` / `FEATURED`, search globally via Anvil, and purchase atomically with confirmation:

```bash
# Open the shop category hub:
/cb shop

# Jump straight to a specific flat category:
/cb shop weapons

# Open the shop for another player (requires craftingblueprints.admin.shop.others):
/cb shop weapons Alex
```

*(Requires `craftingblueprints.shop`, default `true`, and `ux.shop.enabled: true` in `config.yml`. See [In-Game Menus, Shop & Catalog](../mechanics/menus-and-catalog.md).)*

---

### 2. Navigation Restoration & ESC Recovery (`/cb return`)

Re-opens the previously viewed menu in your navigation history or restores a menu closed with the keyboard **ESC** key.

```bash
/cb return
# Alias:
/cb re
```

#### LIFO Stack & Session Restoration Contract:
CraftingBlueprints maintains an in-memory Last-In, First-Out (LIFO) navigation stack for every player:

1. **Active Inventory Hierarchy**: If you are navigating deep into a sub-menu (e.g. `MainMenu -> Armor Category -> Diamond Chestplate Info`) and press the menu's back button or execute `/cb return`, the engine pops the top entry and restores `Armor Category`.
2. **ESC Session Preservation**: If you press the `ESC` key while browsing a menu, CraftingBlueprints preserves your navigation stack and last closed route—executing `/cb return` restores the exact menu, filters, and page you were viewing.
3. **Fresh Command Reset & Explicit Close**: Running a top-level menu command (`/cb menu`, `/cb shop`, or `/cb info`) resets any previous navigation stack so the new view starts fresh. Clicking an explicit `[close]` button also clears the navigation stack permanently.
4. **Quick Background Right-Click Back**: Right-clicking any empty slot or decorative filler pane automatically steps back to the parent menu whenever one exists in your navigation stack.
5. **Safety Purge**: Menu items are protected by internal anti-steal tags and cannot be extracted into player inventories.

!!! tip
    Server owners often grant `craftingblueprints.return` to VIP or donor ranks as a quality-of-life navigation perk. See [LuckPerms Guide](luckperms-permissions.md) for configuration snippets.

---

### 3. Crafting Eligibility Verification (`/cb cani`)

The `/cb cani` ("Can I?") command verifies whether you have the necessary blueprint permissions or remaining uses to craft, smelt, brew, or enchant an item before gathering or wasting valuable ingredients.

```bash
/cb cani
```

#### How It Works:
Hold the target item (or blueprint voucher) in your main hand and execute `/cb cani`. The engine checks your player data against the restriction rules and outputs one of five explicit statuses:

```mermaid
flowchart TD
    Exec["<b>Player Executes /cb cani</b><br/>Held item in hand"]
    Check{"Recipe<br/>Restricted?"}
    Free["<b>Display Unrestricted</b><br/>Free to craft for all players"]
    BPCheck{"Has Blueprint<br/>or Group?"}
    CanCraft["<b>Display Unlocked</b><br/>Shows remaining uses &amp; duration"]
    Locked["<b>Display Locked</b><br/>Shows required blueprint or group"]

    Exec --> Check
    Check -->|No| Free
    Check -->|Yes| BPCheck
    BPCheck -->|Yes| CanCraft
    BPCheck -->|No| Locked
```

#### Status Feedback Examples:

- **Unrestricted Recipe**:
  `<green>✔</green> <white>The recipe for <yellow>Iron Pickaxe</yellow> is unrestricted. You can craft it freely!</white>`

- **Permanent Knowledge**:
  `<green>✔</green> <white>You have permanently unlocked the blueprint for <aqua>Diamond Chestplate</aqua>.</white>`

- **Time-Limited Knowledge**:
  `<green>✔</green> <white>You can craft <aqua>Speed II Potion</aqua> for another <yellow>3 hours, 42 minutes</yellow>.</white>`

- **Craft-Limited Uses**:
  `<green>✔</green> <white>You have <yellow>3 crafts</yellow> remaining for <aqua>Netherite Sword</aqua>.</white>`

- **Timed & Uses Combined**:
  `<green>✔</green> <white>You can craft <aqua>Mace</aqua> for another <yellow>1 day</yellow> (<yellow>5 crafts</yellow> remaining).</white>`

- **Missing Blueprint**:
  `<red>✖</red> <white>You do not possess the required blueprint to craft <red>Netherite Chestplate</red>.</white>`

---

### 4. Blueprint Inspection & Held Restricted Item Lookup (`/cb info`)

Inspects the comprehensive recipe preview, economy price, remaining durability, live requirements checklist, and acquisition sources of a blueprint—or discovers which blueprints grant a restricted item held in your hand.

```bash
# Inspect blueprint item held in main hand (or open Recipe Sources if holding a restricted vanilla/custom item):
/cb info

# Inspect a registered blueprint by ID (requires craftingblueprints.info.id):
/cb info netherite_chestplate
```

#### Information Displayed:

- **Held Restricted Item Lookup**: If you run `/cb info` while holding a restricted non-blueprint item (e.g. a Netherite Sword, potion, or enchanted book), the plugin automatically opens **Recipe Sources**, listing every Single, Package, and Mystery blueprint that can unlock it.
- **Visual Recipe Viewer Button**: Opens the interactive 3×3 crafting, smelting, stonecutter, or smithing recipe viewer directly.
- **Live Requirements Checklist**: Evaluates every `requires:` and `economy.buy.requires:` condition live for you (`✔` met / `✖` missing).
- **Discovery Compass**: Automatically combines any custom `obtain_hint`, `/cb buy <id>` shop price (formatted in the blueprint's effective currency plus any composite `extra_costs`, purchase limits, cooldowns, worlds, and availability windows), ownership status (`Bound` / `Shareable`), human-readable world loot table names where the blueprint drops, and prerequisites.
- **Enchantment Cap & Workstation Scope**: Displays a dedicated **Max Enchantment Level Cap** indicator (`ENCHANTED_BOOK`, e.g. `IV (4)` or `Unlimited`) on enchantment blueprints and a **Workstation Scope** indicator whenever a blueprint targets a specific station (`station != ANY`).
- **Durability Bounds**: Shows permanent status, finite craft counts, or duration clock.

---

### 5. Economy Purchase Flow (`/cb buy`)

Allows players to purchase blueprint access or physical blueprint items directly using the blueprint's configured currency (Vault, vanilla XP, XP levels, physical/custom items, PlayerPoints, CoinsEngine, or registered custom currency providers) plus any atomic composite `extra_costs`.

```bash
# Purchase and immediately unlock blueprint knowledge:
/cb buy diamond_sword

# Purchase as a physical tradeable item voucher:
/cb buy diamond_sword --item
```

#### Purchase Modes:

1. **Direct Unlock (Default)**:
    - Evaluates world guards (`economy.buy.worlds`), time windows (`available_from` / `available_until`), purchase-only prerequisites (`economy.buy.requires`), root unlock prerequisites (`requires:`), per-player purchase limits (`max_purchases`, `limit_period`, `limit_group`, `limit_overrides`), and `cooldown` before deducting any currency.
    - Rejects repeat purchases if you already permanently own the blueprint (or every blueprint inside a package, including enchantment level subsumption), preventing wasted currency or reward farming.
    - Applies the best matching `economy.buy.discounts` rank/permission discount, validates balances across the primary currency and all `extra_costs`, and withdraws atomically (with automatic reverse-order rollback on failure).
    - Immediately binds the recipe knowledge to your account in the database and triggers configured `unlock_effects` (audio, particles, titles, broadcast, firework, XP/money/command rewards) or global `redeem.default-unlock-effects`.
    - You can start crafting at workstations instantly without carrying any physical voucher items.
2. **Physical Item Voucher (`--item`)**:
    - Respects `craftingblueprints.buy.item`, per-blueprint `economy.buy.allow_as_item`, `allow_if_owned`, `bind_owner`, and `ownership: true | false`.
    - Deducts the configured primary price and any `extra_costs` atomically and delivers a physical blueprint item into your inventory.
    - Physical vouchers (when not bound by ownership) can be traded with other players, sold on auction houses, placed in display item frames, or stored in storage chests.

!!! warning
    If your inventory is completely full when purchasing with `--item`, the item is safely dropped at your feet to prevent silent item loss.

---

### 6. Economy Pawn Shop (`/cb sell`)

Players can liquidate physical blueprints found in world dungeons, trial chambers, or mob drops for the blueprint's configured sell currency (Vault, vanilla XP, XP levels, physical/custom items, PlayerPoints, or CoinsEngine).

```bash
/cb sell
```

#### How Selling Works:

1. Hold the physical blueprint item in your **main hand**.
2. Run `/cb sell`.
3. The engine verifies that:
    - The item is a valid redeemable CraftingBlueprints item.
    - Ownership rules allow you to sell it (when `items.ownership.block-sell-by-non-owner` is enabled).
    - The blueprint has an effective sell price (`sell_price > 0.0` or configured `economy.sell.default-price-ratio`).
4. One blueprint item is deducted from your hand, and the payout is credited through the configured currency provider with a transaction sound effect (`ENTITY_EXPERIENCE_ORB_PICKUP`).

```
[Economy] Sold 1x Netherite Chestplate Blueprint for $2,500.00!
```

---

### 7. Blueprint Creator & Owner Inspection (`/cb owner`)

Inspects the original author, crafter, or owner bound to the blueprint item in your main hand. Pass `--uuid` to inspect the raw owner UUID directly.

```bash
# Display the bound owner's player name:
/cb owner

# Display the raw bound owner UUID:
/cb owner --uuid
```

#### Ownership Semantics:

- **Player-Crafted / Bound Blueprint**:
  `<gray>This blueprint is owned by: <gold>Steve</gold></gray>`

- **Raw UUID Lookup (`--uuid`)**:
  Displays the bound owner's raw UUID (useful when verifying ownership across username changes or offline players).

- **Natural World Loot / Unbound Blueprint**:
  `<gray>This blueprint has no bound owner and can be claimed by anyone.</gray>`

---

### 8. Party Blueprint Sharing Toggle (`/cb share`)

Toggles or queries whether your unlocked permanent and timed blueprints are shared with members of your party or team.

```bash
/cb share [on|off|toggle|status]
```

- **Permissions**:
    - `craftingblueprints.share` *(default `true`)*: Allows running `/cb share` to toggle or check sharing status.
    - `craftingblueprints.share.use` *(default `true`)*: Allows your eligible blueprints to be shared with teammates (negate to block outgoing sharing).
    - `craftingblueprints.share.receive` *(default `true`)*: Allows you to craft using teammates' shared blueprints (negate to block incoming sharing).
- **Supported Arguments**:
    - `on` (or `enable`, `true`): Enables sharing your unlocked blueprints with your team members.
    - `off` (or `disable`, `false`): Disables sharing, immediately evicting your blueprints from the team cache.
    - `toggle`: Inverts your current sharing preference state.
    - `status` (or no arguments): Queries your active sharing state without changing it.

#### Sharing Rules & Protections:
- **Shareable Blueprints**: Only **permanent** (`permanent: true`) or **active temporal** (`finishDate > now`) blueprints can be shared.
- **Strict Finite Uses Protection**: Blueprints with finite craft charges (`uses > 0`) are **strictly non-shareable** under all circumstances. Your party members cannot consume or use your limited craft charges.
- **Offline Members**: If `integrations.team-sharing.require-owner-online: false` (default), teammates can utilize your unlocked blueprints even when you are logged out.
- For architectural details and supported team plugins, see [Claim Stations & Team Sharing](integrations-claims-parties.md).

---

## Command Feedback & MiniMessage Localization

All command responses render through the plugin's localization files located in `plugins/CraftingBlueprints/lang/` (`lang/en_us.yml` and `lang/es_es.yml`, with server fallback `general.locale: "en_us"` in `config.yml`). Server administrators can customize message text, sound effects, and color themes using Kyori Adventure MiniMessage formatting tags:

```yaml
messages:
  warning:
    command:
      cani:
        permanent: "<prefix><green>✔</green> <white>You have permanently unlocked <aqua><blueprint_name></aqua>!</white>"
        until: "<prefix><green>✔</green> <white>You can craft <aqua><blueprint_name></aqua> for: <yellow><date></yellow>.</white>"
        uses: "<prefix><green>✔</green> <white>You have <yellow><uses> uses</yellow> remaining for <aqua><blueprint_name></aqua>.</white>"
        not_had: "<prefix><red>✖</red> <white>You do not know the blueprint for <red><blueprint_name></red>.</white>"
```

### Supported Dynamic Placeholders

| Placeholder | Context | Example Value |
| :--- | :--- | :--- |
| `<blueprint_name>` | Target recipe or blueprint name | `Diamond Chestplate` |
| `<uses>` | Remaining craft count | `5` |
| `<date>` | Human-formatted remaining duration | `2h 30m` |
| `<player_name>` | Target player username | `Alex` |
| `<price>` | Formatted transaction cost in the configured currency | `$1,500.00` |

---

## Related References

- [Admin Operations & Scaffolding](admin-commands.md) — Administrative CLI commands, `/cb give`, and recipe scaffolding.
- [LuckPerms Guide & OP Isolation](luckperms-permissions.md) — Permission tiers for default players, VIPs, and staff.
- [World Loot & Chest Injection](world-loot-tables.md) — Populating blueprints in survival dungeons and vaults.
- [In-Game Menus & Catalog](../mechanics/menus-and-catalog.md) — Deep dive into GUI interaction mechanics.
