# Enchanting Tables & Anvil Rules

High-tier enchantments (`Sharpness V`, `Protection IV`, `Mending`, `Silk Touch`) and over-vanilla custom levels (`Sharpness VI`, `Efficiency X`) are acquired through two distinct workstations in Minecraft:

1. **Enchanting Tables** (direct enchanting using bookshelves and lapis lazuli).
2. **Anvils** (combining equipment, applying enchanted books, repairing durability, and renaming items).

CraftingBlueprints intercepts both stations with **Tiered Enchantment Level-Cap Blueprints (`enchantment@level`)**, **Station-Isolated Prefixes**, **Differential Level Gating**, **`CLAMP_LEVEL` Threshold Clamping**, **Atomic Multi-Enchantment Deduction**, and **Anvil Pre-Deduction Guards**.

---

## Tiered Enchantment Level-Cap Blueprints (`@level` / `max_level`)

Instead of locking an enchantment all-or-nothing, you can build tiered progression ladders (for example: **Sharpness II → Sharpness IV → Sharpness VI → Uncapped Sharpness**) using inline `@level` syntax or an explicit `max_level:` integer in YAML:

* **Uncapped Blueprint (`enchantment:sharpness`)**: Allows applying **any** level (`1..∞`).
* **Level-Capped Blueprint (`enchantment:sharpness@4` or `max_level: 4`)**: Allows applying that enchantment up to level `<= 4`.
* **Over-Vanilla Support**: `max_level` has no vanilla upper limit—levels like `sharpness@6`, `sharpness@10`, or `efficiency@255` work alongside custom enchantment plugins.
* **Canonical Station Isolation**:
  * `enchantment:<name>` (or `station: ANY`): Applies across **both** Anvils and Enchanting Tables.
  * `anvil:<name>` (or `station: ANVIL`): Scoped **strictly to Anvils**—never applies to Enchanting Tables.
  * `enchant_table:<name>` (or `station: ENCHANT_TABLE`): Scoped **strictly to Enchanting Tables**—never applies to Anvils.

### Cumulative Resolution & Priority Order

When a player applies an enchantment at an Anvil or Enchanting Table, any valid grant covering `cap >= level` (or uncapped) on that station or universal (`ANY`) satisfies the check in priority order:

1. **Unlimited Personal, Group, or Default Access** (permanent or active timed): Authorized immediately with **0 finite uses deducted**.
2. **Unlimited Team-Shared Access**: Uses a teammate's permanent, timed, or group enchantment blueprint matching the station and level cap.
3. **Lowest Sufficient Finite-Use Scroll**: Selects the personal finite-use blueprint with the **lowest sufficient cap** (`cap >= level`), preserving rarer higher-tier scrolls.

### Atomic Multi-Enchantment Deduction & Rollback

When a single Enchanting Table roll or Anvil merge requires multiple finite-use blueprints (for example, applying both `Sharpness V` and `Unbreaking III` in one click), all deductions execute atomically. If any required enchantment fails validation or a shared-access check is cancelled, every prior deduction in that transaction is **rolled back completely** with 0 uses lost.

### Bypass Permissions

* `craftingblueprints.enchant.bypass` grants **both** `craftingblueprints.anvil.bypass` and `craftingblueprints.enchant-table.bypass`.
* `craftingblueprints.anvil.bypass` bypasses Anvil restrictions only.
* `craftingblueprints.enchant-table.bypass` bypasses Enchanting Table restrictions only.
* `craftingblueprints.bypass` (and OP when `permissions.op-bypass: true`) grants all bypasses.

---

## Direct Enchanting Tables

When a player selects one of the three offerings in an Enchanting Table (including bonus secondary enchantments), CraftingBlueprints evaluates every rolled enchantment before XP and lapis are spent:

```mermaid
flowchart TD
    GUI["<b>1. Enchanting Table GUI</b><br/>Player selects an offering"]
    Check{"Requires<br/>Blueprint?"}
    Vanilla["<b>Enchant Allowed</b><br/>Vanilla XP &amp; Lapis consumed"]
    BPCheck{"Unlocked Cap<br/>Covers Level?"}
    Apply["<b>Apply Enchant</b><br/>Atomic deduction if finite"]
    Policy["<b>Apply Table Policy</b><br/>CANCEL / STRIP_LOCKED / CLAMP_LEVEL"]

    GUI --> Check
    Check -->|No| Vanilla
    Check -->|Yes| BPCheck
    BPCheck -->|Yes| Apply
    BPCheck -->|No| Policy
```

### Configurable Lock Policies (`stations.enchant-table.mode`)

* **`CANCEL` *(Default)***: If *any* rolled enchantment is locked or exceeds the player's unlocked cap, the entire enchantment is cancelled with **0 XP levels and 0 Lapis Lazuli consumed**, and `warning.blueprint.enchant_table.locked` notifies the player.
* **`STRIP_LOCKED`**:
  * If **at least one** permitted enchantment remains after removing locked or over-cap entries, CraftingBlueprints deducts 1 use per kept finite blueprint, strips only the locked enchantments, and notifies the player (`warning.blueprint.enchant_table.stripped`).
  * If **all** rolled enchantments would be removed, it cancels cleanly with **0 XP and 0 Lapis Lazuli consumed**.
* **`CLAMP_LEVEL`**:
  * Clamps each over-cap enchantment down to the highest of **either** the player's unlocked cap **or** the highest freely allowed level below a level-threshold restriction.
    * *Threshold Clamping Example*: Under `enchantment:sharpness@4+` (levels 1–3 are free; 4+ require a blueprint), a rolled `Sharpness IV` or `Sharpness V` clamps down to **`Sharpness III`** even when the player owns **0 blueprints**, consuming **0 uses**.
  * When an enchantment has no unlocked tier and no freely allowed lower level (for example, `enchantment:mending` where all levels are restricted), it follows `stations.enchant-table.clamp-unowned-fallback` (`CANCEL` by default, or `STRIP_LOCKED` falling back to `CANCEL` if no enchantments remain).
  * When `clamp-prepare-offers: true` (default) and `enforce-level-caps: true`, hinted offer levels in the Enchanting Table UI are visually clamped using the same threshold-aware cap before clicking.
* **Proactive Prepare Warning (`warn-on-prepare: true`)**: Sends a throttled warning (`prepare-warn-cooldown-ms: 3000` by default) when placing an item into an Enchanting Table whose hinted offer is locked or over-cap.

---

## Anvil Combinations

The **Anvil** (`InventoryType.ANVIL`) combines items, applies enchanted books, repairs durability, and renames equipment.

### Differential Level Gating

In an anvil, slot 0 holds the **base item** and slot 1 holds the **sacrifice item** (or enchanted book). CraftingBlueprints only checks a blueprint and deducts a use when an enchantment's resulting level is **strictly higher** than its existing level on the base item (`result_level > base_level`):

| Scenario | Anvil Combination | Blueprint Check & Uses |
| :--- | :--- | :--- |
| **A: Upgrading** | Diamond Sword (Sharpness IV) + Book (Sharpness IV) → **Sharpness V** | **Triggered** (`5 > 4`): Requires `sharpness@5` (or uncapped `sharpness`). Consumes 1 use if finite. |
| **B: Maintaining** | Diamond Sword (Sharpness IV) + Book (Sharpness III) → **Sharpness IV** | **Skipped** (`4 == 4`): No blueprint required; 0 uses consumed. |
| **C: Combining** | Diamond Sword (Unbreaking II) + Book (Unbreaking III) → **Unbreaking III** | **Triggered** (`3 > 2`): Requires `unbreaking@3` (or uncapped `unbreaking`). Consumes 1 use if finite. |

### Anvil Level-Cap Policies (`stations.anvil.level-cap-mode`)

* **`BLOCK` *(Default)***: Blocks the Anvil combine and shows the locked preview whenever any newly added or upgraded enchantment exceeds the player's allowed cap.
* **`CLAMP_LEVEL`**: Clamps over-cap upgraded enchantments down to the highest of **either** the player's unlocked cap **or** the highest freely allowed level below a threshold restriction (for example, under `enchantment:sharpness@4+`, combining to Sharpness IV clamps to Sharpness III even with 0 blueprints and consumes 0 uses), whenever that clamped level is strictly higher than the base item's existing level. If no valid upgrade remains, it falls back to `BLOCK` so players never waste books or XP.
  * Anvil `CLAMP_LEVEL` applies even when `ux.prepare-preview.enabled: false`.

### Pure Repairs and Renames Are Never Blocked

* **Repairing** an item with raw materials does not increase enchantment levels (`result_level == base_level`) and is never blocked.
* **Renaming** an item does not alter enchantments and is always allowed (note: `items.prevent-anvil-rename: true` separately protects physical blueprint items from being renamed).

---

## Anvil Pre-Deduction Guards

To prevent phantom blueprint charge loss when a player clicks an anvil output that cannot actually be taken, CraftingBlueprints enforces pre-deduction guards before consuming any uses:

1. **Survival / Adventure XP & Repair-Cost Cap**:
   * Verifies `player.level >= anvilInventory.repairCost`.
   * With `stations.anvil.respect-custom-max-repair-cost: true` (default), compares against `anvilInventory.maximumRepairCost` instead of a hardcoded 40, keeping over-level anvil plugins working cleanly. When `false`, enforces the vanilla cap of 40.
   * Players in Creative Mode bypass XP checks while still validating blueprint access.
2. **Shift-Click Inventory Space Guard**:
   * Verifies the player's inventory has space to receive the resulting item before deducting uses.
3. **Click-Type Safeguards**:
   * Blocks `NUMBER_KEY` onto an occupied hotbar slot, `SWAP_OFFHAND` onto an occupied offhand slot, `DROP` / `CONTROL_DROP` with an occupied cursor, and clicks with a full or incompatible cursor — all with **0 uses deducted**.

---

## Blueprint Declaration (`blueprints/`)

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  sharpness_iv_tome:
    blueprint: "enchantment:sharpness@4"      # Equivalent to blueprint: "enchantment:sharpness" + max_level: 4
    name: "<light_purple><bold>Tome of Sharpness {max_level_roman}</bold></light_purple>"
    permanent: true
    station: ANY                              # Works in both Anvils and Enchanting Tables
    item:
      material: ENCHANTED_BOOK
      glowing: true
    lore:
      - "<gray>Enchantment:</gray> <white>{target_display}</white>"
      - "<gray>Max Level Cap:</gray> <aqua>{max_level_roman} ({max_level})</aqua>"
      - "<gray>Workstation:</gray> <yellow>{station}</yellow>"

  sharpness_v_anvil_scroll:
    blueprint: "enchantment:sharpness"
    max_level: 5
    station: ANVIL                            # Anvil-only scroll
    name: "<gradient:#FF416C:#FF4B2B><bold>Anvil Scroll of Sharpness V</bold></gradient>"
    permanent: false
    uses: 1
    lore:
      - "<gray>Applies Sharpness up to Level V in an Anvil.</gray>"
      - "<gray>Remaining Uses:</gray> <yellow>{uses}</yellow>"

  silk_touch_table_tome:
    blueprint: "enchant_table:silk_touch"
    station: ENCHANT_TABLE                    # Enchanting Table-only tome
    name: "<aqua><bold>Arcane Silk Touch Tome</bold></aqua>"
    permanent: true
```

!!! tip "Automatic Level Badges on Map Blueprints"
    When `items.images-on-maps: true` is enabled, enchantment blueprints automatically render a Roman numeral level badge (`IV`, `V`, `VII`, or `∞` for uncapped). Customize shapes and colors on Extended Edition via `map.level_badge:` (see [Frames, Badges & Level Badges](../extended/frames-and-stamps.md)).

---

## Configuration Reference (`config.yml`)

```yaml
# ==============================================================================
# CraftingBlueprints - Enchanting & Anvil Configuration
# ==============================================================================

stations:
  anvil:
    enabled: true
    enforce-level-caps: true
    # Policy when an Anvil combination exceeds the player's cap: BLOCK | CLAMP_LEVEL
    level-cap-mode: "BLOCK"
    # Respect custom Anvil maximumRepairCost instead of the vanilla 40 cap
    respect-custom-max-repair-cost: true

  enchant-table:
    enabled: true
    enforce-level-caps: true
    # Policy when rolled enchantments are locked or over-cap: CANCEL | STRIP_LOCKED | CLAMP_LEVEL
    mode: "CANCEL"
    # Fallback in CLAMP_LEVEL when no unlocked or freely allowed level exists: CANCEL | STRIP_LOCKED
    clamp-unowned-fallback: "CANCEL"
    # Visually clamp hinted offer levels in PrepareItemEnchantEvent when mode is CLAMP_LEVEL
    clamp-prepare-offers: true
    # Warn the player in advance when a hinted enchantment offer is locked or over-cap
    warn-on-prepare: true
    # Cooldown in milliseconds between repeated prepare warnings per player
    prepare-warn-cooldown-ms: 3000
    # Notify the player naming missing, stripped, or clamped blueprints
    send-fail-message: true

restrictions:
  restricted-items:
    # Universal enchantment gating (applies to both Anvils and Enchanting Tables)
    - "enchantment:sharpness@4+"    # Levels 1-3 free; Sharpness IV+ requires a blueprint
    - "enchantment:protection@4+"   # Levels 1-3 free; Protection IV+ requires a blueprint
    - "enchantment:mending"         # All levels restricted

    # Station-isolated Anvil gating (never restricts Enchanting Tables)
    - "anvil:unbreaking@3"

    # Station-isolated Enchanting Table gating (never restricts Anvils)
    - "enchant_table:silk_touch"
    - "enchant_table:.*@4+"         # Any Level IV+ roll at Enchanting Tables requires a blueprint
```

---

## Diagnostics & Edge Cases

### Diagnostic Commands & Reports

* **`/cb cani <target>`**: Inspect enchantment restrictions and player access using canonical prefixes:
  ```text
  /cb cani enchantment:sharpness@5
  /cb cani anvil:unbreaking@3
  /cb cani enchant_table:silk_touch
  ```
* **`/cb status`**: Confirm `stations.anvil`, `stations.enchant-table`, and active world filters.
* **`/cb validate`**: Dry-run YAML validation for enchantment blueprints and level-cap syntax.
* **`exports/`**: Inspect `plugins/CraftingBlueprints/exports/registered_blueprints.txt` and `system_summary.txt` to verify effective enchantment level caps and station scopes.

### Common Edge Cases & Troubleshooting

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **Enchant cancelled at table; 0 XP lost** | Roll included a locked or over-cap enchantment while `stations.enchant-table.mode` is `CANCEL`. | Expected behavior, or change `stations.enchant-table.mode` to `CLAMP_LEVEL` or `STRIP_LOCKED`. |
| **Sharpness IV/V clamped to III with 0 blueprints** | Threshold rule `enchantment:sharpness@4+` leaves levels 1–3 freely allowed, so `CLAMP_LEVEL` clamps to III with 0 uses deducted. | Expected behavior. Unlock `sharpness@4` or `sharpness@5` to apply higher levels. |
| **"Too Expensive!" in Anvil** | Repair cost reached `maximumRepairCost` (vanilla default: 40). | Custom anvil plugins raising `maximumRepairCost` are honored when `stations.anvil.respect-custom-max-repair-cost: true`. |
| **Uses not deducted on anvil click** | Player lacked XP levels, clicked with an occupied hotbar/offhand/cursor slot, or already held an unlimited grant. | Pre-deduction guards protect finite charges from phantom loss, and unlimited grants always take priority. |
| **Repairing tool consumed 0 uses** | Repairing keeps existing enchantment levels unchanged (`result_level == base_level`). | Differential level gating skips blueprints when no enchantment level increases. |

---

## Next Steps

* [Brewing Stands & Potion Alchemy](brewing-stand.md) — Potion gating, active brew lock, and hopper automation.
* [Locked Previews & Recipe Book Sync](previews-and-recipe-book.md) — Real-time locked previews across Crafting, Smithing, Stonecutter, and Anvil stations.
* [Workstations Interception Matrix](workstations-matrix.md) — Summary across all intercepted workstations.
