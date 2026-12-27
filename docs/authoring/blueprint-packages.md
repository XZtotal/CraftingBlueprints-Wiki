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
# yaml-language-server: $schema=./blueprint.schema.json
packages:
  gear_ref_pack:
    blueprints:
      # Formal map notation
      - id: netherite_chestplate_blueprint
      # Simple string shorthand
      - diamond_pickaxe_permit
```

- **YAML-Time Reusability**: Using `id:` resolves the referenced single blueprint at YAML load time and writes a fresh, self-contained snapshot to the database. Updating the referenced YAML blueprint and running `/cb reload` automatically updates every YAML package that references it without creating fragile cross-item database links.
- **Deduplication**: If a player already unlocked one of the referenced blueprints individually, unlocking the package grants only the remaining missing schematics (or adds usage charges if usage-limited).

### Option 2: Inline Blueprint Definition
You can declare blueprint specifications directly inside the package without creating separate files, optionally applying reusable mixins with `templates: [...]`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
packages:
  lumberjack_pack:
    blueprints:
      - blueprint: DIAMOND_AXE
        name: "<aqua>Diamond Lumberjack Axe</aqua>"
        permanent: false
        uses: 10
        station: crafting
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
    - `name:`, `lore:`, `item:`, `price:`, `sell_price:`, `economy:`, `shop:`, `rarity:`, `obtain_hint:`, `require_sneak:`, `ownership:`, `requires:`, `unlock_effects:`, `templates:`, and `extra:` govern the physical package item when held, redeemed, bought, or traded in shops.
    - **Canonical Mappings**: Use mapping objects for `economy: { buy: { ... }, sell: { ... } }` and `shop: { category: "...", hidden: false }`, and always declare `templates:` as a YAML list (`templates: [...]`).
    - **Top-Level Prerequisite & Ownership Scope**: When a player redeems or buys a package, `requires:` is evaluated **exclusively on the package itself**—individual child entries' own `requires:` blocks are not checked during bundle unlocking. Likewise, `/cb buy` rejects direct purchases when the player already permanently owns every included blueprint, and packages with effective `ownership: true` cannot be purchased as physical items (`--item` / `PHYSICAL_ITEM`).
    - Dynamic placeholders `{blueprints_count}`, `{rarity}`, `{rarity_id}`, `{owner}`, and `{?has_owner}` / `{?!has_owner}` resolve automatically in lore.
2. **Sub-Item Properties**:
    - Each item in `blueprints:` dictates what crafting access is unlocked upon redemption (including `station:` and enchantment `max_level:` caps).
    - Once opened, the package item is consumed from the player's inventory, and each contained blueprint is registered into their progression profile.

!!! note "Cross-Version Composite Safety"
    When running a multi-version blueprint pack on an older Minecraft server (for example, Paper 1.20.4 loading a pack containing 1.21 Trial items), if a package loses **all** or **strictly more than half** of its declared blueprints due to version-incompatible targets, CraftingBlueprints cleanly skips registering the degraded package rather than exposing an empty or overpriced bundle to players.

---

## The 24-Item Display Limit

Packages display up to **24 blueprints** cleanly in inspection views and map grids (4 rows of 6 slots):

| Slot Range | Contents |
| :---: | :--- |
| **Slots 1–6** | Row 1 |
| **Slots 7–12** | Row 2 |
| **Slots 13–18** | Row 3 |
| **Slots 19–24** | Row 4 (if a package has > 24 items, slot 24 displays a `+N` overflow badge on maps) |

On CraftingBlueprints Extended, packages render a 6×4 grid of 16×16 item icons—customizable via `map.package_grid:`, `map.header:`, `map.title:`, and `map.texts:` (see [Extended Typography & Custom Layers](../extended/typography-and-contours.md)).

---

## Administrative Commands & Item Distribution

Administrators can grant package items directly to players or configure them in crate plugins, quest engines, and shops:

### Granting Packages via Command
To grant a package to a player (requires `craftingblueprints.admin.give`):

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

---

## Related Guides

* [Mystery Scrolls & Crate Rolls](mystery-scrolls.md) — Weighted random blueprint rolls.
* [Reusable Templates (Mixins)](reusable-templates.md) — Share templates across singles, packages, and mysteries.
* [Declarative YAML Anatomy](blueprint-yaml-anatomy.md) — Prerequisites, economy rules, and shop routing.
