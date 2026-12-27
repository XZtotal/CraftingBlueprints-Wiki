# Locked Previews & Recipe Book Sync

CraftingBlueprints provides real-time feedback before a player clicks a locked workstation output via **Locked Output Previews** and keeps Minecraft's green recipe book aligned with unlocked blueprints via **Vanilla Recipe Book Synchronization**.

---

## Locked Output Previews (`ux.prepare-preview`)

When a player arranges ingredients in a **Crafting Table**, **Smithing Table**, **Stonecutter**, or **Anvil**, CraftingBlueprints evaluates their blueprint access in real time before any click occurs.

If the player has not unlocked the recipe or lacks remaining uses, the result slot updates immediately to reflect the locked state:

```mermaid
flowchart TD
    Arr["<b>1. Arrange Ingredients</b><br/>Crafting, Smithing, Stonecutter, or Anvil"]
    Eval["<b>2. Live Evaluation</b><br/>Checks player blueprint access"]
    Check{"Has Blueprint<br/>for Output?"}
    Show["<b>Display Output</b><br/>Vanilla result ready"]
    Ghost["<b>Display Locked Preview</b><br/>Configured ux.prepare-preview.mode"]

    Arr --> Eval --> Check
    Check -->|Yes| Show
    Check -->|No| Ghost
```

### Supported Stations

* **Crafting Table & 2×2 Grid**: Controlled by `ux.prepare-preview.enabled` and `stations.crafting.enabled`.
* **Smithing Table**: Controlled by `ux.prepare-preview.enabled` and `stations.smithing.enabled`.
* **Stonecutter**: Controlled by `stations.stonecutter.prepare-preview` alongside `ux.prepare-preview.enabled` and `ux.prepare-preview.mode`.
* **Anvil**: Controlled by `ux.prepare-preview.enabled` and `stations.anvil.enabled` (note: Anvil `CLAMP_LEVEL` still clamps over-cap outputs even when `ux.prepare-preview.enabled: false`).

### Preview Modes

Configure the visual style under `ux.prepare-preview.mode` in `config.yml`:

| Preview Mode | Visual Result in Output Slot | Recommended Use Case |
| :--- | :--- | :--- |
| **`LOCKED_OVERLAY`** *(default)* | Clones the output item (preserving its icon, enchantments, and custom model data), adds a locked prefix, and appends lore naming the required blueprint. | Survival and RPG servers where players should see the exact output they are trying to unlock. |
| **`CUSTOM_ITEM`** | Replaces the output slot with the custom item configured under `ux.prepare-preview.locked-item` (material, CustomModelData, MiniMessage name and lore). | Servers with custom resource packs using a dedicated lock icon. |
| **`HIDE_RESULT`** | Clears the output slot (`AIR`), matching vanilla behavior for an unavailable recipe. | Hardcore servers where locked recipes stay hidden until unlocked. |

### MiniMessage Tag Placeholders & Localization

The `ux.prepare-preview.locked-item` display name and lore use MiniMessage tag placeholders:

* **`<blueprint_name>`**: Resolves to the display name of the required blueprint.
* **`<blueprint_id>`**: Resolves to the canonical blueprint ID (so players can run `/cb info <blueprint_id>`).

If `name: ""` or `lore: []` is left empty, CraftingBlueprints falls back to the active language file under `lang/` (such as `lang/en_us.yml` or `lang/es_es.yml`, configured by `general.locale`).

---

## Anti-Extraction Security (`LOCKED_PREVIEW`)

Every locked preview item is stamped with an immutable `LOCKED_PREVIEW` marker in `craftingblueprints:blueprint` PDC data:

1. **Click Blocking (`EventPriority.LOWEST`)**: Any click, drag, shift-click, number-key swap, or offhand swap targeting a `LOCKED_PREVIEW` item in a Crafting Table, Smithing Table, Stonecutter, or Anvil is cancelled immediately before item transfer occurs.
2. **Ingredient & Cloning Guard**: Locked preview items can never be used as Crafting Table ingredients, automated in Crafters, or modified in Cartography Tables.
3. **Stray Item Purge**: Any stray `LOCKED_PREVIEW` item detected on a cursor, in an inventory, dropped on the ground, placed into a container or item frame, or dropped on death is immediately cleared.

---

## Vanilla Recipe Book Synchronization (`ux.vanilla-recipe-book`)

Minecraft's client-side recipe book (the green knowledge book inside Crafting Tables and Furnaces) displays discovered recipes. CraftingBlueprints keeps it synchronized with each player's effective blueprint unlocks using **incremental diffs**:

```mermaid
flowchart TD
    Event["<b>Join / Unlock / Expire / Group / World Change</b>"]
    Diff["<b>Compute Incremental Diff</b><br/>Compare gained &amp; lost recipes"]
    Sync["<b>Send Batched Update</b><br/>Sync only changed recipes"]

    Event --> Diff --> Sync
```

### Synchronization Lifecycle

* **Crafting & Smelting Index**: On startup and on `/cb reload`, CraftingBlueprints indexes both **crafting** recipes and—when `ux.vanilla-recipe-book.sync-smelting-recipes: true` and `stations.smelting.enabled: true`—**Furnace**, **Blast Furnace**, and **Smoker** recipes independently so station-specific unlocks never leak across stations.
* **On Player Join (`sync-on-join: true`)**: Synchronizes the player's recipe book once their profile finishes loading.
* **On Unlock, Expiration, or Group Change (`sync-on-unlock-expire: true`)**: Incrementally adds newly unlocked recipes or removes expired/revoked ones.
* **On World Change**: Automatically resynchronizes the player's recipe book when moving between worlds whenever `worlds:` filtering is active.
* **Discovery Guard (`hide-locked-recipes: true`)**: Blocks vanilla natural recipe discoveries (such as picking up raw materials) for locked crafting and smelting recipes until the player unlocks them.

---

## Configuration Reference (`config.yml`)

```yaml
# ==============================================================================
# CraftingBlueprints - Previews & Vanilla Recipe Book
# ==============================================================================

stations:
  stonecutter:
    enabled: true
    # Display locked previews in the Stonecutter result slot
    prepare-preview: true

ux:
  vanilla-recipe-book:
    # Synchronize unlocked recipes when a player joins
    sync-on-join: true

    # Synchronize incrementally on blueprint unlock, expiration, or group change
    sync-on-unlock-expire: true

    # If true, hides locked recipes from the green Recipe Book and blocks natural discovery
    hide-locked-recipes: true

    # Also index and guard Furnace, Blast Furnace, and Smoker recipes when smelting is enabled
    sync-smelting-recipes: true

  prepare-preview:
    # Enable real-time locked result previews across Crafting, Smithing, Stonecutter, and Anvil
    enabled: true

    # Mode: LOCKED_OVERLAY | CUSTOM_ITEM | HIDE_RESULT
    mode: "LOCKED_OVERLAY"

    # Custom item configuration (used when mode is CUSTOM_ITEM; empty falls back to lang/en_us.yml or lang/es_es.yml)
    locked-item:
      material: BARRIER
      custom-model-data: 4001
      name: "<red><bold>Locked Recipe</bold></red>"
      lore:
        - "<gray>Required blueprint:</gray> <yellow><blueprint_name></yellow>"
        - "<gray>Use</gray> <aqua>/cb info <blueprint_id></aqua> <gray>to see how to obtain it.</gray>"
```

---

## Diagnostics & Edge Cases

### Diagnostic Commands & Reports

* **`/cb cani craft:<item>`** or **`/cb cani smelt:<item>`**: Check whether a recipe is restricted and whether a player has unlocked it:
  ```text
  /cb cani craft:diamond_pickaxe
  /cb cani smelt:ancient_debris
  ```
* **`/cb status`**: Inspect active `ux.prepare-preview`, `ux.vanilla-recipe-book`, locale (`lang/en_us.yml` / `lang/es_es.yml`), and world filter settings.
* **`/cb validate`**: Validate YAML files before running `/cb reload` (which also rebuilds the recipe book index).
* **`exports/`**: Inspect `plugins/CraftingBlueprints/exports/minecraft_recipes.txt` and `system_summary.txt` to review indexed crafting and smelting recipes.

### Common Edge Cases & Troubleshooting

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **Locked recipes still appear in the green recipe book** | `ux.vanilla-recipe-book.hide-locked-recipes` is `false`, or the player has a bypass permission / `permissions.op-bypass: true`. | Set `hide-locked-recipes: true`, verify bypass permissions, and run `/cb reload config`. |
| **Smelting recipes missing or not hidden in furnace book** | `ux.vanilla-recipe-book.sync-smelting-recipes` or `stations.smelting.enabled` is `false`. | Enable both options in `config.yml` and run `/cb reload`. |
| **Stonecutter shows vanilla output instead of locked preview** | `stations.stonecutter.prepare-preview` or `ux.prepare-preview.enabled` is `false`. | Enable both keys and run `/cb reload config`. |
| **Literal `<blueprint_name>` text appears** | Outdated or malformed placeholder formatting in `config.yml` or `lang/*.yml`. | Use `<blueprint_name>` and `<blueprint_id>` MiniMessage tags in `ux.prepare-preview.locked-item`. |
| **Client mods (JEI/EMI/REI) still display recipes** | Client-side mods list recipes locally on the client. | Server-side interception and `LOCKED_OVERLAY` still block crafting and extraction safely. |

---

## Next Steps

* [In-Game Menus, Shop & Catalog](menus-and-catalog.md) — Player progression menu (`/cb menu`), blueprint shop (`/cb shop`), and admin catalog.
* [Crafting Table & Smithing Rules](crafting-table.md) — Shift-craft safeguards, click-type guards, and redemption rules.
* [Workstations Interception Matrix](workstations-matrix.md) — Overview of all intercepted workstations.
