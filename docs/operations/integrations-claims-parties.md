# Claim Stations & Team Sharing (Claims & Parties)

In modern multiplayer Minecraft servers, players rarely survive or progress in complete isolation. Survival bases feature expansive automated furnace arrays, community brewing facilities, and redstone crafters built within protected land claims or Skyblock islands, while player parties, teams, and island co-ops pool resources and collaborate on endgame crafting goals.

CraftingBlueprints provides unified, optional soft-dependency integrations across major land-claim, Skyblock, and team plugins:

1. **Unified Claim Stations (`ClaimHookProvider`)**: Enables automated workstations (Furnaces/Smelting, Brewing Stands, and 1.21+ Crafters) located inside protected claims or islands (**WorldGuard**, **GriefPrevention**, **Lands**, **SuperiorSkyblock2**, **BentoBox**, plus custom API providers implementing `getId()`) to inherit crafting knowledge from registered claim/island owners, eliminating hopper automation failures while preventing unauthorized player exploits.
2. **Parties & Team Sharing (`TeamHookProvider`)**: Allows teammates (**Parties**, **BetterTeams**, **SuperiorSkyblock2**, **BentoBox**, **Scoreboard** teams, plus `"auto"` detection and custom API providers implementing `getId()`) to share unlocked blueprint knowledge under strict economic safeguards, ensuring collaboration without duplicating or exploiting limited-use items.

```mermaid
flowchart TD
    subgraph Automation["Automated Claim Stations (Unified Claims SPI)"]
        Station["<b>Automated Station</b><br/>Furnace, Crafter, Brewing Stand"]
        Region{"Inside Protected<br/>Claim / Island?"}
        Owners["<b>Query Claim Owners</b><br/>WorldGuard / GP / Lands / Skyblock"]
        CheckUses{"Recipe Has<br/>Finite Uses?"}
        BlockFinite["<b>BLOCK AUTOMATION</b><br/>Finite uses require manual craft"]
        CheckOwners{"Any Owner Has<br/>Valid Blueprint?"}
        AllowAuto["<b>AUTHORIZE SMELT / CRAFT</b><br/>Automated cycle completes"]
        DenyAuto["<b>DENY SMELT / CRAFT</b><br/>Pause progress &amp; emit fail effect"]

        Station --> Region
        Region -->|Yes| CheckUses
        CheckUses -->|uses > 0| BlockFinite
        CheckUses -->|uses == 0| Owners
        Owners --> CheckOwners
        CheckOwners -->|Yes| AllowAuto
        CheckOwners -->|No| DenyAuto
    end

    subgraph Teaming["Team &amp; Party Sharing"]
        PlayerCraft["<b>Player Craft Attempt</b><br/>Inventory, Workbench, Station"]
        SelfCheck{"Player Has<br/>Personal Blueprint?"}
        PartyQuery["<b>Query Team Hook</b><br/>(Parties / BetterTeams / Skyblock / Scoreboard)"]
        ShareFilter{"Teammate Has<br/>Shareable Blueprint?"}
        AllowCraft["<b>ALLOW CRAFT</b><br/>Access shared knowledge"]
        DenyCraft["<b>DENY CRAFT</b><br/>Recipe locked feedback"]

        PlayerCraft --> SelfCheck
        SelfCheck -->|Yes| AllowCraft
        SelfCheck -->|No| PartyQuery
        PartyQuery --> ShareFilter
        ShareFilter -->|Permanent / Timed / Group| AllowCraft
        ShareFilter -->|Usage-Bound Only / None| DenyCraft
    end
```

---

## 1. Unified Claim Stations & Hopper Guard

On servers utilizing land-claim or Skyblock island plugins, players build communal bases with automated logistics. Under standard progression rules, automated stations expecting a direct player ownership tag can fail when fed items via hoppers placed by different teammates or when stations run unattended.

CraftingBlueprints solves this through a unified **Claim Manager** supporting **5 built-in zero-dependency providers** plus custom third-party providers via the Public Java API:

| Provider ID *(Priority)* | Supported Plugin | Resolved Claim / Island Owners |
| :--- | :--- | :--- |
| `worldguard` *(`100`)* | **WorldGuard** | Region owners; automation is governed by `integrations.claims.claim-station-automation` (no custom WorldGuard flags are registered). |
| `griefprevention` *(`90`)* | **GriefPrevention** | Claim owner UUID at block location (admin claims without an owner are ignored). |
| `lands` *(`90`)* | **Lands** | Land owner UUID covering the block location. |
| `superiorskyblock2` *(`80`)* | **SuperiorSkyblock2** | Island owner + official members (excludes temporary co-op guests). |
| `bentobox` *(`80`)* | **BentoBox** | Island owner + `MEMBER_RANK`+ members (excludes temporary `COOP` / `TRUSTED` guests). |
| *Custom SPI* *(Custom)* | External Plugins | Registered via `api.providers().registerClaimHookProvider(plugin, provider)` (`ClaimHookProvider.getId()`). |

When multiple claim plugins coexist, CraftingBlueprints queries all enabled and available providers in descending priority order up to `integrations.claims.max-owners-per-claim` (default `10`, minimum `1`) and short-circuits immediately if a covering provider explicitly denies station automation via `isClaimStationAutomationAllowed(Location)`.

### 1.1 Multi-Owner Claim Inheritance

When an automated event occurs at a workstation block (such as smelting in a furnace, brewing in a stand, or redstone cycling in a 1.21+ Crafter):

1. **Claim / Island Detection**: Queries all active claim providers covering the block location.
2. **Owner Set Resolution**: Collects the registered owner UUIDs from covering claims/islands (capped at `integrations.claims.max-owners-per-claim`).
3. **Knowledge Verification**: Checks whether **any owner** in the set possesses the required blueprint in **permanent**, **active temporal**, or **permission-group** state.
4. **Autonomous Execution**: If at least one owner satisfies the check, the automated process is authorized to proceed. Individual players do not need to stand by furnaces or constantly re-tag hoppers.

### 1.2 Strict Prohibition of Limited-Use Automation

A critical economic vulnerability in automated servers is the unattended draining of valuable blueprints. If hoppers or redstone clocks could process recipes bound to limited-use blueprints (`uses > 0`), an automated setup could consume all remaining charges of a player's rare blueprint while they are offline.

To protect player investments, CraftingBlueprints enforces a strict invariant:

!!! important "Finite-Use Blueprints Cannot Be Automated"
    Blueprints with finite charges (`uses > 0`) **cannot** be executed via hoppers, crafters, or redstone automation under any circumstance.

* **Interception Behavior**: If an automated station attempts to process a recipe requiring a blueprint with `uses > 0`:
  * The operation is cancelled immediately.
  * Furnaces pause at 100% cooking progress without consuming fuel or ore.
  * Crafters emit smoke particles and a fail click sound (`Sound.BLOCK_DISPENSER_FAIL`).
  * Brewing stands cleanly refund top ingredients without voiding awkward potions.
  * **Zero uses are deducted** from any owner or player.
* **Manual Requirement**: Limited-use recipes can **only** be executed via direct human interaction inside the workstation GUI.

### 1.3 Manual GUI Interaction Enforcement (Guillotine Protection)

While automated hoppers and Crafters inside a claim operate using the claim owners' unlocked blueprints, visiting or guest players do **not** inherit claim blueprints when interacting with workstation GUIs manually:

* When a human player opens a furnace, brewing stand, stonecutter, or crafting table inside a claim, access is evaluated against the active player (`whoClicked`).
* If a visiting player has not unlocked the blueprint, they cannot manually craft or extract the restricted item, preventing claim visitors from exploiting base infrastructure (unless shared via an active Party).

### 1.4 Automation Policy Control

No custom WorldGuard region flags are registered. Automated claim station inheritance across WorldGuard and all other built-in claim providers is controlled directly in `config.yml` via `integrations.claims.claim-station-automation: true` (alongside per-provider toggles under `integrations.claims.providers.*` and custom `ClaimHookProvider.isClaimStationAutomationAllowed(Location)` overrides).

---

## 2. Parties & Team Blueprint Sharing

CraftingBlueprints does not force a redundant internal party management system. Instead, it hooks directly into existing server party engines to allow teammates to share unlocked crafting knowledge.

### 2.1 Supported Hook Providers

The plugin connects to third-party team and island systems through a decoupled adapter layer with zero required external JARs:

* **`auto` (Automatic Priority Detection)**: Merges built-in and registered external SPI providers and selects the highest-priority available provider (`parties` `100` → `betterteams` `90` → `superiorskyblock2` `80` → `bentobox` `80` → external SPI default `50` → `scoreboard` `10`). Third-party clan/guild plugins using the default priority (`50`) are automatically preferred over vanilla `scoreboard` without manual `config.yml` edits, and may specify priority `> 100` to supersede built-in integrations.
* **`parties` (Parties by AlessioDP, priority `100`)**: Primary party provider with real-time membership cache invalidation on join, leave, and disband events.
* **`betterteams` (BetterTeams, priority `90`)**: Resolves team IDs and member rosters directly from BetterTeams with real-time membership invalidation on join, leave, and disband events.
* **`superiorskyblock2` (SuperiorSkyblock2, priority `80`)**: Resolves island team rosters using official island members only (strictly excluding temporary co-op guests) with real-time invalidation on join, quit, kick, and disband events.
* **`bentobox` (BentoBox, priority `80`)**: Resolves island team rosters using official `MEMBER_RANK`+ members only (strictly excluding temporary `COOP` and `TRUSTED` guests) with real-time invalidation on join, leave, kick, and island delete events.
* **`scoreboard` (Vanilla Scoreboard Teams, priority `10`)**: Lightweight fallback provider utilizing standard Minecraft scoreboard teams (`/team`). Ideal for mini-games, vanilla-style SMPs, or servers without third-party party plugins.
* **Custom External Providers (API, default priority `50`)**: Third-party clan, guild, or faction plugins can register their own `TeamHookProvider` (identified via `getId()`) using `CraftingBlueprintsProvider.get().providers().registerTeamHookProvider(plugin, provider)`. External providers persist cleanly across `/cb reload` and auto-unregister on plugin disable. See the [Developer API Guide](developer-api.md).
* **`disabled`**: Disables team sharing entirely; all players must unlock blueprints individually.

### 2.2 Strict Sharing Safety Invariants

To maintain economic balance and prevent blueprint duplication exploits, team sharing adheres to strict safety boundaries:

| Blueprint Mode | Shareable with Team? | Behavioral Semantics |
| :--- | :---: | :--- |
| **Permanent Blueprint** (`permanent: true`) | :white_check_mark: **YES** | Teammates can craft the item when `share-permanent: true` (even if the grant carries residual `uses > 0`; zero uses are deducted). |
| **Active Timed Blueprint** (`finishDate > now`) | :white_check_mark: **YES** | Teammates can craft the item when `share-timed: true` until the owner's duration timer expires (even with residual `uses > 0`). |
| **Permission-Group Blueprint** (`craftingblueprints.group.<id>`) | :white_check_mark: **YES** | Teammates can craft the item when `share-group-blueprints: true`. |
| **Purely Usage-Bound Blueprint** (`uses > 0` without unlimited grant) | :x: **NEVER** | Strictly private to the owner. Cannot be shared with team members under any condition. |
| **Expired Timed Blueprint** | :x: **NO** | Sharing automatically terminates once the duration expires. |

When a player executes a craft authorized through a teammate's shared blueprint, CraftingBlueprints dispatches the cancellable `BlueprintSharedAccessEvent` on the primary server thread so third-party plugins can audit or conditionally veto shared access (see [Developer API](developer-api.md)).

!!! note "Strict Workstation Isolation"
    Team-shared blueprints strictly respect workstation boundaries (e.g., an `anvil:sharpness@4` or `blast_furnace:cooked_beef` blueprint owned by a teammate only authorizes crafting on that specific workstation and never leaks across unrelated stations).

!!! warning "Limited-Use Blueprints Are Not Shareable"
    If a recipe is locked behind a blueprint with finite charges (`uses > 0`), party members attempting to craft it will receive a locked recipe notice:
    `<red>This recipe requires a limited-use blueprint and can only be crafted manually by its owner.</red>`
    Teammates cannot consume another player's limited craft uses.

### 2.3 Player Sovereignty (`/cb share`)

Every player maintains full control over whether their unlocked knowledge is accessible to their team members:

```bash
/cb share [on|off|toggle|status]
```

- **Permissions**:
  - `craftingblueprints.share` (default `true`): Allows using `/cb share`.
  - `craftingblueprints.share.use` (default `true`): Allows sharing your unlocked blueprints with teammates.
  - `craftingblueprints.share.receive` (default `true`): Allows crafting using teammates' shared blueprints.
- **Default State**: Controlled by `integrations.team-sharing.default-member-sharing` (`true` by default) upon first profile creation.
- **Immediate Cache Eviction**: When a player toggles sharing off via `/cb share off`, their blueprints are instantly evicted from the team shared cache. Party members lose crafting access immediately.

#### In-Game Feedback Messages:
* **Toggled On**: `<green>Your party members can now craft using your permanent and timed blueprints!</green>`
* **Toggled Off**: `<yellow>You have disabled blueprint sharing. Your party members can no longer use them.</yellow>`
* **Status Query**: Displays whether your personal sharing preference is currently active.

### 2.4 Offline Owner Resolution

In cooperative servers, players often log on at different hours. CraftingBlueprints supports offline blueprint sharing:

* **`require-owner-online: false` (Default)**: Party members can craft using blueprints owned by teammates even when those teammates are offline. Blueprint data is resolved from memory caches without database blocking.
* **`require-owner-online: true`**: Blueprints are only accessible while the owner is actively logged into the server. If the owner logs out, their shared knowledge is temporarily inaccessible to teammates.

### 2.5 In-Memory Team Cache

Teammate membership lookups are cached in memory so party checks never stall crafting or redstone ticks:

* **Immediate Blueprint Updates**: Blueprint eligibility is evaluated live against each teammate's in-memory profile, so new unlocks, revocations, sharing toggles, and expirations take effect **immediately** for teammates.
* **Cached Teammate UUID Sets**: Only the teammate UUID list is cached for `cache-ttl-seconds` (default `15` seconds, minimum `1` second) and invalidated in real time on join, leave, kick, and disband/delete events for **Parties**, **BetterTeams**, **SuperiorSkyblock2**, and **BentoBox**.

---

## 3. Configuration Reference (`config.yml`)

Both integrations are configured under the root `integrations:` block in `config.yml`:

```yaml
# ==============================================================================
# CraftingBlueprints - Integrations & Third-Party Hooks
# ==============================================================================

integrations:
  # ----------------------------------------------------------------------------
  # Unified Claim & Island Station Automation
  # ----------------------------------------------------------------------------
  claims:
    # Master toggle for unified claim station automation
    enabled: true

    # Allows hoppers and Crafter blocks in a claim/island to use the unlimited
    # blueprints of any registered claim/island owner
    claim-station-automation: true

    # Maximum number of claim/island owners evaluated per automated station (default: 10, minimum: 1)
    max-owners-per-claim: 10

    # Per-provider toggles (safely ignored if the corresponding plugin is not installed)
    providers:
      worldguard: true
      griefprevention: true
      lands: true
      superiorskyblock2: true
      bentobox: true

  # ----------------------------------------------------------------------------
  # Party, Team & Island Blueprint Sharing
  # ----------------------------------------------------------------------------
  team-sharing:
    # Master toggle for team blueprint sharing
    enabled: true

    # Available providers: "auto", "parties", "betterteams", "superiorskyblock2",
    # "bentobox", "scoreboard", "disabled" (or custom API provider ID)
    provider: "auto"

    # Share permanent blueprints with party members
    share-permanent: true

    # Share active temporal blueprints with party members
    share-timed: true

    # Share blueprints inherited via permission groups (craftingblueprints.group.<id>)
    share-group-blueprints: true

    # If true, requires the blueprint owner to be online for party members
    # to use their shared blueprints. If false, offline owners' blueprints are valid.
    require-owner-online: false

    # Allows players to toggle their sharing preference using /cb share
    allow-member-toggle: true

    # Default sharing state for newly created player profiles
    default-member-sharing: true

    # Sliding TTL (seconds) for cached teammate lookups
    cache-ttl-seconds: 15
```

!!! note "Strict Finite-Use Invariant"
    Finite-use blueprints (`uses > 0`) are unconditionally excluded from automated claim stations and team sharing.

---

## 4. Diagnostics & Troubleshooting Runbook

### 1. In-Game Diagnostics

| Command | Expected Output / Purpose |
| :--- | :--- |
| `/cb status` | Check if `WorldGuard` and `Parties` hooks are active and loaded under integrations. |
| `/cb share status` | Checks whether your personal blueprint sharing is active. |
| `/cb cani <item>` | Verifies whether you have crafting access to an item (checks personal unlocks, permission groups, and shared team blueprints). |

### 2. Common Symptoms & Remediation

| Symptom | Probable Cause | Remediation |
| :--- | :--- | :--- |
| **Furnace array stops smelting restricted ores** | The recipe requires a limited-use blueprint (`uses > 0`). | Finite-use blueprints cannot be automated via hoppers. The owner must smelt the item manually in the furnace GUI. |
| **Hopper not feeding restricted items in claim** | `integrations.claims.claim-station-automation` is disabled or the matching provider under `integrations.claims.providers` is `false`. | Enable `integrations.claims.claim-station-automation: true` and the relevant provider in `config.yml`, then run `/cb reload`. |
| **Party member cannot craft teammate's blueprint** | Teammate has toggled sharing off (`/cb share off`), or blueprint has finite charges (`uses > 0`). | Have teammate verify sharing with `/cb share on`. Confirm that the blueprint is permanent or timed, not limited-use. |
| **Teammate's blueprint stops working after logout** | `integrations.team-sharing.require-owner-online` is set to `true`. | Set `require-owner-online: false` in `config.yml` and execute `/cb reload` to enable offline sharing. |
| **Crafter clicks with smoke particles in claim** | No claim owner has unlocked the required blueprint, or recipe requires finite uses. | Verify that at least one region owner has unlocked the blueprint permanently. |

---

## Related References

* [1.21 Crafter Block Automation](../mechanics/crafter-automation.md) — Redstone-triggered crafter mechanics and anti-exploit protections.
* [Smelting Stations & Hopper Tracking](../mechanics/smelting-and-furnaces.md) — Furnace tile entity ownership and hopper anti-bypass logic.
* [Brewing Stands & Potion Alchemy](../mechanics/brewing-stand.md) — Potion alchemy interception and persistent tile PDC tracking.
* [Player Command Guide](player-commands.md) — Comprehensive player reference including `/cb share`.
* [Developer API & Bukkit Events](developer-api.md) — Hooking into `BlueprintSharedAccessEvent` and custom `TeamHookProvider` implementations.
