# LuckPerms Guide & OP Isolation

CraftingBlueprints integrates seamlessly with modern Bukkit/Paper permission managers, with **LuckPerms** serving as the industry standard. This guide provides copy-paste permission tiers for production networks, a complete master table of all permission nodes (including granular subcommand and per-station bypass permissions), and a deep dive into the **Operator Isolation Invariant** (`permissions.op-bypass: false`).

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
    /lp group moderator permission set craftingblueprints.menu.others true
    /lp group moderator permission set craftingblueprints.item.list true
    /lp group moderator permission set craftingblueprints.status true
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
      - craftingblueprints.menu.others: true
      - craftingblueprints.item.list: true
      - craftingblueprints.status: true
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

| Permission Node | Default State | Description & Scope | Included Children |
| :--- | :---: | :--- | :--- |
| **`craftingblueprints.*`** | `false` | Full plugin wildcard (admin + player + bypass). | `craftingblueprints.admin`, `craftingblueprints.player`, `craftingblueprints.bypass` |
| **`craftingblueprints.player`** | `true` | Standard player gameplay and self-service command bundle. | `help`, `menu`, `menu.missing`, `shop`, `return`, `info`, `info.id`, `owner`, `cani`, `buy`, `buy.item`, `sell`, `share`, `share.use`, `share.receive`, `redeem` |
| **`craftingblueprints.admin`** | `op` | Master administrative command & alert bundle (does **not** grant station bypasses). | All `craftingblueprints.admin.*`, `reload`, `status`, `give`, `add`, `set`, `remove`, `menu.others`, `shop.others`, `return`, `item.*` |
| **`craftingblueprints.item.*`** | `op` | All `/cb item <subcommand>` administrative item commands. | `create`, `edit`, `edit-name`, `edit-lore`, `delete`, `delete-undo`, `list`, `remove-owner`, `get`, `get-raw`, `duplicate` |

---

## Complete Permission Nodes Master Table

### Player & Gameplay Permissions

| Permission Node | Default State | Description & Scope |
| :--- | :---: | :--- |
| **`craftingblueprints.help`** | `true` | Allows viewing `/cb help`. |
| **`craftingblueprints.menu`** | `true` | Allows opening the Main Hub / personal blueprint GUI (`/cb menu`). |
| **`craftingblueprints.menu.missing`** | `true` | Allows toggling the "Locked Blueprints" catalog filter inside `/cb menu`. |
| **`craftingblueprints.menu.open.<menu_id>`**<br>**`craftingblueprints.menu.open.*`** | `op` | Allows opening a specific registered or custom menu via `/cb menu open <menu_id>`. |
| **`craftingblueprints.menu.others`** | `op` | Allows opening another player's menu (`/cb menu <player>`). |
| **`craftingblueprints.shop`** | `true` | Allows opening the auto-generated Blueprint Shop (`/cb shop [category]`). |
| **`craftingblueprints.shop.others`** | `op` | Allows opening the Blueprint Shop for another player (`/cb shop [category] <player>`). |
| **`craftingblueprints.return`** | `true` | Allows using `/cb return` to re-open the previous menu or restore an ESC session. |
| **`craftingblueprints.cani`** | `true` | Allows checking recipe craftability via `/cb cani`. |
| **`craftingblueprints.info`** | `true` | Allows inspecting held blueprints via `/cb info`. |
| **`craftingblueprints.info.id`** | `true` | Allows inspecting any catalog blueprint by ID via `/cb info <id>`. |
| **`craftingblueprints.buy`** | `true` | Allows purchasing blueprint unlocks via `/cb buy <id>`. |
| **`craftingblueprints.buy.item`** | `true` | Allows purchasing physical blueprint scrolls via `/cb buy <id> item`. |
| **`craftingblueprints.sell`** | `true` | Allows selling physical blueprint items held in hand via `/cb sell`. |
| **`craftingblueprints.owner`** | `true` | Allows inspecting who owns a physical blueprint via `/cb owner`. |
| **`craftingblueprints.redeem`** | `true` | Allows right-clicking physical blueprint scrolls to learn them (negate to prevent redemption). |
| **`craftingblueprints.share`** | `true` | Allows toggling personal blueprint sharing via `/cb share`. |
| **`craftingblueprints.share.use`** | `true` | Allows a player's blueprints to be shared with teammates (negate to prevent outgoing sharing). |
| **`craftingblueprints.share.receive`** | `true` | Allows a player to craft using teammates' shared blueprints (negate to prevent incoming sharing). |
| **`craftingblueprints.group.default`** | `true` | Automatically grants recipes assigned to the `default` progression group. |
| **`craftingblueprints.group.<id>`** | `false` | Grants recipes belonging to custom group `<id>` (e.g. `vip`, `pro`, `alchemist`). |

### Administrative & Granular Subcommand Permissions

| Permission Node | Default State | Description & Scope | Granular Child Nodes |
| :--- | :---: | :--- | :--- |
| **`craftingblueprints.give`** | `op` | Spawns physical blueprint items (`/cb give`). | — |
| **`craftingblueprints.add`** | `op` | Grants blueprints directly to players (`/cb add`). | — |
| **`craftingblueprints.set`** | `op` | Replaces player blueprint grants (`/cb set`). | — |
| **`craftingblueprints.remove`** | `op` | Revokes blueprints from players (`/cb remove`). | — |
| **`craftingblueprints.status`** | `op` | Views server health & cluster metrics (`/cb status`). | — |
| **`craftingblueprints.reload`** | `op` | Reloads all subsystems (`/cb reload [target]`). | `reload.config`, `reload.lang`, `reload.blueprints`, `reload.images`, `reload.exports`, `reload.loot`, `reload.menus` |
| **`craftingblueprints.admin.notifications`** | `op` | Receives administrative alerts (cluster conflicts, hot-reload errors, schema fence alerts). | — |
| **`craftingblueprints.admin.validate`** | `op` | Dry-run YAML blueprint validation (`/cb validate`). | `admin.validate.fix` (`/cb validate --fix`) |
| **`craftingblueprints.admin.export`** | `op` | Diagnostic text dumps & static web catalog (`/cb export`). | `admin.export.diagnostics`, `admin.export.web` |
| **`craftingblueprints.admin.preset`** | `op` | Manages presets (`/cb preset`). | `admin.preset.list`, `admin.preset.export`, `admin.preset.apply`, `admin.preset.remove`, `admin.preset.download` |
| **`craftingblueprints.admin.generate`** | `op` | Automated YAML recipe scaffolder (`/cb generate`). | — |
| **`craftingblueprints.admin.cluster`** | `op` | Multi-server cluster file sync (`/cb cluster`). | `admin.cluster.status`, `admin.cluster.files`, `admin.cluster.diff`, `admin.cluster.push`, `admin.cluster.pull` |
| **`craftingblueprints.admin.db`** | `op` | Database schema, validation, backups & migrations (`/cb db`). | `admin.db.status`, `admin.db.history`, `admin.db.validate`, `admin.db.backup`, `admin.db.migrate-storage` |
| **`craftingblueprints.admin.economy`** | `op` | Administrative per-player economy quota & cooldown tools (`/cb economy`). | `admin.economy.reset-limits` (`/cb economy reset-limits`) |
| **`craftingblueprints.admin.loot`** | `op` | World loot management (`/cb loot`). | `admin.loot.reload`, `admin.loot.roll`, `admin.loot.test` |
| **`craftingblueprints.admin.debug`** | `op` | Diagnostic debug command (`/cb debug`). | — |
| **`craftingblueprints.item.*`** | `op` | In-game blueprint item CRUD (`/cb item ...`). | `item.create`, `item.edit`, `item.edit-name`, `item.edit-lore`, `item.delete`, `item.delete-undo`, `item.list`, `item.remove-owner`, `item.get`, `item.get-raw`, `item.duplicate` |

---

## Crafting & Security Bypass Permissions

In certain administrative or creative workflows, staff members may need to bypass specific restrictions. All bypass nodes default to `false` (and when `permissions.op-bypass: true`, OPs inherit station bypasses unless explicitly negated in your permission manager):

| Bypass Node | Operational Effect |
| :--- | :--- |
| **`craftingblueprints.bypass`** | **Universal Station Bypass**: Grants all per-station bypass nodes (`craft`, `smith`, `smelt`, `stonecut`, `enchant`, `brew`). |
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
| **`craftingblueprints.raw-item.auto-converting.bypass`** | Prevents legacy raw lore items from auto-converting in inventory (when `security.allow-legacy-lore-raw-items: true`). |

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

1. **Explicit Permission Registration (`PermissionDefault.FALSE`)**:  
   All non-default blueprint groups (`craftingblueprints.group.vip`, `craftingblueprints.group.pro`, `craftingblueprints.group.tier2`, etc.) are registered dynamically with `PermissionDefault.FALSE`.

2. **Strict Operator Isolation**:  
   When `op-bypass: false`, the engine evaluates:
   ```kotlin
   // Engine verification logic
   player.isPermissionSet("craftingblueprints.group.<id>") && player.hasPermission("craftingblueprints.group.<id>")
   ```
   Operators (`isOp == true`) do **NOT** automatically inherit group permissions merely by virtue of their OP status or wildcard `*` permissions (`ops-have-all-permissions: true` in LuckPerms).

3. **Preventing Misleading Test Results**:  
   If an operator joins a server with `op-bypass: false`, they cannot craft restricted recipes like Netherite Armor or Mending unless they have specifically learned the blueprint in-game or have been assigned the explicit permission node. Commands like `/cb cani` will accurately report that the recipe is locked!

```mermaid
flowchart TD
    Attempt["<b>Player Attempts Workstation Action</b>"]
    OpCheck{"Is Server<br/>Operator?"}
    OpAllow["<b>Bypass Allowed</b><br/>Operator bypass rule"]
    PermCheck{"Has Bypass<br/>Permission?"}
    PermAllow["<b>Bypass Allowed</b><br/>Zero uses deducted"]
    GroupCheck{"Has Group or<br/>Blueprint Node?"}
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
