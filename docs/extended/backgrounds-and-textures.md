!!! tip "Supporter Feature (Extended Edition)"
    Custom 128x128 PNG backgrounds, underlay color tinting, procedural overlays, and custom grid styling are exclusive to **CraftingBlueprints Extended** (Supporter Edition). On the free base edition, blueprints render maps cleanly using built-in theme presets (`map: { theme: <name> }`). See [Map Blueprints & Themes](../authoring/map-themes.md).

# Backgrounds, Overlays & Grid Configuration

The background canvas (Layer 1) establishes the atmosphere and foundation of a blueprint schematic. While the base edition includes 26 pre-calibrated themes, **CraftingBlueprints Extended** gives you total creative control: import your own custom 128x128 pixel PNG graphics, blend colors through transparent channels, stack procedural overlay filters, and customize the technical drafting grid.

---

## 1. Custom 128x128 PNG Backgrounds (`background_image`)

You can import any custom background texture, server logo watermark, guild emblem, or hand-drawn pixel artwork directly onto map blueprints.

### Image Requirements & Directory
Place custom PNG images in:
```
plugins/CraftingBlueprints/images/backgrounds/
```

- **Format**: PNG (Portable Network Graphics).
- **Dimensions**: **Exactly 128x128 pixels**.
- **Color Depth**: 8-bit or 32-bit RGBA (supports full alpha transparency).

### Blueprint Configuration Example

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  guild_broadsword:
    blueprint: DIAMOND_SWORD
    name: "<gold><bold>Guild Champion Broadsword</bold></gold>"
    map:
      enabled: true
      background_image: "texture_blueprint_grid.png"
      background_color: "#1e1e24"
      frame: "chamfer"
```

### Visual Comparison: Custom PNG vs. Underlay Tinting

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/bg_custom_png.png" alt="Custom PNG Background" />
    <h4>Custom 128x128 PNG Canvas</h4>
    <code>background_image: "texture_blueprint_grid.png"</code>
    <p>Renders a custom 128x128 PNG graphic directly onto the map canvas with full pixel fidelity.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/bg_color_tint.png" alt="Underlay Color Tinting" />
    <h4>Underlay Color Tinting</h4>
    <code>background_color: "#163a70"</code>
    <p>When the custom PNG contains transparent pixels, <code>background_color</code> shines through the transparent regions.</p>
  </div>

</div>

### Transparency & Reusable Stencils
When your custom PNG contains transparent or semi-transparent areas:
1. The canvas is pre-filled with `background_color` (hex color like `#163a70` or named color like `navy`).
2. The PNG image is composited on top.
3. The background color shines through the transparent cutouts. This allows a single grayscale stencil or watermark PNG to be reused across different server tiers simply by altering `background_color` (e.g. Blue for Rare, Gold for Legendary).

---

## 2. Procedural Overlays Stack (`overlays:`)

To add atmospheric depth without duplicating image files, CraftingBlueprints Extended supports an ordered stack of procedural overlay filters applied over the background canvas.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  ancient_relic_blade:
    blueprint: DIAMOND_SWORD
    name: "<gold><bold>Ancient Relic Blade</bold></gold>"
    map:
      theme: "forge"
      overlays:
        # Layer 1: Dark edge vignette
        - image: "gradient_radial_vignette.png"
          mode: "multiply"
          opacity: 0.75

        # Layer 2: Gold alchemical stencil
        - image: "gradient_linear_drafting.png"
          mode: "mask"
          color: "#ffd700"
          opacity: 0.85
          invert: false
```

### Visual Comparison: Overlay Blend Modes

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/overlay_multiply.png" alt="Multiply Vignette Overlay" />
    <h4>Multiply Blend Mode</h4>
    <code>mode: "multiply"</code>
    <p>Darkens pixels proportionally across edges and corners. Ideal for edge vignettes, ambient occlusion, and aged paper grunge.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/overlay_mask.png" alt="Luminance Mask Overlay" />
    <h4>Luminance Mask Mode</h4>
    <code>mode: "mask"</code>
    <p>Extracts brightness from the image and replaces white pixels with the configured color (e.g. gold). Perfect for alchemical circles and glowing runes.</p>
  </div>

</div>

### Supported Overlay Blend Modes

| Blend Mode | Operation | Visual Result & Best Use Case |
| :--- | :--- | :--- |
| **`multiply`** | Multiplies pixel brightness with background. | Ambient edge vignettes, corner shadows, and parchment grunge. |
| **`mask`** | Uses image brightness to apply the configured `color`. | Turns grayscale sketches or stencils into colored glowing runes. |
| **`alpha_mask`** | Uses image alpha transparency to apply a flat solid color. | Recountours silhouette shapes into solid badges. |
| **`tint`** | Modulates RGB channels toward the target color. | Preserves texture highlights while shifting overall hue. |
| **`normal`** | Standard alpha compositing. | Overlays logos, guild crests, or icons directly. |

### Overlay Properties Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `image` | String | *(Required)* | File path relative to `plugins/CraftingBlueprints/images/`. |
| `mode` | String | `"normal"` | Blend mode: `multiply`, `mask`, `alpha_mask`, `tint`, or `normal`. |
| `color` | String | `"white"` | Target tint or mask color (hex `#ffd700` or named color). |
| `opacity` | Number | `1.0` | Opacity multiplier from `0.0` (invisible) to `1.0` (fully opaque). |
| `invert` | Boolean | `false` | Inverts mask luminance (white becomes transparent, black becomes colored). |

---

## 3. Cartesian Drafting Grid (`grid:`)

The technical grid (Layer 2) provides the authentic engineering blueprint appearance. You can toggle coordinate grid lines, margin ruler measurement ticks, and the central circular reticle independently.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  precision_machined_pickaxe:
    blueprint: DIAMOND_PICKAXE
    name: "<aqua><bold>Precision Machined Pickaxe</bold></aqua>"
    map:
      theme: "technical"
      grid:
        show: true             # Draw Cartesian grid lines
        color: "#22c55e"       # Custom grid line color
        ticks: true            # Draw top and left margin ruler ticks
        reticle: true          # Draw circular central drafting reticle
```

### Visual Comparison: Grid Configurations

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/grid_full.png" alt="Full Technical Grid" />
    <h4>Full Technical Grid</h4>
    <code>ticks: true, reticle: true</code>
    <p>Complete Cartesian grid with coordinate lines, margin ruler ticks, and central drafting reticle.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/grid_no_ticks.png" alt="Grid Without Ticks" />
    <h4>Grid Without Ruler Ticks</h4>
    <code>ticks: false, reticle: false</code>
    <p>Clean Cartesian grid lines without border ruler ticks or center crosshairs.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/grid_custom_color.png" alt="Custom Colored Grid" />
    <h4>Custom Colored Grid</h4>
    <code>color: "#22c55e"</code>
    <p>Overrides the default grid color with a custom hex color (e.g. Emerald green) on any background.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/grid_hidden.png" alt="Hidden Grid" />
    <h4>Hidden Grid (Smooth Canvas)</h4>
    <code>grid.show: false</code>
    <p>Completely disables the grid overlay, leaving a clean, smooth procedural background.</p>
  </div>

</div>

### Grid Properties Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `show` | Boolean | `true` | Whether Cartesian grid lines are drawn across the canvas. |
| `color` | String | `"default"` | Grid line color (hex `#22c55e` or named color). Inherits from theme preset if `"default"`. |
| `ticks` | Boolean | `true` | Whether ruler measurement calibration ticks are drawn along the top and left margins. |
| `ticks_color` | String | `"default"` | Ruler measurement tick mark color. |
| `reticle` | Boolean | `true` | Whether the central circular drafting reticle and crosshairs are rendered. |
| `reticle_color` | String | `"default"` | Drafting reticle color. |

---

## Built-In Themes Reference

If you prefer to use pre-calibrated themes rather than custom PNGs or granular grid overrides, visit the **[Map Blueprints & Theme Presets Gallery](../authoring/map-themes.md)** to explore all 26 built-in themes (such as Steel, Verdigris, Technical, Royal, Amethyst, and Rainbow variants).
