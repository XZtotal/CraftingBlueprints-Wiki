# Crafting Table & Smithing Rules

The **Crafting Table**, **2×2 Player Inventory Grid**, and **Smithing Table** are the primary item-assembly stations in Minecraft. CraftingBlueprints enforces blueprint access, shift-click capacity bounds, click-type safeguards, and anti-cloning checks across all three interfaces.

---

## Standard Crafting Interception

When `stations.crafting.enabled: true`, placing ingredients into a 3×3 Crafting Table or the 2×2 inventory grid runs through the following checks:

1. **Recipe Detection**: Identifies the resulting item (including custom items matched via configured item providers).
2. **Restriction Check**: If the output does not match any entry in `restrictions.restricted-items` (or matches `restrictions.exempt-items`), the craft executes normally.
3. **Deferred Join Load Interlock**: Unrestricted recipes are never blocked while a player's profile loads on join. Only restricted recipes wait until profile loading and pending synchronization tasks complete.
4. **Blueprint Validation**: Evaluates the player's access for the target recipe:
    * **Unlimited Access** (permanent personal, active timed personal, permission group, default-unlocked, or team-shared): Allowed with **0 finite uses deducted**.
    * **Finite Uses Blueprint**: Allowed when remaining uses cover the full craft count.
    * **Locked / Insufficient Uses**: The click is cancelled cleanly with **0 uses deducted**, and the player is notified.

Players with `craftingblueprints.craft.bypass` (or `craftingblueprints.bypass`, or OP when `permissions.op-bypass: true`) bypass Crafting Table restrictions.

---

## Shift-Crafting Bounds & Click-Type Safeguards

When a player shift-clicks the Crafting Table result slot, CraftingBlueprints computes the exact number of craft iterations that vanilla Minecraft will execute from two physical limits:

```mermaid
flowchart TD
    Init["<b>Player Shift-Clicks Crafting Result</b>"]
    Bounds["<b>1. Compute Required Iterations</b><br/><code>needed = min(smallest_grid_stack, inventory_fit_capacity)</code>"]
    Uses{"Remaining Uses &gt;= needed<br/>(or Unlimited)?"}
    Exec["<b>2. Atomic Craft</b><br/>Deduct exact uses &amp; deliver output"]
    Cancel["<b>Cancel Entire Click</b><br/>0 uses deducted; grid untouched"]

    Init --> Bounds
    Bounds --> Uses
    Uses -->|Yes| Exec
    Uses -->|No| Cancel
```

1. **Grid Ingredients**: The smallest stack size among non-empty slots in the crafting grid (e.g., 10 iron ingots and 4 sticks yield at most 4 iterations).
2. **Inventory Space**: The maximum number of output batches that fit in empty or partially filled matching slots of the player's inventory.

### No Partial Shift-Crafts

CraftingBlueprints does **not** perform partial shift-crafts:

* If a player shift-clicks a grid requiring **8 crafts** (based on ingredients and inventory space) but only has **2 uses remaining**, the **entire click is cancelled with 0 uses deducted**.
* All ingredients stay untouched in the crafting grid. The player can click normally to craft individual items using their remaining 2 uses without unexpected partial drains or item loss.

### Click-Type Safeguards

To prevent phantom use deductions when an inventory click cannot receive the crafted item, the following clicks are blocked cleanly with **0 uses deducted**:

* **`NUMBER_KEY`**: Pressing `1`–`9` when the target hotbar slot is already occupied.
* **`SWAP_OFFHAND`**: Pressing the swap-offhand key (`F`) when the offhand slot is already occupied.
* **`DROP` / `CONTROL_DROP`**: Attempting to drop directly from the result slot while the cursor holds an item.
* **Occupied or Incompatible Cursor**: Clicking the result slot when the cursor holds a different item or a full stack that cannot accept the output.

### Anti-Cloning & Ingredient Guard

Physical blueprint items and locked preview items are strictly protected from recipe misuse:

* They **cannot** be used as ingredients in a Crafting Table or 2×2 inventory grid.
* They **cannot** be cloned, locked, or modified in a **Cartography Table**.

---

## Smithing Table Interception

When `stations.smithing.enabled: true`, the **Smithing Table** evaluates upgrades and armor trims under its own independent bypass permission: **`craftingblueprints.smith.bypass`** (separate from `craftingblueprints.craft.bypass`).

```mermaid
flowchart LR
    subgraph Input["1.20+ Smithing Table (4 Slots)"]
        T["<b>Slot 0: Template</b><br/><code>netherite_upgrade_...</code>"]
        B["<b>Slot 1: Base</b><br/><code>diamond_chestplate</code>"]
        A["<b>Slot 2: Addition</b><br/><code>netherite_ingot</code>"]
    end
    Res["<b>Slot 3: Result</b><br/><code>netherite_chestplate</code><br/><i>(Gated by Blueprint)</i>"]

    Input --> Res
```

### Multi-Version Slot Support

* **Minecraft 1.20+ (4-slot table)**: Evaluates all 3 input slots (**Template**, **Base**, **Addition**) and the result slot.
* **Minecraft 1.18.2 – 1.19.4 (3-slot table)**: Automatically evaluates the 2-input (**Base**, **Addition**) layout and result slot.

### Shift-Smithing & Click Safeguards

* **Regular Click**: Crafts 1 item and deducts 1 use (when using a finite-use blueprint).
* **Shift-Click**: Calculates required iterations as `min(smallest_input_stack, inventory_fit_capacity)`. If available uses are fewer than the required iterations, the entire click is cancelled with **0 uses deducted** (no partial shift-crafts).
* **Click-Type Safeguards**: Enforces the same `NUMBER_KEY`, `SWAP_OFFHAND`, `DROP`/`CONTROL_DROP`, and cursor checks as Crafting Tables.

---

## Physical Blueprint Redemption Guards

Right-clicking a physical blueprint scroll is protected by configurable safeguards in `config.yml`:

* **Offhand Control (`redeem.allow-offhand`)**: Controls whether scrolls held in the offhand can be redeemed (default: `true`).
* **Sneak Confirmation (`redeem.require-sneak`)**: When `true`, players must hold Sneak (`Shift`) while right-clicking to avoid accidental redemptions (bypass: `craftingblueprints.redeem.require-sneak.bypass`). Individual blueprints and templates can override this via `require_sneak: true/false`.
* **Anti-Double-Click Cooldown (`redeem.cooldown-ms`)**: Throttles consecutive redemptions per player (default: `250` ms).
* **Ownership Enforcement (`items.ownership.*`)**: Prevents non-owners from redeeming or selling bound blueprint items (bypass: `craftingblueprints.item.ownership.bypass`).
* **Interactive Block Priority**: Right-clicking interactive blocks (Crafting Tables, Smithing Tables, Chests, Furnaces, Doors, Buttons) while holding a blueprint opens or triggers the block instead of consuming the scroll.
* **Anti-Loss Synchronous Refund**: If a redemption cannot be queued because the server is shutting down or the task queue is full, the scroll is refunded synchronously so items are never lost.

---

## Configuration Reference (`config.yml`)

```yaml
# ==============================================================================
# Crafting, Smithing, Previews & Redemption Options
# ==============================================================================

stations:
  crafting:
    enabled: true
  smithing:
    enabled: true

restrictions:
  restricted-items:
    # Crafting Table & 2x2 grid restrictions (canonical prefixes: craft:, crafting:)
    - "craft:diamond_sword"
    - "craft:diamond_pickaxe"
    - "craft:beacon"
    # Smithing Table specific restrictions (canonical prefix: smithing:)
    - "smithing:netherite_.*"

ux:
  prepare-preview:
    enabled: true
    mode: "LOCKED_OVERLAY" # LOCKED_OVERLAY | CUSTOM_ITEM | HIDE_RESULT
    locked-item:
      material: BARRIER
      custom-model-data: 4001
      name: "<red><bold>Locked Recipe</bold></red>"
      lore:
        - "<gray>Required blueprint:</gray> <yellow><blueprint_name></yellow>"
        - "<gray>Use</gray> <aqua>/cb info <blueprint_id></aqua> <gray>to see how to obtain it.</gray>"

redeem:
  require-sneak: false
  allow-offhand: true
  cooldown-ms: 250

items:
  ownership:
    enabled: false
    assign-on-pickup: true
    assign-on-drop: true
    assign-on-inventory-click: true
    block-redeem-by-non-owner: true
    block-sell-by-non-owner: true
```

---

## Diagnostics & Edge Cases

### Diagnostic Commands & Reports

* **`/cb cani craft:<item>`** and **`/cb cani smithing:<item>`**: Verify whether an item is restricted and whether the player has access:
  ```text
  /cb cani craft:diamond_chestplate
  /cb cani smithing:netherite_chestplate
  ```
* **`/cb status`**: Confirm `stations.crafting.enabled`, `stations.smithing.enabled`, and loaded blueprint counts.
* **`/cb validate`**: Validate blueprint YAML files before reloading.
* **`exports/`**: Check `plugins/CraftingBlueprints/exports/minecraft_recipes.txt` and `registered_blueprints.txt` for exact recipe identifiers.

### Common Edge Cases & Resolution

| Symptom / Message | Cause | Resolution |
| :--- | :--- | :--- |
| **Shift-click cancelled with 0 items crafted** | Remaining finite uses are fewer than the full shift-craft batch size. | Expected behavior (no partial shift-crafts). Normal-click to craft individual items within your remaining uses, or acquire more uses. |
| **Number key or offhand swap did nothing** | Target hotbar slot or offhand slot was already occupied. | Click-type safeguard prevented phantom use loss. Empty the target slot or use a standard click. |
| **Player with `craft.bypass` still blocked at Smithing Table** | Smithing bypass is independent from crafting bypass. | Grant `craftingblueprints.smith.bypass` (or `craftingblueprints.bypass`). |
| **Preview item cannot be picked up** | Anti-extraction guard blocks taking locked preview items from the result slot. | Expected security behavior preventing preview item duplication. |
| **Blueprint map cannot be cloned in Cartography Table** | Anti-cloning guard blocks physical blueprints in Crafting and Cartography Tables. | Expected security behavior. |

---

## Next Steps

* [1.21 Crafter Block Automation](crafter-automation.md) — How automated redstone Crafters handle restricted recipes and claim inheritance.
* [Locked Previews & Recipe Book Sync](previews-and-recipe-book.md) — Configuring real-time result previews and recipe book sync.
* [Durability, Limits & Expiration](../authoring/durability-and-limits.md) — Configuring permanent, timed, and finite-use blueprints.
