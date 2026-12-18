# Enchanting Tables & Anvil Rules

High-tier enchantments (`Sharpness V`, `Protection IV`, `Mending`, `Silk Touch`)—as well as over-vanilla custom levels (`Sharpness VI`, `Efficiency X`)—represent the peak of player gear progression. In Minecraft, enchantments are acquired through two distinct stations:

1. **Enchanting Tables** (direct arcane enchanting using bookshelves and lapis lazuli).
2. **Anvils** (combining equipment, applying enchanted books, repairing durability, and renaming items).

CraftingBlueprints intercepts both stations with **Tiered Enchantment Level-Cap Blueprints (`enchant@level`)**, **Station-Isolated Prefixes**, **Differential Level Gating**, **`CLAMP_LEVEL` Policies**, and **Pre-Deduction Transaction Guards**.

---

## Tiered Enchantment Level-Cap Blueprints (`enchant@level` / `max_level`)

Instead of locking an entire enchantment all-or-nothing, you can create tiered progression ladders (for example: **Sharpness II → Sharpness IV → Sharpness VI → Uncapped Sharpness**) using either inline `enchant@level` syntax or an explicit `max_level:` integer in YAML:

* **Uncapped Blueprint (`enchantment:sharpness`)**: Allows applying **any** level (`1..∞`), preserving 100% backwards compatibility.
* **Level-Capped Blueprint (`enchantment:sharpness@4` or `max_level: 4`)**: Allows applying that enchantment up to level `<= 4`.
* **Over-Vanilla Support**: `max_level` has **no upper vanilla cap**—levels like `sharpness@6`, `sharpness@10`, or `efficiency@255` work natively alongside custom enchantment plugins.
* **Station Isolation**:
  * `enchant:<name>` / `enchantment:<name>` (or `station: ANY`): Applies universally across **both** Anvils and Enchanting Tables.
  * `anvil:<name>` (or `station: ANVIL`): Scoped **strictly to Anvils**—never leaks to Enchanting Tables.
  * `enchant_table:<name>` (or `station: ENCHANTING_TABLE`): Scoped **strictly to Enchanting Tables**—never leaks to Anvils.

### Cumulative Resolution & Priority Order

When a player applies `(enchantment, level)` at an Anvil or Enchanting Table, any valid grant covering `cap >= level` (or uncapped `∞`) on that station or universal (`ANY`) satisfies the check in strict priority order:

1. **Unlimited Personal, Group, or Default Access** (permanent or active timed): Authorized immediately with **0 finite uses deducted**.
2. **Unlimited Team-Shared Access**: Uses a teammate's permanent or active timed enchantment blueprint matching the station and level cap.
3. **Lowest Sufficient Finite-Use Scroll**: Selects the personal finite-use blueprint with the **lowest sufficient cap** (`cap >= level`), automatically preserving your rarer higher-tier scrolls.

!!! tip "Level Subsumption Across Purchases, Mysteries & Prerequisites"
    Permanently owning an uncapped enchantment (`sharpness`) or a higher cap (`sharpness@5`) on a matching or universal station automatically satisfies and supersedes lower caps (`sharpness@4`) in `/cb buy` repeat-purchase guards, Mystery Scroll `duplicate_policy`, and `requires:` permanent blueprint checks.

---

## Direct Enchanting Tables

When a player places a tool or armor piece into an Enchanting Table with lapis lazuli, the table presents three randomized enchantment offerings (which may also include bonus secondary enchantments).

```mermaid
flowchart TD
    GUI["<b>1. Enchanting Table GUI</b><br/>Player selects offering #3"]
    Check{"Requires<br/>Blueprint?"}
    Vanilla["<b>Enchant Allowed</b><br/>Vanilla EXP &amp; Lapis consumed"]
    BPCheck{"Unlocked Cap<br/>Covers Level?"}
    Apply["<b>Apply Enchant</b><br/>Deduct 1 blueprint use"]
    Policy["<b>Apply Table Policy</b><br/>CANCEL / STRIP_LOCKED / CLAMP_LEVEL"]

    GUI --> Check
    Check -->|No| Vanilla
    Check -->|Yes| BPCheck
    BPCheck -->|Yes| Apply
    BPCheck -->|No| Policy
```

### Configurable Lock Policies (`CANCEL`, `STRIP_LOCKED`, `CLAMP_LEVEL`)

Configure how Enchanting Tables respond to locked or over-cap enchantments under `stations.enchanting-table.mode`:

* **`CANCEL` *(Default)***: If *any* enchantment in the roll is locked or exceeds the player's unlocked level cap (when `cancel-if-locked: true`), the entire enchantment is cleanly cancelled with **0 Experience Levels and 0 Lapis Lazuli consumed**, and `warning.blueprint.enchant_table.locked` notifies the player.
* **`STRIP_LOCKED`**:
  * If **at least one** permitted enchantment remains after removing locked or over-cap enchantments, CraftingBlueprints deducts 1 use per kept restricted blueprint, strips only the locked enchantments from the roll, lets the enchantment succeed with the permitted enchantments, and notifies the player (`warning.blueprint.enchant_table.stripped`).
  * If **all** rolled enchantments would be removed, it falls back cleanly to cancellation with **0 XP and 0 Lapis Lazuli consumed**.
* **`CLAMP_LEVEL`**:
  * For each restricted enchantment whose rolled level exceeds the player's highest unlocked cap `C` (`C >= 1`), automatically lowers that enchantment down to level `C`, deducts 1 use from the resolved grant for level `C`, and notifies the player (`warning.blueprint.enchant_table.clamped`).
  * For restricted enchantments where the player has **no** unlocked tier at all (`C == 0`), follows `stations.enchanting-table.clamp-unowned-fallback` (`CANCEL` by default, or `STRIP_LOCKED` falling back to `CANCEL` if no enchantments remain).
  * When `clamp-prepare-offers: true` (default) and `enforce-level-caps: true`, hinted offer levels shown in the Enchanting Table UI are also visually clamped down to `C` before clicking.
* **Proactive Prepare Warning (`warn-on-prepare: true`)**: When a player places an item into the Enchanting Table and one of the hinted enchantment offers is restricted and locked (or exceeds their cap), CraftingBlueprints sends a throttled, non-intrusive notice (`warning.blueprint.enchant_table.prepare_locked`) *before* they click an offer.

---

## Anvil Combinations

The **Anvil** (`InventoryType.ANVIL`) allows players to combine two items (e.g. merging two damaged pickaxes or applying an enchanted book to a sword), repair items using raw materials, and rename equipment.

### Differential Level Gating ($L_{\text{result}} > L_{\text{first}}$)

In an anvil, the first slot contains the **base item**, and the second slot contains the **sacrifice item** (or enchanted book).

CraftingBlueprints evaluates enchantments **differentially**:

* Let $L_{\text{first}}$ be the level of an enchantment already present on the base item.
* Let $L_{\text{result}}$ be the level of that enchantment on the resulting item.
* **Blueprint Verification Rule**: A blueprint check and use deduction is triggered **if and only if**:

$$L_{\text{result}} > L_{\text{first}}$$

| Scenario | Base Item ($L_{\text{first}}$) | Sacrifice Item | Result Item ($L_{\text{result}}$) | Evaluation ($L_{\text{result}} > L_{\text{first}}$) | Blueprint Gating & Uses |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **A: Upgrading** | Diamond Sword (Sharpness IV) [$L=4$] | Enchanted Book (Sharpness IV) | Diamond Sword (Sharpness V) [$L=5$] | $5 > 4$ (TRUE) | Requires `sharpness@5` (or uncapped `sharpness`). Consumes 1 use. |
| **B: Maintaining** | Diamond Sword (Sharpness IV) [$L=4$] | Enchanted Book (Sharpness III) | Diamond Sword (Sharpness IV) [$L=4$] | $4 > 4$ (FALSE) | NO blueprint required. 0 uses consumed. |
| **C: Combining** | Diamond Sword (Unbreaking II) [$L=2$] | Enchanted Book (Unbreaking III) | Diamond Sword (Unbreaking III) [$L=3$] | $3 > 2$ (TRUE) | Requires `unbreaking@3` (or uncapped `unbreaking`). Consumes 1 use. |

### Anvil Level-Cap Policies (`BLOCK` vs. `CLAMP_LEVEL`)

Configure Anvil cap behavior under `stations.anvil.level-cap-mode`:

* **`BLOCK` *(Default)***: Blocks the Anvil combine and shows the locked preview overlay whenever any newly added or upgraded enchantment exceeds the player's unlocked cap.
* **`CLAMP_LEVEL`**: Lowers over-cap upgraded enchantments in the anvil preview down to the player's highest unlocked cap `C` (`C >= 1`) whenever `C > firstLevel`. If `C == 0` or `C <= firstLevel` (no real upgrade possible), automatically falls back to `BLOCK` so players never waste enchanted books or XP.

### Pure Repairs and Renames Are Never Blocked

* **Repairing**: Combining a damaged Netherite Chestplate with a Netherite Ingot to restore durability does not alter enchantment levels ($L_{\text{result}} = L_{\text{first}}$). Repairs are **never blocked** by the enchantment engine.
* **Renaming**: Renaming an item in the anvil text field does not alter enchantments and is **freely permitted for all players**.

---

## Pre-Deduction Transaction Guards

To prevent "phantom use deduction" (losing a blueprint charge when a player lacks enough XP or inventory space to actually complete an anvil merge), CraftingBlueprints enforces **three pre-deduction transaction guards**:

1. **Experience & Repair-Cost Guard**:
    * Verifies `player.level >= anvilInventory.repairCost`.
    * With `stations.anvil.respect-custom-max-repair-cost: true` (default), compares against `anvilInventory.maximumRepairCost` instead of a hardcoded `40`, ensuring full compatibility with over-level enchantment plugins and custom anvil cost caps.
    * If the player cannot afford the anvil repair cost, **no blueprint uses are deducted**, and the click is safely cancelled.
2. **Creative Mode Awareness**:
    * Players in Creative Mode bypass experience costs natively; the engine validates blueprint access without checking XP levels.
3. **Bottom Inventory Space Guard**:
    * During shift-clicks, the engine verifies that the player's inventory has sufficient space to receive the combined item before executing use deductions.

---

## Blueprint Declaration (`blueprints/`)

Declare tiered or uncapped enchantment blueprints using either inline `@level` syntax or an explicit `max_level:` property (plus optional `station: ANVIL` or `station: ENCHANTING_TABLE`):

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
    uses: 1                                   # Consumed once upon forging
    lore:
      - "<gray>Applies Sharpness up to Level V in an Anvil.</gray>"
      - "<gray>Remaining Uses:</gray> <yellow>{uses}</yellow>"
```

!!! tip "Automatic Level Badges on Map Blueprints"
    When `images-on-maps: true` is enabled, enchantment blueprints automatically display a Roman numeral level badge (`IV`, `V`, `VII` with over-vanilla accent, or `∞` for uncapped). Customize its shape and colors on Extended Edition via `map.level_badge:` (see [Frames, Badges & Level Badges](../extended/frames-and-stamps.md)).

---

## Configuration Reference (`config.yml`)

Configure both Anvil and Enchanting Table policies alongside level-threshold restriction rules in `config.yml`:

```yaml
# ==============================================================================
# CraftingBlueprints - Enchanting & Anvil Configuration
# ==============================================================================

stations:
  # Anvil Enchanting Station
  anvil:
    # Enable Anvil enchantment blueprint verification
    enabled: true

    # Enforce enchantment level caps (enchant@level blueprints, e.g. sharpness@4) in Anvils
    enforce-level-caps: true

    # Policy when an Anvil combination exceeds the player's unlocked level cap: BLOCK | CLAMP_LEVEL
    level-cap-mode: "BLOCK"

    # Respect custom Anvil maximumRepairCost instead of hardcoded 40 (for over-level plugins)
    respect-custom-max-repair-cost: true

  # Enchantment Table Station
  enchanting-table:
    # Enable Enchanting Table direct verification
    enabled: true

    # Enforce enchantment level caps (enchant@level blueprints) at Enchanting Tables
    enforce-level-caps: true

    # Policy when one or more rolled enchantments are locked or over-cap: CANCEL | STRIP_LOCKED | CLAMP_LEVEL
    mode: "CANCEL"

    # Fallback in CLAMP_LEVEL mode when a rolled enchantment has NO unlocked tier at all: CANCEL | STRIP_LOCKED
    clamp-unowned-fallback: "CANCEL"

    # Visually clamp hinted offer levels in the Enchanting Table GUI when mode is CLAMP_LEVEL
    clamp-prepare-offers: true

    # Warn the player in advance when a hinted enchantment offer is locked or over-cap
    warn-on-prepare: true

    # Cancel the enchantment if the player lacks the required blueprint (used in CANCEL mode)
    cancel-if-locked: true

    # Dispatch an informative notification naming missing, stripped, or clamped blueprints
    send-fail-message: true

restrictions:
  restricted-items:
    # Universal enchantment gating (applies to both Anvils and Enchanting Tables)
    - "enchantment:sharpness@4+"    # Levels 1–3 free; Sharpness IV+ requires a blueprint
    - "enchantment:protection@4+"   # Levels 1–3 free; Protection IV+ requires a blueprint
    - "enchantment:mending"         # All levels restricted

    # Station-isolated Anvil gating (never restricts Enchanting Tables)
    - "anvil:unbreaking@3"

    # Station-isolated Enchanting Table gating (never restricts Anvils)
    - "enchant_table:silk_touch"
    - "enchant_table:.*@4+"         # Any Level IV+ roll at Enchanting Tables requires a blueprint
```

---

## Diagnostics & Edge Cases

### 1. In-Game Permission Inspection (`/cb cani`)

To inspect enchantment restrictions and player access:

```text
/cb cani enchant:sharpness@5
/cb cani anvil:unbreaking@3
/cb cani enchant_table:silk_touch
```

### 2. Common Edge Cases & Troubleshooting

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **Enchant cancelled at table; 0 XP lost** | Offering contained a restricted enchantment that is locked or exceeds your unlocked cap (`mode: CANCEL`). | Expected behavior—or switch `stations.enchanting-table.mode` to `CLAMP_LEVEL` or `STRIP_LOCKED`. |
| **Enchantment was downgraded to Level IV** | `mode: CLAMP_LEVEL` (or `stations.anvil.level-cap-mode: CLAMP_LEVEL`) clamped an over-cap roll down to your highest unlocked tier. | Unlock a higher tier (e.g. `sharpness@5`) or uncapped blueprint (`sharpness`). |
| **"Too Expensive!" in Anvil** | Anvil repair cost reached `maximumRepairCost` (vanilla default: 40). | Vanilla mechanic; custom anvil plugins that raise `maximumRepairCost` are honored automatically when `respect-custom-max-repair-cost: true`. |
| **Uses not deducted on anvil click** | Player did not have enough XP levels (or already had unlimited access covering that level). | Pre-deduction guards protect charges until the player can afford the XP cost, and unlimited grants always take priority over finite-use scrolls. |
| **Repairing tool didn't consume uses** | Tool repair does not increase enchantment levels ($L_{\text{result}} = L_{\text{first}}$). | Differential gating correctly identifies that no new restricted enchantments were added. |

---

## Next Steps

* [Brewing Stands & Potion Alchemy](brewing-stand.md) — Potion gating, active brew lock, and ingredient refunds.
* [Locked Previews & Recipe Book Sync](previews-and-recipe-book.md) — Real-time anvil preview overlays.
* [Workstations Interception Matrix](workstations-matrix.md) — Summary across all 7 production stations.
