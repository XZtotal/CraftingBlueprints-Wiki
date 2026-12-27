# Workstations Interception Matrix

CraftingBlueprints enforces blueprint unlocks and usage limits across every crafting, refining, slicing, enchanting, and brewing workstation in Minecraft. All stations share a unified evaluation order, consistent bypass permissions, and protection-plugin interoperability.

---

## Workstation Matrix

Every workstation uses **one canonical lowercase prefix** for station-scoped restrictions and blueprint keys (`any`, `crafting`, `smithing`, `furnace`, `blast_furnace`, `smoker`, `campfire`, `stonecutter`, `anvil`, `enchant_table`, `brewing_stand`), alongside the four category prefixes (`craft:`, `smelt:`, `potion:`, `enchantment:`) in `restrictions.restricted-items`.

| Workstation & Blocks | Canonical Prefix Syntax | Limits & Tracking Model |
| :--- | :--- | :--- |
| **Crafting Table & 2×2 Grid**<br>`CRAFTING_TABLE`, Player Inventory | `craft:<item>`<br>`crafting:<item>` | **Permanent, Timed, Uses** — Checked directly against the crafting player's session. |
| **Smithing Table**<br>`SMITHING_TABLE` | `smithing:<item>`<br>`craft:<item>` | **Permanent, Timed, Uses** — Supports 1.20+ 4-slot tables (3 inputs) and 1.18.2–1.19.x 3-slot tables (2 inputs). |
| **1.21 Redstone Crafter**<br>`CRAFTER` | `craft:<item>`<br>`crafting:<item>` | **Server Policy / Claim Owners** — Intercepted on redstone pulse; only unlimited personal or permission-group unlocks automate. Finite-use blueprints never automate. |
| **Smelting Stations**<br>`FURNACE`, `BLAST_FURNACE`, `SMOKER`, `CAMPFIRE`, `SOUL_CAMPFIRE` | `smelt:<item>`<br>`furnace:<item>`<br>`blast_furnace:<item>`<br>`smoker:<item>`<br>`campfire:<item>` | **Permanent, Timed, Uses** — Tile entity ownership (`PersistentDataContainer`), hopper tracking, and claim owner inheritance. |
| **Stonecutter**<br>`STONECUTTER` | `stonecutter:<item>` | **Permanent, Timed, Uses** — Checked on result click with atomic shift-click bounds and locked output previews. |
| **Enchanting Table**<br>`ENCHANTING_TABLE` | `enchant_table:<enchant>[@cap]`<br>`enchantment:<enchant>[@cap]` | **Permanent, Timed, Uses** — Supports `CANCEL`, `STRIP_LOCKED`, or `CLAMP_LEVEL` policies. |
| **Anvil**<br>`ANVIL`, `CHIPPED_ANVIL`, `DAMAGED_ANVIL` | `anvil:<enchant>[@cap]`<br>`enchantment:<enchant>[@cap]` | **Permanent, Timed, Uses** — Differential check (`result_level > base_level`), `BLOCK` or `CLAMP_LEVEL`, and pre-deduction transaction guards. |
| **Brewing Stand**<br>`BREWING_STAND` | `brewing_stand:<type>`<br>`potion:<type>` | **Permanent, Timed, Uses** — Tile entity ownership (`PersistentDataContainer`), hopper tracking, active brew lock, and ingredient refunds. |

---

## Interception Model & Execution Pipeline

Every workstation interaction is evaluated in a deterministic order:

```mermaid
flowchart TD
    Start["<b>Interaction Triggered</b><br/>Player or Redstone"]
    R1["<b>1. World &amp; Claims Check</b><br/>Enabled world &amp; claim allowed?"]
    R2["<b>2. Bypass Check</b><br/>Has station bypass or op-bypass?"]
    R3["<b>3. Restriction Check</b><br/>Is target item restricted?"]
    R4["<b>4. Deferred Profile Check</b><br/>Profile loaded for restricted item?"]
    R5["<b>5. Blueprint Validation</b><br/>Has unlock with sufficient uses?"]
    R6["<b>6. Atomic Execution</b><br/>Deduct uses &amp; dispense output"]

    Abort["Ignore / Pass"]
    Pass["Allow Operation"]
    Warn["Block &amp; Wait Notice"]
    Deny["Cancel Event (0 Uses Lost)"]

    Start --> R1
    R1 --> R2
    R2 --> R3
    R3 --> R4
    R4 --> R5
    R5 --> R6

    R1 -.->|Disabled / Cancelled| Abort
    R2 -.->|Has Bypass| Pass
    R3 -.->|Unrestricted| Pass
    R4 -.->|Still Loading| Warn
    R5 -.->|Missing / Insufficient Uses| Deny
```

### Event Priority & Protection Plugin Interoperability

All terminal execution handlers that deduct blueprint uses register at:

```text
EventPriority.HIGHEST with ignoreCancelled = true
```

This preserves compatibility with region and claim plugins including **WorldGuard**, **GriefPrevention**, **Towny**, **Lands**, and **Residence**.

!!! important "Zero Resource Loss on Claim Denials"
    If a protection plugin cancels a player's interaction before CraftingBlueprints runs, CraftingBlueprints ignores the cancelled event. **No blueprint uses are deducted and no duplicate warning messages are sent.**

### Deferred Join Load Interlock

On servers backed by MySQL or MariaDB, player profiles load asynchronously when a player connects.

* **Unrestricted recipes are never blocked** during login profile loading—players can craft basic items immediately after joining.
* **Restricted items wait** until the player's profile and pending synchronization tasks complete. Attempting a restricted recipe before loading finishes cancels the click and displays `warning.wait_for_craft`.

### Click-Type Safeguards & No Partial Shift-Crafts

Across **Crafting Tables**, **Smithing Tables**, and **Stonecutters**, CraftingBlueprints validates the exact inventory click state before deducting any blueprint uses:

* **Blocked Unsafe Clicks (0 uses deducted)**:
  * `NUMBER_KEY` targeting an occupied hotbar slot.
  * `SWAP_OFFHAND` when the offhand slot is already occupied.
  * `DROP` / `CONTROL_DROP` while the player's cursor is occupied.
  * Standard clicks when the cursor is full or holds an incompatible item.
* **No Partial Shift-Crafts**: If a player shift-clicks a result slot requiring more crafts than their remaining finite uses, the entire click is cancelled cleanly with **0 uses deducted** and all ingredients left untouched.

### Anti-Cloning & Redemption Guards

* **Anti-Cloning / Ingredient Guard**: Physical blueprint items and locked preview items cannot be used as Crafting Table ingredients and cannot be modified or cloned in Cartography Tables.
* **Physical Blueprint Redemption Guards**: Redeeming physical scrolls enforces `redeem.allow-offhand`, `redeem.require-sneak` (bypass: `craftingblueprints.redeem.require-sneak.bypass`), `redeem.cooldown-ms`, and `items.ownership.*` (bypass: `craftingblueprints.item.ownership.bypass`). Right-clicking interactive blocks (chests, workstations, doors) prioritizes the block interaction instead of accidentally redeeming a held scroll. If the server is shutting down or the task queue is full, redemption performs an anti-loss synchronous refund so items are never destroyed.

### Double-Barrier Extraction Guards

Multi-step stations (Furnaces, Blast Furnaces, Smokers, Campfires, and Brewing Stands) enforce two verification barriers:

1. **Processing Barrier**: Validates blueprint access when the smelt or brew cycle finishes.
2. **Extraction Barrier**: Validates access when a player clicks the output slot, preventing unauthorized players from extracting restricted outputs.

### Claim Stations & Team Sharing

* **Claim Station Automation**: When `integrations.claims.claim-station-automation: true`, automated Furnaces, Brewing Stands, and 1.21 Crafter blocks inside a supported claim or island (**WorldGuard, GriefPrevention, Lands, SuperiorSkyblock2, BentoBox**) inherit **unlimited** personal (permanent or active timed) and **permission-group** unlocks from any covering claim owner. Finite-use blueprints (`uses > 0`) never authorize automated stations.
* **Team Sharing**: Active party, team, or island integrations share eligible permanent, timed, and group blueprints with teammates. See [Claim Stations & Team Sharing](../operations/integrations-claims-parties.md).

---

## Bypass Permissions

| Permission Node | Scope |
| :--- | :--- |
| `craftingblueprints.bypass` | Grants all workstation bypasses plus ownership, requirement, buy-limit, and sneak-redeem bypasses. |
| `craftingblueprints.craft.bypass` | Bypasses Crafting Table and 2×2 inventory grid restrictions. |
| `craftingblueprints.smith.bypass` | Bypasses Smithing Table restrictions (**independent** from `craft.bypass`). |
| `craftingblueprints.smelt.bypass` | Bypasses Furnace, Blast Furnace, Smoker, and Campfire restrictions. |
| `craftingblueprints.stonecut.bypass` | Bypasses Stonecutter restrictions. |
| `craftingblueprints.brew.bypass` | Bypasses Brewing Stand restrictions. |
| `craftingblueprints.enchant.bypass` | Grants both `craftingblueprints.anvil.bypass` and `craftingblueprints.enchant-table.bypass`. |
| `craftingblueprints.anvil.bypass` | Bypasses Anvil enchantment restrictions only. |
| `craftingblueprints.enchant-table.bypass` | Bypasses Enchanting Table restrictions only. |

Operators bypass station restrictions automatically only when `permissions.op-bypass: true` in `config.yml`. Set `permissions.op-bypass: false` when testing progression as an OP.

---

## Workstation Configuration (`config.yml`)

```yaml
# ==============================================================================
# CraftingBlueprints - Workstations Configuration
# ==============================================================================

permissions:
  op-bypass: true

stations:
  crafting:
    enabled: true

  smithing:
    enabled: true

  brewing:
    enabled: true
    track-hoppers: true
    fail-effect: true

  crafter:
    block-restricted: true
    fail-effect: true

  smelting:
    enabled: true
    restrict-furnace: true
    restrict-blast-furnace: true
    restrict-smoker: true
    restrict-campfire: true
    track-hoppers: true
    fail-effect: true

  stonecutter:
    enabled: true
    prepare-preview: true

  anvil:
    enabled: true
    enforce-level-caps: true
    level-cap-mode: "BLOCK" # BLOCK | CLAMP_LEVEL
    respect-custom-max-repair-cost: true

  enchant-table:
    enabled: true
    enforce-level-caps: true
    mode: "CANCEL" # CANCEL | STRIP_LOCKED | CLAMP_LEVEL
    clamp-unowned-fallback: "CANCEL"
    clamp-prepare-offers: true
    warn-on-prepare: true
    prepare-warn-cooldown-ms: 3000
    send-fail-message: true
```

---

## Diagnostics & Edge Cases

### Diagnostic Commands & Reports

* **`/cb cani <target>`**: Check restriction state and player access for any canonical target:
  ```text
  /cb cani craft:diamond_pickaxe
  /cb cani smithing:netherite_chestplate
  /cb cani smelt:ancient_debris
  /cb cani stonecutter:stone_bricks
  /cb cani enchantment:sharpness@5
  /cb cani potion:strength_2
  ```
* **`/cb status`**: Inspect active station modules, claim/team integrations, database status, and loaded blueprint counts.
* **`/cb validate`**: Dry-run YAML validation for `blueprints/`, `configs/`, `loot/`, and `menus/` before applying changes.
* **`exports/`**: Inspect generated diagnostic summaries (`system_summary.txt`, `minecraft_recipes.txt`, `groups_recipes.txt`, `registered_blueprints.txt`) inside `plugins/CraftingBlueprints/exports/`.

### Common Edge Cases & Resolution

| Symptom / Message | Cause | Resolution |
| :--- | :--- | :--- |
| **`warning.wait_for_craft` right after join** | Player attempted a restricted recipe before asynchronous profile loading completed. | Wait a moment and retry; unrestricted recipes are not affected. |
| **Cannot interact, no plugin message** | A claim or region plugin cancelled the event before CraftingBlueprints ran. | Verify region trust (`/rg info`, `/plot trust`). |
| **Station pauses cooking/brewing with smoke** | Furnace or Brewing Stand is automated via an unauthorized hopper/minecart or lacks an eligible owner. | Re-place the hopper with an authorized account, enable claim automation, or load items manually. |
| **Operators bypass locked recipes during testing** | `permissions.op-bypass: true` in `config.yml`. | Set `permissions.op-bypass: false` and run `/cb reload config`. |

---

## Next Steps

* [Crafting Table & Smithing Rules](crafting-table.md) — 3×3 grid rules, shift-craft safeguards, smithing tables, and redemption guards.
* [1.21 Crafter Block Automation](crafter-automation.md) — Redstone crafter policies, claim owner inheritance, and anti-duplication guards.
* [Smelting Stations & Hopper Tracking](smelting-and-furnaces.md) — Furnace ownership, hopper tracking, and claim automation.
* [Stonecutter Recipe Gating](stonecutter.md) — Slicing stone variants, previews, and shift-click guards.
* [Enchanting Tables & Anvil Rules](enchanting-and-anvils.md) — Level caps, threshold clamping, and pre-deduction guards.
* [Brewing Stands & Potion Alchemy](brewing-stand.md) — Potion gating, active brew lock, and hopper automation.
