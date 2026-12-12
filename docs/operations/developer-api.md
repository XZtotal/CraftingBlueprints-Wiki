# Developer API & Bukkit Lifecycle Events

CraftingBlueprints provides a stable, pure-Java 17 public API artifact—**`crafting-blueprints-api`**—registered through Bukkit's `ServicesManager`. Third-party plugin developers can query player progression, grant or revoke blueprints safely across clusters, inspect and generate physical blueprint items, evaluate workstation restrictions, register custom SPI providers, and listen to strongly-typed Bukkit lifecycle events—with **zero Kotlin, JSON, or JDBC transitive dependencies**.

---

## Dependency Installation

Declare CraftingBlueprints in your `plugin.yml` (`depend: [CraftingBlueprints]` or `softdepend: [CraftingBlueprints]`), and add `crafting-blueprints-api` as a `compileOnly` / `provided` dependency:

=== "Gradle Kotlin DSL (`build.gradle.kts`)"

    ```kotlin
    repositories {
        mavenCentral()
        maven("https://jitpack.io")
    }

    dependencies {
        compileOnly("me.xztotal.plugins:crafting-blueprints-api:<apiVersion>")
    }
    ```

=== "Gradle Groovy (`build.gradle`)"

    ```groovy
    repositories {
        mavenCentral()
        maven { url 'https://jitpack.io' }
    }

    dependencies {
        compileOnly 'me.xztotal.plugins:crafting-blueprints-api:<apiVersion>'
    }
    ```

=== "Maven (`pom.xml`)"

    ```xml
    <repositories>
        <repository>
            <id>jitpack.io</id>
            <url>https://jitpack.io</url>
        </repository>
    </repositories>

    <dependencies>
        <dependency>
            <groupId>me.xztotal.plugins</groupId>
            <artifactId>crafting-blueprints-api</artifactId>
            <version>${cb.api.version}</version>
            <scope>provided</scope>
        </dependency>
    </dependencies>
    ```

!!! note "Zero Transitive Pollution & Reload Stability"
    `crafting-blueprints-api` is compiled with a Java 17 bytecode target and declares `paper-api` as `compileOnly`, so it never forces a specific Paper version onto your plugin. The registered `CraftingBlueprintsApi` service instance stays valid across `/cb reload` without needing re-lookup.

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

### Public Sub-Services Overview

`CraftingBlueprintsApi` exposes five decoupled domain services:

| Accessor | Interface | Responsibility |
| :--- | :--- | :--- |
| `api.players()` | `PlayerBlueprintService` | Non-blocking O(1) cache reads, async read-only DB queries, and cluster-safe serialized mutations (grant/revoke/share). |
| `api.catalog()` | `BlueprintCatalogService` | Read-only access to all loaded blueprint definitions (`SINGLE`, `PACKAGE`, `MYSTERY`) and default unlocked targets. |
| `api.items()` | `BlueprintItemService` | Create physical blueprint `ItemStack`s, inspect item metadata, and resolve custom item identifiers. |
| `api.stations()` | `StationRestrictionService` | Evaluate whether an item, recipe, or target key is restricted on a specific `CraftingStation`. |
| `api.providers()` | `ProviderRegistry` | Register/unregister custom external `ItemIdentifierProvider`, `TeamHookProvider`, and `ClaimHookProvider` implementations. |

---

## Public Domain Enums (`me.xztotal.plugins.craftingblueprints.api.model`)

The API exposes pure-Java enums so your plugin never depends on magic integers:

- **`BlueprintType`**: `CRAFT`, `ENCHANT`, `POTION`, `SMELT`, `STONECUT`, `ENCHANT_TABLE` (with `getId()` and `fromId(int)`).
- **`CraftingStation`**: `ANY`, `CRAFTING`, `SMITHING`, `FURNACE`, `BLAST_FURNACE`, `SMOKER`, `CAMPFIRE`, `STONECUTTER`, `ANVIL`, `ENCHANT_TABLE`, `BREWING_STAND` (with `getBlueprintType()`, `getAliases()`, `fromString(String)`).
- **`BlueprintDefinitionKind`**: `SINGLE`, `PACKAGE`, `MYSTERY`.
- **`PhysicalItemKind`**: `SINGLE`, `PACKAGE`, `MYSTERY`, `MENU_PROTECTED`, `ITEM_RAW_LORE`, `LOCKED_PREVIEW` (with `isRedeemable()`, `isProtectedUiItem()`, `fromName(String)`).

---

## Sub-Service Quick Reference

### 1. Player Progression (`PlayerBlueprintService`)

Strictly separates **main-thread-safe O(1) cache reads** from **asynchronous `CompletableFuture` database operations**:

- **Synchronous Cache Reads (Main-Thread Safe, Zero JDBC)**:
  - `getProfileStatus(UUID)` → `ProfileLoadStatus` (`LOADED_OWNER`, `READ_ONLY_CACHED`, `LOADING`, `NOT_FOUND`, `NOT_LOADED`)
  - `getCachedProfile(UUID)` / `getCachedProfile(UUID, boolean preloadAsync)`
  - `hasBlueprintCached(UUID, BlueprintType, String blueprintKey, boolean includeSharedAndGroups)`
  - `getBlueprintGrantCached(UUID, BlueprintType, String blueprintKey)`
  - `getUnlockedBlueprintsCached(UUID)` / `getUnlockedBlueprintsCached(UUID, BlueprintType)`
- **Asynchronous Read-Only Queries (Never Steals Cluster Locks)**:
  - `loadProfileAsync(UUID)` → `CompletableFuture<Optional<PlayerBlueprintProfile>>`
  - `hasBlueprintAsync(UUID, BlueprintType, String blueprintKey, boolean includeSharedAndGroups)`
  - `getBlueprintGrantAsync(UUID, BlueprintType, String blueprintKey)`
- **Cluster-Safe Serialized Mutations**:
  - `grantBlueprint(UUID, BlueprintGrantRequest)` → `CompletableFuture<BlueprintMutationResult>`
  - `grantBlueprints(UUID, List<BlueprintGrantRequest>)`
  - `grantDefinedBlueprint(UUID, String definitionId, UnlockSource)`
  - `revokeBlueprint(UUID, BlueprintType, String blueprintKey)`
  - `revokeBlueprints(UUID, Collection<String> blueprintKeys)`
  - `setTeamSharingEnabled(UUID, boolean enabled)`

### 2. Catalog, Items & Stations

- **`BlueprintCatalogService`**: `getDefinition(id)`, `getDefinitions()`, `getDefinitions(BlueprintDefinitionKind)`, `isTargetRegistered(targetKey)`, `getDefaultUnlockedTargets()`.
- **`BlueprintItemService`**: `createBlueprintItem(definitionId [, ownerUuid])`, `isBlueprintItem(item)`, `inspectItem(item)` → `Optional<PhysicalBlueprintInfo>`, `resolveItemIdentifier(item)`, `resolveIdentifierCandidates(item, recipe)`.
- **`StationRestrictionService`**: `isBlueprintRequired(targetKey, BlueprintType|CraftingStation)`, `findBindingRequirement(resultItem, recipe, CraftingStation)`, `evaluate(resultItem, recipe, CraftingStation)`.

### 3. Custom External SPI Providers (`ProviderRegistry`)

Third-party plugins can plug into CraftingBlueprints' custom item matcher, team sharing engine, or claim station automation engine. External providers survive `/cb reload` automatically and are cleaned up on `PluginDisableEvent`:

```java
CraftingBlueprintsApi api = CraftingBlueprintsProvider.get();

// Register a custom ItemIdentifierProvider (me.xztotal.plugins.craftingblueprints.api.item.ItemIdentifierProvider)
api.providers().registerItemIdentifierProvider(myPlugin, customItemProvider);

// Register a custom TeamHookProvider (me.xztotal.plugins.craftingblueprints.api.team.TeamHookProvider)
api.providers().registerTeamHookProvider(myPlugin, customClanProvider);

// Register a custom ClaimHookProvider (me.xztotal.plugins.craftingblueprints.api.claim.ClaimHookProvider)
api.providers().registerClaimHookProvider(myPlugin, customClaimProvider);
```

#### `ItemIdentifierProvider` Contract
```java
package me.xztotal.plugins.craftingblueprints.api.item;

public interface ItemIdentifierProvider {
    String getKey();
    int getPriority();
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
    String getIdentifier();
    boolean isAvailable();
    Set<UUID> getTeammates(UUID playerUuid);
    @Nullable String getTeamId(UUID playerUuid);
}
```

#### `ClaimHookProvider` Contract
```java
package me.xztotal.plugins.craftingblueprints.api.claim;

public interface ClaimHookProvider {
    String getIdentifier();
    default int getPriority() { return 50; }
    boolean isAvailable();
    Set<UUID> getClaimOwnersAt(Location location);
    boolean isClaimStationAutomationAllowed(Location location);
}
```

---

## Bukkit Lifecycle Events

All events reside in package `me.xztotal.plugins.craftingblueprints.api.event` and extend `org.bukkit.event.Event`:

```mermaid
flowchart TD
    Event["<b>org.bukkit.event.Event</b>"]
    Unlock["<b>BlueprintUnlockEvent</b> (Cancellable)"]
    Use["<b>BlueprintUseEvent</b> (Cancellable)"]
    Revoke["<b>BlueprintRevokeEvent</b> (Cancellable)"]
    Buy["<b>BlueprintBuyEvent</b> (Cancellable)"]
    Sell["<b>BlueprintSellEvent</b> (Cancellable)"]
    Shared["<b>BlueprintSharedAccessEvent</b> (Cancellable)"]
    Denied["<b>BlueprintCraftDeniedEvent</b> (Non-cancellable)"]
    Expire["<b>BlueprintExpireEvent</b> (Non-cancellable)"]

    Event --> Unlock
    Event --> Use
    Event --> Revoke
    Event --> Buy
    Event --> Sell
    Event --> Shared
    Event --> Denied
    Event --> Expire
```

### 1. `BlueprintUnlockEvent` *(Cancellable)*
Fired immediately before a player learns a blueprint. If cancelled, the blueprint is not learned and any redeemed physical item is preserved.

| Method | Return Type | Description |
| :--- | :---: | :--- |
| `getPlayer()` | `Player` | The player acquiring the blueprint knowledge. |
| `getBlueprintId()` | `String` | Target blueprint identifier being unlocked. |
| `getType()` | `BlueprintType` | Strongly-typed blueprint category (`getBlueprintType()` also available). |
| `getStation()` | `CraftingStation` | Bound workstation constraint (`ANY` if universal). |
| `isPermanent()` | `boolean` | `true` if unlocked permanently; `false` if finite/timed. |
| `getUses()` | `int` | Configured craft usages granted (`0` if unlimited). |
| `getDurationMs()` | `long` | Temporal duration granted in milliseconds (`0` if none). |
| `getSource()` | `UnlockSource` | Acquisition channel (`COMMAND`, `PHYSICAL_ITEM`, `VAULT_PURCHASE`, `SYNC`, `API`). |
| `getSourceItem()` | `@Nullable ItemStack` | Defensive copy of the redeemed physical item when `PHYSICAL_ITEM`. |
| `getPhysicalItemId()` | `@Nullable String` | Catalog blueprint item ID when unlocked from an item, purchase, or defined grant. |

### 2. `BlueprintUseEvent` *(Cancellable)*
Fired right before deducting uses during crafting, smithing, smelting, stonecutting, enchanting, or brewing. If cancelled, the action aborts and uses are preserved.

| Method | Return Type | Description |
| :--- | :---: | :--- |
| `getPlayer()` | `Player` | The player operating the workstation. |
| `getBlueprintId()` | `String` | Blueprint identifier authorizing the craft. |
| `getType()` | `BlueprintType` | Blueprint category. |
| `getStation()` | `CraftingStation` | Active workstation where the craft occurred. |
| `getUsesDeducted()` | `int` | Number of uses about to be subtracted (typically `1`, or more on shift-craft). |
| `getRemainingUses()` | `int` | Remaining uses after deduction. |
| `isPermanent()` | `boolean` | Whether the blueprint is permanently unlocked. |
| `getExpiresAtMillis()` | `long` | Expiration epoch timestamp in milliseconds (`0` if none). |

### 3. `BlueprintRevokeEvent` *(Cancellable)*
Fired immediately before revoking a blueprint from a player profile via `/cb remove` or `PlayerBlueprintService.revoke*`.

| Method | Return Type | Description |
| :--- | :---: | :--- |
| `getPlayerUuid()` | `UUID` | Target player UUID. |
| `getPlayer()` | `@Nullable Player` | Live player reference if online on this node. |
| `getBlueprintId()` | `String` | Target blueprint identifier being revoked. |
| `getType()` | `BlueprintType` | Blueprint category. |
| `getSource()` | `RevokeSource` | Origin of revocation (`COMMAND` or `API`). |

### 4. `BlueprintCraftDeniedEvent` *(Non-cancellable)*
Fired when a human player's craft/enchant attempt is denied (never fired on `Prepare*` previews, hoppers, or automated Crafters, with zero overhead when no listeners are registered).

| Method | Return Type | Description |
| :--- | :---: | :--- |
| `getPlayer()` | `Player` | The player whose action was denied. |
| `getBlueprintId()` | `String` | Required blueprint identifier that was missing or exhausted. |
| `getType()` | `BlueprintType` | Blueprint category. |
| `getStation()` | `CraftingStation` | Workstation where the denial occurred. |
| `getReason()` | `DenialReason` | `MISSING_BLUEPRINT`, `INSUFFICIENT_USES`, `PROFILE_LOADING`, or `USE_CANCELLED`. |
| `getResultItem()` | `@Nullable ItemStack` | Resulting item stack that was blocked, if applicable. |

### 5. `BlueprintExpireEvent` *(Non-cancellable)*
Fired when a temporal blueprint expires and is evicted from a player's profile (may run async during offline cleanup).
- Fields: `getPlayerUuid()`, `getBlueprintId()`, `getType()`.

### 6. `BlueprintBuyEvent` *(Cancellable)*
Fired during `/cb buy <id>` before withdrawing Vault currency.
- Fields: `getPlayer()`, `getBlueprintId()`, `getPrice()`, `isPhysicalItem()`, `getItemKind()` (`@Nullable BlueprintDefinitionKind`).

### 7. `BlueprintSellEvent` *(Cancellable)*
Fired during `/cb sell` before consuming the held item and depositing Vault currency.
- Fields: `getPlayer()`, `getBlueprintId()`, `getSellPrice()`, `getItem()`, `getItemKind()` (`@Nullable BlueprintDefinitionKind`).

### 8. `BlueprintSharedAccessEvent` *(Cancellable)*
Fired when a player crafts using a teammate's or claim owner's shared blueprint.
- Fields: `getCrafter()`, `getOwnerUuid()`, `getBlueprintId()`, `getType()`, `getStation()`.

---

## Copy-Paste Integration Examples

### Example 1: Granting a Defined Blueprint via API (Java)

```java
import me.xztotal.plugins.craftingblueprints.api.CraftingBlueprintsApi;
import me.xztotal.plugins.craftingblueprints.api.CraftingBlueprintsProvider;
import me.xztotal.plugins.craftingblueprints.api.event.UnlockSource;
import org.bukkit.entity.Player;

public void rewardQuestBlueprint(Player player, String blueprintDefinitionId) {
    CraftingBlueprintsProvider.find().ifPresent(api ->
        api.players()
            .grantDefinedBlueprint(player.getUniqueId(), blueprintDefinitionId, UnlockSource.API)
            .thenAccept(result -> {
                if (result.isSuccess()) {
                    player.sendMessage("§aQuest Reward: Blueprint unlocked!");
                }
            })
    );
}
```

### Example 2: Listening to `BlueprintUnlockEvent` & `BlueprintCraftDeniedEvent` (Java)

```java
import me.xztotal.plugins.craftingblueprints.api.event.BlueprintCraftDeniedEvent;
import me.xztotal.plugins.craftingblueprints.api.event.BlueprintUnlockEvent;
import org.bukkit.Sound;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;

public class QuestProgressionListener implements Listener {

    @EventHandler(priority = EventPriority.MONITOR, ignoreCancelled = true)
    public void onBlueprintUnlock(BlueprintUnlockEvent event) {
        Player player = event.getPlayer();
        if ("smp_netherite_chestplate".equalsIgnoreCase(event.getBlueprintId())) {
            player.sendMessage("§6[Quest] §aMastery Achieved: Netherite forging unlocked!");
            player.giveExp(500);
            player.playSound(player.getLocation(), Sound.UI_TOAST_CHALLENGE_COMPLETE, 1.0f, 1.0f);
        }
    }

    @EventHandler(priority = EventPriority.MONITOR)
    public void onCraftDenied(BlueprintCraftDeniedEvent event) {
        if (event.getReason() == BlueprintCraftDeniedEvent.DenialReason.MISSING_BLUEPRINT) {
            event.getPlayer().sendMessage("§eTip: Complete the Blacksmith quest to unlock " + event.getBlueprintId());
        }
    }
}
```

---

## Thread-Safety, Cluster & Error Handling Contracts

1. **Never Block the Primary Thread**: Synchronous cache queries (`*Cached`) execute in `O(1)` time without JDBC I/O. Never call `.join()` or `.get()` on async `CompletableFuture`s from `Bukkit.isPrimaryThread()`.
2. **Cluster Lock Safety**: Read-only async queries (`loadProfileAsync`, `hasBlueprintAsync`) never steal active player reservations from another network server. Mutations automatically coordinate across cluster nodes and release temporary reservations immediately after completing.
3. **Structured Error Model**:
   - Expected domain outcomes (`PLAYER_NOT_FOUND`, `NO_BENEFIT`, `CANCELLED_BY_EVENT`, `UNKNOWN_BLUEPRINT`, `QUEUE_FULL`, `LOCK_TIMEOUT`) complete normally with a `BlueprintMutationResult`.
   - Infrastructure errors complete exceptionally with `BlueprintApiException`.
4. **Deadlock-Free Atomic Events**: Cancellable events always fire on the primary server thread outside internal player locks, and package unlocks validate every contained blueprint before committing so a single cancellation aborts atomically with zero partial state.
