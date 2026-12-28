(function () {
  'use strict';

  const CB = (window.CB = window.CB || {});
  const imgCache = new Map();

  let cam = { zoom: 1, tx: 0, ty: 0 }; // world normalized [0..1] -> screen plot area
  let hoveredPt = null;
  let dragging = false;
  let dragMoved = false;
  let dragStart = { x: 0, y: 0, tx: 0, ty: 0 };
  let activeCleanup = null;

  function hashJitter(id) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) {
      h ^= id.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) / 4294967295) - 0.5;
  }

  function getCachedImage(relPath, onLoad) {
    if (!relPath) return null;
    const existing = imgCache.get(relPath);
    if (existing) return existing.loaded ? existing.img : null;
    const img = new Image();
    const entry = { img, loaded: false };
    imgCache.set(relPath, entry);
    img.onload = function () {
      entry.loaded = true;
      onLoad();
    };
    img.src = './' + relPath;
    return null;
  }

  function computeDataset() {
    const data = CB.state.data;
    const pm = CB.state.priceMap;
    const rarities = data.meta.rarities || [];
    const domains = data.domainFamilies || [];
    const rarityIdx = new Map(rarities.map((r, i) => [r.tier, i]));
    const domainIdx = new Map(domains.map((d, i) => [d.domainKey, i]));

    const points = [];
    for (const bp of data.blueprints) {
      if (pm.kind !== 'ALL' && bp.kind !== pm.kind) continue;
      if (pm.domain !== 'ALL' && bp.domainKey !== pm.domain) continue;
      if (pm.hiddenRarities.has(bp.rarityTier)) continue;
      if (pm.currency && pm.currency !== 'ALL') {
        const bpCurr = (pm.yAxis === 'sellPrice'
          ? (bp.sellCurrencyCanonical || bp.sellCurrency || 'vault')
          : (bp.buyCurrencyCanonical || bp.buyCurrency || 'vault')).toLowerCase();
        if (bpCurr !== pm.currency.toLowerCase()) continue;
      }

      let yVal = 0;
      if (pm.yAxis === 'price') yVal = bp.price;
      else if (pm.yAxis === 'sellPrice') yVal = bp.sellPrice;
      else if (pm.yAxis === 'costPerUse') yVal = bp.costPerUse;
      else yVal = bp.sellRatio * 100;
      if (yVal <= 0) continue;

      const jx = hashJitter(bp.id);
      const jy = hashJitter(bp.id + ':y');
      let xVal = 0;
      if (pm.xAxis === 'rarity') xVal = (rarityIdx.get(bp.rarityTier) ?? 0) + jx * 0.56;
      else if (pm.xAxis === 'modality') xVal = CB.modalityScore(bp) + jx * 0.38;
      else if (pm.xAxis === 'domain') xVal = (domainIdx.get(bp.domainKey) ?? 0) + jx * 0.56;
      else xVal = bp.lootSources.length + jx * 0.42;

      let color = bp.rarityColor;
      if (pm.colorBy === 'kind') {
        color = bp.kind === 'PACKAGE' ? '#c084fc' : bp.kind === 'MYSTERY' ? '#22d3ee' : '#60a5fa';
      } else if (pm.colorBy === 'modality') {
        color = bp.modality === 'PERMANENT' ? '#4ade80'
          : bp.modality === 'USES' ? '#38bdf8'
          : bp.modality === 'TIMED' ? '#fbbf24'
          : bp.modality === 'BUNDLE' ? '#c084fc' : '#22d3ee';
      }

      points.push({ bp, xVal, yVal, jy, color });
    }

    let xMin = -0.6, xMax = Math.max(0.6, rarities.length - 0.4);
    if (pm.xAxis === 'domain') { xMin = -0.6; xMax = Math.max(0.6, domains.length - 0.4); }
    else if (pm.xAxis === 'modality') { xMin = 0.3; xMax = 11.4; }
    else if (pm.xAxis === 'loot') {
      const m = points.reduce((acc, p) => Math.max(acc, p.bp.lootSources.length), 1);
      xMin = -0.5; xMax = m + 0.6;
    }

    const yVals = points.map((p) => p.yVal);
    const isLog = pm.scale === 'log' && pm.yAxis !== 'sellRatio';
    let yMin = yVals.length ? Math.min(...yVals) : 1;
    let yMax = yVals.length ? Math.max(...yVals) : 100;
    if (isLog) {
      yMin = Math.max(1, yMin * 0.72);
      yMax = Math.max(10, yMax * 1.35);
    } else {
      yMin = 0;
      yMax = Math.max(10, yMax * 1.1);
    }

    // Normalize each point into world [0..1] x [0..1] (0=bottom, 1=top for Y)
    const logMin = isLog ? Math.log10(yMin) : 0;
    const logMax = isLog ? Math.log10(yMax) : 1;
    for (const p of points) {
      p.wx = (p.xVal - xMin) / Math.max(0.0001, xMax - xMin);
      p.wy = isLog
        ? (Math.log10(Math.max(1, p.yVal)) - logMin) / Math.max(0.0001, logMax - logMin)
        : (p.yVal - yMin) / Math.max(0.0001, yMax - yMin);
    }

    // Medians per rarity column
    const medians = [];
    if (pm.showMedians && pm.xAxis === 'rarity') {
      const byTier = new Map();
      for (const p of points) {
        if (!byTier.has(p.bp.rarityTier)) byTier.set(p.bp.rarityTier, []);
        byTier.get(p.bp.rarityTier).push(p.yVal);
      }
      rarities.forEach((r, idx) => {
        const arr = (byTier.get(r.tier) || []).sort((a, b) => a - b);
        if (!arr.length) return;
        const med = arr[Math.floor(arr.length / 2)];
        const wy = isLog
          ? (Math.log10(Math.max(1, med)) - logMin) / Math.max(0.0001, logMax - logMin)
          : (med - yMin) / Math.max(0.0001, yMax - yMin);
        medians.push({
          tier: r.tier,
          color: r.color,
          med,
          wx1: ((idx - 0.34) - xMin) / Math.max(0.0001, xMax - xMin),
          wx2: ((idx + 0.34) - xMin) / Math.max(0.0001, xMax - xMin),
          wy
        });
      });
    }

    // X-Axis ticks
    const xTicks = [];
    if (pm.xAxis === 'rarity') {
      rarities.forEach((r, idx) => xTicks.push({ wx: (idx - xMin) / Math.max(0.0001, xMax - xMin), label: r.label, color: r.color }));
    } else if (pm.xAxis === 'domain') {
      domains.forEach((d, idx) => xTicks.push({ wx: (idx - xMin) / Math.max(0.0001, xMax - xMin), label: d.label.length > 13 ? d.label.slice(0, 12) + '…' : d.label }));
    } else if (pm.xAxis === 'modality') {
      [
        { x: 1.9, label: 'Finite Uses' },
        { x: 6.4, label: 'Timed Leases' },
        { x: 9.5, label: 'Permanent' },
        { x: 10.6, label: 'Bundles' }
      ].forEach((tk) => xTicks.push({ wx: (tk.x - xMin) / Math.max(0.0001, xMax - xMin), label: tk.label }));
    } else {
      const m = Math.max(1, Math.floor(xMax));
      for (let i = 0; i <= Math.min(12, m); i++) {
        xTicks.push({ wx: (i - xMin) / Math.max(0.0001, xMax - xMin), label: String(i) });
      }
    }

    return { points, medians, xTicks, isLog, yMin, yMax, logMin, logMax };
  }

  function activeCurrencySpecForAxis() {
    const pm = CB.state.priceMap;
    if (pm.currency && pm.currency !== 'ALL') return pm.currency;
    const currs = (CB.state.data && CB.state.data.meta && CB.state.data.meta.currencies) || [];
    if (currs.length === 1) return currs[0].canonicalSpec || currs[0].spec || 'vault';
    if (currs.length === 0) return 'vault';
    return null; // mixed currencies in ALL mode
  }

  function formatYVal(v, bpOpt) {
    if (CB.state.priceMap.yAxis === 'sellRatio') return v.toFixed(0) + '%';
    if (bpOpt) {
      const spec = CB.state.priceMap.yAxis === 'sellPrice'
        ? (bpOpt.sellCurrency || 'vault')
        : (bpOpt.buyCurrency || 'vault');
      return CB.fmtCompactAmountPlain(v, spec);
    }
    const spec = activeCurrencySpecForAxis();
    if (spec) return CB.fmtCompactAmountPlain(v, spec);
    if (!Number.isFinite(v) || v <= 0) return '—';
    if (v >= 1000000) return (v / 1000000).toFixed(2) + 'M';
    if (v >= 10000) return (v / 1000).toFixed(1) + 'k';
    return Math.abs(v - Math.round(v)) < 0.005 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2);
  }

  CB.renderPriceMapView = function () {
    const data = CB.state.data;
    const pm = CB.state.priceMap;
    const rarities = data.meta.rarities || [];

    const seg = (group, current, opts) =>
      `<div class="segmented">${opts.map(([val, label]) =>
        `<button class="seg-btn${current === val ? ' active' : ''}" data-pm-set="${group}" data-val="${val}">${CB.esc(label)}</button>`
      ).join('')}</div>`;

    return `
      <div class="pm-head">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <h1 class="page-title">${CB.esc(CB.t('pm.title'))}</h1>
          <span class="pill" id="pm-count-pill"></span>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="btn btn-sm${pm.showMedians ? ' active' : ''}" data-pm-toggle="medians">${CB.esc(CB.t('pm.medians'))}</button>
        </div>
      </div>

      <div class="pm-toolbar">
        <div class="pm-controls">
          <div class="pm-ctrl-group">
            <span class="pm-ctrl-label">${CB.esc(CB.t('pm.xAxis'))}</span>
            ${seg('xAxis', pm.xAxis, [
              ['rarity', CB.t('pm.axis.rarity')],
              ['modality', CB.t('pm.axis.modality')],
              ['domain', CB.t('pm.axis.domain')],
              ['loot', CB.t('pm.axis.loot')]
            ])}
          </div>
          <div class="pm-ctrl-group">
            <span class="pm-ctrl-label">${CB.esc(CB.t('pm.yAxis'))}</span>
            ${seg('yAxis', pm.yAxis, [
              ['price', CB.t('pm.y.price')],
              ['sellPrice', CB.t('pm.y.sell')],
              ['costPerUse', CB.t('pm.y.costPerUse')],
              ['sellRatio', CB.t('pm.y.sellRatio')]
            ])}
          </div>
          <div class="pm-ctrl-group">
            <span class="pm-ctrl-label">${CB.esc(CB.t('pm.scale'))}</span>
            ${seg('scale', pm.scale, [
              ['log', CB.t('pm.scale.log')],
              ['linear', CB.t('pm.scale.lin')]
            ])}
          </div>
          <div class="pm-ctrl-group">
            <span class="pm-ctrl-label">${CB.esc(CB.t('pm.color'))}</span>
            ${seg('colorBy', pm.colorBy, [
              ['rarity', CB.t('pm.axis.rarity')],
              ['kind', CB.t('common.type')],
              ['modality', CB.t('pm.axis.modality')]
            ])}
          </div>
          <div class="pm-ctrl-group">
            <span class="pm-ctrl-label">${CB.esc(CB.t('pm.nodes'))}</span>
            ${seg('lodMode', pm.lodMode, [
              ['auto', CB.t('pm.lod.auto')],
              ['dots', CB.t('pm.lod.dots')],
              ['maps', CB.t('pm.lod.maps')]
            ])}
          </div>
          ${((data.meta.currencies || []).length > 1) ? `
            <div class="pm-ctrl-group">
              <span class="pm-ctrl-label">${CB.esc(CB.t('pm.currency'))}</span>
              ${seg('currency', pm.currency || 'ALL', [
                ['ALL', CB.t('common.all')],
                ...(data.meta.currencies || []).map((c) => [c.canonicalSpec, c.label || c.spec])
              ])}
            </div>
          ` : ''}
        </div>

        <div class="pm-legend-bar">
          <div class="chip-wrap">
            ${rarities.map((r) => {
              const hidden = pm.hiddenRarities.has(r.tier);
              const rc = CB.safeColor(r.color);
              return `<button class="chip${hidden ? '' : ' active'}" style="${hidden ? 'opacity:0.42;' : `border-color:${rc}55;background:${rc}14;color:#f4f4f5;`}" data-pm-rarity="${CB.esc(r.tier)}">
                <span class="dot" style="background:${rc}"></span>
                <span>${CB.esc(r.label)}</span>
                <span class="mono" style="color:var(--ink-3)">${r.count}</span>
              </button>`;
            }).join('')}
          </div>
          ${seg('kind', pm.kind, [['ALL', CB.t('common.all')], ['SINGLE', 'Single'], ['PACKAGE', 'Pack'], ['MYSTERY', 'Mystery']])}
        </div>
      </div>

      <div class="pm-shell">
        <div class="pm-stage" id="pm-stage">
          <canvas class="pm-canvas" id="pm-canvas"></canvas>
          <div class="pm-hover-card" id="pm-hover-card" style="display:none;"></div>
        </div>
        <div class="pm-footer-bar">
          <div class="pm-lod-hint" id="pm-lod-hint"></div>
          <div class="pm-hud">
            <button class="btn btn-sm" id="pm-zoom-out" title="Zoom out">−</button>
            <span class="mono" id="pm-zoom-readout" style="font-size:11px;min-width:44px;text-align:center;color:var(--ink-2);">1.0×</span>
            <button class="btn btn-sm" id="pm-zoom-in" title="Zoom in">+</button>
            <button class="btn btn-sm" id="pm-zoom-reset">${CB.esc(CB.t('pm.reset'))}</button>
          </div>
        </div>
      </div>
    `;
  };

  CB.mountPriceMap = function () {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }

    const stage = document.getElementById('pm-stage');
    const canvas = document.getElementById('pm-canvas');
    if (!stage || !canvas) return;

    const ctx = canvas.getContext('2d');
    const dataset = computeDataset();
    const countPill = document.getElementById('pm-count-pill');
    if (countPill) countPill.textContent = CB.plural(dataset.points.length, 'punto', 'puntos', 'point', 'points');

    const PAD = { left: 74, right: 26, top: 24, bottom: 44 };
    let width = 1000, height = 520, dpr = 1;
    let screenNodes = [];

    function resize() {
      const rect = stage.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(240, Math.floor(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw();
    }

    function plotW() { return Math.max(100, width - PAD.left - PAD.right); }
    function plotH() { return Math.max(100, height - PAD.top - PAD.bottom); }

    function worldToScreen(wx, wy) {
      const sx = PAD.left + (wx * cam.zoom + cam.tx) * plotW();
      const sy = PAD.top + (1 - (wy * cam.zoom + cam.ty)) * plotH();
      return [sx, sy];
    }

    function screenToWorld(sx, sy) {
      const wx = ((sx - PAD.left) / plotW() - cam.tx) / cam.zoom;
      const wy = ((1 - (sy - PAD.top) / plotH()) - cam.ty) / cam.zoom;
      return [wx, wy];
    }

    function clampCamera() {
      cam.zoom = Math.max(1, Math.min(18, cam.zoom));
      const minT = 1 - cam.zoom - 0.06;
      const maxT = 0.06;
      cam.tx = Math.max(minT, Math.min(maxT, cam.tx));
      cam.ty = Math.max(minT, Math.min(maxT, cam.ty));
    }

    function zoomAt(factor, sx, sy) {
      const [wx, wy] = screenToWorld(sx, sy);
      cam.zoom = Math.max(1, Math.min(18, cam.zoom * factor));
      cam.tx = (sx - PAD.left) / plotW() - wx * cam.zoom;
      cam.ty = (1 - (sy - PAD.top) / plotH()) - wy * cam.zoom;
      clampCamera();
      draw();
    }

    function updateHoverCard() {
      const card = document.getElementById('pm-hover-card');
      if (!card) return;
      if (!hoveredPt) {
        card.style.display = 'none';
        return;
      }
      const bp = hoveredPt.bp;
      const [sx, sy] = worldToScreen(hoveredPt.wx, hoveredPt.wy);
      card.classList.toggle('flip-left', sx > width - 380 && sy < 185);
      card.style.display = 'flex';
      card.innerHTML = `
        ${CB.mapThumbHtml(bp.mapImage, bp.displayNamePlain, 88, { glow: bp.mapMeta.glowing, rarityColor: bp.rarityColor })}
        <div style="min-width:0;flex:1;">
          <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.renderMini(bp.displayNameRaw)}</div>
          <div class="mono" style="font-size:10.5px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${CB.esc(bp.id)}</div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap;">
            <span class="dot" style="background:${CB.safeColor(bp.rarityColor)}"></span>
            <span style="font-size:11.5px;color:var(--ink-2)">${CB.esc(bp.rarityLabel)} · ${CB.esc(CB.fmtModality(bp))}</span>
          </div>
          <div class="mono" style="margin-top:5px;font-size:12.5px;color:var(--green);font-weight:600;">
            ${CB.fmtBpBuy(bp)}
            ${bp.sellPrice > 0 ? `<span style="color:var(--ink-3);font-weight:400;margin-left:6px;">${CB.esc(CB.t('common.sell'))} ${CB.fmtBpSell(bp)}</span>` : ''}
          </div>
        </div>
      `;
    }

    let rafPending = false;
    function scheduleDraw() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        draw();
      });
    }

    function draw() {
      const pm = CB.state.priceMap;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Clear background
      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, width, height);

      const pw = plotW();
      const ph = plotH();

      // Determine visible world bounds
      const [wxLeft, wyBottom] = screenToWorld(PAD.left, PAD.top + ph);
      const [wxRight, wyTop] = screenToWorld(PAD.left + pw, PAD.top);

      // Clip plot area for grid, medians, and nodes
      ctx.save();
      ctx.beginPath();
      ctx.rect(PAD.left, PAD.top, pw, ph);
      ctx.clip();

      // Dynamic Y Grid lines
      const yTickList = [];
      if (dataset.isLog) {
        const vLo = Math.pow(10, dataset.logMin + Math.max(0, wyBottom) * (dataset.logMax - dataset.logMin));
        const vHi = Math.pow(10, dataset.logMin + Math.min(1, wyTop) * (dataset.logMax - dataset.logMin));
        const pMin = Math.floor(Math.log10(Math.max(1, vLo)));
        const pMax = Math.ceil(Math.log10(Math.max(10, vHi)));
        const mults = (pMax - pMin <= 2) ? [1, 2, 5] : [1, 3];
        for (let p = pMin; p <= pMax; p++) {
          const base = Math.pow(10, p);
          for (const m of mults) {
            const val = base * m;
            const wy = (Math.log10(Math.max(1, val)) - dataset.logMin) / Math.max(0.0001, dataset.logMax - dataset.logMin);
            const [, sy] = worldToScreen(0, wy);
            if (sy >= PAD.top - 4 && sy <= PAD.top + ph + 4) {
              yTickList.push({ sy, val });
            }
          }
        }
      } else {
        const steps = 6;
        for (let i = 0; i <= steps; i++) {
          const wy = wyBottom + ((wyTop - wyBottom) * i) / steps;
          const val = dataset.yMin + wy * (dataset.yMax - dataset.yMin);
          if (val < 0) continue;
          const [, sy] = worldToScreen(0, wy);
          yTickList.push({ sy, val });
        }
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.055)';
      ctx.lineWidth = 1;
      for (const tk of yTickList) {
        ctx.beginPath();
        ctx.moveTo(PAD.left, Math.round(tk.sy) + 0.5);
        ctx.lineTo(PAD.left + pw, Math.round(tk.sy) + 0.5);
        ctx.stroke();
      }

      // Vertical column guides
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      for (const tk of dataset.xTicks) {
        const [sx] = worldToScreen(tk.wx, 0);
        if (sx < PAD.left - 20 || sx > PAD.left + pw + 20) continue;
        ctx.beginPath();
        ctx.moveTo(Math.round(sx) + 0.5, PAD.top);
        ctx.lineTo(Math.round(sx) + 0.5, PAD.top + ph);
        ctx.stroke();
      }

      // Determine LOD level: dots vs large legible pixel-art maps
      const showImages = pm.lodMode === 'maps' || (pm.lodMode === 'auto' && cam.zoom >= 1.6);
      const showLabels = showImages && (cam.zoom >= 3.0 || (pm.lodMode === 'maps' && cam.zoom >= 1.6));
      const imgSize = pm.lodMode === 'maps'
        ? Math.round(Math.max(44, Math.min(128, 34 + cam.zoom * 11)))
        : Math.round(Math.max(48, Math.min(128, 30 + cam.zoom * 12.5)));

      // Draw Nodes (defer hovered node to end so it always sits cleanly on top)
      screenNodes = [];
      let deferredHover = null;
      const drawNode = (pt, sx, sy, isHover) => {
        if (showImages) {
          const s = isHover ? Math.min(136, imgSize + 16) : imgSize;
          const half = s / 2;
          const img = getCachedImage(pt.bp.mapImage, scheduleDraw);

          ctx.save();
          if (isHover) {
            ctx.shadowColor = 'rgba(0,0,0,0.8)';
            ctx.shadowBlur = 16;
          }
          ctx.fillStyle = '#09090c';
          ctx.fillRect(Math.round(sx - half) - 1, Math.round(sy - half) - 1, s + 2, s + 2);
          ctx.shadowBlur = 0;
          if (img) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, Math.round(sx - half), Math.round(sy - half), s, s);
          } else {
            ctx.fillStyle = pt.color + '33';
            ctx.fillRect(Math.round(sx - half), Math.round(sy - half), s, s);
          }
          ctx.strokeStyle = isHover ? '#ffffff' : pt.color;
          ctx.lineWidth = isHover ? 2.2 : 1.4;
          ctx.strokeRect(Math.round(sx - half) - 0.5, Math.round(sy - half) - 0.5, s + 1, s + 1);

          if (showLabels || isHover) {
            const label = formatYVal(pt.yVal, pt.bp);
            ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
            const tw = ctx.measureText(label).width + 10;
            ctx.fillStyle = 'rgba(10,10,14,0.94)';
            ctx.fillRect(sx - tw / 2, sy + half + 3, tw, 15);
            ctx.fillStyle = '#f4f4f6';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, sx, sy + half + 10.5);
          }
          ctx.restore();
          screenNodes.push({ pt, sx, sy, hitR: half + 4 });
        } else {
          const baseR = pt.bp.kind === 'SINGLE' ? 5.2 : 7.0;
          const r = isHover ? baseR + 3.5 : baseR;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = isHover ? pt.color : pt.color + 'cc';
          ctx.fill();
          ctx.lineWidth = isHover ? 2 : 1;
          ctx.strokeStyle = isHover ? '#ffffff' : '#09090c';
          ctx.stroke();
          screenNodes.push({ pt, sx, sy, hitR: r + 5 });
        }
      };

      for (const pt of dataset.points) {
        if (pt.wx < wxLeft - 0.08 || pt.wx > wxRight + 0.08 || pt.wy < wyBottom - 0.08 || pt.wy > wyTop + 0.08) continue;
        const [sx, sy] = worldToScreen(pt.wx, pt.wy);
        const isHover = hoveredPt && hoveredPt.bp.id === pt.bp.id;
        if (isHover) deferredHover = { pt, sx, sy };
        else drawNode(pt, sx, sy, false);
      }
      if (deferredHover) drawNode(deferredHover.pt, deferredHover.sx, deferredHover.sy, true);

      // Draw Median Reference Bands on top with dark pill badges
      for (const band of dataset.medians) {
        const [x1, sy] = worldToScreen(band.wx1, band.wy);
        const [x2] = worldToScreen(band.wx2, band.wy);
        if (sy < PAD.top - 10 || sy > PAD.top + ph + 10) continue;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = band.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, sy);
        ctx.lineTo(x2, sy);
        ctx.stroke();
        ctx.setLineDash([]);

        const txt = formatYVal(band.med);
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        const tw = ctx.measureText(txt).width + 12;
        const cx = (x1 + x2) / 2;
        ctx.fillStyle = 'rgba(10,10,12,0.92)';
        ctx.strokeStyle = band.color + '99';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cx - tw / 2, sy - 20, tw, 16, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = band.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, cx, sy - 12);
        ctx.restore();
      }

      ctx.restore(); // end plot clip

      // Axes border
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD.left + 0.5, PAD.top);
      ctx.lineTo(PAD.left + 0.5, PAD.top + ph + 0.5);
      ctx.lineTo(PAD.left + pw, PAD.top + ph + 0.5);
      ctx.stroke();

      // Y Axis Labels
      ctx.fillStyle = '#71717a';
      ctx.font = '10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const tk of yTickList) {
        if (tk.sy < PAD.top + 4 || tk.sy > PAD.top + ph - 4) continue;
        ctx.fillText(formatYVal(tk.val), PAD.left - 10, tk.sy);
      }

      // X Axis Labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = '11px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
      for (const tk of dataset.xTicks) {
        const [sx] = worldToScreen(tk.wx, 0);
        if (sx < PAD.left + 10 || sx > PAD.left + pw - 10) continue;
        ctx.fillStyle = tk.color || '#a1a1aa';
        ctx.fillText(tk.label, sx, PAD.top + ph + 12);
      }

      ctx.restore();

      const zReadout = document.getElementById('pm-zoom-readout');
      if (zReadout) zReadout.textContent = cam.zoom.toFixed(1) + '×';
      const lodHint = document.getElementById('pm-lod-hint');
      if (lodHint) lodHint.textContent = showImages ? CB.t('pm.lodHintMaps') : CB.t('pm.lodHintDots');
    }

    function hitTest(mx, my) {
      for (let i = screenNodes.length - 1; i >= 0; i--) {
        const n = screenNodes[i];
        const dx = mx - n.sx;
        const dy = my - n.sy;
        if (Math.abs(dx) <= n.hitR && Math.abs(dy) <= n.hitR) {
          return n.pt;
        }
      }
      return null;
    }

    function onWheel(e) {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
      zoomAt(factor, mx, my);
    }

    function onMouseDown(e) {
      if (e.button !== 0) return;
      dragging = true;
      dragMoved = false;
      dragStart = { x: e.clientX, y: e.clientY, tx: cam.tx, ty: cam.ty };
      stage.classList.add('panning');
    }

    function onMouseMove(e) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (dragging) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        if (Math.hypot(dx, dy) > 4) dragMoved = true;
        cam.tx = dragStart.tx + dx / plotW();
        cam.ty = dragStart.ty - dy / plotH();
        clampCamera();
        draw();
        return;
      }

      const found = hitTest(mx, my);
      const changed = (found && found.bp.id) !== (hoveredPt && hoveredPt.bp.id);
      hoveredPt = found;
      canvas.style.cursor = found ? 'pointer' : 'grab';
      if (changed) {
        updateHoverCard();
        draw();
      }
    }

    function onMouseUp(e) {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('panning');
      if (!dragMoved) {
        const rect = canvas.getBoundingClientRect();
        const found = hitTest(e.clientX - rect.left, e.clientY - rect.top);
        if (found) CB.openInspector(found.bp.id);
      }
    }

    function onDblClick(e) {
      const rect = canvas.getBoundingClientRect();
      zoomAt(2.1, e.clientX - rect.left, e.clientY - rect.top);
    }

    function onLeave() {
      if (hoveredPt) {
        hoveredPt = null;
        updateHoverCard();
        draw();
      }
    }

    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('dblclick', onDblClick);
    canvas.addEventListener('mouseleave', onLeave);
    window.addEventListener('resize', resize);

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => resize());
      ro.observe(stage);
    }

    const zIn = document.getElementById('pm-zoom-in');
    const zOut = document.getElementById('pm-zoom-out');
    const zReset = document.getElementById('pm-zoom-reset');
    if (zIn) zIn.onclick = () => zoomAt(1.45, PAD.left + plotW() / 2, PAD.top + plotH() / 2);
    if (zOut) zOut.onclick = () => zoomAt(1 / 1.45, PAD.left + plotW() / 2, PAD.top + plotH() / 2);
    if (zReset) zReset.onclick = () => { cam = { zoom: 1, tx: 0, ty: 0 }; draw(); };

    resize();

    activeCleanup = function () {
      if (ro) ro.disconnect();
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('dblclick', onDblClick);
      canvas.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('resize', resize);
    };
  };

  CB.resetPriceMapCamera = function () {
    cam = { zoom: 1, tx: 0, ty: 0 };
    hoveredPt = null;
  };
})();
