# Custom Items & Third-Party SPI

CraftingBlueprints can restrict and create blueprints for custom items from **ItemsAdder**, **Nexo**, **Oraxen**, **MMOItems**, **EcoItems**, **MythicMobs**, custom `CustomModelData`, and Bukkit/datapack recipe keys—without hard dependencies and without colliding with vanilla materials (such as restricting a custom `DIAMOND_SWORD` independently of the vanilla diamond sword).

---

## Supported Plugin Namespaces

You can target custom items directly in the `blueprint:` field or in recipe restrictions (`restricted-items:`):

| Provider | Syntax & Example | Description |
| :--- | :--- | :--- |
| **ItemsAdder** | `ia:<ns>:<id>`<br>e.g. `ia:rpgweapons:ruby_sword` | Matches items via ItemsAdder's `CustomStack` API. |
| **Nexo** | `nexo:<id>`<br>e.g. `nexo:mythril_axe` | Matches items via Nexo's `NexoItems` API. |
| **Oraxen** | `oraxen:<id>`<br>e.g. `oraxen:titanium_chestplate` | Matches custom items registered in Oraxen. |
| **MMOItems** | `mmoitems:<TYPE>:<ID>`<br>e.g. `mmoitems:SWORD:EXCALIBUR` | Matches MMOItems items via MythicLib tags, with automatic fallback to native Paper PDC keys (`mmoitems:type` / `mmoitems:id`). |
| **EcoItems** | `ecoitems:<id>`<br>e.g. `ecoitems:titan_drill` | Matches items via EcoItems PDC (`ecoitems:item`). |
| **MythicMobs** | `mythicmobs:<id>`<br>e.g. `mythicmobs:skeleton_king_crown` | Matches items via MythicMobs PDC (`mythicmobs:type`). |
| **Recipe Keys** | `recipe:<ns>:<key>`<br>e.g. `recipe:customcrafting:titan_blade` | Matches custom Bukkit / datapack `Keyed` recipe identifiers. |
| **CustomModelData** | `cmd:<material>:<id>`<br>e.g. `cmd:diamond_sword:1042` | Matches any vanilla item carrying an exact `CustomModelData` integer. Only `cmd:<material>:<id>` syntax is supported. |
| **Generic PDC** | `pdc:<ns>:<key>=<value>` or `pdc:<ns>:<key>` | Matches configured custom PersistentDataContainer keys listed under `watched-keys`. |
| **Vanilla Material** | `<material>`<br>e.g. `diamond_sword` | Vanilla Bukkit material fallback. |

---

## Four-Tier Priority Hierarchy

When a player places items into a workstation, CraftingBlueprints resolves candidate identifiers in descending order of specificity:

```mermaid
flowchart TD
    T1["<b>Tier 1: Plugin Exact Hooks</b> (Priority 100–90)<br/>ItemsAdder, Nexo, Oraxen, MMOItems (100) · EcoItems, MythicMobs (90)"]
    T2["<b>Tier 2: Recipe Key Provider</b> (Priority 80)<br/>Bukkit Keyed Recipes (Datapacks &amp; Custom Crafting)"]
    T3["<b>Tier 3: CustomModelData &amp; Generic PDC</b> (Priority 50–40)<br/><code>cmd:&lt;material&gt;:&lt;id&gt;</code> (50) · Watched PDC keys (40)"]
    T4["<b>Tier 4: Vanilla Material Fallback</b> (Priority 10)<br/>Standard Minecraft Items (<code>diamond_sword</code>)"]

    T1 -->|If no match| T2
    T2 -->|If no match| T3
    T3 -->|If no match| T4
```

---

## The First-Match-Wins Binding Rule

CraftingBlueprints evaluates candidate IDs in strict priority order: **Custom Plugin ID (100–90) → Recipe Key (80) → CustomModelData (50) → Generic PDC (40) → Vanilla Material (10)**.

1. The first candidate that matches an active blueprint or restriction becomes the single **binding requirement**.
2. Lower-priority candidates are ignored, so a player is never charged twice for one craft and a vanilla blueprint never bypasses a custom item restriction.
3. **Explicit Custom Item Exemptions**: To exempt a specific custom item when its base vanilla material is restricted, add it to `restrictions.exempt-items` in `config.yml` (do not use `!` negation prefixes):
   ```yaml
   restrictions:
     restricted-items:
       - "diamond_.*"
     exempt-items:
       - "ia:custom:free_sword"
   ```

### Example Scenario: Custom Ruby Sword vs. Vanilla Diamond Sword

```
Setup:
  Server restricts: ["ia:rpgweapons:ruby_sword", "diamond_sword"]
  Ruby Sword is an ItemsAdder item using DIAMOND_SWORD with CustomModelData 10042.

Player Attempts to Craft Ruby Sword:
  Candidates:
    1. ia:rpgweapons:ruby_sword  (Tier 1 - Matches active blueprint!) -> ELECTED BINDING REQUIREMENT
    2. cmd:diamond_sword:10042   (Tier 3 - Ignored)
    3. diamond_sword             (Tier 4 - Ignored)

Outcome:
  - If the player owns the "ia:rpgweapons:ruby_sword" blueprint: Craft succeeds; 1 ruby sword use deducted.
  - If the player owns ONLY the vanilla "diamond_sword" blueprint: Craft is BLOCKED.
    The vanilla blueprint does NOT grant access to the specialized custom weapon.
```

---

## Blueprint Configuration Examples

### ItemsAdder Custom Weapon Blueprint

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  ruby_greatsword_blueprint:
    blueprint: ia:rpgweapons:ruby_sword
    name: "<red><bold>Ruby Greatsword Blueprint</bold></red>"
    lore:
      - "<gray>A master schematic for forging the fiery"
      - "<gray>ItemsAdder Ruby Greatsword."
      - ""
      - "<yellow>Target:</yellow> <white>{blueprint_target}</white>"
      - "<yellow>Charges:</yellow> <aqua>{uses} crafts</aqua>"
    permanent: false
    uses: 3
    station: crafting
    item:
      material: PAPER
      custom_model_data: 801
      glowing: true
    extra:
      tier: "MYTHIC"
```

### Nexo Mythril Battleaxe Blueprint

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  mythril_battleaxe_blueprint:
    blueprint: nexo:mythril_axe
    name: "<aqua><bold>Nexo Mythril Battleaxe Blueprint</bold></aqua>"
    lore:
      - "<gray>An elven schematic for forging light mythril armaments."
      - "<green>Access: Permanent Unlock</green>"
    permanent: true
    uses: 0
    station: crafting
    item:
      material: NETHER_STAR
      custom_model_data: 902
      glowing: true
```

### Generic CustomModelData Fallback

If you use a custom resource pack without an external item manager plugin, target items using the canonical `cmd:<material>:<id>` format:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  paladin_claymore_blueprint:
    blueprint: cmd:diamond_sword:1042
    name: "<gold><bold>Paladin Claymore Blueprint</bold></gold>"
    lore:
      - "<gray>Requires the Paladin Claymore CustomModelData."
    permanent: true
    uses: 0
    item:
      material: PAPER
      custom_model_data: 1042
```

---

## Cross-Version Potion Key Normalization

Minecraft renamed several base potion identifiers between `1.18.2`, `1.20.4`, `1.21.1+`, and `26.x`. CraftingBlueprints automatically normalizes version-divergent potion keys into canonical lowercase names (preserving `strong_` and `long_` prefixes) so one blueprint YAML works identically across all supported server versions:

* `long_swiftness` → `long_speed` (`swiftness` → `speed`)
* `jump` → `leaping`
* `instant_heal` → `healing`
* `regen` → `regeneration`
* `instant_damage` → `harming`

---

## Configuration & Fallback Policy (`config.yml`)

The item matching SPI behavior can be tuned in `plugins/CraftingBlueprints/config.yml`. Each provider block accepts `enabled` and `priority` (plus `watched-keys` on `generic-pdc`):

```yaml
# ==============================================================================
# ITEM MATCHER & CUSTOM ITEMS (SPI)
# ==============================================================================
item-matching:
  # Master toggle for custom item inspection.
  # When false, custom item provider hooks are bypassed and only vanilla materials are evaluated.
  enabled: true

  # Fallback policy: if a custom item (e.g. ItemsAdder/Nexo weapon) does NOT have
  # its own custom blueprint, should it fall back to requiring the base vanilla
  # material blueprint if that vanilla material is restricted?
  # - true (recommended): Prevents players from crafting OP custom swords just because
  #   an admin forgot to write an explicit custom blueprint for them.
  # - false: Custom items without explicit blueprints are freely craftable.
  fallback-to-vanilla: true

  # Enable, disable, or reprioritize individual provider hooks
  providers:
    itemsadder:
      enabled: true
      priority: 100
    nexo:
      enabled: true
      priority: 100
    oraxen:
      enabled: true
      priority: 100
    mmoitems:
      enabled: true
      priority: 100
    ecoitems:
      enabled: true
      priority: 90
    mythicmobs:
      enabled: true
      priority: 90
    recipe-key:
      enabled: true
      priority: 80
    custom-model-data:
      enabled: true
      priority: 50
    generic-pdc:
      enabled: true
      priority: 40
      watched-keys:
        - "customcrafting:id"
        - "executableitems:id"
```

---

## Registering Custom External Providers (Developers)

Third-party plugins with proprietary item systems can register their own `ItemIdentifierProvider` implementation via the public Java API. Each provider returns its unique identifier via `getId()` and defaults `getPriority()` to `50`:

```java
CraftingBlueprintsApi api = CraftingBlueprintsProvider.get();
api.providers().registerItemIdentifierProvider(myPlugin, myCustomProvider);
```

External providers remain active across `/cb reload` and are automatically unregistered when the owning plugin disables. See the [Developer API Guide](../operations/developer-api.md) for the full contract.

---

## Soft-Depend Safety & Zero Crashes

CraftingBlueprints does **not** hardcode class dependencies to any third-party plugin:

- Every external provider is encapsulated in a decoupled adapter class.
- Adapters are initialized **only** when `Bukkit.getPluginManager().isPluginEnabled("<PluginName>")` returns `true`.
- If ItemsAdder, Nexo, or Oraxen is not installed on your server, CraftingBlueprints loads cleanly with **zero `ClassNotFoundException` errors and zero console warnings**.

---

## Related Guides

* [Tutorial: Custom Items (ItemsAdder/Nexo/Oraxen)](../operations/tutorials/custom-gear.md) — Step-by-step custom gear walkthrough.
* [Recipe Restriction Engine](../progression/recipe-restrictions.md) — Restricting custom item namespaces.
* [Developer API & Bukkit Events](../operations/developer-api.md) — Implementing a custom `ItemIdentifierProvider`.
