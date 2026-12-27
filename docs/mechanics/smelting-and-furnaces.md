# Smelting Stations & Hopper Tracking

CraftingBlueprints intercepts all four Minecraft heat-refining workstations—**Furnaces**, **Blast Furnaces**, **Smokers**, and **Campfires**—using persistent tile entity ownership tracking, hopper provenance checks, claim owner inheritance, and result-slot extraction guards.

---

## Supported Smelting Stations

| Station Type | Block Material | Primary Purpose | Canonical Prefix |
| :--- | :--- | :--- | :--- |
| **Standard Furnace** | `FURNACE` | General-purpose smelting of blocks, foods, and ores | `furnace:` / `smelt:` |
| **Blast Furnace** | `BLAST_FURNACE` | High-speed ore and metal smelting (2× speed) | `blast_furnace:` / `smelt:` |
| **Smoker** | `SMOKER` | High-speed food and meat cooking (2× speed) | `smoker:` / `smelt:` |
| **Campfire** | `CAMPFIRE`, `SOUL_CAMPFIRE` | Fuel-free outdoor roasting (up to 4 items simultaneously) | `campfire:` / `smelt:` |

Smelting interception respects the global `worlds:` filter (`mode` / `list`) in `config.yml`. Players with `craftingblueprints.smelt.bypass` (or `craftingblueprints.bypass`, or OP when `permissions.op-bypass: true`) bypass smelting restrictions.

---

## Station-Specific Gating

Restrict smelting across all heat stations with `smelt:` or bind recipes to a specific station using its canonical prefix:

```yaml
restrictions:
  restricted-items:
    # 1. Global smelting restriction (applies across smelting stations)
    - "smelt:ancient_debris"
    - "smelt:raw_iron"

    # 2. Blast Furnace only
    - "blast_furnace:netherite_scrap"
    - "blast_furnace:nexo:mythril_ingot"

    # 3. Smoker only
    - "smoker:cooked_beef"
    - "smoker:cooked_porkchop"

    # 4. Campfire only (covers both regular and soul campfires)
    - "campfire:cooked_salmon"
```

### Station Binding in YAML Blueprints

Specify `station:` on a blueprint in `blueprints/` to scope its unlock to a single smelting station:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  mythril_refining:
    blueprint: "nexo:mythril_ingot"
    station: BLAST_FURNACE    # Allowed smelting values: FURNACE, BLAST_FURNACE, SMOKER, CAMPFIRE, ANY
    name: "<gradient:#00D2FF:#3A7BD5><bold>Mythril Smelting Knowledge</bold></gradient>"
    permanent: true
    item:
      material: PAPER
      glowing: true
    lore:
      - "<gray>Station:</gray> <aqua>Blast Furnace Only</aqua>"
      - "<gray>Unlocks refining of raw mythril into pure ingots.</gray>"
```

!!! note "Cross-Station Isolation"
    When a blueprint specifies a dedicated station (such as `station: BLAST_FURNACE`), its unlock key is namespaced to `blast_furnace:<item>` and only authorizes smelting inside a Blast Furnace. Blueprints with `station: ANY` apply across matching stations.

---

## Persistent Tile Ownership & Hopper Tracking

Because Furnaces, Blast Furnaces, Smokers, and Campfires continue cooking after a player closes the UI, CraftingBlueprints stores ownership metadata directly on tile entities using Minecraft's `PersistentDataContainer` (PDC):

```mermaid
flowchart TD
    Action["<b>Furnace / Campfire Input</b>"]
    Manual["<b>Manual GUI Edit or Campfire Click</b><br/>Sets <code>cb_owner</code><br/>Clears <code>cb_automated</code> &amp; <code>hopper_owner</code>"]
    Hopper["<b>Hopper / Minecart Feed</b><br/>Sets <code>cb_automated</code><br/>Copies <code>hopper_owner</code> (or clears if unowned/minecart)"]
    Smelt["<b>Smelt Completes</b>"]
    EvalMan["<b>Manual Check</b><br/>Owner personal / group / default / team-shared<br/>(Finite uses allowed if online)"]
    EvalAuto["<b>Automated Check</b><br/>Tracked <code>hopper_owner</code> OR Claim Owner<br/>(Unlimited personal or permission-group ONLY)"]
    Allow["<b>Complete Smelt</b>"]
    Block["<b>Pause at 100%</b><br/>Preserve ore &amp; fuel; play fail-effect"]

    Action --> Manual --> Smelt
    Action --> Hopper --> Smelt
    Smelt --> EvalMan
    Smelt --> EvalAuto
    EvalMan -->|Authorized| Allow
    EvalMan -->|Denied| Block
    EvalAuto -->|Authorized| Allow
    EvalAuto -->|Denied| Block
```

### Manual Ownership (`cb_owner`)

1. **Block Placement**: Placing a Furnace, Blast Furnace, Smoker, or Campfire stamps `cb_owner` with the placing player's UUID.
2. **Manual Interaction**: Editing a furnace GUI manually (placing or shift-clicking raw materials or fuel) or clicking a Campfire to place food updates `cb_owner` to the interacting player and **clears `cb_automated` and `hopper_owner`**.
3. **Result Slot Extraction Guard**: Extracting an item from the furnace result slot (slot 2) checks **personal**, **permission-group**, **default-unlocked**, or **team-shared** access before allowing the player to take restricted outputs.

### Automated Smelting & Hopper Tracking (`stations.smelting.track-hoppers: true`)

1. **Hopper Placement Tagging**: Placing a Hopper stamps `craftingblueprints:hopper_owner` on the hopper tile entity with the placing player's UUID.
2. **Hopper Feeding**: When a hopper transfers items into a furnace, blast furnace, or smoker, the furnace is marked automated (`cb_automated`) and copies the hopper's `hopper_owner`.
3. **Unowned Hoppers & Hopper Minecarts**: If an unowned hopper or a **Hopper Minecart** feeds a furnace, `hopper_owner` is **cleared** while the furnace remains marked automated (`cb_automated`).
4. **Automated Authorization**: An automated smelt succeeds if **either**:
    * The tracked `hopper_owner` holds an **unlimited** personal (permanent or active timed) or **permission-group** blueprint, **or**
    * Any covering **claim owner** (when `integrations.claims.claim-station-automation: true` across WorldGuard, GriefPrevention, Lands, SuperiorSkyblock2, BentoBox) holds an **unlimited** personal or **permission-group** blueprint.
5. **No Finite-Use Automation**: Blueprints with finite uses (`uses > 0`) **cannot** be used by automated hoppers, minecarts, or unattended claim stations. Finite-use recipes must be smelted manually.
6. **Blocked Smelt Behavior & `fail-effect`**: When a smelt is blocked, cooking pauses at 100% without destroying raw inputs or fuel. When `stations.smelting.fail-effect: true`, the station emits smoke particles and a failure sound.

---

## Configuration Schema (`config.yml`)

```yaml
# ==============================================================================
# CraftingBlueprints - Smelting Stations Configuration
# ==============================================================================

stations:
  smelting:
    # Enable smelting interception and blueprint verification
    enabled: true

    # Individual station enforcement
    restrict-furnace: true
    restrict-blast-furnace: true
    restrict-smoker: true
    restrict-campfire: true

    # Track player ownership of hoppers feeding into furnaces
    track-hoppers: true

    # Play failure sound and smoke particles when smelting is blocked
    fail-effect: true
```

---

## Diagnostics & Edge Cases

### Diagnostic Commands & Reports

* **`/cb cani smelt:<item>`** or station-specific prefixes:
  ```text
  /cb cani smelt:ancient_debris
  /cb cani blast_furnace:netherite_scrap
  /cb cani smoker:cooked_beef
  /cb cani campfire:cooked_salmon
  ```
* **`/cb status`**: Confirm `stations.smelting` toggles, claim automation status, and world filter mode.
* **`/cb validate`**: Validate smelting blueprints and YAML restrictions before reloading.
* **`exports/`**: Inspect `plugins/CraftingBlueprints/exports/minecraft_recipes.txt` and `system_summary.txt` to verify smelting recipe names and active restrictions.

### Common Edge Cases & Troubleshooting

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **Furnace stuck at 100% with smoke** | The tracked owner (or hopper/claim owner for automated furnaces) lacks an eligible blueprint. | Unlock the required blueprint, or have an authorized player interact with the furnace GUI to take manual ownership. |
| **Hopper-fed furnace blocked even though owner has a scroll** | The owner only holds a **finite-use** (`uses > 0`) blueprint, or the hopper was placed by another player / fed by a Hopper Minecart outside an authorized claim. | Finite-use blueprints cannot be automated. Re-place the hopper with an account holding an unlimited unlock, enable claim automation, or load the furnace manually. |
| **Cannot extract finished item from result slot** | Result-slot extraction guard detected the clicking player lacks personal, group, default, or team-shared access. | Unlock the blueprint or enable team sharing with an authorized teammate. |
| **Campfire cooking blocked** | The food item matches a `campfire:` or `smelt:` restriction rule. | Unlock the corresponding blueprint or adjust `restrictions.restricted-items`. |

---

## Next Steps

* [Stonecutter Recipe Gating](stonecutter.md) — Slicing stone variants with locked previews and shift-click guards.
* [1.21 Crafter Block Automation](crafter-automation.md) — Automated redstone Crafter policies and claim owner inheritance.
* [Workstations Interception Matrix](workstations-matrix.md) — Full overview of all intercepted workstations.
