# IDE IntelliSense & Schema Validation

CraftingBlueprints ships JSON Schemas (Draft 7) for both blueprints (`blueprint.schema.json`) and Extended custom menus (`menu.schema.json`). Connecting them in **Visual Studio Code** or **IntelliJ IDEA** enables autocompletion, hover docs, enum validation, and inline typo warnings before restarting your server.

---

## Automatic Schema Provisioning

You don't need to manually hunt down or download schema files:

On every server startup, CraftingBlueprints automatically extracts the latest JSON schemas into:

1. `plugins/CraftingBlueprints/blueprint.schema.json`
2. `plugins/CraftingBlueprints/blueprints/blueprint.schema.json`
3. `plugins/CraftingBlueprints/menus/menu.schema.json` *(for Custom Menu YAML authoring in **CraftingBlueprints Extended**)*

---

## 1. Top-Line Directive (Universal)

The fastest way to enable schema validation in any editor is to place the following directive at **Line 1** of your YAML file:

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
# ==============================================================================
# CraftingBlueprints - My Custom Configuration
# ==============================================================================

singles:
  diamond_sword_blueprint:
    blueprint: DIAMOND_SWORD
    permanent: true
    uses: 0
    price: 5000.0
```

Because `blueprint.schema.json` is located in the same folder, the YAML Language Server immediately attaches and validates your document.

---

## 2. Visual Studio Code Setup

For an optimal workflow across all blueprint files without needing to paste the top-line directive into every file:

### Step 1: Install the YAML Extension
Install the official **YAML Language Support by Red Hat** extension (`redhat.vscode-yaml`) from the Visual Studio Marketplace.

### Step 2: Configure Workspace Schema Mappings
Open your project's `.vscode/settings.json` (or global user settings) and add the following mapping:

```json
{
  "yaml.schemas": {
    "./plugins/CraftingBlueprints/blueprint.schema.json": [
      "plugins/CraftingBlueprints/blueprints/**/*.yml",
      "plugins/CraftingBlueprints/blueprints/**/*.yaml"
    ],
    "./plugins/CraftingBlueprints/menus/menu.schema.json": [
      "plugins/CraftingBlueprints/menus/**/*.yml",
      "plugins/CraftingBlueprints/menus/**/*.yaml"
    ]
  },
  "yaml.validate": true,
  "yaml.hover": true,
  "yaml.completion": true
}
```

```yaml
# yaml-language-server: $schema=./blueprint.schema.json
singles:
  infernal_blade:
    blueprint: NETHERITE_SWORD
    permaneent: true   # ❌ Schema Warning: Property 'permaneent' is not allowed. Did you mean 'permanent'?
```

---

## 3. IntelliJ IDEA / JetBrains Setup

IntelliJ IDEA Ultimate and Community editions feature native JSON Schema support:

1. Open **Settings / Preferences** (`Ctrl + Alt + S` on Windows/Linux, `Cmd + ,` on macOS).
2. Navigate to:  
   **Languages & Frameworks → Schemas and DTDs → JSON Schema Mappings**.

3. Click the **`+` (Add)** icon to create a new mapping:
    - **Name**: `CraftingBlueprints Schema`
    - **Schema file or URL**: Browse and select `plugins/CraftingBlueprints/blueprint.schema.json` (or relative path `./blueprint.schema.json`).
    - **Schema version**: `JSON Schema version 7`.
4. Under **File path pattern**, add:
   ```text
   plugins/CraftingBlueprints/blueprints/**/*.yml
   ```

5. Click **Apply** and **OK**.

---

## Features Provided by the Schema

With schema validation active in your IDE, you gain:

### 1. Instant Autocompletion (`Ctrl + Space`)
Pressing `Ctrl + Space` anywhere in your blueprint file displays valid keys, sub-blocks, and allowable values:

- Root keys: `singles`, `packages`, `mysteries`, `templates`, `default`, `file_default`.
- Blueprint properties: `blueprint`, `max_level`, `name`, `lore`, `permanent`, `uses`, `time`, `price`, `sell_price`, `rarity`, `station`, `requires`, `obtain_hint`, `require_sneak`, `ownership`, `unlock_effects`, `economy`, `shop`, `item`, `map`, `templates`, `extra`.
- Menu properties *(Extended Edition, `menu.schema.json`)*: `menus`, `shop_categories`, `templates`, `type`, `inventory_type`, `layout`, `extra_slots`, `content`, `items`, `widget`, `states`, `actions`, `sounds`, `progress_bar`.
- Map properties: `map.theme` in Base Edition, plus granular layer sub-blocks (`raw_image`, `dither`, `background`, `grid`, `border`, `frame`, `icon`, `badge`, `stamp`, `level_badge`, `title`, `header`, `package_grid`, `mystery`, `overlays`, `texts`) in Extended Edition (see [Technical Drafting Engine Overview](../extended/drafting-overview.md)).
- Canonical station enums: `any`, `crafting`, `smithing`, `furnace`, `blast_furnace`, `smoker`, `campfire`, `stonecutter`, `anvil`, `enchant_table`, `brewing_stand`.

### 2. Typo Protection & Strict Key Linting
If you accidentally misspell a key (such as `proce: 500` instead of `price: 500` or `tiem: 1h` instead of `time: 1h`), your editor flags it with an immediate red squiggly line. This prevents silent errors that might otherwise result in free or permanent items on your server.

### 3. In-Editor Documentation Tooltips
Hovering your mouse over any YAML key displays its official description, unit formats (such as `1h`, `7d`, `1d12h`, `1mo`, `1y`), default values, and example snippets directly inside your editor.

!!! tip "Combine Schema with `/cb validate`"
    While JSON Schema provides real-time linting in your IDE, running `/cb validate [all|blueprints|menus]` (permission: `craftingblueprints.admin.validate`) in-game or from console performs the final server-side check—verifying that materials exist on your specific Minecraft version, layout grids are well-formed, and ID collisions do not exist across your server's database.

---

## AI-Assisted Configuration (`AGENTS.md`)

CraftingBlueprints automatically provisions a set of detailed English **`AGENTS.md`** guides inside `plugins/CraftingBlueprints/` so AI coding assistants (Claude Code, Cursor, Codex, Copilot, etc.) can author valid configurations with minimal errors:

| Generated File | Guidance Provided to AI Assistants |
| :--- | :--- |
| `AGENTS.md` | Directory overview, Base vs. Extended boundaries, validation/reload workflow, and recipe lookup via `exports/minecraft_recipes.txt`. |
| `blueprints/AGENTS.md` | Recommended ID conventions (`p-` for packages, `m-` for mysteries, `<target>-uses<N>` / `<target>-temp<dur>` for non-permanent singles), folder numbering, template scoping, target/station syntax, economy anti-arbitrage rules, flat `shop:` routing, and `map:` options. |
| `menus/AGENTS.md` | Never editing `menus/defaults/`, local override precedence (`priority: 100`), ASCII `layout:` rules, `lang:` & `{?flag}` lore, `when:` predicates, action whitelist, and flat `shop_categories.yml`. |
| `loot/AGENTS.md` | Modular loot tables, valid namespaced table patterns, snake_case settings (`max_blueprints_per_container`, `replace_trash_if_full`, `trash_materials`, `luck_affects_chance`, `luck_modifier`, `rare_find_sound`, `rare_find_sound_effect`), and `/cb loot test` verification. |
| `configs/AGENTS.md` | Modular `restrictions:`, `groups:`, and `rarities:` files, enchantment level thresholds (`@4+`), and never editing `_cluster_master.yml`. |
| `lang/AGENTS.md` | MiniMessage formatting, preserving dynamic placeholders, and creating new locales. |

### Disabling or Customizing `AGENTS.md` (`config.yml`)

Generation is enabled by default (`file-management.generate-ai-guides: true`) and refreshes files only when content changes on startup or `/cb reload`:

```yaml
file-management:
  generate-ai-guides: true   # Set to false to disable generation or edit AGENTS.md manually
```

On multi-server clusters, `AGENTS.md` files are strictly node-local and excluded from Cluster File Sync.
