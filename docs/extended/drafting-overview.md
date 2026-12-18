!!! tip "Core Map Blueprints are 100% Free"
    CraftingBlueprints is designed to be free for everyone: complete in-game map rendering with built-in theme presets (`map.theme: <name>`) is fully included in the free base edition. See [Map Blueprints & Themes](../authoring/map-themes.md).
    
    The **Extended Edition** is created for users who wish to **support the ongoing development of the project**, unlocking deep cosmetic drafting customization (custom 128×128 PNG backgrounds, standalone `raw_image` artwork with optional dithering, bespoke corner frames, custom PNG workstation badges & status stamps, enchantment/potion level badges, free text layers, and dithered gradient typography).

# Technical Drafting Engine Overview

In **CraftingBlueprints Extended**, physical blueprint items can be customized beyond built-in theme presets into bespoke, layer-by-layer architectural schematics rendered directly onto in-game Minecraft maps (`Material.FILLED_MAP`).

While the **free base version** includes pre-calibrated themes (Steel, Verdigris, Technical, Amethyst, Royal, Rainbow Astral, etc.), the **Extended Edition** gives supporters and server creators complete creative control over every visual layer using the grouped **Canonical Map Config v2** schema: custom 128×128 PNG backgrounds, underlay color tinting, background and foreground procedural overlays, corner frames, custom workstation badges, enchantment/potion level badges, status stamps, item contours, free text layers, package/mystery styling, and dithered typography gradients.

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
        M2["26 Pre-calibrated Themes"]
        M3["Coordinated Palettes & Seals"]
        M4["Zero graphic setup required"]
    end

    subgraph ExtendedMap["3. Extended Bespoke Schematic"]
        direction TB
        E1["<b>Material:</b> <code>FILLED_MAP</code>"]
        E2["Custom PNGs, <code>raw_image</code> &amp; Dither"]
        E3["Bespoke Frames, Badges &amp; Level Badges"]
        E4["Multi-Font Gradients &amp; Free <code>texts</code>"]
        E5["Custom Stamps, Package &amp; Mystery Art"]
    end

    StandardItem -->|images-on-maps: true| StandardMap
    StandardMap -->|Extended Edition| ExtendedMap
```

When held in a player's hand, placed in an Item Frame on a workshop wall, or inspected in a container, blueprints render custom 128x128 pixel art with **zero client-side resource packs required**.

---

## Enabling Map Drafting

Map drafting is enabled globally in your server's `plugins/CraftingBlueprints/config.yml`:

```yaml
# ==============================================================================
# MAP GRAPHICS & DRAFTING ENGINE
# ==============================================================================
# Renders physical blueprints as technical architectural schematics on maps.
images-on-maps: true
```

### Transparent Fallback
If a blueprint file declares advanced Extended parameters (such as `background.image`, `frame.color`, `level_badge`, or bespoke stamp styles) on a server running the free base edition of CraftingBlueprints, the loader safely falls back to the configured theme preset. Blueprints continue to render cleanly without errors or broken textures.

!!! tip "Migrating Older Map Configurations Automatically"
    If you have legacy blueprint files using flat keys (such as `background_image`, `frame_color`, `icon_scale`, or `item_outline`), run `/cb validate --fix` to automatically convert them to the clean Canonical v2 grouped syntax while preserving all YAML comments and saving safety backups in `backups/blueprints/`.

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

## Asynchronous Native Palette Compositor

Rendering 128x128 pixel graphics on Minecraft maps presents a major performance challenge. Minecraft maps do not support arbitrary 24-bit RGB colors; they are restricted to an indexed palette of 128 colors.

Standard Bukkit `canvas.drawImage(...)` calculates Euclidean color distance on every pixel on the main server thread, executing over 2.3 million calculations per map and causing severe server tick lag (TPS drops).

### The Non-Blocking Pipeline:

```mermaid
flowchart LR
    Worker["<b>Worker Thread Pool (Async Compositor)</b><br/>• Renders modular visual layers<br/>• Precomputes palette quantization &amp; dithering<br/>• Output: Native byte[16384] palette buffer"] -->|"Cached in Memory"| Main["<b>Main Server Thread (Flyweight Renderer)</b><br/>• Blits byte[16384] directly to canvas<br/>• Instant microsecond execution<br/>• ZERO CPU lag spikes or tick stutter"]
```

- **Non-Blocking Guarantee**: All image loading, layer blending, procedural geometry, and color dithering execute strictly on asynchronous background worker threads.
- **Instant Canvas Blitting**: The main server thread simply copies the pre-computed `byte[16384]` array into Minecraft's network packet buffer in fractions of a millisecond.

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

- **[Backgrounds, Overlays & Grid](backgrounds-and-textures.md)**: Configure custom 128×128 PNG backgrounds, underlay color tinting, standalone `raw_image` bypass & dithering, background/foreground overlays, and technical or uniform grids.
- **[Frames, Badges & Status Stamps](frames-and-stamps.md)**: Configure corner frames (including `clean`, `double`, and custom PNG frames), workstation plaques, authentication seals, and enchantment/potion `level_badge` emblems.
- **[Typography, Scaling & Contours](typography-and-contours.md)**: Configure multi-font title banners, free `texts:` layers, item sprite scaling & contours, and package/mystery visual blocks.
