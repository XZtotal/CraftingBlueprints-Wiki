!!! tip "Supporter Feature (Extended Edition)"
    Custom corner frames, custom PNG frames and badges, perimeter color gradients, custom status stamps, and customized level badge themes are exclusive to **CraftingBlueprints Extended**. On the free Base Edition, blueprints render maps cleanly using built-in theme presets (`map: { theme: <name> }`). See [Map Blueprints & Themes](../authoring/map-themes.md).

# Frames, Badges, Level Badges & Status Stamps

The architectural frame, workstation badge, enchantment/potion level badge, and authentication status stamp define the silhouette, station identity, tier cap, and legitimacy of every map schematic. **CraftingBlueprints Extended** exposes full Canonical v2 control over each component—including custom PNG overrides for frames, workstation plaques, status stamps, and level badges.

---

## 1. Corner Architectural Frames (`frame:`)

Frames establish the structural geometry of the blueprint. `map.frame` accepts `false` to hide the frame, a shorthand style string (`frame: "rosette"`), or a full configuration block with custom colors, corner highlights, or a 128×128 PNG frame overlay.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  paladin_claymore:
    blueprint: DIAMOND_SWORD
    name: "<gold><bold>Paladin Sovereign Claymore</bold></gold>"
    map:
      theme: "royal"
      frame:
        style: "rosette"          # bracket | chamfer | diamond | runic | rosette | star | clean | double
        color: "gold"             # Hex, named color, "rainbow", or "gradient:#c1:#c2"
        corner_color: "#FFFFFF"   # Optional corner stud/accent override (used by clean & double frames)
        # image: "frames/royal_custom_frame.png"  # Optional 128x128 custom PNG frame overlay
```

### Visual Comparison: Corner Frame Styles

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/frame_bracket.png" alt="Bracket Frame" />
    <h4>Bracket</h4>
    <code>frame: "bracket"</code>
    <p>Clean, minimalist corner brackets for modern SMP utilities and Crafter automation schematics.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_chamfer.png" alt="Chamfer Frame" />
    <h4>Chamfer</h4>
    <code>frame: "chamfer"</code>
    <p>Classic 45° beveled engineering cuts for survival tools, weapons, and exploration gear.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_diamond.png" alt="Diamond Frame" />
    <h4>Diamond</h4>
    <code>frame: "diamond"</code>
    <p>Faceted corner rhombus studs for rare weapons, tier progression, and economy items.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_runic.png" alt="Runic Frame" />
    <h4>Runic</h4>
    <code>frame: "runic"</code>
    <p>Gothic alchemical relief for enchanted gear, spell tomes, and dark fantasy recipes.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_rosette.png" alt="Rosette Frame" />
    <h4>Rosette</h4>
    <code>frame: "rosette"</code>
    <p>Ornamental corner rosettes with a lower pedestal rail for legendary weapons and boss gear.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_star.png" alt="Star Frame" />
    <h4>Star</h4>
    <code>frame: "star"</code>
    <p>Radiant 4-point celestial star corners for mythic and seasonal event rewards.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_clean.png" alt="Clean Frame" />
    <h4>Clean</h4>
    <code>frame: "clean"</code>
    <p>Crisp 1px modern perimeter border with optional contrasting <code>frame.corner_color</code> studs.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_double.png" alt="Double Frame" />
    <h4>Double</h4>
    <code>frame: "double"</code>
    <p>Dual concentric architectural rails with customizable <code>frame.corner_color</code> accents.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_none.png" alt="Borderless Frame" />
    <h4>Borderless (Disabled)</h4>
    <code>frame: false</code>
    <p>Removes all border elements for unobstructed edge-to-edge custom pixel art.</p>
  </div>

</div>

### Frame Properties Reference

| Property | Type *(Default)* | Description |
| :--- | :--- | :--- |
| `frame.show` | Boolean *(`true`)* | Set `false` (or `frame: false`) to hide the frame layer. |
| `frame.style` | String *(Theme)* | Geometry: `bracket`, `chamfer`, `diamond`, `runic`, `rosette`, `star`, `clean`, or `double`. |
| `frame.color` | String *(Theme)* | Solid color (`#RGB`, `#RRGGBB`, `#AARRGGBB`, calibrated US-spelling named color, or live rarity ID from `rarities:`), gradient (`gradient:#00AAFF:#00FFAA`), `rainbow`, or `rainbow_linear`. |
| `frame.corner_color` | String *(Auto)* | Contrasting corner stud/accent color for `clean` and `double` frames. |
| `frame.image` | String *(`null`)* | Optional 128×128 transparent PNG overlay (relative to `images/`) rendered on the frame layer. |

---

## 2. Frame Colors, Gradients & Drafting Borders (`frame.color` & `border:`)

Override frame linework with canonical solid colors (`#RGB`, `#RRGGBB`, `#AARRGGBB`, calibrated US-spelling named colors such as `gold`, `cyan`, `gray`, or live rarity IDs from `rarities:`), continuous perimeter gradients (`gradient:<c1>:<c2>...`), or rainbow sweeps (`rainbow` / `rainbow_linear`). You can also pair frames with independent `border:` inner and outer hairline rules on both themed canvases and custom PNG backgrounds:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  prism_blade:
    blueprint: DIAMOND_SWORD
    map:
      theme: "steel"
      frame:
        style: "rosette"
        color: "gradient:#00AAFF:#00FFAA"   # Continuous gradient from Cyan to Mint
      border:
        show: true
        outer_color: "#38bdf8"
        inner_color: "#0369a1"
        corner_brackets: true
        corner_ticks: true
```

### Visual Comparison: Frame Color Modes & Borders

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/frame_color_hex.png" alt="Hex Color Frame" />
    <h4>Solid Hex / Named Color</h4>
    <code>frame.color: "#facc15"</code>
    <p>Single hex (<code>#facc15</code>) or named color (<code>gold</code>, <code>cyan</code>) applied to all frame linework.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_color_gradient.png" alt="Gradient Frame" />
    <h4>Continuous Perimeter Gradient</h4>
    <code>frame.color: "gradient:#00AAFF:#00FFAA"</code>
    <p>Smooth color transition along outer border rules between two or more hex colors.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/frame_color_rainbow.png" alt="Rainbow Frame" />
    <h4>Chromatic Rainbow Sweep</h4>
    <code>frame.color: "rainbow"</code>
    <p>Dynamic 8-stop chromatic rainbow sweep mapped continuously around the outer frame.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/border_custom_colors.png" alt="Custom Border Colors" />
    <h4>Custom Inner &amp; Outer Borders</h4>
    <code>border.outer_color: "#38bdf8"</code>
    <p>Customize outer and inner hairline rule colors independently via <code>border:</code> on any background.</p>
  </div>

</div>

---

## 3. Workstation Plaque Badges (`badge:`)

Workstation badges are anchored in the top-left corner (or any custom `x`, `y` coordinate), communicating which crafting station is required for the schematic. `map.badge` accepts a shorthand station name (`"crafting"`, `"enchant_table"`, `"stonecutter"`), a `.png` image path, `false`/`"none"`, or a full block.

!!! note "Automatic Workstation Badge Preservation"
    When a single blueprint declares a specific `station:` (such as `BLAST_FURNACE`, `STONECUTTER`, or `ENCHANT_TABLE`) or targets a potion/enchantment domain, the theme preset **never overrides** the domain's workstation badge—only an explicit `map.badge:` block in your YAML replaces it.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  custom_forge_axe:
    blueprint: DIAMOND_AXE
    map:
      theme: "forge"
      badge:
        show: true
        type: "smithing"             # crafting | anvil | enchant_table | brewing_stand | smithing | furnace | blast_furnace | smoker | campfire | stonecutter | none | vanilla item
        # image: "badges/guild.png"  # Optional custom PNG icon relative to images/
        size: 16                     # Icon pixel size (8..48, default: 16)
        style: "beveled"             # beveled (metallic plaque) | flat (solid box + border) | icon_only
        background_color: "default"  # Plaque fill color
        border_color: "default"      # Plaque border/bevel accent color
        x: 6                         # Top-left X (0..128)
        y: 6                         # Top-left Y (0..128)
```

### Visual Comparison: Workstation Badges & Plaque Styles

<div class="theme-grid-3">

  <div class="theme-card">
    <img src="../assets/images/extended/badge_crafting.png" alt="Crafting Table Badge" />
    <h4>Crafting Table</h4>
    <code>badge: "crafting"</code>
    <p>Marks standard 3×3 Crafting Table recipes.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_smithing.png" alt="Smithing Table Badge" />
    <h4>Smithing Table</h4>
    <code>badge: "smithing"</code>
    <p>Marks Netherite upgrades and armor trim recipes.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_furnace.png" alt="Furnace Badge" />
    <h4>Smelting Stations</h4>
    <code>badge: "furnace"</code>
    <p>Also supports <code>blast_furnace</code>, <code>smoker</code>, and <code>campfire</code> icons.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_brewing.png" alt="Brewing Stand Badge" />
    <h4>Brewing Stand</h4>
    <code>badge: "brewing_stand"</code>
    <p>Marks brewing stand alchemy and potion recipes.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_anvil.png" alt="Anvil Badge" />
    <h4>Anvil & Repair</h4>
    <code>badge: "anvil"</code>
    <p>Marks anvil enchantment and combination recipes.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_enchanting.png" alt="Enchanting Table Badge" />
    <h4>Enchanting Table</h4>
    <code>badge: "enchant_table"</code>
    <p>Marks direct Enchanting Table blueprints.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_stonecutter.png" alt="Stonecutter Badge" />
    <h4>Stonecutter</h4>
    <code>badge: "stonecutter"</code>
    <p>Marks Stonecutter block-slicing blueprints.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_flat.png" alt="Flat Badge Style" />
    <h4>Flat Plaque Style</h4>
    <code>badge.style: "flat"</code>
    <p>Solid fill with crisp border via <code>background_color</code> and <code>border_color</code>.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_icon_only.png" alt="Icon Only Badge" />
    <h4>Icon-Only (Frameless)</h4>
    <code>badge.style: "icon_only"</code>
    <p>Renders the workstation sprite or custom PNG without any backing plaque.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/badge_none.png" alt="Badge Disabled" />
    <h4>Disabled</h4>
    <code>badge: false</code>
    <p>Leaves the top-left corner completely clear.</p>
  </div>

</div>

---

## 4. Authentication Status Stamps (`stamp:`)

Status stamps are anchored in the top-right corner by default, communicating the blueprint's durability mode, lifetime, remaining craft uses, or a custom PNG seal.

- **Built-In Theme Auto-Stamps**: Built-in themes default to `stamp.text: null`, automatically rendering `∞` (`wax_seal`) for permanent blueprints, the formatted duration (`clock`) for timed blueprints, or `+{uses}` (`signet`) for limited-use blueprints.
- **Hiding Stamps**: String shorthands (such as `"none"` or `"wax_seal~PERM~gold"`) are not supported on `map.stamp`. Hide a stamp with `stamp: false` or `stamp: { show: false }`.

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
        show: true
        style: "wax_seal"       # clock | box | plaque | wax_seal | signet | medal | image | none
        text: "ROYAL"           # Literals, "inf2", {uses}, {time}
        # image: "stamps/guild_seal.png"  # Custom PNG when style: "image"
        # size: 22                        # Target pixel size (8..64) for style: "image"
        # show_text: false                # Overlay text over custom PNG stamp
        border_color: "gold"
        text_color: "white"
        x: 96                   # Custom horizontal anchor (0..128)
        y: 8                    # Custom vertical anchor (0..128)
        outline:
          show: true            # Glowing procedural contour around the stamp
          width: 2              # Thickness in pixels (1..8)
          color: "gold"         # Solid color, gradient, "rainbow", or "rainbow_linear"
          opacity: 0.9
          attenuation: 0.5      # Radial soft falloff
```

### Visual Comparison: Status Stamp Styles

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_wax_seal.png" alt="Wax Seal Stamp" />
    <h4>Imperial Wax Seal</h4>
    <code>style: "wax_seal"</code>
    <p>Authenticates physical blueprints with customizable text (up to 4 characters).</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_infinity.png" alt="Infinity Lemniscate Stamp" />
    <h4>Infinity Lemniscate Badge</h4>
    <code>text: "inf2"</code>
    <p>Triggers automatically on permanent blueprints (<code>permanent: true</code>), or manually via <code>text: "inf2"</code>.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_clock.png" alt="Temporal Clock Stamp" />
    <h4>Temporal Clock Capsule</h4>
    <code>style: "clock"</code>
    <p>Triggers automatically on timed blueprints (<code>time &gt; 0</code>), displaying formatted duration.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_box.png" alt="Limited Uses Box Stamp" />
    <h4>Limited Uses Box</h4>
    <code>style: "box"</code>
    <p>Displays remaining craft charges for use-limited blueprints (<code>uses &gt; 0</code>).</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_plaque.png" alt="Metallic Plaque Stamp" />
    <h4>Metallic Plaque</h4>
    <code>style: "plaque"</code>
    <p>Rectangular badge for server tier labels, VIP tags, or guild insignias.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_uses_seal.png" alt="Signet Ribbon Wax Seal" />
    <h4>Faceted Signet Seal</h4>
    <code>style: "signet"</code>
    <p>Octagonal faceted seal with notched ribbon tails (automatically selected for limited-use themed blueprints).</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_repositioned.png" alt="Repositioned Stamp" />
    <h4>Custom Coordinates Anchor</h4>
    <code>x: 8, y: 8</code>
    <p>Anchors the stamp at custom canvas pixel coordinates (<code>x</code>, <code>y</code>) instead of top-right.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_outline_glow.png" alt="Stamp Glowing Contour" />
    <h4>Glowing Stamp Contour</h4>
    <code>stamp.outline.show: true</code>
    <p>Adds an illuminated aura or crisp border around the stamp badge with radial falloff.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/stamp_medal.png" alt="Award Medal Stamp" />
    <h4>Award Medal</h4>
    <code>style: "medal"</code>
    <p>Circular medal with top ribbon bars for seasonal rewards, ranked items, or event titles (best with 2–3 characters).</p>
  </div>

</div>

### Stamp Properties Reference

| Property | Type *(Default)* | Description |
| :--- | :--- | :--- |
| `show` | Boolean *(`true`)* | Whether the status stamp is drawn. Hide with `stamp: false` or `stamp: { show: false }` (string shorthands are not supported). |
| `style` | String *(Auto)* | `clock`, `box`, `plaque`, `wax_seal`, `signet`, `medal`, `image`, or `none`. Auto-sets to `image` when `stamp.image` is defined. |
| `text` | String *(Auto)* | Stamp text or duration string (e.g. `24h`, `PERM`, `inf2`, `+10`, `{uses}`, `{time}`). Built-in themes default to `null` (auto-rendering `∞`, duration, or `+{uses}`). |
| `image` | String *(`null`)* | Custom PNG stamp path relative to `images/` (automatically selects `style: "image"`). |
| `size` | Int `8..64` *(`22`)* | Target pixel size for custom PNG stamps (`style: "image"`). |
| `show_text` | Boolean *(`false`)* | Whether to overlay `text` on top of a custom `style: "image"` stamp. |
| `border_color` | String *(Theme)* | Stamp border or wax rim color (hex or named color). |
| `text_color` | String *(Theme)* | Stamp inner text color. |
| `background_color` | String *(`"default"`)* | Custom stamp plaque fill color. |
| `clock_color` | String *(Cyan)* | Pocket-watch accent color (for `style: "clock"`). |
| `x` / `y` | Int `0..128` *(`-1` Auto)* | Custom horizontal and vertical anchor coordinates. |
| `outline` | Object *(`null`)* | Contour outline (`show`, `width`, `color`, `opacity`, `attenuation`). |

---

## 5. Enchantment & Potion Level Badges (`level_badge:`)

When rendering **enchantment blueprints** (tiered `enchant@level` or uncapped) and **upgraded/extended potion blueprints** (`strong_*` / `long_*`), CraftingBlueprints automatically renders a crisp level emblem so players can tell Sharpness IV, Sharpness VII, uncapped Sharpness (`∞`), or Strength II apart at a glance—even in an Item Frame.

### Auto-Detection Defaults
- **Level-Capped Enchantments (`sharpness@4`, `max_level: 4`)**: Displays the Roman numeral (`I`–`X`, or Arabic numeral above 10). When the cap exceeds vanilla maximum levels (e.g. Sharpness VI+, Protection V+, Fortune IV+), the badge automatically adopts a prestigious **over-vanilla accent**.
- **Uncapped Enchantments (`sharpness`)**: Displays the crisp pixel-art infinity symbol (`∞`) on geometric styles (`diamond`, `hex`, `notch`, `orb`) or `MAX` on text styles (`callout`, `pill`).
- **Upgraded & Extended Potions**: Automatically displays `IV` for `strong_slowness`, `II` for other `strong_*` potions (e.g. `strong_strength`, `strong_healing`), and `+` for `long_*` extended potions. Base Level-1 potions omit the badge unless explicitly enabled.
- **Any Blueprint**: Singles, packages, and mystery scrolls can explicitly configure `map.level_badge` (including custom `text` or custom PNG `image`) to display any tier badge.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  sharpness_7_master:
    blueprint: "enchantment:sharpness@7"
    name: "<gold><bold>Tome of Sharpness VII</bold></gold>"
    permanent: true
    map:
      theme: "royal"
      level_badge:
        show: true
        style: "diamond"           # diamond | hex | callout | notch | orb | pill | image | none
        text: "{max_level_roman}"  # Supports {level}, {level_roman}, {max_level}, {max_level_roman}, "∞", "MAX"
        background_color: "auto"   # Hex, named color, or "auto"
        border_color: "auto"
        text_color: "auto"
        sparkle_color: "auto"      # Hex, named color, "auto", or "none" to hide sparkles
        # x: -1                    # Optional custom center X (0..128)
        # y: -1                    # Optional custom center Y (0..128)
        # image: "badges/gem.png"  # Optional custom PNG (auto-selects style: "image")
        # size: 24                 # Target size (8..64) for style: "image"
        # show_text: true          # Overlay level text over custom PNG
```

### Visual Comparison: Level Badge Styles & Auto States

<div class="theme-grid-3">

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_diamond.png" alt="Diamond Level Badge" />
    <h4>Diamond (Default)</h4>
    <code>style: "diamond"</code>
    <p>Arcane rhombus emblem automatically applied to enchantment and upgraded potion blueprints.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_hex.png" alt="Hex Level Badge" />
    <h4>Hexagon Medallion</h4>
    <code>style: "hex"</code>
    <p>Six-sided geometric crest suited for defensive armor and protection tiers.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_callout.png" alt="Callout Level Badge" />
    <h4>Callout Ribbon</h4>
    <code>style: "callout"</code>
    <p>Wide ribbon label ideal for multi-character caps or custom text like <code>MAX</code>.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_orb.png" alt="Orb Level Badge" />
    <h4>Arcane Orb</h4>
    <code>style: "orb"</code>
    <p>Circular arcane gem housing Roman numerals or symbols cleanly.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_pill.png" alt="Pill Level Badge" />
    <h4>Capsule Pill</h4>
    <code>style: "pill"</code>
    <p>Compact rounded capsule pill for minimalist technical or steel themes.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_notch.png" alt="Notch Level Badge" />
    <h4>Chamfered Notch</h4>
    <code>style: "notch"</code>
    <p>Angular chamfered badge designed for forge, crimson, and combat schematics.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_over_vanilla.png" alt="Over-Vanilla Level Badge" />
    <h4>Over-Vanilla Accent</h4>
    <code>sharpness@7</code>
    <p>Automatically highlights over-vanilla enchantment caps (e.g. VI, VII, X) with a distinct prestige palette.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_infinity.png" alt="Uncapped Infinity Level Badge" />
    <h4>Uncapped Enchantment (∞)</h4>
    <code>enchantment:sharpness</code>
    <p>Renders a crisp pixel-art infinity glyph <code>∞</code> for uncapped master enchantments.</p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/level_badge_potion.png" alt="Upgraded Potion Level Badge" />
    <h4>Upgraded Potion Tier</h4>
    <code>potion:strong_strength</code>
    <p>Auto-detects upgraded (<code>II</code> / <code>IV</code>) and extended (<code>+</code>) brewing schematics.</p>
  </div>

</div>

### Level Badge Properties Reference

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `show` | Boolean | Auto | Explicitly show or hide the level badge. Accepts shorthand `level_badge: false`. |
| `style` | String | `"diamond"` | `diamond`, `hex`, `callout`, `notch`, `orb`, `pill`, `image`, or `none`. |
| `text` | String | Auto | Custom label or placeholders: `{level}`, `{level_roman}`, `{max_level}`, `{max_level_roman}`, `∞`, `MAX`. |
| `background_color` | String | `"auto"` | Badge fill color (hex, named color, or `"auto"`). |
| `border_color` | String | `"auto"` | Bevel/rim color (hex, named color, or `"auto"`). |
| `text_color` | String | `"auto"` | Numeral/label color (hex, named color, or `"auto"`). |
| `sparkle_color` | String | `"auto"` | Accent sparkle pip color (hex, named color, `"auto"`, or `"none"` to hide). |
| `x` / `y` | Integer (`0..128`) | `-1` (Auto) | Custom center coordinates (`-1` uses style default). |
| `image` | String | `null` | Custom PNG path relative to `images/` (automatically activates `style: "image"`). |
| `size` | Integer (`8..64`) | `0` (Native) | Optional target size in pixels for custom PNG level badges. |
| `show_text` | Boolean | `true` | For `style: "image"`, whether to draw the level text centered over the PNG. |
