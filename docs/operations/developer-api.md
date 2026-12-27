# Developer API & Bukkit Lifecycle Events

CraftingBlueprints provides a stable, pure-Java 17 public API artifact—**`crafting-blueprints-api`**—registered through Bukkit's `ServicesManager`. Third-party plugin developers can query player progression, grant or revoke blueprints safely across clusters, inspect and generate physical blueprint items, evaluate workstation restrictions, register custom SPI providers, and listen to strongly-typed Bukkit lifecycle events—with **zero Kotlin, JSON, or JDBC transitive dependencies**.

---

## Dependency Installation

Declare CraftingBlueprints in your `plugin.yml` (`depend: [CraftingBlueprints]` or `softdepend: [CraftingBlueprints]`), and add `crafting-blueprints-api` as a `compileOnly` / `provided` dependency via **JitPack** (`com.github.xzTotal.CraftingBlueprints:crafting-blueprints-api:<tag>`) or a **local/custom Maven repository** (`me.xztotal.plugins:crafting-blueprints-api:<version>`):

=== "Gradle Kotlin DSL (JitPack)"

    ```kotlin
    repositories {
        mavenCentral()
        maven("https://jitpack.io")
    }

    dependencies {
        compileOnly("com.github.xzTotal.CraftingBlueprints:crafting-blueprints-api:<tag>")
    }
    ```

=== "Gradle Groovy (JitPack)"

    ```groovy
    repositories {
        mavenCentral()
        maven { url 'https://jitpack.io' }
    }

    dependencies {
        compileOnly 'com.github.xzTotal.CraftingBlueprints:crafting-blueprints-api:<tag>'
    }
    ```

=== "Maven (JitPack)"

    ```xml
    <repositories>
        <repository>
            <id>jitpack.io</id>
            <url>https://jitpack.io</url>
        </repository>
    </repositories>

    <dependencies>
        <dependency>
            <groupId>com.github.xzTotal.CraftingBlueprints</groupId>
            <artifactId>crafting-blueprints-api</artifactId>
            <version>${cb.api.tag}</version>
            <scope>provided</scope>
        </dependency>
    </dependencies>
    ```

=== "Local / Custom Maven"

    ```kotlin
    // Gradle Kotlin DSL
    dependencies {
        compileOnly("me.xztotal.plugins:crafting-blueprints-api:<version>")
    }
    ```

    ```xml
    <!-- Maven pom.xml -->
    <dependency>
        <groupId>me.xztotal.plugins</groupId>
        <artifactId>crafting-blueprints-api</artifactId>
        <version>${cb.api.version}</version>
        <scope>provided</scope>
    </dependency>
    ```

!!! note "Java 17 Target, SemVer 1.x & Reload Stability"
    `crafting-blueprints-api` targets **Java 17**, carries `@since 1.0.0` across all public API types, follows strict **SemVer 1.x**, and declares `paper-api` as `compileOnly` so it never forces a specific Paper version onto your plugin. All 9 service interfaces (`CraftingBlueprintsApi` and its 8 sub-services) are annotated with `@ApiStatus.NonExtendable`, and the registered `CraftingBlueprintsApi` instance stays valid across `/cb reload` without needing re-lookup.

---

## Accessing the API (`CraftingBlueprintsProvider`)

Retrieve the live `CraftingBlueprintsApi` instance via `CraftingBlueprintsProvider` (backed by Bukkit's `ServicesManager`):

```java
import me.xztotal.plugins.craftingblueprints.api.CraftingBlueprintsApi;
import me.xztotal.plugins.craftingblueprints.api.CraftingBlueprintsProvider;

if (CraftingBlueprintsProvider.isAvailable()) {
    CraftingBlueprintsApi api = CraftingBlueprintsProvider.get();
    // Or safely with Optional:
    CraftingBlueprintsProvider.find().ifPresent(cb -> {
        getLogger().info("Hooked into CraftingBlueprints API v" + cb.getApiVersion());
    });
}
```

### Public Services Overview (`@ApiStatus.NonExtendable`)

`CraftingBlueprintsApi` and its **eight** decoupled sub-services form **9 `@ApiStatus.NonExtendable` service interfaces**:

| Accessor | Interface | Responsibility |
| :--- | :--- | :--- |
| `api.players()` | `PlayerBlueprintService` | Non-blocking cache reads, reactive owner-load futures, custom-station craft checks & consumption, requirement evaluation, and cluster-safe serialized mutations (grant/revoke/clear/share). |
| `api.catalog()` | `BlueprintCatalogService` | Read-only access to blueprint definitions (`SINGLE`, `PACKAGE`, `MYSTERY`), reverse target lookups, rarities, permission groups, default targets, and read-only mystery rolls. |
| `api.items()` | `BlueprintItemService` | Create physical blueprint `ItemStack`s (with optional owner and stack amount), manage ownership, inspect item metadata, redeem scrolls programmatically, and resolve custom item identifiers. |
| `api.stations()` | `StationRestrictionService` | Evaluate item, recipe, and level-capped enchantment restrictions on a `CraftingStation`, query world/loot filters, station enablement toggles, tracked workstation owners, and claim automation. |
| `api.providers()` | `ProviderRegistry` | Register/unregister custom external `ItemIdentifierProvider`, `TeamHookProvider`, `ClaimHookProvider`, `RequirementConditionProvider`, and `CurrencyProvider` SPI extensions, plus team cache invalidation. |
| `api.loot()` | `BlueprintLootService` | Inspect configured world loot pools and tables, and roll blueprint rewards programmatically with optional luck scaling and world filtering. |
| `api.ui()` | `BlueprintUiService` | Open native CraftingBlueprints player progression menus, catalog browser, and blueprint inspection GUIs, plus detect or close active menu sessions. |
| `api.economy()` | `BlueprintEconomyService` | Query effective buyability/sellability and prices (honoring declarative `economy:` policies and fallback sell ratios) and execute official multi-currency, composite-cost, limit-enforced purchases and physical blueprint sales with ownership, prerequisite, and event checks. |

---

## Public Domain Enums (`me.xztotal.plugins.craftingblueprints.api.model`)

The API exposes pure-Java enums so your plugin never depends on magic integers:

- **`BlueprintType`**: `CRAFT`, `ENCHANT`, `POTION`, `SMELT`, `STONECUT`, `ENCHANT_TABLE` (with `fromName(String)`).
- **`CraftingStation`**: `ANY`, `CRAFTING`, `SMITHING`, `FURNACE`, `BLAST_FURNACE`, `SMOKER`, `CAMPFIRE`, `STONECUTTER`, `ANVIL`, `ENCHANT_TABLE`, `BREWING_STAND` (with `getBlueprintType()`, `getAliases()`, `getKeyPrefixes()`, `fromName(String)`, `fromString(String)`, `fromBlueprintKeyPrefix(String)`).
- **`BlueprintDefinitionKind`**: `SINGLE`, `PACKAGE`, `MYSTERY` (with `fromName(String)`).
- **`PhysicalItemKind`**: `SINGLE`, `PACKAGE`, `MYSTERY`, `MENU_PROTECTED`, `LOCKED_PREVIEW` (with `isRedeemable()`, `isProtectedUiItem()`, `toDefinitionKind()`, `fromName(String)`).
- **`BuyDeliveryMode`**: `DIRECT_UNLOCK`, `PHYSICAL_ITEM` (with `fromName(String)`).
- **`GrantMode`**, **`GrantSource`**, and **`ProfileLoadStatus`**: Grant lifecycle and profile cache-state enums.

!!! warning "SemVer 1.x Enum Switch Rule"
    Minor `1.x` releases may add new constants to public enums (`BlueprintType`, `CraftingStation`, `*.Status`, `ReloadScope`, `DenialReason`, `UnlockSource`, `RevokeSource`, `GrantSource`, `BuyDeliveryMode`, etc.). Always include a `default` / `else` branch when switching on public API enums.

!!! tip "Value Semantics & Deterministic Time Checks"
    All immutable API DTOs in `me.xztotal.plugins.craftingblueprints.api.model` use fluent `Builder`s and implement value-based `equals()`, `hashCode()`, and diagnostic `toString()`. `BlueprintGrant` also provides deterministic `isTimedActive(Instant)`, `isExpired(Instant)`, and `isUnlimited(Instant)` overloads for unit testing and snapshot comparisons.

---

## Sub-Service Quick Reference

### 1. Player Progression (`PlayerBlueprintService`)

Strictly separates **main-thread-safe cache reads** from **asynchronous `CompletableFuture` database operations**:

- **Synchronous Cache Reads (Main-Thread Safe, Zero JDBC)**:
  - `getProfileStatus(UUID)` → `ProfileLoadStatus` (`LOADED_OWNER`, `READ_ONLY_CACHED`, `LOADING`, `NOT_FOUND`, `NOT_LOADED`)
  - `getCachedProfile(UUID)` / `getCachedProfile(UUID, boolean preloadAsync)`
  - `hasBlueprintCached(UUID, BlueprintType, String blueprintKey, boolean includeSharedAndGroups)` — honors universal `CRAFT` coverage for `SMELT`/`STONECUT` and, when `includeSharedAndGroups` is `true`, evaluates both exact default unlocks and compiled `restrictions.exempt-items` rules.
  - `hasEnchantmentBlueprintCached(UUID, CraftingStation, String enchantmentKey, int requiredLevel, boolean includeSharedAndGroups)` — evaluates tiered `enchant@level` access across personal, default, group, and team-shared grants.
  - `getHighestUnlockedEnchantmentLevelCached(UUID, CraftingStation, String enchantmentKey)` / `getHighestUnlockedEnchantmentLevelCached(UUID, CraftingStation, String enchantmentKey, boolean includeSharedAndGroups)` — returns highest unlocked cap (`0` if none, `PlayerBlueprintService.UNLIMITED_ENCHANTMENT_LEVEL` / `Integer.MAX_VALUE` if uncapped).
  - `getBlueprintGrantCached(UUID, BlueprintType, String blueprintKey)`
  - `getUnlockedBlueprintsCached(UUID)` / `getUnlockedBlueprintsCached(UUID, BlueprintType)`
  - `getUnlockedCountCached(UUID)` — cached personal blueprint count without list allocation.
  - `getPlayerGroupIdsCached(UUID)` — active permission group IDs on the cached profile.
  - `getPlayerTeamId(UUID)` / `getPlayerTeammates(UUID)` / `getSharedBlueprintsCached(UUID)` — read-only inspection of active team membership and shareable teammate blueprints.
  - `resolveEffectiveAccess(UUID, BlueprintType, String blueprintKey [, CraftingStation])` → `BlueprintAccessInfo` — reports exact `GrantSource` (`DEFAULT_CONFIG`, `GROUP`, `PERSONAL`, `TEAM_SHARED`), matched station/base key, group ID, or teammate owner UUID without firing events or executing JDBC.
- **Asynchronous Read-Only & Reactive Owner-Load Queries (Never Steals Cluster Locks)**:
  - `loadProfileAsync(UUID)` → `CompletableFuture<Optional<PlayerBlueprintProfile>>`
  - `awaitLoadedProfile(UUID)` — completes immediately if already `LOADED_OWNER`, completes as soon as an online player's owner profile finishes loading, or delegates to `loadProfileAsync(UUID)` for offline players without stealing cluster locks.
  - `hasBlueprintAsync(UUID, BlueprintType, String blueprintKey, boolean includeSharedAndGroups)`
  - `getBlueprintGrantAsync(UUID, BlueprintType, String blueprintKey)`
- **Cluster-Safe Serialized Mutations**:
  - `grantBlueprint(UUID, BlueprintGrantRequest)` → `CompletableFuture<BlueprintMutationResult>` *(builder defaults to `UnlockSource.API`)*
  - `grantBlueprints(UUID, List<BlueprintGrantRequest>)`
  - `grantDefinedBlueprint(UUID, String definitionId, UnlockSource [, GrantOptions])` — optional `GrantOptions.builder()` lets callers opt into `checkRequirements`, `playUnlockEffects`, and `notifyPlayer` (returns `REQUIREMENTS_NOT_MET` if prerequisites fail).
  - `revokeBlueprint(UUID, BlueprintType, String blueprintKey)`
  - `revokeBlueprints(UUID, Collection<String> blueprintKeys)` — revokes matching keys across all domains (`crafting`, `enchantment`, and `potion`).
  - `clearBlueprints(UUID)` — atomically revokes all personal blueprints on the profile (fires `BlueprintRevokeEvent` per entry; aborts atomically if any listener cancels).
  - `setTeamSharingEnabled(UUID, boolean enabled)`
- **Synchronous Custom-Station Checks, Consumption & Prerequisites (Main-Thread Safe)**:
  - `canUseBlueprint(Player, BlueprintType, String blueprintKey, CraftingStation [, int usesRequired])` → `BlueprintConsumeResult` — strictly read-only check for custom GUI previews (never deducts uses or fires events; returns `ALLOWED_FINITE_USES` when sufficient finite charges exist). Respects station-specific bypass permissions (including `craftingblueprints.smith.bypass` for `SMITHING`) and `stations.<station>.enabled` toggles (returning `UNRESTRICTED` when a station is disabled).
  - `tryConsumeBlueprint(Player, BlueprintType, String blueprintKey, CraftingStation [, int usesToConsume])` → `BlueprintConsumeResult` — designed for third-party custom crafting stations; evaluates world filters, station-specific bypass permissions, `stations.<station>.enabled` toggles, restrictions, groups, team sharing (`BlueprintSharedAccessEvent`), and personal uses (`BlueprintUseEvent`), atomically deducting finite charges (reflecting any listener adjustment to `usesDeducted`) and dispatching `BlueprintCraftDeniedEvent` on denial.
  - `evaluateRequirements(Player, String definitionId)` → `RequirementEvaluationResult` — evaluates a catalog definition's declarative `requires:` block and all registered external `RequirementConditionProvider`s without mutating player state.

### 2. Catalog, Items, Stations, Loot, UI & Economy

- **`BlueprintCatalogService` (`api.catalog()`)**: `getDefinition(id)`, `getDefinitions()`, `getDefinitions(BlueprintDefinitionKind)`, `findDefinitionsByTarget(targetKey)` (reverse lookup across Singles, Packages, and Mysteries; off-thread calls automatically merge any evicted dynamic items from storage without ever blocking the main thread), `isTargetRegistered(targetKey)`, `getDefaultUnlockedTargets()`, `getRarities()`, `getRarity(idOrDisplay)`, `getGroups()`, `getGroup(groupId)`, `rollMystery(mysteryDefinitionId)` (read-only weighted roll without granting or firing events). `BlueprintDefinition` exposes typed metadata including `getRarityId()`, `getRarityDisplay()`, `getObtainHint()`, `getRequireSneakOverride()`, `getOwnershipOverride()`, `getMaxEnchantmentLevel()`, `getItemVisuals()`, `getRequirements()`, `getEconomyConfig()` (`BlueprintEconomyConfigInfo`), `getShopConfig()` (`BlueprintShopConfigInfo`), and `hasUnlockEffects()`. `getExtra()` returns custom user-defined attributes only, excluding internal persistence, typed `shop` config, and synthetic PDC keys.
- **`BlueprintItemService` (`api.items()`)**: `createBlueprintItem(definitionId [, ownerUuid [, amount]])`, `isGlobalOwnershipEnabled()`, `isOwnershipEffective(definitionId)`, `getOwner(item)`, `setOwner(item, ownerUuid)`, `clearOwner(item)`, `redeemBlueprintItem(player, item)` → `CompletableFuture<BlueprintMutationResult>` (validates ownership, `requires:`, mystery rolls, and unlock effects, decrementing stack amount by 1 only on `APPLIED`), `isBlueprintItem(item)` (checks PDC-tagged redeemable blueprint items only), `inspectItem(item)` → `Optional<PhysicalBlueprintInfo>`, `resolveItemIdentifier(item)`, `resolveIdentifierCandidates(item, recipe)`.
- **`StationRestrictionService` (`api.stations()`)**: `isWorldEnabled(World|String)`, `isLootWorldEnabled(World|String)`, `isStationEnabled(CraftingStation)`, `isBlueprintRequired(targetKey, BlueprintType|CraftingStation)`, `isEnchantmentBlueprintRequired(enchantmentKey, level, BlueprintType|CraftingStation)`, `findBindingRequirement(resultItem, recipe, CraftingStation)`, `evaluate(resultItem, recipe, CraftingStation)` (all honoring `stations.<station>.enabled`), `getTrackedBlockOwner(block)`, `getEffectiveClaimOwners(location)`, `isClaimStationAutomationAllowed(location)`.
- **`BlueprintLootService` (`api.loot()`)**: `isLootEnabled()`, `getPoolIds()`, `getPool(poolId)` → `Optional<LootPoolInfo>`, `rollPool(poolId [, luck], ignoreChance)` → `List<ItemStack>`, `getLootTableKeys()`, `rollTable(lootTableKey [, luck, worldName])` → `List<ItemStack>`.
- **`BlueprintUiService` (`api.ui()`)**: `openMainMenu(viewer)`, `openPlayerMenu(viewer)`, `openPlayerMenu(viewer, targetUuid)` → `CompletableFuture<Boolean>`, `openShop(viewer)`, `openShopCategory(viewer, categoryId)`, `getShopCategoryIds()`, `openBlueprintInfo(viewer, definitionId)`, `openRecipeViewer(viewer, definitionId)`, `openMenu(viewer, menuId [, params])`, `getRegisteredMenuIds()`, `openCatalogMenu(viewer)`, `hasOpenMenu(player)`, `closeMenu(player)`.
- **`BlueprintEconomyService` (`api.economy()`)**: `isEconomyEnabled()`, `isBuyEnabled()`, `isSellEnabled()`, `isCurrencyAvailable(currencySpec)`, `formatCurrency(currencySpec, amount)`, `isDefinitionBuyable(definitionId)`, `isDefinitionSellable(definitionId)`, `getEffectiveBuyCurrency(definitionId)`, `getEffectiveSellCurrency(definitionId)`, `getEffectiveBuyPrice([player,] definitionId)`, `getEffectiveSellPrice([player,] definitionId)`, `canPlayerBuy(player, definitionId)`, `getPurchaseCount(playerUuid, definitionId)`, `getRemainingPurchases(player, definitionId)` (returns `BlueprintEconomyService.UNLIMITED_PURCHASES` / `-1` when unlimited or bypassed), `getRemainingBuyCooldownMillis(player, definitionId)`, `resetPurchaseLimits(playerUuid, definitionIdOrGroup)` → `CompletableFuture<Integer>`, `buyBlueprint(player, definitionId [, asPhysicalItem])` → `BlueprintEconomyResult` (exposing `currencyId` and charged `extraCosts`; statuses include `LIMIT_REACHED`, `ON_COOLDOWN`, `REQUIREMENTS_NOT_MET`, `INSUFFICIENT_FUNDS`, `ALREADY_OWNED`, `NOT_FOR_SALE`, `ECONOMY_DISABLED`), `sellBlueprintItem(player, item)` → `BlueprintEconomyResult`.

### 3. Custom External SPI Providers (`ProviderRegistry`)

Third-party plugins can plug into CraftingBlueprints' custom item matcher, team sharing engine, claim station automation engine, unlock requirement evaluator, or multi-currency economy engine. All five SPI interfaces are unified on `String getId()`. External providers survive `/cb reload` automatically, require owner-scoped unregistration (`unregister*(Plugin owner, String id)` or `unregister*s(Plugin owner)` — there are no single-argument `unregister*(String)` overloads), and are cleaned up on `PluginDisableEvent`:

```java
CraftingBlueprintsApi api = CraftingBlueprintsProvider.get();

// Register a custom ItemIdentifierProvider (me.xztotal.plugins.craftingblueprints.api.item.ItemIdentifierProvider)
api.providers().registerItemIdentifierProvider(myPlugin, customItemProvider);

// Register a custom TeamHookProvider (me.xztotal.plugins.craftingblueprints.api.team.TeamHookProvider)
api.providers().registerTeamHookProvider(myPlugin, customClanProvider);
// Notify CraftingBlueprints immediately when a player changes party/clan membership:
api.providers().invalidateTeamCache(player.getUniqueId());

// Register a custom ClaimHookProvider (me.xztotal.plugins.craftingblueprints.api.claim.ClaimHookProvider)
api.providers().registerClaimHookProvider(myPlugin, customClaimProvider);

// Register a custom RequirementConditionProvider (me.xztotal.plugins.craftingblueprints.api.requirement.RequirementConditionProvider)
api.providers().registerRequirementProvider(myPlugin, customRpgSkillProvider);

// Register a custom CurrencyProvider (me.xztotal.plugins.craftingblueprints.api.economy.CurrencyProvider)
api.providers().registerCurrencyProvider(myPlugin, customTokenCurrencyProvider);
```

#### `ItemIdentifierProvider` Contract
```java
package me.xztotal.plugins.craftingblueprints.api.item;

public interface ItemIdentifierProvider {
    String getId();
    default int getPriority() { return 50; }
    boolean isAvailable();
    @Nullable String identify(@NotNull ItemStack item);
    default @NotNull List<String> identifyAll(@NotNull ItemStack item) { ... }
    default @Nullable String identifyRecipe(@Nullable Recipe recipe) { return null; }
}
```

#### `TeamHookProvider` Contract
```java
package me.xztotal.plugins.craftingblueprints.api.team;

public interface TeamHookProvider {
    String getId();
    default int getPriority() { return 50; }
    boolean isAvailable();
    Set<UUID> getTeammates(UUID playerUuid);
    @Nullable String getTeamId(UUID playerUuid);
}
```
*(When `integrations.team-sharing.provider: "auto"` is configured, external providers using the default priority `50` are automatically selected ahead of vanilla `scoreboard` (`10`), and may use priority `> 100` to supersede built-in integrations such as Parties (`100`).)*

#### `ClaimHookProvider` Contract
```java
package me.xztotal.plugins.craftingblueprints.api.claim;

public interface ClaimHookProvider {
    String getId();
    default int getPriority() { return 50; }
    boolean isAvailable();
    Set<UUID> getClaimOwnersAt(Location location);
    default boolean isClaimStationAutomationAllowed(Location location) { return true; }
}
```

#### `RequirementConditionProvider` Contract
```java
package me.xztotal.plugins.craftingblueprints.api.requirement;

public interface RequirementConditionProvider {
    String getId();
    boolean evaluate(
        @Nullable Player player,
        @Nullable BlueprintDefinition definition,
        @NotNull BlueprintRequirementsInfo requirements
    );
    default @Nullable String getDenialMessageKey(
        @Nullable Player player,
        @Nullable BlueprintDefinition definition,
        @NotNull BlueprintRequirementsInfo requirements
    ) { return null; }
}
```
*(Registered providers run alongside built-in `requires:` checks during physical scroll redemption, `/cb buy`, `BlueprintEconomyService.buyBlueprint`, `evaluateRequirements`, and `grantDefinedBlueprint(..., GrantOptions.checkRequirements(true))`.)*

#### `CurrencyProvider` Contract
```java
package me.xztotal.plugins.craftingblueprints.api.economy;

public interface CurrencyProvider {
    String getId();
    boolean isAvailable();
    default boolean isAvailable(@Nullable String currencyArg) { return isAvailable(); }
    default boolean supportsDecimals() { return true; }
    double getBalance(@NotNull Player player, @Nullable String currencyArg);
    default boolean has(@NotNull Player player, double amount, @Nullable String currencyArg) { ... }
    boolean withdraw(@NotNull Player player, double amount, @Nullable String currencyArg);
    boolean deposit(@NotNull Player player, double amount, @Nullable String currencyArg);
    String format(double amount, @Nullable String currencyArg);
}
```
*(Referenced directly in blueprint YAML as `economy.currency: "<id>"`, `"<id>:<arg>"`, inside `economy.buy.extra_costs`, or mapped to a friendly alias under `economy.currencies` in `config.yml`.)*

---

## Bukkit Lifecycle Events

All **12 public events** reside in `me.xztotal.plugins.craftingblueprints.api.event`, extend `org.bukkit.event.Event`, and are `final` classes built through fluent `Builder`s:

- **Progression & Access**: `BlueprintUnlockEvent` *(Cancellable)*, `BlueprintUseEvent` *(Cancellable)*, `BlueprintExpireEvent`, `BlueprintRevokeEvent` *(Cancellable)*, `BlueprintSharedAccessEvent` *(Cancellable)*
- **Economy & Loot**: `BlueprintBuyEvent` *(Cancellable)*, `BlueprintSellEvent` *(Cancellable)*, `BlueprintLootGenerateEvent` *(Cancellable)*, `BlueprintMysteryRollEvent` *(Cancellable)*
- **System & Audit**: `BlueprintProfileLoadEvent`, `CraftingBlueprintsReloadEvent`, `BlueprintCraftDeniedEvent`

```mermaid
flowchart TD
    Event["<b>org.bukkit.event.Event</b>"]
    Unlock["<b>BlueprintUnlockEvent</b> (Cancellable)"]
    Use["<b>BlueprintUseEvent</b> (Cancellable)"]
    Revoke["<b>BlueprintRevokeEvent</b> (Cancellable)"]
    Buy["<b>BlueprintBuyEvent</b> (Cancellable)"]
    Sell["<b>BlueprintSellEvent</b> (Cancellable)"]
    Shared["<b>BlueprintSharedAccessEvent</b> (Cancellable)"]
    Loot["<b>BlueprintLootGenerateEvent</b> (Cancellable)"]
    Mystery["<b>BlueprintMysteryRollEvent</b> (Cancellable)"]
    Denied["<b>BlueprintCraftDeniedEvent</b> (Non-cancellable)"]
    Expire["<b>BlueprintExpireEvent</b> (Non-cancellable)"]
    ProfileLoad["<b>BlueprintProfileLoadEvent</b> (Non-cancellable)"]
    Reload["<b>CraftingBlueprintsReloadEvent</b> (Non-cancellable)"]

    Event --> Unlock
    Event --> Use
    Event --> Revoke
    Event --> Buy
    Event --> Sell
    Event --> Shared
    Event --> Loot
    Event --> Mystery
    Event --> Denied
    Event --> Expire
    Event --> ProfileLoad
    Event --> Reload
```

### 1. `BlueprintUnlockEvent` *(Cancellable)*
Fired immediately before a player learns a blueprint (for both online and offline grants). If cancelled, the blueprint is not learned and any redeemed physical item is preserved.

| Method | Return Type | Description |
| :--- | :---: | :--- |
| `getPlayerUuid()` | `UUID` | UUID of the player receiving the blueprint (always non-null, even for offline unlocks). |
| `getPlayer()` | `@Nullable Player` | Live Bukkit player instance, or `null` when unlocked offline via API/console. |
| `getBlueprintKey()` | `String` | Canonical blueprint target key being unlocked. |
| `getType()` | `BlueprintType` | Strongly-typed blueprint category. |
| `getStation()` | `CraftingStation` | Bound workstation constraint (`ANY` if universal). |
| `isPermanent()` | `boolean` | `true` if unlocked permanently; `false` if finite/timed. |
| `getUses()` | `int` | Configured craft usages granted (`0` if unlimited). |
| `getDurationMillis()` | `long` | Temporal duration granted in milliseconds (`0L` when permanent or non-temporal). |
| `getSource()` | `UnlockSource` | Acquisition channel (`COMMAND`, `PHYSICAL_ITEM`, `PURCHASE`, `API`). |
| `getSourceItem()` | `@Nullable ItemStack` | Defensive copy of the redeemed physical item when `PHYSICAL_ITEM`. |
| `getDefinitionId()` | `@Nullable String` | Catalog blueprint definition ID when unlocked from an item, purchase, or defined grant. |

### 2. `BlueprintUseEvent` *(Cancellable)*
Fired right before deducting uses during crafting, smithing, smelting, stonecutting, enchanting, or brewing. If cancelled, the action aborts and uses are preserved. Listeners may modify `usesDeducted` via `setUsesDeducted(int)` (for example, setting `0` for RPG charge-preservation skills).

| Method | Return Type | Description |
| :--- | :---: | :--- |
| `getPlayer()` | `Player` | The player operating the workstation. |
| `getBlueprintKey()` | `String` | Canonical blueprint target key authorizing the craft. |
| `getType()` | `BlueprintType` | Blueprint category. |
| `getStation()` | `CraftingStation` | Active workstation where the craft occurred. |
| `getUsesDeducted()` / `setUsesDeducted(int)` | `int` | Number of uses to subtract (`>= 0`; setting `0` allows the craft without deducting charges). |
| `getRemainingUses()` | `int` | Remaining uses after deduction (recalculated automatically if `setUsesDeducted` is called on a finite grant; `BlueprintUseEvent.UNLIMITED_USES` / `-1` for unlimited grants). |
| `isPermanent()` | `boolean` | Whether the blueprint is permanently unlocked. |
| `isTemporary()` | `boolean` | Whether the blueprint is non-permanent (`!isPermanent()`). |
| `getExpiresAtMillis()` | `long` | Expiration epoch timestamp in milliseconds (`0` if none). |

### 3. `BlueprintRevokeEvent` *(Cancellable)*
Fired immediately before revoking a blueprint from a player profile via `/cb remove` or `PlayerBlueprintService.revoke*`.

| Method | Return Type | Description |
| :--- | :---: | :--- |
| `getPlayerUuid()` | `UUID` | Target player UUID. |
| `getPlayer()` | `@Nullable Player` | Live player reference if online on this node. |
| `getBlueprintKey()` | `String` | Canonical blueprint target key being revoked. |
| `getType()` | `BlueprintType` | Blueprint category. |
| `getSource()` | `RevokeSource` | Origin of revocation (`COMMAND` or `API`). |

### 4. `BlueprintCraftDeniedEvent` *(Non-cancellable)*
Fired when a human player's craft/enchant attempt is denied (never fired on `Prepare*` previews, hoppers, or automated Crafters, with zero overhead when no listeners are registered).

| Method | Return Type | Description |
| :--- | :---: | :--- |
| `getPlayer()` | `Player` | The player whose action was denied. |
| `getBlueprintKey()` | `String` | Required canonical blueprint target key that was missing or exhausted. |
| `getType()` | `BlueprintType` | Blueprint category. |
| `getStation()` | `CraftingStation` | Workstation where the denial occurred. |
| `getReason()` | `DenialReason` | `MISSING_BLUEPRINT`, `INSUFFICIENT_USES`, `PROFILE_LOADING`, or `USE_CANCELLED`. |
| `getResultItem()` | `@Nullable ItemStack` | Resulting item stack that was blocked, if applicable. |

### 5. `BlueprintExpireEvent` *(Non-cancellable)*
Fired when a temporal blueprint expires and is evicted from a player's profile (may run async during offline cleanup).
- Fields: `getPlayerUuid()`, `getBlueprintKey()`, `getType()`.

### 6. `BlueprintBuyEvent` *(Cancellable)*
Fired during `/cb buy <id>`, `/cb shop`, or `BlueprintEconomyService.buyBlueprint` purchases before withdrawing funds. Listeners may adjust the final primary charge via `setPrice(double)` or cancel the purchase.
- Fields: `getPlayer()`, `getDefinitionId()`, `getPrice()` / `setPrice(double)`, `getCurrencyId()`, `getExtraCosts()`, `isPhysicalItem()`, `getDefinitionKind()` (`@Nullable BlueprintDefinitionKind`).

### 7. `BlueprintSellEvent` *(Cancellable)*
Fired during `/cb sell` or `BlueprintEconomyService.sellBlueprintItem` before consuming the held item and depositing the payout. Listeners may adjust the payout via `setSellPrice(double)` or cancel the sale.
- Fields: `getPlayer()`, `getDefinitionId()`, `getSellPrice()` / `setSellPrice(double)`, `getCurrencyId()`, `getItem()`, `getDefinitionKind()` (`@Nullable BlueprintDefinitionKind`).

### 8. `BlueprintSharedAccessEvent` *(Cancellable)*
Fired when a player crafts using a teammate's shared blueprint.
- Fields: `getCrafter()`, `getOwnerUuid()`, `getBlueprintKey()`, `getType()`, `getStation()`.

### 9. `CraftingBlueprintsReloadEvent` *(Non-cancellable)*
Fired on the primary server thread once `/cb reload [scope]` or an automatic file-watcher reload finishes updating configuration, YAML blueprints, rarities, restrictions, map images, exports, loot tables, or declarative menus so third-party plugins can invalidate cached state.
- Fields: `getScope()` → `ReloadScope` (`ALL`, `CONFIG`, `LANG`, `BLUEPRINTS`, `IMAGES`, `EXPORTS`, `LOOT`, `MENUS`).

### 10. `BlueprintProfileLoadEvent` *(Non-cancellable)*
Fired on the primary server thread immediately after a player's owner profile finishes loading into cache (for example, following asynchronous `PlayerJoinEvent` loading), allowing plugins to react to profile availability without polling.
- Fields: `getPlayerUuid()`, `getPlayer()` (`@Nullable Player`), `getProfile()` (`PlayerBlueprintProfile`), `isNewProfile()`.

### 11. `BlueprintLootGenerateEvent` *(Cancellable)*
Fired synchronously immediately before injecting rolled blueprint items into a chest, vault, or mob drop. Listeners may inspect, add, remove, or replace items in `getItems()`, or cancel injection entirely.
- Fields: `getLootTableKey()`, `getLocation()` (`@Nullable Location`), `getItems()` (mutable `List<ItemStack>`).

### 12. `BlueprintMysteryRollEvent` *(Cancellable)*
Fired synchronously on the primary server thread right after a Mystery Scroll rolls a reward (during physical redemption or `grantDefinedBlueprint`), immediately before granting the rolled reward. Listeners may override the reward via `setRolledDefinition(BlueprintDefinition)` (resolved against the catalog by definition ID) or cancel the event so no reward is granted and any consumed physical scroll is refunded.
- Fields: `getPlayerUuid()`, `getPlayer()` (`@Nullable Player`), `getMysteryDefinitionId()`, `getRolledDefinition()` / `setRolledDefinition(BlueprintDefinition)`, `getSource()` (`UnlockSource`).

---

## Copy-Paste Integration Examples

### Example 1: Granting a Defined Blueprint via API (Java)

```java
import me.xztotal.plugins.craftingblueprints.api.CraftingBlueprintsProvider;
import me.xztotal.plugins.craftingblueprints.api.event.UnlockSource;
import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.bukkit.plugin.Plugin;

public void rewardQuestBlueprint(Plugin plugin, Player player, String blueprintDefinitionId) {
    CraftingBlueprintsProvider.find().ifPresent(api ->
        api.players()
            .grantDefinedBlueprint(player.getUniqueId(), blueprintDefinitionId, UnlockSource.API)
            .thenAccept(result -> {
                if (result.isSuccess()) {
                    Bukkit.getScheduler().runTask(plugin, () -> {
                        if (player.isOnline()) {
                            player.sendMessage("§aQuest Reward: Blueprint unlocked!");
                        }
                    });
                }
            })
    );
}
```

### Example 2: Listening to `BlueprintUnlockEvent` & `BlueprintCraftDeniedEvent` (Java)

```java
import me.xztotal.plugins.craftingblueprints.api.event.BlueprintCraftDeniedEvent;
import me.xztotal.plugins.craftingblueprints.api.event.BlueprintUnlockEvent;
import me.xztotal.plugins.craftingblueprints.api.event.DenialReason;
import org.bukkit.Sound;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;

public class QuestProgressionListener implements Listener {

    @EventHandler(priority = EventPriority.MONITOR, ignoreCancelled = true)
    public void onBlueprintUnlock(BlueprintUnlockEvent event) {
        Player player = event.getPlayer(); // null for offline API/console grants
        if (player != null && "netherite_chestplate".equalsIgnoreCase(event.getBlueprintKey())) {
            player.sendMessage("§6[Quest] §aMastery Achieved: Netherite forging unlocked!");
            player.giveExp(500);
            player.playSound(player.getLocation(), Sound.UI_TOAST_CHALLENGE_COMPLETE, 1.0f, 1.0f);
        }
    }

    @EventHandler(priority = EventPriority.MONITOR)
    public void onCraftDenied(BlueprintCraftDeniedEvent event) {
        if (event.getReason() == DenialReason.MISSING_BLUEPRINT) {
            event.getPlayer().sendMessage("§eTip: Complete the Blacksmith quest to unlock " + event.getBlueprintKey());
        }
    }
}
```

---

## Thread-Safety, Cluster & Error Handling Contracts

1. **Primary-Thread Enforcement**: Synchronous live-player and world methods (`buyBlueprint`, `sellBlueprintItem`, `redeemBlueprintItem`, `canUseBlueprint`, `tryConsumeBlueprint`, `evaluateRequirements`, player-scoped economy queries, and live block/claim checks in `StationRestrictionService`) enforce `Bukkit.isPrimaryThread()` and throw `IllegalStateException` if called off-thread.
2. **Never Block the Primary Thread & Reschedule Async Callbacks**: Synchronous cache queries (`*Cached`) read directly from memory without JDBC I/O. Never call `.join()` or `.get()` on async `CompletableFuture`s from `Bukkit.isPrimaryThread()`. Returned `CompletableFuture`s may complete on an async worker thread; any callback that touches Bukkit player or world state must schedule back onto the primary server thread.
3. **Cluster Lock Safety**: Read-only async queries (`loadProfileAsync`, `hasBlueprintAsync`) never steal active player reservations from another network server. Mutations automatically coordinate across cluster nodes and release temporary reservations immediately after completing.
4. **Structured Error Model**:
   - Expected domain outcomes (`PLAYER_NOT_FOUND`, `NO_BENEFIT`, `CANCELLED_BY_EVENT`, `UNKNOWN_BLUEPRINT`, `QUEUE_FULL`, `LOCK_TIMEOUT`, `REQUIREMENTS_NOT_MET`, `REJECTED`) complete normally with a `BlueprintMutationResult`.
   - Infrastructure errors complete exceptionally with `BlueprintApiException`.
5. **Deadlock-Free Atomic Events**: Cancellable events always fire on the primary server thread outside internal player locks, and package unlocks validate every contained blueprint before committing so a single cancellation aborts atomically with zero partial state.
