# Hierarchical Permission Groups

CraftingBlueprints provides a hierarchical permission group engine that allows server administrators to grant crafting access to entire categories of recipes via permission nodes (`craftingblueprints.group.<id>`).

This system simplifies progression management: instead of granting dozens of individual blueprints to players as they rank up, you can assign them to permission groups linked to your LuckPerms ranks.

---

## Configuration Schema (`groups:` in `config.yml`)

Permission groups are defined under the `groups:` root key in `config.yml` (and can be extended modularly via `configs/`):

```yaml
# ==============================================================================
# CraftingBlueprints - Hierarchical Permission Groups
# ==============================================================================

groups:
  # Base group granted to all players by default
  default:
    name: "Novice"
    blueprints:
      - stick
      - ".*planks"
      - ".*door"
      - ".*fence"
      - iron_ingot
      - "iron_.*"

  # Intermediate rank inheriting default recipes
  vip:
    name: "Adventurer"
    inherits:
      - default
    blueprints:
      - diamond_sword
      - diamond_pickaxe
      - "potion:speed.*"

  # Master rank inheriting VIP (and transitively default)
  pro:
    name: "Master Artisan"
    inherits:
      - vip
    blueprints:
      - "diamond_.*"
      - "netherite_.*"
      - "potion:strength.*"
      - "enchantment:mending"
```

### Field Specifications

| Parameter | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `name` | String | No | A friendly display label shown in menus, GUIs, and diagnostic reports. Defaults to the group key ID. |
| `blueprints` | List&lt;String&gt; | No | List of literal identifiers, glob patterns (`*`), or regular expressions (`.*`) matching vanilla materials, potion types, or enchantments. Optional category prefixes (`minecraft:`, `craft:`, `item:`, `potion:`, `brew:`, `enchantment:`, `enchant:`) are stripped cleanly so bare and prefixed entries resolve identically. |
| `inherits` | String or List | No | One or more parent group IDs from which this group inherits all unlocked recipes. Supports multi-parent inheritance. |

---

## Group Inheritance & Circular Loop Protection

Groups can inherit all recipes from one or more parent groups using `inherits:`:

```mermaid
flowchart TD
    pro["<b>pro</b><br/>Master: Netherite, Strength, Mending"]
    vip["<b>vip</b><br/>Adventurer: Diamond Weapons, Speed Potions"]
    default["<b>default</b><br/>Novice: Wood, Stone, Iron"]

    pro -->|inherits| vip
    vip -->|inherits| default
```

### Automatic Merging & Fast Lookups
When resolving a group, CraftingBlueprints combines its direct `blueprints:` entries with all recipes inherited from its parent groups (and their parents), deduplicating repeated entries automatically:

1. **No Duplication**: Define starter recipes once in `default` and inherit them in higher tiers.
2. **Fast Runtime Lookups**: Resolved recipes are compiled into an in-memory lookup table at load time, adding negligible overhead during crafting.

### Circular Inheritance Protection
If you accidentally configure a circular loop (for example, `default` inherits from `vip`, which inherits from `pro`, which inherits back from `default`):

```mermaid
flowchart LR
    default["default"]
    vip["vip"]
    pro["pro"]

    default -->|inherits| vip
    vip -->|inherits| pro
    pro -.->|cyclic loop detected| default

    style default stroke:#ff4444,stroke-width:2px
    style vip stroke:#ff4444,stroke-width:2px
    style pro stroke:#ff4444,stroke-width:2px
```

CraftingBlueprints automatically detects circular inheritance chains on load:

1. Logs a warning showing the exact loop:
   ```text
   [CraftingBlueprints] Cyclic group inheritance detected: default -> vip -> pro -> default. Pruning cycle.
   ```
2. Breaks the circular branch safely so the server never freezes or crashes.

---

## Permission Nodes & LuckPerms Integration

Each configured group maps directly to a Bukkit permission node:

```text
craftingblueprints.group.<id>
```

### Default vs. Progression Groups

* **The `default` Group**:
    * **Permission**: `craftingblueprints.group.default`
    * **Default State**: `PermissionDefault.TRUE`
    * Every player (including guests and newly joined players) automatically possesses this permission.
* **Progression Groups (`vip`, `pro`, `alchemist`, `smith`, etc.)**:
    * **Permission**: `craftingblueprints.group.<id>`
    * **Default State**: `PermissionDefault.FALSE`
    * Granted explicitly through your permissions plugin (such as LuckPerms) as players rank up or purchase licenses.

---

## The Operator Isolation Rule (`op-bypass: false`)

A frequent issue in Minecraft server administration is that server operators (`isOp: true`) or users with wildcard permissions (`*`) bypass game progression rules, making it impossible for administrators to test player tiers accurately.

CraftingBlueprints solves this through the **Operator Isolation Rule**:

!!! important "Operator Group Isolation"
    Server operators (`player.isOp`) and administrators with wildcard permissions (`*` or LuckPerms `ops-have-all-permissions: true`) **do NOT automatically inherit progression groups** merely by being OP.

### How It Works:

1. **Explicit Permission Registration**: Non-default progression groups are registered with `PermissionDefault.FALSE`.
2. **Strict Permission Check**: When `op-bypass: false` is configured in `config.yml`, the engine verifies whether the permission node `craftingblueprints.group.<id>` has been **explicitly assigned** to the player profile (`isPermissionSet && hasPermission`). Wildcard fallback is explicitly ignored for progression groups.
3. **Realistic Testing**: When an administrator executes `/cb cani netherite_sword` or crafts in a workbench, the test reflects their actual assigned progression tier rather than granting every recipe on the server.

### Configuring LuckPerms for Staff Testing

To allow server administrators to test different player ranks without relinquishing operator status:

```text
# Step 1: In config.yml, ensure OP bypass is disabled for testing:
op-bypass: false

# Step 2: In LuckPerms, assign exact groups to test tiers:
/lp user Admin permission set craftingblueprints.group.vip true
```

When the administrator finishes testing, they can toggle OP bypass back to `true` or clear the node:

```text
/lp user Admin permission unset craftingblueprints.group.vip
```

---

## Diagnostic Exports (`groups_recipes.txt`)

To audit exactly which recipes each permission group unlocks:

1. Run the export command:
   ```text
   /cb export groups
   ```

2. Open `plugins/CraftingBlueprints/exports/groups_recipes.txt`.
3. The report outputs a structured breakdown:
    * Direct patterns matched.
    * Inherited recipes inherited from each ancestor.
    * Total resolved recipes available to members of that group.

---

## Next Steps

* **Manage Modular Configurations**: Learn how to organize groups across separate files in [Modular Configurations](modular-configs.md).
* **Recipe Restriction Patterns**: Review how pattern matching and category prefixes work in [Recipe Restrictions](recipe-restrictions.md).
* **Test with First Blueprint**: Verify your permission configuration with our [First Blueprint Tutorial](../getting-started/first-blueprint.md).
