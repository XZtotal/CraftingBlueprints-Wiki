(function () {
  'use strict';

  const CB = (window.CB = window.CB || {});
  const VALID_TABS = new Set(['overview', 'catalog', 'families', 'price-map', 'analytics', 'bundles', 'loot', 'progression']);

  function parseHashState() {
    const raw = (window.location.hash || '').replace(/^#\/?/, '');
    const qIdx = raw.indexOf('?');
    const tabPart = (qIdx >= 0 ? raw.slice(0, qIdx) : raw).trim().toLowerCase();
    const tab = VALID_TABS.has(tabPart) ? tabPart : 'overview';
    let bp = null;
    if (qIdx >= 0) {
      try {
        const params = new URLSearchParams(raw.slice(qIdx + 1));
        const val = params.get('bp');
        if (val && val.trim()) bp = val.trim();
      } catch (_) {}
    } else if (window.location.search) {
      try {
        const params = new URLSearchParams(window.location.search);
        const val = params.get('bp');
        if (val && val.trim()) bp = val.trim();
      } catch (_) {}
    }
    return { tab, bp };
  }

  function buildHash(tab, bpId) {
    const safeTab = VALID_TABS.has(tab) ? tab : 'overview';
    return bpId ? `#/${safeTab}?bp=${encodeURIComponent(bpId)}` : `#/${safeTab}`;
  }

  function resolveBpId(rawId) {
    if (!rawId) return null;
    const hit = CB.state.bpMap.get(rawId) || CB.state.bpMap.get(String(rawId).toLowerCase());
    return hit ? hit.id : null;
  }

  function resolvePrereqBpId(rawKey) {
    const direct = resolveBpId(rawKey);
    if (direct) return direct;
    if (!CB.state.data) return null;
    const lower = String(rawKey || '').trim().toLowerCase();
    const stripped = lower.replace(/^(enchantment:|potion:)/, '');
    const byTarget = CB.state.data.blueprints.find(
      (b) => b.kind === 'SINGLE' && b.permanent && b.target && (b.target.toLowerCase() === lower || b.target.toLowerCase() === stripped)
    ) || CB.state.data.blueprints.find(
      (b) => b.kind === 'SINGLE' && b.target && (b.target.toLowerCase() === lower || b.target.toLowerCase() === stripped)
    );
    return byTarget ? byTarget.id : null;
  }

  function resolveAllowedTab(tab) {
    const allowed = CB.enabledTabs();
    if (VALID_TABS.has(tab) && allowed.includes(tab)) return tab;
    return allowed[0] || 'catalog';
  }

  CB.navigate = function (tab) {
    tab = resolveAllowedTab(tab);
    CB.state.tab = tab;
    CB.state.inspectedId = null;
    const h = buildHash(tab, null);
    if (window.location.hash !== h) window.location.hash = h;
    try { window.scrollTo(0, 0); } catch (_) {}
    CB.render();
    CB.renderInspector();
  };

  CB.openInspector = function (id) {
    const resolved = resolveBpId(id);
    if (!resolved) return;
    CB.state.inspectedId = resolved;
    const targetHash = buildHash(CB.state.tab, resolved);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    CB.renderInspector();
  };

  CB.closeInspector = function () {
    if (!CB.state.inspectedId) return;
    CB.state.inspectedId = null;
    const targetHash = buildHash(CB.state.tab, null);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    CB.renderInspector();
  };

  function renderTopBar() {
    const data = CB.state.data;
    const c = data ? data.meta.counts : null;
    const findings = data && data.audit ? data.audit.totalFindings : 0;
    const title = (data && data.meta.siteTitle) || 'CraftingBlueprints';
    const vis = (data && data.meta.visibility) || 'full';

    const allowed = new Set(CB.enabledTabs());
    const allTabs = [
      ['overview', CB.t('nav.overview'), null],
      ['catalog', CB.t('nav.catalog'), c ? c.total : null],
      ['families', CB.t('nav.families'), c ? c.targetFamilies : null],
      ['price-map', CB.t('nav.priceMap'), null],
      ['analytics', CB.t('nav.analytics'), null],
      ['bundles', CB.t('nav.bundles'), c ? (c.packages + c.mysteries) : null],
      ['loot', CB.t('nav.loot'), c ? c.lootTables : null],
      ['progression', vis === 'public' ? CB.t('nav.progressionPublic') : CB.t('nav.progression'), findings > 0 ? findings : null]
    ];
    const tabs = allTabs.filter(([id]) => allowed.has(id));
    const homeTab = CB.enabledTabs()[0] || 'catalog';

    return `
      <header class="topbar">
        <div class="brand" data-nav="${homeTab}">
          <div class="brand-logo-wrap">
            <img class="brand-logo" src="./assets/logo.png" alt="CraftingBlueprints" />
          </div>
          <span class="brand-title" title="${CB.esc(title)}">${CB.esc(title)}</span>
        </div>

        <nav class="nav-tabs">
          ${tabs.map(([id, label, count]) => `
            <button class="nav-tab${CB.state.tab === id ? ' active' : ''}" data-nav="${id}">
              <span>${CB.esc(label)}</span>
              ${count ? `<span class="nav-tab-count">${count}</span>` : ''}
            </button>
          `).join('')}
        </nav>

        <div class="topbar-right">
          <button class="search-trigger" id="open-palette-btn">
            <span>${CB.esc(CB.t('top.search'))}</span>
            <span class="kbd">Ctrl K</span>
          </button>
          <div class="segmented">
            <button class="seg-btn${CB.state.locale === 'es' ? ' active' : ''}" data-locale="es">ES</button>
            <button class="seg-btn${CB.state.locale === 'en' ? ' active' : ''}" data-locale="en">EN</button>
          </div>
          ${vis === 'full' ? `<span class="pill pill-cyan">FULL</span>` : ''}
        </div>
      </header>
    `;
  }

  function renderFooter() {
    const data = CB.state.data;
    const version = (data && data.meta && data.meta.pluginVersion) ? `v${data.meta.pluginVersion}` : '';
    return `
      <footer class="site-footer">
        <div class="site-footer-left">
          <img class="site-footer-logo" src="./assets/logo.png" alt="CraftingBlueprints" />
          <span>${CB.esc(CB.t('footer.catalogOf'))}</span>
          ${version ? `<span class="mono site-footer-ver">${CB.esc(version)}</span>` : ''}
        </div>
        <div class="site-footer-right">
          <a class="site-footer-link" href="https://xztotal.github.io/CraftingBlueprints-Wiki/" target="_blank" rel="noopener noreferrer">
            <span>${CB.esc(CB.t('footer.wiki'))}</span>
            <span class="site-footer-ext" aria-hidden="true">↗</span>
          </a>
          <span class="site-footer-sep">·</span>
          <span class="site-footer-credit">${CB.esc(CB.t('footer.createdBy'))} <a class="site-footer-link" href="https://github.com/XZtotal" target="_blank" rel="noopener noreferrer">XZtotal</a></span>
        </div>
      </footer>
    `;
  }

  // ---------------- Resizable Blueprint Inspector Drawer (1x / 2x / 3x / 4x) ----------------
  CB.renderInspector = function () {
    let host = document.getElementById('cb-drawer-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'cb-drawer-host';
      document.body.appendChild(host);
    }

    const id = CB.state.inspectedId;
    const bp = id ? CB.state.bpMap.get(id) : null;
    if (!bp) {
      host.innerHTML = '';
      return;
    }

    const isFull = CB.state.data.meta.visibility !== 'public';
    const showPrices = CB.isSectionEnabled('prices');
    const showGroups = CB.isSectionEnabled('groups');
    const showLoot = CB.isSectionEnabled('loot');
    const showCommands = CB.isSectionEnabled('commands');
    const zoom = CB.state.inspectorZoom; // 1=128, 2=256, 3=384, 4=512
    const mapPx = 128 * zoom;
    const targetFam = bp.target
      ? CB.state.data.targetFamilies.find((f) => f.target === bp.familyKey || f.target === bp.target)
      : null;
    const isEnchantBp = bp.blueprintType === 'ENCHANT' || bp.blueprintType === 'ENCHANT_TABLE' || bp.maxLevel != null;

    host.innerHTML = `
      <div class="drawer-backdrop" id="drawer-backdrop">
        <aside class="drawer-panel" id="drawer-panel" style="width:${CB.state.drawerWidth}px;" role="dialog" aria-label="Blueprint Inspector">
          <div class="drawer-resize-handle" id="drawer-resize-handle" title="${CB.esc(CB.t('insp.dragHint'))}"></div>
          <div class="drawer-accent-bar" style="background:${CB.safeColor(bp.rarityColor)};"></div>

          <div class="drawer-head">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
              <div class="segmented" style="flex-shrink:0;">
                <button class="seg-btn" id="drawer-back-btn" title="${CB.esc(CB.t('insp.back'))}">←</button>
                <button class="seg-btn" id="drawer-fwd-btn" title="${CB.esc(CB.t('insp.forward'))}">→</button>
              </div>
              <div style="min-width:0;">
                <div style="font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.renderMini(bp.displayNameRaw)}</div>
                <div class="mono" style="font-size:11px;color:var(--ink-3);margin-top:2px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="dot" style="background:${CB.safeColor(bp.rarityColor)}"></span>
                  <span>${CB.esc(bp.rarityLabel)}</span>·<span>${CB.esc(bp.id)}</span>·<span>${CB.esc(bp.domainLabel)}</span>
                </div>
              </div>
            </div>
            <button class="icon-close-btn" id="drawer-close-btn" aria-label="${CB.esc(CB.t('common.close'))}" title="${CB.esc(CB.t('common.close'))}">&times;</button>
          </div>

          <div class="drawer-body">
            <!-- Map Artwork Stage with 1x / 2x / 3x / 4x + Grid -->
            <section class="inspector-section">
              <div class="inspector-section-head">
                <span class="inspector-heading">${CB.esc(CB.t('insp.render'))} · ${mapPx}px</span>
                <div style="display:flex;gap:6px;align-items:center;">
                  <div class="segmented">
                    ${[1, 2, 3, 4].map((z) => `<button class="seg-btn${zoom === z ? ' active' : ''}" data-insp-zoom="${z}">${z}x</button>`).join('')}
                  </div>
                  <button class="btn btn-sm${CB.state.inspectorGrid ? ' active' : ''}" id="insp-grid-btn">${CB.esc(CB.t('insp.grid'))}</button>
                </div>
              </div>
              <div class="inspector-map-stage">
                ${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, mapPx, { glow: bp.mapMeta.glowing, rarityColor: bp.rarityColor, grid: CB.state.inspectorGrid })}
              </div>
              <div class="kv-grid">
                <div class="kv-item">
                  <span class="kv-label">${CB.state.locale === 'es' ? 'Objetivo' : 'Target'}</span>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="kv-val mono" style="font-size:11.5px;">${CB.esc(bp.targetLabel || bp.target || '—')}</span>
                    ${bp.target && bp.targetLabel && bp.targetLabel.toLowerCase() !== bp.target.toLowerCase() ? `<span class="mono" style="font-size:10px;color:var(--ink-3);">${CB.esc(bp.target)}</span>` : ''}
                    ${bp.kind === 'SINGLE' && bp.targetRestricted === false && CB.state.data.meta.restrictionRuleCount > 0 ? `<span class="pill pill-green" style="font-size:9.5px;">${CB.esc(CB.t('catalog.targetUnrestricted'))}</span>` : ''}
                  </div>
                </div>
                <div class="kv-item"><span class="kv-label">${CB.esc(CB.t('common.modality'))}</span><span class="kv-val mono" style="font-size:11.5px;">${CB.esc(CB.fmtModality(bp))} (${CB.esc(bp.blueprintType)})</span></div>
                ${isEnchantBp ? `
                  <div class="kv-item">
                    <span class="kv-label">${CB.esc(CB.t('common.maxLevel'))}</span>
                    <div style="display:flex;align-items:center;gap:6px;">
                      ${bp.maxLevel != null
                        ? `<span class="pill pill-cyan">${CB.esc(CB.fmtLevelCap(bp.maxLevel))}</span><span class="mono" style="font-size:10.5px;color:var(--ink-3);">(${bp.maxLevel})</span>`
                        : `<span class="pill pill-green">${CB.esc(CB.t('common.unlimited'))}</span>`}
                    </div>
                  </div>
                ` : ''}
                ${bp.station && bp.station !== 'ANY' ? `
                  <div class="kv-item">
                    <span class="kv-label">${CB.esc(CB.t('common.station'))}</span>
                    <span class="kv-val mono" style="font-size:11.5px;">${CB.esc(CB.fmtStation(bp.station))}</span>
                  </div>
                ` : ''}
                <div class="kv-item"><span class="kv-label">${CB.state.locale === 'es' ? 'Tema / Marco' : 'Theme / Frame'}</span><span class="kv-val mono" style="font-size:11.5px;">${CB.esc(bp.mapMeta.theme)} / ${CB.esc(bp.mapMeta.frame)}</span></div>
              </div>
              ${isFull && bp.fileSource ? `<div class="source-path-bar"><span style="color:var(--ink-4);flex-shrink:0;">YAML</span><span>${CB.esc(bp.fileSource)}</span></div>` : ''}
            </section>

            ${targetFam && targetFam.blueprintIds.length > 1 ? `
              <!-- Variant / Progression Tier Switcher (directly below Map & YAML) -->
              <section class="inspector-section">
                <div class="inspector-section-head">
                  <span class="inspector-heading">${CB.esc(targetFam.label)}</span>
                  <span class="mono" style="font-size:10.5px;color:var(--ink-3);">${targetFam.count} ${CB.state.locale === 'es' ? 'niveles' : 'tiers'}</span>
                </div>
                <div class="chip-wrap">
                  ${targetFam.blueprintIds.map((sibId) => {
                    const s = CB.state.bpMap.get(sibId);
                    if (!s) return '';
                    return `<button class="chip${sibId === bp.id ? ' active' : ''}" data-inspect="${CB.esc(sibId)}">
                      ${s.maxLevel != null ? `<span class="mono" style="color:var(--cyan);font-weight:600;">${CB.esc(CB.fmtLevelCap(s.maxLevel))}</span>` : ''}
                      <span class="mono">${CB.esc(CB.fmtModality(s))}</span>
                      ${showPrices ? `<span class="mono" style="color:var(--green);">${CB.fmtBpBuy(s)}</span>` : ''}
                    </button>`;
                  }).join('')}
                </div>
              </section>
            ` : ''}

            ${showPrices ? `
            <!-- Economy & Positioning -->
            <section class="inspector-section">
              <div class="inspector-section-head">
                <span class="inspector-heading">${CB.esc(CB.t('insp.economy'))}</span>
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  ${(() => {
                    const isBuy = bp.buyable != null ? bp.buyable : bp.price > 0;
                    const isSell = bp.sellable != null ? bp.sellable : bp.sellPrice > 0;
                    const buyPill = isBuy
                      ? `<span class="pill pill-green">${CB.esc(CB.t('insp.buyable'))}</span>`
                      : `<span class="pill" style="color:var(--ink-3);">${CB.esc(CB.t('insp.notBuyable'))}</span>`;
                    const sellPill = isSell
                      ? `<span class="pill pill-amber">${CB.esc(CB.t('insp.sellable'))}</span>`
                      : `<span class="pill" style="color:var(--ink-3);">${CB.esc(CB.t('insp.notSellable'))}</span>`;
                    return buyPill + sellPill;
                  })()}
                </div>
              </div>
              <div class="kv-grid kv-grid-compact">
                <div class="kv-item"><span class="kv-label">${CB.esc(CB.t('common.price'))}</span><span class="kv-val mono" style="color:${(bp.buyable === false) ? 'var(--ink-3)' : 'var(--green)'};">${(bp.buyable === true && !CB.bpHasCost(bp)) ? CB.esc(CB.t('insp.freeClaim')) : CB.fmtBpBuy(bp)}</span></div>
                <div class="kv-item"><span class="kv-label">${CB.esc(CB.t('common.sell'))}</span><span class="kv-val mono" style="color:${(bp.sellable === false) ? 'var(--ink-3)' : 'var(--amber)'};">${CB.fmtBpSell(bp)}</span></div>
                <div class="kv-item"><span class="kv-label">${CB.esc(CB.t('insp.sellBuy'))}</span><span class="kv-val mono">${bp.sellRatio > 0 ? CB.fmtPct(bp.sellRatio, 1) : '—'}</span></div>
                ${bp.costPerUse > 0 ? `<div class="kv-item"><span class="kv-label">${CB.state.locale === 'es' ? 'Coste/Uso' : 'Cost/Use'}</span><span class="kv-val mono">${CB.fmtAmount(bp.costPerUse, bp.buyCurrency || 'vault')}</span></div>` : ''}
                ${bp.packageStats ? `<div class="kv-item"><span class="kv-label">${CB.state.locale === 'es' ? 'Ahorro Pack' : 'Bundle Savings'}</span><span class="kv-val mono" style="color:${bp.packageStats.mixedCurrencies ? 'var(--ink-3)' : (bp.packageStats.savingsPercent >= 0 ? 'var(--green)' : 'var(--red)')};">${bp.packageStats.mixedCurrencies ? (CB.state.locale === 'es' ? 'Mixta' : 'Mixed') : bp.packageStats.savingsPercent.toFixed(1) + '%'}</span></div>` : ''}
                ${bp.mysteryStats ? `<div class="kv-item"><span class="kv-label">${CB.state.locale === 'es' ? 'Valor Esperado' : 'Expected Value'}</span><span class="kv-val mono" style="color:var(--cyan);">${bp.mysteryStats.mixedCurrencies ? (CB.state.locale === 'es' ? 'Pool multimoneda' : 'Multi-currency') : `${CB.fmtAmount(bp.mysteryStats.expectedBuyValue, bp.buyCurrency || 'vault')} (${(bp.mysteryStats.evToPriceRatio * 100).toFixed(0)}%)`}</span></div>` : ''}
              </div>
              ${bp.economyPolicy ? (() => {
                const ep = bp.economyPolicy;
                const chips = [];
                if (ep.buyCurrency && ep.buyCurrency.toLowerCase() !== 'vault') chips.push(`<span class="pill pill-cyan">${CB.state.locale === 'es' ? 'Moneda compra:' : 'Buy currency:'} ${CB.esc(ep.buyCurrency)}</span>`);
                if (ep.sellCurrency && ep.sellCurrency.toLowerCase() !== 'vault') chips.push(`<span class="pill pill-amber">${CB.state.locale === 'es' ? 'Moneda venta:' : 'Sell currency:'} ${CB.esc(ep.sellCurrency)}</span>`);
                if ((ep.extraCosts || []).length) {
                  const costsLabel = ep.extraCosts.map((c) => c.formatted || CB.fmtAmountPlain(c.amount, c.currency)).join(' + ');
                  chips.push(`<span class="pill pill-purple">+ ${CB.esc(costsLabel)}</span>`);
                }
                if (ep.maxPurchases > 0) {
                  const periodSuffix = ep.limitPeriodMs > 0 ? ` / ${CB.fmtDuration(ep.limitPeriodMs)}` : '';
                  chips.push(`<span class="pill pill-amber">${CB.state.locale === 'es' ? 'Límite:' : 'Limit:'} ${ep.maxPurchases}${CB.esc(periodSuffix)}</span>`);
                }
                if (ep.cooldownMs > 0) chips.push(`<span class="pill pill-amber">Cooldown: ${CB.esc(CB.fmtDuration(ep.cooldownMs))}</span>`);
                if (ep.limitGroup) chips.push(`<span class="pill">${CB.state.locale === 'es' ? 'Grupo cuota:' : 'Quota group:'} ${CB.esc(ep.limitGroup)}</span>`);
                if (ep.limitOverridesCount > 0) chips.push(`<span class="pill">${ep.limitOverridesCount} ${CB.state.locale === 'es' ? 'override(s) límite' : 'limit override(s)'}</span>`);
                if (ep.buyMode) chips.push(`<span class="pill">${CB.esc(ep.buyMode)}</span>`);
                if (ep.hidden === true) chips.push(`<span class="pill pill-amber">${CB.esc(CB.t('insp.hiddenBuy'))}</span>`);
                if (ep.allowAsItem === false) chips.push(`<span class="pill pill-amber">${CB.state.locale === 'es' ? 'Sin --item' : 'No --item'}</span>`);
                if (ep.allowIfOwned === true) chips.push(`<span class="pill">${CB.state.locale === 'es' ? 'Recompra física' : 'Repeat physical buy'}</span>`);
                if (ep.bindOwner === true) chips.push(`<span class="pill pill-cyan">${CB.state.locale === 'es' ? 'Vincula dueño' : 'Binds owner'}</span>`);
                if ((ep.buyWorlds || []).length) chips.push(`<span class="pill">${CB.state.locale === 'es' ? 'Mundos compra:' : 'Buy worlds:'} ${CB.esc(ep.buyWorlds.join(', '))}</span>`);
                if ((ep.sellWorlds || []).length) chips.push(`<span class="pill">${CB.state.locale === 'es' ? 'Mundos venta:' : 'Sell worlds:'} ${CB.esc(ep.sellWorlds.join(', '))}</span>`);
                if (ep.availableFrom || ep.availableUntil) chips.push(`<span class="pill pill-purple">${CB.esc(ep.availableFrom || '…')} → ${CB.esc(ep.availableUntil || '…')}</span>`);
                if (ep.discountsCount > 0) chips.push(`<span class="pill pill-green">${ep.discountsCount} ${CB.state.locale === 'es' ? 'descuento(s)' : 'discount(s)'}</span>`);
                if (ep.bonusesCount > 0) chips.push(`<span class="pill pill-amber">${ep.bonusesCount} ${CB.state.locale === 'es' ? 'bono(s) venta' : 'sell bonus(es)'}</span>`);
                if (ep.mysteryFallbackOnly === true) chips.push(`<span class="pill">${CB.state.locale === 'es' ? 'Solo reembolso Mystery' : 'Mystery fallback only'}</span>`);
                return chips.length ? `<div class="chip-wrap" style="margin-top:6px;">${chips.join('')}</div>` : '';
              })() : ''}

              ${(showGroups && (bp.unlockedByGroups || []).length) ? `
                <div>
                  <div class="filter-heading" style="margin-bottom:6px;">${CB.esc(CB.t('insp.groups'))}</div>
                  <div class="chip-wrap">
                    ${bp.unlockedByGroups.map((g) => `
                      <button class="chip" data-jump-group="${CB.esc(g.id)}" style="border-color:rgba(192,132,252,0.35);background:rgba(192,132,252,0.1);color:var(--purple);">
                        <span>${CB.esc(g.name)}</span>
                        <span class="mono" style="font-size:10px;opacity:0.75;">${CB.esc(g.via)}</span>
                      </button>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            </section>
            ` : (showGroups && (bp.unlockedByGroups || []).length ? `
            <section class="inspector-section">
              <div class="filter-heading" style="margin-bottom:6px;">${CB.esc(CB.t('insp.groups'))}</div>
              <div class="chip-wrap">
                ${bp.unlockedByGroups.map((g) => `
                  <button class="chip" data-jump-group="${CB.esc(g.id)}" style="border-color:rgba(192,132,252,0.35);background:rgba(192,132,252,0.1);color:var(--purple);">
                    <span>${CB.esc(g.name)}</span>
                    <span class="mono" style="font-size:10px;opacity:0.75;">${CB.esc(g.via)}</span>
                  </button>
                `).join('')}
              </div>
            </section>
            ` : '')}

            <!-- Minecraft Lore Preview -->
            <section class="inspector-section">
              <div class="inspector-section-head">
                <span class="inspector-heading">${CB.esc(CB.t('insp.lore'))}</span>
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  ${bp.requireSneak ? '<span class="pill pill-amber">SNEAK</span>' : ''}
                  ${bp.ownershipOverride === true ? `<span class="pill pill-cyan">${CB.esc(CB.t('insp.ownershipOn'))}</span>` : (bp.ownershipOverride === false ? `<span class="pill pill-green">${CB.esc(CB.t('insp.ownershipOff'))}</span>` : '')}
                </div>
              </div>
              <div class="mc-tooltip">
                <div style="font-size:13px;margin-bottom:5px;">${CB.renderMini(bp.displayNameRaw)}</div>
                ${bp.loreRaw.map((l) => `<div style="min-height:10px;">${l.trim() ? CB.renderMini(l) : ''}</div>`).join('')}
              </div>
              ${bp.obtainHintRaw ? `<div style="font-size:12px;color:var(--ink-2);padding:8px 10px;background:var(--bg);border:1px solid var(--line-hair);border-radius:5px;"><span style="color:var(--ink-3);margin-right:6px;">Hint:</span>${CB.renderMini(bp.obtainHintRaw)}</div>` : ''}
            </section>

            ${bp.packageEntries.length ? `
              <section class="inspector-section">
                <span class="inspector-heading">${CB.state.locale === 'es' ? 'Contenido del Pack' : 'Package Contents'} (${bp.packageEntries.length})</span>
                <div style="display:flex;flex-direction:column;gap:4px;">
                  ${bp.packageEntries.map((e) => {
                    const entryId = e.resolvedId || e.target;
                    return `
                      <div class="palette-row" style="padding:6px 9px;border:1px solid var(--line-hair);border-radius:4px;" ${e.resolvedId ? `data-inspect="${CB.esc(e.resolvedId)}"` : ''}>
                        <div style="min-width:0;display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;">
                          <span style="font-size:12px;color:var(--ink-1);">${CB.esc(e.displayNamePlain)}</span>
                          ${e.maxLevel != null ? `<span class="pill pill-cyan" style="font-size:9.5px;">${CB.esc(CB.fmtLevelCap(e.maxLevel))}</span>` : ''}
                          ${e.station && e.station !== 'ANY' ? `<span class="pill" style="font-size:9.5px;">${CB.esc(CB.fmtStation(e.station))}</span>` : ''}
                          ${entryId ? `<span class="mono" style="font-size:10.5px;color:var(--ink-3);">${CB.esc(entryId)}</span>` : ''}
                        </div>
                        <span class="mono" style="font-size:11px;color:var(--ink-3);flex-shrink:0;">${CB.esc(e.modality)} · ${e.priceFormatted ? CB.esc(e.priceFormatted) : CB.fmtAmount(e.price, e.buyCurrency || bp.buyCurrency || 'vault')}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </section>
            ` : ''}

            ${bp.mysteryEntries.length ? `
              <section class="inspector-section">
                <div class="inspector-section-head">
                  <span class="inspector-heading">Mystery Pool (${bp.mysteryEntries.length})</span>
                  <span class="pill pill-purple">${CB.esc(bp.duplicatePolicy || 'ALLOW')}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:4px;">
                  ${bp.mysteryEntries.map((e) => `
                    <div class="palette-row" style="padding:6px 9px;border:1px solid var(--line-hair);border-radius:4px;" ${e.resolvedId ? `data-inspect="${CB.esc(e.resolvedId)}"` : ''}>
                      <div style="display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;">
                        <span style="font-size:12px;">${CB.esc(e.displayNamePlain)}</span>
                        ${e.maxLevel != null ? `<span class="pill pill-cyan" style="font-size:9.5px;">${CB.esc(CB.fmtLevelCap(e.maxLevel))}</span>` : ''}
                        ${e.station && e.station !== 'ANY' ? `<span class="pill" style="font-size:9.5px;">${CB.esc(CB.fmtStation(e.station))}</span>` : ''}
                      </div>
                      <span class="mono" style="font-size:11px;color:var(--cyan);">${CB.fmtPct(e.probability, 2)} · <span style="color:var(--ink-3);">${e.priceFormatted ? CB.esc(e.priceFormatted) : CB.fmtAmount(e.price, e.buyCurrency || bp.buyCurrency || 'vault')}</span></span>
                    </div>
                  `).join('')}
                </div>
              </section>
            ` : ''}

            ${((bp.requirements.allPermanentBlueprints || []).length || (bp.requirements.anyPermanentBlueprint || []).length || (bp.requirements.allPermissions || []).length || (bp.requirements.anyPermission || []).length || (bp.requirements.allGroups || []).length || (bp.requirements.anyGroup || []).length || bp.requirements.minLevel > 0 || bp.requirements.minUnlockedCount > 0 || bp.requirements.minBalance > 0 || (bp.requirements.papiConditions || []).length) ? `
              <section class="inspector-section">
                <span class="inspector-heading">${CB.esc(CB.t('insp.prereqs'))}</span>
                ${(bp.requirements.allPermissions || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">All Permissions: ${(bp.requirements.allPermissions).map((p) => `<span class="pill pill-amber">${CB.esc(p)}</span>`).join(' ')}</div>` : ''}
                ${(bp.requirements.anyPermission || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">Any Permission: ${(bp.requirements.anyPermission).map((p) => `<span class="pill pill-amber">${CB.esc(p)}</span>`).join(' ')}</div>` : ''}
                ${(bp.requirements.allGroups || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">All Groups: ${(bp.requirements.allGroups).map((g) => `<span class="pill">${CB.esc(g)}</span>`).join(' ')}</div>` : ''}
                ${(bp.requirements.anyGroup || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">Any Group: ${(bp.requirements.anyGroup).map((g) => `<span class="pill">${CB.esc(g)}</span>`).join(' ')}</div>` : ''}
                ${bp.requirements.minLevel > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Nivel XP mín.:' : 'Min XP Level:'} <span class="pill">${bp.requirements.minLevel}+</span></div>` : ''}
                ${bp.requirements.minUnlockedCount > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Planos desbloqueados mín.:' : 'Min Unlocked:'} <span class="pill">${bp.requirements.minUnlockedCount}+</span></div>` : ''}
                ${bp.requirements.minBalance > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Saldo mín.:' : 'Min Balance:'} <span class="pill pill-green">${CB.fmtCurrency(bp.requirements.minBalance)}</span></div>` : ''}
                ${(bp.requirements.papiConditions || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Condiciones:' : 'Conditions:'} ${(bp.requirements.papiConditions).map((c) => `<span class="pill">${CB.esc(c)}</span>`).join(' ')}</div>` : ''}
                ${(bp.requirements.allPermanentBlueprints || []).length ? `
                  <div class="chip-wrap">
                    ${bp.requirements.allPermanentBlueprints.map((req) => {
                      const targetBpId = resolvePrereqBpId(req);
                      return `<button class="chip" ${targetBpId ? `data-inspect="${CB.esc(targetBpId)}"` : 'disabled'}>${CB.esc(req)}${targetBpId ? ' →' : ''}</button>`;
                    }).join('')}
                  </div>
                ` : ''}
                ${(bp.requirements.anyPermanentBlueprint || []).length ? `
                  <div class="chip-wrap">
                    ${bp.requirements.anyPermanentBlueprint.map((req) => {
                      const targetBpId = resolvePrereqBpId(req);
                      return `<button class="chip" ${targetBpId ? `data-inspect="${CB.esc(targetBpId)}"` : 'disabled'}>Any: ${CB.esc(req)}${targetBpId ? ' →' : ''}</button>`;
                    }).join('')}
                  </div>
                ` : ''}
              </section>
            ` : ''}

            ${(bp.buyRequirements && ((bp.buyRequirements.allPermanentBlueprints || []).length || (bp.buyRequirements.anyPermanentBlueprint || []).length || (bp.buyRequirements.allPermissions || []).length || (bp.buyRequirements.anyPermission || []).length || (bp.buyRequirements.allGroups || []).length || (bp.buyRequirements.anyGroup || []).length || bp.buyRequirements.minLevel > 0 || bp.buyRequirements.minUnlockedCount > 0 || bp.buyRequirements.minBalance > 0 || (bp.buyRequirements.papiConditions || []).length)) ? `
              <section class="inspector-section">
                <span class="inspector-heading">${CB.esc(CB.t('insp.buyPrereqs'))}</span>
                ${(bp.buyRequirements.allPermissions || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">All Permissions: ${(bp.buyRequirements.allPermissions).map((p) => `<span class="pill pill-amber">${CB.esc(p)}</span>`).join(' ')}</div>` : ''}
                ${(bp.buyRequirements.anyPermission || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">Any Permission: ${(bp.buyRequirements.anyPermission).map((p) => `<span class="pill pill-amber">${CB.esc(p)}</span>`).join(' ')}</div>` : ''}
                ${(bp.buyRequirements.allGroups || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">All Groups: ${(bp.buyRequirements.allGroups).map((g) => `<span class="pill">${CB.esc(g)}</span>`).join(' ')}</div>` : ''}
                ${(bp.buyRequirements.anyGroup || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">Any Group: ${(bp.buyRequirements.anyGroup).map((g) => `<span class="pill">${CB.esc(g)}</span>`).join(' ')}</div>` : ''}
                ${bp.buyRequirements.minLevel > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Nivel XP mín.:' : 'Min XP Level:'} <span class="pill">${bp.buyRequirements.minLevel}+</span></div>` : ''}
                ${bp.buyRequirements.minUnlockedCount > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Planos desbloqueados mín.:' : 'Min Unlocked:'} <span class="pill">${bp.buyRequirements.minUnlockedCount}+</span></div>` : ''}
                ${bp.buyRequirements.minBalance > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Saldo mín.:' : 'Min Balance:'} <span class="pill pill-green">${CB.fmtCurrency(bp.buyRequirements.minBalance)}</span></div>` : ''}
                ${(bp.buyRequirements.papiConditions || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Condiciones:' : 'Conditions:'} ${(bp.buyRequirements.papiConditions).map((c) => `<span class="pill">${CB.esc(c)}</span>`).join(' ')}</div>` : ''}
                ${(bp.buyRequirements.allPermanentBlueprints || []).length ? `
                  <div class="chip-wrap">
                    ${bp.buyRequirements.allPermanentBlueprints.map((req) => {
                      const targetBpId = resolvePrereqBpId(req);
                      return `<button class="chip" ${targetBpId ? `data-inspect="${CB.esc(targetBpId)}"` : 'disabled'}>${CB.esc(req)}${targetBpId ? ' →' : ''}</button>`;
                    }).join('')}
                  </div>
                ` : ''}
                ${(bp.buyRequirements.anyPermanentBlueprint || []).length ? `
                  <div class="chip-wrap">
                    ${bp.buyRequirements.anyPermanentBlueprint.map((req) => {
                      const targetBpId = resolvePrereqBpId(req);
                      return `<button class="chip" ${targetBpId ? `data-inspect="${CB.esc(targetBpId)}"` : 'disabled'}>Any: ${CB.esc(req)}${targetBpId ? ' →' : ''}</button>`;
                    }).join('')}
                  </div>
                ` : ''}
              </section>
            ` : ''}

            ${(bp.sellRequirements && ((bp.sellRequirements.allPermanentBlueprints || []).length || (bp.sellRequirements.anyPermanentBlueprint || []).length || (bp.sellRequirements.allPermissions || []).length || (bp.sellRequirements.anyPermission || []).length || (bp.sellRequirements.allGroups || []).length || (bp.sellRequirements.anyGroup || []).length || bp.sellRequirements.minLevel > 0 || bp.sellRequirements.minUnlockedCount > 0 || bp.sellRequirements.minBalance > 0 || (bp.sellRequirements.papiConditions || []).length)) ? `
              <section class="inspector-section">
                <span class="inspector-heading">${CB.esc(CB.t('insp.sellPrereqs'))}</span>
                ${(bp.sellRequirements.allPermissions || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">All Permissions: ${(bp.sellRequirements.allPermissions).map((p) => `<span class="pill pill-amber">${CB.esc(p)}</span>`).join(' ')}</div>` : ''}
                ${(bp.sellRequirements.anyPermission || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">Any Permission: ${(bp.sellRequirements.anyPermission).map((p) => `<span class="pill pill-amber">${CB.esc(p)}</span>`).join(' ')}</div>` : ''}
                ${(bp.sellRequirements.allGroups || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">All Groups: ${(bp.sellRequirements.allGroups).map((g) => `<span class="pill">${CB.esc(g)}</span>`).join(' ')}</div>` : ''}
                ${(bp.sellRequirements.anyGroup || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">Any Group: ${(bp.sellRequirements.anyGroup).map((g) => `<span class="pill">${CB.esc(g)}</span>`).join(' ')}</div>` : ''}
                ${bp.sellRequirements.minLevel > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Nivel XP mín.:' : 'Min XP Level:'} <span class="pill">${bp.sellRequirements.minLevel}+</span></div>` : ''}
                ${bp.sellRequirements.minUnlockedCount > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Planos desbloqueados mín.:' : 'Min Unlocked:'} <span class="pill">${bp.sellRequirements.minUnlockedCount}+</span></div>` : ''}
                ${bp.sellRequirements.minBalance > 0 ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Saldo mín.:' : 'Min Balance:'} <span class="pill pill-green">${CB.fmtCurrency(bp.sellRequirements.minBalance)}</span></div>` : ''}
                ${(bp.sellRequirements.papiConditions || []).length ? `<div class="mono" style="font-size:11.5px;color:var(--ink-2);">${CB.state.locale === 'es' ? 'Condiciones:' : 'Conditions:'} ${(bp.sellRequirements.papiConditions).map((c) => `<span class="pill">${CB.esc(c)}</span>`).join(' ')}</div>` : ''}
                ${(bp.sellRequirements.allPermanentBlueprints || []).length ? `
                  <div class="chip-wrap">
                    ${bp.sellRequirements.allPermanentBlueprints.map((req) => {
                      const targetBpId = resolvePrereqBpId(req);
                      return `<button class="chip" ${targetBpId ? `data-inspect="${CB.esc(targetBpId)}"` : 'disabled'}>${CB.esc(req)}${targetBpId ? ' →' : ''}</button>`;
                    }).join('')}
                  </div>
                ` : ''}
                ${(bp.sellRequirements.anyPermanentBlueprint || []).length ? `
                  <div class="chip-wrap">
                    ${bp.sellRequirements.anyPermanentBlueprint.map((req) => {
                      const targetBpId = resolvePrereqBpId(req);
                      return `<button class="chip" ${targetBpId ? `data-inspect="${CB.esc(targetBpId)}"` : 'disabled'}>Any: ${CB.esc(req)}${targetBpId ? ' →' : ''}</button>`;
                    }).join('')}
                  </div>
                ` : ''}
              </section>
            ` : ''}

            ${(bp.includedInPackages.length || bp.includedInMysteries.length || (showLoot && bp.lootSources.length)) ? `
              <section class="inspector-section">
                <span class="inspector-heading">${CB.esc(CB.t('insp.relations'))}</span>
                ${bp.includedInPackages.length ? `<div class="chip-wrap">${bp.includedInPackages.map((pid) => `<button class="chip" data-inspect="${CB.esc(pid)}">Pack: ${CB.esc(pid)}</button>`).join('')}</div>` : ''}
                ${bp.includedInMysteries.length ? `<div class="chip-wrap">${bp.includedInMysteries.map((m) => `<button class="chip" data-inspect="${CB.esc(m.id)}">${CB.esc(m.id)} <span class="mono" style="color:var(--cyan);">${CB.fmtPct(m.probability, 1)}</span></button>`).join('')}</div>` : ''}
                ${(showLoot && bp.lootSources.length) ? `
                  <div style="display:flex;flex-direction:column;gap:4px;">
                    ${bp.lootSources.map((src) => `
                      <div class="palette-row" data-jump-loot="${CB.esc(src.tablePattern)}" style="padding:5px 8px;background:var(--bg);border:1px solid var(--line-hair);border-radius:4px;font-size:11px;">
                        <span class="mono" style="color:var(--ink-2);">${CB.esc(src.tablePattern)}</span>
                        <span class="pill pill-green">${CB.fmtPct(src.effectiveChance, 2)}</span>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </section>
            ` : ''}

            ${(bp.unlockEffects && (bp.unlockEffects.sound || bp.unlockEffects.particle || bp.unlockEffects.title || bp.unlockEffects.subtitle || bp.unlockEffects.actionbar || bp.unlockEffects.xp > 0 || bp.unlockEffects.xpLevels > 0 || bp.unlockEffects.money > 0 || bp.unlockEffects.firework || bp.unlockEffects.broadcast || bp.unlockEffects.triggerWithoutBenefit === false || (isFull && (bp.unlockEffects.commands || []).length))) ? `
              <section class="inspector-section">
                <span class="inspector-heading">${CB.esc(CB.t('insp.effects'))}</span>
                <div class="kv-grid">
                  ${bp.unlockEffects.sound ? `<div class="kv-item${String(bp.unlockEffects.sound).length > 16 ? ' kv-wide' : ''}"><span class="kv-label">${CB.state.locale === 'es' ? 'Sonido' : 'Sound'}</span><span class="kv-val mono" style="font-size:11px;">${CB.esc(bp.unlockEffects.sound)}</span></div>` : ''}
                  ${bp.unlockEffects.particle ? `<div class="kv-item${String(bp.unlockEffects.particle).length > 14 ? ' kv-wide' : ''}"><span class="kv-label">${CB.state.locale === 'es' ? 'Partícula' : 'Particle'}</span><span class="kv-val mono" style="font-size:11px;">${CB.esc(bp.unlockEffects.particle)} ×${bp.unlockEffects.particleCount}</span></div>` : ''}
                  ${bp.unlockEffects.xp > 0 ? `<div class="kv-item"><span class="kv-label">XP</span><span class="kv-val mono" style="font-size:11px;color:var(--green);">+${bp.unlockEffects.xp}</span></div>` : ''}
                  ${bp.unlockEffects.xpLevels > 0 ? `<div class="kv-item"><span class="kv-label">${CB.state.locale === 'es' ? 'Niveles XP' : 'XP Levels'}</span><span class="kv-val mono" style="font-size:11px;color:var(--green);">+${bp.unlockEffects.xpLevels}</span></div>` : ''}
                  ${bp.unlockEffects.money > 0 ? `<div class="kv-item"><span class="kv-label">${CB.state.locale === 'es' ? 'Dinero' : 'Money'}</span><span class="kv-val mono" style="font-size:11px;color:var(--amber);">+${CB.fmtCurrency(bp.unlockEffects.money)}</span></div>` : ''}
                  ${bp.unlockEffects.firework ? `<div class="kv-item"><span class="kv-label">${CB.state.locale === 'es' ? 'Fuegos artificiales' : 'Firework'}</span><span class="kv-val mono" style="font-size:11px;">${CB.state.locale === 'es' ? 'Sí (sin daño)' : 'Yes (zero-damage)'}</span></div>` : ''}
                  ${bp.unlockEffects.triggerWithoutBenefit === false ? `<div class="kv-item"><span class="kv-label">${CB.state.locale === 'es' ? 'Sin beneficio' : 'Without Benefit'}</span><span class="kv-val mono" style="font-size:11px;color:var(--amber);">${CB.state.locale === 'es' ? 'Omitir efectos' : 'Skip effects'}</span></div>` : ''}
                  ${bp.unlockEffects.title ? `<div class="kv-item" style="grid-column:1 / -1;"><span class="kv-label">${CB.state.locale === 'es' ? 'Título' : 'Title'}</span><span class="kv-val" style="font-size:12px;">${CB.renderMini(bp.unlockEffects.title)}</span></div>` : ''}
                  ${bp.unlockEffects.subtitle ? `<div class="kv-item" style="grid-column:1 / -1;"><span class="kv-label">${CB.state.locale === 'es' ? 'Subtítulo' : 'Subtitle'}</span><span class="kv-val" style="font-size:12px;">${CB.renderMini(bp.unlockEffects.subtitle)}</span></div>` : ''}
                  ${bp.unlockEffects.actionbar ? `<div class="kv-item" style="grid-column:1 / -1;"><span class="kv-label">ActionBar</span><span class="kv-val" style="font-size:12px;">${CB.renderMini(bp.unlockEffects.actionbar)}</span></div>` : ''}
                  ${bp.unlockEffects.broadcast ? `<div class="kv-item" style="grid-column:1 / -1;"><span class="kv-label">${CB.state.locale === 'es' ? 'Anuncio global' : 'Broadcast'}</span><span class="kv-val" style="font-size:12px;">${CB.renderMini(bp.unlockEffects.broadcast)}</span></div>` : ''}
                  ${(isFull && (bp.unlockEffects.commands || []).length) ? `<div class="kv-item" style="grid-column:1 / -1;"><span class="kv-label">${CB.state.locale === 'es' ? 'Comandos de consola' : 'Console Commands'}</span><div style="display:flex;flex-direction:column;gap:4px;margin-top:4px;">${bp.unlockEffects.commands.map((cmd) => `<span class="mono" style="font-size:11px;color:var(--ink-2);">${CB.esc(cmd)}</span>`).join('')}</div></div>` : ''}
                </div>
              </section>
            ` : ''}

            ${showCommands ? `
            <section class="inspector-section">
              <span class="inspector-heading">${CB.esc(CB.t('insp.commands'))}</span>
              <div style="display:flex;flex-direction:column;gap:6px;">
                <div class="cmd-row"><span>/cb info ${CB.esc(bp.id)}</span><button class="btn btn-accent btn-sm" data-copy="/cb info ${CB.esc(bp.id)}">${CB.esc(CB.t('common.copy'))}</button></div>
                ${(showPrices && (bp.buyable != null ? bp.buyable : bp.price > 0)) ? `<div class="cmd-row"><span>/cb buy ${CB.esc(bp.id)}</span><button class="btn btn-accent btn-sm" data-copy="/cb buy ${CB.esc(bp.id)}">${CB.esc(CB.t('common.copy'))}</button></div>` : ''}
                ${isFull ? `<div class="cmd-row"><span>/cb give &lt;player&gt; ${CB.esc(bp.id)}</span><button class="btn btn-accent btn-sm" data-copy="/cb give @p ${CB.esc(bp.id)}">${CB.esc(CB.t('common.copy'))}</button></div>` : ''}
              </div>
            </section>
            ` : ''}
          </div>
        </aside>
      </div>
    `;

    // Wire close & zoom & resize handle
    const backdrop = document.getElementById('drawer-backdrop');
    const panel = document.getElementById('drawer-panel');
    const handle = document.getElementById('drawer-resize-handle');
    if (backdrop) backdrop.addEventListener('click', (e) => { if (e.target === backdrop) CB.closeInspector(); });
    const closeBtn = document.getElementById('drawer-close-btn');
    if (closeBtn) closeBtn.onclick = CB.closeInspector;
    const backBtn = document.getElementById('drawer-back-btn');
    if (backBtn) backBtn.onclick = () => window.history.back();
    const fwdBtn = document.getElementById('drawer-fwd-btn');
    if (fwdBtn) fwdBtn.onclick = () => window.history.forward();
    const gridBtn = document.getElementById('insp-grid-btn');
    if (gridBtn) gridBtn.onclick = () => { CB.state.inspectorGrid = !CB.state.inspectorGrid; CB.renderInspector(); };

    host.querySelectorAll('[data-jump-loot]').forEach((el) => {
      el.addEventListener('click', () => {
        CB.state.loot.search = el.getAttribute('data-jump-loot') || '';
        CB.state.loot.category = 'ALL';
        CB.navigate('loot');
      });
    });

    host.querySelectorAll('[data-jump-group]').forEach((el) => {
      el.addEventListener('click', () => {
        CB.state.audit.selectedGroupId = el.getAttribute('data-jump-group');
        CB.state.audit.groupSearch = '';
        CB.state.audit.groupVia = 'all';
        CB.navigate('progression');
      });
    });

    host.querySelectorAll('[data-insp-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const z = Number(btn.getAttribute('data-insp-zoom'));
        CB.state.inspectorZoom = z;
        // Automatically widen drawer smoothly if 4x (512px) needs slightly more room
        const minNeeded = z === 4 ? 610 : z === 3 ? 490 : 440;
        if (CB.state.drawerWidth < minNeeded) CB.saveDrawerWidth(Math.min(window.innerWidth * 0.9, minNeeded));
        CB.renderInspector();
      });
    });

    host.querySelectorAll('[data-inspect]').forEach((el) => {
      el.addEventListener('click', () => CB.openInspector(el.getAttribute('data-inspect')));
    });

    host.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const txt = btn.getAttribute('data-copy');
        if (navigator.clipboard && txt) {
          navigator.clipboard.writeText(txt).catch(() => {});
          btn.textContent = CB.t('common.copied');
          setTimeout(() => { btn.textContent = CB.t('common.copy'); }, 1300);
        }
      });
    });

    // Smooth Mouse-Drag Drawer Resize
    if (handle && panel) {
      handle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        handle.classList.add('dragging');
        const startX = e.clientX;
        const startW = panel.getBoundingClientRect().width;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';

        const onMove = (ev) => {
          const maxW = Math.floor(window.innerWidth * 0.92);
          const nextW = Math.max(420, Math.min(maxW, startW + (startX - ev.clientX)));
          panel.style.width = nextW + 'px';
          CB.state.drawerWidth = nextW;
        };
        const onUp = () => {
          handle.classList.remove('dragging');
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
          CB.saveDrawerWidth(CB.state.drawerWidth);
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      });
    }
  };

  // ---------------- Ctrl+K Command Palette ----------------
  CB.renderPalette = function () {
    let host = document.getElementById('cb-palette-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'cb-palette-host';
      document.body.appendChild(host);
    }
    if (!CB.state.paletteOpen || !CB.state.data) {
      host.innerHTML = '';
      return;
    }

    const q = CB.state.paletteQuery.trim().toLowerCase();
    const navResults = [];
    const bpResults = [];
    const vis = (CB.state.data && CB.state.data.meta && CB.state.data.meta.visibility) || 'full';
    const showPrices = CB.isSectionEnabled('prices');
    const allowedTabs = new Set(CB.enabledTabs());
    const navs = [
      ['overview', CB.t('nav.overview')],
      ['catalog', CB.t('nav.catalog')],
      ['families', CB.t('nav.families')],
      ['price-map', CB.t('nav.priceMap')],
      ['analytics', CB.t('nav.analytics')],
      ['bundles', CB.t('nav.bundles')],
      ['loot', CB.t('nav.loot')],
      ['progression', vis === 'public' ? CB.t('nav.progressionPublic') : CB.t('nav.progression')]
    ].filter(([id]) => allowedTabs.has(id));
    for (const [id, label] of navs) {
      if (!q || label.toLowerCase().includes(q) || id.includes(q)) {
        navResults.push({ type: 'nav', id, title: label, sub: '#/' + id, badge: CB.t('pal.views') });
      }
    }
    for (const bp of CB.state.data.blueprints) {
      if (bpResults.length >= 24) break;
      const capStr = bp.maxLevel != null ? `lv ${bp.maxLevel} ${CB.toRoman(bp.maxLevel)}` : '';
      const stStr = bp.station && bp.station !== 'ANY' ? `${bp.station} ${CB.fmtStation(bp.station)}` : '';
      const currStr = showPrices ? `${bp.buyCurrency || ''} ${bp.sellCurrency || ''} ${bp.buyTotalFormatted || ''}` : '';
      if (!q || `${bp.id} ${bp.displayNamePlain} ${bp.target || ''} ${bp.targetLabel || ''} ${capStr} ${stStr} ${currStr} ${bp.domainLabel} ${bp.rarityLabel}`.toLowerCase().includes(q)) {
        const subCap = bp.maxLevel != null ? ` · ${CB.fmtLevelCap(bp.maxLevel)}` : '';
        const subPrice = showPrices ? ` · ${CB.fmtBpBuyPlain(bp)}` : '';
        bpResults.push({ type: 'bp', id: bp.id, title: bp.displayNamePlain, sub: `${bp.id}${subCap}${subPrice}`, badge: bp.rarityLabel, color: bp.rarityColor, mapImage: bp.mapImage });
      }
    }
    const results = q ? [...bpResults, ...navResults] : [...navResults, ...bpResults];
    if (CB.state.paletteIdx >= results.length) CB.state.paletteIdx = Math.max(0, results.length - 1);

    const renderGroup = (title, items, startIdx) => {
      if (!items.length) return '';
      return `
        <div class="palette-section-hdr">${CB.esc(title)} (${items.length})</div>
        ${items.map((r, offset) => {
          const i = startIdx + offset;
          return `
            <div class="palette-row${i === CB.state.paletteIdx ? ' selected' : ''}" data-pal-type="${r.type}" data-pal-id="${CB.esc(r.id)}">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                ${r.type === 'bp' ? CB.mapThumbHtml(r.mapImage, r.title, 36, { rarityColor: r.color }) : ''}
                <div style="min-width:0;">
                  <div style="font-size:12.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.esc(r.title)}</div>
                  <div class="mono" style="font-size:10.5px;color:var(--ink-3);">${CB.esc(r.sub)}</div>
                </div>
              </div>
              <span class="pill" style="${r.color ? `color:${CB.safeColor(r.color)};border-color:${CB.safeColor(r.color)}44;` : ''}">${CB.esc(r.badge)}</span>
            </div>
          `;
        }).join('')}
      `;
    };

    const listHtml = results.length === 0
      ? `<div class="empty-state">${CB.esc(CB.t('common.noResults'))}</div>`
      : (q
        ? renderGroup(CB.t('pal.blueprints'), bpResults, 0) + renderGroup(CB.t('pal.views'), navResults, bpResults.length)
        : renderGroup(CB.t('pal.views'), navResults, 0) + renderGroup(CB.t('pal.blueprints'), bpResults, navResults.length));

    host.innerHTML = `
      <div class="modal-backdrop" id="palette-backdrop">
        <div class="modal-box">
          <div style="padding:11px 14px;border-bottom:1px solid var(--line-hair);display:flex;gap:8px;align-items:center;">
            <input class="input" id="palette-input" style="flex:1;border:none;background:transparent;box-shadow:none;font-size:13.5px;" placeholder="${CB.esc(CB.t('catalog.searchPlaceholder'))}" value="${CB.esc(CB.state.paletteQuery)}" />
            <span class="kbd">ESC</span>
          </div>
          <div class="palette-list">${listHtml}</div>
          <div class="palette-footer">
            <span>${CB.esc(CB.t('pal.hint'))}</span>
            <span class="mono">${results.length}</span>
          </div>
        </div>
      </div>
    `;

    const bd = document.getElementById('palette-backdrop');
    if (bd) bd.addEventListener('click', (e) => { if (e.target === bd) { CB.state.paletteOpen = false; CB.renderPalette(); } });

    const inp = document.getElementById('palette-input');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
      inp.addEventListener('input', () => {
        CB.state.paletteQuery = inp.value;
        CB.state.paletteIdx = 0;
        CB.renderPalette();
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); CB.state.paletteIdx = Math.min(results.length - 1, CB.state.paletteIdx + 1); CB.renderPalette(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); CB.state.paletteIdx = Math.max(0, CB.state.paletteIdx - 1); CB.renderPalette(); }
        else if (e.key === 'Enter' && results[CB.state.paletteIdx]) {
          const item = results[CB.state.paletteIdx];
          CB.state.paletteOpen = false;
          CB.renderPalette();
          if (item.type === 'nav') CB.navigate(item.id);
          else CB.openInspector(item.id);
        }
      });
    }

    host.querySelectorAll('[data-pal-id]').forEach((row) => {
      row.addEventListener('click', () => {
        const type = row.getAttribute('data-pal-type');
        const targetId = row.getAttribute('data-pal-id');
        CB.state.paletteOpen = false;
        CB.renderPalette();
        if (type === 'nav') CB.navigate(targetId);
        else CB.openInspector(targetId);
      });
    });
  };

  // ---------------- Main Render + Event Delegation ----------------
  CB.render = function () {
    const app = document.getElementById('app');
    if (!app) return;

    if (!CB.state.data) {
      app.innerHTML = `<div class="app-shell">${renderTopBar()}<main class="workspace"><div class="empty-state mono">Loading catalog...</div></main></div>`;
      return;
    }

    const tab = resolveAllowedTab(CB.state.tab);
    CB.state.tab = tab;
    let viewHtml = '';
    if (tab === 'overview') viewHtml = CB.renderOverviewView();
    else if (tab === 'catalog') viewHtml = CB.renderCatalogView();
    else if (tab === 'families') viewHtml = CB.renderFamiliesView();
    else if (tab === 'price-map') viewHtml = CB.renderPriceMapView();
    else if (tab === 'analytics') viewHtml = CB.renderAnalyticsView();
    else if (tab === 'bundles') viewHtml = CB.renderBundlesView();
    else if (tab === 'loot') viewHtml = CB.renderLootView();
    else viewHtml = CB.renderProgressionView();

    const prevRailScroll = (document.querySelector('.filter-rail') || {}).scrollTop || 0;
    const prevBundleScroll = (document.querySelector('.bundles-list') || {}).scrollTop || 0;
    const prevGroupsScroll = (document.querySelector('.groups-sidebar') || {}).scrollTop || 0;
    const prevWinScrollX = window.scrollX || 0;
    const prevWinScrollY = window.scrollY || 0;

    const isFullBleed = tab === 'price-map';
    app.innerHTML = `<div class="app-shell${isFullBleed ? ' viewport-locked' : ''}">${renderTopBar()}<main class="workspace${isFullBleed ? ' full-bleed' : ''}">${viewHtml}</main>${isFullBleed ? '' : renderFooter()}</div>`;

    const nextRail = document.querySelector('.filter-rail');
    if (nextRail && prevRailScroll > 0) nextRail.scrollTop = prevRailScroll;
    const nextBundle = document.querySelector('.bundles-list');
    if (nextBundle && prevBundleScroll > 0) nextBundle.scrollTop = prevBundleScroll;
    const nextGroups = document.querySelector('.groups-sidebar');
    if (nextGroups && prevGroupsScroll > 0) nextGroups.scrollTop = prevGroupsScroll;
    if (prevWinScrollY > 0 || prevWinScrollX > 0) {
      try { window.scrollTo(prevWinScrollX, prevWinScrollY); } catch (_) {}
    }

    wirePageEvents(app);
    if (tab === 'price-map') CB.mountPriceMap();
  };

  function wirePageEvents(root) {
    // Topbar & general navigation
    root.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => CB.navigate(el.getAttribute('data-nav')));
    });
    root.querySelectorAll('[data-locale]').forEach((el) => {
      el.addEventListener('click', () => CB.setLocale(el.getAttribute('data-locale')));
    });
    const palBtn = document.getElementById('open-palette-btn');
    if (palBtn) palBtn.onclick = () => { CB.state.paletteOpen = true; CB.state.paletteQuery = ''; CB.state.paletteIdx = 0; CB.renderPalette(); };

    // Inspect triggers
    root.querySelectorAll('[data-inspect]').forEach((el) => {
      el.addEventListener('click', () => CB.openInspector(el.getAttribute('data-inspect')));
    });

    // Overview quick jumps
    root.querySelectorAll('[data-jump-rarity]').forEach((el) => {
      el.addEventListener('click', () => {
        CB.resetCatalogFilters();
        CB.state.catalog.rarities.add(el.getAttribute('data-jump-rarity'));
        CB.navigate('catalog');
      });
    });
    root.querySelectorAll('[data-jump-mod]').forEach((el) => {
      el.addEventListener('click', () => {
        CB.resetCatalogFilters();
        CB.state.catalog.modalities.add(el.getAttribute('data-jump-mod'));
        CB.navigate('catalog');
      });
    });
    root.querySelectorAll('[data-jump-domain]').forEach((el) => {
      el.addEventListener('click', () => {
        CB.resetCatalogFilters();
        CB.state.catalog.domains.add(el.getAttribute('data-jump-domain'));
        CB.navigate('catalog');
      });
    });
    root.querySelectorAll('[data-jump-currency]').forEach((el) => {
      el.addEventListener('click', () => {
        CB.resetCatalogFilters();
        CB.state.catalog.currency = el.getAttribute('data-jump-currency');
        CB.navigate('catalog');
      });
    });

    // Catalog events
    const catSearch = document.getElementById('cat-search-input');
    if (catSearch) {
      catSearch.addEventListener('input', () => {
        const pos = catSearch.selectionStart;
        CB.state.catalog.search = catSearch.value;
        CB.state.catalog.page = 1;
        CB.render();
        const next = document.getElementById('cat-search-input');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    const minP = document.getElementById('cat-min-price');
    const maxP = document.getElementById('cat-max-price');
    if (minP) minP.addEventListener('change', () => { CB.state.catalog.minPrice = minP.value; CB.state.catalog.page = 1; CB.render(); });
    if (maxP) maxP.addEventListener('change', () => { CB.state.catalog.maxPrice = maxP.value; CB.state.catalog.page = 1; CB.render(); });

    root.querySelectorAll('[data-cat-toggle-rail]').forEach((b) => b.addEventListener('click', () => { CB.state.catalog.railOpen = !CB.state.catalog.railOpen; CB.render(); }));
    root.querySelectorAll('[data-cat-kind]').forEach((b) => b.addEventListener('click', () => { CB.state.catalog.kind = b.getAttribute('data-cat-kind'); CB.state.catalog.page = 1; CB.render(); }));
    root.querySelectorAll('[data-cat-mode]').forEach((b) => b.addEventListener('click', () => { CB.state.catalog.displayMode = b.getAttribute('data-cat-mode'); CB.state.catalog.page = 1; CB.render(); }));
    root.querySelectorAll('[data-cat-sort]').forEach((b) => b.addEventListener('click', () => { CB.state.catalog.sortBy = b.getAttribute('data-cat-sort'); CB.state.catalog.page = 1; CB.render(); }));
    root.querySelectorAll('[data-cat-rarity]').forEach((b) => b.addEventListener('click', () => {
      const r = b.getAttribute('data-cat-rarity');
      const s = CB.state.catalog.rarities;
      if (s.has(r)) s.delete(r); else s.add(r);
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-mod]').forEach((b) => b.addEventListener('click', () => {
      const m = b.getAttribute('data-cat-mod');
      const s = CB.state.catalog.modalities;
      if (s.has(m)) s.delete(m); else s.add(m);
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-domain]').forEach((b) => b.addEventListener('click', () => {
      const d = b.getAttribute('data-cat-domain');
      const s = CB.state.catalog.domains;
      if (s.has(d)) s.delete(d); else s.add(d);
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-bool]').forEach((b) => b.addEventListener('click', () => {
      const k = b.getAttribute('data-cat-bool');
      CB.state.catalog[k] = !CB.state.catalog[k];
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-group]').forEach((b) => b.addEventListener('click', () => {
      const g = b.getAttribute('data-cat-group');
      CB.state.catalog.group = CB.state.catalog.group === g ? 'ALL' : g;
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-currency]').forEach((b) => b.addEventListener('click', () => {
      const c = b.getAttribute('data-cat-currency');
      CB.state.catalog.currency = CB.state.catalog.currency === c ? 'ALL' : c;
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-price-preset]').forEach((b) => b.addEventListener('click', () => {
      const [lo, hi] = b.getAttribute('data-cat-price-preset').split(':');
      CB.state.catalog.minPrice = lo;
      CB.state.catalog.maxPrice = hi;
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-clear-group]').forEach((b) => b.addEventListener('click', () => {
      const g = b.getAttribute('data-cat-clear-group');
      if (g === 'price') { CB.state.catalog.minPrice = ''; CB.state.catalog.maxPrice = ''; }
      else CB.state.catalog[g].clear();
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-rm]').forEach((b) => b.addEventListener('click', () => {
      const key = b.getAttribute('data-cat-rm');
      if (key === 'kind') CB.state.catalog.kind = 'ALL';
      else if (key === 'group') CB.state.catalog.group = 'ALL';
      else if (key === 'currency') CB.state.catalog.currency = 'ALL';
      else if (key === 'price') { CB.state.catalog.minPrice = ''; CB.state.catalog.maxPrice = ''; }
      else if (key.startsWith('rarity:')) CB.state.catalog.rarities.delete(key.slice(7));
      else if (key.startsWith('mod:')) CB.state.catalog.modalities.delete(key.slice(4));
      else if (key.startsWith('domain:')) CB.state.catalog.domains.delete(key.slice(7));
      else CB.state.catalog[key] = false;
      CB.state.catalog.page = 1;
      CB.render();
    }));
    root.querySelectorAll('[data-cat-reset]').forEach((b) => b.addEventListener('click', () => { CB.resetCatalogFilters(); CB.render(); }));
    root.querySelectorAll('[data-cat-page]').forEach((b) => b.addEventListener('click', () => { CB.state.catalog.page = Number(b.getAttribute('data-cat-page')); CB.render(); window.scrollTo(0, 0); }));
    const csvBtn = document.getElementById('cat-csv-btn');
    if (csvBtn) csvBtn.onclick = () => CB.exportCsv(CB.getFilteredCatalog());

    // Families events
    const famSearch = document.getElementById('fam-search-input');
    if (famSearch) {
      famSearch.addEventListener('input', () => {
        const pos = famSearch.selectionStart;
        CB.state.families.search = famSearch.value;
        CB.render();
        const next = document.getElementById('fam-search-input');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    root.querySelectorAll('[data-fam-mode]').forEach((b) => b.addEventListener('click', () => { CB.state.families.mode = b.getAttribute('data-fam-mode'); CB.render(); }));
    root.querySelectorAll('[data-fam-steps]').forEach((b) => b.addEventListener('click', () => { CB.state.families.minSteps = Number(b.getAttribute('data-fam-steps')); CB.render(); }));
    root.querySelectorAll('[data-fam-inv]').forEach((b) => b.addEventListener('click', () => { CB.state.families.onlyInversions = !CB.state.families.onlyInversions; CB.render(); }));
    root.querySelectorAll('[data-an-spread]').forEach((b) => b.addEventListener('click', () => { CB.state.analytics.spreadScale = b.getAttribute('data-an-spread'); CB.render(); }));

    // Price Map controls
    root.querySelectorAll('[data-pm-set]').forEach((b) => b.addEventListener('click', () => {
      const k = b.getAttribute('data-pm-set');
      CB.state.priceMap[k] = b.getAttribute('data-val');
      if (k === 'xAxis' || k === 'yAxis' || k === 'scale' || k === 'currency') CB.resetPriceMapCamera();
      CB.render();
    }));
    root.querySelectorAll('[data-pm-toggle="medians"]').forEach((b) => b.addEventListener('click', () => {
      CB.state.priceMap.showMedians = !CB.state.priceMap.showMedians;
      CB.render();
    }));
    root.querySelectorAll('[data-pm-rarity]').forEach((b) => b.addEventListener('click', () => {
      const r = b.getAttribute('data-pm-rarity');
      const s = CB.state.priceMap.hiddenRarities;
      if (s.has(r)) s.delete(r); else s.add(r);
      CB.render();
    }));

    // Bundles events
    const bunSearch = document.getElementById('bun-search-input');
    if (bunSearch) {
      bunSearch.addEventListener('input', () => {
        const pos = bunSearch.selectionStart;
        CB.state.bundles.search = bunSearch.value;
        CB.render();
        const next = document.getElementById('bun-search-input');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    root.querySelectorAll('[data-bun-tab]').forEach((b) => b.addEventListener('click', () => { CB.state.bundles.subTab = b.getAttribute('data-bun-tab'); CB.render(); }));
    root.querySelectorAll('[data-bun-select]').forEach((b) => b.addEventListener('click', () => {
      CB.state.bundles.selectedMysteryId = b.getAttribute('data-bun-select');
      CB.state.bundles.simResult = null;
      CB.render();
    }));
    const simOwn = document.getElementById('bun-sim-own');
    if (simOwn) simOwn.addEventListener('change', () => { CB.state.bundles.simulateOwnership = simOwn.checked; });
    root.querySelectorAll('[data-bun-roll]').forEach((b) => b.addEventListener('click', () => {
      const m = CB.state.bpMap.get(CB.state.bundles.selectedMysteryId);
      if (!m) return;
      CB.state.bundles.simResult = CB.simulateMystery(m, Number(b.getAttribute('data-bun-roll')), CB.state.bundles.simulateOwnership);
      CB.render();
    }));
    root.querySelectorAll('[data-bun-sim-clear]').forEach((b) => b.addEventListener('click', () => {
      CB.state.bundles.simResult = null;
      CB.render();
    }));

    // Loot events
    const lootSearch = document.getElementById('loot-search-input');
    if (lootSearch) {
      lootSearch.addEventListener('input', () => {
        const pos = lootSearch.selectionStart;
        CB.state.loot.search = lootSearch.value;
        CB.render();
        const next = document.getElementById('loot-search-input');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    const luckSlider = document.getElementById('loot-luck-slider');
    if (luckSlider) luckSlider.addEventListener('input', () => { CB.state.loot.luck = Number(luckSlider.value); CB.render(); });
    root.querySelectorAll('[data-loot-cat]').forEach((b) => b.addEventListener('click', () => { CB.state.loot.category = b.getAttribute('data-loot-cat'); CB.render(); }));
    root.querySelectorAll('[data-loot-hide-missing]').forEach((b) => b.addEventListener('click', () => { CB.state.loot.hideMissing = !CB.state.loot.hideMissing; CB.render(); }));
    root.querySelectorAll('[data-audit-sev]').forEach((b) => b.addEventListener('click', () => { CB.state.audit.severity = b.getAttribute('data-audit-sev'); CB.render(); }));
    root.querySelectorAll('[data-grp-select]').forEach((b) => b.addEventListener('click', () => {
      CB.state.audit.selectedGroupId = b.getAttribute('data-grp-select');
      CB.state.audit.groupSearch = '';
      CB.state.audit.groupVia = 'all';
      CB.render();
    }));
    root.querySelectorAll('[data-grp-via]').forEach((b) => b.addEventListener('click', () => {
      CB.state.audit.groupVia = b.getAttribute('data-grp-via');
      CB.render();
    }));
    const grpHideDefault = document.getElementById('grp-hide-default');
    if (grpHideDefault) {
      grpHideDefault.addEventListener('change', () => {
        CB.state.audit.hideDefault = !!grpHideDefault.checked;
        CB.render();
      });
    }
    const grpSearch = document.getElementById('grp-search-input');
    if (grpSearch) {
      grpSearch.addEventListener('input', () => {
        const pos = grpSearch.selectionStart;
        CB.state.audit.groupSearch = grpSearch.value;
        CB.render();
        const next = document.getElementById('grp-search-input');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    root.querySelectorAll('[data-copy-inline]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const txt = btn.getAttribute('data-copy-inline');
        if (navigator.clipboard && txt) {
          navigator.clipboard.writeText(txt).catch(() => {});
          btn.textContent = CB.t('common.copied');
          setTimeout(() => { btn.textContent = CB.t('common.copy'); }, 1200);
        }
      });
    });
  }

  // ---------------- Bootstrap ----------------
  function syncFromHash() {
    const parsed = parseHashState();
    const resolvedTab = CB.state.data ? resolveAllowedTab(parsed.tab) : parsed.tab;
    if (CB.state.data && resolvedTab !== parsed.tab) {
      const nextHash = buildHash(resolvedTab, parsed.bp);
      if (window.location.hash !== nextHash) window.location.hash = nextHash;
    }
    const tabChanged = resolvedTab !== CB.state.tab;
    const nextBp = resolveBpId(parsed.bp);
    const bpChanged = nextBp !== CB.state.inspectedId;

    CB.state.tab = resolvedTab;
    CB.state.inspectedId = nextBp;

    if (tabChanged) CB.render();
    if (bpChanged || tabChanged) CB.renderInspector();
  }

  async function boot() {
    const initial = parseHashState();
    CB.state.tab = initial.tab;
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        CB.state.paletteOpen = !CB.state.paletteOpen;
        CB.state.paletteQuery = '';
        CB.state.paletteIdx = 0;
        CB.renderPalette();
      } else if (e.key === 'Escape') {
        if (CB.state.paletteOpen) { CB.state.paletteOpen = false; CB.renderPalette(); }
        else if (CB.state.inspectedId) { CB.closeInspector(); }
      }
    });

    try {
      let dataset = window.__CB_CATALOG__;
      if (!dataset) {
        const res = await fetch('./data/catalog.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        dataset = await res.json();
      }
      CB.state.data = dataset;
      if (dataset.meta && Array.isArray(dataset.meta.rarities)) {
        for (const r of dataset.meta.rarities) {
          r.color = CB.safeColor(r.color, '#71717a');
        }
      }
      CB.state.bpMap.clear();
      for (const bp of dataset.blueprints) {
        bp.rarityColor = CB.safeColor(bp.rarityColor, '#71717a');
        CB.state.bpMap.set(bp.id, bp);
        CB.state.bpMap.set(bp.id.toLowerCase(), bp);
      }
      CB.initLocale(dataset.meta.defaultLocale);
      document.title = dataset.meta.siteTitle || 'CraftingBlueprints Catalog';
      if (Array.isArray(dataset.meta.currencies) && dataset.meta.currencies.length > 1) {
        CB.state.priceMap.currency = (dataset.meta.economy && dataset.meta.economy.currency) || dataset.meta.defaultCurrency || 'vault';
      } else {
        CB.state.priceMap.currency = 'ALL';
      }

      // Open deep-linked blueprint (?bp=<id>) automatically if present in initial URL
      const initialResolved = resolveBpId(initial.bp);
      CB.state.tab = resolveAllowedTab(initial.tab);
      if (CB.state.tab !== initial.tab) {
        const cleanHash = buildHash(CB.state.tab, initialResolved);
        if (window.location.hash !== cleanHash) window.location.hash = cleanHash;
      }
      CB.state.inspectedId = initialResolved;

      CB.render();
      if (initialResolved) CB.renderInspector();
    } catch (err) {
      const app = document.getElementById('app');
      if (app) app.innerHTML = `<div class="empty-state" style="color:var(--red);">Failed to load catalog dataset: ${CB.esc(err && err.message ? err.message : String(err))}</div>`;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
