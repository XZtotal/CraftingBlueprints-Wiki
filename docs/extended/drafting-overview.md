!!! tip "Core Map Blueprints are 100% Free"
    CraftingBlueprints is designed to be free for everyone: complete in-game map rendering with built-in theme presets (`map.theme: <name>`) is fully included in the free base edition. See [Map Blueprints & Themes](../authoring/map-themes.md).
    
    The **Extended Edition** is a supporter upgrade that unlocks layer-by-layer map customization: custom 128×128 PNG backgrounds, standalone `raw_image` artwork with optional dithering, custom corner frames, custom PNG workstation badges and status stamps, enchantment/potion level badges, free text layers, and gradient titles.

# Technical Drafting Engine Overview

In **CraftingBlueprints Extended**, physical blueprint maps (`Material.FILLED_MAP`) can be customized layer by layer beyond the 23 built-in themes using the **Canonical Map Config v2** schema: custom 128×128 PNG backgrounds, underlay color tinting, background/foreground overlays, corner frames, custom workstation badges, enchantment/potion level badges, status stamps, item contours, free text layers, package/mystery styling, and gradient titles.

---

## The Visual Progression

Blueprints in CraftingBlueprints progress through three distinct visual tiers:

```mermaid
flowchart LR
    subgraph StandardItem["1. Standard Physical Item"]
        direction TB
        S1["<b>Material:</b> <code>PAPER</code> / <code>BOOK</code>"]
        S2["CustomModelData / Glint"]
        S3["Standard inventory item"]
    end

    subgraph StandardMap["2. Theme Preset Map"]
        direction TB
        M1["<b>Material:</b> <code>FILLED_MAP</code>"]
        M2["23 Pre-calibrated Themes"]
        M3["Coordinated Palettes & Seals"]
        M4["Zero graphic setup required"]
    end

    subgraph ExtendedMap["3. Extended Custom Map"]
        direction TB
        E1["<b>Material:</b> <code>FILLED_MAP</code>"]
        E2["Custom PNGs, <code>raw_image</code> &amp; Dither"]
        E3["Custom Frames, Badges &amp; Level Badges"]
        E4["Multi-Font Gradients &amp; Free <code>texts</code>"]
        E5["Custom Stamps, Package &amp; Mystery Art"]
    end

    StandardItem -->|items.images-on-maps: true| StandardMap
    StandardMap -->|Extended Edition| ExtendedMap
```

When held in a player's hand, placed in an Item Frame on a workshop wall, or inspected in a container, blueprints render custom 128x128 pixel art with **zero client-side resource packs required**.

---

## Enabling Map Drafting & Cache Bounds

Map drafting and its memory cache are configured in `plugins/CraftingBlueprints/config.yml`:

```yaml
items:
  # Render custom 128x128 artwork on Minecraft filled maps for physical blueprint items.
  images-on-maps: true

cache:
  maps:
    # Maximum number of rendered 128x128 map buffers cached in RAM (default: 500, ~8 MB).
    max-cached-buffers: 500
```

- **PNG Safety Cap**: Custom PNG files loaded from `plugins/CraftingBlueprints/images/` must not exceed **`2048` px per axis** or **`4,194,304` total pixels**. Oversized images are rejected before decoding to protect server memory.
- **Validation & Reload Commands**:
  - `/cb validate` (`craftingblueprints.admin.validate`) — dry-run validator for `map:` keys, enum values, hex colors, and gradients.
  - `/cb reload images` (`craftingblueprints.admin.reload.images`) — flushes cached images and map buffers and redraws active maps live without restarting.

### Transparent Fallback
If a blueprint declares Extended parameters (such as `background.image`, `frame.color`, `level_badge`, or custom stamp styles) on a server running the free Base Edition, the loader safely falls back to the configured theme preset without errors or broken textures.

---

## The Flyweight Map Registry

In Minecraft, creating a new map item via standard Bukkit APIs (`Bukkit.createMap(...)`) allocates a new sequential integer ID (e.g. Map #1, Map #2, Map #3) and writes a separate `map_<id>.dat` file into your `world/data/` folder.

### The Problem of Naive Map Generation
On an active server with hundreds of players crafting or trading blueprints:
- Handing out 5,000 diamond sword blueprints naively generates 5,000 separate `map_*.dat` files.
- Each file consumes disk I/O, leading to severe world save bloat and slow backups.

### The Flyweight Solution
CraftingBlueprints solves this with the **Flyweight Map Registry**:

```mermaid
flowchart LR
    P1["Player 1<br/><i>(Diamond Sword BP)</i>"]
    P2["Player 2<br/><i>(Diamond Sword BP)</i>"]
    P3["Player 3<br/><i>(Diamond Sword BP)</i>"]

    VK["<b>Canonical VisualKey</b><br/><code>cb_map:single:diamond_sword:...</code>"]
    MV["<b>Single MapView #104</b><br/><i>(Exactly 1 data file in world/data/)</i>"]

    P1 & P2 & P3 --> VK
    VK --> MV
```

1. **Deterministic Visual Signature (`VisualKey`)**:
   Every unique visual configuration computes a normalized `VisualKey` combining its domain type, target material, theme, corner geometry, badge, and watermark.

2. **Canonical MapView Reuse**:
   Exactly **one** Bukkit `MapView` is allocated per unique `VisualKey`. Whether 1 player or 10,000 players possess the Diamond Sword Blueprint, they all share Map ID `#104`.

3. **Zero World Bloat**:
   World save data remains lightweight, cleanly bounded, and completely immune to map explosion.

4. **Local Registry State**:
   All active mappings are saved in `plugins/CraftingBlueprints/data/map_registry.json`.

---

## Asynchronous Map Rendering

All image loading, layer compositing, and palette matching run on background worker threads off the main server thread. Once rendered, map pixels are cached in RAM (up to `cache.maps.max-cached-buffers`, default `500` buffers, ~8 MB) and sent to players without blocking server ticks.

---

## Cross-Server Map Virtualization & Persistence

On multi-server networks (Velocity, BungeeCord, MySQL synchronization), local Map IDs differ across servers. Map ID `#104` might be a Diamond Sword on Survival-01, but Map ID `#104` on the Hub server might be the Spawn Navigation Map.

### Cross-Server Map Re-linking
CraftingBlueprints injects the blueprint's canonical visual key into the item's `PersistentDataContainer` (PDC).

When a player changes servers or opens an inventory:
1. The engine reads the `visual_key` from the item's PDC.
2. It queries the local server's map registry for the canonical Map ID on that specific server.
3. If the item's local Map ID doesn't match the local server's canonical ID, it updates the item's `MapMeta` in-place.
4. **Result**: Blueprints render with 100% visual fidelity across all servers on your network without ever clashing or corrupting local maps.

### Container & Item Frame Persistence
Custom Bukkit map renderers are volatile in-memory objects that vanilla Minecraft forgets when chunks unload or servers restart.

CraftingBlueprints Extended includes an automated **Lifecycle & Container Event Restoration Engine**:
- **Chests, Barrels & Shulker Boxes**: Opening any container automatically restores active renderers to stored maps.
- **Item Frames & Glow Item Frames**: Blueprints mounted on walls retain their rendering permanently across server reboots.

---

## Extended Customization Guides

Explore the detailed configuration guides to customize each layer of your schematics:

- **[Backgrounds, Overlays & Grid](backgrounds-and-textures.md)**: Configure custom 128×128 PNG backgrounds, bundled textures, underlay color tinting, standalone `raw_image` bypass & dithering, background/foreground overlays, and technical or uniform grids.
- **[Frames, Badges & Status Stamps](frames-and-stamps.md)**: Configure corner frames (including `clean`, `double`, and custom PNG frames), workstation plaques, authentication seals, and enchantment/potion `level_badge` emblems.
- **[Typography, Scaling & Contours](typography-and-contours.md)**: Configure multi-font title banners, free `texts:` layers, item sprite scaling & contours, and package/mystery visual blocks.
- **[Custom Map Gallery & Style Recipes](custom-map-examples.md)**: Eight complete, copy-paste Extended Edition blueprint builds that transform the map aesthetic into Cyberpunk cards, alchemical grimoires, dwarven forge relics, nautical charts, borderless collector cards, and custom-styled packs and mysteries.

<div class="theme-grid-4">

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_cyberpunk_card.png" alt="Cyberpunk Style Example" />
    <h4>Cyberpunk HUD</h4>
    <p><a href="custom-map-examples/#1-cyberpunk-tactical-schematic">View YAML →</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_alchemical_grimoire.png" alt="Alchemical Grimoire Example" />
    <h4>Alchemical Tome</h4>
    <p><a href="custom-map-examples/#2-alchemical-spell-tome-tiered-enchantment">View YAML →</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_nautical_chart.png" alt="Nautical Chart Example" />
    <h4>Sea Charter</h4>
    <p><a href="custom-map-examples/#4-nautical-sea-charter-timed-blueprint">View YAML →</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_minimal_collector.png" alt="Borderless Collector Example" />
    <h4>Collector Card</h4>
    <p><a href="custom-map-examples/#6-borderless-collector-card-frameless-style">View YAML →</a></p>
  </div>

</div>
