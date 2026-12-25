!!! tip "Supporter Feature (Extended Edition)"
    Layer-by-layer custom map styling—combining custom backgrounds, overlays, frames, badges, stamps, level badges, fonts, and free text layers without relying on a built-in theme—is exclusive to **CraftingBlueprints Extended**. On the free Base Edition, blueprints render maps using built-in theme presets (`map: { theme: <name> }`). See [Map Blueprints & Themes](../authoring/map-themes.md).

# Custom Map Gallery & Style Recipes

In **CraftingBlueprints Extended**, you do not have to start from a built-in theme. By combining `background:`, `overlays:`, `grid:`, `frame:`, `badge:`, `icon:`, `stamp:`, `level_badge:`, `title:`, `header:`, `texts:`, `package_grid:`, and `mystery:`, you can turn standard Minecraft blueprint maps into sci-fi tactical cards, arcane spell tomes, aged sea charts, borderless trading cards, or custom-styled packs and mystery crates.

Every example below uses textures bundled with the plugin (`images/backgrounds/*.png`) and valid Canonical v2 YAML that you can copy directly into your server's `blueprints/` directory.

---

## Visual Style Gallery

<div class="theme-grid">

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_cyberpunk_card.png" alt="Cyberpunk Tactical Schematic" />
    <h4>1. Cyberpunk Tactical Card</h4>
    <code>NETHERITE_CHESTPLATE · Hex Grid + Clean Gradient</code>
    <p>Neon cyan/magenta sci-fi schematic with uniform grid, flat badge, and spec pills. <a href="#1-cyberpunk-tactical-schematic">Jump to YAML ↓</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_alchemical_grimoire.png" alt="Alchemical Spell Tome" />
    <h4>2. Alchemical Spell Tome</h4>
    <code>enchantment:sharpness@7 · Transmutation + Hex Badge</code>
    <p>Dark fantasy grimoire combining runic borders, glowing wax seal, and over-vanilla level badge. <a href="#2-alchemical-spell-tome-tiered-enchantment">Jump to YAML ↓</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_dwarven_forge.png" alt="Dwarven Volcanic Forge Relic" />
    <h4>3. Dwarven Forge Relic</h4>
    <code>NETHERITE_AXE · Magma + Double Frame + Scale 4</code>
    <p>Volcanic anvil relic featuring an oversized 64×64 axe, molten contour, and 3-use ribbon seal. <a href="#3-dwarven-volcanic-forge-relic-limited-uses">Jump to YAML ↓</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_nautical_chart.png" alt="Nautical Sea Charter" />
    <h4>4. Nautical Sea Charter</h4>
    <code>TRIDENT · Astrolabe Parchment + 7d Clock</code>
    <p>Aged explorer map with sepia borders, ruler ticks, unshadowed ink text, and a 7-day lease clock. <a href="#4-nautical-sea-charter-timed-blueprint">Jump to YAML ↓</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_elven_alchemy.png" alt="Sylvan Alchemy Elixir" />
    <h4>5. Sylvan Alchemy Elixir</h4>
    <code>potion:strong_regeneration · Botanical + Orb + Medal</code>
    <p>Druidic brewing scroll with emerald botanical backdrop, orb tier II emblem, and medal stamp. <a href="#5-sylvan-alchemy-elixir-upgraded-potion">Jump to YAML ↓</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_minimal_collector.png" alt="Borderless Collector Card" />
    <h4>6. Borderless Collector Card</h4>
    <code>BEACON · Carbon Weave + Frame None + Floating Title</code>
    <p>Modern frameless trading card dropping grid, border, badge, and title banner completely. <a href="#6-borderless-collector-card-frameless-style">Jump to YAML ↓</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_custom_package.png" alt="Custom Vanguard Package" />
    <h4>7. Custom Vanguard Package</h4>
    <code>packages: · 6-Item Grid + Double Gradient Frame</code>
    <p>Custom-styled gear bundle showcasing purple framed slots, header tab, and serif gradient banner. <a href="#7-custom-vanguard-package-bundle-grid">Jump to YAML ↓</a></p>
  </div>

  <div class="theme-card">
    <img src="../assets/images/extended/showcase_custom_mystery.png" alt="Frostbound Mystery Scroll" />
    <h4>8. Frostbound Mystery Crate</h4>
    <code>mysteries: · Frost Crystal + Hex Star Emblem</code>
    <p>Seasonal mystery scroll using a crystalline backdrop, hexagonal star emblem, and reward pill. <a href="#8-frostbound-mystery-crate-custom-emblem">Jump to YAML ↓</a></p>
  </div>

</div>

---

## 1. Cyberpunk Tactical Schematic

Replaces the traditional parchment/navy blueprint look with a high-contrast neon HUD layout: a dark cyan hex-grid background, uniform 16px grid lines, a `clean` gradient border, flat workstation plaque, `box` stamp, and `sans` typography.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  cyber_aegis_rig:
    blueprint: NETHERITE_CHESTPLATE
    name: "<gradient:#00F5FF:#FF00AA><bold>Cyber Aegis MK-IV</bold></gradient>"
    permanent: true
    map:
      background:
        color: "#06111e"
        image: "backgrounds/texture_hex_cyber_grid.png"
      overlays:
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.65
      grid:
        show: true
        style: "uniform"
        cell_size: 16
        color: "#00f5ff"
        opacity: 0.25
        ticks: false
        reticle: false
      border: false
      frame:
        style: "clean"
        color: "gradient:#00f5ff:#ff00aa"
        corner_color: "#ffffff"
      badge:
        show: true
        type: "smithing"
        style: "flat"
        background_color: "#071828"
        border_color: "#00f5ff"
        x: 7
        y: 7
      icon:
        scale: 3
        shadow: true
        outline:
          show: true
          width: 2
          color: "gradient:#00f5ff:#ff00aa:45"
          opacity: 0.95
          attenuation: 0.35
      stamp:
        style: "box"
        text: "MK-IV"
        border_color: "#ff00aa"
        background_color: "#090d1a"
        text_color: "#00f5ff"
      title:
        show: true
        text: "CYBER AEGIS"
        font: "sans"
        uppercase: true
        color: "gradient:#00f5ff:#ff00aa"
        shadow: true
        banner:
          show: true
          style: "flat"
          background_color: "#06111e"
          border_color: "#00f5ff"
      texts:
        - text: "SPEC // 2099"
          x: 64
          y: 23
          align: "center"
          font: "compact"
          color: "#00f5ff"
          background_color: "#071828"
          border_color: "#00f5ff"
        - text: "SECURITY LV.4"
          x: 64
          y: 90
          align: "center"
          font: "compact"
          color: "#f472b6"
```

---

## 2. Alchemical Spell Tome (Tiered Enchantment)

Designed for over-vanilla enchantment blueprints (`enchantment:sharpness@7`). Pairs the transmutation circle backdrop with a `runic` gradient frame, frameless `icon_only` Enchanting Table badge, custom gold/violet `hex` level badge, and a glowing crimson infinity wax seal.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  codex_of_edge:
    blueprint: "enchantment:sharpness@7"
    name: "<gradient:#FDE047:#F43F5E><bold>Codex of Edge</bold></gradient>"
    permanent: true
    map:
      background:
        color: "#16081e"
        image: "backgrounds/texture_transmutation_circle.png"
      overlays:
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.7
      grid: false
      border: false
      frame:
        style: "runic"
        color: "gradient:#c084fc:#f43f5e"
      badge:
        show: true
        type: "enchanting_table"
        style: "icon_only"
        x: 7
        y: 7
      level_badge:
        show: true
        style: "hex"
        background_color: "#2b0a3d"
        border_color: "#facc15"
        text_color: "#fde047"
        sparkle_color: "#f43f5e"
      icon:
        scale: 3
        shadow: true
        outline:
          show: true
          width: 3
          color: "#c084fc"
          opacity: 0.9
          attenuation: 0.75
      stamp:
        style: "wax_seal"
        text: "inf2"
        border_color: "#f43f5e"
        outline:
          show: true
          width: 2
          color: "#f43f5e"
          attenuation: 0.6
      title:
        show: true
        text: "Codex of Edge"
        font: "serif"
        color: "gradient:#fde047:#f43f5e"
        shadow: true
        banner:
          show: true
          style: "clean"
          background_color: "#12061a"
          border_color: "#a855f7"
      texts:
        - text: "FORBIDDEN ART"
          x: 64
          y: 23
          align: "center"
          font: "compact"
          color: "#f472b6"
```

---

## 3. Dwarven Volcanic Forge Relic (Limited Uses)

Built for heavy weapons with limited craft charges (`uses: 3`). Uses `icon.scale: 4` (64×64 hero sprite), vertical fire-gradient outline (`90°`), cracked magma background, `double` architectural frame, `uses_seal` ribbon stamp (`+3`), and a riveted metallic `serif` banner.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  emberbreaker_axe:
    blueprint: NETHERITE_AXE
    name: "<gradient:#FEF08A:#F97316><bold>Emberbreaker</bold></gradient>"
    uses: 3
    map:
      background:
        color: "#1c0b07"
        image: "backgrounds/texture_dwarven_magma.png"
      overlays:
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.75
      grid: false
      border: false
      frame:
        style: "double"
        color: "gradient:#f97316:#facc15"
        corner_color: "#fff7ed"
      badge:
        show: true
        type: "anvil"
        style: "flat"
        background_color: "#271009"
        border_color: "#f97316"
      icon:
        scale: 4
        y: 57
        shadow: true
        outline:
          show: true
          width: 2
          color: "gradient:#facc15:#ef4444:90"
          opacity: 1.0
          attenuation: 0.2
      stamp:
        style: "uses_seal"
        text: "+3"
        border_color: "#f97316"
        text_color: "#fef08a"
      title:
        show: true
        text: "Emberbreaker"
        font: "serif"
        color: "gradient:#fef08a:#f97316"
        shadow: true
        banner:
          show: true
          style: "metallic"
          background_color: "#1b0b07"
          border_color: "#ea580c"
          rivet_color: "#facc15"
      texts:
        - text: "RUNEFORGED"
          x: 64
          y: 22
          align: "center"
          font: "compact"
          color: "#fed7aa"
          background_color: "#271009"
          border_color: "#ea580c"
```

---

## 4. Nautical Sea Charter (Timed Blueprint)

Demonstrates a **light-canvas** parchment aesthetic for exploration or pirate servers (`time: "7d"`). Combines the nautical astrolabe texture over warm parchment (`#b89f72`), dark sepia border rules and ruler ticks, a 1px dark outline so bright sprites stay legible on light backgrounds, unshadowed ink callout text (`shadow: false`), and a `clock` lease stamp.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  abyssal_trident:
    blueprint: TRIDENT
    name: "<gold><bold>Abyssal Trident</bold></gold>"
    time: "7d"
    map:
      background:
        color: "#b89f72"
        image: "backgrounds/texture_nautical_astrolabe.png"
      overlays:
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.55
      border:
        show: true
        outer_color: "#4a3219"
        inner_color: "#7c5832"
        corner_brackets: true
        corner_ticks: true
      grid:
        show: true
        color: "#7c5832"
        ticks: true
        ticks_color: "#4a3219"
        reticle: false
      frame:
        style: "chamfer"
        color: "#5c3d1e"
      badge:
        show: true
        type: "crafting"
        style: "icon_only"
      icon:
        scale: 3
        shadow: true
        outline:
          show: true
          width: 1
          color: "#3b230e"
          opacity: 0.85
          attenuation: 0.0
      stamp:
        style: "clock"
        text: "7d"
        border_color: "#5c3d1e"
        clock_color: "#38bdf8"
        background_color: "#2b1d0e"
        text_color: "#fef3c7"
      title:
        show: true
        text: "Abyssal Trident"
        font: "serif"
        color: "#fef3c7"
        shadow: true
        banner:
          show: true
          style: "flat"
          background_color: "#3b230e"
          border_color: "#8c6239"
      texts:
        - text: "SEA CHARTER"
          x: 64
          y: 22
          align: "center"
          font: "compact"
          color: "#3b230e"
          shadow: false
```

---

## 5. Sylvan Alchemy Elixir (Upgraded Potion)

Tailored for upgraded Brewing Stand recipes (`potion:strong_regeneration`). Pairs the botanical background texture with a lime-to-emerald `rosette` frame, a circular `orb` level badge showing `II`, a feathered green aura around the dynamically tinted potion bottle, and a `medal` stamp.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  sylvan_nectar:
    blueprint: "potion:strong_regeneration"
    name: "<gradient:#BBF7D0:#34D399><bold>Sylvan Nectar</bold></gradient>"
    permanent: true
    map:
      background:
        color: "#14472c"
        image: "backgrounds/texture_verdigris_botanical.png"
      overlays:
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.3
      grid: false
      border: false
      frame:
        style: "rosette"
        color: "gradient:#34d399:#a3e635"
      badge:
        show: true
        type: "brewing"
        style: "flat"
        background_color: "#072015"
        border_color: "#34d399"
      level_badge:
        show: true
        style: "orb"
        background_color: "#064e3b"
        border_color: "#6ee7b7"
        text_color: "#ecfdf5"
        sparkle_color: "#a3e635"
      icon:
        scale: 3
        shadow: true
        outline:
          show: true
          width: 3
          color: "#4ade80"
          opacity: 0.85
          attenuation: 0.7
      stamp:
        style: "medal"
        text: "BIO"
        border_color: "#a3e635"
        text_color: "#052e16"
      title:
        show: true
        text: "Sylvan Nectar"
        font: "serif"
        color: "gradient:#bbf7d0:#34d399"
        shadow: true
        banner:
          show: true
          style: "clean"
          background_color: "#061b12"
          border_color: "#10b981"
      texts:
        - text: "GROVE BREW"
          x: 64
          y: 22
          align: "center"
          font: "compact"
          color: "#86efac"
```

---

## 6. Borderless Collector Card (Frameless Style)

Shows how to strip away every traditional drafting element (`grid: false`, `border: false`, `frame: "none"`, `badge: false`, `title.banner: false`) to create a minimalist seasonal collector card with a 4× glowing hero item, an opt-in `header:` tag on a single blueprint, and a two-line floating footer.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  aether_beacon:
    blueprint: BEACON
    name: "<aqua><bold>Aether Beacon</bold></aqua>"
    permanent: true
    map:
      background:
        color: "#0b0d12"
        image: "backgrounds/texture_carbon_weave.png"
      overlays:
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.7
      grid: false
      border: false
      frame: "none"
      badge: false
      header:
        show: true
        text: "EVENT"
        color: "#38bdf8"
      icon:
        scale: 4
        x: 64
        y: 57
        shadow: true
        outline:
          show: true
          width: 3
          color: "#38bdf8"
          opacity: 0.9
          attenuation: 0.85
      stamp:
        style: "plaque"
        text: "S1"
        border_color: "#38bdf8"
        background_color: "#0f172a"
        text_color: "#e0f2fe"
      title:
        show: true
        text: "Aether Beacon"
        font: "sans"
        color: "#f8fafc"
        shadow: true
        banner: false
        y: 98
      texts:
        - text: "LIMITED EDITION"
          x: 64
          y: 112
          align: "center"
          font: "compact"
          color: "#38bdf8"
          shadow: false
```

---

## 7. Custom Vanguard Package (Bundle Grid)

Customizes a 6-item `packages:` blueprint end-to-end: void grimoire backdrop, `double` magenta-to-gold frame, gold `header:` tab, violet-bordered `package_grid:` cells, gold wax seal, and matching `serif` gradient banner.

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
      overlays:
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.45
      grid: false
      border: false
      frame:
        style: "double"
        color: "gradient:#e879f9:#facc15"
        corner_color: "#fef08a"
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
      stamp:
        style: "wax_seal"
        text: "SET"
        border_color: "#facc15"
      title:
        show: true
        text: "Netherite Vanguard"
        font: "serif"
        color: "gradient:#fde047:#e879f9"
        shadow: true
        banner:
          show: true
          style: "flat"
          background_color: "#120920"
          border_color: "#a855f7"
```

---

## 8. Frostbound Mystery Crate (Custom Emblem)

Customizes a seasonal `mysteries:` scroll without using a base theme: frost crystal backdrop, cyan-to-violet `star` frame, `WINTER` header tab, hexagonal `mystery:` emblem with a `★` symbol, `ROLL` box stamp, and a compact reward-count pill.

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
mysteries:
  frostbound_vault_crate:
    name: "<gradient:#E0F2FE:#38BDF8><bold>Frostbound Crate</bold></gradient>"
    duplicate_policy: REROLL_UNOWNED
    pool:
      - blueprint: cyber_aegis_rig
        weight: 20
      - blueprint: aether_beacon
        weight: 80
    map:
      background:
        color: "#0d263b"
        image: "backgrounds/texture_frost_crystal.png"
      overlays:
        - image: "backgrounds/gradient_radial_vignette.png"
          layer: "background"
          mode: "multiply"
          opacity: 0.35
      grid: false
      border: false
      frame:
        style: "star"
        color: "gradient:#38bdf8:#a78bfa"
      header:
        show: true
        text: "WINTER"
        color: "#38bdf8"
      mystery:
        show: true
        style: "hex"
        ring_radius: 24
        ring_color: "#7dd3fc"
        dot_color: "#ffffff"
        glow_color: "#0284c7"
        symbol_color: "#e0f2fe"
        symbol: "★"
      stamp:
        style: "box"
        text: "ROLL"
        border_color: "#7dd3fc"
        background_color: "#081c2e"
        text_color: "#e0f2fe"
      title:
        show: true
        text: "Frostbound Crate"
        font: "sans"
        color: "gradient:#e0f2fe:#38bdf8"
        shadow: true
        banner:
          show: true
          style: "flat"
          background_color: "#081c2e"
          border_color: "#38bdf8"
      texts:
        - text: "12 REWARDS"
          x: 64
          y: 88
          align: "center"
          font: "compact"
          color: "#7dd3fc"
          background_color: "#081c2e"
          border_color: "#38bdf8"
```

---

## Reusing Custom Styles Across Many Blueprints

Instead of repeating a 40-line `map:` block in every blueprint, put your custom style inside a [reusable template](../authoring/reusable-templates.md) (`templates/`) and reference it with `templates: [style_cyberpunk]`:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# blueprints/templates/styles.yml
templates:
  style_cyberpunk:
    map:
      background:
        color: "#06111e"
        image: "backgrounds/texture_hex_cyber_grid.png"
      grid:
        show: true
        style: "uniform"
        cell_size: 16
        color: "#00f5ff"
        opacity: 0.25
        ticks: false
        reticle: false
      border: false
      frame:
        style: "clean"
        color: "gradient:#00f5ff:#ff00aa"
        corner_color: "#ffffff"
      icon:
        scale: 3
        outline:
          show: true
          width: 2
          color: "gradient:#00f5ff:#ff00aa:45"
          attenuation: 0.35
      title:
        font: "sans"
        uppercase: true
        color: "gradient:#00f5ff:#ff00aa"
        banner:
          style: "flat"
          background_color: "#06111e"
          border_color: "#00f5ff"

singles:
  cyber_chestplate:
    blueprint: NETHERITE_CHESTPLATE
    name: "<gradient:#00F5FF:#FF00AA>Cyber Aegis</gradient>"
    permanent: true
    templates: [style_cyberpunk]

  cyber_crossbow:
    blueprint: CROSSBOW
    name: "<gradient:#00F5FF:#FF00AA>Pulse Railgun</gradient>"
    permanent: true
    templates: [style_cyberpunk]
```

---

## Layer Reference Guides

- [Backgrounds, Overlays & Grid](backgrounds-and-textures.md) — Custom PNGs, bundled textures, `raw_image`, blend modes, and grids.
- [Frames, Badges & Status Stamps](frames-and-stamps.md) — Corner frames, workstation plaques, stamps, and `level_badge:`.
- [Typography, Scaling & Contours](typography-and-contours.md) — Fonts, gradients, icon scaling, contours, `texts:`, `package_grid:`, and `mystery:`.
