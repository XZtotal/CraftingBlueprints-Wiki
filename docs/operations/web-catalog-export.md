# Static Web Catalog & Analytics Exporter (`/cb export web-export`)

Generate self-contained static web catalogs of your server's blueprints—including 128×128 map PNG renders, rarity tiers, target progression ladders, economy analytics, mystery roll probabilities, world loot tables, permission groups, and integrity audits—in two independent targets:

* **`/cb export web-export`** → Full admin & economy audit build in `exports/web-export/`.
* **`/cb export web-export-public`** → Sanitized, player-facing build in `exports/web-export-public/`.

No backend server, database connection, Node.js runtime, or external CDN is required. Open `exports/web-export/index.html` directly from your computer (`file://`) for private administration, or upload `exports/web-export-public/` to GitHub Pages, Cloudflare Pages, Netlify, or Nginx as a public catalog for your players.

!!! example "Live Interactive Admin Demo (`survival_master` Preset)"
    Explore a real full **Admin (`web-export`)** build generated from the built-in `survival_master` preset—complete with all **450 blueprints**, 128×128 map renders, the 2D Price Positioning Map, Economy Analytics, World Loot Explorer, Permission Groups, YAML Validation, and the Economy & Integrity Audit:

    [Open Live Admin Web Catalog Demo :material-open-in-new:](../demo/web-export/index.html){ .md-button .md-button--primary target="_blank" rel="noopener" }

---

## Generating the Web Catalog

Choose which target to generate on demand in-game or from the server console—both targets write to separate folders so they never overwrite each other:

```bash
# Full Admin & Audit Catalog (exports/web-export/):
/cb export web-export

# Sanitized Public Player Catalog (exports/web-export-public/):
/cb export web-export-public
```

* **Permission**: `craftingblueprints.admin.export.web` (child of `craftingblueprints.admin.export`, default: `op`).
* **Zero TPS Impact**: Snapshots in-memory registries safely and runs all PNG rendering and file writes asynchronously off the main server thread.
* **Output Locations**:
  * Full build: `plugins/CraftingBlueprints/exports/web-export/` (`in-game-export.web-export.directory`)
  * Public build: `plugins/CraftingBlueprints/exports/web-export-public/` (`in-game-export.web-export.public-directory`)

### Full vs. Public Build Differences

| Export Target | Output Folder | Included Data & Features |
| :--- | :--- | :--- |
| **`web-export`** *(Full / Admin)* | `exports/web-export/` | Includes the Economy & Integrity Audit panel, YAML validation diagnostics (`/cb validate`), source YAML file paths (`fileSource`), permission & PAPI prerequisite details, unlock reward commands, server runtime metadata, and one-click `/cb give` copy shortcuts. |
| **`web-export-public`** *(Public / Players)* | `exports/web-export-public/` | Strips internal YAML file paths (`fileSource`), omits server runtime metadata, YAML validation diagnostics, and admin audits, redacts permission nodes (`permission`, `allPermissions`, `anyPermission`), `papiConditions`, and `unlockEffects.commands`, hides `/cb give` admin shortcuts, and applies the granular `in-game-export.web-export.public.*` section toggles (hiding Analytics, Price Map, Permission Groups, and CSV export by default). |

### Output Directory Layout

Both `exports/web-export/` and `exports/web-export-public/` share the same self-contained layout:

```text
plugins/CraftingBlueprints/exports/<web-export | web-export-public>/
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

Configure web catalog directories and branding under `in-game-export.web-export:` in `plugins/CraftingBlueprints/config.yml`:

```yaml
in-game-export:
  enabled: true
  directory: "exports"
  web-export:
    # Enable automatic static web catalog refresh on reload
    enabled: true

    # Automatically regenerate full web-export on server boot and /cb reload.
    # Defaults to false to keep /cb reload instant on servers with hundreds of maps.
    auto-export-on-reload: false

    # Subdirectory inside in-game-export.directory for /cb export web-export (full)
    directory: "web-export"

    # Subdirectory inside in-game-export.directory for /cb export web-export-public (public)
    public-directory: "web-export-public"

    # Render 128×128 PNG map cards into maps/
    render-map-images: true

    # Header branding title displayed in the web app
    site-title: "CraftingBlueprints Catalog"

    # Currency symbol used for buy/sell prices, margins, and Expected Value (EV)
    currency-symbol: "$"

    # Granular visibility toggles applied exclusively to /cb export web-export-public.
    # Full /cb export web-export always includes all admin views.
    public:
      show-overview: true
      show-catalog: true
      show-families: true
      show-price-map: false
      show-analytics: false
      show-bundles: true
      show-loot: true
      show-groups: false
      show-prices: true
      show-commands: true
      show-csv-export: false
```

### Customizing Public Catalog Visibility (`web-export.public.*`)

Every toggle under `in-game-export.web-export.public:` controls what appears in `/cb export web-export-public` without affecting your private admin export (`/cb export web-export`):

| Key | Default | Effect in `web-export-public` |
| :--- | :---: | :--- |
| `show-overview` | `true` | Shows the `#/overview` summary tab. |
| `show-catalog` | `true` | Shows the `#/catalog` searchable blueprint catalog tab. |
| `show-families` | `true` | Shows the `#/families` progression ladders and category explorer tab. |
| `show-price-map` | `false` | Shows the `#/price-map` 2D scatter canvas (disabled by default for players). |
| `show-analytics` | `false` | Shows the `#/analytics` economy balance charts tab (disabled by default for players). |
| `show-bundles` | `true` | Shows the `#/bundles` packages and mystery scrolls tab. |
| `show-loot` | `true` | Shows the `#/loot` world loot tables tab. When `false`, loot tables and per-blueprint loot sources are also removed from the public JSON dataset. |
| `show-groups` | `false` | Shows the `#/progression` permission groups and prerequisite chains tab (without admin audits). When `false`, group mappings are also removed from the public JSON dataset. |
| `show-prices` | `true` | Shows buy/sell prices, currencies, and economic stats. Set `false` on pure survival/loot servers to hide price UI and strip prices from the public JSON dataset. |
| `show-commands` | `true` | Shows copyable player commands (`/cb info`, `/cb buy`) in the Inspector drawer (`/cb give` is always hidden in public builds). |
| `show-csv-export` | `false` | Shows the **Export CSV** button in the Catalog toolbar. |

Direct hash links to disabled views (for example `#/analytics` or `#/price-map`) automatically redirect to the first enabled tab, and disabled views are omitted from the top navigation bar and `Ctrl+K` quick search.

---

## Included Interactive Views

The exported web application provides **8 specialized views**, localized in **English** (`"en_us"`, default) and **Spanish** (`"es_es"`), plus an instant `Ctrl+K` command/search palette:

| Route | View Name | Capabilities |
| :--- | :--- | :--- |
| `#/overview` | **Overview** | Executive KPI strip, interactive rarity spectrum, modality breakdown (`PERMANENT`, `USES`, `TIMED`, `BUNDLE`, `MYSTERY`), highest-value showcase, and export metadata. |
| `#/catalog` | **Faceted Catalog** | Multi-facet filter rail (kind switcher, multi-select rarity dots, modality chips, domain/category list, price presets & range, **Level-Capped** filter when tiered enchantments exist, unrestricted server item search), view modes (`Compact 64px`, `Gallery 128px`, `Showcase 192px`, `Table` + CSV export including `max_level`), level-cap (`Lv. ≤IV`) & station pills, and a **mouse-resizable Inspector Drawer** with `1×`–`4×` pixel-art zoom, pixel grid toggle, enchantment `Max Level` & `Station` fields, declarative `economyPolicy` chips (buy/sell currencies, composite `extra_costs`, per-player limits/cooldowns, quota group, delivery mode, worlds, time windows, discounts/bonuses, and ownership override badges), tier switcher chips, rendered Minecraft MiniMessage lore tooltip, progression ladder, reverse package/mystery/loot cross-references, and deep-linkable `?bp=<id>` URLs. |
| `#/families` | **Families & Ladders** | Dual-mode **Target Progression Ladders** (automatically grouping tiered enchantment level caps ascending → `USES → TIMED → PERMANENT` tiers with large `96px` crisp pixel-art maps) and **Domain/Category Explorer** (`64px` maps). |
| `#/price-map` | **2D Price Positioning Map** | Full-viewport interactive Pan & Zoom 2D scatter canvas (`1×`–`18×` cursor zoom, click-and-drag pan, rarity legend toggles, median reference bands, large `88px` hover preview card) with **Semantic Level-of-Detail (LOD)** that morphs scatter dots into crisp `44px–128px` pixel-art map cards as you zoom in. |
| `#/analytics` | **Economy Analytics** | Visual charts for Rarity × Kind stacked counts, Min–Median–Max price spreads, Workstation distribution, Package discount percentages, Mystery Expected Value (EV) vs. Price ratios, and Domain × Rarity heatmaps. |
| `#/bundles` | **Packages & Mysteries Workbench** | Master-detail explorer for Package standalone savings breakdowns and Mystery drop tables—complete with level-cap & station badges and an interactive client-side **Roll Simulator** (`×1`, `×10`, `×100`, `×1000`) accurately modeling `ALLOW`, `REROLL_UNOWNED`, and `FALLBACK_SELL_PRICE` duplicate policies. |
| `#/loot` | **World Loot Explorer** | Deduplicated view of all configured loot tables (`loot/*.yml`) with live **Luck Level (`+0` to `+5`)** effective probability scaling and reverse blueprint lookup. |
| `#/progression` | **Groups, Validation & Audit** | Interactive Permission Groups Explorer (showing restricted targets only, tiered enchantment labels, implicit `default` group inheritance with a hide toggle), AND/OR prerequisite dependency chains (`all_permanent_blueprints` / `any_permanent_blueprint`), live YAML Validation report (`full` mode), and the **Economy & Integrity Audit** (`full` mode). |

---

## Automated Economy & Integrity Audit (`/cb export web-export`)

When generated with `/cb export web-export` (full build), the exporter automatically evaluates your catalog and flags common balance or configuration pitfalls under `#/progression`:

1. **Sell Exploits**: Buyable and sellable blueprints sharing the same buy/sell currency where `price > 0` and `sell_price >= price` (infinite-money buy/sell arbitrage risk; cross-currency blueprints such as buying with `item:NETHER_STAR` and selling for `vault` are never false-flagged).
2. **Price Inversions**: Target families where an earlier progression tier (e.g., 1 Use, a short timed lease, or a lower permanent enchantment cap) costs strictly more than a superior tier **within the same currency** (cross-currency tiers never trigger false inversions).
3. **Empty Composites**: Packages or Mysteries whose resolved reward pool is empty (e.g., all entries skipped on an older Minecraft version).
4. **Broken Loot References**: Loot table entries referencing blueprint IDs not present in the active catalog.
5. **Unobtainable Blueprints**: Blueprints that are not effectively buyable (`!buyable`), with zero world loot table references, and zero mystery pool references.
6. **Overpriced Packages**: Packages whose priced components share the package's primary currency and whose `price` exceeds the sum of their standalone contained blueprints (negative discount).
7. **Mystery EV Outliers**: Mysteries with `price > 0` whose priced rewards share the mystery's primary currency and whose Expected Value to Price ratio is above `1.35` (arbitrage hazard) or below `0.40` (poor player value).
8. **Uncovered Restrictions**: Restricted server targets matching `restrictions.restricted-items` that have zero single blueprints defined.
9. **Prerequisite Cycles & Deadlocks**: Circular dependency loops in `requires.all_permanent_blueprints` and unsolvable AND/OR deadlocks involving `requires.any_permanent_blueprint`.

---

## Publishing a Player-Facing Catalog

To publish your catalog on GitHub Pages, Cloudflare Pages, or your server website:

1. *(Optional)* Customize `site-title` and `currency-symbol` under `in-game-export.web-export:` in `config.yml` and run `/cb reload config`.
2. Run `/cb export web-export-public`.
3. Upload the contents of `plugins/CraftingBlueprints/exports/web-export-public/` directly to your static web host.

Your private admin audit remains untouched in `plugins/CraftingBlueprints/exports/web-export/`.

!!! note "Dataset Integration (`data/catalog.json`)"
    External web stores, Discord bots, or community tools can also consume `data/catalog.json` directly. It follows a stable versioned schema (`schemaVersion: 1`, default locale `"en_us"`) containing all blueprints, multi-currency aggregates (`meta.currencies`, `summary.economy.byCurrency`, `buyTotalFormatted`, and `extra_costs`), rarities, target families, loot sources, permission groups, and server targets.

---

## Related References

- [Diagnostics & Recipe Exports](diagnostics-and-exports.md) — Text-based diagnostic dumps (`exports/*.txt`) and `/cb status`.
- [Declarative YAML Anatomy](../authoring/blueprint-yaml-anatomy.md) — Configuring `rarity:`, `requires:`, and `obtain_hint`.
- [World Loot & Chest Injection](world-loot-tables.md) — Configuring modular loot tables visualized in `#/loot`.
- [Admin Operations & Scaffolding](admin-commands.md) — Complete administrative command reference.
