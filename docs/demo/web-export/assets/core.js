(function () {
  'use strict';

  const CB = (window.CB = window.CB || {});

  const LOCALE_KEY = 'cb_web_locale_v2';
  const DRAWER_W_KEY = 'cb_web_drawer_w';

  const DICT = {
    es: {
      'nav.overview': 'Resumen',
      'nav.catalog': 'Catálogo',
      'nav.families': 'Familias',
      'nav.priceMap': 'Mapa de Precios',
      'nav.analytics': 'Analítica',
      'nav.bundles': 'Packs y Mysteries',
      'nav.loot': 'Loot',
      'nav.progression': 'Auditoría',
      'nav.progressionPublic': 'Progresión',
      'top.search': 'Buscar',
      'common.all': 'Todos',
      'common.clear': 'Limpiar',
      'common.clearAll': 'Limpiar filtros',
      'common.close': 'Cerrar',
      'common.copy': 'Copiar',
      'common.copied': 'Copiado',
      'common.inspect': 'Inspeccionar',
      'common.exportCsv': 'Exportar CSV',
      'common.noResults': 'No hay resultados con los filtros actuales.',
      'common.filters': 'Filtros',
      'common.sort': 'Orden',
      'common.price': 'Precio',
      'common.sell': 'Venta',
      'common.currency': 'Moneda',
      'common.rarity': 'Rareza',
      'common.modality': 'Modalidad',
      'common.domain': 'Categoría',
      'common.type': 'Tipo',
      'common.station': 'Estación',
      'common.maxLevel': 'Nivel máx.',
      'common.unlimited': 'Ilimitado',
      'common.attributes': 'Atributos',
      'common.priceRange': 'Rango de precio',
      'common.prev': 'Anterior',
      'common.next': 'Siguiente',
      'common.page': 'Página',
      'overview.title': 'Resumen del Catálogo',
      'overview.sub': 'Visión general de planos, distribución de rarezas, economía y fuentes de obtención.',
      'overview.total': 'Total de planos',
      'overview.families': 'Familias por objetivo',
      'overview.medianMax': 'Mediana / Máximo',
      'overview.loot': 'Tablas de loot',
      'overview.health': 'Salud económica',
      'overview.raritySpectrum': 'Espectro de rarezas',
      'overview.clickFilter': 'Haz clic en una rareza para filtrar el catálogo',
      'overview.modalities': 'Modalidades de acceso',
      'overview.topDomains': 'Categorías principales',
      'overview.topValue': 'Planos de mayor valor',
      'overview.meta': 'Información del export',
      'catalog.title': 'Catálogo de Blueprints',
      'catalog.searchPlaceholder': 'Buscar por ID, nombre, material, lore o pista...',
      'catalog.mode.gallery': 'Galería',
      'catalog.mode.showcase': 'Grande',
      'catalog.mode.compact': 'Compacto',
      'catalog.mode.table': 'Tabla',
      'catalog.sort.rarityDesc': 'Rareza ↓',
      'catalog.sort.rarityAsc': 'Rareza ↑',
      'catalog.sort.priceDesc': 'Precio ↓',
      'catalog.sort.priceAsc': 'Precio ↑',
      'catalog.sort.lootDesc': 'Más Loot',
      'catalog.sort.nameAsc': 'Nombre A–Z',
      'catalog.attr.priced': 'Con precio',
      'catalog.attr.buyable': 'Comprable',
      'catalog.attr.sellable': 'Vendible',
      'catalog.attr.loot': 'En Loot',
      'catalog.attr.sneak': 'Requiere Sneak',
      'catalog.attr.prereqs': 'Con requisitos',
      'catalog.attr.capped': 'Con tope de nivel',
      'catalog.attr.extraCosts': 'Costes extra',
      'catalog.attr.limited': 'Con límites',
      'catalog.preset.free': 'Gratis',
      'catalog.serverItemsTitle': 'Ítems existentes en el servidor (sin restricción o sin plano)',
      'catalog.serverItemsSub': 'Coincidencias con tu búsqueda que existen en el servidor.',
      'catalog.unrestrictedBadge': 'Sin restricción (libre)',
      'catalog.restrictedNoBpBadge': 'Restringido (sin plano)',
      'catalog.targetUnrestricted': 'No restringido',
      'catalog.groupFilter': 'Grupo de permisos',
      'catalog.groupNone': 'Sin grupo',
      'prog.yamlTitle': 'Validación YAML (/cb validate)',
      'prog.yamlOk': 'Todos los archivos YAML son válidos',
      'prog.yamlErrors': 'Se detectaron errores en los archivos YAML',
      'prog.yamlSyntax': 'Errores de sintaxis',
      'prog.yamlDups': 'IDs duplicados',
      'prog.yamlLint': 'Avisos visuales (map lint)',
      'prog.yamlSkipped': 'Planos omitidos (versión MC / target)',
      'prog.yamlClean': 'Sin incidencias en los YAML.',
      'prog.groupSearch': 'Buscar receta o plano en este grupo...',
      'prog.groupAll': 'Todos',
      'prog.groupDirect': 'Directos',
      'prog.groupInherited': 'Heredados',
      'prog.groupPatterns': 'Patrones configurados',
      'prog.hideDefault': 'Ocultar heredados de default',
      'prog.restrictedOnly': 'Solo planos restringidos',
      'insp.groups': 'Desbloqueado por grupos',
      'insp.buyPrereqs': 'Requisitos de compra',
      'insp.sellPrereqs': 'Requisitos de venta',
      'insp.hiddenBuy': 'Oculto en /cb buy',
      'insp.notBuyable': 'No comprable',
      'insp.notSellable': 'No vendible',
      'insp.buyable': 'Comprable',
      'insp.sellable': 'Vendible',
      'insp.freeClaim': 'Gratis',
      'insp.ownershipOn': 'Ownership',
      'insp.ownershipOff': 'Compartible',
      'families.title': 'Agrupación por Familias',
      'families.byTarget': 'Por objetivo (Escaleras)',
      'families.byDomain': 'Por categoría',
      'families.filterPlaceholder': 'Filtrar familias, objetivo o subcategoría...',
      'families.stepsAll': 'Todos (1+)',
      'families.steps2': 'Escaleras (2+)',
      'families.steps3': 'Profundas (3+)',
      'families.inversionsOnly': 'Solo inversiones de precio',
      'families.inversionTag': 'Inversión de precio',
      'analytics.scaleLog': 'Log',
      'analytics.scaleLin': 'Lineal',
      'bundles.evLabel': 'Valor Esperado (EV)',
      'bundles.evPrice': 'EV / Precio',
      'bundles.rewardRange': 'Rango de recompensas',
      'bundles.lootOnly': 'Solo Loot',
      'bundles.roll': 'Tirar',
      'bundles.colReward': 'Recompensa',
      'bundles.colKind': 'Tipo',
      'bundles.colModality': 'Modalidad',
      'bundles.colWeight': 'Peso',
      'bundles.colChance': 'Probabilidad',
      'bundles.colValue': 'Valor',
      'bundles.totalWeight': 'Peso total',
      'prog.direct': 'Directos',
      'prog.inherited': 'Heredados',
      'prog.noBp': 'sin plano',
      'prog.showSkipped': 'Ver planos omitidos',
      'prog.allClearSev': 'Sin hallazgos en esta severidad.',
      'insp.sellBuy': 'Venta / Compra',
      'insp.grid': 'Cuadrícula',
      'pal.views': 'Vistas',
      'pal.blueprints': 'Blueprints',
      'pal.hint': '↑↓ Navegar · ↵ Abrir · Esc Cerrar',
      'pm.title': 'Mapa de Posicionamiento de Precios',
      'pm.sub': 'Rueda del ratón para ampliar, arrastra para navegar. Al hacer zoom los nodos muestran el mapa real de cada blueprint.',
      'pm.xAxis': 'Eje X',
      'pm.yAxis': 'Eje Y',
      'pm.color': 'Color',
      'pm.scale': 'Escala',
      'pm.nodes': 'Nodos',
      'pm.axis.rarity': 'Rareza',
      'pm.axis.modality': 'Modalidad',
      'pm.axis.domain': 'Categoría',
      'pm.axis.loot': 'Fuentes Loot',
      'pm.y.price': 'Compra',
      'pm.y.sell': 'Venta',
      'pm.y.costPerUse': 'Coste/Uso',
      'pm.y.sellRatio': 'Ratio %',
      'pm.currency': 'Moneda',
      'pm.scale.log': 'Log',
      'pm.scale.lin': 'Lineal',
      'pm.lod.auto': 'Auto',
      'pm.lod.dots': 'Puntos',
      'pm.lod.maps': 'Mapas',
      'pm.medians': 'Medianas',
      'pm.reset': 'Ajustar',
      'pm.lodHintDots': 'Rueda para ampliar · Arrastra para mover · Haz zoom para ver las imágenes',
      'pm.lodHintMaps': 'Modo imágenes activo · Clic en cualquier blueprint para abrir el inspector',
      'analytics.title': 'Analítica y Balanceo',
      'analytics.sub': 'Distribución por rarezas, dispersión de precios, estaciones, ahorro de packs y EV de mysteries.',
      'analytics.rarityKind': 'Rareza × Tipo de plano',
      'analytics.priceSpread': 'Dispersión de precios por rareza (Mín — Mediana — Máx)',
      'analytics.stations': 'Tipos y estaciones',
      'analytics.pkgDiscount': 'Ahorro de Packages (%)',
      'analytics.mysteryEv': 'Ratio EV / Precio en Mysteries',
      'analytics.heatmap': 'Matriz de densidad Categoría × Rareza',
      'bundles.title': 'Packs y Mysteries',
      'bundles.sub': 'Comparativa de ahorro en bundles y simulador interactivo de tiradas para Mystery Scrolls.',
      'bundles.mysteries': 'Mysteries',
      'bundles.packages': 'Packages',
      'bundles.searchPlaceholder': 'Filtrar scrolls o packs...',
      'bundles.simulator': 'Simulador de tiradas',
      'bundles.simOwn': 'Simular propiedad permanente (política de duplicados)',
      'bundles.poolTitle': 'Tabla de recompensas ponderadas',
      'loot.title': 'Fuentes de Loot Mundial',
      'loot.sub': 'Tablas de Minecraft deduplicadas con cálculo de probabilidad en vivo según Luck.',
      'loot.searchPlaceholder': 'Buscar estructura, tabla, pool o blueprint...',
      'loot.luck': 'Nivel de Luck',
      'loot.missingBadge': 'No registrado',
      'loot.missingTip': 'Este ID no existe en el catálogo activo (puede ser de una versión superior de MC o un ID desactualizado en loot.yml)',
      'loot.hideMissing': 'Ocultar no registrados',
      'prog.title': 'Progresión, Grupos y Auditoría',
      'prog.sub': 'Jerarquía de grupos de permisos, requisitos de desbloqueo y diagnóstico de balanceo.',
      'prog.titlePublic': 'Progresión y Grupos',
      'prog.subPublic': 'Jerarquía de grupos de permisos y cadenas de requisitos de desbloqueo.',
      'prog.groups': 'Jerarquía de grupos de permisos',
      'prog.prereqs': 'Cadena de requisitos',
      'prog.audit': 'Auditoría económica y de integridad',
      'prog.sev.all': 'Todos',
      'prog.sev.critical': 'Críticos',
      'prog.sev.warning': 'Avisos',
      'prog.sev.info': 'Info',
      'prog.sellExploits': 'Exploit Venta ≥ Compra',
      'prog.sellExploitsSub': 'Blueprints cuyo precio de venta es igual o superior al de compra (riesgo de dinero infinito).',
      'prog.inversions': 'Inversiones de precio',
      'prog.inversionsSub': 'Escalones inferiores (usos/temporal) más caros que un nivel superior o permanente.',
      'prog.emptyComposites': 'Packs o Mysteries vacíos',
      'prog.emptyCompositesSub': 'Composites sin recompensas válidas cargadas (p. ej. ítems de una versión de MC superior).',
      'prog.brokenLoot': 'Referencias de Loot sin blueprint',
      'prog.brokenLootSub': 'IDs definidos en loot/*.yml que no existen en el catálogo activo (no spawnearán o se saltaron en esta versión de MC).',
      'prog.evOutliers': 'Mysteries fuera de rango EV (<40% o >135%)',
      'prog.evOutliersSub': 'Cajas cuyo Valor Esperado se aleja mucho de su precio de tienda.',
      'prog.overpriced': 'Packages con sobreprecio',
      'prog.overpricedSub': 'Bundles más caros que comprar sus blueprints por separado.',
      'prog.unobtainable': 'Sin precio ni loot',
      'prog.unobtainableSub': 'Planos con precio 0 que tampoco aparecen en tablas de loot ni en Mysteries.',
      'prog.uncovered': 'Restricciones sin blueprint',
      'prog.uncoveredSub': 'Recetas bloqueadas por restrictions que todavía no tienen ningún SingleItem creado.',
      'prog.okSell': 'Sin exploits de compra/venta detectados.',
      'prog.okInversions': 'Todas las familias mantienen progresión de precios coherente.',
      'prog.okEmpty': 'Todos los Packs y Mysteries contienen recompensas válidas.',
      'prog.okBrokenLoot': 'Todas las referencias de loot apuntan a blueprints registrados.',
      'prog.okEv': 'Todos los Mysteries están dentro de un rango de EV equilibrado.',
      'prog.okPkg': 'Todos los Packages tienen precio igual o inferior a sus componentes.',
      'prog.okUnobt': 'Todos los planos tienen precio, loot o pool de Mystery.',
      'prog.okUncovered': 'Todas las recetas restringidas evaluadas tienen blueprint.',
      'insp.render': 'Mapa del Blueprint (128×128)',
      'insp.lore': 'Tooltip In-Game',
      'insp.economy': 'Economía y Posicionamiento',
      'insp.relations': 'Referencias Cruzadas',
      'insp.effects': 'Efectos al desbloquear',
      'insp.prereqs': 'Requisitos de desbloqueo',
      'insp.commands': 'Comandos rápidos',
      'insp.dragHint': 'Arrastra el borde izquierdo para redimensionar',
      'insp.back': 'Atrás (botón lateral del ratón)',
      'insp.forward': 'Adelante (botón lateral del ratón)',
      'footer.wiki': 'Wiki oficial',
      'footer.createdBy': 'Creado por',
      'footer.catalogOf': 'Catálogo generado con CraftingBlueprints'
    },
    en: {
      'nav.overview': 'Overview',
      'nav.catalog': 'Catalog',
      'nav.families': 'Families',
      'nav.priceMap': 'Price Map',
      'nav.analytics': 'Analytics',
      'nav.bundles': 'Bundles',
      'nav.loot': 'Loot',
      'nav.progression': 'Audit',
      'nav.progressionPublic': 'Progression',
      'top.search': 'Search',
      'common.all': 'All',
      'common.clear': 'Clear',
      'common.clearAll': 'Clear filters',
      'common.close': 'Close',
      'common.copy': 'Copy',
      'common.copied': 'Copied',
      'common.inspect': 'Inspect',
      'common.exportCsv': 'Export CSV',
      'common.noResults': 'No entries match the current filters.',
      'common.filters': 'Filters',
      'common.sort': 'Sort',
      'common.price': 'Price',
      'common.sell': 'Sell',
      'common.currency': 'Currency',
      'common.rarity': 'Rarity',
      'common.modality': 'Modality',
      'common.domain': 'Category',
      'common.type': 'Kind',
      'common.station': 'Station',
      'common.maxLevel': 'Max Level',
      'common.unlimited': 'Unlimited',
      'common.attributes': 'Attributes',
      'common.priceRange': 'Price Range',
      'common.prev': 'Prev',
      'common.next': 'Next',
      'common.page': 'Page',
      'overview.title': 'Catalog Overview',
      'overview.sub': 'Executive summary of blueprints, rarity distribution, economy, and acquisition channels.',
      'overview.total': 'Total Blueprints',
      'overview.families': 'Target Families',
      'overview.medianMax': 'Median / Max Price',
      'overview.loot': 'Loot Tables',
      'overview.health': 'Economy Health',
      'overview.raritySpectrum': 'Rarity Spectrum',
      'overview.clickFilter': 'Click any rarity tier to filter the catalog',
      'overview.modalities': 'Access Modalities',
      'overview.topDomains': 'Top Categories',
      'overview.topValue': 'Highest Value Blueprints',
      'overview.meta': 'Export Metadata',
      'catalog.title': 'Blueprint Catalog',
      'catalog.searchPlaceholder': 'Search by ID, name, target, lore, or hint...',
      'catalog.mode.gallery': 'Gallery',
      'catalog.mode.showcase': 'Large',
      'catalog.mode.compact': 'Compact',
      'catalog.mode.table': 'Table',
      'catalog.sort.rarityDesc': 'Rarity ↓',
      'catalog.sort.rarityAsc': 'Rarity ↑',
      'catalog.sort.priceDesc': 'Price ↓',
      'catalog.sort.priceAsc': 'Price ↑',
      'catalog.sort.lootDesc': 'Most Loot',
      'catalog.sort.nameAsc': 'Name A–Z',
      'catalog.attr.priced': 'Priced',
      'catalog.attr.buyable': 'Buyable',
      'catalog.attr.sellable': 'Sellable',
      'catalog.attr.loot': 'Lootable',
      'catalog.attr.sneak': 'Sneak Redeem',
      'catalog.attr.prereqs': 'Has Prereqs',
      'catalog.attr.capped': 'Level-Capped',
      'catalog.attr.extraCosts': 'Extra Costs',
      'catalog.attr.limited': 'Purchase Limits',
      'catalog.preset.free': 'Free',
      'catalog.serverItemsTitle': 'Existing Server Items (Unrestricted or No Blueprint)',
      'catalog.serverItemsSub': 'Server items matching your search query.',
      'catalog.unrestrictedBadge': 'Unrestricted (Free)',
      'catalog.restrictedNoBpBadge': 'Restricted (No BP)',
      'catalog.targetUnrestricted': 'Unrestricted',
      'catalog.groupFilter': 'Permission Group',
      'catalog.groupNone': 'No group',
      'prog.yamlTitle': 'YAML Validation (/cb validate)',
      'prog.yamlOk': 'All YAML files validated cleanly',
      'prog.yamlErrors': 'Errors detected in YAML files',
      'prog.yamlSyntax': 'Syntax Errors',
      'prog.yamlDups': 'Duplicate IDs',
      'prog.yamlLint': 'Visual Lint Warnings',
      'prog.yamlSkipped': 'Skipped Items (MC version / target)',
      'prog.yamlClean': 'Zero YAML validation issues.',
      'prog.groupSearch': 'Search unlocked recipe or blueprint in group...',
      'prog.groupAll': 'All',
      'prog.groupDirect': 'Direct',
      'prog.groupInherited': 'Inherited',
      'prog.groupPatterns': 'Configured patterns',
      'prog.hideDefault': 'Hide inherited from default',
      'prog.restrictedOnly': 'Restricted blueprints only',
      'insp.groups': 'Unlocked by Groups',
      'insp.buyPrereqs': 'Purchase Requirements',
      'insp.sellPrereqs': 'Sale Requirements',
      'insp.hiddenBuy': 'Hidden from /cb buy',
      'insp.notBuyable': 'Not buyable',
      'insp.notSellable': 'Not sellable',
      'insp.buyable': 'Buyable',
      'insp.sellable': 'Sellable',
      'insp.freeClaim': 'Free',
      'insp.ownershipOn': 'Ownership',
      'insp.ownershipOff': 'Shareable',
      'families.title': 'Families & Ladders',
      'families.byTarget': 'By Target (Ladders)',
      'families.byDomain': 'By Category',
      'families.filterPlaceholder': 'Filter families, target, or subcategory...',
      'families.stepsAll': 'All (1+)',
      'families.steps2': 'Ladders (2+)',
      'families.steps3': 'Deep (3+)',
      'families.inversionsOnly': 'Price inversions only',
      'families.inversionTag': 'Price inversion',
      'analytics.scaleLog': 'Log',
      'analytics.scaleLin': 'Linear',
      'bundles.evLabel': 'Expected Value (EV)',
      'bundles.evPrice': 'EV / Price',
      'bundles.rewardRange': 'Reward Range',
      'bundles.lootOnly': 'Loot only',
      'bundles.roll': 'Roll',
      'bundles.colReward': 'Reward',
      'bundles.colKind': 'Kind',
      'bundles.colModality': 'Modality',
      'bundles.colWeight': 'Weight',
      'bundles.colChance': 'Chance',
      'bundles.colValue': 'Value',
      'bundles.totalWeight': 'Total weight',
      'prog.direct': 'Direct',
      'prog.inherited': 'Inherited',
      'prog.noBp': 'no bp',
      'prog.showSkipped': 'Show skipped items',
      'prog.allClearSev': 'No findings in this severity bucket.',
      'insp.sellBuy': 'Sell / Buy',
      'insp.grid': 'Grid',
      'pal.views': 'Views',
      'pal.blueprints': 'Blueprints',
      'pal.hint': '↑↓ Navigate · ↵ Open · Esc Close',
      'pm.title': 'Price Positioning Map',
      'pm.sub': 'Scroll to zoom, drag to pan. Zoom in to transform nodes into actual pixel-art blueprint maps.',
      'pm.xAxis': 'X Axis',
      'pm.yAxis': 'Y Axis',
      'pm.color': 'Color',
      'pm.scale': 'Scale',
      'pm.nodes': 'Nodes',
      'pm.axis.rarity': 'Rarity',
      'pm.axis.modality': 'Modality',
      'pm.axis.domain': 'Category',
      'pm.axis.loot': 'Loot Sources',
      'pm.y.price': 'Buy',
      'pm.y.sell': 'Sell',
      'pm.y.costPerUse': 'Cost/Use',
      'pm.y.sellRatio': 'Sell %',
      'pm.currency': 'Currency',
      'pm.scale.log': 'Log',
      'pm.scale.lin': 'Linear',
      'pm.lod.auto': 'Auto',
      'pm.lod.dots': 'Dots',
      'pm.lod.maps': 'Maps',
      'pm.medians': 'Medians',
      'pm.reset': 'Reset',
      'pm.lodHintDots': 'Wheel to zoom · Drag to pan · Zoom in to reveal blueprint maps',
      'pm.lodHintMaps': 'Map artwork mode active · Click any blueprint to inspect',
      'analytics.title': 'Analytics & Economy Balance',
      'analytics.sub': 'Rarity distribution, price spreads, stations, bundle discounts, and Mystery EV ratios.',
      'analytics.rarityKind': 'Rarity × Kind Distribution',
      'analytics.priceSpread': 'Price Spread by Rarity (Min — Median — Max)',
      'analytics.stations': 'Blueprint Types & Stations',
      'analytics.pkgDiscount': 'Package Bundle Savings (%)',
      'analytics.mysteryEv': 'Mystery EV / Shop Price Ratio',
      'analytics.heatmap': 'Category × Rarity Density Matrix',
      'bundles.title': 'Packages & Mysteries Lab',
      'bundles.sub': 'Bundle savings breakdown and interactive roll simulator for Mystery Scrolls.',
      'bundles.mysteries': 'Mysteries',
      'bundles.packages': 'Packages',
      'bundles.searchPlaceholder': 'Filter scrolls or bundles...',
      'bundles.simulator': 'Roll Simulator',
      'bundles.simOwn': 'Simulate permanent ownership (duplicate policy)',
      'bundles.poolTitle': 'Weighted Reward Pool',
      'loot.title': 'World Loot Sources',
      'loot.sub': 'Deduplicated Minecraft loot tables with live Luck probability scaling.',
      'loot.searchPlaceholder': 'Search structure, table, pool, or blueprint...',
      'loot.luck': 'Luck Level',
      'loot.missingBadge': 'Unregistered',
      'loot.missingTip': 'This ID is not loaded in the active catalog (may require a newer MC version or be a stale ID in loot.yml)',
      'loot.hideMissing': 'Hide unregistered',
      'prog.title': 'Progression, Groups & Audit',
      'prog.sub': 'Permission group inheritance hierarchy, unlock prerequisites, and catalog health audit.',
      'prog.titlePublic': 'Progression & Groups',
      'prog.subPublic': 'Permission group inheritance hierarchy and unlock prerequisite chains.',
      'prog.groups': 'Permission Groups Hierarchy',
      'prog.prereqs': 'Unlock Prerequisite Chains',
      'prog.audit': 'Economy & Integrity Audit',
      'prog.sev.all': 'All',
      'prog.sev.critical': 'Critical',
      'prog.sev.warning': 'Warnings',
      'prog.sev.info': 'Info',
      'prog.sellExploits': 'Sell ≥ Buy Exploits',
      'prog.sellExploitsSub': 'Blueprints whose sell price equals or exceeds buy price (infinite money exploit risk).',
      'prog.inversions': 'Price Inversions',
      'prog.inversionsSub': 'Lower tiers (uses/timed) priced higher than a superior or permanent tier.',
      'prog.emptyComposites': 'Empty Packs or Mysteries',
      'prog.emptyCompositesSub': 'Composites with 0 loaded rewards (e.g. entries skipped on this MC version).',
      'prog.brokenLoot': 'Unregistered Loot References',
      'prog.brokenLootSub': 'IDs referenced in loot/*.yml that are missing from the active catalog.',
      'prog.evOutliers': 'Mystery EV Outliers (<40% or >135%)',
      'prog.evOutliersSub': 'Mysteries whose Expected Value deviates far from shop price.',
      'prog.overpriced': 'Overpriced Packages',
      'prog.overpricedSub': 'Bundles priced higher than buying their individual singles.',
      'prog.unobtainable': 'Unpriced & Non-Lootable',
      'prog.unobtainableSub': 'Blueprints with price 0 that do not appear in any loot table or Mystery pool.',
      'prog.uncovered': 'Uncovered Restrictions',
      'prog.uncoveredSub': 'Restricted targets that have no matching SingleItem blueprint yet.',
      'prog.okSell': 'No buy/sell arbitrage exploits detected.',
      'prog.okInversions': 'All target families have monotonic pricing.',
      'prog.okEmpty': 'All Packages and Mysteries have valid rewards.',
      'prog.okBrokenLoot': 'All loot entries reference registered blueprints.',
      'prog.okEv': 'All Mystery Scrolls fall inside balanced EV bounds.',
      'prog.okPkg': 'All Packages are priced at or below standalone sum.',
      'prog.okUnobt': 'Every blueprint has a price, loot source, or mystery pool.',
      'prog.okUncovered': 'All evaluated restricted targets are covered.',
      'insp.render': 'Blueprint Map (128×128)',
      'insp.lore': 'In-Game Lore Preview',
      'insp.economy': 'Economy & Positioning',
      'insp.relations': 'Cross References',
      'insp.effects': 'Unlock Effects',
      'insp.prereqs': 'Unlock Prerequisites',
      'insp.commands': 'Quick Commands',
      'insp.dragHint': 'Drag left edge to resize drawer',
      'insp.back': 'Back (mouse side button)',
      'insp.forward': 'Forward (mouse side button)',
      'footer.wiki': 'Official Wiki',
      'footer.createdBy': 'Created by',
      'footer.catalogOf': 'Catalog generated by CraftingBlueprints'
    }
  };

  function readStorage(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  CB.state = {
    data: null,
    bpMap: new Map(),
    tab: 'overview',
    locale: 'es',
    inspectedId: null,
    drawerWidth: Math.max(440, Math.min(920, parseInt(readStorage(DRAWER_W_KEY, '600'), 10) || 600)),
    inspectorZoom: 2, // 1=128, 2=256, 3=384, 4=512
    inspectorGrid: false,
    paletteOpen: false,
    paletteQuery: '',
    paletteIdx: 0,
    catalog: {
      search: '',
      kind: 'ALL',
      rarities: new Set(),
      modalities: new Set(),
      domains: new Set(),
      station: 'ALL',
      onlyLootable: false,
      onlyPriced: false,
      onlyBuyable: false,
      onlySellable: false,
      onlySneak: false,
      onlyPrereqs: false,
      onlyCapped: false,
      onlyExtraCosts: false,
      onlyLimited: false,
      currency: 'ALL',
      group: 'ALL',
      minPrice: '',
      maxPrice: '',
      sortBy: 'rarityDesc',
      displayMode: 'gallery', // gallery (128) | showcase (192) | compact (64) | table
      railOpen: true
    },
    families: {
      mode: 'target',
      search: '',
      domain: 'ALL',
      minSteps: 2,
      onlyInversions: false
    },
    analytics: {
      spreadScale: 'log'
    },
    bundles: {
      subTab: 'mysteries',
      search: '',
      selectedMysteryId: null,
      simulateOwnership: true,
      simResult: null
    },
    loot: {
      search: '',
      category: 'ALL',
      luck: 0,
      hideMissing: false
    },
    audit: {
      severity: 'all',
      selectedGroupId: null,
      groupSearch: '',
      groupVia: 'all',
      hideDefault: false
    },
    priceMap: {
      xAxis: 'rarity',
      yAxis: 'price',
      colorBy: 'rarity',
      scale: 'log',
      lodMode: 'auto', // auto | dots | maps
      showMedians: true,
      kind: 'ALL',
      domain: 'ALL',
      currency: 'ALL',
      hiddenRarities: new Set()
    }
  };

  CB.initLocale = function (defaultRaw) {
    const saved = readStorage(LOCALE_KEY, '');
    if (saved === 'es' || saved === 'en') {
      CB.state.locale = saved;
    } else {
      CB.state.locale = String(defaultRaw || 'es').toLowerCase().startsWith('en') ? 'en' : 'es';
    }
  };

  CB.setLocale = function (loc) {
    CB.state.locale = loc === 'en' ? 'en' : 'es';
    writeStorage(LOCALE_KEY, CB.state.locale);
    CB.render();
  };

  CB.saveDrawerWidth = function (w) {
    CB.state.drawerWidth = w;
    writeStorage(DRAWER_W_KEY, Math.round(w));
  };

  CB.t = function (key) {
    const table = DICT[CB.state.locale] || DICT.en;
    return table[key] || DICT.en[key] || key;
  };

  CB.sections = function () {
    const meta = CB.state.data && CB.state.data.meta;
    if (meta && meta.sections && typeof meta.sections === 'object') return meta.sections;
    return {
      overview: true,
      catalog: true,
      families: true,
      priceMap: true,
      analytics: true,
      bundles: true,
      loot: true,
      groups: true,
      prices: true,
      commands: true,
      csvExport: true
    };
  };

  CB.isSectionEnabled = function (key) {
    const s = CB.sections();
    return s[key] !== false;
  };

  CB.enabledTabs = function () {
    const meta = CB.state.data && CB.state.data.meta;
    const isPublic = !!(meta && meta.visibility === 'public');
    const out = [];
    if (CB.isSectionEnabled('overview')) out.push('overview');
    if (CB.isSectionEnabled('catalog')) out.push('catalog');
    if (CB.isSectionEnabled('families')) out.push('families');
    if (CB.isSectionEnabled('priceMap') && CB.isSectionEnabled('prices')) out.push('price-map');
    if (CB.isSectionEnabled('analytics')) out.push('analytics');
    if (CB.isSectionEnabled('bundles')) out.push('bundles');
    if (CB.isSectionEnabled('loot')) out.push('loot');
    if (!isPublic || CB.isSectionEnabled('groups')) out.push('progression');
    return out.length ? out : ['catalog'];
  };

  CB.plural = function (n, esOne, esMany, enOne, enMany) {
    if (CB.state.locale === 'es') return n === 1 ? `${n} ${esOne}` : `${n} ${esMany}`;
    return n === 1 ? `${n} ${enOne}` : `${n} ${enMany}`;
  };

  CB.esc = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  CB.safeColor = function (raw, fallback) {
    const fb = fallback || '#71717a';
    if (typeof raw !== 'string') return fb;
    const trimmed = raw.trim();
    if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed)) return trimmed;
    if (/^var\(--[a-z0-9-]+\)$/i.test(trimmed)) return trimmed;
    return fb;
  };

  // ---------------- MiniMessage HTML Renderer ----------------
  const NAMED_COLORS = {
    black: '#52525b', dark_blue: '#3b82f6', dark_green: '#16a34a', dark_aqua: '#06b6d4',
    dark_red: '#dc2626', dark_purple: '#9333ea', gold: '#f59e0b', gray: '#a1a1aa',
    grey: '#a1a1aa', dark_gray: '#71717a', dark_grey: '#71717a', blue: '#60a5fa',
    green: '#4ade80', aqua: '#22d3ee', red: '#f87171', light_purple: '#e879f9',
    yellow: '#fde047', white: '#f4f4f5'
  };
  const LEGACY_MAP = {
    '0': '#52525b', '1': '#3b82f6', '2': '#16a34a', '3': '#06b6d4',
    '4': '#dc2626', '5': '#9333ea', '6': '#f59e0b', '7': '#a1a1aa',
    '8': '#71717a', '9': '#60a5fa', a: '#4ade80', b: '#22d3ee',
    c: '#f87171', d: '#e879f9', e: '#fde047', f: '#f4f4f5'
  };

  function parseHex(hex) {
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    return [parseInt(full.slice(0, 2), 16) || 0, parseInt(full.slice(2, 4), 16) || 0, parseInt(full.slice(4, 6), 16) || 0];
  }

  function resolveCol(tok) {
    const l = tok.trim().toLowerCase();
    if (NAMED_COLORS[l]) return NAMED_COLORS[l];
    if (/^#[0-9a-f]{6}$/i.test(l) || /^#[0-9a-f]{3}$/i.test(l)) return l;
    return null;
  }

  function lerpGrad(stops, ratio) {
    const t = Math.max(0, Math.min(1, ratio)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(t));
    const f = t - i;
    const [r1, g1, b1] = parseHex(stops[i]);
    const [r2, g2, b2] = parseHex(stops[i + 1]);
    return `rgb(${Math.round(r1 + (r2 - r1) * f)},${Math.round(g1 + (g2 - g1) * f)},${Math.round(b1 + (b2 - b1) * f)})`;
  }

  CB.renderMini = function (raw) {
    if (!raw) return '';
    const norm = String(raw).replace(/[&§]([0-9a-fk-or])/gi, (_, c) => {
      const lc = c.toLowerCase();
      if (lc === 'r') return '<reset>';
      if (lc === 'l') return '<bold>';
      if (lc === 'o') return '<italic>';
      if (lc === 'n') return '<underlined>';
      if (lc === 'm') return '<strikethrough>';
      return LEGACY_MAP[lc] ? `<${LEGACY_MAP[lc]}>` : '';
    });

    const regex = /<(\/?)([^<>]+)>/g;
    const stack = [{ color: null, grad: null, b: false, i: false, u: false, s: false }];
    const out = [];
    let last = 0;

    function cssFor(st, ov) {
      const p = [];
      const col = ov || st.color;
      if (col) p.push('color:' + col);
      if (st.b) p.push('font-weight:700');
      if (st.i) p.push('font-style:italic');
      const d = [];
      if (st.u) d.push('underline');
      if (st.s) d.push('line-through');
      if (d.length) p.push('text-decoration:' + d.join(' '));
      return p.join(';');
    }

    function pushChunk(txt) {
      if (!txt) return;
      const st = stack[stack.length - 1];
      if (st.grad && st.grad.length >= 2) {
        const extra = [];
        extra.push(`background-image:linear-gradient(90deg,${st.grad.join(',')})`);
        if (st.b) extra.push('font-weight:700');
        if (st.i) extra.push('font-style:italic');
        const d = [];
        if (st.u) d.push('underline');
        if (st.s) d.push('line-through');
        if (d.length) extra.push('text-decoration:' + d.join(' '));
        out.push(`<span class="mm-grad" style="${extra.join(';')}">${CB.esc(txt)}</span>`);
        return;
      }
      const css = cssFor(st);
      out.push(css ? `<span style="${css}">${CB.esc(txt)}</span>` : CB.esc(txt));
    }

    let m;
    while ((m = regex.exec(norm)) !== null) {
      if (m.index > last) pushChunk(norm.slice(last, m.index));
      last = regex.lastIndex;
      const close = m[1] === '/';
      const body = m[2].trim();
      const lower = body.toLowerCase();
      if (close) {
        if (stack.length > 1) stack.pop();
        continue;
      }
      if (lower === 'reset') {
        stack.length = 1;
        stack[0] = { color: null, grad: null, b: false, i: false, u: false, s: false };
        continue;
      }
      const cur = stack[stack.length - 1];
      const next = { ...cur, grad: cur.grad ? cur.grad.slice() : null };
      if (lower === 'bold' || lower === 'b') { next.b = true; stack.push(next); }
      else if (lower === 'italic' || lower === 'i' || lower === 'em') { next.i = true; stack.push(next); }
      else if (lower === 'underlined' || lower === 'u') { next.u = true; stack.push(next); }
      else if (lower === 'strikethrough' || lower === 'st') { next.s = true; stack.push(next); }
      else if (lower.startsWith('gradient:')) {
        const stops = body.slice(9).split(':').map(resolveCol).filter(Boolean);
        if (stops.length >= 2) { next.grad = stops; next.color = null; stack.push(next); }
      } else if (lower.startsWith('color:') || lower.startsWith('colour:') || lower.startsWith('c:')) {
        const col = resolveCol(body.slice(body.indexOf(':') + 1));
        if (col) { next.color = col; next.grad = null; stack.push(next); }
      } else {
        const col = resolveCol(body);
        if (col) { next.color = col; next.grad = null; stack.push(next); }
        else pushChunk(`<${body}>`);
      }
    }
    if (last < norm.length) pushChunk(norm.slice(last));
    return out.join('');
  };

  // ---------------- Formatters ----------------
  CB.currencySym = function () {
    return (CB.state.data && CB.state.data.meta && CB.state.data.meta.currencySymbol) || '$';
  };

  CB.fmtCurrencyPlain = function (v) {
    if (!Number.isFinite(v) || v <= 0) return '—';
    const sym = CB.currencySym();
    if (Math.abs(v - Math.round(v)) < 0.005) return sym + Math.round(v).toLocaleString('en-US');
    return sym + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  CB.fmtCurrency = function (v) {
    return CB.esc(CB.fmtCurrencyPlain(v));
  };

  CB.fmtCompactPlain = function (v) {
    if (!Number.isFinite(v) || v <= 0) return '—';
    const sym = CB.currencySym();
    if (v >= 1000000) return sym + (v / 1000000).toFixed(2) + 'M';
    if (v >= 10000) return sym + (v / 1000).toFixed(1) + 'k';
    return CB.fmtCurrencyPlain(v);
  };

  CB.fmtCompact = function (v) {
    return CB.esc(CB.fmtCompactPlain(v));
  };

  function humanizeCurrencyToken(tok) {
    return String(tok || '')
      .replace(/^.*:/, '')
      .replace(/_/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  CB.currencyInfo = function (spec) {
    const list = (CB.state.data && CB.state.data.meta && CB.state.data.meta.currencies) || [];
    if (!spec) return null;
    const low = String(spec).trim().toLowerCase();
    return list.find((c) => (c.canonicalSpec && c.canonicalSpec.toLowerCase() === low) || (c.spec && c.spec.toLowerCase() === low)) || null;
  };

  CB.fmtAmountPlain = function (v, currencySpec) {
    if (!Number.isFinite(v) || v <= 0) return '—';
    const info = CB.currencyInfo(currencySpec);
    const raw = currencySpec || (info && info.spec) || 'vault';
    const canonical = (info && info.canonicalSpec ? info.canonicalSpec : String(raw).trim().toLowerCase());
    if (info && info.formatTemplate) {
      const isInt = Math.abs(v - Math.round(v)) < 0.005 || canonical === 'xp' || canonical === 'xp_levels' || canonical === 'levels' || canonical === 'playerpoints' || canonical.startsWith('item:');
      const numStr = isInt ? String(Math.ceil(v)) : v.toFixed(2);
      return info.formatTemplate.replace(/<amount>|\{amount\}/g, numStr);
    }
    if (canonical === 'vault') return CB.fmtCurrencyPlain(v);
    if (canonical === 'xp') return Math.ceil(v).toLocaleString('en-US') + ' XP';
    if (canonical === 'xp_levels' || canonical === 'levels') return Math.ceil(v).toLocaleString('en-US') + ' Lv';
    if (canonical === 'playerpoints') return Math.ceil(v).toLocaleString('en-US') + ' Points';
    if (canonical.startsWith('item:')) return Math.ceil(v).toLocaleString('en-US') + 'x ' + humanizeCurrencyToken(canonical.slice(5));
    if (canonical.startsWith('coinsengine:')) {
      const n = Math.abs(v - Math.round(v)) < 0.005 ? Math.round(v).toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return n + ' ' + humanizeCurrencyToken(canonical.slice(12));
    }
    const n = Math.abs(v - Math.round(v)) < 0.005 ? Math.round(v).toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return n + ' ' + String(raw).trim();
  };

  CB.fmtAmount = function (v, currencySpec) {
    return CB.esc(CB.fmtAmountPlain(v, currencySpec));
  };

  CB.fmtCompactAmountPlain = function (v, currencySpec) {
    if (!Number.isFinite(v) || v <= 0) return '—';
    const info = CB.currencyInfo(currencySpec);
    const canonical = info && info.canonicalSpec ? info.canonicalSpec : String(currencySpec || 'vault').trim().toLowerCase();
    if (canonical === 'vault' && !(info && info.formatTemplate)) return CB.fmtCompactPlain(v);
    if (v >= 1000000) return CB.fmtAmountPlain(Number((v / 1000000).toFixed(2)), currencySpec).replace(/^([^a-zA-Z\s]+)/, '$1M');
    if (v >= 10000 && (canonical === 'xp' || canonical === 'xp_levels' || canonical === 'playerpoints')) {
      const shortVal = (v / 1000).toFixed(1) + 'k';
      if (canonical === 'xp') return shortVal + ' XP';
      if (canonical === 'xp_levels') return shortVal + ' Lv';
      return shortVal + ' Pts';
    }
    return CB.fmtAmountPlain(v, currencySpec);
  };

  CB.fmtCompactAmount = function (v, currencySpec) {
    return CB.esc(CB.fmtCompactAmountPlain(v, currencySpec));
  };

  CB.bpHasCost = function (bp) {
    if (!bp) return false;
    if (bp.price > 0 || bp.hasExtraCosts) return true;
    return !!(bp.economyPolicy && Array.isArray(bp.economyPolicy.extraCosts) && bp.economyPolicy.extraCosts.length > 0);
  };

  CB.fmtBpBuyPlain = function (bp) {
    if (!bp) return '—';
    if (bp.buyTotalFormatted) return bp.buyTotalFormatted;
    if (bp.priceFormatted) return bp.priceFormatted;
    if (bp.price > 0) return CB.fmtAmountPlain(bp.price, bp.buyCurrency || (bp.economyPolicy && bp.economyPolicy.buyCurrency) || 'vault');
    if (bp.economyPolicy && Array.isArray(bp.economyPolicy.extraCosts) && bp.economyPolicy.extraCosts.length > 0) {
      return bp.economyPolicy.extraCosts.map((c) => c.formatted || CB.fmtAmountPlain(c.amount, c.currency)).join(' + ');
    }
    return '—';
  };

  CB.fmtBpBuy = function (bp) {
    return CB.esc(CB.fmtBpBuyPlain(bp));
  };

  CB.fmtBpPrimaryBuyPlain = function (bp) {
    if (!bp) return '—';
    if (bp.priceFormatted) return bp.priceFormatted;
    if (bp.price > 0) return CB.fmtAmountPlain(bp.price, bp.buyCurrency || (bp.economyPolicy && bp.economyPolicy.buyCurrency) || 'vault');
    return '—';
  };

  CB.fmtBpPrimaryBuy = function (bp) {
    return CB.esc(CB.fmtBpPrimaryBuyPlain(bp));
  };

  CB.fmtBpSellPlain = function (bp) {
    if (!bp) return '—';
    if (bp.sellPriceFormatted) return bp.sellPriceFormatted;
    if (bp.sellPrice > 0) return CB.fmtAmountPlain(bp.sellPrice, bp.sellCurrency || (bp.economyPolicy && bp.economyPolicy.sellCurrency) || 'vault');
    return '—';
  };

  CB.fmtBpSell = function (bp) {
    return CB.esc(CB.fmtBpSellPlain(bp));
  };

  CB.fmtPct = function (r, dec) {
    if (!Number.isFinite(r)) return '0%';
    return (r * 100).toFixed(dec == null ? 1 : dec) + '%';
  };

  CB.fmtDuration = function (ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '0s';
    const sec = Math.round(ms / 1000);
    if (sec % 86400 === 0) return (sec / 86400) + 'd';
    if (sec % 3600 === 0) return (sec / 3600) + 'h';
    if (sec % 60 === 0) return (sec / 60) + 'm';
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return [d ? d + 'd' : '', h ? h + 'h' : '', m ? m + 'm' : ''].filter(Boolean).join(' ') || sec + 's';
  };

  CB.toRoman = function (lvl) {
    const n = Number(lvl);
    if (!Number.isFinite(n) || n < 1) return '';
    const map = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    return n <= 10 ? map[n] : String(Math.round(n));
  };

  CB.fmtLevelCap = function (maxLevel) {
    if (maxLevel == null || maxLevel <= 0) return '';
    return 'Lv. ≤' + CB.toRoman(maxLevel);
  };

  CB.fmtStation = function (st) {
    if (!st || st === 'ANY') return '';
    const labels = {
      ANVIL: 'Anvil',
      ENCHANT_TABLE: 'Enchant Table',
      BLAST_FURNACE: 'Blast Furnace',
      SMOKER: 'Smoker',
      FURNACE: 'Furnace',
      CAMPFIRE: 'Campfire',
      STONECUTTER: 'Stonecutter',
      SMITHING: 'Smithing',
      SMITHING_TABLE: 'Smithing',
      BREWING_STAND: 'Brewing',
      CRAFTING: 'Crafting',
      CRAFTING_TABLE: 'Crafting'
    };
    return labels[st] || st.replace(/_/g, ' ');
  };

  CB.fmtModality = function (bp) {
    if (!bp) return '';
    if (bp.modality === 'PERMANENT') return 'PERM';
    if (bp.modality === 'USES') return bp.uses + 'u';
    if (bp.modality === 'TIMED') return CB.fmtDuration(bp.timeMs);
    if (bp.modality === 'BUNDLE') return 'PACK';
    if (bp.modality === 'MYSTERY') return 'ROLL';
    return bp.modality;
  };

  CB.modalityScore = function (bp) {
    if (bp.modality === 'USES') return 1 + Math.min(4, Math.log2(Math.max(1, bp.uses)) * 0.36);
    if (bp.modality === 'TIMED') return 5.2 + Math.min(3.2, Math.log2(Math.max(0.5, bp.timeMs / 3600000) + 1) * 0.35);
    if (bp.modality === 'PERMANENT') return 9.5;
    if (bp.modality === 'BUNDLE') return 10.6;
    return 8.2;
  };

  CB.mapThumbHtml = function (src, alt, size, opts) {
    const o = opts || {};
    const glow = o.glow ? ' glow' : '';
    const safeCol = CB.safeColor(o.rarityColor, '#71717a');
    const borderCol = o.glow && o.rarityColor ? `border-color:${safeCol}88;` : '';
    const grid = o.grid ? '<div class="pixel-grid"></div>' : '';
    const inner = src
      ? `<img src="./${CB.esc(src)}" alt="${CB.esc(alt)}" loading="lazy" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><div class="map-fallback" style="display:none;color:${safeCol}">BP</div>`
      : `<div class="map-fallback" style="color:${safeCol}">BP</div>`;
    return `<div class="map-box${glow}" style="width:${Number(size) || 40}px;height:${Number(size) || 40}px;${borderCol}">${inner}${grid}</div>`;
  };

  CB.exportCsv = function (rows) {
    const headers = ['id', 'name', 'kind', 'target', 'max_level', 'domain', 'rarity', 'modality', 'uses', 'time_ms', 'price', 'buy_currency', 'extra_costs', 'sell_price', 'sell_currency', 'buyable', 'sellable', 'ownership', 'max_purchases', 'cooldown_ms', 'limit_period_ms', 'limit_group', 'sell_ratio', 'cost_per_use', 'station', 'loot_sources', 'require_sneak'];
    const escCsv = (v) => {
      let s = String(v == null ? '' : v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [headers.join(',')];
    for (const b of rows) {
      const isBuyable = b.buyable != null ? b.buyable : b.price > 0;
      const isSellable = b.sellable != null ? b.sellable : b.sellPrice > 0;
      const ep = b.economyPolicy || {};
      const buyCurr = b.buyCurrency || ep.buyCurrency || 'vault';
      const sellCurr = b.sellCurrency || ep.sellCurrency || 'vault';
      const extraStr = (ep.extraCosts || []).map((c) => c.formatted || `${c.amount} ${c.currency}`).join(' + ');
      lines.push([b.id, b.displayNamePlain, b.kind, b.target || '', b.maxLevel != null ? b.maxLevel : '', b.domainLabel, b.rarityTier, b.modality, b.uses, b.timeMs, b.price, buyCurr, extraStr, b.sellPrice, sellCurr, isBuyable, isSellable, b.ownership != null ? b.ownership : '', ep.maxPurchases || 0, ep.cooldownMs || 0, ep.limitPeriodMs || 0, ep.limitGroup || '', b.sellRatio, b.costPerUse, b.station, b.lootSources.length, b.requireSneak].map(escCsv).join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'craftingblueprints-catalog.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // ---------------- Mystery Roll Simulator ----------------
  CB.simulateMystery = function (mystery, rolls, simulateOwnership) {
    const policy = mystery.duplicatePolicy || 'ALLOW';
    const entries = mystery.mysteryEntries || [];
    const totalWeight = entries.reduce((acc, e) => acc + Math.max(0, e.weight), 0);
    const owned = new Set();
    const hits = new Map();
    let consumed = 0, refundedScrolls = 0, vaultRefunds = 0, vaultRefundTotal = 0, rewardBuy = 0;

    for (let i = 0; i < rolls; i++) {
      const eligible = [];
      for (let idx = 0; idx < entries.length; idx++) {
        const e = entries[idx];
        if (e.weight <= 0) continue;
        const key = e.resolvedId || (e.kind + ':' + (e.target || e.displayNamePlain) + ':' + idx);
        const isPerm = e.modality === 'PERMANENT' || e.kind === 'PACKAGE';
        if (simulateOwnership && policy !== 'ALLOW' && isPerm && owned.has(key)) continue;
        eligible.push({ e, key, isPerm });
      }

      if (eligible.length === 0) {
        if (policy === 'FALLBACK_SELL_PRICE' && mystery.sellPrice > 0) {
          consumed++;
          vaultRefunds++;
          vaultRefundTotal += mystery.sellPrice;
          rewardBuy += mystery.sellPrice;
        } else {
          refundedScrolls++;
        }
        continue;
      }

      const wSum = eligible.reduce((a, x) => a + x.e.weight, 0);
      let r = Math.random() * wSum;
      let pick = eligible[eligible.length - 1];
      for (const cand of eligible) {
        r -= cand.e.weight;
        if (r <= 0) { pick = cand; break; }
      }

      consumed++;
      if (simulateOwnership && pick.isPerm) owned.add(pick.key);
      rewardBuy += pick.e.price;
      const prev = hits.get(pick.key);
      if (prev) prev.count++;
      else hits.set(pick.key, { entry: pick.e, count: 1 });
    }

    const totalSpent = consumed * mystery.price;
    const roi = totalSpent > 0 ? ((rewardBuy - totalSpent) / totalSpent) * 100 : 0;
    const hitList = Array.from(hits.entries()).map(([key, h]) => ({
      key,
      entry: h.entry,
      count: h.count,
      actualShare: consumed > 0 ? h.count / consumed : 0,
      expectedShare: totalWeight > 0 ? h.entry.weight / totalWeight : 0
    })).sort((a, b) => b.count - a.count);

    return { rollsRequested: rolls, rollsConsumed: consumed, refundedScrolls, vaultRefunds, vaultRefundTotal, totalSpent, rewardBuy, roi, hits: hitList };
  };

  // ---------------- Catalog Filtering Helper ----------------
  CB.getFilteredCatalog = function () {
    const list = (CB.state.data && CB.state.data.blueprints) || [];
    const f = CB.state.catalog;
    const q = f.search.trim().toLowerCase();
    const minP = f.minPrice !== '' ? Number(f.minPrice) : null;
    const maxP = f.maxPrice !== '' ? Number(f.maxPrice) : null;

    const out = list.filter((bp) => {
      if (f.kind !== 'ALL' && bp.kind !== f.kind) return false;
      if (f.rarities.size > 0 && !f.rarities.has(bp.rarityTier)) return false;
      if (f.modalities.size > 0 && !f.modalities.has(bp.modality)) return false;
      if (f.domains.size > 0 && !f.domains.has(bp.domainKey)) return false;
      if (f.station !== 'ALL' && bp.blueprintType !== f.station) return false;
      if (f.onlyLootable && bp.lootSources.length === 0) return false;
      if (f.onlyPriced && !CB.bpHasCost(bp)) return false;
      if (f.onlyBuyable && !(bp.buyable != null ? bp.buyable : CB.bpHasCost(bp))) return false;
      if (f.onlySellable && !(bp.sellable != null ? bp.sellable : bp.sellPrice > 0)) return false;
      if (f.onlySneak && !bp.requireSneak) return false;
      if (f.onlyCapped && !(bp.maxLevel != null && bp.maxLevel > 0)) return false;
      const ep = bp.economyPolicy || null;
      const hasExtra = !!(bp.hasExtraCosts || (ep && (ep.extraCosts || []).length > 0));
      if (f.onlyExtraCosts && !hasExtra) return false;
      const hasLimits = !!(ep && (ep.maxPurchases > 0 || ep.cooldownMs > 0));
      if (f.onlyLimited && !hasLimits) return false;
      if (f.currency !== 'ALL') {
        const bCurr = (bp.buyCurrencyCanonical || (ep && ep.buyCurrencyCanonical) || bp.buyCurrency || 'vault').toLowerCase();
        const sCurr = (bp.sellCurrencyCanonical || (ep && ep.sellCurrencyCanonical) || bp.sellCurrency || 'vault').toLowerCase();
        const matchesBuy = (bp.price > 0 || bp.buyable) && bCurr === f.currency;
        const matchesSell = bp.sellPrice > 0 && sCurr === f.currency;
        const matchesExtra = !!(ep && (ep.extraCosts || []).some((c) => ((c.canonicalCurrency || c.currency || '').toLowerCase() === f.currency)));
        if (!matchesBuy && !matchesSell && !matchesExtra) return false;
      }
      const hasReqObj = (r) => r && ((r.allPermanentBlueprints || []).length > 0 || (r.anyPermanentBlueprint || []).length > 0 || (r.allPermissions || []).length > 0 || (r.anyPermission || []).length > 0 || (r.allGroups || []).length > 0 || (r.anyGroup || []).length > 0 || r.minLevel > 0 || r.minUnlockedCount > 0 || r.minBalance > 0 || (r.papiConditions || []).length > 0);
      if (f.onlyPrereqs && !hasReqObj(bp.requirements) && !hasReqObj(bp.buyRequirements) && !hasReqObj(bp.sellRequirements)) return false;
      if (f.group === 'NONE' && (bp.unlockedByGroups || []).length > 0) return false;
      if (f.group !== 'ALL' && f.group !== 'NONE') {
        if (!(bp.unlockedByGroups || []).some((g) => g.id === f.group)) return false;
      }
      if (minP !== null && Number.isFinite(minP) && bp.price < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && bp.price > maxP) return false;
      if (minP === 0 && maxP === 0 && hasExtra) return false;
      if (q) {
        const capStr = bp.maxLevel != null ? `lv ${bp.maxLevel} ${CB.toRoman(bp.maxLevel)} max_level` : '';
        const stStr = bp.station && bp.station !== 'ANY' ? `${bp.station} ${CB.fmtStation(bp.station)}` : '';
        const ecoStr = `${bp.buyCurrency || ''} ${bp.sellCurrency || ''} ${bp.buyTotalFormatted || ''} ${(ep && ep.limitGroup) || ''}`;
        const hay = `${bp.id} ${bp.displayNamePlain} ${bp.target || ''} ${bp.targetLabel || ''} ${capStr} ${stStr} ${ecoStr} ${bp.domainLabel} ${bp.subDomainLabel} ${bp.obtainHintPlain || ''} ${bp.rarityLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (f.sortBy) {
      case 'priceDesc': out.sort((a, b) => b.price - a.price || a.id.localeCompare(b.id)); break;
      case 'priceAsc': out.sort((a, b) => a.price - b.price || a.id.localeCompare(b.id)); break;
      case 'rarityAsc': out.sort((a, b) => a.rarityOrder - b.rarityOrder || a.price - b.price || a.id.localeCompare(b.id)); break;
      case 'lootDesc': out.sort((a, b) => b.lootSources.length - a.lootSources.length || b.price - a.price); break;
      case 'nameAsc': out.sort((a, b) => a.displayNamePlain.localeCompare(b.displayNamePlain)); break;
      default: out.sort((a, b) => b.rarityOrder - a.rarityOrder || b.price - a.price || a.id.localeCompare(b.id)); break;
    }
    return out;
  };

  CB.resetCatalogFilters = function () {
    const f = CB.state.catalog;
    f.search = '';
    f.kind = 'ALL';
    f.rarities.clear();
    f.modalities.clear();
    f.domains.clear();
    f.station = 'ALL';
    f.onlyLootable = false;
    f.onlyPriced = false;
    f.onlyBuyable = false;
    f.onlySellable = false;
    f.onlySneak = false;
    f.onlyPrereqs = false;
    f.onlyCapped = false;
    f.onlyExtraCosts = false;
    f.onlyLimited = false;
    f.currency = 'ALL';
    f.group = 'ALL';
    f.minPrice = '';
    f.maxPrice = '';
  };
})();
