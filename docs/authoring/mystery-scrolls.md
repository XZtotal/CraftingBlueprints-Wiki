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

## Weighted Pool Probabilities

Each reward in `pool:` has an integer `weight`. The chance of rolling an entry is `entry_weight / total_pool_weight`:

```text
Weighted Pool Example:
  diamond_pickaxe_permit:   weight: 60  ->  60 / 100 = 60.0%
  diamond_chestplate:       weight: 25  ->  25 / 100 = 25.0%
  speed_alchemy_pass:       weight: 12  ->  12 / 100 = 12.0%
  netherite_chestplate:     weight:  3  ->   3 / 100 =  3.0%
  Total Weight:                    100               100.0%
```

Weights do not need to add up to 100—any positive integers work and are normalized automatically.

---

## Referenced vs. Inline Pool Rewards

Just like packages, mystery scroll reward pools support both referenced IDs and inline blueprint definitions (with optional `templates: [...]` lists):

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
mysteries:
  example_mixed_mystery:
    name: "<yellow><bold>Mixed Reward Mystery</bold></yellow>"
    economy:
      buy:
        enabled: true
      sell:
        enabled: false
    shop:
      category: "mysteries"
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
        station: crafting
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
* **Physical Purchase Ownership Exemption**: Unlike single blueprints and packages, Mystery Scrolls are exempt from the non-Mystery ownership physical-purchase block—players can still purchase physical Mystery Scrolls even when `ownership: true` or `economy.buy.bind_owner: true` is configured (with `bind_owner: true` stamping the buyer as the item's owner upon delivery).
* **Developer Event Hook**: Rolling a Mystery Scroll fires `BlueprintMysteryRollEvent` on the Bukkit event bus, allowing third-party plugins to inspect or react to rolled rewards. See the [Developer API Guide](../operations/developer-api.md).

!!! tip "Customizing Mystery Map Emblems (Extended)"
    On CraftingBlueprints Extended, mystery maps support custom pixel-art arcane emblems (`arcane`, `hex`, `starburst`, `clean`), custom center PNGs, glowing outlines, header tabs, and free text layers via `map.mystery:` and `map.header:`. See [Extended Typography & Custom Layers](../extended/typography-and-contours.md).

---

## Right-Click Redemption Flow

```mermaid
flowchart TD
    Hold["<b>1. Player Holds Scroll</b><br/>Valid mystery scroll in main hand"]
    Click["<b>2. Right-Click</b><br/>Consumes 1 scroll &amp; cancels block placement"]
    Roll["<b>3. Weighted Roll</b><br/>Selects reward honoring duplicate_policy"]
    Unlock["<b>4. Reward Unlock</b><br/>Saves to profile, syncs recipe book, plays effects"]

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
| `{pool_size}` | Total count of reward options in the pool. | `4` |
| `{rarity}` | Formatted MiniMessage rarity display from `rarities:`. | `<gradient:#00F5FF:#FF4DFF>Mythic</gradient>` |
| `{rarity_id}` | Canonical uppercase rarity identifier. | `MYTHIC` |
| `{price}` | Purchase price. | `15000.00` |
| `{sell_price}` | Sell value. | `3750.00` |
| `{owner}` / `{ownership}` | Bound owner username (or unassigned label) and ownership status; supports `{?has_owner}` / `{?!has_owner}` line prefixes. | `Steve` |

---

## Administrative Commands

### Giving Mystery Scrolls
To give a mystery scroll to a player via console, quest reward script, or crate engine (requires `craftingblueprints.admin.give`):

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
