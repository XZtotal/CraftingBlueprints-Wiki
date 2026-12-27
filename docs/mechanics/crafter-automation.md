# 1.21 Crafter Block Automation

Minecraft 1.21 introduced the **Crafter** (`Material.CRAFTER`), a redstone-powered automated crafting table. When triggered by a redstone pulse, the Crafter evaluates its 3×3 grid, crafts the matching recipe, and ejects the output without a player clicking an inventory slot.

Because Crafters execute autonomously without a player session, CraftingBlueprints intercepts redstone crafting pulses to protect restricted recipes, prevent blueprint duplication, and optionally inherit unlimited unlocks from land-claim owners.

---

## Interception Architecture

When a Crafter receives a redstone pulse on Minecraft 1.21+, CraftingBlueprints evaluates the craft in order:

```mermaid
flowchart TD
    Pulse["<b>1. Redstone Pulse</b><br/>Crafter attempts craft cycle"]
    AntiDup{"Input or Output contains<br/>Blueprint or Preview?"}
    AlwaysBlock["<b>ALWAYS DENY</b><br/>Unconditional anti-duplication guard"]
    World{"World enabled by<br/>worlds: filter?"}
    Allow["<b>Allow Craft</b><br/>Vanilla craft &amp; dispense"]
    Restricted{"Restricted Recipe?"}
    Config{"stations.crafter.<br/>block-restricted?"}
    Claim{"Default-Unlocked or<br/>Claim Owner Unlimited?"}
    Block["<b>DENY CRAFT</b><br/>Cancel pulse &amp; play fail-effect"]

    Pulse --> AntiDup
    AntiDup -->|Yes| AlwaysBlock
    AntiDup -->|No| World
    World -->|No| Allow
    World -->|Yes| Restricted
    Restricted -->|No| Allow
    Restricted -->|Yes| Config
    Config -->|false| Allow
    Config -->|"true (Default)"| Claim
    Claim -->|Yes| Allow
    Claim -->|No| Block
```

### Multi-Version Compatibility

The Crafter block and its server event exist only on **Minecraft 1.21+**. On Minecraft 1.18.2 – 1.20.4, CraftingBlueprints automatically disables Crafter hooks with zero startup errors or runtime overhead.

### World Filtering

Recipe gating on Crafters respects the `worlds:` filter (`mode: BLACKLIST | WHITELIST` and `list:`) in `config.yml`. In worlds excluded from enforcement, restricted recipes craft normally—except for the unconditional anti-duplication guard below.

---

## Anti-Exploit & Claim Inheritance Policies

### 1. Unconditional Anti-Duplication Guard

A Crafter is **always blocked** if its result or **any input slot** contains a physical blueprint item or a protected locked preview item.

* This safeguard runs unconditionally—**even when `stations.crafter.block-restricted: false`** or when the Crafter is placed in a world disabled by `worlds:`.

### 2. Default Recipe Gating

* **Unrestricted Recipes (Allowed)**: Recipes not matching `restrictions.restricted-items` (or listed in `restrictions.exempt-items`) craft at full vanilla speed.
* **Default-Unlocked Recipes (Allowed)**: Recipes granted to all players via default unlocks can be crafted automatically.
* **Restricted Recipes (Blocked by Default)**: When `stations.crafter.block-restricted: true`, restricted recipes (such as `craft:netherite_chestplate` or `craft:beacon`) are cancelled unless authorized by Claim Owner Inheritance. All ingredients remain safely inside the Crafter.

### 3. Claim Owner Inheritance

When `integrations.claims.claim-station-automation: true`, Crafter blocks located inside a supported claim or island (**WorldGuard, GriefPrevention, Lands, SuperiorSkyblock2, BentoBox**) can automatically craft restricted recipes if **any covering claim owner** holds an **unlimited** blueprint for that recipe:

* **Allowed Sources**:
  * **Permanent** personal blueprint.
  * Active **timed** personal blueprint.
  * **Permission-group** blueprint (`craftingblueprints.group.<id>`).
* **Strictly Prohibited**:
  * **Finite-use blueprints (`uses > 0`) never authorize Crafters.** Even if a claim owner holds a use-limited scroll, automated redstone pulses cannot drain finite charges while players are away.

### 4. Audio & Visual Feedback (`fail-effect`)

When a Crafter attempt is blocked and `stations.crafter.fail-effect: true`:

* Plays a dispenser fail sound (`Sound.BLOCK_DISPENSER_FAIL`) at the Crafter location.
* Spawns smoke particles (`Particle.SMOKE`) at the center of the Crafter block.
* Leaves all ingredients intact inside the Crafter inventory.

---

## Configuration Schema (`config.yml`)

Crafter settings live under `stations.crafter:` in `config.yml`:

```yaml
# ==============================================================================
# CraftingBlueprints - Automated Crafter Interception (Minecraft 1.21+)
# ==============================================================================

stations:
  crafter:
    # If true, Crafter blocks cannot craft restricted recipes unless authorized
    # via default unlocks or Claim Owner Inheritance (unlimited blueprints only).
    # (Default: true)
    block-restricted: true

    # If true, plays a dispenser fail click and emits smoke particles at the
    # Crafter block when a craft attempt is blocked.
    # (Default: true)
    fail-effect: true

integrations:
  claims:
    enabled: true
    # Allow Crafters (and hopper-fed furnaces/brewing stands) inside claims/islands
    # to inherit unlimited personal or permission-group unlocks from claim owners.
    claim-station-automation: true
    max-owners-per-claim: 10
    providers:
      worldguard: true
      griefprevention: true
      lands: true
      superiorskyblock2: true
      bentobox: true
```

---

## Diagnostics & Edge Cases

### Diagnostic Commands & Reports

* **`/cb cani craft:<item>`**: Verify whether a recipe is restricted and therefore gated in Crafters:
  ```text
  /cb cani craft:diamond_pickaxe
  ```
* **`/cb status`**: Confirm `stations.crafter` status, active claim providers, and loaded world filters.
* **`/cb validate`**: Validate YAML configuration and blueprint definitions before reloading.
* **`exports/`**: Inspect `plugins/CraftingBlueprints/exports/system_summary.txt` and `groups_recipes.txt` to confirm which recipes are covered by permission groups or restrictions.

### Common Edge Cases & Troubleshooting

| Symptom | Cause | Solution |
| :--- | :--- | :--- |
| **Crafter clicks and smokes on every pulse** | A redstone clock is pulsing a Crafter loaded with ingredients for a restricted recipe without claim authorization. | Unlock an unlimited personal or group blueprint for a claim owner (with `claim-station-automation: true`), or craft manually. |
| **Crafter still blocked even though claim owner has a blueprint** | The claim owner only holds a **finite-use** (`uses > 0`) blueprint, or `integrations.claims.claim-station-automation` is `false`. | Finite-use blueprints never automate. Grant an unlimited blueprint or verify claim integration settings in `config.yml`. |
| **Crafter crafts restricted items freely** | `stations.crafter.block-restricted` is `false`, or the world is excluded by `worlds:`. | Set `stations.crafter.block-restricted: true`, verify `worlds:`, and run `/cb reload config`. |
| **Crafter refuses to craft even with `block-restricted: false`** | An input slot or the result contains a physical blueprint or protected preview item. | Expected behavior from the unconditional anti-duplication guard. |
| **Repeated fail sounds on fast redstone clocks** | `stations.crafter.fail-effect` is enabled on a high-frequency clock. | Set `stations.crafter.fail-effect: false` in `config.yml` and run `/cb reload config`. |

---

## Next Steps

* [Smelting Stations & Hopper Tracking](smelting-and-furnaces.md) — How furnaces, hoppers, and claims control automated smelting.
* [Workstations Interception Matrix](workstations-matrix.md) — Full overview of all intercepted workstations and bypass permissions.
* [Claim Stations & Team Sharing](../operations/integrations-claims-parties.md) — Detailed setup for claim automation and party sharing.
