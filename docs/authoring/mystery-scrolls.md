# Arcane Mystery Scrolls & Crate Rolls

Mystery scrolls (`mysteries:`, type `MYSTERY`) are rollable items that grant a random reward (a single blueprint, a blueprint package, or a nested mystery scroll) from a weighted probability pool when right-clicked by a player.

Unlike static packages that unlock fixed items, mystery scrolls introduce excitement, RNG risk-reward loops, and jackpot mechanics. They are designed for dungeon loot chests, trial chambers, world boss drops, seasonal crate keys, and vote rewards.

---

## Declaring a Mystery Scroll (`mysteries:`)

Mystery scrolls are declared under the `mysteries:` section of any blueprint configuration file.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# ==============================================================================
# CraftingBlueprints - Arcane Mystery Scrolls Configuration
# ==============================================================================

mysteries:
  # ----------------------------------------------------------------------------
  # Ancient Bastion Mystery Scroll (Dungeon Tier Loot)
  # ----------------------------------------------------------------------------
  bastion_mystery_scroll:
    name: "<yellow><bold>Ancient Bastion Mystery Scroll</bold></yellow>"
    lore:
      - "<gray>An enchanted, unrevealed schematic sealed by piglin mages."
      - "<gray>Right-click in hand to break the magical seal and roll a reward!"
      - ""
      - "<yellow>Possible Rewards:</yellow> <white>{pool_size} Schematics</white>"
      - "<yellow>Rarity Tier:</yellow> {rarity}"
      - ""
      - "<green>Shop Price:</green> <gold>${price}</gold>"
      - "<dark_gray>Single use. Consumed upon rolling.</dark_gray>"
    price: 15000.0
    sell_price: 3750.0
    rarity: "mythic"
    duplicate_policy: REROLL_UNOWNED
    item:
      material: BOOK
      custom_model_data: 6001
      glowing: true
    extra:
      category: "mystery_scrolls"
    pool:
      # Common Reward (~60% chance)
      - id: diamond_pickaxe_permit
        weight: 60

      # Uncommon Reward (~25% chance)
      - weight: 25
        blueprint: DIAMOND_CHESTPLATE
        name: "<aqua>Diamond Chestplate Schematic</aqua>"
        permanent: true
        uses: 0

      # Rare Reward (~12% chance)
      - id: speed_alchemy_pass
        weight: 12

      # Mythic Jackpot Reward (~3% chance)
      - id: netherite_chestplate_blueprint
        weight: 3
```

---

## Cumulative Distribution Sampling (CDF)

To prevent statistical bias and guarantee high performance even with hundreds of pool entries, CraftingBlueprints evaluates rolls using **Cumulative Distribution Function (CDF) Sampling**:

$$\text{Total Pool Weight } W = \sum_{i=1}^{N} w_i$$

$$\text{Individual Probability } P(i) = \frac{w_i}{W} \times 100\%$$

```
Weighted Pool Distribution:
  Item 1 (diamond_pickaxe_permit):    weight: 60  ->  60 / 100 = 60.0%
  Item 2 (diamond_chestplate):        weight: 25  ->  25 / 100 = 25.0%
  Item 3 (speed_alchemy_pass):        weight: 12  ->  12 / 100 = 12.0%
  Item 4 (netherite_chestplate):      weight: 3   ->   3 / 100 =  3.0%
  ---------------------------------------------------------------------
  Total Pool Weight (W):                     100               100.0%
```

### High-Performance $O(\log N)$ Sampling

Rather than performing slow linear iteration, CraftingBlueprints compiles the weights into a prefix-sum array and uses **binary search**:

```
Prefix Sum Array: [ 60, 85, 97, 100 ]
Random Sample r in [0, 100):
  If r = 72 -> Binary search locates bucket index 1 (DIAMOND_CHESTPLATE).
```

This guarantees $\mathcal{O}(\log N)$ rolling performance, ensuring that even large community crate pools execute in microseconds without impacting server tick rates (TPS).

---

## Referenced vs. Inline Pool Rewards

Just like packages, mystery scroll reward pools support both referenced IDs and inline blueprint definitions:

```yaml
pool:
  # 1. Reference an existing single blueprint ID
  - id: diamond_pickaxe_permit
    weight: 60

  # 2. Reference an existing package bundle ID
  - id: blacksmith_master_pack
    weight: 5

  # 3. Define an inline single blueprint directly inside the pool
  - weight: 25
    blueprint: NETHERITE_SWORD
    name: "<red><bold>Flame-Forged Netherite Blade</bold></red>"
    permanent: false
    uses: 5
    station: CRAFTING_TABLE
```

!!! note "Packages & Nested Scrolls Inside Mystery Rolls"
    If a mystery roll lands on a referenced **package** (such as `blacksmith_master_pack` above), the player unlocks all blueprints bundled within that package simultaneously. Mystery pools can also reference another **mystery scroll** to build multi-tier rarity tables (nested scrolls automatically unwrap up to a safety depth of 8 rolls to prevent infinite loops). Individual pool entries also support optional `extra:` metadata maps, and if a mystery loses all (or strictly more than half) of its pool entries due to older Minecraft version incompatibility, it is cleanly skipped on load.

---

## Duplicate Protection Policies (`duplicate_policy`)

To prevent frustrating duplicate rolls when players open dungeon or crate mystery scrolls, every mystery entry supports a declarative `duplicate_policy`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
mysteries:
  bastion_world_mystery:
    name: "<gold><bold>Bastion Relic Mystery</bold></gold>"
    sell_price: 5000.0
    duplicate_policy: FALLBACK_SELL_PRICE # ALLOW | REROLL_UNOWNED | FALLBACK_SELL_PRICE
    pool:
      - id: netherite_sword_perm
        weight: 20
      - id: netherite_chestplate_perm
        weight: 20
```

| Policy | Behavior When Rolling | When Every Reward Is Already Permanently Owned |
| :--- | :--- | :--- |
| **`ALLOW`** *(Default)* | Standard weighted selection across all entries in the pool. | Rolls normally across the full pool. Best for shop-purchasable mysteries where duplicate arbitrage must be avoided. |
| **`REROLL_UNOWNED`** | Excludes entries the player already owns permanently and samples proportionally among the remaining unowned rewards. | The physical mystery scroll is **not consumed** (safely refunded to the player) with a notice (`warning.mystery.all_owned`). |
| **`FALLBACK_SELL_PRICE`** | Samples proportionally among unowned entries identically to `REROLL_UNOWNED`. | If `sell_price > 0` and Vault economy is active, consumes the scroll and deposits `sell_price` into the player's balance; otherwise safely refunds the physical scroll. |

### Strict Permanent-Only Duplicate Rule

An entry in a mystery pool is treated as a duplicate **if and only if** the redeeming player already owns it **permanently** (`isPermanent == true`) in their **personal** blueprint profile:

* **Timed and Finite-Use Blueprints Are Never Duplicates**: Rolling them extends duration, adds charges, or upgrades to permanent access.
* **Tiered Enchantment Subsumption**: Permanently owning an uncapped enchantment (`sharpness`) or a higher cap (`sharpness@5`) on a matching or universal station counts as already owning lower caps (`sharpness@4`).
* **Top-Level Prerequisite Scope**: Any `requires:` block is evaluated strictly on the Mystery Scroll itself when redeemed or purchased—rolled child rewards' own `requires:` are not enforced during unwrapping.
* **Permission Groups Are Excluded**: Temporary or rank-based group permissions do not block players from earning permanent personal unlocks from mystery scrolls.
* **Packages & Nested Mysteries**: A package entry counts as permanently owned only when **every** blueprint inside it is permanently owned. A nested mystery counts as owned only when no unowned terminal reward remains reachable within max depth.

!!! tip "Customizing Mystery Map Emblems (Extended)"
    On CraftingBlueprints Extended, mystery maps support custom pixel-art arcane emblems (`arcane`, `hex`, `starburst`, `clean`), custom center PNGs, glowing outlines, header tabs, and free text layers via `map.mystery:` and `map.header:`. See [Extended Typography & Custom Layers](../extended/typography-and-contours.md).

---

## Right-Click Redemption & Player UX

When a player acquires an Arcane Mystery Scroll, the rolling workflow is smooth, tactile, and secure:

```mermaid
flowchart TD
    Hold["<b>1. Player Holds Scroll</b><br/>Held in main hand with active mystery scroll PDC"]
    Click["<b>2. Right-Click Trigger</b><br/>Decrements 1 scroll &amp; cancels block placement"]
    Roll["<b>3. CDF Random Sampling</b><br/>Fast binary search in $\mathcal{O}(\log N)$"]
    Unlock["<b>4. Atomic Reward Unlock</b><br/>Saves to player profile, syncs recipe book, plays chime"]

    Hold --> Click
    Click --> Roll
    Roll --> Unlock
```

1. **Anti-Dupe Validation**: CraftingBlueprints verifies that the item in hand carries the persistent NBT identifier `MYSTERY` (`craftingblueprints:blueprint`) and consumes exactly 1 item before triggering the roll.
2. **Audio-Visual Feedback**: Upon redemption, the player hears an experience orb / dragon breath chime, accompanied by magical enchantment particle rings.
3. **Chat Announcement**: The player receives a formatted MiniMessage announcement displaying the exact schematic won.

---

## Dynamic Lore Indicators

Mystery scrolls support special dynamic placeholders in their `lore:` block:

| Placeholder | Description | Example Output |
| :--- | :--- | :--- |
| `{pool_size}` | Total count of reward options in the pool. | `4 Schematics` |
| `{rarity}` | Formatted MiniMessage rarity display from `rarities:`. | `<gradient:#00F5FF:#FF4DFF>Mythic</gradient>` |
| `{rarity_id}` | Canonical uppercase rarity identifier. | `MYTHIC` |
| `{price}` | Vault purchase price. | `15000.00` |
| `{sell_price}` | Vault sell value. | `3750.00` |

---

## Administrative Commands

### Giving Mystery Scrolls
To give a mystery scroll to a player via console, quest reward script, or crate engine:

```text
/cb give <player> <mystery_id> [amount]
```

#### Example:
```text
/cb give Steve bastion_mystery_scroll 2
```

Steve receives two physical `Ancient Bastion Mystery Scroll` items, which stack cleanly up to 64 in his inventory.

!!! tip "World Loot & Dungeon Injection"
    Mystery scrolls can be injected directly into natural dungeon chests, Nether Fortress corridors, and 1.21 Trial Chamber vaults using the World Loot Table engine (`plugins/CraftingBlueprints/loot/loot.yml`).
