!!! tip "Supporter Feature (Extended Edition)"
    Multi-color typography gradients, directional gradient angles, item sprite scaling (1x to 4x), and procedural item contour glows are exclusive to **CraftingBlueprints Extended** (Supporter Edition). On the free base edition, blueprints render maps cleanly using built-in theme presets (`map: { theme: <name> }`). See [Map Blueprints & Themes](../authoring/map-themes.md).

# Typography, Scaling & Item Contours

The nameplate banner (Layer 6) and central item sprite (Layer 3) ensure your blueprints are instantly legible, visually punchy, and aesthetically balanced. **CraftingBlueprints Extended** includes a dithered typography engine, directional linear gradients, item sprite scaling up to 4x, and procedural contour glows.

---

## 1. Title Typography Banner (`title:`)

The title banner spans across the bottom margin of the map canvas, displaying the formatted schematic name.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  radiant_dawn_mace:
    blueprint: DIAMOND_SWORD
    name: "<gradient:#FF0077:#7700FF><bold>Radiant Dawn Mace</bold></gradient>"
    map:
      theme: "royal"
      title:
        show: true
        text: "Radiant Dawn Mace"
        color: "gradient:#FF0077:#7700FF:45:1.2"   # 45-degree angle with 1.2 spread
        shadow: true                               # 1px text drop shadow
        banner: true                               # Dark backing plaque
        banner_color: "default"                    # Backing plaque fill color
```

### Visual Comparison: Typography Modes & Banners

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/title_solid.png" alt="Solid Gold Typography" />
    <h4>Solid Palette Color</h4>
    <code>color: "gold"</code>
    <p>Renders crisp, high-contrast text using a single solid hex or named palette color.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_gradient_h.png" alt="Horizontal Gradient Typography" />
    <h4>Horizontal Linear Gradient</h4>
    <code>color: "gradient:#00AAFF:#00FFAA"</code>
    <p>Smooth color transition melting horizontally from Cyan to Mint across letter glyphs.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_gradient_diag.png" alt="Diagonal Gradient Typography" />
    <h4>Diagonal Gradient & Spread</h4>
    <code>color: "gradient:#FF0077:#7700FF:45:1.2"</code>
    <p>Directional 45-degree diagonal gradient with 1.2 dispersion spread for smooth, soft color fusion.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_rainbow.png" alt="Rainbow Typography" />
    <h4>Continuous Chromatic Rainbow</h4>
    <code>color: "rainbow"</code>
    <p>Vibrant 8-stop chromatic rainbow sweep applied dynamically across the entire title string.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_no_banner.png" alt="Frameless Typography" />
    <h4>Frameless (No Backing Banner)</h4>
    <code>banner: false</code>
    <p>Disables the semi-transparent dark backing plaque, rendering typography directly over the canvas.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_shadow_off.png" alt="Unshadowed Typography" />
    <h4>Flat Typography (No Shadow)</h4>
    <code>shadow: false</code>
    <p>Disables the 1px text drop shadow for a clean, flat minimalist appearance.</p>
  </div>

</div>

### Gradient Syntax & Dispersion Tuning

You can customize the angle and dispersion of any title gradient using the following syntax:

```
color: "gradient:<color1>:<color2>[:<color3>...][:<angle>][:<spread>]"
```

- **Angle (`:<angle>`)**: Direction of color flow in degrees:
  - `0`: Horizontal left-to-right (default).
  - `90`: Vertical top-to-bottom.
  - `45`: Diagonal sweep from bottom-left to top-right.
- **Spread / Dispersion (`:<spread>`)**: How far the color transition stretches across the text width:
  - `1.0`: Standard full-width transition across the text bounding box.
  - `0.5`: **Concentrated**: Transition is compressed into the center, leaving solid outer bounds.
  - `1.5` or `2.0`: **Expanded**: Transition extends wider than the text, creating a subtle, gentle color fusion.

### Automatic MiniMessage Color Synchronization
If `title.color` is omitted or set to `default`, CraftingBlueprints **automatically inspects the blueprint's `name:` field**. If your display name uses MiniMessage `<gradient:...>` or `<rainbow>` tags, the map title automatically synchronizes its colors without needing duplicate configuration.

### Dynamic Placeholders
The `title.text` field supports dynamic placeholders:
- `%blueprint_name%` / `%bname%`: Evaluates to the formatted display name.
- `{blueprint_target}`: Evaluates to the target item material or custom item key.

---

## 2. Central Item Sprite Scaling (`icon_scale`)

The central item sprite (Layer 3) represents the schematic's target craft. Using `icon_scale`, you can scale the sprite from a compact miniature up to a dominant hero focal point.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
map:
  theme: "steel"
  icon_scale: 3            # 1 = 16x16, 2 = 32x32, 3 = 48x48, 4 = 64x64
  drop_shadow: true        # Renders an ambient drop shadow behind the item
```

### Visual Comparison: Icon Scaling Steps

<div class="theme-grid-4">

  <div class="theme-card">
    <img src="../assets/images/extended/scale_1x.png" alt="Icon Scale 1x" />
    <h4>Scale 1 (16x16)</h4>
    <code>icon_scale: 1</code>
    <p>1:1 native pixel miniature. Leaves maximum room for background art.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/scale_2x.png" alt="Icon Scale 2x" />
    <h4>Scale 2 (32x32)</h4>
    <code>icon_scale: 2</code>
    <p>Standard compact sprite with crisp pixel edges.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/scale_3x.png" alt="Icon Scale 3x" />
    <h4>Scale 3 (48x48)</h4>
    <code>icon_scale: 3</code>
    <p>Balanced default scale for most weapon and armor schematics.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/scale_4x.png" alt="Icon Scale 4x" />
    <h4>Scale 4 (64x64)</h4>
    <code>icon_scale: 4</code>
    <p>Oversized hero focal sprite for legendary and mythic rewards.</p>
  </div>

</div>

---

## 3. Procedural Item Silhouette Contours (`item_outline:`)

Dark backgrounds (such as dark basalt, volcanic slate, or obsidian) can cause dark item sprites (such as Netherite weapons, bows, or dark armor) to blend into the canvas.

**CraftingBlueprints Extended** solves this with procedural item silhouette contours, wrapping the item in a glowing aura or crisp border.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  shadow_reaper_blade:
    blueprint: NETHERITE_SWORD
    name: "<dark_purple><bold>Shadow Reaper Blade</bold></dark_purple>"
    map:
      theme: "dark"
      item_outline:
        enabled: true
        width: 2               # Thickness in pixels (1 to 8)
        color: "gold"          # "gold" | "cyan" | "rainbow" | "gradient:#FF0055:#7700FF:45"
        opacity: 0.90          # Base opacity (0.0 to 1.0)
        attenuation: 0.0       # Radial falloff (0.0 = sharp, 1.0 = soft feathered fade)
```

### Visual Comparison: Item Contour Modes

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/outline_none.png" alt="Without Contour" />
    <h4>Without Contour (Low Contrast)</h4>
    <code>enabled: false</code>
    <p>Dark item sprites blend into dark slate or carbon backgrounds, reducing legibility.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/outline_solid_gold.png" alt="Solid Gold Contour" />
    <h4>Solid Gold 2px Contour</h4>
    <code>width: 2, attenuation: 0.0</code>
    <p>Crisp 2px solid border providing maximum contrast and sharp pixel-art definition.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/outline_feathered_cyan.png" alt="Feathered Cyan Glow" />
    <h4>Feathered Cyan 3px Glow</h4>
    <code>width: 3, attenuation: 0.8</code>
    <p>Soft procedural radial glow where outer pixels smoothly fade into the background.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/outline_gradient.png" alt="Gradient Contour" />
    <h4>Directional Linear Gradient</h4>
    <code>color: "gradient:#FF0077:#7700FF:45"</code>
    <p>Wraps the item silhouette in a continuous multi-stop color gradient.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/outline_rainbow.png" alt="Polar Rainbow Halo" />
    <h4>Polar Rainbow Halo</h4>
    <code>color: "rainbow"</code>
    <p>Surrounds the item in an 8-stop circular rainbow halo (cyan, gold, rose, violet).</p>
  </div>

</div>

### Item Outline Properties Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `enabled` | Boolean | `false` | Enables or disables the procedural silhouette contour. |
| `width` | Integer ($1..8$) | `2` | Contour thickness in pixels. Recommended: `1` or `2` for crisp balance. |
| `color` | String | `"gold"` | Contour color: hex (`#ffd700`), named color (`cyan`), gradient (`gradient:...`), or `rainbow`. |
| `opacity` | Number ($0.0..1.0$) | `0.8` | Overall base opacity of the contour against the canvas. |
| `attenuation` | Number ($0.0..1.0$) | `0.0` | Radial falloff factor. `0.0` creates a sharp solid border; `0.8` creates a soft feathered glow. |

---

## Complete Map Configuration Reference

Below is a complete copy-paste blueprint showcasing all `map:` options working together in harmony:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  grandmaster_broadsword:
    blueprint: NETHERITE_SWORD
    name: "<gold><bold>Grandmaster Broadsword</bold></gold>"
    permanent: true
    map:
      enabled: true
      theme: "royal"
      icon_scale: 3
      drop_shadow: true
      
      # Corner frame & color
      frame: "rosette"
      frame_color: "gradient:#facc15:#f59e0b"
      
      # Workstation plaque
      badge: "smithing"
      
      # Authentication stamp
      stamp:
        style: "wax_seal"
        text: "inf2"
        border_color: "gold"
        outline:
          enabled: true
          color: "gold"
          width: 2
          attenuation: 0.5
          
      # Item silhouette contour
      item_outline:
        enabled: true
        width: 2
        color: "gold"
        opacity: 0.85
        attenuation: 0.0
        
      # Bottom typography banner
      title:
        show: true
        text: "Grandmaster Broadsword"
        color: "gradient:#fde047:#f59e0b:45:1.0"
        shadow: true
        banner: true
```
