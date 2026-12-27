!!! tip "Supporter Feature (Extended Edition)"
    Multi-font typography, directional gradient banners, free text layers, custom icon scaling and coordinates, procedural silhouette contours, and package/mystery layout styling are exclusive to **CraftingBlueprints Extended** (Supporter Edition). On the free base edition, blueprints render maps cleanly using built-in theme presets (`map: { theme: <name> }`). See [Map Blueprints & Themes](../authoring/map-themes.md).

# Typography, Scaling, Contours & Custom Layers

The title nameplate, arbitrary free text layers, central item sprite, and package/mystery layouts give your schematics visual clarity and personality. **CraftingBlueprints Extended** exposes all of these through the grouped Canonical v2 `map:` schema—uniformly across **Single**, **Package**, and **Mystery** blueprints.

---

## 1. Title Typography & Banners (`title:`)

The title banner spans across the bottom margin of the map canvas (or any custom vertical `y` position) and supports four built-in pixel fonts, 1×/2× scaling, directional gradients, rainbow sweeps, and customizable backing banners.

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
        text: "{name}"                               # Supports {name} and {id}
        uppercase: false
        color: "gradient:#FF0077:#7700FF:45:1.2"     # 45-degree angle with 1.2 spread
        angle: 45.0                                  # Optional explicit gradient angle
        spread: 1.2                                  # Optional explicit gradient dispersion
        shadow: true                                 # 1px text drop shadow
        y: 104                                       # Vertical Y coordinate (0..120)
        font: "minecraft"                            # minecraft | compact | serif | sans
        scale: 1                                     # 1 (default) | 2 (crisp 2x Nearest-Neighbor)
        banner:                                      # Boolean shorthand (true/false) OR full sub-block
          show: true
          style: "metallic"                          # metallic | flat | clean
          background_color: "default"
          border_color: "default"
          rivet_color: "default"
```

### Visual Comparison: Typography Gradients, Fonts & Banners

<div class="theme-grid-3">

  <div class="theme-card">
    <img src="../assets/images/extended/title_solid.png" alt="Solid Gold Typography" />
    <h4>Solid Palette Color</h4>
    <code>title.color: "gold"</code>
    <p>High-contrast single hex or named palette color across all glyphs.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_gradient_h.png" alt="Horizontal Gradient Typography" />
    <h4>Horizontal Linear Gradient</h4>
    <code>color: "gradient:#00AAFF:#00FFAA"</code>
    <p>Smooth horizontal color transition across the title text span.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_gradient_diag.png" alt="Diagonal Gradient Typography" />
    <h4>Diagonal Gradient & Spread</h4>
    <code>color: "gradient:#FF0077:#7700FF:45:1.2"</code>
    <p>Custom 45° angle with 1.2 dispersion spread for a wide, soft color blend.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_rainbow.png" alt="Rainbow Typography" />
    <h4>Continuous Chromatic Rainbow</h4>
    <code>title.color: "rainbow"</code>
    <p>8-stop chromatic rainbow sweep dynamically mapped across letter glyphs.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_font_compact.png" alt="Compact Pixel Font" />
    <h4>Compact 3×5 Pixel Font</h4>
    <code>title.font: "compact"</code>
    <p>Compact 3×5 pixel font ideal for long item titles and short labels.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_font_serif.png" alt="Royal Serif Font" />
    <h4>Serif Display Font</h4>
    <code>title.font: "serif"</code>
    <p>Ornate RPG serif glyphs crafted for ancient grimoires, relics, and royal blueprints.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_font_sans.png" alt="Clean Sans Font & Flat Banner" />
    <h4>Clean Sans & Flat Banner</h4>
    <code>font: "sans", banner.style: "flat"</code>
    <p>Modern geometric sans-serif paired with a sleek flat banner backing.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_no_banner.png" alt="Frameless Typography" />
    <h4>Frameless (No Backing Banner)</h4>
    <code>title.banner: false</code>
    <p>Removes the dark backing plaque, rendering text directly on the canvas.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/title_shadow_off.png" alt="Unshadowed Typography" />
    <h4>Flat Typography (No Shadow)</h4>
    <code>title.shadow: false</code>
    <p>Disables the 1px text drop shadow for a completely flat typography style.</p>
  </div>

</div>

### Color, Gradient & Rainbow Syntax

All map color properties accept canonical solid colors, gradients, or rainbow keywords:

- **Solid Colors**: `#RGB`, `#RRGGBB`, `#AARRGGBB`, calibrated US-spelling named colors (`gold`, `cyan`, `gray`, `emerald`, etc.), or live rarity IDs defined under `rarities:` in `config.yml`.
- **Linear Gradients**:
  ```text
  color: "gradient:<color1>:<color2>[:<color3>...][:<angle>][:<spread>]"
  ```
  - **Angle (`:<angle>`)**: Direction of color flow in degrees (`0` = horizontal left-to-right, `90` = vertical top-to-bottom, `45` = diagonal).
  - **Spread / Dispersion (`:<spread>`)**: Controls transition width (`1.0` = standard full width, `0.5` = concentrated center transition, `1.5`–`2.0` = wide soft blend).
- **Rainbow**: `rainbow` (and `rainbow_linear` for linear sweeps), with optional angle and spread (`rainbow:45:1.5`).

### Automatic MiniMessage Color Synchronization
If `title.color` is omitted or set to `default`, CraftingBlueprints **automatically inspects the blueprint's `name:` field**. If your display name uses MiniMessage `<gradient:...>` or `<rainbow>` tags, the map title inherits those exact colors without duplicate configuration.

### Supported Title Placeholders
- `{name}`: Formatted display name of the blueprint.
- `{id}`: Unique blueprint catalog identifier.

---

## 2. Central Item Sprite & Scaling (`icon:`)

The `icon:` block governs the central item graphic—allowing you to scale sprites from 1× to 4×, reposition (`x`, `y`), swap in a custom PNG (`icon.image`), hide the icon (`icon.show: false`), toggle drop shadows (`icon.shadow`), and wrap the silhouette in a glowing contour (`icon.outline`).

!!! tip "Automatic Blueprint Icon Discovery"
    If you place a PNG named `<blueprint_id>.png` inside `plugins/CraftingBlueprints/images/blueprints/`, CraftingBlueprints automatically uses it as the blueprint's primary icon without needing `icon.image:` in YAML! Explicit `icon.image:` takes highest precedence.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  excalibur_blade:
    blueprint: DIAMOND_PICKAXE
    map:
      theme: "steel"
      icon:
        show: true                     # false hides the central item icon
        # image: "custom/excalibur.png" # Optional custom PNG relative to images/
        scale: 3                       # 1 (16px) | 2 (32px, default) | 3 (48px) | 4 (64px)
        x: 64                          # Optional center X (0..128, default: 64)
        y: 56                          # Optional center Y (0..128, default: 56)
        shadow: true                   # Ambient drop shadow behind icon
```

### Visual Comparison: Icon Scaling Steps

<div class="theme-grid-4">

  <div class="theme-card">
    <img src="../assets/images/extended/scale_1x.png" alt="Icon Scale 1x" />
    <h4>Scale 1 (16×16)</h4>
    <code>icon.scale: 1</code>
    <p>16×16 1:1 pixel miniature, preserving maximum background canvas space.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/scale_2x.png" alt="Icon Scale 2x" />
    <h4>Scale 2 (32×32)</h4>
    <code>icon.scale: 2</code>
    <p>32×32 compact sprite with clean nearest-neighbor scaling.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/scale_3x.png" alt="Icon Scale 3x" />
    <h4>Scale 3 (48×48)</h4>
    <code>icon.scale: 3</code>
    <p>48×48 balanced display size for weapons, tools, and armor.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/scale_4x.png" alt="Icon Scale 4x" />
    <h4>Scale 4 (64×64)</h4>
    <code>icon.scale: 4</code>
    <p>64×64 oversized focal hero display for legendary and mythic items.</p>
  </div>

</div>

---

## 3. Procedural Item Silhouette Contours (`icon.outline:`)

Dark backgrounds (such as basalt, volcanic slate, or obsidian) can cause dark item sprites (such as Netherite weapons or dark armor) to blend into the canvas. Wrap any icon in a solid border or feathered glowing aura with `icon.outline:`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  shadow_reaper_blade:
    blueprint: NETHERITE_SWORD
    name: "<dark_purple><bold>Shadow Reaper Blade</bold></dark_purple>"
    map:
      theme: "dark"
      icon:
        scale: 3
        shadow: true
        outline:
          show: true
          width: 2               # Thickness in pixels (1 to 8)
          color: "gold"          # "gold" | "cyan" | "rainbow" | "gradient:#FF0055:#7700FF:45" | "#hex"
          opacity: 0.90          # Base opacity (0.0 to 1.0)
          attenuation: 0.0       # Radial falloff (0.0 = sharp solid, 1.0 = soft feathered fade)
```

### Visual Comparison: Item Contour Modes

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/outline_none.png" alt="Without Contour" />
    <h4>Without Contour (Low Contrast)</h4>
    <code>icon.outline.show: false</code>
    <p>Default without contour; dark items can blend into dark canvas backgrounds.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/outline_solid_gold.png" alt="Solid Gold Contour" />
    <h4>Solid Gold 2px Contour</h4>
    <code>width: 2, attenuation: 0.0</code>
    <p>Solid 2px border providing maximum contrast definition on dark canvases.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/outline_feathered_cyan.png" alt="Feathered Cyan Glow" />
    <h4>Feathered Cyan 3px Glow</h4>
    <code>width: 3, attenuation: 0.8</code>
    <p>Soft radial aura where outer contour pixels fade smoothly into the background.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/outline_gradient.png" alt="Gradient Contour" />
    <h4>Directional Linear Gradient</h4>
    <code>color: "gradient:#FF0077:#7700FF:45"</code>
    <p>Directional multi-color gradient wrapped around the item silhouette.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/outline_rainbow.png" alt="Polar Rainbow Halo" />
    <h4>Polar Rainbow Halo</h4>
    <code>color: "rainbow"</code>
    <p>Continuous 8-stop polar angular rainbow aura circling the item.</p>
  </div>

</div>

### Item Outline Properties Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `show` | Boolean | `false` | Enables or disables the procedural silhouette contour. Accepts shorthand `outline: false`. |
| `width` | Integer (`1..8`) | `2` | Contour thickness in pixels. Recommended: `1` or `2` for crisp balance. |
| `color` | String | `"gold"` | Contour color: solid (`#RGB`, `#RRGGBB`, `#AARRGGBB`, named color, or rarity ID), gradient (`gradient:...`), `rainbow`, or `rainbow_linear`. |
| `opacity` | Number (`0.0..1.0`) | `0.8` | Overall base opacity of the contour against the canvas. |
| `attenuation` | Number (`0.0..1.0`) | `0.0` | Radial falloff factor (`0.0` = sharp solid border; `0.8` = soft feathered glow). |

---

## 4. Arbitrary Free Text Layers (`texts:`)

Add custom subtitles, rarity tags, seasonal stamps, or coordinate callouts anywhere on the 128×128 canvas using `map.texts:`. Each layer supports independent alignment, font family, scale (`1..3`), optional pill background/border, dynamic placeholders (`{name}`, `{id}`, `{uses}`, `{time}`, `{level}`, `{level_roman}`), and embedded pixel-art infinity glyphs (`∞`).

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  sovereign_blade:
    blueprint: NETHERITE_SWORD
    name: "<gold><bold>Sovereign Blade</bold></gold>"
    permanent: true
    map:
      theme: "royal"
      texts:
        - text: "TIER V RELIC"
          x: 64
          y: 24
          align: "center"               # left | center | right
          color: "#FDE047"
          shadow: true
          scale: 1                      # 1..3
          font: "compact"               # minecraft | compact | serif | sans
          uppercase: true
          background_color: "#140F05"   # Optional pill fill
          border_color: "#EAB308"       # Optional 1px pill border
        - text: "BOUND ∞"
          x: 64
          y: 90
          align: "center"
          color: "#38BDF8"
          font: "compact"
```

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/texts_free_layers.png" alt="Free Text Layers Example" />
    <h4>Arbitrary Free Text Layers</h4>
    <code>map.texts: [...]</code>
    <p>Renders custom positioned callouts with optional bordered pills, compact typography, and crisp <code>∞</code> glyphs.</p>
  </div>

</div>

---

## 5. Package, Header & Mystery Emblem Styling (`header:`, `package_grid:`, `mystery:`)

Package bundles and Mystery scrolls inherit full Canonical v2 map customization—including `title:`, `frame:`, `stamp:`, `texts:`, and dedicated blocks for top-left header tabs, miniature package grids, and arcane mystery emblems:

### Top-Left Header Tab (`header:`)
Enabled by default on `packages:` and `mysteries:` (and opt-in on `singles:`):
```yaml
# yaml-language-server: $schema=./blueprint.schema.json
packages:
  arcane_pack:
    name: "<gold><bold>Arcane Pack</bold></gold>"
    blueprints:
      - DIAMOND_SWORD
    map:
      header:
        show: true
        text: "ARCANE PACK"   # Supports {name}, {id}
        color: "#EAB308"
```

### Package Miniature Grid (`package_grid:`)
Customizes the miniature item showcase grid rendered on `packages:` maps (auto-scaling from 2×2 up to 6×4 slots with `+N` overflow):

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
packages:
  vanguard_netherite_kit:
    name: "<gradient:#FDE047:#E879F9><bold>Netherite Vanguard</bold></gradient>"
    blueprints:
      - NETHERITE_HELMET
      - NETHERITE_CHESTPLATE
      - NETHERITE_LEGGINGS
      - NETHERITE_BOOTS
      - NETHERITE_SWORD
      - NETHERITE_PICKAXE
    map:
      background:
        color: "#1a0e30"
        image: "backgrounds/texture_void_grimoire.png"
      frame:
        style: "double"
        color: "gradient:#e879f9:#facc15"
      header:
        show: true
        text: "VANGUARD"
        color: "#facc15"
      package_grid:
        show: true
        background_color: "#1b1030"
        border_color: "#c084fc"
        overflow_color: "#a855f7"
        overflow_text_color: "#ffffff"
```

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_custom_package.png" alt="Custom Styled Package Grid" />
    <h4>Custom Package Grid</h4>
    <code>package_grid: { background_color, border_color }</code>
    <p>Renders all contained items inside custom-colored miniature slots with matching header tab and frame.</p>
  </div>

</div>

### Mystery Arcane Emblem (`mystery:`)
Customizes the central emblem rendered on `mysteries:` maps (and also respects `icon.shadow`, `icon.outline`, and automatic `images/blueprints/<id>.png` discovery):
```yaml
# yaml-language-server: $schema=./blueprint.schema.json
mysteries:
  arcane_vault_scroll:
    name: "<aqua><bold>Arcane Vault Scroll</bold></aqua>"
    map:
      theme: "astral"
      header:
        show: true
        text: "MYSTERY"
        color: "#22D3EE"
      mystery:
        show: true
        style: "arcane"         # arcane | hex | starburst | clean | none
        ring_radius: 24         # 10..36 px
        ring_color: "#22D3EE"
        dot_color: "#FDE047"
        glow_color: "#0284C7"
        symbol_color: "#FFFFFF"
        symbol: "?"             # "?" renders crisp pixel-art emblem; also supports "★", "!", "∞"
        # image: "icons/chest.png"  # Optional PNG replacing the center symbol
        x: 64
        y: 58
```

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/mystery_arcane_emblem.png" alt="Arcane Mystery Map" />
    <h4>Arcane Ring Emblem</h4>
    <code>mystery.style: "arcane", symbol: "?"</code>
    <p>Upgraded pixel-art mystery emblem with orbital dots, glowing ring, and custom header tab.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/mystery_starburst_emblem.png" alt="Starburst Mystery Map" />
    <h4>Starburst Jackpot Emblem</h4>
    <code>mystery.style: "starburst", symbol: "★"</code>
    <p>Radiant starburst geometry with star glyph for high-tier jackpot crates and boss scrolls.</p>
  </div>

</div>

---

## Complete Canonical v2 Map Configuration Reference

Below is a complete, schema-validated copy-paste blueprint showcasing Canonical v2 `map:` blocks working together, along with its rendered output. For 8 additional style-transforming builds (Cyberpunk, Alchemical Grimoire, Dwarven Forge, Sea Charter, Collector Cards, Packages, and Mysteries), see **[Custom Map Gallery & Style Recipes](custom-map-examples.md)**.

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/grandmaster_complete.png" alt="Grandmaster Broadsword Complete Reference" />
    <h4>Grandmaster Broadsword</h4>
    <code>theme: "royal" + rosette + outline + wax_seal + serif + texts</code>
    <p>Exact rendered output of the complete Canonical v2 configuration below.</p>
  </div>

</div>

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

      # Frame geometry & gradient color
      frame:
        style: "rosette"
        color: "gradient:#facc15:#f59e0b"

      # Central item icon, scale, shadow & silhouette contour
      icon:
        show: true
        scale: 3
        shadow: true
        outline:
          show: true
          width: 2
          color: "gold"
          opacity: 0.85
          attenuation: 0.0

      # Workstation plaque
      badge: "smithing"

      # Authentication stamp
      stamp:
        style: "wax_seal"
        text: "inf2"
        border_color: "gold"
        outline:
          show: true
          color: "gold"
          width: 2
          attenuation: 0.5

      # Bottom typography banner
      title:
        show: true
        text: "Grandmaster Broadsword"
        font: "serif"
        color: "gradient:#fde047:#f59e0b:45:1.0"
        shadow: true
        banner:
          show: true
          style: "metallic"

      # Optional free callout label
      texts:
        - text: "GRANDMASTER"
          x: 64
          y: 22
          align: "center"
          font: "compact"
          color: "#FDE047"
```
