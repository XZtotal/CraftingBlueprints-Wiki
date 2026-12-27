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

| Parameter | Type *(Optional)* | Description |
| :--- | :--- | :--- |
| `name` | String | Friendly display label shown in menus and diagnostic reports. Defaults to the group key ID. |
| `blueprints` | List\<String\> | Literal IDs, glob wildcards (`*`), or regex (`.*`) matching materials, potions, or enchantments. Optional canonical prefixes (`minecraft:`, `craft:`, `potion:`, `enchantment:`, `smelt:`) are stripped automatically so bare and prefixed entries resolve identically. |
| `inherits` | List\<String\> | YAML list of one or more parent group IDs whose unlocked recipes this group inherits. Must always be a YAML list (never a single scalar string). |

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
    * **Default State**: Granted to all players by default.
    * Every player (including guests and newly joined players) automatically possesses this permission.
* **Progression Groups (`vip`, `pro`, `alchemist`, `smith`, etc.)**:
    * **Permission**: `craftingblueprints.group.<id>`
    * **Default State**: Not granted by default (must be explicitly assigned).
    * Granted explicitly through your permissions plugin (such as LuckPerms) as players rank up or purchase licenses.

---

## The Operator Isolation Rule (`permissions.op-bypass: false`)

A frequent issue in Minecraft server administration is that server operators (`OP`) or users with wildcard permissions (`*`) bypass game progression rules, making it difficult for administrators to test player tiers accurately.

In `config.yml`, `permissions.op-bypass` defaults to `true`. Setting `permissions.op-bypass: false` enables strict **Operator Isolation**:

!!! important "Operator Group Isolation"
    Server operators and administrators with wildcard permissions (`*` or LuckPerms `ops-have-all-permissions: true`) **do NOT automatically inherit non-default progression groups** merely by being OP.

### How It Works:

1. **Explicit Permission Registration**: Non-default progression groups default to `false` for all players, including operators.
2. **Strict Permission Check**: When `permissions.op-bypass: false` is configured in `config.yml`, progression groups require an **explicitly assigned** `craftingblueprints.group.<id>` node on the player's profile. Wildcard and OP fallbacks are ignored for progression groups (though an OP explicitly granted a station bypass node such as `craftingblueprints.craft.bypass` can still bypass).
3. **Realistic Testing**: When an administrator executes `/cb cani netherite_sword` or crafts in a workbench, the test reflects their actual assigned progression tier rather than granting every recipe on the server.

### Configuring LuckPerms for Staff Testing

To allow server administrators to test different player ranks without relinquishing operator status:

```yaml
# Step 1: In config.yml, disable OP bypass for testing, then run /cb reload
# (requires craftingblueprints.admin.reload):
permissions:
  op-bypass: false
```

```text
# Step 2: In LuckPerms, assign exact groups to test tiers:
/lp user Admin permission set craftingblueprints.group.vip true
```

When the administrator finishes testing, set `permissions.op-bypass: true` again (and run `/cb reload`) or clear the test node:

```text
/lp user Admin permission unset craftingblueprints.group.vip
```

---

## Diagnostic Exports (`groups_recipes.txt` & `minecraft_recipes.txt`)

To audit which recipes each permission group unlocks (and verify valid server recipe keys):

1. Run the export commands (requires `craftingblueprints.admin.export.diagnostics` or `craftingblueprints.admin.export`):
   ```text
   /cb export groups
   /cb export recipes
   ```

2. Inspect the generated files in `plugins/CraftingBlueprints/exports/`:
    * **`exports/groups_recipes.txt`**: Full group breakdown showing direct patterns matched, recipes inherited from each parent group, and total resolved unlocks per group.
    * **`exports/minecraft_recipes.txt`**: Complete list of crafting, smelting, stonecutting, smithing, potion, and enchantment keys registered on your server version.

---

## Next Steps

* **Manage Modular Configurations**: Learn how to organize groups across separate files in [Modular Configurations](modular-configs.md).
* **Recipe Restriction Patterns**: Review how pattern matching and category prefixes work in [Recipe Restrictions](recipe-restrictions.md).
* **Test with First Blueprint**: Verify your permission configuration with our [First Blueprint Tutorial](../getting-started/first-blueprint.md).
