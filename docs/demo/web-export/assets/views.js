(function () {
  'use strict';

  const CB = (window.CB = window.CB || {});

  // =========================================================================
  // 1. OVERVIEW
  // =========================================================================
  CB.renderOverviewView = function () {
    const data = CB.state.data;
    const c = data.meta.counts;
    const econ = data.meta.economy;
    const audit = data.audit;
    const healthColor = !audit ? 'var(--ink-1)'
      : audit.healthScore >= 85 ? 'var(--green)'
      : audit.healthScore >= 60 ? 'var(--amber)' : 'var(--red)';

    const mods = [
      { key: 'PERMANENT', label: CB.state.locale === 'es' ? 'Permanentes' : 'Permanent', color: '#4ade80', count: 0 },
      { key: 'USES', label: CB.state.locale === 'es' ? 'Usos limitados' : 'Finite Uses', color: '#38bdf8', count: 0 },
      { key: 'TIMED', label: CB.state.locale === 'es' ? 'Temporales' : 'Timed Lease', color: '#fbbf24', count: 0 },
      { key: 'BUNDLE', label: 'Packages', color: '#c084fc', count: 0 },
      { key: 'MYSTERY', label: 'Mysteries', color: '#22d3ee', count: 0 }
    ];
    for (const bp of data.blueprints) {
      const m = mods.find((x) => x.key === bp.modality);
      if (m) m.count++;
    }
    const total = Math.max(1, data.blueprints.length);

    const econCurrSpec = (econ && (econ.currencySpec || econ.currency)) || 'vault';
    const econCurrCanonical = (econ && econ.currency) || 'vault';
    const allCurrencies = data.meta.currencies || [];
    const showPrices = CB.isSectionEnabled('prices');
    const showLoot = CB.isSectionEnabled('loot');
    const showGroups = CB.isSectionEnabled('groups');
    const showPriceMap = CB.isSectionEnabled('priceMap') && showPrices;
    const showAnalytics = CB.isSectionEnabled('analytics');
    const showCatalog = CB.isSectionEnabled('catalog');
    const hasMultiCurrency = showPrices && allCurrencies.length > 1;

    const topValue = showPrices ? data.blueprints
      .filter((b) => b.price > 0 && (!hasMultiCurrency || (b.buyCurrencyCanonical || b.buyCurrency || 'vault').toLowerCase() === econCurrCanonical.toLowerCase()))
      .slice()
      .sort((a, b) => b.price - a.price)
      .slice(0, 8) : [];

    const topDomains = (data.domainFamilies || []).slice().sort((a, b) => b.count - a.count).slice(0, 9);

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">${CB.esc(CB.t('overview.title'))}</h1>
          <p class="page-sub">${CB.esc(CB.t('overview.sub'))}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${showCatalog ? `<button class="btn btn-primary" data-nav="catalog">${CB.esc(CB.t('nav.catalog'))}</button>` : ''}
          ${showPriceMap ? `<button class="btn" data-nav="price-map">${CB.esc(CB.t('nav.priceMap'))}</button>` : ''}
          ${showAnalytics ? `<button class="btn" data-nav="analytics">${CB.esc(CB.t('nav.analytics'))}</button>` : ''}
        </div>
      </div>

      <div class="stat-strip">
        <div class="stat-cell">
          <span class="stat-label">${CB.esc(CB.t('overview.total'))}</span>
          <span class="stat-val">${c.total}</span>
          <span class="stat-meta">${c.singles} Single · ${c.packages} Pack · ${c.mysteries} Mystery</span>
        </div>
        <div class="stat-cell">
          <span class="stat-label">${CB.esc(CB.t('overview.families'))}</span>
          <span class="stat-val">${c.targetFamilies}</span>
          <span class="stat-meta">${CB.plural(c.domainFamilies, 'categoría', 'categorías', 'category', 'categories')}</span>
        </div>
        ${showPrices ? `
        <div class="stat-cell">
          <span class="stat-label">${CB.esc(CB.t('overview.medianMax'))}${hasMultiCurrency ? ` · ${CB.esc((CB.currencyInfo(econCurrCanonical) || {}).label || econCurrSpec)}` : ''}</span>
          <span class="stat-val" style="color:var(--green)">${CB.fmtCompactAmount(econ.medianBuyPrice, econCurrSpec)}</span>
          <span class="stat-meta">Max ${CB.fmtCompactAmount(econ.maxBuyPrice, econCurrSpec)} · ${econ.totalPricedAllCurrencies != null ? econ.totalPricedAllCurrencies : econ.pricedCount} ${CB.state.locale === 'es' ? 'con precio' : 'priced'}</span>
        </div>
        ` : ''}
        ${showLoot ? `
        <div class="stat-cell">
          <span class="stat-label">${CB.esc(CB.t('overview.loot'))}</span>
          <span class="stat-val" style="color:var(--cyan)">${c.lootTables}</span>
          <span class="stat-meta">${c.lootPools} pools${showGroups ? ` · ${CB.plural(c.groups, 'grupo', 'grupos', 'group', 'groups')}` : ''}</span>
        </div>
        ` : ''}
        ${audit ? `
          <div class="stat-cell" style="cursor:pointer;" data-nav="progression">
            <span class="stat-label">${CB.esc(CB.t('overview.health'))}</span>
            <span class="stat-val" style="color:${healthColor}">${audit.healthScore}%</span>
            <span class="stat-meta">${CB.plural(audit.totalFindings, 'hallazgo', 'hallazgos', 'finding', 'findings')}</span>
          </div>
        ` : ''}
      </div>

      ${hasMultiCurrency ? `
        <div class="surface" style="margin-bottom:18px;">
          <div class="surface-head">
            <span class="surface-title">${CB.state.locale === 'es' ? 'Monedas Activas' : 'Active Currencies'}</span>
            <span style="font-size:11.5px;color:var(--ink-3);">${CB.state.locale === 'es' ? 'Haz clic para filtrar el catálogo por moneda' : 'Click any currency to filter the catalog'}</span>
          </div>
          <div class="surface-body">
            <div class="chip-wrap">
              ${allCurrencies.map((cur) => `
                <button class="chip" data-jump-currency="${CB.esc(cur.canonicalSpec)}">
                  <span style="font-weight:600;color:var(--cyan);">${CB.esc(cur.label || cur.spec)}</span>
                  <span class="mono" style="color:var(--ink-3);">${cur.buyCount}${cur.extraCount ? `+${cur.extraCount}` : ''}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Rarity Spectrum -->
      <div class="surface" style="margin-bottom:18px;">
        <div class="surface-head">
          <span class="surface-title">${CB.esc(CB.t('overview.raritySpectrum'))}</span>
          <span style="font-size:11.5px;color:var(--ink-2);">${CB.esc(CB.t('overview.clickFilter'))}</span>
        </div>
        <div class="surface-body">
          <div style="display:flex;height:11px;border-radius:6px;overflow:hidden;background:var(--bg);gap:2px;">
            ${data.meta.rarities.map((r) => `
              <button
                style="flex:${r.count};background:${CB.safeColor(r.color)};border:none;cursor:pointer;min-width:14px;opacity:0.92;"
                title="${CB.esc(r.label)}: ${r.count}"
                data-jump-rarity="${CB.esc(r.tier)}"
              ></button>
            `).join('')}
          </div>
          <div class="chip-wrap" style="margin-top:12px;">
            ${data.meta.rarities.map((r) => `
              <button class="chip" data-jump-rarity="${CB.esc(r.tier)}">
                <span class="dot" style="background:${CB.safeColor(r.color)}"></span>
                <span>${CB.esc(r.label)}</span>
                <span class="mono" style="color:var(--ink-3)">${r.count}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="${showPrices && topValue.length ? 'two-col' : ''}" style="margin-bottom:18px;">
        <!-- Modalities + Categories -->
        <div class="surface">
          <div class="surface-head">
            <span class="surface-title">${CB.esc(CB.t('overview.modalities'))}</span>
          </div>
          <div class="surface-body" style="display:flex;flex-direction:column;gap:12px;">
            ${mods.filter((m) => m.count > 0).map((m) => {
              const pct = (m.count / total) * 100;
              return `
                <div style="cursor:pointer;" data-jump-mod="${m.key}">
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                    <span style="color:var(--ink-1);">${CB.esc(m.label)}</span>
                    <span class="mono" style="color:var(--ink-3);">${m.count} (${pct.toFixed(1)}%)</span>
                  </div>
                  <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${m.color}"></div></div>
                </div>
              `;
            }).join('')}

            <div style="padding-top:12px;border-top:1px solid var(--line-hair);">
              <div class="filter-heading" style="margin-bottom:8px;">${CB.esc(CB.t('overview.topDomains'))}</div>
              <div class="chip-wrap">
                ${topDomains.map((d) => `
                  <button class="chip" data-jump-domain="${CB.esc(d.domainKey)}">
                    <span>${CB.esc(d.label)}</span>
                    <span class="mono" style="color:var(--ink-3)">${d.count}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- Highest Value Showcase -->
        ${showPrices && topValue.length ? `
        <div class="surface">
          <div class="surface-head">
            <span class="surface-title">${CB.esc(CB.t('overview.topValue'))}</span>
            ${showPriceMap ? `<button class="btn btn-sm btn-ghost" data-nav="price-map">${CB.esc(CB.t('nav.priceMap'))} →</button>` : ''}
          </div>
          <div style="padding:4px 0;">
            ${topValue.map((bp) => `
              <div class="palette-row" data-inspect="${CB.esc(bp.id)}" style="padding:6px 12px;">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  ${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, 56, { glow: bp.mapMeta.glowing, rarityColor: bp.rarityColor })}
                  <div style="min-width:0;">
                    <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.renderMini(bp.displayNameRaw)}</div>
                    <div class="mono" style="font-size:10.5px;color:var(--ink-3);display:flex;align-items:center;gap:5px;">
                      <span class="dot" style="background:${CB.safeColor(bp.rarityColor)}"></span>
                      <span>${CB.esc(bp.rarityLabel)}</span>·<span>${CB.esc(CB.fmtModality(bp))}</span>·<span>${CB.esc(bp.id)}</span>
                    </div>
                  </div>
                </div>
                <span class="mono" style="color:var(--green);font-weight:600;font-size:12.5px;">${CB.fmtBpBuy(bp)}</span>
              </div>
            `).join('')}
          </div>
        </div>
        ` : ''}
      </div>

      <!-- Subtle Metadata Strip -->
      <div class="mono" style="display:flex;flex-wrap:wrap;gap:18px;font-size:11px;color:var(--ink-4);padding-top:6px;">
        <span>Schema v${data.schemaVersion}</span>
        <span>Plugin ${CB.esc(data.meta.pluginVersion)}</span>
        ${data.meta.serverVersion ? `<span>Server ${CB.esc(data.meta.serverVersion)}</span>` : ''}
        <span>${new Date(data.generatedAt).toLocaleString()}</span>
        ${showPrices ? `<span>${CB.state.locale === 'es' ? 'Valor total' : 'Total Buy Value'} ${CB.fmtAmount(econ.totalBuyValue, econCurrSpec)}</span>` : ''}
        <span>${CB.plural(data.meta.restrictionRuleCount, 'regla', 'reglas', 'rule', 'rules')}</span>
      </div>
    `;
  };

  // =========================================================================
  // 2. CATALOG (Custom Faceted Filter Rail + Gallery 128px / Showcase 192px / Compact 64px / Table)
  // =========================================================================
  CB.renderCatalogView = function () {
    const data = CB.state.data;
    const f = CB.state.catalog;
    const showPrices = CB.isSectionEnabled('prices');
    const showLoot = CB.isSectionEnabled('loot');
    const showGroups = CB.isSectionEnabled('groups');
    const showCsv = CB.isSectionEnabled('csvExport');
    const filtered = CB.getFilteredCatalog();
    const pageSize = f.displayMode === 'showcase' ? 32 : f.displayMode === 'table' ? 60 : 48;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (f.page > totalPages) f.page = totalPages;
    const start = (f.page - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize);

    const modalities = [
      ['PERMANENT', 'PERM'],
      ['USES', CB.state.locale === 'es' ? 'Usos' : 'Uses'],
      ['TIMED', CB.state.locale === 'es' ? 'Temporal' : 'Timed'],
      ['BUNDLE', 'Pack'],
      ['MYSTERY', 'Mystery']
    ];

    // Active filter tags
    const activeTags = [];
    if (f.kind !== 'ALL') activeTags.push({ label: `${CB.t('common.type')}: ${f.kind}`, clear: 'kind' });
    for (const r of f.rarities) activeTags.push({ label: `${CB.t('common.rarity')}: ${r}`, clear: 'rarity:' + r });
    for (const m of f.modalities) activeTags.push({ label: `${CB.t('common.modality')}: ${m}`, clear: 'mod:' + m });
    for (const d of f.domains) {
      const dom = data.domainFamilies.find((x) => x.domainKey === d);
      activeTags.push({ label: dom ? dom.label : d, clear: 'domain:' + d });
    }
    if (f.onlyPriced) activeTags.push({ label: CB.t('catalog.attr.priced'), clear: 'onlyPriced' });
    if (f.onlyBuyable) activeTags.push({ label: CB.t('catalog.attr.buyable'), clear: 'onlyBuyable' });
    if (f.onlySellable) activeTags.push({ label: CB.t('catalog.attr.sellable'), clear: 'onlySellable' });
    if (f.onlyLootable) activeTags.push({ label: CB.t('catalog.attr.loot'), clear: 'onlyLootable' });
    if (f.onlySneak) activeTags.push({ label: CB.t('catalog.attr.sneak'), clear: 'onlySneak' });
    if (f.onlyPrereqs) activeTags.push({ label: CB.t('catalog.attr.prereqs'), clear: 'onlyPrereqs' });
    if (f.onlyCapped) activeTags.push({ label: CB.t('catalog.attr.capped'), clear: 'onlyCapped' });
    if (f.onlyExtraCosts) activeTags.push({ label: CB.t('catalog.attr.extraCosts'), clear: 'onlyExtraCosts' });
    if (f.onlyLimited) activeTags.push({ label: CB.t('catalog.attr.limited'), clear: 'onlyLimited' });
    const hasAnyCapped = data.blueprints.some((b) => b.maxLevel != null && b.maxLevel > 0);
    const hasAnyExtraCosts = data.blueprints.some((b) => b.hasExtraCosts || (b.economyPolicy && (b.economyPolicy.extraCosts || []).length > 0));
    const hasAnyLimited = data.blueprints.some((b) => b.economyPolicy && (b.economyPolicy.maxPurchases > 0 || b.economyPolicy.cooldownMs > 0));
    const catalogCurrencies = data.meta.currencies || [];
    if (f.currency !== 'ALL') {
      const cInfo = catalogCurrencies.find((c) => c.canonicalSpec === f.currency);
      activeTags.push({ label: `${CB.t('common.currency')}: ${cInfo ? (cInfo.label || cInfo.spec) : f.currency}`, clear: 'currency' });
    }
    if (f.group === 'NONE') activeTags.push({ label: `${CB.t('catalog.groupFilter')}: ${CB.t('catalog.groupNone')}`, clear: 'group' });
    else if (f.group !== 'ALL') {
      const grp = (data.groups || []).find((g) => g.id === f.group);
      activeTags.push({ label: `${CB.t('catalog.groupFilter')}: ${grp ? grp.name : f.group}`, clear: 'group' });
    }
    if (f.minPrice !== '' || f.maxPrice !== '') {
      activeTags.push({ label: `${CB.t('common.price')}: ${f.minPrice || '0'}–${f.maxPrice || '∞'}`, clear: 'price' });
    }

    const railHtml = f.railOpen ? `
      <aside class="filter-rail">
        <div class="filter-group">
          <div class="filter-heading">
            <span>${CB.esc(CB.t('common.type'))}</span>
          </div>
          <div class="segmented" style="width:100%;">
            ${[['ALL', CB.t('common.all')], ['SINGLE', 'Single'], ['PACKAGE', 'Pack'], ['MYSTERY', 'Mystery']].map(([v, l]) =>
              `<button class="seg-btn${f.kind === v ? ' active' : ''}" style="flex:1;" data-cat-kind="${v}">${CB.esc(l)}</button>`
            ).join('')}
          </div>
        </div>

        <div class="filter-group">
          <div class="filter-heading">
            <span>${CB.esc(CB.t('common.rarity'))}</span>
            ${f.rarities.size > 0 ? `<button class="btn btn-sm btn-ghost" data-cat-clear-group="rarities">${CB.esc(CB.t('common.clear'))}</button>` : ''}
          </div>
          <div class="facet-list">
            ${data.meta.rarities.map((r) => `
              <button class="facet-item${f.rarities.has(r.tier) ? ' active' : ''}" data-cat-rarity="${CB.esc(r.tier)}">
                <span class="facet-left">
                  <span class="dot" style="background:${CB.safeColor(r.color)}"></span>
                  <span>${CB.esc(r.label)}</span>
                </span>
                <span class="facet-count">${r.count}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="filter-group">
          <div class="filter-heading">
            <span>${CB.esc(CB.t('common.modality'))}</span>
            ${f.modalities.size > 0 ? `<button class="btn btn-sm btn-ghost" data-cat-clear-group="modalities">${CB.esc(CB.t('common.clear'))}</button>` : ''}
          </div>
          <div class="chip-wrap">
            ${modalities.map(([v, l]) => `
              <button class="chip${f.modalities.has(v) ? ' active' : ''}" data-cat-mod="${v}">${CB.esc(l)}</button>
            `).join('')}
          </div>
        </div>

        ${showPrices ? `
        <div class="filter-group">
          <div class="filter-heading">
            <span>${CB.esc(CB.t('common.priceRange'))}</span>
            ${(f.minPrice !== '' || f.maxPrice !== '') ? `<button class="btn btn-sm btn-ghost" data-cat-clear-group="price">${CB.esc(CB.t('common.clear'))}</button>` : ''}
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <input class="input mono" style="width:100%;padding:4px 7px;font-size:11.5px;" type="number" placeholder="Min" id="cat-min-price" value="${CB.esc(f.minPrice)}" />
            <span style="color:var(--ink-4)">–</span>
            <input class="input mono" style="width:100%;padding:4px 7px;font-size:11.5px;" type="number" placeholder="Max" id="cat-max-price" value="${CB.esc(f.maxPrice)}" />
          </div>
          <div class="chip-wrap">
            <button class="chip" data-cat-price-preset="0:0">${CB.esc(CB.t('catalog.preset.free'))}</button>
            <button class="chip" data-cat-price-preset="1:1000">&lt;1k</button>
            <button class="chip" data-cat-price-preset="1000:10000">1k–10k</button>
            <button class="chip" data-cat-price-preset="10000:">10k+</button>
          </div>
        </div>
        ` : ''}

        <div class="filter-group">
          <div class="filter-heading">
            <span>${CB.esc(CB.t('common.domain'))}</span>
            ${f.domains.size > 0 ? `<button class="btn btn-sm btn-ghost" data-cat-clear-group="domains">${CB.esc(CB.t('common.clear'))}</button>` : ''}
          </div>
          <div class="facet-list">
            ${data.domainFamilies.map((d) => `
              <button class="facet-item${f.domains.has(d.domainKey) ? ' active' : ''}" data-cat-domain="${CB.esc(d.domainKey)}">
                <span class="facet-left">${CB.esc(d.label)}</span>
                <span class="facet-count">${d.count}</span>
              </button>
            `).join('')}
          </div>
        </div>

        ${(showGroups && (data.groups || []).length > 0) ? `
          <div class="filter-group">
            <div class="filter-heading">
              <span>${CB.esc(CB.t('catalog.groupFilter'))}</span>
              ${f.group !== 'ALL' ? `<button class="btn btn-sm btn-ghost" data-cat-rm="group">${CB.esc(CB.t('common.clear'))}</button>` : ''}
            </div>
            <div class="chip-wrap">
              <button class="chip${f.group === 'NONE' ? ' active' : ''}" data-cat-group="NONE">${CB.esc(CB.t('catalog.groupNone'))}</button>
              ${data.groups.map((g) => {
                const cnt = data.blueprints.filter((b) => (b.unlockedByGroups || []).some((ug) => ug.id === g.id)).length;
                return `<button class="chip${f.group === g.id ? ' active' : ''}" data-cat-group="${CB.esc(g.id)}" ${cnt === 0 ? 'disabled' : ''}>
                  <span>${CB.esc(g.name)}</span>
                  <span class="mono" style="color:var(--ink-3);">${cnt}</span>
                </button>`;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${(showPrices && catalogCurrencies.length > 1) ? `
          <div class="filter-group">
            <div class="filter-heading">
              <span>${CB.esc(CB.t('common.currency'))}</span>
              ${f.currency !== 'ALL' ? `<button class="btn btn-sm btn-ghost" data-cat-rm="currency">${CB.esc(CB.t('common.clear'))}</button>` : ''}
            </div>
            <div class="chip-wrap">
              ${catalogCurrencies.map((cur) => `
                <button class="chip${f.currency === cur.canonicalSpec ? ' active' : ''}" data-cat-currency="${CB.esc(cur.canonicalSpec)}">
                  <span>${CB.esc(cur.label || cur.spec)}</span>
                  <span class="mono" style="color:var(--ink-3);">${cur.buyCount + cur.extraCount}</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="filter-group">
          <div class="filter-heading"><span>${CB.esc(CB.t('common.attributes'))}</span></div>
          <div class="chip-wrap">
            ${showPrices ? `<button class="chip${f.onlyPriced ? ' active' : ''}" data-cat-bool="onlyPriced">${CB.esc(CB.t('catalog.attr.priced'))}</button>` : ''}
            ${showPrices ? `<button class="chip${f.onlyBuyable ? ' active' : ''}" data-cat-bool="onlyBuyable">${CB.esc(CB.t('catalog.attr.buyable'))}</button>` : ''}
            ${showPrices ? `<button class="chip${f.onlySellable ? ' active' : ''}" data-cat-bool="onlySellable">${CB.esc(CB.t('catalog.attr.sellable'))}</button>` : ''}
            ${showLoot ? `<button class="chip${f.onlyLootable ? ' active' : ''}" data-cat-bool="onlyLootable">${CB.esc(CB.t('catalog.attr.loot'))}</button>` : ''}
            <button class="chip${f.onlySneak ? ' active' : ''}" data-cat-bool="onlySneak">${CB.esc(CB.t('catalog.attr.sneak'))}</button>
            <button class="chip${f.onlyPrereqs ? ' active' : ''}" data-cat-bool="onlyPrereqs">${CB.esc(CB.t('catalog.attr.prereqs'))}</button>
            ${hasAnyCapped ? `<button class="chip${f.onlyCapped ? ' active' : ''}" data-cat-bool="onlyCapped">${CB.esc(CB.t('catalog.attr.capped'))}</button>` : ''}
            ${(showPrices && hasAnyExtraCosts) ? `<button class="chip${f.onlyExtraCosts ? ' active' : ''}" data-cat-bool="onlyExtraCosts">${CB.esc(CB.t('catalog.attr.extraCosts'))}</button>` : ''}
            ${(showPrices && hasAnyLimited) ? `<button class="chip${f.onlyLimited ? ' active' : ''}" data-cat-bool="onlyLimited">${CB.esc(CB.t('catalog.attr.limited'))}</button>` : ''}
          </div>
        </div>
      </aside>
    ` : '';

    // Search existing server items that are unrestricted (free to craft) or restricted without a blueprint
    const qNorm = f.search.trim().toLowerCase();
    const serverMatches = (qNorm.length >= 2 && Array.isArray(data.serverTargets))
      ? data.serverTargets.filter((st) => {
          if (st.restricted && st.hasBlueprint) return false; // already represented as a restricted blueprint in catalog
          return st.key.includes(qNorm) || st.label.toLowerCase().includes(qNorm);
        })
      : [];

    const serverMatchesHtml = serverMatches.length > 0 ? `
      <div class="surface" style="margin-top:${filtered.length > 0 ? '18px' : '0'};">
        <div class="surface-head">
          <div>
            <span class="surface-title">${CB.esc(CB.t('catalog.serverItemsTitle'))}</span>
            <span class="mono" style="font-size:11px;color:var(--ink-3);margin-left:8px;">${serverMatches.length}</span>
          </div>
          <span style="font-size:11px;color:var(--ink-3);">${CB.esc(CB.t('catalog.serverItemsSub'))}</span>
        </div>
        <div class="surface-body" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:8px;">
          ${serverMatches.slice(0, 30).map((st) => `
            <div class="audit-row" style="padding:7px 10px;">
              <div style="min-width:0;display:flex;flex-direction:column;gap:2px;">
                <div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;">
                  <span style="font-size:12px;font-weight:500;color:var(--ink-1);">${CB.esc(st.label)}</span>
                  <span class="mono" style="font-size:10.5px;color:var(--ink-3);">${CB.esc(st.key)}</span>
                </div>
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                  <span class="mono" style="font-size:10px;color:var(--ink-4);">${CB.esc(st.type)}</span>
                  ${(st.unlockedByGroups || []).length ? `<span class="pill pill-purple" style="font-size:9.5px;">${CB.esc(st.unlockedByGroups.join(', '))}</span>` : ''}
                </div>
              </div>
              <span class="pill ${st.restricted ? 'pill-amber' : 'pill-green'}">
                ${CB.esc(st.restricted ? CB.t('catalog.restrictedNoBpBadge') : CB.t('catalog.unrestrictedBadge'))}
              </span>
            </div>
          `).join('')}
        </div>
        ${serverMatches.length > 30 ? `<div class="mono" style="padding:0 14px 12px;font-size:11px;color:var(--ink-3);">+${serverMatches.length - 30} more...</div>` : ''}
      </div>
    ` : '';

    function groupBadgeHtml(bp) {
      if (!showGroups) return '';
      const gs = bp.unlockedByGroups || [];
      if (!gs.length) return '';
      const first = gs[0].name;
      const label = gs.length === 1 ? first : `${first} +${gs.length - 1}`;
      const title = gs.map((g) => `${g.name} (${g.via})`).join(', ');
      return `<span class="pill pill-purple" style="font-size:9.5px;" title="${CB.esc(title)}">${CB.esc(label)}</span>`;
    }

    function levelCapBadgeHtml(maxLevel) {
      if (maxLevel == null || maxLevel <= 0) return '';
      return `<span class="pill pill-cyan" style="font-size:9.5px;" title="${CB.esc(CB.t('common.maxLevel'))}: ${maxLevel}">${CB.esc(CB.fmtLevelCap(maxLevel))}</span>`;
    }

    function stationBadgeHtml(st) {
      if (!st || st === 'ANY') return '';
      return `<span class="pill" style="font-size:9.5px;">${CB.esc(CB.fmtStation(st))}</span>`;
    }

    function priceLabelHtml(bp) {
      if (!showPrices) return '';
      const isBuyable = bp.buyable != null ? bp.buyable : CB.bpHasCost(bp);
      const hasCost = CB.bpHasCost(bp);
      if (!isBuyable) {
        return `<span style="color:var(--ink-4);font-weight:500;">${hasCost ? `${CB.fmtBpBuy(bp)} · ` : ''}${CB.esc(CB.t('insp.notBuyable'))}</span>`;
      }
      if (!hasCost) {
        return `<span style="color:var(--green);font-weight:600;">${CB.esc(CB.t('insp.freeClaim'))}</span>`;
      }
      return CB.fmtBpBuy(bp);
    }

    // Cards / Table Rendering
    let bodyHtml = '';
    if (filtered.length === 0 && serverMatches.length === 0) {
      bodyHtml = `<div class="surface"><div class="empty-state">${CB.esc(CB.t('common.noResults'))}</div></div>`;
    } else if (filtered.length === 0) {
      bodyHtml = '';
    } else if (f.displayMode === 'table') {
      bodyHtml = `
        <div class="surface">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Map</th>
                  <th>ID</th>
                  <th>${CB.esc(CB.t('common.type'))}</th>
                  <th>${CB.esc(CB.t('common.domain'))}</th>
                  <th class="sortable" data-cat-sort="rarityDesc">${CB.esc(CB.t('common.rarity'))}</th>
                  <th>${CB.esc(CB.t('common.modality'))}</th>
                  ${showPrices ? `<th class="sortable" data-cat-sort="priceDesc">${CB.esc(CB.t('common.price'))}</th>` : ''}
                  ${showPrices ? `<th>${CB.esc(CB.t('common.sell'))}</th>` : ''}
                  ${showGroups ? `<th>${CB.esc(CB.t('catalog.groupFilter'))}</th>` : ''}
                  ${showLoot ? `<th class="sortable" data-cat-sort="lootDesc">Loot</th>` : ''}
                </tr>
              </thead>
              <tbody>
                ${paged.map((bp) => `
                  <tr class="clickable" data-inspect="${CB.esc(bp.id)}">
                    <td style="padding:6px 10px;">${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, 48, { rarityColor: bp.rarityColor })}</td>
                    <td>
                      <div style="font-weight:500;color:var(--ink-1);">${CB.renderMini(bp.displayNameRaw)}</div>
                      <div class="mono" style="font-size:10.5px;color:var(--ink-3);">${CB.esc(bp.id)}</div>
                    </td>
                    <td class="mono">
                      <div>${CB.esc(bp.blueprintType)}</div>
                      ${bp.station && bp.station !== 'ANY' ? `<div style="font-size:10px;color:var(--ink-3);">${CB.esc(CB.fmtStation(bp.station))}</div>` : ''}
                    </td>
                    <td>${CB.esc(bp.domainLabel)}</td>
                    <td><span style="display:inline-flex;align-items:center;gap:5px;"><span class="dot" style="background:${CB.safeColor(bp.rarityColor)}"></span><span>${CB.esc(bp.rarityLabel)}</span></span></td>
                    <td>
                      <div style="display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;">
                        <span class="pill">${CB.esc(CB.fmtModality(bp))}</span>
                        ${levelCapBadgeHtml(bp.maxLevel)}
                      </div>
                    </td>
                    ${showPrices ? `<td class="mono" style="color:var(--green);font-weight:600;">${priceLabelHtml(bp)}</td>` : ''}
                    ${showPrices ? `<td class="mono" style="color:var(--ink-3);">${(bp.sellable === false && bp.sellPrice > 0) ? `<span style="text-decoration:line-through;opacity:0.55;">${CB.fmtBpSell(bp)}</span>` : CB.fmtBpSell(bp)}</td>` : ''}
                    ${showGroups ? `<td>${groupBadgeHtml(bp) || '<span style="color:var(--ink-4)">—</span>'}</td>` : ''}
                    ${showLoot ? `<td class="mono">${bp.lootSources.length || '—'}</td>` : ''}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (f.displayMode === 'compact') {
      bodyHtml = `
        <div class="bp-grid-compact">
          ${paged.map((bp) => `
            <article class="bp-card-h" data-inspect="${CB.esc(bp.id)}">
              ${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, 64, { glow: bp.mapMeta.glowing, rarityColor: bp.rarityColor })}
              <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:3px;">
                <div class="bp-card-name">${CB.renderMini(bp.displayNameRaw)}</div>
                <div class="bp-card-sub">
                  <span class="dot" style="background:${CB.safeColor(bp.rarityColor)}"></span>
                  <span>${CB.esc(bp.rarityLabel)}</span>·<span class="mono">${CB.esc(CB.fmtModality(bp))}</span>
                  ${levelCapBadgeHtml(bp.maxLevel)}
                  ${stationBadgeHtml(bp.station)}
                  ${groupBadgeHtml(bp)}
                  ${(showLoot && bp.lootSources.length) ? `·<span style="color:var(--green)">Loot ${bp.lootSources.length}</span>` : ''}
                </div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px;">
                  <span class="bp-card-price">${showPrices ? priceLabelHtml(bp) : ''}</span>
                  <span style="font-size:10.5px;color:var(--ink-4);">${CB.esc(bp.domainLabel)}</span>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    } else {
      const isLarge = f.displayMode === 'showcase';
      const imgSize = isLarge ? 192 : 128;
      bodyHtml = `
        <div class="${isLarge ? 'bp-grid-showcase' : 'bp-grid-gallery'}">
          ${paged.map((bp) => `
            <article class="bp-card-v" data-inspect="${CB.esc(bp.id)}">
              <div class="bp-card-accent" style="background:${CB.safeColor(bp.rarityColor)};"></div>
              <div class="bp-card-stage">
                ${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, imgSize, { glow: bp.mapMeta.glowing, rarityColor: bp.rarityColor })}
              </div>
              <div class="bp-card-info">
                <div class="bp-card-name" title="${CB.esc(bp.displayNamePlain)}">${CB.renderMini(bp.displayNameRaw)}</div>
                <div class="bp-card-sub">
                  <span class="dot" style="background:${CB.safeColor(bp.rarityColor)}"></span>
                  <span>${CB.esc(bp.rarityLabel)}</span>
                  <span>·</span>
                  <span>${CB.esc(bp.domainLabel)}</span>
                </div>
                <div class="bp-card-bottom">
                  <span class="bp-card-price">${showPrices ? priceLabelHtml(bp) : ''}</span>
                  <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:flex-end;">
                    <span class="pill" style="font-size:9.5px;">${CB.esc(CB.fmtModality(bp))}</span>
                    ${levelCapBadgeHtml(bp.maxLevel)}
                    ${(() => {
                      const gBadge = groupBadgeHtml(bp);
                      const hasStation = bp.station && bp.station !== 'ANY';
                      const lootHtml = (showLoot && bp.lootSources.length > 0) ? `<span class="pill pill-green" style="font-size:9.5px;">Loot ${bp.lootSources.length}</span>` : '';
                      const stationHtml = hasStation
                        ? `<span class="mono" style="font-size:10px;color:var(--ink-3);">${CB.esc(CB.fmtStation(bp.station))}</span>`
                        : '';
                      return `${gBadge}${lootHtml}${stationHtml}`;
                    })()}
                  </div>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    }

    return `
      <div class="catalog-layout${f.railOpen ? '' : ' rail-collapsed'}">
        ${railHtml}
        <div style="min-width:0;">
          <div class="catalog-topbar">
            <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:240px;">
              <button class="btn${f.railOpen ? ' active' : ''}" data-cat-toggle-rail="1">${CB.esc(CB.t('common.filters'))}</button>
              <input class="input" id="cat-search-input" style="flex:1;" placeholder="${CB.esc(CB.t('catalog.searchPlaceholder'))}" value="${CB.esc(f.search)}" />
              <span class="mono" style="font-size:11.5px;color:var(--ink-3);white-space:nowrap;">${filtered.length} / ${data.blueprints.length}</span>
            </div>

            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="segmented">
                ${[
                  ['gallery', CB.t('catalog.mode.gallery')],
                  ['showcase', CB.t('catalog.mode.showcase')],
                  ['compact', CB.t('catalog.mode.compact')],
                  ['table', CB.t('catalog.mode.table')]
                ].map(([m, l]) =>
                  `<button class="seg-btn${f.displayMode === m ? ' active' : ''}" data-cat-mode="${m}">${CB.esc(l)}</button>`
                ).join('')}
              </div>

              <div class="segmented">
                ${[
                  ['rarityDesc', CB.t('catalog.sort.rarityDesc')],
                  ...(showPrices ? [['priceDesc', CB.t('catalog.sort.priceDesc')], ['priceAsc', CB.t('catalog.sort.priceAsc')]] : []),
                  ['nameAsc', 'A–Z']
                ].map(([s, l]) =>
                  `<button class="seg-btn${f.sortBy === s ? ' active' : ''}" data-cat-sort="${s}">${CB.esc(l)}</button>`
                ).join('')}
              </div>

              ${showCsv ? `<button class="btn" id="cat-csv-btn">${CB.esc(CB.t('common.exportCsv'))}</button>` : ''}
            </div>
          </div>

          ${activeTags.length > 0 ? `
            <div class="active-filters-bar">
              ${activeTags.map((t) => `<button class="active-tag" data-cat-rm="${CB.esc(t.clear)}">${CB.esc(t.label)} ×</button>`).join('')}
              <button class="btn btn-sm btn-ghost" data-cat-reset="1">${CB.esc(CB.t('common.clearAll'))}</button>
            </div>
          ` : ''}

          ${bodyHtml}
          ${serverMatchesHtml}

          ${totalPages > 1 ? `
            <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:18px;">
              <button class="btn" ${f.page <= 1 ? 'disabled' : ''} data-cat-page="${f.page - 1}">← ${CB.esc(CB.t('common.prev'))}</button>
              <span class="mono" style="font-size:11.5px;color:var(--ink-3);">${CB.esc(CB.t('common.page'))} ${f.page} / ${totalPages}</span>
              <button class="btn" ${f.page >= totalPages ? 'disabled' : ''} data-cat-page="${f.page + 1}">${CB.esc(CB.t('common.next'))} →</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  };

  // =========================================================================
  // 3. FAMILIES (Multi-Column Target Ladders + Domain Categories)
  // =========================================================================
  CB.renderFamiliesView = function () {
    const data = CB.state.data;
    const f = CB.state.families;
    const showPrices = CB.isSectionEnabled('prices');
    const q = f.search.trim().toLowerCase();

    const targetFams = (data.targetFamilies || []).filter((fam) => {
      if (f.domain !== 'ALL' && fam.domainKey !== f.domain) return false;
      if (showPrices && f.onlyInversions && !fam.hasPriceInversion) return false;
      if (fam.count < f.minSteps) return false;
      if (q && !`${fam.target} ${fam.label} ${fam.domainLabel} ${fam.blueprintIds.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const domainFams = (data.domainFamilies || []).filter((d) => {
      if (!q) return true;
      return `${d.domainKey} ${d.label} ${d.subDomains.join(' ')}`.toLowerCase().includes(q);
    });

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">${CB.esc(CB.t('families.title'))}</h1>
          <p class="page-sub mono">${f.mode === 'target' ? CB.plural(targetFams.length, 'familia', 'familias', 'family', 'families') : CB.plural(domainFams.length, 'categoría', 'categorías', 'category', 'categories')}</p>
        </div>
        <div class="segmented">
          <button class="seg-btn${f.mode === 'target' ? ' active' : ''}" data-fam-mode="target">${CB.esc(CB.t('families.byTarget'))}</button>
          <button class="seg-btn${f.mode === 'domain' ? ' active' : ''}" data-fam-mode="domain">${CB.esc(CB.t('families.byDomain'))}</button>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
        <input class="input" id="fam-search-input" style="flex:1;min-width:220px;" placeholder="${CB.esc(CB.t('families.filterPlaceholder'))}" value="${CB.esc(f.search)}" />
        ${f.mode === 'target' ? `
          <div class="segmented">
            <button class="seg-btn${f.minSteps === 1 ? ' active' : ''}" data-fam-steps="1">${CB.esc(CB.t('families.stepsAll'))}</button>
            <button class="seg-btn${f.minSteps === 2 ? ' active' : ''}" data-fam-steps="2">${CB.esc(CB.t('families.steps2'))}</button>
            <button class="seg-btn${f.minSteps === 3 ? ' active' : ''}" data-fam-steps="3">${CB.esc(CB.t('families.steps3'))}</button>
          </div>
          ${showPrices ? `<button class="chip${f.onlyInversions ? ' active' : ''}" data-fam-inv="1">${CB.esc(CB.t('families.inversionsOnly'))}</button>` : ''}
        ` : ''}
      </div>

      ${f.mode === 'target' ? `
        <div class="families-grid">
          ${targetFams.map((fam) => `
            <div class="surface family-card" style="${fam.count >= 6 ? 'grid-column:1 / -1;' : ''}">
              <div class="surface-head">
                <div style="display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap;">
                  <span class="surface-title">${CB.esc(fam.label)}</span>
                  <span class="mono" style="font-size:10.5px;color:var(--ink-3);">${CB.esc(fam.domainLabel)}</span>
                  ${(showPrices && fam.hasPriceInversion) ? `<span class="pill pill-red">${CB.esc(CB.t('families.inversionTag'))}</span>` : ''}
                </div>
                ${showPrices ? `
                <span class="mono" style="font-size:11px;color:var(--green);">
                  ${fam.mixedCurrencies
                    ? `<span class="pill pill-cyan">${CB.state.locale === 'es' ? 'Multimoneda' : 'Multi-currency'}</span>`
                    : (fam.minPrice === fam.maxPrice
                      ? (fam.minPriceFormatted ? CB.esc(fam.minPriceFormatted) : CB.fmtCurrency(fam.minPrice))
                      : `${fam.minPriceFormatted ? CB.esc(fam.minPriceFormatted) : CB.fmtCurrency(fam.minPrice)} → ${fam.maxPriceFormatted ? CB.esc(fam.maxPriceFormatted) : CB.fmtCurrency(fam.maxPrice)}`)}
                </span>
                ` : `<span class="mono" style="font-size:10.5px;color:var(--ink-3);">${fam.count}</span>`}
              </div>
              <div class="surface-body">
                <div class="ladder-strip">
                  ${fam.blueprintIds.map((id, idx) => {
                    const bp = CB.state.bpMap.get(id);
                    if (!bp) return '';
                    return `${idx > 0 ? '<span class="ladder-arrow" aria-hidden="true">→</span>' : ''}
                      <div class="ladder-node" data-inspect="${CB.esc(bp.id)}">
                        ${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, 96, { glow: bp.mapMeta.glowing, rarityColor: bp.rarityColor })}
                        ${bp.maxLevel != null ? `<span class="pill pill-cyan" style="font-size:9.5px;">${CB.esc(CB.fmtLevelCap(bp.maxLevel))}</span>` : ''}
                        <div style="display:flex;align-items:center;gap:4px;">
                          <span class="dot" style="background:${CB.safeColor(bp.rarityColor)}"></span>
                          <span class="mono" style="font-size:10.5px;color:var(--ink-1);font-weight:600;">${CB.esc(CB.fmtModality(bp))}</span>
                        </div>
                        ${showPrices ? `<span class="mono" style="font-size:11.5px;color:var(--green);font-weight:600;">${CB.fmtBpBuy(bp)}</span>` : ''}
                      </div>`;
                  }).join('')}
                </div>
                ${(fam.relatedPackages.length || fam.relatedMysteries.length) ? `
                  <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:7px;padding-top:7px;border-top:1px solid var(--line-hair);align-items:center;">
                    ${fam.relatedPackages.map((pid) => `<button class="btn btn-sm" data-inspect="${CB.esc(pid)}">Pack: ${CB.esc(pid)}</button>`).join('')}
                    ${fam.relatedMysteries.map((mid) => `<button class="btn btn-sm" data-inspect="${CB.esc(mid)}">Mystery: ${CB.esc(mid)}</button>`).join('')}
                  </div>
                ` : ''}
              </div>
            </div>
          `).join('')}
        </div>
        ${targetFams.length === 0 ? `<div class="surface"><div class="empty-state">${CB.esc(CB.t('common.noResults'))}</div></div>` : ''}
      ` : `
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${domainFams.map((dom) => `
            <div class="surface domain-card">
              <div class="surface-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="surface-title">${CB.esc(dom.label)}</span>
                  <span class="pill">${dom.count} BPs</span>
                  <span class="mono" style="font-size:11px;color:var(--ink-3);">${dom.singlesCount}S · ${dom.packagesCount}P · ${dom.mysteriesCount}M</span>
                </div>
                ${showPrices ? `<span class="mono" style="font-size:11.5px;color:var(--ink-2);">Avg ${dom.avgPriceFormatted ? CB.esc(dom.avgPriceFormatted) : CB.fmtCurrency(dom.avgPrice)}${dom.mixedCurrencies ? ` (${CB.state.locale === 'es' ? 'mixta' : 'mixed'})` : ''}</span>` : ''}
              </div>
              <div class="surface-body">
                <div class="domain-bp-grid">
                  ${dom.blueprintIds.map((id) => {
                    const bp = CB.state.bpMap.get(id);
                    if (!bp) return '';
                    return `
                      <div class="bp-card-h" style="padding:6px 8px;gap:9px;" data-inspect="${CB.esc(bp.id)}">
                        ${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, 64, { glow: bp.mapMeta.glowing, rarityColor: bp.rarityColor })}
                        <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:3px;">
                          <div class="bp-card-name" style="font-size:12px;">${CB.renderMini(bp.displayNameRaw)}</div>
                          <div class="bp-card-sub" style="font-size:10.5px;">
                            <span class="dot" style="background:${CB.safeColor(bp.rarityColor)}"></span>
                            <span>${CB.esc(bp.rarityLabel)}</span>·<span class="mono">${CB.esc(CB.fmtModality(bp))}</span>
                          </div>
                          ${showPrices ? `<div class="mono" style="font-size:11.5px;color:var(--green);font-weight:600;">${CB.fmtBpBuy(bp)}</div>` : ''}
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    `;
  };

  // =========================================================================
  // 4. ANALYTICS
  // =========================================================================
  CB.renderAnalyticsView = function () {
    const data = CB.state.data;
    const rarities = data.meta.rarities || [];
    const list = data.blueprints;

    const econ = data.meta.economy || {};
    const econCurrCanonical = (econ.currency || 'vault').toLowerCase();
    const econCurrSpec = econ.currencySpec || econ.currency || 'vault';
    const hasMultiCurrency = (data.meta.currencies || []).length > 1;

    const rRows = rarities.map((r) => {
      const matching = list.filter((b) => b.rarityTier === r.tier);
      const prices = matching
        .filter((b) => b.price > 0 && (!hasMultiCurrency || (b.buyCurrencyCanonical || b.buyCurrency || 'vault').toLowerCase() === econCurrCanonical))
        .map((b) => b.price)
        .sort((a, b) => a - b);
      return {
        ...r,
        singles: matching.filter((b) => b.kind === 'SINGLE').length,
        packages: matching.filter((b) => b.kind === 'PACKAGE').length,
        mysteries: matching.filter((b) => b.kind === 'MYSTERY').length,
        min: prices[0] || 0,
        median: prices.length ? prices[Math.floor(prices.length / 2)] : 0,
        max: prices[prices.length - 1] || 0
      };
    });
    const maxCount = Math.max(1, ...rRows.map((r) => r.count));
    const globalMinPrice = Math.max(1, Math.min(...rRows.filter((r) => r.min > 0).map((r) => r.min), 100));
    const globalMaxPrice = Math.max(10, ...rRows.map((r) => r.max));
    const spreadScale = (CB.state.analytics && CB.state.analytics.spreadScale) || 'log';
    const spreadPos = (v) => {
      if (!v || v <= 0) return 0;
      if (spreadScale === 'log') {
        const lo = Math.log10(Math.max(1, globalMinPrice * 0.7));
        const hi = Math.log10(Math.max(10, globalMaxPrice * 1.15));
        return Math.max(0, Math.min(100, ((Math.log10(Math.max(1, v)) - lo) / Math.max(0.001, hi - lo)) * 100));
      }
      return Math.max(0, Math.min(100, (v / globalMaxPrice) * 100));
    };

    const stationCounts = new Map();
    for (const bp of list) stationCounts.set(bp.blueprintType, (stationCounts.get(bp.blueprintType) || 0) + 1);
    const stColors = { CRAFT: '#60a5fa', POTION: '#4ade80', ENCHANT: '#c084fc', ENCHANT_TABLE: '#e879f9', SMELT: '#fb923c', STONECUT: '#94a3b8', BUNDLE: '#fbbf24', MYSTERY: '#22d3ee' };
    const stations = Array.from(stationCounts.entries()).sort((a, b) => b[1] - a[1]);

    const pkgSavings = list.filter((b) => b.kind === 'PACKAGE' && b.packageStats && !b.packageStats.mixedCurrencies && b.packageStats.standalonePriceSum > 0)
      .sort((a, b) => b.packageStats.savingsPercent - a.packageStats.savingsPercent);

    const mysteryEv = list.filter((b) => b.kind === 'MYSTERY' && b.mysteryStats && !b.mysteryStats.mixedCurrencies && b.price > 0)
      .sort((a, b) => b.mysteryStats.evToPriceRatio - a.mysteryStats.evToPriceRatio);

    let maxCell = 1;
    for (const d of data.domainFamilies) {
      for (const r of rarities) maxCell = Math.max(maxCell, d.rarityBreakdown[r.tier] || 0);
    }

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">${CB.esc(CB.t('analytics.title'))}</h1>
          <p class="page-sub">${CB.esc(CB.t('analytics.sub'))}</p>
        </div>
      </div>

      <div class="two-col" style="margin-bottom:16px;">
        <div class="surface">
          <div class="surface-head">
            <span class="surface-title">${CB.esc(CB.t('analytics.rarityKind'))}</span>
            <div class="mono" style="display:flex;gap:10px;font-size:10.5px;">
              <span style="color:#60a5fa;">■ Single</span>
              <span style="color:#c084fc;">■ Pack</span>
              <span style="color:#22d3ee;">■ Mystery</span>
            </div>
          </div>
          <div class="surface-body" style="display:flex;flex-direction:column;gap:10px;">
            ${rRows.map((r) => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                  <span style="color:${CB.safeColor(r.color)};font-weight:600;">${CB.esc(r.label)}</span>
                  <span class="mono" style="color:var(--ink-3);">${r.count}</span>
                </div>
                <div style="display:flex;height:9px;background:var(--bg);border-radius:4px;overflow:hidden;">
                  <div style="width:${(r.singles / maxCount) * 100}%;background:#60a5fa;"></div>
                  <div style="width:${(r.packages / maxCount) * 100}%;background:#c084fc;"></div>
                  <div style="width:${(r.mysteries / maxCount) * 100}%;background:#22d3ee;"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="surface">
          <div class="surface-head">
            <span class="surface-title">${CB.esc(CB.t('analytics.priceSpread'))}</span>
            <div style="display:flex;align-items:center;gap:8px;">
              ${hasMultiCurrency ? `<span class="pill pill-cyan">${CB.esc((CB.currencyInfo(econCurrCanonical) || {}).label || econCurrSpec)}</span>` : ''}
              <div class="segmented">
                <button class="seg-btn${spreadScale === 'log' ? ' active' : ''}" data-an-spread="log">${CB.esc(CB.t('analytics.scaleLog'))}</button>
                <button class="seg-btn${spreadScale === 'linear' ? ' active' : ''}" data-an-spread="linear">${CB.esc(CB.t('analytics.scaleLin'))}</button>
              </div>
            </div>
          </div>
          <div class="surface-body" style="display:flex;flex-direction:column;gap:11px;">
            ${rRows.map((r) => {
              const pMin = spreadPos(r.min);
              const pMed = spreadPos(r.median);
              const pMax = spreadPos(r.max);
              return `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
                  <span style="color:${CB.safeColor(r.color)};font-weight:600;">${CB.esc(r.label)}</span>
                  <span class="mono" style="color:var(--ink-3);">${CB.fmtCompactAmount(r.min, econCurrSpec)} · <strong style="color:var(--ink-1);">${CB.fmtCompactAmount(r.median, econCurrSpec)}</strong> · ${CB.fmtCompactAmount(r.max, econCurrSpec)}</span>
                </div>
                <div style="position:relative;height:11px;background:var(--bg);border:1px solid var(--line-hair);border-radius:4px;">
                  ${r.max > 0 ? `<div style="position:absolute;top:2px;bottom:2px;left:${pMin}%;width:${Math.max(2, pMax - pMin)}%;background:${CB.safeColor(r.color)}44;border:1px solid ${CB.safeColor(r.color)};border-radius:2px;"></div>` : ''}
                  ${r.median > 0 ? `<div style="position:absolute;top:0;bottom:0;left:${pMed}%;width:3px;transform:translateX(-1.5px);background:${CB.safeColor(r.color)};border-radius:2px;"></div>` : ''}
                </div>
              </div>
            `;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="three-col" style="margin-bottom:16px;">
        <div class="surface">
          <div class="surface-head"><span class="surface-title">${CB.esc(CB.t('analytics.stations'))}</span></div>
          <div class="surface-body" style="display:flex;flex-direction:column;gap:9px;">
            ${stations.map(([type, count]) => {
              const pct = (count / Math.max(1, list.length)) * 100;
              return `
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px;">
                    <span class="mono">${CB.esc(type)}</span>
                    <span class="mono" style="color:var(--ink-3);">${count} (${pct.toFixed(1)}%)</span>
                  </div>
                  <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${stColors[type] || '#a1a1aa'}"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="surface">
          <div class="surface-head"><span class="surface-title">${CB.esc(CB.t('analytics.pkgDiscount'))}</span></div>
          <div class="analytics-scroll-list">
            ${pkgSavings.map((p) => `
              <div class="palette-row" data-inspect="${CB.esc(p.id)}" style="padding:7px 12px;">
                <div style="min-width:0;">
                  <div style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.esc(p.displayNamePlain)}</div>
                  <div class="mono" style="font-size:10px;color:var(--ink-3);">${CB.fmtBpPrimaryBuy(p)} vs ${CB.fmtAmount(p.packageStats.standalonePriceSum, p.buyCurrency || 'vault')}</div>
                </div>
                <span class="pill ${p.packageStats.savingsPercent >= 0 ? 'pill-green' : 'pill-red'}">${p.packageStats.savingsPercent >= 0 ? '-' : '+'}${Math.abs(p.packageStats.savingsPercent).toFixed(1)}%</span>
              </div>
            `).join('') || `<div class="empty-state">—</div>`}
          </div>
        </div>

        <div class="surface">
          <div class="surface-head"><span class="surface-title">${CB.esc(CB.t('analytics.mysteryEv'))}</span></div>
          <div class="analytics-scroll-list">
            ${mysteryEv.map((m) => {
              const r = m.mysteryStats.evToPriceRatio;
              const cls = r > 1.35 ? 'pill-red' : r < 0.4 ? 'pill-amber' : 'pill-cyan';
              return `
                <div class="palette-row" data-inspect="${CB.esc(m.id)}" style="padding:7px 12px;">
                  <div style="min-width:0;">
                    <div style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.esc(m.displayNamePlain)}</div>
                    <div class="mono" style="font-size:10px;color:var(--ink-3);">EV ${CB.fmtAmount(m.mysteryStats.expectedBuyValue, m.buyCurrency || 'vault')} / ${CB.fmtBpPrimaryBuy(m)}</div>
                  </div>
                  <span class="pill ${cls}">${(r * 100).toFixed(0)}%</span>
                </div>
              `;
            }).join('') || `<div class="empty-state">—</div>`}
          </div>
        </div>
      </div>

      <div class="surface">
        <div class="surface-head"><span class="surface-title">${CB.esc(CB.t('analytics.heatmap'))}</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>${CB.esc(CB.t('common.domain'))}</th>
                ${rarities.map((r) => `<th style="color:${CB.safeColor(r.color)};text-align:center;">${CB.esc(r.label)}</th>`).join('')}
                <th style="text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${data.domainFamilies.map((d) => `
                <tr>
                  <td style="color:var(--ink-1);font-weight:500;">${CB.esc(d.label)}</td>
                  ${rarities.map((r) => {
                    const n = d.rarityBreakdown[r.tier] || 0;
                    const alpha = n > 0 ? Math.round(18 + (n / maxCell) * 70).toString(16).padStart(2, '0') : '00';
                    return `<td class="mono" style="text-align:center;background:${n > 0 ? CB.safeColor(r.color) + alpha : 'transparent'};color:${n > 0 ? '#fafafa' : 'var(--ink-4)'}">${n > 0 ? n : '·'}</td>`;
                  }).join('')}
                  <td class="mono" style="text-align:right;font-weight:600;color:var(--ink-1);">${d.count}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  // =========================================================================
  // 5. BUNDLES & MYSTERIES (Full-Height Scrollable Master-Detail Workbench)
  // =========================================================================
  CB.renderBundlesView = function () {
    const data = CB.state.data;
    const b = CB.state.bundles;
    const showPrices = CB.isSectionEnabled('prices');
    const q = b.search.trim().toLowerCase();

    const mysteries = data.blueprints.filter((x) => x.kind === 'MYSTERY' && (!q || `${x.id} ${x.displayNamePlain}`.toLowerCase().includes(q)));
    const packages = data.blueprints.filter((x) => x.kind === 'PACKAGE' && (!q || `${x.id} ${x.displayNamePlain}`.toLowerCase().includes(q)));

    let activeM = mysteries.find((m) => m.id === b.selectedMysteryId) || mysteries[0] || null;
    if (activeM && b.selectedMysteryId !== activeM.id) {
      b.selectedMysteryId = activeM.id;
      b.simResult = null;
    }

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">${CB.esc(CB.t('bundles.title'))}</h1>
          <p class="page-sub">${CB.esc(CB.t('bundles.sub'))}</p>
        </div>
        <div class="segmented">
          <button class="seg-btn${b.subTab === 'mysteries' ? ' active' : ''}" data-bun-tab="mysteries">${CB.esc(CB.t('bundles.mysteries'))} (${data.meta.counts.mysteries})</button>
          <button class="seg-btn${b.subTab === 'packages' ? ' active' : ''}" data-bun-tab="packages">${CB.esc(CB.t('bundles.packages'))} (${data.meta.counts.packages})</button>
        </div>
      </div>

      ${b.subTab === 'mysteries' ? `
        <div class="bundles-workbench">
          <aside class="bundles-sidebar">
            <div style="padding:10px;border-bottom:1px solid var(--line-hair);">
              <input class="input" id="bun-search-input" style="width:100%;" placeholder="${CB.esc(CB.t('bundles.searchPlaceholder'))}" value="${CB.esc(b.search)}" />
            </div>
            <div class="bundles-list">
              ${mysteries.map((m) => `
                <div class="bundle-row${activeM && activeM.id === m.id ? ' active' : ''}" data-bun-select="${CB.esc(m.id)}">
                  ${CB.mapThumbHtml(m.mapImage, m.displayNamePlain, 52, { glow: m.mapMeta.glowing, rarityColor: m.rarityColor })}
                  <div style="min-width:0;flex:1;">
                    <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.renderMini(m.displayNameRaw)}</div>
                    <div class="mono" style="font-size:10.5px;color:var(--ink-3);">${m.mysteryEntries.length} rewards${showPrices ? ` · ${CB.fmtBpBuy(m)}` : ''}</div>
                  </div>
                  ${showPrices && m.mysteryStats ? (m.mysteryStats.mixedCurrencies ? `<span class="pill">Mixed</span>` : (m.price > 0 ? `<span class="pill pill-cyan">EV ${(m.mysteryStats.evToPriceRatio * 100).toFixed(0)}%</span>` : `<span class="pill">${CB.esc(CB.t('bundles.lootOnly'))}</span>`)) : ''}
                </div>
              `).join('') || `<div class="empty-state">${CB.esc(CB.t('common.noResults'))}</div>`}
            </div>
          </aside>

          <div style="display:flex;flex-direction:column;gap:14px;min-width:0;">
            ${activeM ? `
              <div class="surface">
                <div class="surface-head">
                  <div style="display:flex;align-items:center;gap:10px;">
                    ${CB.mapThumbHtml(activeM.mapImage, activeM.displayNamePlain, 56, { glow: activeM.mapMeta.glowing, rarityColor: activeM.rarityColor })}
                    <div>
                      <div class="surface-title">${CB.renderMini(activeM.displayNameRaw)}</div>
                      <div class="mono" style="font-size:10.5px;color:var(--ink-3);">${CB.esc(activeM.id)} · <span style="color:var(--purple);">${CB.esc(activeM.duplicatePolicy || 'ALLOW')}</span></div>
                    </div>
                  </div>
                  <button class="btn" data-inspect="${CB.esc(activeM.id)}">${CB.esc(CB.t('common.inspect'))}</button>
                </div>
                <div class="surface-body">
                  ${showPrices ? `
                  <div class="stat-strip" style="margin-bottom:14px;">
                    <div class="stat-cell">
                      <span class="stat-label">${CB.esc(CB.t('common.price'))}</span>
                      <span class="stat-val" style="font-size:18px;color:${activeM.price > 0 ? 'var(--green)' : 'var(--ink-2)'};">${activeM.price > 0 ? CB.fmtBpBuy(activeM) : CB.esc(CB.t('bundles.lootOnly'))}</span>
                    </div>
                    <div class="stat-cell">
                      <span class="stat-label">${CB.esc(CB.t('bundles.evLabel'))}</span>
                      <span class="stat-val" style="font-size:18px;color:var(--cyan);">${activeM.mysteryStats && activeM.mysteryStats.mixedCurrencies ? (CB.state.locale === 'es' ? 'Multimoneda' : 'Mixed') : CB.fmtAmount(activeM.mysteryStats ? activeM.mysteryStats.expectedBuyValue : 0, activeM.buyCurrency || 'vault')}</span>
                    </div>
                    <div class="stat-cell">
                      <span class="stat-label">${CB.esc(CB.t('bundles.evPrice'))}</span>
                      <span class="stat-val" style="font-size:18px;">${(!activeM.price || activeM.price <= 0 || (activeM.mysteryStats && activeM.mysteryStats.mixedCurrencies)) ? '—' : (((activeM.mysteryStats ? activeM.mysteryStats.evToPriceRatio : 0) * 100).toFixed(1) + '%')}</span>
                    </div>
                    <div class="stat-cell">
                      <span class="stat-label">${CB.esc(CB.t('bundles.rewardRange'))}</span>
                      <span class="stat-val" style="font-size:14px;">${activeM.mysteryStats && activeM.mysteryStats.mixedCurrencies ? '—' : `${CB.fmtAmount(activeM.mysteryStats ? activeM.mysteryStats.minRewardPrice : 0, activeM.buyCurrency || 'vault')} – ${CB.fmtAmount(activeM.mysteryStats ? activeM.mysteryStats.maxRewardPrice : 0, activeM.buyCurrency || 'vault')}`}</span>
                    </div>
                  </div>
                  ` : ''}

                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;background:var(--bg);border:1px solid var(--line-hair);border-radius:var(--r-md);">
                    <span style="font-weight:600;font-size:12px;">${CB.esc(CB.t('bundles.simulator'))}:</span>
                    ${[1, 10, 100, 1000].map((n) => `<button class="btn ${n === 100 ? 'btn-accent' : ''} btn-sm" data-bun-roll="${n}">${CB.esc(CB.t('bundles.roll'))} ×${n}</button>`).join('')}
                    <label class="cb-check" style="margin-left:auto;">
                      <input type="checkbox" id="bun-sim-own" ${b.simulateOwnership ? 'checked' : ''} />
                      <span>${CB.esc(CB.t('bundles.simOwn'))}</span>
                    </label>
                  </div>

                  ${b.simResult ? (() => {
                    const sr = b.simResult;
                    const maxHitCount = Math.max(1, ...sr.hits.map((h) => h.count));
                    const net = (sr.rewardBuy + (sr.vaultRefundTotal || 0)) - sr.totalSpent;
                    const isEs = CB.state.locale === 'es';
                    return `
                      <div class="sim-panel">
                        <div class="sim-header">
                          <div class="sim-metrics mono">
                            <div class="sim-metric">
                              <span class="sim-metric-label">${isEs ? 'Tiradas' : 'Rolls'}</span>
                              <span class="sim-metric-val">${sr.rollsConsumed}<span style="color:var(--ink-3);">/${sr.rollsRequested}</span></span>
                            </div>
                            <div class="sim-metric">
                              <span class="sim-metric-label">${isEs ? 'Gastado' : 'Spent'}</span>
                              <span class="sim-metric-val" style="color:var(--amber);">${CB.fmtAmount(sr.totalSpent, activeM.buyCurrency || 'vault')}</span>
                            </div>
                            <div class="sim-metric">
                              <span class="sim-metric-label">${isEs ? 'Valor obtenido' : 'Value Won'}</span>
                              <span class="sim-metric-val" style="color:var(--green);">${CB.fmtAmount(sr.rewardBuy, activeM.buyCurrency || 'vault')}</span>
                            </div>
                            <div class="sim-metric">
                              <span class="sim-metric-label">${isEs ? 'Balance' : 'Net'}</span>
                              <span class="sim-metric-val" style="color:${net >= 0 ? 'var(--green)' : 'var(--red)'};">${net >= 0 ? '+' : '-'}${CB.fmtAmount(Math.abs(net), activeM.buyCurrency || 'vault')}</span>
                            </div>
                            <div class="sim-metric">
                              <span class="sim-metric-label">ROI</span>
                              <span class="pill ${sr.roi >= 0 ? 'pill-green' : 'pill-red'}" style="font-size:10.5px;">${sr.roi >= 0 ? '+' : ''}${sr.roi.toFixed(1)}%</span>
                            </div>
                            ${sr.vaultRefunds ? `
                              <div class="sim-metric">
                                <span class="sim-metric-label">${isEs ? 'Reembolsos' : 'Refunds'}</span>
                                <span class="sim-metric-val" style="color:var(--cyan);">${sr.vaultRefunds} (${CB.fmtAmount(sr.vaultRefundTotal, activeM.sellCurrency || 'vault')})</span>
                              </div>
                            ` : ''}
                          </div>
                          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                            <span class="mono" style="font-size:10.5px;color:var(--ink-3);">${sr.hits.length}/${activeM.mysteryEntries.length} ${isEs ? 'únicos' : 'unique'}</span>
                            <button class="icon-close-btn" style="width:24px;height:24px;font-size:15px;" data-bun-sim-clear aria-label="${CB.esc(CB.t('common.clear'))}" title="${CB.esc(CB.t('common.clear'))}">&times;</button>
                          </div>
                        </div>

                        <div class="sim-hits-grid">
                          ${sr.hits.map((h) => {
                            const targetBp = h.entry.resolvedId ? CB.state.bpMap.get(h.entry.resolvedId) : null;
                            const barPct = Math.max(4, Math.round((h.count / maxHitCount) * 100));
                            const delta = h.actualShare - h.expectedShare;
                            const deltaColor = Math.abs(delta) < 0.005 ? 'var(--ink-3)' : (delta > 0 ? 'var(--green)' : 'var(--amber)');
                            return `
                              <div class="sim-hit-row${h.entry.resolvedId ? ' clickable' : ''}" ${h.entry.resolvedId ? `data-inspect="${CB.esc(h.entry.resolvedId)}"` : ''} title="${CB.esc(h.entry.displayNamePlain)}">
                                <div class="sim-hit-top">
                                  <div class="sim-hit-name">
                                    ${targetBp ? CB.mapThumbHtml(targetBp.mapImage, targetBp.displayNamePlain, 36, { rarityColor: targetBp.rarityColor }) : '<span class="dot" style="background:var(--ink-4);"></span>'}
                                    <span class="sim-hit-title">${CB.esc(h.entry.displayNamePlain)}</span>
                                  </div>
                                  <div class="sim-hit-stats mono">
                                    <span class="sim-hit-count">×${h.count}</span>
                                    <span style="color:${deltaColor};">${CB.fmtPct(h.actualShare, 1)}</span>
                                    <span style="color:var(--ink-4);">/ ${CB.fmtPct(h.expectedShare, 1)}</span>
                                  </div>
                                </div>
                                <div class="sim-hit-bar">
                                  <div class="sim-hit-bar-fill" style="width:${barPct}%;background:${targetBp ? CB.safeColor(targetBp.rarityColor) : 'var(--cyan)'};"></div>
                                </div>
                              </div>
                            `;
                          }).join('')}
                        </div>
                      </div>
                    `;
                  })() : ''}
                </div>
              </div>

              <div class="surface">
                <div class="surface-head">
                  <span class="surface-title">${CB.esc(CB.t('bundles.poolTitle'))} (${activeM.mysteryEntries.length})</span>
                  <span class="mono" style="font-size:11px;color:var(--ink-3);">${CB.esc(CB.t('bundles.totalWeight'))}: ${activeM.mysteryStats ? activeM.mysteryStats.totalWeight : 0}</span>
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>${CB.esc(CB.t('bundles.colReward'))}</th>
                        <th>${CB.esc(CB.t('bundles.colKind'))}</th>
                        <th>${CB.esc(CB.t('bundles.colModality'))}</th>
                        <th>${CB.esc(CB.t('bundles.colWeight'))}</th>
                        <th>${CB.esc(CB.t('bundles.colChance'))}</th>
                        ${showPrices ? `<th>${CB.esc(CB.t('bundles.colValue'))}</th>` : ''}
                      </tr>
                    </thead>
                    <tbody>
                      ${activeM.mysteryEntries.map((e) => {
                        const rBp = e.resolvedId ? CB.state.bpMap.get(e.resolvedId) : null;
                        return `
                        <tr class="${e.resolvedId ? 'clickable' : ''}" ${e.resolvedId ? `data-inspect="${CB.esc(e.resolvedId)}"` : ''}>
                          <td style="color:var(--ink-1);font-weight:500;padding:6px 10px;">
                            <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                              ${rBp ? CB.mapThumbHtml(rBp.mapImage, rBp.displayNamePlain, 34, { rarityColor: rBp.rarityColor }) : ''}
                              <div style="min-width:0;display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                                <span>${CB.esc(e.displayNamePlain)}</span>
                                ${e.maxLevel != null ? `<span class="pill pill-cyan" style="font-size:9.5px;">${CB.esc(CB.fmtLevelCap(e.maxLevel))}</span>` : ''}
                                ${e.station && e.station !== 'ANY' ? `<span class="pill" style="font-size:9.5px;">${CB.esc(CB.fmtStation(e.station))}</span>` : ''}
                              </div>
                            </div>
                          </td>
                          <td class="mono">${CB.esc(e.kind)}</td>
                          <td><span class="pill">${CB.esc(e.modality)}</span></td>
                          <td class="mono">${e.weight}</td>
                          <td style="min-width:155px;">
                            <div style="display:flex;align-items:center;gap:8px;">
                              <div class="bar-track" style="flex:1;"><div class="bar-fill" style="width:${Math.min(100, e.probability * 240)}%;background:var(--cyan);"></div></div>
                              <span class="mono" style="width:48px;text-align:right;">${CB.fmtPct(e.probability, 2)}</span>
                            </div>
                          </td>
                          ${showPrices ? `<td class="mono" style="color:var(--green);">${e.priceFormatted ? CB.esc(e.priceFormatted) : CB.fmtAmount(e.price, e.buyCurrency || activeM.buyCurrency || 'vault')}</td>` : ''}
                        </tr>
                      `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : `<div class="surface"><div class="empty-state">${CB.esc(CB.t('common.noResults'))}</div></div>`}
          </div>
        </div>
      ` : `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
          <input class="input" id="bun-search-input" style="width:min(360px,100%);" placeholder="${CB.esc(CB.t('bundles.searchPlaceholder'))}" value="${CB.esc(b.search)}" />
          <span class="mono" style="font-size:11.5px;color:var(--ink-3);">${CB.plural(packages.length, 'pack', 'packs', 'package', 'packages')}</span>
        </div>
        <div class="packages-grid">
          ${packages.map((pkg) => `
            <div class="surface">
              <div class="surface-head" style="padding:9px 12px;">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  ${CB.mapThumbHtml(pkg.mapImage, pkg.displayNamePlain, 56, { glow: pkg.mapMeta.glowing, rarityColor: pkg.rarityColor })}
                  <div style="min-width:0;">
                    <div class="surface-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.renderMini(pkg.displayNameRaw)}</div>
                    <div class="mono" style="font-size:10.5px;color:var(--ink-3);">${CB.esc(pkg.id)}</div>
                  </div>
                </div>
                <button class="btn btn-sm" data-inspect="${CB.esc(pkg.id)}">${CB.esc(CB.t('common.inspect'))}</button>
              </div>
              <div class="surface-body" style="padding:10px 12px;">
                ${showPrices ? `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:9px;">
                  <div class="mono">
                    <strong style="color:var(--green);">${CB.fmtBpBuy(pkg)}</strong>
                    ${pkg.packageStats && !pkg.packageStats.mixedCurrencies && pkg.packageStats.standalonePriceSum > 0 ? `<span style="color:var(--ink-3);font-size:11px;margin-left:6px;">(${CB.fmtAmount(pkg.packageStats.standalonePriceSum, pkg.buyCurrency || 'vault')})</span>` : ''}
                  </div>
                  ${pkg.packageStats && pkg.packageStats.mixedCurrencies ? `<span class="pill">${CB.state.locale === 'es' ? 'Multimoneda' : 'Mixed'}</span>` : (pkg.packageStats && pkg.packageStats.standalonePriceSum > 0 ? `<span class="pill ${pkg.packageStats.savingsPercent >= 0 ? 'pill-green' : 'pill-red'}">${pkg.packageStats.savingsPercent >= 0 ? '-' : '+'}${Math.abs(pkg.packageStats.savingsPercent).toFixed(1)}%</span>` : '')}
                </div>
                ` : ''}
                <div style="display:flex;flex-direction:column;gap:4px;">
                  ${pkg.packageEntries.map((e) => {
                    const eBp = e.resolvedId ? CB.state.bpMap.get(e.resolvedId) : null;
                    return `
                      <div class="palette-row" style="padding:5px 8px;border:1px solid var(--line-hair);border-radius:var(--r-sm);" ${e.resolvedId ? `data-inspect="${CB.esc(e.resolvedId)}"` : ''}>
                        <div style="min-width:0;display:flex;align-items:center;gap:7px;overflow:hidden;">
                          ${eBp ? CB.mapThumbHtml(eBp.mapImage, eBp.displayNamePlain, 32, { rarityColor: eBp.rarityColor }) : ''}
                          <span style="font-size:11.5px;color:var(--ink-1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${CB.esc(e.displayNamePlain)}">${CB.esc(e.displayNamePlain)}</span>
                          ${e.maxLevel != null ? `<span class="pill pill-cyan" style="font-size:9px;">${CB.esc(CB.fmtLevelCap(e.maxLevel))}</span>` : ''}
                          ${e.station && e.station !== 'ANY' ? `<span class="pill" style="font-size:9px;">${CB.esc(CB.fmtStation(e.station))}</span>` : ''}
                        </div>
                        <span class="mono" style="font-size:10.5px;color:var(--ink-3);flex-shrink:0;white-space:nowrap;">${CB.esc(CB.fmtModality(e))}${showPrices ? ` · ${e.priceFormatted ? CB.esc(e.priceFormatted) : CB.fmtAmount(e.price, e.buyCurrency || pkg.buyCurrency || 'vault')}` : ''}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    `;
  };

  // =========================================================================
  // 6. LOOT (Deduplicated World Loot Tables + Live Luck Slider)
  // =========================================================================
  CB.renderLootView = function () {
    const loot = CB.state.data.loot;
    const f = CB.state.loot;
    const q = f.search.trim().toLowerCase();
    const cats = Array.from(new Set(loot.tables.map((t) => t.category))).sort();

    const tables = loot.tables.filter((tb) => {
      if (f.category !== 'ALL' && tb.category !== f.category) return false;
      if (!q) return true;
      if (`${tb.pattern} ${tb.label} ${tb.category}`.toLowerCase().includes(q)) return true;
      return tb.pools.some((p) => p.id.toLowerCase().includes(q) || p.entries.some((e) => {
        const bp = CB.state.bpMap.get(e.blueprintId);
        return e.blueprintId.toLowerCase().includes(q) || (bp && bp.displayNamePlain.toLowerCase().includes(q));
      }));
    });

    const scaleChance = (base) => {
      if (!loot.luckAffectsChance || f.luck <= 0) return base;
      return Math.min(1, base * (1 + f.luck * loot.luckModifier));
    };

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">${CB.esc(CB.t('loot.title'))}</h1>
          <p class="page-sub">${CB.esc(CB.t('loot.sub'))}</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="pill ${loot.enabled ? 'pill-green' : 'pill-red'}">${loot.enabled ? 'ENABLED' : 'DISABLED'}</span>
          <span class="pill">Max ${loot.maxBlueprintsPerContainer}/container</span>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:14px;">
        <input class="input" id="loot-search-input" style="flex:1;min-width:220px;" placeholder="${CB.esc(CB.t('loot.searchPlaceholder'))}" value="${CB.esc(f.search)}" />
        <button class="chip${f.hideMissing ? ' active' : ''}" data-loot-hide-missing="1">${CB.esc(CB.t('loot.hideMissing'))}</button>
        <label style="display:inline-flex;align-items:center;gap:9px;font-size:12px;color:var(--ink-2);background:var(--bg-elev);border:1px solid var(--line-mid);padding:4px 11px;border-radius:var(--r-sm);">
          <span>${CB.esc(CB.t('loot.luck'))}</span>
          <input type="range" id="loot-luck-slider" class="cb-range" min="0" max="5" step="1" value="${f.luck}" style="width:104px;" />
          <strong class="mono pill pill-green" style="min-width:34px;justify-content:center;">+${f.luck}</strong>
        </label>
      </div>

      <div class="chip-wrap" style="margin-bottom:16px;">
        <button class="chip${f.category === 'ALL' ? ' active' : ''}" data-loot-cat="ALL">${CB.esc(CB.t('common.all'))} (${loot.tables.length})</button>
        ${cats.map((c) => `<button class="chip${f.category === c ? ' active' : ''}" data-loot-cat="${CB.esc(c)}">${CB.esc(c)}</button>`).join('')}
      </div>

      <div class="loot-grid">
        ${tables.map((tb) => {
          const poolsRendered = tb.pools.map((pool) => {
            const effPoolChance = scaleChance(pool.chance);
            const entries = f.hideMissing
              ? pool.entries.filter((e) => CB.state.bpMap.has(e.blueprintId))
              : pool.entries;
            if (entries.length === 0) return '';
            return `
              <div>
                <div class="mono" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 10px;font-size:11px;color:var(--ink-3);margin-bottom:6px;">
                  <span>Pool: <strong style="color:var(--ink-2);">${CB.esc(pool.id)}</strong></span>
                  <span style="white-space:nowrap;">Trigger <strong style="color:var(--green);">${CB.fmtPct(effPoolChance, 1)}</strong> · ${pool.minRolls === pool.maxRolls ? `${pool.minRolls} roll` : `${pool.minRolls}–${pool.maxRolls} rolls`}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:4px;">
                  ${entries.map((e) => {
                    const bp = CB.state.bpMap.get(e.blueprintId);
                    if (bp) {
                      return `
                        <div class="palette-row" style="padding:4px 7px;border-radius:4px;border-bottom:none;" data-inspect="${CB.esc(bp.id)}">
                          <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                            ${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, 40, { rarityColor: bp.rarityColor })}
                            <span style="font-size:12px;color:var(--ink-1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.esc(bp.displayNamePlain)}</span>
                          </div>
                          <span class="mono" style="font-size:11px;color:var(--cyan);flex-shrink:0;">${CB.fmtPct(effPoolChance * e.poolShare, 2)}</span>
                        </div>
                      `;
                    }
                    return `
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 7px;border-radius:4px;opacity:0.72;" title="${CB.esc(CB.t('loot.missingTip'))}">
                        <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                          <div class="map-box" style="width:40px;height:40px;border-style:dashed;border-color:rgba(251,191,36,0.35);"><div class="map-fallback" style="color:var(--amber);font-size:12px;">?</div></div>
                          <span class="mono" style="font-size:11.5px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.esc(e.blueprintId)}</span>
                          <span class="pill pill-amber" style="font-size:9.5px;">${CB.esc(CB.t('loot.missingBadge'))}</span>
                        </div>
                        <span class="mono" style="font-size:11px;color:var(--ink-3);flex-shrink:0;">${CB.fmtPct(effPoolChance * e.poolShare, 2)}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).filter(Boolean).join('');
          if (!poolsRendered) return '';
          return `
            <div class="surface loot-card">
              <div class="surface-head">
                <div>
                  <div class="surface-title">${CB.esc(tb.label)}</div>
                  <div class="mono" style="font-size:10.5px;color:var(--ink-3);">${CB.esc(tb.pattern)}</div>
                </div>
                <span class="pill pill-cyan">${CB.esc(tb.category)}</span>
              </div>
              <div class="surface-body" style="display:flex;flex-direction:column;gap:10px;">
                ${poolsRendered}
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${tables.length === 0 ? `<div class="surface"><div class="empty-state">${CB.esc(CB.t('common.noResults'))}</div></div>` : ''}
    `;
  };

  // =========================================================================
  // 7. PROGRESSION, YAML VALIDATE, GROUPS EXPLORER & AUDIT
  // =========================================================================
  CB.renderProgressionView = function () {
    const data = CB.state.data;
    const groups = data.groups || [];
    const hideDefault = !!CB.state.audit.hideDefault;
    const groupDisplayStats = (g) => {
      const isDef = g.id.toLowerCase() === 'default';
      const defCnt = isDef ? 0 : (g.defaultInheritedCount || 0);
      const hidden = (!isDef && hideDefault) ? defCnt : 0;
      const direct = g.directCount || 0;
      const inherited = Math.max(0, (g.inheritedCount || 0) - hidden);
      const total = Math.max(0, (g.totalCount || 0) - hidden);
      return { direct, inherited, total, defCnt };
    };

    const maxG = Math.max(1, ...groups.map((g) => groupDisplayStats(g).total));
    const audit = data.audit;
    const yv = data.yamlValidation;

    let activeGroup = groups.find((g) => g.id === CB.state.audit.selectedGroupId)
      || groups.find((g) => groupDisplayStats(g).total > 0)
      || groups[0]
      || null;
    if (activeGroup && CB.state.audit.selectedGroupId !== activeGroup.id) {
      CB.state.audit.selectedGroupId = activeGroup.id;
    }

    const isDefaultActive = activeGroup ? activeGroup.id.toLowerCase() === 'default' : false;
    const activeDefaultCount = activeGroup && !isDefaultActive
      ? (activeGroup.entries || []).filter((e) => e.fromDefault).length
      : 0;
    const baseEntries = activeGroup
      ? (activeGroup.entries || []).filter((e) => !(hideDefault && !isDefaultActive && e.fromDefault))
      : [];
    const baseDirectCount = baseEntries.filter((e) => e.via !== 'inherited').length;
    const baseInheritedCount = baseEntries.filter((e) => e.via !== 'direct').length;

    const grpQ = (CB.state.audit.groupSearch || '').trim().toLowerCase();
    const grpVia = CB.state.audit.groupVia || 'all';
    const activeEntries = baseEntries.filter((e) => {
      if (grpVia === 'direct' && e.via === 'inherited') return false;
      if (grpVia === 'inherited' && e.via === 'direct') return false;
      if (grpQ && !`${e.key} ${e.label} ${e.blueprintId || ''}`.toLowerCase().includes(grpQ)) return false;
      return true;
    });

    const yamlPanelHtml = yv ? (() => {
      const syntax = yv.syntaxErrors || [];
      const dups = yv.duplicateIds || [];
      const lint = yv.visualLint || [];
      const skipped = yv.skippedItems || [];
      const totalIssues = yv.totalIssues || 0;
      const blockingIssues = syntax.length + dups.length + lint.length;
      const isClean = yv.isSuccess && totalIssues === 0;
      return `
        <div class="surface" style="margin-bottom:18px;">
          <div class="validate-banner">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="pill ${yv.isSuccess ? 'pill-green' : 'pill-red'}" style="font-size:11px;padding:3px 9px;">
                ${yv.isSuccess ? '✓ PASS' : '✗ FAIL'}
              </span>
              <div>
                <div class="surface-title">${CB.esc(CB.t('prog.yamlTitle'))}</div>
                <div style="font-size:11.5px;color:var(--ink-2);">${CB.esc(yv.isSuccess ? CB.t('prog.yamlOk') : CB.t('prog.yamlErrors'))}</div>
              </div>
            </div>
            <div class="mono" style="display:flex;flex-wrap:wrap;gap:12px;font-size:11.5px;color:var(--ink-2);">
              <span>${CB.plural(yv.filesCount, 'archivo', 'archivos', 'file', 'files')}</span>
              <span>${yv.singlesCount}S · ${yv.packagesCount}P · ${yv.mysteriesCount}M</span>
              ${yv.skippedCount > 0 ? `<span class="pill pill-cyan">${yv.skippedCount} skipped</span>` : ''}
            </div>
          </div>
          ${isClean ? `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.yamlClean'))}</div>` : `
            ${blockingIssues > 0 ? `
              <div class="surface-body audit-cards">
                ${syntax.length ? `
                  <div class="audit-card">
                    <div class="audit-card-head">
                      <span class="surface-title"><span class="dot" style="background:var(--red);margin-right:6px;"></span>${CB.esc(CB.t('prog.yamlSyntax'))}</span>
                      <span class="pill pill-red">${syntax.length}</span>
                    </div>
                    <div class="audit-list">
                      ${syntax.map((s) => `
                        <div class="audit-row" style="flex-direction:column;align-items:flex-start;gap:2px;">
                          <span class="mono" style="color:var(--red);font-weight:600;">${CB.esc(s.file)}:${s.line}:${s.column}</span>
                          <span style="font-size:11px;color:var(--ink-2);">${CB.esc(s.error)}</span>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}

                ${dups.length ? `
                  <div class="audit-card">
                    <div class="audit-card-head">
                      <span class="surface-title"><span class="dot" style="background:var(--red);margin-right:6px;"></span>${CB.esc(CB.t('prog.yamlDups'))}</span>
                      <span class="pill pill-red">${dups.length}</span>
                    </div>
                    <div class="audit-list">
                      ${dups.map((d) => `
                        <div class="audit-row" style="flex-direction:column;align-items:flex-start;gap:2px;">
                          <span class="mono" style="color:var(--red);font-weight:600;">${CB.esc(d.id)}</span>
                          <span class="mono" style="font-size:10px;color:var(--ink-3);">${CB.esc(d.file)} (first: ${CB.esc(d.firstFile)})</span>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}

                ${lint.length ? `
                  <div class="audit-card">
                    <div class="audit-card-head">
                      <span class="surface-title"><span class="dot" style="background:var(--amber);margin-right:6px;"></span>${CB.esc(CB.t('prog.yamlLint'))}</span>
                      <span class="pill pill-amber">${lint.length}</span>
                    </div>
                    <div class="audit-list">
                      ${lint.map((l) => `
                        <div class="audit-row${CB.state.bpMap.has(l.id) ? ' clickable' : ''}" style="flex-direction:column;align-items:flex-start;gap:2px;" ${CB.state.bpMap.has(l.id) ? `data-inspect="${CB.esc(l.id)}"` : ''}>
                          <div style="display:flex;justify-content:space-between;width:100%;gap:8px;">
                            <span class="mono" style="color:var(--amber);font-weight:600;">${CB.esc(l.id)}</span>
                            <span class="mono" style="font-size:10px;color:var(--ink-3);">${CB.esc(l.path)}</span>
                          </div>
                          <span style="font-size:11px;color:var(--ink-2);">${CB.esc(l.issue)}${l.suggestion ? ` → ${CB.esc(l.suggestion)}` : ''}</span>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            ` : ''}

            ${skipped.length ? `
              <details class="audit-collapsible">
                <summary>
                  <span style="display:inline-flex;align-items:center;gap:7px;">
                    <span class="dot" style="background:var(--cyan);"></span>
                    <strong>${CB.esc(CB.t('prog.yamlSkipped'))}</strong>
                    <span class="pill pill-cyan">${skipped.length}</span>
                  </span>
                  <span class="mono" style="font-size:11px;color:var(--ink-3);">${CB.esc(CB.t('prog.showSkipped'))} ▾</span>
                </summary>
                <div class="audit-list" style="padding:10px 16px 14px;">
                  ${skipped.map((sk) => `
                    <div class="audit-row">
                      <div style="min-width:0;">
                        <div class="mono" style="color:var(--ink-1);">${CB.esc(sk.id)}</div>
                        <div class="mono" style="font-size:10px;color:var(--ink-3);">${CB.esc(sk.file)}</div>
                      </div>
                      <span class="pill">${CB.esc(sk.target)}</span>
                    </div>
                  `).join('')}
                </div>
              </details>
            ` : ''}
          `}
        </div>
      `;
    })() : '';

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">${CB.esc(audit ? CB.t('prog.title') : CB.t('prog.titlePublic'))}</h1>
          <p class="page-sub">${CB.esc(audit ? CB.t('prog.sub') : CB.t('prog.subPublic'))}</p>
        </div>
      </div>

      ${yamlPanelHtml}

      <!-- Interactive Permission Groups Explorer -->
      <div class="surface" style="margin-bottom:18px;">
        <div class="surface-head">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="surface-title">${CB.esc(CB.t('prog.groups'))} (${groups.length})</span>
            <span class="pill" style="font-size:10px;">${CB.esc(CB.t('prog.restrictedOnly'))}</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <label class="grp-hide-default-toggle">
              <input type="checkbox" id="grp-hide-default" ${hideDefault ? 'checked' : ''} />
              <span>${CB.esc(CB.t('prog.hideDefault'))}${!isDefaultActive && activeDefaultCount > 0 ? ` (${activeDefaultCount})` : ''}</span>
            </label>
            ${data.prerequisites.edges.length ? `<span class="pill">${data.prerequisites.edges.length} prereqs</span>` : ''}
          </div>
        </div>
        <div class="surface-body">
          ${groups.length ? `
            <div class="groups-explorer">
              <div class="groups-sidebar">
                ${groups.map((g) => {
                  const st = groupDisplayStats(g);
                  const inheritLabels = [
                    ...(g.implicitDefault ? ['default'] : []),
                    ...(g.inherits || [])
                  ];
                  return `
                  <div class="bundle-row${activeGroup && activeGroup.id === g.id ? ' active' : ''}" style="flex-direction:column;align-items:stretch;gap:5px;border:1px solid var(--line-hair);" data-grp-select="${CB.esc(g.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;">
                      <strong style="font-size:12.5px;">${CB.esc(g.name)}</strong>
                      <span class="mono" style="font-size:11px;color:var(--cyan);">${st.total}</span>
                    </div>
                    ${inheritLabels.length ? `<div class="mono" style="font-size:10px;color:var(--purple);">↳ ${CB.esc(inheritLabels.join(', '))}</div>` : ''}
                    <div class="bar-track" style="display:flex;">
                      <div style="height:100%;width:${(st.direct / maxG) * 100}%;background:var(--accent);"></div>
                      <div style="height:100%;width:${(st.inherited / maxG) * 100}%;background:var(--purple);"></div>
                    </div>
                    <div class="mono" style="font-size:10px;color:var(--ink-3);">${CB.esc(CB.t('prog.direct'))} ${st.direct} · ${CB.esc(CB.t('prog.inherited'))} ${st.inherited}</div>
                  </div>
                `;
                }).join('')}
              </div>

              ${activeGroup ? `
                <div class="groups-detail">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-bottom:10px;border-bottom:1px solid var(--line-hair);">
                    <div>
                      <div style="font-size:14px;font-weight:600;">${CB.esc(activeGroup.name)}</div>
                      <div class="mono" style="font-size:11px;color:var(--ink-3);">craftingblueprints.group.${CB.esc(activeGroup.id)}</div>
                    </div>
                    <button class="btn btn-sm" data-copy-inline="craftingblueprints.group.${CB.esc(activeGroup.id)}">${CB.esc(CB.t('common.copy'))}</button>
                  </div>

                  ${(activeGroup.patterns || []).length ? `
                    <div>
                      <div class="filter-heading" style="margin-bottom:6px;">${CB.esc(CB.t('prog.groupPatterns'))} (${activeGroup.patterns.length})</div>
                      <div class="chip-wrap">
                        ${activeGroup.patterns.map((p) => `<span class="pill mono">${CB.esc(p)}</span>`).join('')}
                      </div>
                    </div>
                  ` : ''}

                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <input class="input" id="grp-search-input" style="flex:1;min-width:180px;" placeholder="${CB.esc(CB.t('prog.groupSearch'))}" value="${CB.esc(CB.state.audit.groupSearch)}" />
                    <div class="segmented">
                      <button class="seg-btn${grpVia === 'all' ? ' active' : ''}" data-grp-via="all">${CB.esc(CB.t('prog.groupAll'))} (${baseEntries.length})</button>
                      <button class="seg-btn${grpVia === 'direct' ? ' active' : ''}" data-grp-via="direct">${CB.esc(CB.t('prog.groupDirect'))} (${baseDirectCount})</button>
                      <button class="seg-btn${grpVia === 'inherited' ? ' active' : ''}" data-grp-via="inherited">${CB.esc(CB.t('prog.groupInherited'))} (${baseInheritedCount})</button>
                    </div>
                  </div>

                  <div class="group-entries-grid">
                    ${activeEntries.slice(0, 150).map((e) => `
                      <div class="group-entry-chip${e.blueprintId ? ' clickable' : ' missing-bp'}" ${e.blueprintId ? `data-inspect="${CB.esc(e.blueprintId)}"` : ''}>
                        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${CB.esc(e.key)}">${CB.esc(e.label)}</span>
                        <div style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;">
                          ${!e.blueprintId ? `<span class="pill" style="font-size:9px;color:var(--ink-3);">${CB.esc(CB.t('prog.noBp'))}</span>` : ''}
                          <span class="pill ${e.fromDefault ? 'pill-amber' : (e.via === 'direct' ? 'pill-cyan' : 'pill-purple')}" style="font-size:9px;">${e.fromDefault ? 'def' : (e.via === 'inherited' ? 'inh' : 'dir')}</span>
                        </div>
                      </div>
                    `).join('') || `<div class="empty-state" style="grid-column:1 / -1;padding:18px;">${CB.esc(CB.t('common.noResults'))}</div>`}
                  </div>
                  ${activeEntries.length > 150 ? `<div class="mono" style="font-size:10.5px;color:var(--ink-3);">+${activeEntries.length - 150} more (filter above)</div>` : ''}
                </div>
              ` : ''}
            </div>
          ` : `<div class="empty-state">—</div>`}
        </div>
      </div>

      ${data.prerequisites.edges.length ? `
        <div class="surface" style="margin-bottom:18px;">
          <div class="surface-head">
            <span class="surface-title">${CB.esc(CB.t('prog.prereqs'))} (${data.prerequisites.edges.length})</span>
            ${data.prerequisites.cycles.length ? `<span class="pill pill-red">${data.prerequisites.cycles.length} cycles</span>` : ''}
          </div>
          <div class="surface-body" style="display:flex;flex-wrap:wrap;gap:6px;">
            ${data.prerequisites.edges.map((e) => `
              <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 8px;background:var(--bg);border:1px solid var(--line-hair);border-radius:4px;">
                ${e.mode === 'ANY' ? `<span class="pill pill-amber" style="font-size:10px;padding:1px 5px;">ANY</span>` : ''}
                <button class="btn btn-sm" ${CB.state.bpMap.has(e.from) ? `data-inspect="${CB.esc(e.from)}"` : ''}>${CB.esc(e.from)}</button>
                <span class="mono" style="font-size:11px;color:var(--ink-4);">→</span>
                <button class="btn btn-sm" ${CB.state.bpMap.has(e.to) ? `data-inspect="${CB.esc(e.to)}"` : ''}>${CB.esc(e.to)}</button>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${audit ? (() => {
        const sellExploits = audit.sellExploits || [];
        const priceInversions = audit.priceInversions || [];
        const prereqCycles = audit.prerequisiteCycles || [];
        const emptyComposites = audit.emptyComposites || [];
        const brokenLoot = audit.brokenLootReferences || [];
        const evOutliers = audit.mysteryEvOutliers || [];
        const overpricedPkgs = audit.overpricedPackages || [];
        const unobtainable = audit.unobtainableBlueprints || [];
        const uncovered = audit.uncoveredRestrictions || [];

        const critCount = sellExploits.length + priceInversions.length + prereqCycles.length;
        const warnCount = brokenLoot.length + emptyComposites.length + overpricedPkgs.length + evOutliers.length;
        const infoCount = unobtainable.length + uncovered.length;
        const sev = CB.state.audit.severity || 'all';
        const showCard = (bucket, count) => sev === 'all' ? true : (sev === bucket && count > 0);
        const sevCount = sev === 'critical' ? critCount : sev === 'warning' ? warnCount : sev === 'info' ? infoCount : (critCount + warnCount + infoCount);
        const healthCol = audit.healthScore >= 85 ? 'var(--green)' : audit.healthScore >= 60 ? 'var(--amber)' : 'var(--red)';

        return `
          <div style="margin-top:6px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
              <div>
                <h2 style="font-size:15px;font-weight:600;letter-spacing:-0.015em;">${CB.esc(CB.t('prog.audit'))}</h2>
              </div>
              <div class="segmented">
                <button class="seg-btn${sev === 'all' ? ' active' : ''}" data-audit-sev="all">${CB.esc(CB.t('prog.sev.all'))}</button>
                <button class="seg-btn${sev === 'critical' ? ' active' : ''}" data-audit-sev="critical">${CB.esc(CB.t('prog.sev.critical'))} (${critCount})</button>
                <button class="seg-btn${sev === 'warning' ? ' active' : ''}" data-audit-sev="warning">${CB.esc(CB.t('prog.sev.warning'))} (${warnCount})</button>
                <button class="seg-btn${sev === 'info' ? ' active' : ''}" data-audit-sev="info">${CB.esc(CB.t('prog.sev.info'))} (${infoCount})</button>
              </div>
            </div>

            <div class="stat-strip" style="margin-bottom:16px;">
              <div class="stat-cell">
                <span class="stat-label">${CB.esc(CB.t('overview.health'))}</span>
                <span class="stat-val" style="color:${healthCol}">${audit.healthScore}%</span>
                <span class="stat-meta">${CB.plural(audit.totalFindings, 'hallazgo', 'hallazgos', 'finding', 'findings')}</span>
              </div>
              <div class="stat-cell">
                <span class="stat-label">${CB.esc(CB.t('prog.sev.critical'))}</span>
                <span class="stat-val" style="color:${critCount ? 'var(--red)' : 'var(--green)'}">${critCount}</span>
                <span class="stat-meta">Sell≥Buy · Inversions · Cycles</span>
              </div>
              <div class="stat-cell">
                <span class="stat-label">${CB.esc(CB.t('prog.sev.warning'))}</span>
                <span class="stat-val" style="color:${warnCount ? 'var(--amber)' : 'var(--green)'}">${warnCount}</span>
                <span class="stat-meta">Loot · Empty · Packs · EV</span>
              </div>
              <div class="stat-cell">
                <span class="stat-label">${CB.esc(CB.t('prog.sev.info'))}</span>
                <span class="stat-val" style="color:var(--cyan)">${infoCount}</span>
                <span class="stat-meta">Unpriced · Uncovered</span>
              </div>
            </div>

            ${sev !== 'all' && sevCount === 0 ? `<div class="surface"><div class="audit-ok">✓ ${CB.esc(CB.t('prog.allClearSev'))}</div></div>` : `
            <div class="audit-cards">
              ${showCard('critical', sellExploits.length) ? `
                <div class="audit-card">
                  <div class="audit-card-head">
                    <span class="surface-title" style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:var(--red)"></span>${CB.esc(CB.t('prog.sellExploits'))}</span>
                    <span class="pill ${sellExploits.length ? 'pill-red' : 'pill-green'}">${sellExploits.length}</span>
                  </div>
                  <div class="audit-card-sub">${CB.esc(CB.t('prog.sellExploitsSub'))}</div>
                  ${sellExploits.length ? `<div class="audit-list">${sellExploits.map((s) => `
                    <div class="audit-row clickable" data-inspect="${CB.esc(s.id)}">
                      <span class="mono" style="color:var(--ink-1);">${CB.esc(s.id)}</span>
                      <span class="mono" style="color:var(--red);">Sell ${s.sellPriceFormatted ? CB.esc(s.sellPriceFormatted) : CB.fmtAmount(s.sellPrice, s.currency || 'vault')} ≥ Buy ${s.priceFormatted ? CB.esc(s.priceFormatted) : CB.fmtAmount(s.price, s.currency || 'vault')}</span>
                    </div>
                  `).join('')}</div>` : `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.okSell'))}</div>`}
                </div>
              ` : ''}

              ${showCard('critical', priceInversions.length) ? `
                <div class="audit-card">
                  <div class="audit-card-head">
                    <span class="surface-title" style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:var(--red)"></span>${CB.esc(CB.t('prog.inversions'))}</span>
                    <span class="pill ${priceInversions.length ? 'pill-red' : 'pill-green'}">${priceInversions.length}</span>
                  </div>
                  <div class="audit-card-sub">${CB.esc(CB.t('prog.inversionsSub'))}</div>
                  ${priceInversions.length ? `<div class="audit-list">${priceInversions.map((i) => `
                    <div class="audit-row" style="flex-direction:column;align-items:flex-start;gap:3px;">
                      <strong>${CB.esc(i.label)}</strong>
                      <div class="mono" style="font-size:10.5px;color:var(--red);overflow-wrap:anywhere;">${CB.esc(i.reasons.join(' · '))}</div>
                    </div>
                  `).join('')}</div>` : `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.okInversions'))}</div>`}
                </div>
              ` : ''}

              ${showCard('warning', brokenLoot.length) ? `
                <div class="audit-card">
                  <div class="audit-card-head">
                    <span class="surface-title" style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:var(--amber)"></span>${CB.esc(CB.t('prog.brokenLoot'))}</span>
                    <span class="pill ${brokenLoot.length ? 'pill-amber' : 'pill-green'}">${brokenLoot.length}</span>
                  </div>
                  <div class="audit-card-sub">${CB.esc(CB.t('prog.brokenLootSub'))}</div>
                  ${brokenLoot.length ? `<div class="audit-list">${brokenLoot.map((b) => `
                    <div class="audit-row" style="flex-direction:column;align-items:flex-start;gap:3px;">
                      <div style="display:flex;justify-content:space-between;width:100%;gap:8px;">
                        <span class="mono" style="color:var(--amber);font-weight:600;">${CB.esc(b.blueprintId)}</span>
                        <span class="pill">${CB.plural(b.tableCount, 'tabla', 'tablas', 'table', 'tables')}</span>
                      </div>
                      <div class="mono" style="font-size:10px;color:var(--ink-3);overflow-wrap:anywhere;">${CB.esc((b.tables || []).slice(0, 3).join(', '))}${b.tableCount > 3 ? ` +${b.tableCount - 3}` : ''}</div>
                    </div>
                  `).join('')}</div>` : `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.okBrokenLoot'))}</div>`}
                </div>
              ` : ''}

              ${showCard('warning', emptyComposites.length) ? `
                <div class="audit-card">
                  <div class="audit-card-head">
                    <span class="surface-title" style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:var(--amber)"></span>${CB.esc(CB.t('prog.emptyComposites'))}</span>
                    <span class="pill ${emptyComposites.length ? 'pill-amber' : 'pill-green'}">${emptyComposites.length}</span>
                  </div>
                  <div class="audit-card-sub">${CB.esc(CB.t('prog.emptyCompositesSub'))}</div>
                  ${emptyComposites.length ? `<div class="audit-list">${emptyComposites.map((ec) => `
                    <div class="audit-row clickable" data-inspect="${CB.esc(ec.id)}">
                      <span class="mono" style="color:var(--ink-1);">${CB.esc(ec.id)}</span>
                      <span class="pill pill-amber">${CB.esc(ec.kind)}</span>
                    </div>
                  `).join('')}</div>` : `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.okEmpty'))}</div>`}
                </div>
              ` : ''}

              ${showCard('warning', evOutliers.length) ? `
                <div class="audit-card">
                  <div class="audit-card-head">
                    <span class="surface-title" style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:var(--amber)"></span>${CB.esc(CB.t('prog.evOutliers'))}</span>
                    <span class="pill ${evOutliers.length ? 'pill-amber' : 'pill-green'}">${evOutliers.length}</span>
                  </div>
                  <div class="audit-card-sub">${CB.esc(CB.t('prog.evOutliersSub'))}</div>
                  ${evOutliers.length ? `<div class="audit-list">${evOutliers.map((m) => `
                    <div class="audit-row clickable" data-inspect="${CB.esc(m.id)}">
                      <div style="min-width:0;">
                        <div class="mono" style="color:var(--ink-1);">${CB.esc(m.id)}</div>
                        <div class="mono" style="font-size:10px;color:var(--ink-3);">EV ${m.expectedBuyValueFormatted ? CB.esc(m.expectedBuyValueFormatted) : CB.fmtAmount(m.expectedBuyValue, m.currency || 'vault')} / ${m.priceFormatted ? CB.esc(m.priceFormatted) : CB.fmtAmount(m.price, m.currency || 'vault')}</div>
                      </div>
                      <span class="pill ${m.classification === 'HIGH_EV' ? 'pill-red' : 'pill-amber'}">${(m.evToPriceRatio * 100).toFixed(0)}%</span>
                    </div>
                  `).join('')}</div>` : `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.okEv'))}</div>`}
                </div>
              ` : ''}

              ${showCard('warning', overpricedPkgs.length) ? `
                <div class="audit-card">
                  <div class="audit-card-head">
                    <span class="surface-title" style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:var(--amber)"></span>${CB.esc(CB.t('prog.overpriced'))}</span>
                    <span class="pill ${overpricedPkgs.length ? 'pill-red' : 'pill-green'}">${overpricedPkgs.length}</span>
                  </div>
                  <div class="audit-card-sub">${CB.esc(CB.t('prog.overpricedSub'))}</div>
                  ${overpricedPkgs.length ? `<div class="audit-list">${overpricedPkgs.map((p) => `
                    <div class="audit-row clickable" data-inspect="${CB.esc(p.id)}">
                      <div style="min-width:0;">
                        <div class="mono" style="color:var(--ink-1);">${CB.esc(p.id)}</div>
                        <div class="mono" style="font-size:10px;color:var(--ink-3);">${p.priceFormatted ? CB.esc(p.priceFormatted) : CB.fmtAmount(p.price, p.currency || 'vault')} &gt; ${p.standaloneSumFormatted ? CB.esc(p.standaloneSumFormatted) : CB.fmtAmount(p.standaloneSum, p.currency || 'vault')}</div>
                      </div>
                      <span class="pill pill-red">+${p.markupPercent.toFixed(1)}%</span>
                    </div>
                  `).join('')}</div>` : `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.okPkg'))}</div>`}
                </div>
              ` : ''}

              ${showCard('info', unobtainable.length) ? `
                <div class="audit-card">
                  <div class="audit-card-head">
                    <span class="surface-title" style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:var(--cyan)"></span>${CB.esc(CB.t('prog.unobtainable'))}</span>
                    <span class="pill ${unobtainable.length ? 'pill-amber' : 'pill-green'}">${unobtainable.length}</span>
                  </div>
                  <div class="audit-card-sub">${CB.esc(CB.t('prog.unobtainableSub'))}</div>
                  ${unobtainable.length ? `<div class="audit-list">${unobtainable.map((u) => `
                    <div class="audit-row clickable" data-inspect="${CB.esc(u.id)}">
                      <span class="mono" style="color:var(--ink-1);">${CB.esc(u.id)}</span>
                      <span class="pill">${CB.esc(u.kind)}</span>
                    </div>
                  `).join('')}</div>` : `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.okUnobt'))}</div>`}
                </div>
              ` : ''}

              ${showCard('info', uncovered.length) ? `
                <div class="audit-card">
                  <div class="audit-card-head">
                    <span class="surface-title" style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:var(--cyan)"></span>${CB.esc(CB.t('prog.uncovered'))}</span>
                    <span class="pill ${uncovered.length ? 'pill-cyan' : 'pill-green'}">${uncovered.length}</span>
                  </div>
                  <div class="audit-card-sub">${CB.esc(CB.t('prog.uncoveredSub'))}</div>
                  ${uncovered.length ? `<div class="audit-list"><div class="chip-wrap">${uncovered.map((t) => `<span class="pill mono">${CB.esc(t)}</span>`).join('')}</div></div>` : `<div class="audit-ok">✓ ${CB.esc(CB.t('prog.okUncovered'))}</div>`}
                </div>
              ` : ''}
            </div>`}
          </div>
        `;
      })() : ''}
    `;
  };
})();
