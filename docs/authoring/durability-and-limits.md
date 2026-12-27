# Durability, Limits & Expiration

Blueprints support four lifecycle modes—permanent unlocks, finite craft charges, real-time durations, and hybrid combinations—enforced across all workstations.

---

## The Four Durability Modalities

```mermaid
flowchart TD
    Root["<b>Blueprint Lifecycle Modalities</b>"]
    Root --> P["<b>Permanent Blueprint</b><br/>• <code>permanent: true</code><br/>• Infinite crafts (never expires)"]
    Root --> T["<b>Timed Blueprint</b><br/>• <code>time: 7d</code><br/>• Locks at expiration timestamp"]
    Root --> F["<b>Finite Uses Blueprint</b><br/>• <code>uses: 10</code><br/>• Decrements on craft (locks at 0)"]
    Root --> H["<b>Hybrid Blueprint</b><br/>• <code>time: 3d</code> + <code>uses: 5</code><br/>• Locks on first condition reached"]
```

---

### 1. Permanent Blueprints (Lifetime Access)

Permanent blueprints grant an irrevocable, lifetime crafting license once unlocked. This is the traditional progression model for vanilla SMP, SkyBlock island milestones, and permanent skill trees.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  permanent_netherite_axe:
    blueprint: NETHERITE_AXE
    name: "<gradient:#555555:#222222><bold>Master Netherite Battleaxe</bold></gradient>"
    lore:
      - "<gray>Grants permanent knowledge to forge Netherite Axes."
      - "<green>Access: Permanent Unlock</green>"
    permanent: true
    uses: 0
    time: 0
    item:
      material: NETHER_STAR
      glowing: true
```

- **Permanence**: Once unlocked via right-click or `/cb give`, the player retains craft knowledge forever.
- **Recipe Book Sync**: The recipe is permanently unlocked in the player's vanilla recipe book.

---

### 2. Usage-Limited Blueprints (Craft Charges)

Usage-limited blueprints provide a finite number of crafting operations. Each time the player successfully crafts, smelts, brews, or enchants the target item, one charge is deducted from their profile. When all charges are exhausted, the recipe automatically locks.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  diamond_hoe_permit:
    blueprint: DIAMOND_HOE
    name: "<aqua><bold>Agricultural Diamond Hoe Permit</bold></aqua>"
    lore:
      - "<gray>A commercial farming permit issued by the township."
      - "<yellow>Charges: <aqua>{uses} crafts remaining</aqua></yellow>"
    permanent: false
    uses: 5
    time: 0
    item:
      material: PAPER
      custom_model_data: 201
```

#### Shift-Crafting & Multi-Craft Behavior

When a player shift-clicks the output slot of a Crafting Table with materials for multiple items, CraftingBlueprints crafts at most the smaller of their remaining charges and the materials available in the grid:

```
Example Scenario:
  Player has 3 charges remaining for DIAMOND_SWORD.
  Crafting grid contains materials for 10 swords.
  Player shift-clicks output slot:
    -> Exactly 3 swords are crafted.
    -> Player's charges decrease from 3 to 0.
    -> Unused diamonds and sticks remain safely inside the crafting grid.
    -> Recipe locks immediately. No resources are lost or duplicated.
```

!!! important "Anti-Exploit Station Tracking"
    Usage charges are deducted across all production workstations:
    
    - **Crafting Table & 2x2 Player Inventory**: Deducted per crafted output item.
    - **1.21 Crafter Block**: Deducted when the redstone pulse successfully dispatches the finished item.
    - **Furnaces, Blast Furnaces & Smokers**: Deducted upon extraction of the smelted item.
    - **Stonecutters**: Deducted upon selecting and extracting the cut block.
    - **Brewing Stands**: Deducted when the brewing cycle finishes and bottles are extracted.
    - **Anvils**: Deducted when the anvil combination completes and the repaired/named item is taken.

---

### 3. Timed Duration Blueprints (Real-World Timer)

Timed blueprints grant unlimited crafting access for a specified duration starting from the exact moment the blueprint is unlocked.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  speed_alchemy_pass:
    blueprint: SPEED
    name: "<light_purple><bold>Weekly Alchemist License (Speed)</bold></light_purple>"
    lore:
      - "<gray>Allows unrestricted brewing of Speed Potions"
      - "<gray>for 7 days from the moment of activation."
      - ""
      - "<yellow>Duration:</yellow> <white>{time}</white>"
    permanent: false
    time: 7d
    uses: 0
    station: brewing_stand
    item:
      material: PAPER
      glowing: true
```

#### Supported Duration Units

The `time:` parameter (as well as economy `cooldown` and `limit_period` fields) accepts human-readable single or compound duration strings (such as `1d12h` or `1d 12h`), `0`, or raw milliseconds:

| Format | String Example | Milliseconds Equivalent |
| :--- | :--- | :--- |
| **Seconds** | `45s` | `45,000 ms` |
| **Minutes** | `30m` | `1,800,000 ms` |
| **Hours** | `12h` | `43,200,000 ms` |
| **Days** | `7d` | `604,800,000 ms` |
| **Weeks** | `2w` | `1,209,600,000 ms` |
| **Months** | `1mo` | `2,592,000,000 ms` *(30 days)* |
| **Years** | `1y` | `31,536,000,000 ms` *(365 days)* |
| **Compound** | `1d12h` / `2h 30m` | Sum of each unit |
| **None / Raw ms** | `0` / `60000` | No expiration / exact ms |

- **Real-Time Clocks**: Expiration calculates against absolute Unix timestamps. If a player logs off, the timer continues to elapse in real time.
- **Offline Expiration Cleanup**: If a player's timer expires while offline, the blueprint is safely purged upon their next join, and recipe book synchronizations are issued immediately.

---

### 4. Hybrid Modality (Uses + Time)

Hybrid blueprints combine both usage limits and a time duration. The blueprint remains active only as long as **both** conditions are satisfied. Whichever condition is exhausted first immediately revokes crafting access.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  titan_sword_weekend_trial:
    blueprint: NETHERITE_SWORD
    name: "<gold><bold>Titan Sword 24-Hour Trial</bold></gold>"
    lore:
      - "<gray>A weekend battle pass granting up to 3 crafts"
      - "<gray>within a strict 24-hour window."
      - ""
      - "<yellow>Charges:</yellow> <aqua>{uses} crafts</aqua>"
      - "<yellow>Time Window:</yellow> <white>{time}</white>"
    permanent: false
    time: 24h
    uses: 3
    item:
      material: BOOK
      custom_model_data: 501
      glowing: true
```

```
Lifecycle Rule:
  Case A: Player crafts 3 swords in 2 hours -> Blueprint expires (uses exhausted).
  Case B: Player crafts 1 sword; 24 hours elapse -> Blueprint expires (time elapsed).
```

---

## Player Inspection Tools

Players can check their active blueprints, remaining craft charges, and expiration timers using built-in commands:

### 1. Blueprint Status Inspection (`/cb info [id]`)
Displays detailed progression information for a specific blueprint:

```text
/cb info netherite_sword_trial
```

```text
------------- [ Blueprint Info ] -------------
Blueprint: Titan Sword 24-Hour Trial (netherite_sword_trial)
Status: Active
Charges Remaining: 2 crafts
Time Remaining: 18h 42m
Target: NETHERITE_SWORD
Station: crafting
-----------------------------------------------
```

### 2. Can-I-Craft Check (`/cb cani <item>`)
Allows players to quickly test whether they have permission and active charges to forge a specific item before placing valuable resources into a workstation:

```text
/cb cani diamond_pickaxe
```

```text
[CraftingBlueprints] Yes! You have active blueprint knowledge to craft DIAMOND_PICKAXE (3 crafts remaining).
```

---

## Expiration Behavior & Lifecycle Sync

When a blueprint expires (whether through charge depletion or timer expiration), CraftingBlueprints executes an atomic three-step lifecycle revocation:

```mermaid
flowchart TD
    Event["<b>Blueprint Expiration Event Triggered</b>"]
    E1["<b>1. Memory Invalidation</b><br/>Marked expired in player cache immediately"]
    E2["<b>2. Async Storage Write</b><br/>Persists updated state to SQLite / MySQL"]
    E3["<b>3. Recipe Book Packet</b><br/>Dispatches client recipe undiscovery packet"]
    E4["<b>4. Notification</b><br/>Plays MiniMessage sound &amp; chat warning"]

    Event --> E1
    E1 --> E2
    E2 --> E3
    E3 --> E4
```

1. **In-Memory Cache & Storage Update**:
    - The blueprint is marked expired in the player's active cache immediately.
    - Storage synchronization persists the updated state asynchronously.
2. **Vanilla Recipe Book Packet Diff**:
    - The server dispatches a recipe removal update to the client.
    - The recipe is visibly locked or removed from the player's vanilla recipe book without requiring a relog.
3. **Player Notification Message**:
    - A configurable MiniMessage notification is dispatched to the player (configured in `lang/en_us.yml` or active locale):
     ```
     <prefix><red>Your blueprint license for <white>Diamond Pickaxe</white> has expired!</red>
     ```

!!! tip "Stacking Blueprints & Renewals"
    If a player already possesses an active usage-limited blueprint and unlocks an additional identical blueprint item, CraftingBlueprints automatically increments their existing charge balance (`uses = current_uses + new_uses`) rather than overwriting or discarding charges.

---

## Preventive Lifecycle Notifications & Safe Redemption (`config.yml`)

Players can be warned automatically before a finite-use blueprint runs out or before a timed blueprint expires, and protected from accidental right-click redemption:

```yaml
# Preventive lifecycle alerts for finite-use and temporal blueprints
notifications:
  enabled: true
  # Delivery channel: "ACTIONBAR", "CHAT", or "BOTH"
  channel: "ACTIONBAR"
  # Warn when remaining uses reach this count or fewer (0 = disabled)
  low-uses-threshold: 1
  # Warn once when an active timed blueprint has this many minutes or fewer remaining (0 = disabled)
  expiring-soon-minutes: 10

# Accidental redemption protection and global default unlock effects
redeem:
  # Require holding Sneak (Shift) while right-clicking a blueprint to redeem it.
  # Individual blueprints or templates can override via 'require_sneak: true/false'.
  require-sneak: false
  # Optional global fallback unlock effects when a blueprint does not declare 'unlock_effects:'
  default-unlock-effects: {}
```

* **Low-Uses Alert**: Triggers immediately after a craft deducts charges when `0 < remainingUses <= low-uses-threshold`.
* **Expiring-Soon Alert**: Checks active online players periodically and sends a single non-spammy warning per blueprint expiration window once remaining time drops to `<= expiring-soon-minutes`.
* **Ownership & Purchase Limits**: Global item ownership (`items.ownership.enabled` in `config.yml`) defaults to `false`. For economy purchase quotas (`economy.buy.max_purchases`, `cooldown`, `limit_period`, `limit_group`), players with `craftingblueprints.buy.limits.bypass` bypass limits and cooldowns, and administrators can clear recorded player quotas with `/cb economy reset-limits`.

---

## Related Guides

* [Tutorial: RPG Magic Forge Scrolls](../operations/tutorials/rpg-scrolls.md) — Step-by-step guide to creating 3-use scrolls with particle feedback.
* [Crafting Table & Shift-Craft Limits](../mechanics/crafting-table.md) — How shift-clicking respects finite uses.
* [Reusable Templates (Mixins)](reusable-templates.md) — Reuse durability rules across blueprints.
