# Static Web Catalog & Analytics Exporter (`/cb export web-export`)

CraftingBlueprints includes a built-in **Static Web Catalog & Analytics Exporter** that compiles your entire server blueprint catalog—including pixel-perfect 128×128 map PNG renders, rarity tiers, target progression ladders, economy analytics, mystery roll probabilities, world loot tables, permission groups, and integrity audits—into a completely self-contained static web application.

No backend server, database connection, Node.js runtime, or external CDN is required. Open the exported `index.html` directly from your computer (`file://`) for private administration, or upload the folder to GitHub Pages, Cloudflare Pages, Netlify, or Nginx as a public catalog for your players.

---

## Generating the Web Catalog

Run the export command in-game or from the server console:

```bash
/cb export web-export
# Short alias:
/cb export web
```

* **Permission**: `craftingblueprints.admin.export` (default: `op`).
* **Zero TPS Impact**: The plugin snapshots in-memory registries safely and performs all PNG rendering and file writing asynchronously off the main server thread.
* **Output Location**: `plugins/CraftingBlueprints/exports/web-export/` (configurable under `in-game-export.web-export.directory`).

### Output Directory Layout

```text
plugins/CraftingBlueprints/exports/web-export/
├── index.html          # Self-contained SPA entry point with hash routing
├── assets/
│   ├── styles.css      # Compact dark-mode design system (zero external CDNs)
│   ├── core.js         # State engine, ES/EN localization, MiniMessage renderer
│   ├── pricemap.js     # Interactive 2D Pan/Zoom/LOD Blueprint Price Map
│   ├── views.js        # All 8 catalog, analytics, loot, and audit views
│   ├── app.js          # App shell, Ctrl+K quick search, resizable inspector drawer
│   ├── logo.png        # CraftingBlueprints brand logo
│   └── favicon.png     # Browser tab favicon
├── data/
│   ├── catalog.json    # Canonical v1 JSON dataset (for external scripts/tools)
│   └── catalog.js      # Offline file:// safe wrapper (works without CORS errors)
└── maps/
    └── <hash>.png      # Deduplicated 128×128 pixel-art map renders
```

!!! tip "Works Directly from Disk (`file://`) AND on Any Static Web Host"
    Double-clicking `index.html` from your local computer works out of the box without running a web server or triggering browser CORS errors. URL hash navigation (`#/catalog?bp=<id>`) also preserves deep links and browser Back/Forward history on both `file://` and hosted domains.

---

## Configuration Reference (`config.yml`)

Configure web catalog behavior under `in-game-export.web-export:` in `plugins/CraftingBlueprints/config.yml`:

```yaml
in-game-export:
  enabled: true
  directory: "exports"
  web-export:
    # Enable static web catalog generation
    enabled: true

    # Automatically regenerate web-export on server boot and /cb reload.
    # Defaults to false to keep /cb reload instant on servers with hundreds of maps.
    auto-export-on-reload: false

    # Subdirectory inside in-game-export.directory
    directory: "web-export"

    # Render pixel-perfect 128×128 PNG map cards into maps/
    render-map-images: true

    # Visibility mode: "full" (Admin Audit) | "public" (Player-Facing Catalog)
    visibility: "full"

    # Header branding title displayed in the web app
    site-title: "CraftingBlueprints Catalog"

    # Currency symbol used for buy/sell prices, margins, and Expected Value (EV)
    currency-symbol: "$"
```

### Dual Visibility Modes (`full` vs. `public`)

| Visibility Mode | Intended Audience | Included Data & Features |
| :--- | :--- | :--- |
| **`full`** *(Default)* | Server Administrators & Economy Designers | Includes the full Economy & Integrity Audit panel, YAML validation diagnostics (`/cb validate` results), source YAML file paths (`fileSource`), permission & PAPI prerequisite details, unlock reward commands, server runtime metadata, and one-click `/cb give` copy shortcuts. |
| **`public`** | Players & Public Server Websites | Strips internal YAML file paths (`fileSource`), omits internal server runtime metadata, YAML validation diagnostics, and admin audit checks, redacts permission nodes (`permission`, `allPermissions`, `anyPermission`), `papiConditions`, and `unlockEffects.commands`, and hides `/cb give` admin shortcuts—leaving a clean, spoiler-safe player catalog. |

---

## Included Interactive Views

The exported web application provides **8 specialized views**, localized in both **English** and **Spanish**, plus an instant `Ctrl+K` command/search palette:

| Route | View Name | Capabilities |
| :--- | :--- | :--- |
| `#/overview` | **Overview** | Executive KPI strip, interactive rarity spectrum, modality breakdown (`PERMANENT`, `USES`, `TIMED`, `BUNDLE`, `MYSTERY`), highest-value showcase, and export metadata. |
| `#/catalog` | **Faceted Catalog** | Multi-facet filter rail (kind switcher, multi-select rarity dots, modality chips, domain/category list, price presets & range, **Level-Capped** filter when tiered enchantments exist, unrestricted server item search), view modes (`Compact 64px`, `Gallery 128px`, `Showcase 192px`, `Table` + CSV export including `max_level`), level-cap (`Lv. ≤IV`) & station pills, and a **mouse-resizable Inspector Drawer** with `1×`–`4×` pixel-art zoom, pixel grid toggle, enchantment `Max Level` & `Station` fields, declarative `economyPolicy` chips (buy/sell currencies, composite `extra_costs`, per-player limits/cooldowns, quota group, delivery mode, worlds, time windows, discounts/bonuses, and ownership override badges), tier switcher chips, rendered Minecraft MiniMessage lore tooltip, progression ladder, reverse package/mystery/loot cross-references, and deep-linkable `?bp=<id>` URLs. |
| `#/families` | **Families & Ladders** | Dual-mode **Target Progression Ladders** (automatically grouping tiered enchantment level caps ascending → `USES → TIMED → PERMANENT` tiers for each target family) and **Domain/Category Explorer**. |
| `#/price-map` | **2D Price Positioning Map** | Interactive Pan & Zoom 2D scatter canvas (`1×`–`16×` cursor zoom, click-and-drag pan, rarity legend toggles, median reference bands) with **Semantic Level-of-Detail (LOD)** that morphs scatter dots into crisp 128×128 pixel-art map cards as you zoom in. |
| `#/analytics` | **Economy Analytics** | Visual charts for Rarity × Kind stacked counts, Min–Median–Max price spreads, Workstation distribution, Package discount percentages, Mystery Expected Value (EV) vs. Price ratios, and Domain × Rarity heatmaps. |
| `#/bundles` | **Packages & Mysteries Workbench** | Master-detail explorer for Package standalone savings breakdowns and Mystery drop tables—complete with level-cap & station badges and an interactive client-side **Roll Simulator** (`×1`, `×10`, `×100`, `×1000`) accurately modeling `ALLOW`, `REROLL_UNOWNED`, and `FALLBACK_SELL_PRICE` duplicate policies. |
| `#/loot` | **World Loot Explorer** | Deduplicated view of all configured loot tables (`loot/*.yml`) with live **Luck Level (`+0` to `+5`)** effective probability scaling and reverse blueprint lookup. |
| `#/progression` | **Groups, Validation & Audit** | Interactive Permission Groups Explorer (showing restricted targets only, tiered enchantment labels, implicit `default` group inheritance with a hide toggle), AND/OR prerequisite dependency chains (`all_permanent_blueprints` / `any_permanent_blueprint`), live YAML Validation report (`full` mode), and the **Economy & Integrity Audit** (`full` mode). |

---

## Automated Economy & Integrity Audit (`full` Mode)

When exported with `visibility: "full"`, the exporter automatically evaluates your catalog and flags common balance or configuration pitfalls under `#/progression`:

1. **Sell Exploits**: Buyable and sellable blueprints sharing the same buy/sell currency where `price > 0` and `sell_price >= price` (infinite-money buy/sell arbitrage risk; cross-currency blueprints such as buying with `item:NETHER_STAR` and selling for `vault` are never false-flagged).
2. **Price Inversions**: Target families where an earlier progression tier (e.g., 1 Use, a short timed lease, or a lower permanent enchantment cap) costs strictly more than a superior tier **within the same currency** (cross-currency tiers never trigger false inversions).
3. **Empty Composites**: Packages or Mysteries whose resolved reward pool is empty (e.g., all entries skipped on an older Minecraft version).
4. **Broken Loot References**: Loot table entries referencing blueprint IDs not present in the active catalog.
5. **Unobtainable Blueprints**: Blueprints that are not effectively buyable (`!buyable`), with zero world loot table references, and zero mystery pool references.
6. **Overpriced Packages**: Packages whose priced components share the package's primary currency and whose `price` exceeds the sum of their standalone contained blueprints (negative discount).
7. **Mystery EV Outliers**: Mysteries with `price > 0` whose priced rewards share the mystery's primary currency and whose Expected Value to Price ratio is above `1.35` (arbitrage hazard) or below `0.40` (poor player value).
8. **Uncovered Restrictions**: Restricted server targets matching `restrictions.restricted-items` that have zero `SingleItem` blueprints defined.
9. **Prerequisite Cycles & Deadlocks**: Circular dependency loops in `requires.all_permanent_blueprints` and unsolvable AND/OR deadlocks involving `requires.any_permanent_blueprint`.

---

## Publishing a Player-Facing Catalog

To publish your catalog on GitHub Pages, Cloudflare Pages, or your server website:

1. Set `in-game-export.web-export.visibility: "public"` and customize `site-title` and `currency-symbol` in `config.yml`.
2. Run `/cb reload config` followed by `/cb export web-export`.
3. Upload the contents of `plugins/CraftingBlueprints/exports/web-export/` directly to your static web host.

!!! note "Dataset Integration (`data/catalog.json`)"
    External web stores, Discord bots, or community tools can also consume `data/catalog.json` directly. It follows a stable versioned schema (`schemaVersion: 1`) containing all blueprints, multi-currency aggregates (`meta.currencies`, `summary.economy.byCurrency`, `buyTotalFormatted`, and `extra_costs`), rarities, target families, loot sources, permission groups, and server targets.

---

## Related References

- [Diagnostics & Recipe Exports](diagnostics-and-exports.md) — Text-based diagnostic dumps (`exports/*.txt`) and `/cb status`.
- [Declarative YAML Anatomy](../authoring/blueprint-yaml-anatomy.md) — Configuring `rarity:`, `requires:`, and `obtain_hint`.
- [World Loot & Chest Injection](world-loot-tables.md) — Configuring modular loot tables visualized in `#/loot`.
- [Admin Operations & Scaffolding](admin-commands.md) — Complete administrative command reference.
