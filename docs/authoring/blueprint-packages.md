# Blueprint Packs & Packages

Blueprint packages (`packages:`, type `PACKAGE`) group multiple blueprint unlocks into a single bundled item. When a player right-clicks the package in hand, all contained blueprints are unlocked simultaneously.

!!! note "Flat Unlock Bundle Invariant"
    A package strictly bundles **single blueprint unlocks** (either referenced by `id:` or declared inline). Packages intentionally cannot nest other `packages:` or `mysteries:` because redeeming a package directly teaches every contained recipe rather than granting nested items. To roll between packages or nested scrolls, use [Mystery Scrolls](mystery-scrolls.md).

Packages are ideal for progression milestones, class gear kits (such as a full Netherite Armor Set or Starter Miner Kit), quest milestone rewards, and seasonal donation store bundles.

---

## Declaring a Package (`packages:`)

Packages are authored under a root-level `packages:` block in any blueprint YAML file.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# ==============================================================================
# CraftingBlueprints - Gear Packages Configuration
# ==============================================================================

packages:
  # ----------------------------------------------------------------------------
  # Master Blacksmith Equipment Kit
  # ----------------------------------------------------------------------------
  blacksmith_master_pack:
    name: "<gold><bold>Master Blacksmith Equipment Pack</bold></gold>"
    lore:
      - "<gray>A sealed guild satchel containing the master schematics"
      - "<gray>required to forge complete Netherite equipment."
      - ""
      - "<yellow>Contents:</yellow> <white>{blueprints_count} Schematics</white>"
      - "<yellow>Quality:</yellow> <gold>{tier}</gold>"
      - ""
      - "<green>Shop Price:</green> <gold>${price}</gold>"
      - "<dark_gray>Right-click in hand to break the wax seal and learn all contents.</dark_gray>"
    price: 75000.0
    sell_price: 18750.0
    item:
      material: BOOK
      custom_model_data: 4001
      glowing: true
    extra:
      tier: "LEGENDARY"
      category: "bundles"
    blueprints:
      # Reference existing single blueprint IDs
      - id: netherite_chestplate_blueprint
      - id: netherite_sword_blueprint

      # Declare inline blueprint definitions
      - blueprint: NETHERITE_HELMET
        name: "<gray>Netherite Helmet Schematic</gray>"
        permanent: true
        uses: 0

      - blueprint: NETHERITE_LEGGINGS
        name: "<gray>Netherite Leggings Schematic</gray>"
        permanent: true
        uses: 0

      - blueprint: NETHERITE_BOOTS
        name: "<gray>Netherite Boots Schematic</gray>"
        permanent: true
        uses: 0
```

---

## Referenced vs. Inline Blueprints

Packages provide the flexibility to combine both **referenced blueprints** and **inline definitions** in the same `blueprints:` list:

### Option 1: Referenced Blueprint (`- id: <blueprint_id>`)
You can reference pre-existing single blueprints by their unique identifier:

```yaml
blueprints:
  # Formal map notation
  - id: netherite_chestplate_blueprint
  # Simple string shorthand
  - diamond_pickaxe_permit
```

- **YAML-Time Reusability**: Using `id:` resolves the referenced single blueprint at YAML load time and writes a fresh, self-contained snapshot to the database. Updating the referenced YAML blueprint and running `/cb reload` automatically updates every YAML package that references it without creating fragile cross-item database links.
- **Deduplication**: If a player already unlocked one of the referenced blueprints individually, unlocking the package grants only the remaining missing schematics (or adds usage charges if usage-limited).

### Option 2: Inline Blueprint Definition
You can declare blueprint specifications directly inside the package without creating separate files:

```yaml
blueprints:
  - blueprint: DIAMOND_AXE
    name: "<aqua>Diamond Lumberjack Axe</aqua>"
    permanent: false
    uses: 10
    station: CRAFTING_TABLE
```

- **Encapsulation**: Inline blueprints are exclusive to this package and do not clutter your server's global blueprint catalog.
- **Independent Durability**: Each inline blueprint can have its own independent durability mode, usage count, expiration timer, and workstation constraints.

---

## Two-Tier Property Architecture

Packages feature two distinct tiers of properties:

```mermaid
flowchart TD
    Container["<b>Container-Level Properties</b><br/><code>name</code>, <code>lore</code>, <code>item</code>, <code>price</code>, <code>sell_price</code><br/><i>Governs physical package item held in hand</i>"]
    SubItems["<b>Sub-Item Properties (<code>blueprints:</code>)</b><br/><code>blueprint</code>, <code>permanent</code>, <code>uses</code>, <code>time</code>, <code>station</code><br/><i>Governs crafting knowledge unlocked</i>"]

    Container -->|Right-Click to Redeem| SubItems
```

1. **Container-Level Properties**:
    - `name:`, `lore:`, `item:`, `price:`, `sell_price:`, `rarity:`, `obtain_hint:`, `require_sneak:`, `requires:`, `unlock_effects:`, and `extra:` govern the physical package item when held, redeemed, bought, or traded in shops.
    - **Top-Level Prerequisite Scope**: When a player redeems or buys a package, `requires:` is evaluated **exclusively on the package itself**—individual child entries' own `requires:` blocks are not checked during bundle unlocking. Likewise, `/cb buy` rejects buying a package if the player already permanently owns every included blueprint.
    - Dynamic placeholders `{blueprints_count}`, `{rarity}`, and `{rarity_id}` resolve automatically in lore.
2. **Sub-Item Properties**:
    - Each item in `blueprints:` dictates what crafting access is unlocked upon redemption (including `station:` and enchantment `max_level:` caps).
    - Once opened, the package item is consumed from the player's inventory, and each contained blueprint is registered into their progression profile.

!!! note "Cross-Version Composite Safety"
    When running a multi-version blueprint pack on an older Minecraft server (for example, Paper 1.20.4 loading a pack containing 1.21 Trial items), if a package loses **all** or **strictly more than half** of its declared blueprints due to version-incompatible targets, CraftingBlueprints cleanly skips registering the degraded package rather than exposing an empty or overpriced bundle to players.

---

## The 24-Item Grid Limit

CraftingBlueprints enforces a strict architectural design limit of **$\le 24$ blueprints** per package:

| Slot Range | Blueprint Item Identifiers | Unlocked Knowledge |
| :---: | :--- | :--- |
| **Row 1 (1–6)** | `[BP 1]` `[BP 2]` `[BP 3]` `[BP 4]` `[BP 5]` `[BP 6]` | Primary weapons and tools |
| **Row 2 (7–12)** | `[BP 7]` `[BP 8]` `[BP 9]` `[BP 10]` `[BP 11]` `[BP 12]` | Armor sets and shields |
| **Row 3 (13–18)** | `[BP 13]` `[BP 14]` `[BP 15]` `[BP 16]` `[BP 17]` `[BP 18]` | Alchemical brews and potions |
| **Row 4 (19–24)** | `[BP 19]` `[BP 20]` `[BP 21]` `[BP 22]` `[BP 23]` `[BP 24]` | Masterwork relics and enchants |

### Why the 24-Item Limit Exists:

1. **Inventory GUI Ergonomics**: In interactive inspection menus (`/cb menu` and `/cb item info`), packages render their contents in clean, readable chest slots without requiring messy multi-page pagination for a single bundle.
2. **Extended Map Graphics Precision**: On CraftingBlueprints Extended, packages render an architectural portfolio grid displaying miniature $16\times16$ Minecraft item sprites—fully customizable via `map.package_grid:`, `map.header:`, `map.title:`, and `map.texts:` (see [Extended Typography & Custom Layers](../extended/typography-and-contours.md)). A $6\times4$ grid cleanly fills the central $128\times128$ map canvas while leaving appropriate margins for headers and title plaques.
3. **Overflow Handling**: If a package accidentally contains more than 24 blueprints, the first 23 items are rendered normally, and the 24th slot displays an enameled `+N` overflow badge indicating additional contents.

---

## Administrative Commands & Item Distribution

Administrators can grant package items directly to players or configure them in crate plugins, quest engines, and shops:

### Granting Packages via Command
To grant a package to a player:

```text
/cb give <player> <package_id> [amount]
```

#### Example:
```text
/cb give Steve blacksmith_master_pack 1
```

Steve receives the physical `Master Blacksmith Equipment Pack` item in his inventory.

### Right-Click Redemption Mechanics:

1. **Hand Interaction**: Steve holds the package in his main hand and right-clicks.
2. **Consumption**: The package item is safely decremented by 1 from his inventory stack.
3. **Atomic Unlock**: All bundled blueprints are simultaneously saved to Steve's player progression profile.
4. **Packet Updates**: Recipe book synchronization packets are dispatched for all unlocked items.
5. **Feedback**: Steve hears an anvil chime and sees glowing gold particles celebrating the unlock.
