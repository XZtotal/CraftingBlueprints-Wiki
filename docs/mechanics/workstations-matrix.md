# Workstations Interception Matrix

CraftingBlueprints provides a unified, event-driven progression engine that intercepts crafting, refining, enchanting, and alchemy across all production stations in Minecraft. Rather than restricting only the standard 3×3 crafting grid, the engine enforces blueprint unlocks and durability limits across traditional workbenches, automated redstone blocks, smelting furnaces, stonecutters, enchanting tables, anvils, and brewing stands.

---

## Workstation Matrix

Summary of all 7 intercepted workstation domains, restriction prefixes, supported durability modes, and tracking models:

| Workstation & Blocks | Prefix Syntax | Limits & Tracking Model |
| :--- | :--- | :--- |
| **Crafting Table & 2×2 Grid**<br>`CRAFTING_TABLE`, Player Inventory | `craft:<item>`<br>`item:<item>` | **Permanent, Timed, Uses** — Checked directly against the crafting player's session. |
| **1.21 Redstone Crafter**<br>`CRAFTER` | `craft:<item>`<br>`item:<item>` | **Server Policy / Claim Owners** — Intercepted on redstone pulse; finite-use blueprints cannot be automated. |
| **Smelting Stations**<br>`FURNACE`, `BLAST_FURNACE`, `SMOKER`, `CAMPFIRE` | `smelt:<item>`<br>`furnace:<item>` | **Permanent, Timed, Uses** — Tile entity owner tracking (`PersistentDataContainer`) + hopper guard. |
| **Stonecutter**<br>`STONECUTTER` | `stonecut:<item>`<br>`stonecutter:<item>` | **Permanent, Timed, Uses** — Checked directly on slice click with shift-click bounds. |
| **Enchanting Table**<br>`ENCHANTING_TABLE` | `enchant_table:<enchant>[@cap]`<br>`enchant:<enchant>[@cap]` | **Permanent, Timed, Uses** — Supports `CANCEL`, `STRIP_LOCKED`, or `CLAMP_LEVEL` policies. |
| **Anvil Combinations**<br>`ANVIL`, `CHIPPED_ANVIL`, `DAMAGED_ANVIL` | `anvil:<enchant>[@cap]`<br>`enchant:<enchant>[@cap]` | **Permanent, Timed, Uses** — Differential check (`result_level > base_level`), `BLOCK` or `CLAMP_LEVEL`. |
| **Brewing Stand**<br>`BREWING_STAND` | `potion:<type>`<br>`brew:<type>` | **Permanent, Timed, Uses** — Tile entity owner tracking (`PersistentDataContainer`) + ingredient refund. |

---

## Interception Model & Execution Pipeline

All workstation interactions are processed through modular **Event Rule Pipelines**. Rather than executing arbitrary business logic inside monolithic Bukkit listener classes, every event is evaluated against a deterministic sequence of rules:

```mermaid
flowchart TD
    Start["<b>Interaction Triggered</b><br/>Player or Redstone"]
    R1["<b>1. UserLoaded Check</b><br/>Profile cached in RAM?"]
    R2["<b>2. Claims Check</b><br/>WorldGuard / GP allowed?"]
    R3["<b>3. Bypass Check</b><br/>Has bypass permission?"]
    R4["<b>4. Restriction Check</b><br/>Is target item restricted?"]
    R5["<b>5. Blueprint Validation</b><br/>Has blueprint with charges?"]
    R6["<b>6. Atomic Execution</b><br/>Deduct use &amp; dispense item"]

    Warn["Block &amp; Warn"]
    Abort["Silent Abort"]
    Pass["Allow Craft"]
    Deny["Cancel Event"]

    Start --> R1
    R1 --> R2
    R2 --> R3
    R3 --> R4
    R4 --> R5
    R5 --> R6

    R1 -.->|Not Loaded| Warn
    R2 -.->|Protected| Abort
    R3 -.->|Has Bypass| Pass
    R4 -.->|Unrestricted| Pass
    R5 -.->|Missing/0 Uses| Deny
```

### Event Priority & Protection Plugin Interoperability

All terminal execution listeners that deduct blueprint uses (`onCraft`, `onSmithItem`, `onSmelt`, `onBrew`, `onEnchant`) register strictly at:

```text
EventPriority.HIGHEST with ignoreCancelled = true
```

This guarantees seamless, zero-configuration interoperability with land claim and region management plugins, including:

* **WorldGuard** (flags: `interact`, `use`, `build`)
* **GriefPrevention** (claim trust levels)
* **Towny** (plot permissions)
* **Lands** (area restrictions)
* **Residence** (container/table flags)

!!! important "Zero Resource Loss on Claim Denials"
    If a player attempts to craft, smelt, or enchant in an area protected by a region management plugin where they lack build or interaction trust, the claim plugin cancels the Bukkit event. Because CraftingBlueprints listens at `HIGHEST` with `ignoreCancelled = true`, it immediately ignores the cancelled event. **No blueprint uses are consumed, and no error messages are dispatched.**

### Claim Stations & Team Sharing Integrations

CraftingBlueprints provides specialized hooks for advanced collaborative environments:

* **WorldGuard Claim Stations**: Automated stations (Furnaces, Crafter blocks, Brewing Stands) located within WorldGuard regions inherit blueprint knowledge from any registered claim owner, while enforcing a strict prohibition on automated limited-use crafting (`uses > 0`).
* **Party Knowledge Sharing**: Integrations with party systems (such as Parties by AlessioDP and Scoreboard teams) allow players to share permanent and timed blueprint unlocks with active teammates.
* For complete configuration options, flags, and commands, see [Claim Stations & Team Sharing](../operations/integrations-claims-parties.md).

### Double-Barrier Extraction Guards

For multi-step workstations (such as Furnaces, Stonecutters, and Brewing Stands), CraftingBlueprints implements double-barrier verification:

1. **Pre-Processing Barrier**: Intercepts the initiation of the craft, smelt, or brew cycle (e.g. `FurnaceSmeltEvent`, `BrewEvent`, `PrepareResultEvent`).
2. **Extraction Barrier**: Intercepts `InventoryClickEvent` on the output slot. If an unauthorized player accesses a completed station, item extraction is cancelled, preventing inventory theft.

---

## Asynchronous Join Protection (`CheckUserLoadedRule`)

In high-concurrency environments using remote MySQL databases, player profiles (unlocked blueprints, group memberships, remaining uses) are loaded asynchronously when a player joins the network.

To eliminate race conditions where a player connects and immediately interacts with a workstation before their database profile is loaded into local memory:

1. Every rule pipeline begins with `CheckUserLoadedRule`.
2. If `PlayerDB.isUserLoaded(uuid)` returns `false`, the interaction is immediately blocked.
3. The engine cancels the workstation event and dispatches the warning notification:
   ```text
   warning.wait_for_craft: "Your profile data is still synchronizing. Please wait a moment before crafting."
   ```

4. As soon as the asynchronous database handshake completes (typically within 10–50 milliseconds), full workstation access is automatically restored.

!!! tip "No Crafting Duplication or Bypasses"
    The asynchronous join safeguard guarantees that players can never craft restricted recipes for free during network lag spikes or slow database responses.

---

## Workstation Configuration (`config.yml`)

Station-level interception can be enabled, disabled, or fine-tuned under the `stations:` section of `config.yml`:

```yaml
# ==============================================================================
# CraftingBlueprints - Workstations Configuration
# ==============================================================================

stations:
  # Smelting Stations (Furnaces, Blast Furnaces, Smokers, Campfires)
  smelting:
    enabled: true
    restrict-furnace: true
    restrict-blast-furnace: true
    restrict-smoker: true
    restrict-campfire: true
    # Track player ownership of hoppers feeding into furnaces
    track-hoppers: true
    # Play failure sound and smoke particles when smelting is blocked
    fail-effect: true

  # Stonecutter Station
  stonecutter:
    enabled: true
    # Display locked preview item in the Stonecutter result slot
    prepare-preview: true

  # Anvil Enchanting Station
  anvil:
    enabled: true
    enforce-level-caps: true
    # Policy when an Anvil combination exceeds unlocked cap: BLOCK | CLAMP_LEVEL
    level-cap-mode: "BLOCK"
    respect-custom-max-repair-cost: true

  # Enchantment Table Station
  enchanting-table:
    enabled: true
    enforce-level-caps: true
    # Policy when rolled enchantments are locked or over-cap: CANCEL | STRIP_LOCKED | CLAMP_LEVEL
    mode: "CANCEL"
    clamp-unowned-fallback: "CANCEL"
    clamp-prepare-offers: true
    warn-on-prepare: true
    send-fail-message: true
```

---

## Diagnostics & Edge Cases

### 1. In-Game Permission Inspection (`/cb cani`)

Administrators and players can verify whether an item is restricted and whether the player has access across any workstation:

```text
/cb cani <item>
```

* **Targeting specific stations**: Prepend the station prefix:
  ```text
  /cb cani craft:diamond_pickaxe
  /cb cani smelt:ancient_debris
  /cb cani stonecut:stone_bricks
  /cb cani enchant:sharpness_5
  /cb cani potion:strength_2
  ```

### 2. Common Edge Cases & Resolution

| Symptom / Message | Cause | Resolution |
| :--- | :--- | :--- |
| **`warning.wait_for_craft` right after join** | Player clicked a workstation before MySQL finished loading their profile. | Wait 1 second for profile load to finish and retry. |
| **Cannot craft, no plugin message** | A region plugin (WorldGuard, Towny, GP) cancelled the interaction. | Verify region trust (`/rg info`, `/plot trust`). CraftingBlueprints ignores already-cancelled events. |
| **Station pauses cooking/brewing with fail particles** | Furnace or Brewing Stand was placed by an untracked source or hopper. | Break and re-place the workstation, or open its GUI once to claim ownership. |
| **Operators craft restricted items without blueprints** | `permissions.op-bypass: true` in `config.yml` grants operators automatic bypass. | Set `permissions.op-bypass: false` in `config.yml` to test progression accurately. |

---

## Next Steps

Explore the detailed mechanics and configuration for each individual workstation:

* [Crafting Table & Shift-Craft Math](crafting-table.md) — 3×3 grid mathematics, capacity bounds, and smithing tables.
* [1.21 Crafter Block Automation](crafter-automation.md) — Redstone crafter interception and anti-exploit policies.
* [Smelting Stations & Hopper Tracking](smelting-and-furnaces.md) — Furnace ownership, tile PDC tracking, and hoppers.
* [Stonecutter Recipe Gating](stonecutter.md) — Slicing stone variants and shift-click capacity bounds.
* [Enchanting Tables & Anvil Rules](enchanting-and-anvils.md) — Differential level checks and XP transaction guards.
* [Brewing Stands & Potion Alchemy](brewing-stand.md) — Potion gating, active brew lock, and ingredient refunds.
