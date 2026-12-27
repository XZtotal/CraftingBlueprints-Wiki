# LuckPerms Guide & OP Isolation

Copy-paste LuckPerms permission setups, the complete list of CraftingBlueprints permission nodes (including granular subcommand and per-station bypasses), and how the **Operator Isolation** rule (`permissions.op-bypass: false`) works.

---

## Production-Ready Permission Tiers (Copy-Paste)

You can configure your server ranks either by executing LuckPerms CLI commands in the server console or by copying the YAML blocks directly into your LuckPerms storage files.

=== "CLI Commands (Console)"

    ```bash
    # --------------------------------------------------------------------------
    # 1. Default / Player Rank (or simply grant craftingblueprints.player)
    # --------------------------------------------------------------------------
    /lp group default permission set craftingblueprints.player true
    /lp group default permission set craftingblueprints.group.default true

    # --------------------------------------------------------------------------
    # 2. VIP / Donor Rank
    # --------------------------------------------------------------------------
    /lp group vip permission set craftingblueprints.group.vip true

    # --------------------------------------------------------------------------
    # 3. Moderator / Helper Rank (Read-Only Diagnostics & Player Inspection)
    # --------------------------------------------------------------------------
    /lp group moderator permission set craftingblueprints.admin.menu.others true
    /lp group moderator permission set craftingblueprints.admin.item.list true
    /lp group moderator permission set craftingblueprints.admin.status true
    /lp group moderator permission set craftingblueprints.admin.cluster.status true
    /lp group moderator permission set craftingblueprints.admin.db.status true

    # --------------------------------------------------------------------------
    # 4. Administrator Rank (Full Administrative Authority without Bypass)
    # --------------------------------------------------------------------------
    /lp group admin permission set craftingblueprints.admin true
    ```

=== "LuckPerms YAML Blocks"

    ```yaml
    # LuckPerms group configurations (plugins/LuckPerms/yaml-storage/groups/*.yml)

    # 1. default.yml
    name: default
    permissions:
      - craftingblueprints.player: true
      - craftingblueprints.group.default: true

    # 2. vip.yml
    name: vip
    parents:
      - default
    permissions:
      - craftingblueprints.group.vip: true

    # 3. moderator.yml
    name: moderator
    parents:
      - vip
    permissions:
      - craftingblueprints.admin.menu.others: true
      - craftingblueprints.admin.item.list: true
      - craftingblueprints.admin.status: true
      - craftingblueprints.admin.cluster.status: true
      - craftingblueprints.admin.db.status: true

    # 4. admin.yml
    name: admin
    parents:
      - moderator
    permissions:
      - craftingblueprints.admin: true
    ```

---

## Bundle & Wildcard Permissions

| Permission Node *(Default)* | Description & Scope | Included Children |
| :--- | :--- | :--- |
| **`craftingblueprints.*`** *(false)* | Full plugin wildcard (admin + player + bypass). | `craftingblueprints.admin`, `craftingblueprints.player`, `craftingblueprints.bypass` |
| **`craftingblueprints.player`** *(true)* | Standard player gameplay and self-service bundle. | `help`, `menu`, `menu.missing`, `shop`, `return`, `info`, `info.id`, `owner`, `cani`, `buy`, `buy.item`, `sell`, `share`, `share.use`, `share.receive`, `redeem` |
| **`craftingblueprints.admin`** *(op)* | Administrative command & alert bundle (does **not** grant station bypasses). | `admin.export`, `admin.preset`, `admin.generate`, `admin.cluster`, `admin.db`, `admin.economy`, `admin.loot`, `admin.debug`, `admin.validate`, `admin.notifications`, `admin.reload`, `admin.status`, `admin.update`, `admin.give`, `admin.add`, `admin.set`, `admin.remove`, `admin.menu.others`, `admin.menu.open.*`, `admin.shop.others`, `admin.item.*` |
| **`craftingblueprints.admin.item.*`** *(op)* | All `/cb item <subcommand>` administrative commands. | `admin.item.create`, `admin.item.edit`, `admin.item.edit-name`, `admin.item.edit-lore`, `admin.item.delete`, `admin.item.delete-undo`, `admin.item.list`, `admin.item.remove-owner`, `admin.item.get`, `admin.item.duplicate` |
| **`craftingblueprints.bypass`** *(false)* | All station and utility bypass permissions. | `craft.bypass`, `smith.bypass`, `smelt.bypass`, `stonecut.bypass`, `brew.bypass`, `enchant.bypass` (`anvil.bypass`, `enchant-table.bypass`), `item.ownership.bypass`, `requirements.bypass`, `buy.limits.bypass`, `redeem.require-sneak.bypass`, `item.auto-assign-owner.bypass` |

---

## Complete Permission Nodes Master Table

### Player & Gameplay Permissions

| Permission Node | Default State | Description & Scope |
| :--- | :---: | :--- |
| **`craftingblueprints.help`** | `true` | Allows viewing `/cb help`. |
| **`craftingblueprints.menu`** | `true` | Allows opening the Main Hub / personal blueprint GUI (`/cb menu`). |
| **`craftingblueprints.menu.missing`** | `true` | Allows toggling the "Locked Blueprints" catalog filter inside `/cb menu`. |
| **`craftingblueprints.shop`** | `true` | Allows opening the auto-generated Blueprint Shop (`/cb shop [category]`). |
| **`craftingblueprints.return`** | `true` | Allows using `/cb return` to re-open the previous menu or restore an ESC session. |
| **`craftingblueprints.cani`** | `true` | Allows checking recipe craftability via `/cb cani`. |
| **`craftingblueprints.info`** | `true` | Allows inspecting held blueprints via `/cb info`. |
| **`craftingblueprints.info.id`** | `true` | Allows inspecting any catalog blueprint by ID via `/cb info <id>`. |
| **`craftingblueprints.buy`** | `true` | Allows purchasing blueprint unlocks via `/cb buy <id>`. |
| **`craftingblueprints.buy.item`** | `true` | Allows purchasing physical blueprint scrolls via `/cb buy <id> --item`. |
| **`craftingblueprints.sell`** | `true` | Allows selling physical blueprint items held in hand via `/cb sell`. |
| **`craftingblueprints.owner`** | `true` | Allows inspecting who owns a physical blueprint via `/cb owner [--uuid]`. |
| **`craftingblueprints.redeem`**<br>*(children: `.redeem.single`, `.redeem.package`, `.redeem.mystery`)* | `true` | Allows right-clicking physical single, package, and mystery blueprint scrolls to learn them (negate parent or specific child to restrict redemption). |
| **`craftingblueprints.share`** | `true` | Allows toggling or checking personal blueprint sharing via `/cb share [on\|off\|toggle\|status]`. |
| **`craftingblueprints.share.use`** | `true` | Allows a player's blueprints to be shared with teammates (negate to prevent outgoing sharing). |
| **`craftingblueprints.share.receive`** | `true` | Allows a player to craft using teammates' shared blueprints (negate to prevent incoming sharing). |
| **`craftingblueprints.group.default`** | `true` | Automatically grants recipes assigned to the `default` progression group. |
| **`craftingblueprints.group.<id>`** | `false` | Grants recipes belonging to custom group `<id>` (e.g. `vip`, `pro`, `alchemist`). |

### Administrative & Granular Subcommand Permissions

All administrative command permissions reside under `craftingblueprints.admin.*` and default to `op`:

| Permission Node *(Default: `op`)* | Description & Scope | Granular Child Nodes |
| :--- | :--- | :--- |
| **`craftingblueprints.admin.give`** | Spawns physical blueprint items (`/cb give`). | — |
| **`craftingblueprints.admin.add`** / **`admin.set`** / **`admin.remove`** | Directly grants, replaces, or revokes player blueprints. | — |
| **`craftingblueprints.admin.status`** | Views server health & cluster metrics (`/cb status`). | — |
| **`craftingblueprints.admin.reload`** | Reloads all subsystems (`/cb reload [scope]`). | `admin.reload.config`, `admin.reload.lang`, `admin.reload.blueprints`, `admin.reload.images`, `admin.reload.exports`, `admin.reload.loot`, `admin.reload.menus` |
| **`craftingblueprints.admin.notifications`** | Receives admin alerts (version/security update banners on join, cluster conflicts, hot-reload errors, schema alerts). | — |
| **`craftingblueprints.admin.update`** | Inspects update status, security advisories, and changelog highlights (`/cb update [check]`). | — |
| **`craftingblueprints.admin.validate`** | Dry-run YAML blueprint & menu validation (`/cb validate [all\|blueprints\|menus]`). | — |
| **`craftingblueprints.admin.debug`** | Displays plugin RAM, cache, and task diagnostics (`/cb debug`). | — |
| **`craftingblueprints.admin.export`** | Diagnostic text dumps & static web catalog (`/cb export`). | `admin.export.diagnostics`, `admin.export.web` |
| **`craftingblueprints.admin.preset`** | Manages presets (`/cb preset`). | `admin.preset.list`, `admin.preset.export`, `admin.preset.apply`, `admin.preset.remove`, `admin.preset.download` |
| **`craftingblueprints.admin.generate`** | Automated YAML recipe scaffolder (`/cb generate`). | — |
| **`craftingblueprints.admin.cluster`** | Multi-server cluster file sync (`/cb cluster`). | `admin.cluster.status`, `admin.cluster.diff`, `admin.cluster.push`, `admin.cluster.pull` |
| **`craftingblueprints.admin.db`** | Database schema, validation, backups & migrations (`/cb db`). | `admin.db.status`, `admin.db.history`, `admin.db.validate`, `admin.db.backup`, `admin.db.migrate-storage` |
| **`craftingblueprints.admin.economy`** | Per-player economy quota & cooldown tools (`/cb economy`). | `admin.economy.reset-limits` |
| **`craftingblueprints.admin.loot`** | World loot rolling & simulation (`/cb loot`). Reload via `/cb reload loot` (`admin.reload.loot`). | `admin.loot.roll`, `admin.loot.test` |
| **`craftingblueprints.admin.menu.others`** | Opens another player's progression catalog (`/cb menu <player>`). | — |
| **`craftingblueprints.admin.menu.open.<menu_id>`**<br>**`craftingblueprints.admin.menu.open.*`** | Opens a specific registered or custom menu (`/cb menu open <menu_id> [player]`). | — |
| **`craftingblueprints.admin.shop.others`** | Opens the Blueprint Shop for another player (`/cb shop [category] <player>`). | — |
| **`craftingblueprints.admin.item.*`** | In-game blueprint item management (`/cb item ...`). | `admin.item.create`, `admin.item.edit`, `admin.item.edit-name`, `admin.item.edit-lore`, `admin.item.delete`, `admin.item.delete-undo`, `admin.item.list`, `admin.item.remove-owner`, `admin.item.get`, `admin.item.duplicate` |

---

## Crafting & Security Bypass Permissions

In certain administrative or creative workflows, staff members may need to bypass specific restrictions. All bypass nodes default to `false` (and when `permissions.op-bypass: true`, OPs inherit station bypasses unless explicitly negated in your permission manager):

| Bypass Node | Operational Effect |
| :--- | :--- |
| **`craftingblueprints.bypass`** | **Universal Bypass**: Grants all per-station bypasses (`craft`, `smith`, `smelt`, `stonecut`, `enchant`, `brew`) and all utility bypasses (`item.ownership`, `requirements`, `buy.limits`, `redeem.require-sneak`, `item.auto-assign-owner`). |
| **`craftingblueprints.craft.bypass`** | Bypasses Crafting Table and 2x2 player inventory restrictions *(strictly isolated from Smithing Tables)*. |
| **`craftingblueprints.smith.bypass`** | Bypasses Smithing Table upgrade and armor trim restrictions. |
| **`craftingblueprints.smelt.bypass`** | Bypasses Furnaces, Blast Furnaces, Smokers, and Campfires. |
| **`craftingblueprints.stonecut.bypass`** | Bypasses Stonecutter block slicing restrictions. |
| **`craftingblueprints.enchant.bypass`** | Combined enchantment bypass granting both `anvil.bypass` and `enchant-table.bypass`. |
| **`craftingblueprints.anvil.bypass`** | Bypasses Anvil enchantment combination restrictions only. |
| **`craftingblueprints.enchant-table.bypass`** | Bypasses Enchanting Table restrictions only. |
| **`craftingblueprints.brew.bypass`** | Bypasses Brewing Stands and potion alchemy restrictions. |
| **`craftingblueprints.requirements.bypass`** | Bypasses declarative `requires:` unlock prerequisites *(explicitly evaluated; never auto-granted via OP alone)*. |
| **`craftingblueprints.buy.limits.bypass`** | Bypasses per-player purchase caps (`max_purchases`) and buy `cooldown`s *(never auto-granted via OP alone)*. |
| **`craftingblueprints.redeem.require-sneak.bypass`** | Bypasses the `redeem.require-sneak` shift-right-click confirmation requirement. |
| **`craftingblueprints.item.ownership.bypass`** | Allows redeeming or selling physical blueprints owned by another player. |
| **`craftingblueprints.item.auto-assign-owner.bypass`** | Prevents ownerless blueprints from auto-binding to the staff member when picked up or clicked. |

!!! caution
    Never grant `craftingblueprints.bypass` or wildcard permissions (`*`) to regular players, as it completely deactivates the blueprint progression system for their account.

---

## The Operator Isolation Rule (`permissions.op-bypass: false`)

One of the most frequent administrative pitfalls on Minecraft servers is testing player progression using an operator account (`/op`). On many plugins, server operators automatically inherit all permissions, making it impossible to verify whether recipe restrictions are working properly.

CraftingBlueprints introduces the **Operator Isolation Invariant**:

```yaml
# plugins/CraftingBlueprints/config.yml
permissions:
  op-bypass: false
```

### Why Operators Do Not Inherit Groups

1. **Explicit Default-False Registration**:
   All non-default blueprint groups (`craftingblueprints.group.vip`, `craftingblueprints.group.pro`, `craftingblueprints.group.tier2`, etc.) are registered with a default state of `false`.

2. **Strict Operator Isolation**:
   When `permissions.op-bypass: false` is set, operators do **not** automatically inherit non-default group permissions (`craftingblueprints.group.<id>`) from OP status or wildcard `*` permissions (`ops-have-all-permissions: true` in LuckPerms). Each non-default group node must be explicitly assigned to the operator's account or rank.

3. **Accurate Progression Testing**:
   If an operator joins a server with `permissions.op-bypass: false`, they cannot craft restricted recipes like Netherite Armor or Mending unless they have learned the blueprint in-game or been explicitly granted the corresponding group or bypass node. Commands like `/cb cani` report the recipe as locked accurately.

```mermaid
flowchart TD
    Attempt["<b>Player Attempts Workstation Action</b>"]
    OpCheck{"Is OP and<br/>permissions.op-bypass: true?"}
    OpAllow["<b>Bypass Allowed</b><br/>Operator bypass rule"]
    PermCheck{"Has Explicit Bypass<br/>Permission?"}
    PermAllow["<b>Bypass Allowed</b><br/>Zero uses deducted"]
    GroupCheck{"Has Group or<br/>Blueprint Unlock?"}
    CraftAllow["<b>Allow Craft</b><br/>Deduct 1 craft use"]
    Deny["<b>DENY CRAFT</b><br/>Cancel event &amp; show lock"]

    Attempt --> OpCheck
    OpCheck -->|Yes| OpAllow
    OpCheck -->|No| PermCheck
    PermCheck -->|Yes| PermAllow
    PermCheck -->|No| GroupCheck
    GroupCheck -->|Yes| CraftAllow
    GroupCheck -->|No| Deny
```

---

## How to Test Player Progression Safely

To test your progression gating, recipe restrictions, and menu layouts without deceptive operator privileges, follow one of these recommended methods:

### Method 1: Using LuckPerms Verbose Mode (`/lp verbose`)
LuckPerms includes a real-time permission inspector that logs every check performed by plugins:

```bash
# Start logging checks for CraftingBlueprints:
/lp verbose on craftingblueprints

# Attempt to craft the item or run /cb cani, then check the console or chat:
# Output: craftingblueprints.group.vip => FALSE (by default)
/lp verbose off
```

### Method 2: Testing with an Alt Account (Non-OP)

1. Join your server using a standard, non-operator test account.
2. Ensure the account only has the `default` LuckPerms group.
3. Test crafting basic recipes (should succeed) versus restricted items (should be blocked with particles and error sounds).
4. Run `/cb give <test_player> <blueprint_id>` and right-click to redeem.
5. Verify that crafting the newly learned item now succeeds!

---

## Related References

- [Player Command Guide](player-commands.md) — Player command suite and `/cb cani` checks.
- [Admin Operations & Scaffolding](admin-commands.md) — Administrative command suite and `/cb give`.
- [Hierarchical Permission Groups](../progression/permission-groups.md) — Defining group inheritance in `config.yml`.
- [Recipe Restriction Engine](../progression/recipe-restrictions.md) — Selective vs universal recipe restrictions.
