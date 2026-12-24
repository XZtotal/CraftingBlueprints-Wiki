# Crafting Table & Shift-Craft Mathematics

The **Crafting Table** and the **2×2 Player Inventory Grid** represent the foundational crafting matrices in Minecraft. CraftingBlueprints intercepts both stations using the `CraftingRulePipeline`, ensuring that restricted items cannot be crafted without the corresponding blueprint unlock, whether crafted one at a time or in bulk via shift-click.

---

## Standard Crafting Interception

When a player places ingredients into a 3×3 Crafting Table or a 2×2 inventory crafting grid:

1. **Recipe Detection**: As ingredients are placed, the engine identifies the resulting item output.
2. **Restriction Check**: If the item does not match any entry in `restrictions.restricted-items`, the craft executes normally with zero overhead.
3. **Blueprint Validation**: If the recipe is restricted (e.g., `diamond_pickaxe`, `netherite_chestplate`, `beacon`), the engine checks the player's active unlocks:
    * **Permanent Blueprint**: Crafting is allowed indefinitely.
    * **Timed Blueprint**: Crafting is allowed as long as the expiration timestamp has not elapsed.
    * **Finite Uses Blueprint**: Crafting is allowed if the player has at least 1 remaining use.
    * **Locked / 0 Uses**: The craft is cancelled immediately, and the player receives an informative notification.

---

## Shift-Crafting Capacity Limits

When a player shift-clicks the crafting result slot, CraftingBlueprints limits the number of crafted items to the **smallest of three bounds** so finite-use blueprints cannot be bypassed and extra items are never lost:

```mermaid
flowchart TD
    Init["<b>Player Shift-Clicks Crafting Result</b>"]
    Bounds["<b>1. Evaluate Bounds</b><br/>• Grid ingredients available<br/>• Free inventory space<br/>• Remaining blueprint uses"]
    Calc["<b>2. Craft Count</b><br/><code>min(grid, inventory_space, remaining_uses)</code>"]
    Exec["<b>3. Atomic Craft</b><br/>Deducts exact uses &amp; leaves surplus ingredients in grid"]

    Init --> Bounds
    Bounds --> Calc
    Calc --> Exec
```

1. **Grid Ingredients**: The smallest stack size among non-empty slots in the crafting grid (e.g., 10 iron ingots + 4 sticks allows at most 4 crafts).
2. **Inventory Space**: The maximum number of output batches that fit in empty or matching slots of the player's inventory (respecting each item's stack size, such as 64 for arrows or 1 for swords).
3. **Remaining Uses**: Unlimited for permanent/timed blueprints, or the exact remaining charge count for finite-use blueprints.

Final craft count = `min(grid_ingredients, inventory_space, remaining_uses)`.

---

## Anti-Loss & Anti-Exploit Enforcement

The capacity model guarantees two non-negotiable player experience invariants:

1. **No Blueprint Use Bypasses**:  
   If a player has 2 uses remaining on their `netherite_ingot` blueprint and shift-clicks a grid with 16 ancient debris and 16 gold ingots, the engine crafts **exactly 2 netherite ingots**, deducts 2 uses, and decrements 2 items from each grid slot. The remaining 14 ingredients remain safely untouched in the crafting grid.

2. **No Inventory Overflow or Item Loss**:  
   If a player's inventory can only hold 12 more arrows, shift-clicking a recipe that produces 4 arrows per craft executes exactly 3 crafts (12 arrows total) and leaves surplus ingredients in the grid.

!!! warning "Exploit Prevention in High-Speed Networks"
    In vanilla Bukkit, modified or fast-clicking clients can attempt to fire multiple shift-clicks within a single server tick. CraftingBlueprints locks the player transaction synchronously, guaranteeing that uses are decremented before the inventory state is updated.

---

## Smithing Table Interception

The **Smithing Table** (`SmithItemEvent` and `PrepareSmithingEvent`) is unified under the `SmithingRulePipeline`, which shares identical bypass permissions and capacity calculations.

```mermaid
flowchart LR
    subgraph Input["1.20+ Smithing Inputs"]
        T["<b>Template Slot</b><br/><code>netherite_upgrade_...</code>"]
        B["<b>Base Slot</b><br/><code>diamond_chestplate</code>"]
        A["<b>Addition Slot</b><br/><code>netherite_ingot</code>"]
    end
    Res["<b>Result Slot</b><br/><code>netherite_chestplate</code><br/><i>(Gated by Blueprint)</i>"]

    Input --> Res
```

### Slot Evaluation (Minecraft 1.20+)

On Minecraft 1.20+, the Smithing Table uses three input slots:

* **Slot 0**: Smithing Template (`netherite_upgrade_smithing_template`, armor trims)
* **Slot 1**: Base Item (e.g. `diamond_chestplate`, `diamond_pickaxe`)
* **Slot 2**: Addition Material (e.g. `netherite_ingot`, amethyst shard)

*(On Minecraft 1.18.2–1.19.4, the 2-slot base + addition layout is evaluated automatically.)*

### Shift-Smithing Behavior

* **Regular Click**: Crafts 1 item and deducts 1 use.
* **Shift-Click**: Crafts `min(smallest_input_stack, inventory_space, remaining_uses)` items and deducts that exact number of uses. If remaining uses are insufficient, the smithing operation is cancelled and inputs remain untouched.

---

## Configuration Reference (`config.yml`)

The crafting and preview engine settings are configured in `config.yml`:

```yaml
# ==============================================================================
# Crafting & Preview Options
# ==============================================================================

restrictions:
  restricted-items:
    # Gating standard crafting recipes
    - "craft:diamond_sword"
    - "craft:diamond_pickaxe"
    - "craft:netherite_.*"
    - "craft:beacon"

ux:
  prepare-preview:
    enabled: true
    mode: "LOCKED_OVERLAY" # LOCKED_OVERLAY | CUSTOM_ITEM | HIDE_RESULT
    locked-item:
      material: BARRIER
      custom-model-data: 4001
      name: "<red><bold>Recipe Locked</bold></red>"
      lore:
        - "<gray>Requires blueprint:</gray> <yellow>{blueprint_name}</yellow>"
        - "<gray>Use</gray> <aqua>/cb info {blueprint_id}</aqua> <gray>for details.</gray>"
```

---

## Diagnostics & Edge Cases

### 1. In-Game Permission Check (`/cb cani`)

Administrators and players can verify whether an item can be crafted:

```text
/cb cani craft:diamond_chestplate
```

* **Unlocked Output**:
  ```text
  Item: Diamond Chestplate
  Status: Restricted
  Required Blueprint: diamond_armor_pack
  Unlocked: YES (Remaining Uses: 4)
  ```

* **Locked Output**:
  ```text
  Item: Diamond Chestplate
  Status: Restricted
  Required Blueprint: diamond_armor_pack
  Unlocked: NO
  ```

### 2. Common Edge Cases & Resolution

| Scenario | Behavior / Message | Cause | Resolution |
| :--- | :--- | :--- | :--- |
| **Partial Shift-Craft** | Only 2 items crafted instead of full stack. | Player only had 2 blueprint uses remaining. | Expected behavior. Protects against blueprint use bypasses. |
| **Inventory Full** | Result slot clicks fail with no items crafted. | Player inventory has no free space for the result stack. | Clear inventory slots to allow output items to fit. |
| **0 Uses Remaining** | `warning.blueprint.not_enough_uses` | Blueprint craft uses have been completely depleted. | Player must acquire a new blueprint scroll or purchase uses via `/cb buy`. |
| **Stray Preview Click** | Result slot click cancelled; item vanishes from cursor. | Anti-extraction guard caught player attempting to take a preview icon. | Normal security guard. Prevents locked preview items from being extracted into inventories. |

---

## Next Steps

* [1.21 Crafter Block Automation](crafter-automation.md) — How automated redstone Crafters interact with the blueprint economy.
* [Locked Previews & Recipe Book Sync](previews-and-recipe-book.md) — Configuring real-time preview overlays in crafting tables.
* [Durability, Limits & Expiration](../authoring/durability-and-limits.md) — Setting up permanent, timed, and use-limited blueprints.
