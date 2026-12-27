# Stonecutter Recipe Gating

The **Stonecutter** (`InventoryType.STONECUTTER`) converts stone, copper, prismarine, and decorative blocks directly into slabs, stairs, walls, and cut variants in a single click. Without Stonecutter interception, players can bypass 3×3 crafting restrictions on architectural blocks by slicing them in a Stonecutter instead.

CraftingBlueprints intercepts Stonecutter selections and result clicks with locked output previews, atomic shift-click accounting, and click-type safeguards.

---

## Interception Architecture

When `stations.stonecutter.enabled: true` and a player places an input block in slot 0 of a Stonecutter:

```mermaid
flowchart TD
    Step1["<b>1. Input Slot</b><br/>Player places block in slot 0"]
    Step2["<b>2. Select Recipe</b><br/>Preview evaluated for output slot 1"]
    Check{"Requires<br/>Blueprint?"}
    Allow["<b>Allow Slicing</b><br/>Unrestricted vanilla recipe"]
    BPCheck{"Has Blueprint &amp;<br/>Full Click Uses?"}
    Produce["<b>Produce Output</b><br/>Deduct exact uses atomically"]
    Deny["<b>Cancel Click</b><br/>0 uses deducted; input untouched"]

    Step1 --> Step2
    Step2 --> Check
    Check -->|No| Allow
    Check -->|Yes| BPCheck
    BPCheck -->|Yes| Produce
    BPCheck -->|No| Deny
```

* **Locked Output Preview**: When `stations.stonecutter.prepare-preview: true` and `ux.prepare-preview.enabled: true`, selecting a locked Stonecutter recipe displays the configured preview mode (`ux.prepare-preview.mode`: `LOCKED_OVERLAY`, `CUSTOM_ITEM`, or `HIDE_RESULT`) directly in the result slot before the player clicks.
* **Bypass Permission**: Players with `craftingblueprints.stonecut.bypass` (or `craftingblueprints.bypass`, or OP when `permissions.op-bypass: true`) bypass Stonecutter restrictions.

---

## Restriction Syntax (`config.yml`)

Restrict Stonecutter outputs using the canonical **`stonecutter:`** prefix in `restrictions.restricted-items`:

```yaml
restrictions:
  restricted-items:
    # 1. Exact material slicing
    - "stonecutter:stone_bricks"
    - "stonecutter:chiseled_stone_bricks"
    - "stonecutter:deepslate_bricks"

    # 2. Wildcards & regular expressions
    - "stonecutter:.*_slab"
    - "stonecutter:.*_stairs"
    - "stonecutter:cut_copper.*"
    - "stonecutter:purpur_.*"
```

!!! note "Station Specificity"
    Configuring `craft:stone_bricks` restricts Crafting Tables only. To also restrict slicing stone bricks in a Stonecutter, add `stonecutter:stone_bricks` or use an unqualified pattern (`stone_bricks`).

---

## Blueprint Declaration (`blueprints/`)

Author dedicated Stonecutter blueprints with `station: STONECUTTER`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  master_masonry:
    blueprint: "stonecutter:deepslate_bricks"
    station: STONECUTTER
    name: "<gradient:#8A95A5:#434343><bold>Master Masonry Blueprint</bold></gradient>"
    permanent: true
    item:
      material: PAPER
      glowing: true
    lore:
      - "<gray>Station:</gray> <yellow>Stonecutter</yellow>"
      - "<gray>Unlocks carving deepslate bricks in a Stonecutter.</gray>"
```

---

## Shift-Click Multi-Slicing & Click-Type Safeguards

When a player shift-clicks the Stonecutter result slot, CraftingBlueprints computes the exact slice count as:

```text
required_slices = min(input_amount, inventory_fit_capacity)
```

### Atomic Deduction & No Partial Shift-Crafts

* **Sufficient Uses (or Unlimited Access)**: Uses are deducted atomically for `required_slices` and all outputs are delivered.
* **Insufficient Uses (No Partial Shift-Crafts)**: If the player's remaining finite uses are fewer than `required_slices`, the **entire shift-click is cancelled cleanly with 0 uses deducted** and the input stack stays untouched.
  * *Example*: A player places **64 Stone** into the Stonecutter to cut Stone Slabs, has room in their inventory for all 64 iterations, and holds **3 remaining uses**. Because `3 < 64`, the shift-click is cancelled with **0 uses deducted**. The player can normal-click 3 times to consume their remaining 3 uses cleanly.

### Click-Type Safeguards

The following clicks are blocked cleanly with **0 uses deducted** to prevent phantom charge loss:

* **`NUMBER_KEY`** targeting an occupied hotbar slot.
* **`SWAP_OFFHAND`** when the offhand slot is occupied.
* **`DROP` / `CONTROL_DROP`** while the cursor holds an item.
* **Occupied or incompatible cursor** clicks where the cursor is full or cannot stack with the output.

---

## Configuration Reference (`config.yml`)

```yaml
# ==============================================================================
# CraftingBlueprints - Stonecutter Configuration
# ==============================================================================

stations:
  stonecutter:
    # Enable Stonecutter recipe interception and blueprint verification
    enabled: true

    # Display locked output previews in the Stonecutter result slot
    # (uses ux.prepare-preview.mode: LOCKED_OVERLAY | CUSTOM_ITEM | HIDE_RESULT)
    prepare-preview: true

ux:
  prepare-preview:
    enabled: true
    mode: "LOCKED_OVERLAY"
```

---

## Diagnostics & Edge Cases

### Diagnostic Commands & Reports

* **`/cb cani stonecutter:<item>`**: Check Stonecutter restriction and unlock status:
  ```text
  /cb cani stonecutter:deepslate_bricks
  ```
* **`/cb status`**: Confirm `stations.stonecutter.enabled`, `prepare-preview`, and world filter settings.
* **`/cb validate`**: Validate Stonecutter blueprint YAML files before reloading.
* **`exports/`**: Inspect `plugins/CraftingBlueprints/exports/minecraft_recipes.txt` and `registered_blueprints.txt` for exact output identifiers.

### Common Edge Cases & Troubleshooting

| Symptom | Cause | Solution |
| :--- | :--- | :--- |
| **Player can still cut a restricted block** | Restriction used `craft:<item>` instead of `stonecutter:<item>` (or an unqualified pattern). | Add `stonecutter:<item>` to `restrictions.restricted-items` and run `/cb reload config`. |
| **Shift-click cancelled with 0 blocks cut** | Player's remaining finite uses are fewer than `min(input_amount, inventory_fit_capacity)`. | Expected behavior (no partial shift-crafts). Normal-click to slice one block at a time within remaining uses. |
| **Number key or offhand swap did nothing** | Target hotbar or offhand slot was already occupied. | Click-type safeguard prevented phantom use loss. Empty the target slot or use a normal click. |
| **Locked preview disappears on click** | Anti-extraction guard prevents taking locked preview items from the result slot. | Expected security behavior. |

---

## Next Steps

* [Enchanting Tables & Anvil Rules](enchanting-and-anvils.md) — Tiered enchantment caps, threshold clamping, and anvil transaction guards.
* [Locked Previews & Recipe Book Sync](previews-and-recipe-book.md) — Configuring preview modes across Crafting, Smithing, Stonecutter, and Anvil stations.
* [Workstations Interception Matrix](workstations-matrix.md) — Complete overview of all intercepted workstations.
