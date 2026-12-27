!!! tip "Supporter Feature (Extended Edition)"
    Custom 128×128 PNG backgrounds, standalone `raw_image` artwork with dithering, underlay color tinting, background/foreground overlays, and custom grid styling are exclusive to **CraftingBlueprints Extended** (Supporter Edition). On the free base edition, blueprints render maps cleanly using built-in theme presets (`map: { theme: <name> }`). See [Map Blueprints & Themes](../authoring/map-themes.md).

# Backgrounds, Overlays & Grid Configuration

In **CraftingBlueprints Extended**, you can customize a map's background layer using the Canonical v2 `map:` schema: load custom 128×128 PNGs, tint transparent cutouts with `background.color`, render full-canvas `raw_image` artwork with optional dithering, stack background/foreground overlays, and configure grid lines.

---

## 1. Custom 128×128 PNG Backgrounds (`background:`)

You can import any custom background texture, server logo watermark, guild emblem, or hand-drawn pixel artwork directly onto map blueprints.

### Image Requirements & Directory
Place custom PNG images inside:
```text
plugins/CraftingBlueprints/images/
```
*(Subfolders such as `images/backgrounds/` are fully supported via relative paths).*

- **Format**: PNG (Portable Network Graphics).
- **Dimensions**: **128×128 pixels** recommended (images are scaled to 128×128).
- **Safety Cap**: Images larger than **`2048` px per axis** or **`4,194,304` total pixels** are rejected before decoding.
- **Color Depth**: 8-bit or 32-bit RGBA (supports full alpha transparency).
- **Live Reload**: Run `/cb reload images` (`craftingblueprints.admin.reload.images`) after adding or editing PNGs, and `/cb validate` (`craftingblueprints.admin.validate`) to check YAML paths and options.

### Blueprint Configuration Example

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  guild_broadsword:
    blueprint: DIAMOND_SWORD
    name: "<gold><bold>Guild Champion Broadsword</bold></gold>"
    map:
      enabled: true
      background:
        color: "#1e1e24"
        template: "none"
        image: "backgrounds/texture_blueprint_grid.png"
      # To stack additional transparent textures or watermarks, use overlays: with layer: "background"
      frame: "chamfer"
```

### Visual Comparison: Custom PNG vs. Underlay Tinting

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/bg_custom_png.png" alt="Custom PNG Background" />
    <h4>Custom 128×128 PNG Canvas</h4>
    <code>background.image: "texture_blueprint_grid.png"</code>
    <p>Loads any 128×128 PNG image directly from <code>plugins/CraftingBlueprints/images/</code>.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/bg_color_tint.png" alt="Underlay Color Tinting" />
    <h4>Underlay Color Tinting</h4>
    <code>background.color: "#163a70"</code>
    <p>Fills transparent areas of the PNG with <code>background.color</code>, enabling reusable stencils across server tiers.</p>
  </div>

</div>

### Background Properties Reference

| Property | Type *(Default)* | Description |
| :--- | :--- | :--- |
| `background.color` | String *(Theme)* | Solid color (`#RGB`, `#RRGGBB`, `#AARRGGBB`, calibrated US-spelling named color such as `navy`, `emerald`, `crimson`, `purple`, `slate`, `desert`, `gold`, `gray`, or a live rarity ID from `rarities:`). Fills the canvas and shows through transparent PNG pixels. |
| `background.template` | String *(`"none"`)* | Optional underlay template: strictly `none` (solid fill when `color` is set) or `drafting`. |
| `background.image` | String *(`null`)* | Single custom background PNG path relative to `plugins/CraftingBlueprints/images/`. For multiple layered textures or watermarks, use `overlays:` with `layer: "background"`. |

### Bundled Background Textures (`backgrounds/*.png`)

CraftingBlueprints ships with ready-to-use 128×128 textures that can be referenced directly in `background.image:` or `overlays:` without supplying external PNG files:

| Bundled Texture Path | Visual Style |
| :--- | :--- |
| `backgrounds/texture_blueprint_grid.png` | Classic architectural cyanotype grid |
| `backgrounds/texture_isometric_drafting.png` | Isometric technical CAD lines |
| `backgrounds/texture_hex_cyber_grid.png` | Futuristic sci-fi hex grid |
| `backgrounds/texture_carbon_weave.png` | Diagonal carbon-fiber tactical weave |
| `backgrounds/texture_riveted_steel.png` | Heavy riveted armor plate |
| `backgrounds/texture_dwarven_magma.png` | Cracked volcanic basalt with molten veins |
| `backgrounds/texture_frost_crystal.png` | Crystalline frost surface |
| `backgrounds/texture_transmutation_circle.png` | Arcane alchemical sunburst & sigils |
| `backgrounds/texture_void_grimoire.png` | Dark runic void parchment |
| `backgrounds/texture_celestial_astral.png` | Starfield nebula canvas |
| `backgrounds/texture_imperial_gold.png` | Sunburst gilded royal canvas |
| `backgrounds/texture_royal_damask.png` | Ornate damask fabric pattern |
| `backgrounds/texture_verdigris_botanical.png` | Botanical filigree & copper patina |
| `backgrounds/texture_nautical_astrolabe.png` | Explorer compass rose & astrolabe chart |
| `backgrounds/texture_parchment_aged.png` | Weathered medieval parchment |
| `backgrounds/texture_sandstone_hieroglyph.png` | Ancient desert stone carving |
| `backgrounds/gradient_radial_vignette.png` | Edge darkening vignette (ideal with `mode: "multiply"`) |
| `backgrounds/gradient_linear_drafting.png` | Linear luminance mask (ideal with `mode: "mask"` or underlay tinting) |

See [Custom Map Gallery & Style Recipes](custom-map-examples.md) for complete blueprints combining these bundled textures with custom frames, stamps, and typography.

### Transparency & Reusable Stencils
When your custom PNG contains transparent or semi-transparent areas:
1. The canvas is pre-filled with `background.color`.
2. `background.image` is composited on top, followed by any `overlays:` entries with `layer: "background"` in declared order.
3. The background color shines through transparent cutouts, letting you reuse a single stencil or watermark PNG across all server rarity tiers by changing `background.color`.

---

## 2. Standalone Full-Canvas Artwork (`raw_image:` & `dither:`)

When you have pre-rendered 128×128 artwork (such as custom quest cards or event illustrations) and want to display it **verbatim without frames, grids, icons, badges, titles, or stamps**, use `raw_image:`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  excalibur_collector_card:
    blueprint: NETHERITE_SWORD
    name: "<gold><bold>Excalibur Collector Schematic</bold></gold>"
    permanent: true
    map:
      raw_image: "custom_maps/excalibur_full.png"
      dither: true    # Enables dithering for smoother gradients on painted/photographic art
```

| Property | Type *(Default)* | Description |
| :--- | :--- | :--- |
| `raw_image` | String *(`null`)* | Path to a 128×128 PNG relative to `images/`. Bypasses all procedural layers (icons, grids, frames, badges, titles, stamps) and renders edge-to-edge. |
| `dither` | Boolean *(`false`)* | Enables color dithering for smoother gradients on painted or photographic art. Leave `false` for crisp pixel art. |

---

## 3. Unified Procedural Overlays Stack (`overlays:`)

To add atmospheric depth, vignettes, or glowing surface effects without duplicating artwork files, CraftingBlueprints Extended supports an ordered `overlays:` stack that can target either the **background** (behind icons, frames, and UI) or the **foreground** (above all frames, badges, titles, and stamps):

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  ancient_relic_blade:
    blueprint: DIAMOND_SWORD
    name: "<gold><bold>Ancient Relic Blade</bold></gold>"
    map:
      theme: "forge"
      overlays:
        # Background overlay: Dark edge vignette under icon and frame
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.75

        # Background overlay: Gold alchemical stencil
        - image: "backgrounds/gradient_linear_drafting.png"
          layer: "background"
          mode: "mask"
          color: "#ffd700"
          mask_source: "grayscale"
          opacity: 0.85
          invert: false

        # Foreground overlay: Subtle sheen rendered over all UI layers
        - image: "overlays/holographic_glint.png"
          layer: "foreground"
          mode: "normal"
          opacity: 0.35
```

### Visual Comparison: Overlay Blend Modes

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/overlay_multiply.png" alt="Multiply Vignette Overlay" />
    <h4>Multiply Blend Mode</h4>
    <code>mode: "multiply"</code>
    <p>Darkens outer edges and corners proportionally; ideal for vignettes and parchment wear.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/overlay_mask.png" alt="Luminance Mask Overlay" />
    <h4>Luminance Mask Mode</h4>
    <code>mode: "mask"</code>
    <p>Transforms white areas into glowing tinted runes (e.g. <code>#ffd700</code>) while leaving black areas transparent.</p>
  </div>

</div>

### Supported Overlay Blend Modes

| Blend Mode | Operation | Visual Result & Best Use Case |
| :--- | :--- | :--- |
| **`multiply`** | Multiplies pixel brightness with the underlying canvas. | Ambient edge vignettes, corner shadows, and parchment grunge. |
| **`mask`** | Uses image brightness (or alpha via `mask_source`) to apply `color`. | Turns grayscale sketches or stencils into colored glowing runes. |
| **`alpha_mask`** | Uses image alpha transparency to fill a flat solid color. | Recolors silhouette shapes into solid monochrome seals. |
| **`tint`** | Modulates RGB channels toward the target color. | Preserves texture highlights while shifting overall hue. |
| **`normal`** | Standard alpha compositing. | Overlays logos, guild crests, or foreground light flares directly. |

### Overlay Properties Reference

| Property | Type *(Default)* | Description |
| :--- | :--- | :--- |
| `image` | String *(Required)* | File path relative to `plugins/CraftingBlueprints/images/`. |
| `layer` | String *(`"background"`)* | Render plane: `background` (behind icon/frames/text) or `foreground` (above all layers). |
| `mode` | String *(`"normal"`)* | Blend mode: `multiply`, `mask`, `alpha_mask`, `tint`, or `normal`. |
| `color` | String *(`"white"`)* | Target tint or mask color (`#RGB`, `#RRGGBB`, `#AARRGGBB`, named color, or live rarity ID from `rarities:`). |
| `mask_source` | String *(`"grayscale"`)* | Channel sampled by `mask` mode: `grayscale` (luminance) or `alpha` (transparency). |
| `opacity` | Number *(`1.0`)* | Opacity multiplier from `0.0` (invisible) to `1.0` (opaque). |
| `invert` | Boolean *(`false`)* | Inverts mask intensity (white becomes transparent, black becomes colored). |

---

## 4. Technical & Uniform Drafting Grids (`grid:`)

The grid layer provides the authentic engineering blueprint aesthetic. You can switch between the classic **technical** drafting grid (32px major axes with ruler ticks and focal reticle) and an edge-to-edge **uniform** pixel grid with customizable cell spacing and opacity.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  precision_machined_pickaxe:
    blueprint: DIAMOND_PICKAXE
    name: "<aqua><bold>Precision Machined Pickaxe</bold></aqua>"
    map:
      theme: "technical"
      grid:
        show: true             # Draw grid lines (shorthand: grid: false hides all grid elements)
        style: "uniform"       # technical (32px axes + focal aperture) | uniform (edge-to-edge pixel grid)
        cell_size: 8           # Cell spacing in pixels (4..32) when style: "uniform"
        opacity: 0.45          # Grid alpha opacity (0.0..1.0)
        color: "#38bdf8"       # Custom grid line color
        ticks: true            # Top and left margin ruler ticks
        ticks_color: "#7dd3fc" # Ruler tick color
        reticle: true          # Central drafting reticle
        reticle_color: "#38bdf8"
```

### Visual Comparison: Grid Configurations

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/grid_full.png" alt="Full Technical Grid" />
    <h4>Full Technical Grid</h4>
    <code>style: "technical", ticks: true, reticle: true</code>
    <p>Enables full drafting linework, margin measurement ticks, and center coordinate crosshairs.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/grid_uniform.png" alt="Uniform Pixel Grid" />
    <h4>Uniform Edge-to-Edge Grid</h4>
    <code>style: "uniform", cell_size: 8, opacity: 0.45</code>
    <p>Draws a crisp repeating pixel grid across the entire canvas with configurable cell spacing and alpha opacity.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/grid_no_ticks.png" alt="Grid Without Ticks" />
    <h4>Grid Without Ruler Ticks</h4>
    <code>ticks: false, reticle: false</code>
    <p>Retains Cartesian grid lines while removing margin ruler marks and center reticle.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/grid_custom_color.png" alt="Custom Colored Grid" />
    <h4>Custom Colored Grid</h4>
    <code>color: "#22c55e"</code>
    <p>Overrides grid line colors with any hex or named palette color (e.g. emerald <code>#22c55e</code>).</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/grid_hidden.png" alt="Hidden Grid" />
    <h4>Hidden Grid (Smooth Canvas)</h4>
    <code>grid: false</code>
    <p>Completely disables the grid layer for a clean, uninterrupted background texture.</p>
  </div>

</div>

### Grid Properties Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `show` | Boolean | `true` | Whether grid lines are drawn across the canvas. Accepts shorthand `grid: false`. |
| `style` | String | `"technical"` | `technical` (32px architectural axes and focal aperture) or `uniform` (edge-to-edge repeating pixel grid). |
| `cell_size` | Integer (`4..32`) | `8` | Pixel spacing per grid cell when `style: "uniform"`. |
| `opacity` | Number (`0.0..1.0`) | `1.0` | Alpha transparency multiplier blended onto the background canvas. |
| `color` | String | `"default"` | Grid line color (`#RGB`/`#RRGGBB`/`#AARRGGBB`, named color, or rarity ID). Inherits from theme preset if `"default"`. |
| `ticks` | Boolean | `true` | Whether ruler measurement calibration ticks are drawn along the top and left margins. |
| `ticks_color` | String | `"default"` | Ruler measurement tick mark color. |
| `reticle` | Boolean | `true` | Whether the central drafting reticle and crosshairs are rendered. |
| `reticle_color` | String | `"default"` | Drafting reticle color. |

---

## Built-In Themes Reference

If you prefer to use pre-calibrated themes rather than custom PNGs or granular grid overrides, visit the **[Map Blueprints & Theme Presets Gallery](../authoring/map-themes.md)** to explore all built-in themes (such as Steel, Verdigris, Technical, Royal, Amethyst, and Rainbow variants).
