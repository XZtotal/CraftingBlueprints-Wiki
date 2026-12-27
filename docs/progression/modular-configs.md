# Modular Configurations (`configs/`)

CraftingBlueprints features a modular configuration architecture that allows server operators, development teams, and community pack creators to organize progression groups and recipe restrictions across separate files without cluttering or modifying the global `config.yml`.

---

## Architectural Motivation

On large Minecraft servers, maintaining a single monolithic `config.yml` containing hundreds of permission groups and recipe restrictions leads to operational friction:

* **Merge Conflicts**: Multiple administrators editing `config.yml` simultaneously can overwrite settings or break YAML formatting.
* **Modality Stacking**: Installing an SMP progression pack alongside an RPG magic scroll pack risks overwriting existing server groups.
* **Cluttered Version Control**: Reviewing Git diffs on a 2,000-line configuration file is error-prone.

CraftingBlueprints solves this by introducing the **`configs/`** directory.

```text
plugins/CraftingBlueprints/
├── config.yml                  # Base server settings (Database, Performance, Base Groups)
└── configs/                    # Modular configuration overrides
    ├── smp_ranks.yml           # Custom survival ranks (VIP, Elite)
    ├── alchemy_rules.yml       # Potion & alchemy restriction rules
    └── presets/
        └── hardcore_smp/       # Modular files deployed by 1-Click Presets
            ├── groups.yml
            └── restrictions.yml
```

---

## Directory Scanning & Arbitrary File Naming

When the server starts or when an administrator executes `/cb reload` (requires `craftingblueprints.admin.reload`):

1. **Canonical Folder (`configs/`)**: Modular configuration files live strictly under `plugins/CraftingBlueprints/configs/` (including `configs/presets/<id>/` and any nested subdirectories).
2. **Arbitrary File Naming**: Files **do not require specific names** (such as `groups.yml` or `restrictions.yml`). Any file ending in `.yml` or `.yaml` is inspected.
3. **Supported Top-Level Sections**: The loader checks each discovered file for:
    * `groups:` — Permission group definitions (with `inherits:` strictly as a YAML list).
    * `restrictions:` — Recipe rules nested under `restrictions.restricted-items:` and/or `restrictions.exempt-items:`. Root-level `restricted-items:` outside `restrictions:` is not parsed.
    * `rarities:` — Centralized blueprint rarity tiers (each rarity entry must be a mapping with `display`, `color`, and `order` keys; short string entries are not supported).

Files without these sections are safely ignored without logging warnings.

!!! note "Localization Files (`lang/`)"
    MiniMessage language files live separately under `plugins/CraftingBlueprints/lang/` (`lang/en_us.yml` and `lang/es_es.yml`, with `general.locale: "en_us"` as default fallback), not in `configs/`.

---

## How Modular Files Merge

CraftingBlueprints combines all discovered files in `configs/` with your base `config.yml`, automatically deduplicating overlapping entries:

### 1. Recipe Restrictions & Exemptions (`restrictions.restricted-items` & `restrictions.exempt-items`)
Both `restrictions.restricted-items` and `restrictions.exempt-items` from `config.yml` and every file in `configs/` are combined into unified active rule lists with duplicates removed automatically. Any item matched by `restrictions.exempt-items` stays freely usable even if another file restricts it.

### 2. Permission Groups (`groups:`)
If the same group ID (such as `default` or `vip`) appears in both `config.yml` and one or more files in `configs/`:

* **Blueprint Patterns**: All patterns and item IDs from every file are combined and deduplicated.
* **Inheritance (`inherits:`)**: Parent group lists (`List<String>`) are combined and deduplicated.
* **Display Name (`name:`)**: An explicit `name:` in a modular file overrides the default ID label.

All merged groups are validated for circular inheritance loops as described in [Hierarchical Permission Groups](permission-groups.md).

### 3. Blueprint Rarities (`rarities:`)
Modular files such as `configs/rarities.yml` or `configs/presets/<id>/rarities.yml` can declare or override rarity tiers referenced by root-level `rarity:` on blueprints. Each rarity entry must use the structured mapping form (`display`, `color`, `order`):

```yaml
rarities:
  epic_elite:
    display: "<gradient:#C084FC:#F472B6>Epic+</gradient>"
    color: "#E879F9"
    order: 5
  seasonal:
    display: "<gradient:#FF5555:#FFAA00>Seasonal</gradient>"
    color: "#FF8800"
    order: 8
```

Modular rarity definitions merge cleanly with `config.yml`'s `rarities:` registry and synchronize across multi-server clusters via `configs/_cluster_master.yml` and `cb_cluster_files`.

---

## Production Configuration Examples

### Example 1: Custom Server Ranks (`configs/smp_ranks.yml`)

You can define server-specific progression ranks in their own file:

```yaml
# ==============================================================================
# CraftingBlueprints - SMP Rank Additions
# File: configs/smp_ranks.yml
# ==============================================================================

groups:
  # Extends the existing 'vip' group with additional diamond tools
  vip:
    blueprints:
      - diamond_axe
      - diamond_shovel
      - diamond_hoe

  # Introduces a new endgame rank inheriting from vip
  champion:
    name: "Server Champion"
    inherits:
      - vip
    blueprints:
      - netherite_axe
      - netherite_pickaxe
      - beacon
```

### Example 2: Potion Restrictions & Exemptions (`configs/alchemy_rules.yml`)

Isolate alchemical restrictions and explicit exemptions under `restrictions:`:

```yaml
# ==============================================================================
# CraftingBlueprints - Alchemy Restrictions
# File: configs/alchemy_rules.yml
# ==============================================================================

restrictions:
  restricted-items:
    - "potion:strength.*"
    - "potion:speed_2"
    - "potion:invisibility.*"
    - "potion:turtle_master.*"
  exempt-items:
    - "potion:water"
    - "potion:night_vision"
```

---

## Hot-Reload & Zero Residue

Managing modular configurations is fully dynamic:

### Adding or Modifying Files
Create a new file in `configs/` or edit an existing one, then run:

```text
/cb reload
```

The loader immediately reparses all files, re-merges groups and restrictions, updates the in-memory lookup sets, and logs a clean startup summary:

```text
[CraftingBlueprints] Loaded 4 blueprint groups: default (142 recipes), vip (175 recipes), pro (210 recipes), champion (225 recipes).
[CraftingBlueprints] Loaded 28 recipe restriction rules from 3 configuration files.
```

### Deleting Files (Zero Residue)
If you delete a modular file from `configs/` (or remove an applied preset with `/cb preset remove <id>`, requiring `craftingblueprints.admin.preset.remove`) and run `/cb reload`:

1. The deleted file's groups and restriction rules are **completely purged from memory**.
2. No residual or "orphan" patterns linger in server memory.
3. Groups defined exclusively in the deleted file are removed from Bukkit's permission registry.
4. Server progression instantly reverts to the state defined by remaining files.

---

## Multi-Server Network Synchronization (`configs/_cluster_master.yml`)

In multi-server networks with `cluster.file-sync.enabled: true` using the [Cluster File Distribution Bus](../storage/cluster-file-bus.md), modular configuration files in `configs/` automatically synchronize across all server instances.

Furthermore, CraftingBlueprints keeps node-local settings isolated from shared gameplay rules:
- Each node's `config.yml` remains local (holding node-specific database credentials and `cluster.is-master` role).
- Whenever gameplay rules are configured directly in the **Master Node's** (`cluster.is-master: true`) `config.yml`, the Master automatically compiles them into a virtual cluster file, `configs/_cluster_master.yml`, mirroring:
    - `groups:`
    - `rarities:`
    - `restrictions.restricted-items:`
    - `restrictions.exempt-items:`
- Worker nodes (`cluster.is-master: false`) download `configs/_cluster_master.yml` and merge it into memory alongside their synced modular configs so every server enforces the exact same rules.

---

## Next Steps

* **Explore Recipe Restrictions**: Learn about category prefixes and pattern matching in [Recipe Restrictions](recipe-restrictions.md).
* **Configure Group Hierarchies**: Understand group inheritance and OP isolation in [Hierarchical Permission Groups](permission-groups.md).
* **Deploy Presets**: Use [1-Click Presets](../getting-started/presets-quickstart.md) to automatically populate `configs/presets/` with tested progression suites.
