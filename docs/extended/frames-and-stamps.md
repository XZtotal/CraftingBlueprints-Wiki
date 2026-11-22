!!! tip "Supporter Feature (Extended Edition)"
    Custom corner architectural frames, perimeter color gradients, workstation plaques, and bespoke authentication status stamps are exclusive to **CraftingBlueprints Extended** (Supporter Edition). On the free base edition, blueprints render maps cleanly using built-in theme presets (`map: { theme: <name> }`). See [Map Blueprints & Themes](../authoring/map-themes.md).

# Frames, Badges & Status Stamps

The architectural border (Layer 5), workstation badge (Layer 4), and authentication status stamp (Layer 7) frame the schematic and define its in-game legitimacy. **CraftingBlueprints Extended** provides modular corner frame primitives, perimeter color gradients, workstation plaque badges, and an authentication stamp engine.

---

## 1. Corner Architectural Frames (`frame`)

Frames establish the structural geometry of the blueprint. Configured via `map.frame`, the engine renders precision corner ornaments and border insets.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  paladin_claymore:
    blueprint: DIAMOND_SWORD
    name: "<gold><bold>Paladin Sovereign Claymore</bold></gold>"
    map:
      theme: "royal"
      frame: "rosette"         # Corner geometry style
      frame_color: "gold"      # Frame color override
```

### Visual Comparison: Corner Frame Styles

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/frame_bracket.png" alt="Bracket Frame" />
    <h4>Bracket</h4>
    <code>frame: "bracket"</code>
    <p>Hairline L-bracket with a single vertex stud. Clean, modern, minimalist industrial drafting aesthetic.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_chamfer.png" alt="Chamfer Frame" />
    <h4>Chamfer</h4>
    <code>frame: "chamfer"</code>
    <p>Precision 45-degree angled corner cut eliminating harsh right angles. Classic engineering blueprint style.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_diamond.png" alt="Diamond Frame" />
    <h4>Diamond</h4>
    <code>frame: "diamond"</code>
    <p>Elegant border featuring a faceted rhombus jewel stud nestled in each corner with specular highlights.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_runic.png" alt="Runic Frame" />
    <h4>Runic</h4>
    <code>frame: "runic"</code>
    <p>Gothic alchemical lozenge notch with apex relief inspired by ancient spell grimoires and arcane tomes.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_rosette.png" alt="Rosette Frame" />
    <h4>Rosette</h4>
    <code>frame: "rosette"</code>
    <p>Banknote-grade twin vector rosettes in the upper corners with an integrated lower architectural pedestal rail.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_star.png" alt="Star Frame" />
    <h4>Star</h4>
    <code>frame: "star"</code>
    <p>Radiant 4-point starlight nexus stars in top corners with a continuous border rail. Ideal for mythic items.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_none.png" alt="Borderless Frame" />
    <h4>Borderless (None)</h4>
    <code>frame: "none"</code>
    <p>Completely disables corner frames and border insets for clean, edge-to-edge panoramic art.</p>
  </div>

</div>

### Corner Frame Styles Reference

| Frame Key | Geometry & Visual Style | Best Used For |
| :--- | :--- | :--- |
| **`bracket`** | Hairline L-bracket with precision vertex stud | Modern SMP utility tools, Crafter automation, redstone schematics. |
| **`chamfer`** | 45-degree chamfered diagonal beveled notch | Exploration gear, tools, vanilla survival weapons. |
| **`diamond`** | Rhombus jewel stud with specular highlight | Rare weapons, prestige gear, economy rewards. |
| **`runic`** | Gothic alchemical apex relief with etched lozenges | Arcane magic, dark fantasy gear, enchanting blueprints. |
| **`rosette`** | Banknote-grade vector rosettes & pedestal rail | Imperial sovereign gear, legendary weapons, server milestone rewards. |
| **`star`** | 4-point nexus star with border rails | Mythic weapons, end-game seasonal loot, celestial artifacts. |
| **`none`** | Zero border or corner ornaments | Edge-to-edge custom pixel art and panoramic artwork. |

---

## 2. Frame Colors & Perimeter Gradients (`frame_color`)

You can override the frame's color using hex colors, named palette colors, directional color gradients, or continuous chromatic rainbow sweeps.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
map:
  frame: "rosette"
  frame_color: "gradient:#00AAFF:#00FFAA"   # Continuous gradient from Cyan to Mint
```

### Visual Comparison: Frame Color Modes

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/frame_color_hex.png" alt="Hex Color Frame" />
    <h4>Solid Hex / Named Color</h4>
    <code>frame_color: "#facc15"</code>
    <p>Applies a solid color tint (hex or named color like <code>gold</code> or <code>cyan</code>) across all frame linework.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_color_gradient.png" alt="Gradient Frame" />
    <h4>Continuous Perimeter Gradient</h4>
    <code>frame_color: "gradient:#00AAFF:#00FFAA"</code>
    <p>Renders a smooth multi-color transition along the entire perimeter border of the schematic.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_color_rainbow.png" alt="Rainbow Frame" />
    <h4>Chromatic Rainbow Sweep</h4>
    <code>frame_color: "rainbow"</code>
    <p>Wraps a vibrant 8-stop chromatic rainbow around the entire outer frame and corner ornaments.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/border_custom_colors.png" alt="Bespoke Border Colors" />
    <h4>Bespoke Inner & Outer Borders</h4>
    <code>border.outer_color: "#38bdf8"</code>
    <p>Customize the outer and inner hairline rules independently via the <code>border:</code> block.</p>
  </div>

</div>

---

## 3. Workstation Plaque Badges (`badge`)

Workstation badges (Layer 4) are anchored in the top-left corner, displaying an engraved metallic plaque that communicates which crafting station is required to execute the schematic.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
map:
  theme: "forge"
  badge: "smithing"       # Renders a smithing table workstation plaque
```

### Visual Comparison: Workstation Badges

<div class="theme-grid-3">

  <div class="theme-card">
    <img src="../assets/images/extended/badge_crafting.png" alt="Crafting Table Badge" />
    <h4>Crafting Table</h4>
    <code>badge: "crafting"</code>
    <p>Engraved plaque with 3x3 Crafting Table icon.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_smithing.png" alt="Smithing Table Badge" />
    <h4>Smithing Table</h4>
    <code>badge: "smithing"</code>
    <p>Engraved plaque with Smithing Table icon.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_furnace.png" alt="Furnace Badge" />
    <h4>Smelting Furnace</h4>
    <code>badge: "furnace"</code>
    <p>Engraved plaque with Smelting Furnace icon.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_brewing.png" alt="Brewing Stand Badge" />
    <h4>Brewing Stand</h4>
    <code>badge: "brewing"</code>
    <p>Engraved plaque with Brewing Stand icon.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_anvil.png" alt="Anvil Badge" />
    <h4>Anvil & Repair</h4>
    <code>badge: "anvil"</code>
    <p>Engraved plaque with Anvil icon.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_none.png" alt="Badge None" />
    <h4>Disabled (None)</h4>
    <code>badge: "none"</code>
    <p>Disables the plaque for a clean corner.</p>
  </div>

</div>

### Supported Badge Identifiers

- `crafting`: Standard 3x3 Crafting Table.
- `smithing`: Smithing Table netherite and armor trim upgrades.
- `furnace`: Smelting Furnaces, Smokers, Blast Furnaces, or Campfires.
- `brewing`: Brewing Stand potion alchemy.
- `anvil`: Anvils and repair operations.
- `none`: Disables the top-left badge.

---

## 4. Authentication Status Stamps (`stamp`)

Status stamps (Layer 7) are anchored in the top-right corner, immediately communicating the blueprint's durability mode, lifetime, or remaining craft uses.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  royal_paladin_blade:
    blueprint: NETHERITE_SWORD
    name: "<gold><bold>Royal Paladin Blade</bold></gold>"
    permanent: true
    map:
      theme: "royal"
      stamp:
        style: "wax_seal"
        text: "ROYAL"
        border_color: "gold"
        x: 96                 # Custom horizontal anchor (0..128)
        y: 8                  # Custom vertical anchor (0..128)
        outline:
          enabled: true       # Glowing procedural outline around the stamp
          width: 2            # Thickness in pixels (1..8)
          color: "gold"       # Outline color
          attenuation: 0.5    # Radial soft falloff
```

### Visual Comparison: Status Stamp Styles

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_wax_seal.png" alt="Wax Seal Stamp" />
    <h4>Imperial Wax Seal</h4>
    <code>style: "wax_seal"</code>
    <p>Tactile circular wax seal with beveled rim, drop shadow, and customizable 1 to 4 letter text.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_infinity.png" alt="Infinity Lemniscate Stamp" />
    <h4>Infinity Lemniscate Badge</h4>
    <code>text: "inf2"</code>
    <p>Carved 3D wax relief displaying the mathematical infinity symbol. Standard for permanent blueprints.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_clock.png" alt="Temporal Clock Stamp" />
    <h4>Temporal Clock Capsule</h4>
    <code>style: "clock"</code>
    <p>Rounded stadium pill with miniature pocket-watch icon and formatted duration (e.g. <code>24h</code>, <code>7d</code>).</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_box.png" alt="Limited Uses Box Stamp" />
    <h4>Limited Uses Box</h4>
    <code>style: "box"</code>
    <p>High-contrast slate badge displaying remaining craft uses (e.g. <code>+10</code>, <code>+5</code>, <code>+1</code>).</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_plaque.png" alt="Metallic Plaque Stamp" />
    <h4>Metallic Plaque</h4>
    <code>style: "plaque"</code>
    <p>Crisp 1px bordered slate plaque backing with custom authentication text.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_uses_seal.png" alt="Craft Limited Wax Seal" />
    <h4>Craft-Limited Wax Seal</h4>
    <code>style: "uses_seal"</code>
    <p>Circular wax seal displaying craft usage count (e.g. <code>3x</code>, <code>1x</code>).</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_repositioned.png" alt="Repositioned Stamp" />
    <h4>Custom Coordinates Anchor</h4>
    <code>x: 8, y: 8</code>
    <p>Override the default top-right anchor by specifying exact <code>x</code> and <code>y</code> pixel coordinates (0 to 128).</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_outline_glow.png" alt="Stamp Glowing Contour" />
    <h4>Glowing Stamp Contour</h4>
    <code>outline.enabled: true</code>
    <p>Surrounds the stamp badge with a procedural colored contour outline and radial falloff glow.</p>
  </div>

</div>

### Stamp Properties Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `show` | Boolean | `true` | Whether the watermark stamp is drawn. |
| `style` | String | `"wax_seal"` | Stamp visual style: `wax_seal`, `clock`, `box`, `plaque`, `uses_seal`, or `none`. |
| `text` | String | Auto | Stamp text or duration string (e.g. `24h`, `PERM`, `inf2`, `+10`). |
| `border_color` | String | Theme | Stamp perimeter rule or wax rim color (hex or named color). |
| `text_color` | String | `"white"` | Stamp inner typography color. |
| `background_color` | String | Slate | Custom stamp plaque background color. |
| `clock_color` | String | Cyan | Pocket-watch icon accent color (for `style: clock`). |
| `x` | Integer | `-1` (Auto) | Custom X horizontal anchor position on the 128x128 canvas (0..128). |
| `y` | Integer | `-1` (Auto) | Custom Y vertical anchor position on the 128x128 canvas (0..128). |
| `outline` | Object | `null` | Procedural contour outline around the stamp (`enabled`, `width`, `color`, `opacity`, `attenuation`). |
