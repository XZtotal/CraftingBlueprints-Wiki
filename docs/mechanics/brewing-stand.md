# Brewing Stands & Potion Alchemy

Potion brewing in Minecraft runs as a 20-second tile-entity cycle that transforms up to three bottles at once. CraftingBlueprints intercepts brewing stands with persistent tile ownership tracking, hopper provenance checks, an active brew lock, offline-owner handling, and clean ingredient refunds.

---

## Interception Architecture

When `stations.brewing.enabled: true`, brewing completion evaluates the resulting potions before bottles convert:

```mermaid
flowchart TD
    Ing["<b>1. Ingredient Loaded</b><br/>Manual GUI sets <code>cb_owner</code><br/>Hopper/Minecart sets <code>cb_automated</code>"]
    Cycle["<b>2. 20s Brew Cycle</b><br/>Active Brew Lock blocks third-party edits"]
    Event["<b>3. Brew Completes</b>"]
    Check{"Restricted Potion?"}
    Allow["<b>Allow Brew</b><br/>Unrestricted potions never blocked"]
    Mode{"Automated<br/>(<code>cb_automated</code>)?"}
    AutoAuth{"<code>hopper_owner</code> OR Claim Owner<br/>has Unlimited / Group Unlock?"}
    ManAuth{"Owner has Blueprint<br/>(respects <code>require-owner-online</code>)?"}
    Convert["<b>Convert Bottles</b><br/>Deduct uses per restricted bottle"]
    Cancel["<b>CANCEL BREW</b><br/>Refund ingredient; play fail-effect"]

    Ing --> Cycle --> Event --> Check
    Check -->|No| Allow
    Check -->|Yes| Mode
    Mode -->|Yes| AutoAuth
    Mode -->|No| ManAuth
    AutoAuth -->|Yes| Convert
    AutoAuth -->|No| Cancel
    ManAuth -->|Yes| Convert
    ManAuth -->|No| Cancel
```

* **Unrestricted Potions Are Never Blocked**: Potions not matching `restrictions.restricted-items` (or matching `restrictions.exempt-items`) always brew normally, **even on unowned brewing stands** (such as naturally generated stands in witch huts or villages).
* **Multi-Bottle Accounting**: Up to three bottles brew at once. Finite blueprint uses are deducted according to the number of restricted bottles produced.
* **Bypass Permission**: Players with `craftingblueprints.brew.bypass` (or `craftingblueprints.bypass`, or OP when `permissions.op-bypass: true`) bypass Brewing Stand restrictions.

---

## Persistent Tile Ownership, Hoppers & Offline Owners

Brewing stand ownership is stored directly on the `BREWING_STAND` tile entity via Minecraft's `PersistentDataContainer` (PDC) so ownership persists across chunk unloads and server restarts.

### Manual Brewing

1. **Block Placement**: Placing a Brewing Stand stamps `cb_owner` with the player's UUID.
2. **Manual Ingredient Insertion**: Placing or shift-clicking an ingredient into an idle stand updates `cb_owner` to the interacting player and **clears `cb_automated` and `hopper_owner`**.
3. **Offline Owners (`integrations.team-sharing.require-owner-online`)**:
   * Manual brewing respects `integrations.team-sharing.require-owner-online`.
   * When `require-owner-online: false` (default), offline owners can finish active brews covered by **unlimited personal**, **permission-group**, or **team-shared** blueprints.
   * **Finite-use deductions (`uses > 0`) always require an online, loaded player profile.**

### Automated Brewing (Hopper & Hopper Minecart Fed)

When `stations.brewing.track-hoppers: true`:

1. **Hopper Placement Tagging**: Placing a Hopper stamps `craftingblueprints:hopper_owner` on the hopper tile entity.
2. **Hopper / Minecart Feeding**: When a hopper transfers items into a Brewing Stand, the stand is marked automated (`cb_automated`) and copies the hopper's `hopper_owner`. Unowned hoppers and Hopper Minecarts clear `hopper_owner` while setting `cb_automated`.
3. **Automated Authorization**: Automated brewing succeeds if **either**:
   * The tracked `hopper_owner` holds an **unlimited** personal (permanent or active timed) or **permission-group** blueprint, **or**
   * Any covering **claim owner** (WorldGuard, GriefPrevention, Lands, SuperiorSkyblock2, BentoBox when `integrations.claims.claim-station-automation: true`) holds an **unlimited** personal or **permission-group** blueprint.
4. **No Finite-Use Automation**: Finite-use blueprints (`uses > 0`) **never** authorize automated brewing.

---

## Active Brew Lock & Clean Ingredient Refund

### Active Brew Lock

While a brewing stand is actively brewing (`brewingTime > 0`), third-party inventory modifications and ownership takeovers are rejected until the current 20-second cycle finishes. This prevents another player from hijacking or desyncing an in-progress brew.

### Clean Ingredient Refund & Fail Effect

When a restricted brew is cancelled because the stand lacks authorization:

* **Zero Ingredient Loss**: The top ingredient (for example, Blaze Powder, Ghast Tear, or Glowstone Dust) is cleanly refunded to the top slot or dropped safely at the stand if the slot cannot accept it.
* **Bottles & Fuel Preserved**: All bottom potion bottles remain unchanged, and blaze fuel progress is not voided.
* **Fail Effect (`stations.brewing.fail-effect: true`)**: Spawns smoke particles and plays a fire-extinguish sound at the Brewing Stand when refunding blocked ingredients.

---

## Restriction Syntax (`config.yml`)

Restrict potions using the canonical **`potion:`** category prefix or **`brewing_stand:`** station prefix in `restrictions.restricted-items`:

```yaml
restrictions:
  restricted-items:
    # 1. Potion category prefix (broad families via regex)
    - "potion:strength.*"       # Restricts Strength I, Strength II, Splash & Lingering
    - "potion:speed.*"          # Restricts Speed I and Speed II
    - "potion:invisibility.*"   # Restricts Invisibility variants

    # 2. Specific tiers & station-scoped brewing_stand: prefix
    - "potion:strength_2"       # Restricts Tier II Strength
    - "brewing_stand:turtle_master"
    - "brewing_stand:regeneration_2"
```

---

## Blueprint Declaration (`blueprints/`)

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  strength_alchemist:
    blueprint: "potion:strength_2"
    station: BREWING_STAND
    name: "<gradient:#FF512F:#DD2476><bold>Alchemist Scroll: Strength II</bold></gradient>"
    permanent: false
    uses: 10                   # Allows brewing 10 bottles of Strength II
    item:
      material: POTION
      glowing: true
    lore:
      - "<gray>Station:</gray> <light_purple>Brewing Stand</light_purple>"
      - "<gray>Unlocks distillation of Strength II potions.</gray>"
      - "<gray>Remaining Uses:</gray> <yellow>{uses} bottles</yellow>"
```

---

## Configuration Reference (`config.yml`)

```yaml
# ==============================================================================
# CraftingBlueprints - Brewing Stand Configuration
# ==============================================================================

stations:
  brewing:
    # Enable Brewing Stand potion restriction enforcement
    enabled: true

    # Track player ownership of hoppers feeding into Brewing Stands
    track-hoppers: true

    # Spawn smoke particles and play fire-extinguish sound when a brew is blocked
    fail-effect: true
```

---

## Diagnostics & Edge Cases

### Diagnostic Commands & Reports

* **`/cb cani potion:<type>`** or **`/cb cani brewing_stand:<type>`**: Inspect potion restrictions and player access:
  ```text
  /cb cani potion:strength_2
  /cb cani brewing_stand:turtle_master
  ```
* **`/cb status`**: Confirm `stations.brewing` settings, claim automation status, and team-sharing options.
* **`/cb validate`**: Validate potion blueprints and restriction patterns before reloading.
* **`exports/`**: Inspect `plugins/CraftingBlueprints/exports/registered_blueprints.txt` and `system_summary.txt`.

### Common Edge Cases & Troubleshooting

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **Brew cancels at 20 seconds with smoke & extinguish sound** | The tracked owner (or hopper/claim owner for automated stands) lacks an eligible blueprint. | Unlock the potion blueprint, or load the ingredient manually as an authorized player. |
| **Hopper-fed stand blocked even though owner has a scroll** | Finite-use blueprints (`uses > 0`) cannot be automated, or the hopper was placed by an unauthorized player / fed by a minecart outside an authorized claim. | Use an unlimited personal or permission-group blueprint on the hopper/claim owner, or brew manually. |
| **Cannot click brewing stand while brewing** | Active Brew Lock prevents third-party edits or ownership takeover while `brewingTime > 0`. | Wait for the active 20-second cycle to finish. |
| **Offline owner's finite-use brew cancelled** | Finite-use deductions require an online, loaded profile; only unlimited, group, or team-shared brews complete offline when `require-owner-online: false`. | Remain online while finite-use brews finish, or upgrade to an unlimited unlock. |

---

## Next Steps

* [Locked Previews & Recipe Book Sync](previews-and-recipe-book.md) — Visual result previews and vanilla recipe book synchronization.
* [In-Game Menus, Shop & Catalog](menus-and-catalog.md) — Player `/cb menu`, `/cb shop`, and admin catalog.
* [Workstations Interception Matrix](workstations-matrix.md) — Overview of all intercepted workstations.
