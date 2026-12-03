/* Lifespark — ad performance by community (sample). Saint Paul Agency. */
(function () {
  'use strict';
  const L = window.LS, C = window.VC, esc = C.esc;

  // ------------------------------------------------------------------ dates
  const D = [];
  for (let t = Date.parse(L.meta.start + 'T12:00:00Z'), e = Date.parse(L.meta.end + 'T12:00:00Z'); t <= e; t += 864e5) D.push(new Date(t).toISOString().slice(0, 10));
  const N = D.length, IX = {}; D.forEach((d, i) => { IX[d] = i; });
  const AS = 0, AE = N - 1;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WDF = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dt = i => new Date(D[i] + 'T12:00:00Z');
  const wday = i => (dt(i).getUTCDay() + 6) % 7;
  const LOGO = 'assets/img/spa-logo.png';
  const BUDGET = L.meta.budget_month;

  // ------------------------------------------------------------------ format
  const F = {
    int: v => Math.round(v).toLocaleString('en-US'),
    compact(v) {
      const a = Math.abs(v);
      if (a >= 1e6) return (v / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M';
      if (a >= 1e4) return (v / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K';
      return F.int(v);
    },
    usd: v => '$' + F.int(v),
    usd2: v => '$' + (+v).toFixed(2),
    usdK: v => v >= 1e6 ? '$' + (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? '$' + (Math.round(v / 100) / 10).toString().replace(/\.0$/, '') + 'K' : '$' + F.int(v),
    pct: (v, d) => (v * 100).toFixed(d == null ? 1 : d) + '%',
    dec: (v, d) => (+v).toFixed(d == null ? 1 : d),
  };
  const dash = '—';
  function fmtDay(i, y) { const d = dt(i); return MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + (y ? ', ' + d.getUTCFullYear() : ''); }
  function period(i0, i1) {
    if (i0 === i1) return fmtDay(i0, true);
    const a = dt(i0), b = dt(i1);
    if (a.getUTCMonth() === b.getUTCMonth()) return `${MON[a.getUTCMonth()]} ${a.getUTCDate()}–${b.getUTCDate()}, ${b.getUTCFullYear()}`;
    return `${fmtDay(i0)} – ${fmtDay(i1)}, ${b.getUTCFullYear()}`;
  }
  const nw = t => `<span style="white-space:nowrap">${t}</span>`;
  const plural = (n, a, b) => `${F.int(n)} ${n === 1 ? a : (b || a + 's')}`;

  // ------------------------------------------------------------------ communities and sources
  const SRC = ['gs', 'gp', 'meta', 'board', 'org', 'ref'], ADS = ['gs', 'gp', 'meta', 'board'], OTHER = ['org', 'ref'], CHN = ADS;
  const NAME = { gs: 'Google Search', gp: 'Performance Max', meta: 'Meta', board: 'Billboards', org: 'Website & organic', ref: 'Referrals & walk-ins' };
  const LONG = { gs: 'Google Ads · Search', gp: 'Google Ads · Performance Max', meta: 'Meta · Facebook & Instagram', board: 'Billboard phone lines', org: 'Website & organic search', ref: 'Referrals & walk-ins' };
  const SHORTCH = { gs: 'Search', gp: 'PMax', meta: 'Meta', board: 'Billboard' };
  const REG = {}; L.regions.forEach(r => { REG[r.key] = r.name; });
  const CM = L.communities.map((c, i) => Object.assign({ i }, c));
  const BYID = {}; CM.forEach(c => { BYID[c.id] = c; });
  const ALL = CM.map(c => c.i);
  const inMetro = c => !!L.geo.points[c.id].m;

  // prefix sums per community: any date range sums in constant time
  const P = CM.map((c, ci) => {
    const f = L.funnel[ci], o = {};
    ['inq', 'tour', 'move'].forEach(st => { o[st] = {}; SRC.forEach(s => { const str = f[st][s], a = new Int32Array(N + 1); for (let i = 0; i < N; i++) a[i + 1] = a[i] + str.charCodeAt(i) - 48; o[st][s] = a; }); });
    o.occ = new Int32Array(N);
    let v = c.occ_start;
    for (let i = 0; i < N; i++) {
      let mi = 0; SRC.forEach(s => { mi += f.move[s].charCodeAt(i) - 48; });
      v += mi - (f.out.charCodeAt(i) - 48); o.occ[i] = v;
    }
    const a = L.ads[ci];
    o.ads = {};
    Object.keys(a).forEach(k => { o.ads[k] = {}; Object.keys(a[k]).forEach(m => { const arr = a[k][m], pre = new Float64Array(N + 1); for (let i = 0; i < N; i++) pre[i + 1] = pre[i] + arr[i]; o.ads[k][m] = pre; }); });
    return o;
  });
  const rs = (pre, i0, i1) => pre[i1 + 1] - pre[i0];

  function roll(ids, i0, i1) {
    const t = { ids, n: ids.length, units: 0, spend: {}, imps: {}, clicks: {}, inq: {}, tour: {}, move: {}, occEnd: 0, occStart: 0, nBoard: 0 };
    CHN.forEach(k => { t.spend[k] = 0; t.imps[k] = 0; t.clicks[k] = 0; });
    SRC.forEach(s => { t.inq[s] = 0; t.tour[s] = 0; t.move[s] = 0; });
    ids.forEach(ci => {
      const c = CM[ci], p = P[ci];
      t.units += c.units;
      if (c.board) t.nBoard++;
      SRC.forEach(s => { t.inq[s] += rs(p.inq[s], i0, i1); t.tour[s] += rs(p.tour[s], i0, i1); t.move[s] += rs(p.move[s], i0, i1); });
      t.occEnd += p.occ[i1]; t.occStart += i0 > 0 ? p.occ[i0 - 1] : c.occ_start;
      Object.keys(p.ads).forEach(k => { t.spend[k] += rs(p.ads[k].spend, i0, i1) / 100; t.imps[k] += rs(p.ads[k].imps, i0, i1); if (p.ads[k].clicks) t.clicks[k] += rs(p.ads[k].clicks, i0, i1); });
    });
    const sumK = (o, ks) => ks.reduce((a, k) => a + o[k], 0);
    t.spendAll = sumK(t.spend, CHN); t.impsAll = sumK(t.imps, CHN);
    ['inq', 'tour', 'move'].forEach(st => { const a = sumK(t[st], ADS), b = sumK(t[st], OTHER); t[st].ads = a; t[st].other = b; t[st].all = a + b; });
    t.cpi = t.inq.ads ? t.spendAll / t.inq.ads : null;
    t.paidShare = t.inq.all ? t.inq.ads / t.inq.all : 0;
    t.occ = t.units ? t.occEnd / t.units : 0; t.occS = t.units ? t.occStart / t.units : 0;
    t.tourRate = t.inq.ads ? t.tour.ads / t.inq.ads : null;
    return t;
  }

  // ------------------------------------------------------------------ scope (all / region / community)
  function scopeOf(key) {
    let sc;
    if (key && key.startsWith('r-') && REG[key.slice(2)]) {
      const r = key.slice(2);
      sc = { type: 'region', key, region: r, label: REG[r], ids: CM.filter(c => c.region === r).map(c => c.i) };
    } else if (key && key.startsWith('c-') && BYID[key.slice(2)]) {
      const c = BYID[key.slice(2)];
      sc = { type: 'comm', key, comm: c, region: c.region, label: c.name, ids: [c.i] };
    } else sc = { type: 'all', key: 'all', label: 'All communities', ids: ALL.slice() };
    return sc;
  }

  const cache = {}, rowCache = {};
  function rowsFor(i0, i1) {
    const k = i0 + '-' + i1;
    if (!rowCache[k]) rowCache[k] = CM.map(c => roll([c.i], i0, i1));
    return rowCache[k];
  }
  function ctxFor(key, i0, i1) {
    const ck = key + '|' + i0 + '-' + i1;
    if (cache[ck]) return cache[ck];
    const sc = scopeOf(key);
    const mk = (a, b) => ({ i0: a, i1: b, len: b - a + 1, label: period(a, b), t: roll(sc.ids, a, b) });
    const r = mk(i0, i1);
    r.sc = sc;
    let p0 = i0 - r.len, p1 = i0 - 1;
    if (D[i0].slice(8) === '01' && (!D[i1 + 1] || D[i1 + 1].slice(8) === '01')) {
      const n = (+D[i1].slice(0, 4) - +D[i0].slice(0, 4)) * 12 + (+D[i1].slice(5, 7) - +D[i0].slice(5, 7)) + 1;
      p0 = i0; for (let k = 0; k < n && p0 > 0; k++) { p0--; while (p0 > 0 && D[p0].slice(8) !== '01') p0--; }
      if (p0 === i0) p0 = -1;
    }
    r.prev = p0 >= 0 && p1 >= p0 ? mk(p0, p1) : null;
    r.rows = rowsFor(i0, i1);
    r.company = roll(ALL, i0, i1);
    cache[ck] = r;
    return r;
  }

  // ------------------------------------------------------------------ state
  const PRESETS = [
    { key: 'all', label: 'Jun – Nov', i0: AS, i1: AE },
    ...[5, 6, 7, 8, 9, 10].map(m => { const ds = D.map((d, i) => [d, i]).filter(([d]) => +d.slice(5, 7) === m + 1); return { key: MON[m].toLowerCase(), label: MON[m], i0: ds[0][1], i1: ds[ds.length - 1][1] }; }),
    { key: 'l30', label: 'Last 30 days', i0: AE - 29, i1: AE },
    { key: 'l7', label: 'Last 7 days', i0: AE - 6, i1: AE },
  ];
  const state = { view: 'dashboard', tab: 'overview', preset: 'all', i0: AS, i1: AE, grain: 'auto', slide: 0, loc: 'all', mapMetric: 'paid' };
  const R = () => ctxFor(state.loc, state.i0, state.i1);
  const grainOf = r => state.grain === 'auto' ? (r.len > 45 ? 'week' : 'day') : state.grain;

  let scopeEl = null;
  function COL() {
    const host = scopeEl && scopeEl.isConnected ? scopeEl : document.documentElement;
    const cs = getComputedStyle(host), g = k => cs.getPropertyValue(k).trim();
    const inSheet = !!(host.closest && host.closest('.sheet'));
    const dark = !inSheet && document.documentElement.dataset.theme === 'dark';
    return {
      gs: g('--s-gs'), gp: g('--s-gp'), meta: g('--s-meta'), board: g('--s-board'), org: g('--s-org'), ref: g('--s-refl'),
      ads: g('--s-ads'), base: g('--s-ref'), dark,
      seq: dark ? ['#2c3a5c', '#2f5a99', '#3f8ee6', '#86b6ef', '#cfe3fb'] : ['#cfdff5', '#93bbee', '#5592e0', '#2a68bd', '#123f80'],
      good: dark ? '#173b2a' : '#dcf2e5', bad: dark ? '#4a2a22' : '#fbe1d6',
    };
  }

  // ------------------------------------------------------------------ buckets
  function buckets(i0, i1, grain) {
    const out = [];
    if (grain === 'day') { for (let i = i0; i <= i1; i++) out.push({ i0: i, i1: i, label: fmtDay(i), long: WDF[wday(i)] + ', ' + fmtDay(i, true) }); return out; }
    if (grain === 'month') {
      let s = i0;
      while (s <= i1) { let e = s; while (e < i1 && D[e + 1].slice(5, 7) === D[s].slice(5, 7)) e++; const m = +D[s].slice(5, 7) - 1; out.push({ i0: s, i1: e, label: MON[m], long: MONF[m] + ' ' + D[s].slice(0, 4) + (e - s + 1 < 28 ? ` (to ${fmtDay(e)})` : '') }); s = e + 1; }
      return out;
    }
    let s = i0;
    while (s <= i1) {
      let e = s; while (e < i1 && wday(e + 1) !== 0) e++;
      out.push({ i0: s, i1: e, label: fmtDay(s), long: 'Week of ' + period(s, e) + ((e - s + 1) < 7 ? ` (${e - s + 1} days)` : '') });
      s = e + 1;
    }
    return out;
  }
  const grainWord = r => grainOf(r) === 'day' ? 'per day' : 'per day, weekly average';
  function monthTicks(bk) {
    if (bk.length <= 10) return null;
    const out = [0];
    bk.forEach((b, i) => { if (i && dt(b.i0).getUTCMonth() !== dt(bk[i - 1].i0).getUTCMonth()) out.push(i); });
    if (out.length < 3) return null;
    if (out[1] - out[0] < 3) out.splice(0, 1);
    return out;
  }

  // ------------------------------------------------------------------ html helpers
  function card(host, title, sub, inner, o) {
    o = o || {};
    host.innerHTML = (o.bare ? '' : `<div class="card-h"><h3>${title}</h3>${sub ? `<p class="card-sub">${sub}</p>` : ''}</div>`) + inner;
  }
  function legend(items) {
    return `<div class="legend">${items.map(([c, l, kind]) => `<span class="lg"><i class="${kind || ''}" style="${kind === 'dash' ? 'border-color' : 'background'}:${c}"></i>${esc(l)}</span>`).join('')}</div>`;
  }
  function delta(cur, prev, tone, vsLabel) {
    if (prev == null || !isFinite(prev) || cur == null || prev === 0) return '';
    const d = cur / prev - 1;
    if (Math.abs(d) < 0.0005) return `<div class="delta flat">No change <span class="vs">vs ${esc(vsLabel)}</span></div>`;
    const up = d > 0;
    const cls = tone === 'neutral' ? 'flat' : ((up && tone === 'up-good') || (!up && tone === 'up-bad') ? 'good' : 'bad');
    return `<div class="delta ${cls}"><span aria-hidden="true">${up ? '▲' : '▼'}</span> ${Math.abs(d * 100).toFixed(1)}% <span class="vs">vs ${esc(vsLabel)}</span></div>`;
  }
  function kpiRow(host, r, tiles, o) {
    o = o || {};
    const list = o.n ? tiles.slice(0, o.n) : tiles;
    const head = o.noHead ? '' : `<p class="kpi-head"><b>${esc(o.head || 'Key numbers')}</b> · ${esc(r.sc.label)} · ${esc(r.label)}${r.prev && !o.noCompare ? ` · arrows compare with ${esc(r.prev.label)}` : ''}</p>`;
    host.innerHTML = head + `<div class="kpis${list.length === 3 ? ' cols-3' : ''}">${list.map(t => `
      <div class="kpi"><div class="kpi-label">${esc(t.label)}</div>${t.html || `<div class="kpi-value">${t.value}</div>`}${t.delta || ''}${t.note ? `<div class="kpi-note">${t.note}</div>` : ''}</div>`).join('')}</div>` + (o.after || '');
  }
  const vsPrev = (r, cur, prev, tone) => r.prev ? delta(cur, prev, tone, 'previous period') : '';
  const cName = (c, o) => o && o.print ? `<b>${esc(c.name)}</b>` : `<span class="cname">${o && o.noBtn ? `<b>${esc(c.name)}</b>` : `<button class="linkbtn" data-open="c-${c.id}">${esc(c.name)}</button>`}<small>${esc(c.city)}, ${esc(c.state)}${o && o.region ? ' · ' + esc(REG[c.region]) : ''}</small></span>`;
  const usdOr = v => v == null ? dash : F.usd(v);
  function months(r) {
    const a = D[r.i0], b = D[r.i1], next = D[r.i1 + 1];
    if (a.slice(8) !== '01' || (next && next.slice(8) !== '01')) return 0;
    return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)) + 1;
  }
  const perMonth = (v, r) => v / r.len * 30.44;

  // ------------------------------------------------------------------ headline
  function answerText(r) {
    const t = r.t, sc = r.sc;
    return `<strong>${esc(sc.label)} · ${esc(r.label)}:</strong> ${F.usd(t.spendAll)} in paid advertising` +
      (sc.type === 'comm' ? '' : ` across ${plural(t.n, 'community', 'communities')}`) + ' (sample budget). ' +
      `<strong>${F.int(t.inq.all)} inquiries</strong> came in from all sources, <strong>${F.int(t.inq.ads)}</strong> of them from paid ads. ` +
      `<strong>${F.int(t.move.all)} move-ins</strong> from all sources.`;
  }
  function chanStats(t) {
    return CHN.filter(k => t.spend[k] > 0).map(k => ({
      k, spend: t.spend[k], imps: t.imps[k], clicks: t.clicks[k], inq: t.inq[k], tour: t.tour[k], move: t.move[k],
      cpi: t.inq[k] ? t.spend[k] / t.inq[k] : null,
      ctr: t.imps[k] && t.clicks[k] ? t.clicks[k] / t.imps[k] : null, cpc: t.clicks[k] ? t.spend[k] / t.clicks[k] : null,
      tourRate: t.inq[k] ? t.tour[k] / t.inq[k] : null,
    }));
  }

  // ------------------------------------------------------------------ blocks
  const B = {};
  B.answer = (h, r) => { h.innerHTML = `<p class="answer">${answerText(r)}</p>`; };

  B.kpisOverview = (h, r, o) => {
    const t = r.t, p = r.prev ? r.prev.t : null, m = months(r);
    const spendNote = r.sc.type === 'comm'
      ? CHN.filter(k => t.spend[k]).map(k => nw(esc(SHORTCH[k]) + ' ' + F.usdK(t.spend[k]))).join(' · ') + `<br>Sample budget: ${F.usd(BUDGET)} a month`
      : `Sample budget: ${F.usd(BUDGET)} per community a month · ${plural(t.n, 'community', 'communities')}` + (m >= 2 ? ` · ${nw(F.usdK(t.spendAll / m) + ' a month')}` : '');
    const ks = (num, lab, d) => `<div class="ks"><span class="ks-num">${num}</span><span class="ks-lab">${lab}</span>${d || ''}</div>`;
    kpiRow(h, r, [
      { label: 'Ad investment', value: F.usd(t.spendAll), delta: vsPrev(r, t.spendAll, p && p.spendAll, 'neutral'), note: spendNote },
      { label: 'Inquiries', html: `<div class="kpi-split">${ks(F.int(t.inq.ads), 'From paid ads', vsPrev(r, t.inq.ads, p && p.inq.ads, 'up-good'))}${ks(F.int(t.inq.all), 'Total, all sources', vsPrev(r, t.inq.all, p && p.inq.all, 'up-good'))}</div>`,
        note: `Paid ads were ${F.pct(t.paidShare, 0)} of all inquiries` },
      { label: 'Total move-ins (all sources)', value: F.int(t.move.all), delta: vsPrev(r, t.move.all, p && p.move.all, 'up-good'), note: 'Every move-in in the period, whatever the lead source: paid ads, website, referrals or walk-ins' },
    ], Object.assign({ after: o.noContext ? '' : `<p class="ctx-line"><b>Context</b> · Occupancy ${F.pct(t.occ)} at ${fmtDay(r.i1, true)} (${F.pct(t.occS)} at the start of the period) · ${F.int(t.units)} units</p>` }, o));
  };

  B.investment = (h, r, o) => {
    const c = COL(), t = r.t;
    const rows = CHN.filter(k => t.spend[k] > 0).map(k => ({ label: LONG[k].replace(' phone lines', ''), value: t.spend[k], display: `${F.usd(t.spend[k])} · ${F.pct(t.spend[k] / t.spendAll, 0)}`, color: c[k],
      sub: k === 'board' ? `${plural(t.nBoard, 'community', 'communities')} with a digital board within ${L.meta.board_max_miles} miles` : '' }));
    card(h, 'Ad investment by channel', `${esc(r.sc.label)} · ${esc(r.label)}`, '<div class="hbars"></div>' +
      (o.bare ? '' : `<p class="note">Illustrative sample budget, not Lifespark’s actual budget: ${F.usd(BUDGET)} per community a month. With a board nearby: Search ${F.usdK(L.meta.split_board.gs)}, PMax ${F.usdK(L.meta.split_board.gp)}, Meta ${F.usdK(L.meta.split_board.meta)}, billboard ${F.usdK(L.meta.split_board.board)}. Without: Search ${F.usdK(L.meta.split_no_board.gs)}, PMax ${F.usdK(L.meta.split_no_board.gp)}, Meta ${F.usdK(L.meta.split_no_board.meta)}.</p>`), o);
    C.hbars(h.querySelector('.hbars'), { rows });
  };

  B.funnel = (h, r, o) => {
    const c = COL(), t = r.t;
    const rows = [['Inquiries', 'inq'], ['Tours', 'tour'], ['Move-ins', 'move']];
    const rate = (st0, st1, part) => t[st0][part] ? F.pct(t[st1][part] / t[st0][part], 0) : dash;
    const seg = (v, all, col) => all && v ? `<span class="fn-seg" style="width:${(v / all * 100).toFixed(2)}%;background:${col}"></span>` : '';
    let html = legend([[c.ads, 'Lead source: paid ads', 'box'], [c.ref, 'Other sources', 'box']]) + '<div class="funnel">';
    rows.forEach(([lab, st], k) => {
      if (k) html += `<div class="fn-row"><span></span><div class="fn-step">↓ ${rate(rows[k - 1][1], st, 'ads')} of paid-ad ${rows[k - 1][0].toLowerCase()} · ${rate(rows[k - 1][1], st, 'other')} of others</div></div>`;
      html += `<div class="fn-row"><span class="fn-label">${lab}</span><div class="fn-bar">${seg(t[st].ads, t[st].all, c.ads) + seg(t[st].other, t[st].all, c.ref)}</div>` +
        `<div class="fn-nums"><span>Paid ads <b>${F.int(t[st].ads)}</b> · Other <b>${F.int(t[st].other)}</b></span><span>Total <b>${F.int(t[st].all)}</b></span></div></div>`;
    });
    html += '</div>' + (o.bare || o.print ? '' : '<p class="note">Lead source is where the inquiry first came from, as recorded in the sales CRM.</p>');
    card(h, 'Inquiries, tours and move-ins', `${esc(r.sc.label)} · ${esc(r.label)} · split by lead source`, html, o);
  };

  B.trend = (h, r, o) => {
    const c = COL(), ids = r.sc.ids;
    const perDay = (b, part) => { const t = roll(ids, b.i0, b.i1); return t.inq[part] / (b.i1 - b.i0 + 1); };
    linesCard(h, r, o, {
      title: 'Inquiries over time', yFmt: (v, t) => t ? F.dec(v, 1) + ' per day' : F.dec(v, v && v < 10 && v % 1 ? 1 : 0),
      series: [{ name: 'Total, all sources', color: c.ads, fn: b => perDay(b, 'all') }, { name: 'From paid ads', color: c.gs, fn: b => perDay(b, 'ads') }],
    });
  };
  B.sources = (h, r, o) => {
    const c = COL(), t = r.t, col = { gs: c.gs, gp: c.gp, meta: c.meta, board: c.board, org: c.org, ref: c.ref };
    const rows = SRC.filter(k => t.inq[k] > 0 || OTHER.includes(k)).map(k => ({ label: (ADS.includes(k) ? 'Paid · ' : '') + LONG[k], value: t.inq[k], display: `${F.int(t.inq[k])} · ${F.pct(t.inq.all ? t.inq[k] / t.inq.all : 0, 0)}`, color: col[k] }));
    card(h, 'Inquiries by source', `${esc(r.sc.label)} · ${esc(r.label)} · total ${F.int(t.inq.all)}, from the sales CRM`, '<div class="hbars"></div>', o);
    C.hbars(h.querySelector('.hbars'), { rows });
  };

  // ---- map
  const METRICS = {
    paid: { label: 'Paid-ad inquiries', get: t => t.inq.ads, fmt: v => F.int(v) },
    total: { label: 'Total inquiries', get: t => t.inq.all, fmt: v => F.int(v) },
    move: { label: 'Move-ins (all sources)', get: t => t.move.all, fmt: v => F.int(v) },
    occ: { label: 'Occupancy', get: t => t.occ, fmt: v => F.pct(v, 0) },
  };
  function commTip(r) {
    return p => {
      const c = BYID[p.id], t = r.rows[c.i];
      return `<div class="tip-title">${esc(c.name)}</div><div class="tip-sub">${esc(c.city)}, ${esc(c.state)} · ${esc(REG[c.region])}</div>` +
        C.tipRow('', 'Ad investment', F.usd(t.spendAll)) + C.tipRow('', 'Paid-ad inquiries', F.int(t.inq.ads)) + C.tipRow('', 'Total inquiries', F.int(t.inq.all)) +
        C.tipRow('', 'Move-ins (all sources)', F.int(t.move.all)) + C.tipRow('', 'Occupancy', F.pct(t.occ)) +
        `<div class="tip-sub">${esc(r.label)}${p.click ? ' · click to open' : ''}</div>`;
    };
  }
  function drawCommMap(host, r, o) {
    const c = COL(), sc = r.sc, inScope = new Set(sc.ids), M = METRICS[o.bare || o.print ? 'paid' : state.mapMetric];
    const vals = CM.map(cc => M.get(r.rows[cc.i])), lo = Math.min(...vals), hi = Math.max(...vals);
    const col = v => C.interp(c.seq, hi > lo ? (v - lo) / (hi - lo) : 0.5);
    const pts = CM.map(cc => {
      const g = L.geo.points[cc.id];
      return { id: cc.id, name: cc.name, m: g.m, s: g.s, color: col(M.get(r.rows[cc.i])), sel: sc.type === 'comm' && sc.comm.id === cc.id, dim: sc.type === 'region' && !inScope.has(cc.i), click: !o.bare };
    });
    const mh = host.querySelector('.map-host');
    C.commMap(mh, {
      geo: L.geo, points: pts, label: 'Map of Lifespark communities', maxHeight: o.mh || 560, sideMaxHeight: o.smh, metroLabel: `Twin Cities area (${CM.filter(inMetro).length})`,
      tip: commTip(r), onClick: o.bare ? null : p => openScope('c-' + p.id),
    });
    const lg = document.createElement('div');
    lg.className = 'map-legend';
    lg.innerHTML = `<div class="ml-group"><span class="ml-title">${esc(M.label)}, ${esc(r.label)}</span><span class="ramp-legend"><span>${M.fmt(lo)}</span><span class="ramp" style="background:linear-gradient(90deg,${c.seq.join(',')})"></span><span>${M.fmt(hi)}</span></span></div>` +
      (sc.type === 'comm' ? '<div class="ml-group"><span class="lg"><i class="pt-sel"></i>Selected</span></div>' : '') + (sc.type === 'region' ? `<div class="ml-group"><span class="lg"><i class="pt-dot"></i>${esc(sc.label)}; others faded</span></div>` : '') +
      `<p class="map-note">Twin Cities area on the left; the rest of Minnesota and Wisconsin on the right.</p>`;
    mh.querySelector('.cmap-b').appendChild(lg);
  }
  B.map = (h, r, o) => {
    const seg = o.bare || o.print ? '' : `<div class="seg map-seg" role="group" aria-label="Color the map by">${Object.entries(METRICS).map(([k, m]) => `<button data-m="${k}" class="${state.mapMetric === k ? 'on' : ''}" aria-pressed="${state.mapMetric === k}">${esc(m.label)}</button>`).join('')}</div>`;
    card(h, 'Communities on the map', `${esc(r.label)} · each dot is a community, colored by ${esc(METRICS[o.bare || o.print ? 'paid' : state.mapMetric].label.toLowerCase())}${o.bare || o.print ? '' : '; click one to open it'}`, seg + '<div class="map-host"></div>', o);
    drawCommMap(h, r, o);
    h.querySelectorAll('.map-seg button').forEach(b => b.addEventListener('click', () => { state.mapMetric = b.dataset.m; scopeEl = h; B.map(h, r, o); }));
  };

  B.compare = (h, r, o) => {
    const c = r.sc.comm, t = r.rows[c.i], comp = r.company, n = CM.length;
    const rankOf = fn => { const vals = ALL.map(i => fn(r.rows[i])).sort((a, b) => b - a); return `#${vals.indexOf(fn(t)) + 1} of ${n}`; };
    const rows = [
      { m: 'Ad investment', a: F.usd(t.spendAll), b: F.usd(comp.spendAll / n), k: dash },
      { m: 'Paid-ad inquiries', a: F.int(t.inq.ads), b: F.dec(comp.inq.ads / n, 0), k: rankOf(x => x.inq.ads) },
      { m: 'Total inquiries', a: F.int(t.inq.all), b: F.dec(comp.inq.all / n, 0), k: rankOf(x => x.inq.all) },
      { m: 'Tours', a: F.int(t.tour.all), b: F.dec(comp.tour.all / n, 0), k: rankOf(x => x.tour.all) },
      { m: 'Move-ins', a: F.int(t.move.all), b: F.dec(comp.move.all / n, 1), k: rankOf(x => x.move.all) },
      { m: 'Occupancy', a: F.pct(t.occ), b: F.pct(comp.occ), k: rankOf(x => x.occ) },
    ];
    card(h, `How ${esc(c.name)} compares`, `${esc(r.label)} · against the average of all ${n} communities · tours and move-ins from all sources · rank 1 = most`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), { noSort: true, compact: true, rows, columns: [{ key: 'm', label: 'Measure' }, { key: 'a', label: 'This community', num: 1 }, { key: 'b', label: 'Average', num: 1 }, { key: 'k', label: 'Rank', num: 1 }] });
  };

  function linesCard(h, r, o, spec) {
    const bk = spec.bk || buckets(r.i0, r.i1, grainOf(r));
    const items = spec.series.map(s => [s.color, s.name]);
    card(h, spec.title, spec.sub || `${esc(r.sc.label)} · ${esc(r.label)} · ${grainWord(r)}`, (items.length > 1 ? legend(items) : '') + '<div class="chart"></div>' + (spec.note ? `<p class="note">${spec.note}</p>` : ''), o);
    C.lines(h.querySelector('.chart'), {
      label: spec.title, labels: bk.map(b => b.label), height: o.h || spec.h || 260, yFmt: spec.yFmt,
      xFmt: (i, long) => long ? bk[i].long : bk[i].label,
      series: spec.series.map(s => ({ name: s.name, color: s.color, area: !spec.noArea, dots: spec.dots, values: bk.map(b => s.fn(b)) })),
      xTicks: spec.xTicks !== undefined ? spec.xTicks : monthTicks(bk),
    });
  }

  // ---- Communities tab
  function tableScope(r) { return r.sc.type === 'comm' ? scopeOf('r-' + r.sc.region) : r.sc; }
  B.kpisComms = (h, r, o) => {
    const sc = tableScope(r), t = roll(sc.ids, r.i0, r.i1), n = sc.ids.length;
    const rr = Object.assign({}, r, { sc });
    kpiRow(h, rr, [
      { label: 'Communities', value: F.int(n), note: `${F.int(t.units)} units · ${plural(t.nBoard, 'community', 'communities')} with a billboard` },
      { label: 'Paid-ad inquiries per community', value: F.dec(perMonth(t.inq.ads / n, r), 0), note: 'Average a month' },
      { label: 'Total inquiries per community', value: F.dec(perMonth(t.inq.all / n, r), 0), note: 'Average a month, all sources' },
      { label: 'Move-ins per community', value: F.dec(perMonth(t.move.all / n, r), 1), note: 'Average a month, all sources' },
    ], Object.assign({ noCompare: true, head: r.sc.type === 'comm' ? `${REG[r.sc.region]}, where ${r.sc.label} is` : 'Communities' }, o));
  };
  B.scorecard = (h, r, o) => {
    const sc = tableScope(r);
    let ids = sc.ids.slice();
    if (o.part) { ids.sort((a, b) => CM[a].name.localeCompare(CM[b].name)); const half = Math.ceil(ids.length / 2); ids = o.part === 1 ? ids.slice(0, half) : ids.slice(half); }
    const rows = ids.map(i => { const c = CM[i], t = r.rows[i]; return { c, name: c.name, spend: t.spendAll, paid: t.inq.ads, inq: t.inq.all, tour: t.tour.all, move: t.move.all, occ: t.occ }; });
    const tot = roll(sc.ids, r.i0, r.i1);
    const sub = o.part ? `${esc(r.label)} · tours and move-ins are from all sources` : `${esc(sc.label)} · ${esc(r.label)} · ${o.bare ? '' : 'sort any column · click a name to open it · '}tours and move-ins are from all sources`;
    card(h, o.part ? `Every community, ${o.part === 1 ? 'A–' + rows[rows.length - 1].name.slice(0, 1) : rows[0].name.slice(0, 1) + '–Z'}` : 'Community scorecard', sub, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), {
      rows, sort: o.part ? null : { key: 'inq', dir: -1 }, noSort: !!(o.bare || o.print), compact: !!(o.bare || o.print),
      rowAttr: x => `data-c="${x.c.id}"${r.sc.type === 'comm' && r.sc.comm.id === x.c.id ? ' class="sel-row"' : ''}`,
      total: o.part === 1 ? null : { name: `${sc.label}: ${sc.ids.length}`, spend: tot.spendAll, paid: tot.inq.ads, inq: tot.inq.all, tour: tot.tour.all, move: tot.move.all, occ: tot.occ },
      columns: [
        { key: 'name', label: 'Community', fmt: (v, x) => x.c ? cName(x.c, { noBtn: o.bare, print: o.print, region: sc.type === 'all' && !o.bare && !o.print }) : `<b>${esc(v)}</b>` },
        { key: 'spend', label: 'Ad investment', num: 1, fmt: F.usd },
        { key: 'paid', label: 'Paid-ad inquiries', num: 1, fmt: F.int },
        { key: 'inq', label: 'Total inquiries', num: 1, fmt: F.int },
        ...(o.compact ? [] : [{ key: 'tour', label: 'Tours', num: 1, fmt: F.int }]),
        { key: 'move', label: 'Move-ins', num: 1, fmt: F.int },
        { key: 'occ', label: 'Occupancy', num: 1, fmt: v => F.pct(v) },
      ],
    });
  };
  B.regions = (h, r, o) => {
    const rows = L.regions.map(rg => {
      const ids = CM.filter(c => c.region === rg.key).map(c => c.i), t = roll(ids, r.i0, r.i1);
      return { key: rg.key, name: rg.name, n: ids.length, spend: t.spendAll, paid: t.inq.ads, inq: t.inq.all, move: t.move.all };
    });
    const tot = r.company;
    card(h, 'By region', `${esc(r.label)} · move-ins from all sources · sample budget ${F.usdK(BUDGET)} per community a month${o.bare || o.print ? '' : ' · click a region to open it'}`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), {
      rows, sort: { key: 'inq', dir: -1 }, noSort: !!(o.bare || o.print), compact: true,
      rowAttr: x => (r.sc.region === x.key ? 'class="sel-row"' : ''),
      total: { name: `All ${CM.length}`, paid: tot.inq.ads, inq: tot.inq.all, move: tot.move.all },
      columns: [
        { key: 'name', label: 'Region', fmt: (v, x) => !x.key ? `<b>${esc(v)}</b>` : o.print ? `<b>${esc(v)}</b> <small class="nb">· ${x.n}</small>` : `<span class="cname">${o.bare ? `<b>${esc(v)}</b>` : `<button class="linkbtn" data-open="r-${x.key}">${esc(v)}</button>`}<small>${plural(x.n, 'community', 'communities')}</small></span>` },
        { key: 'paid', label: 'Paid-ad inquiries', num: 1, fmt: F.int },
        { key: 'inq', label: 'Total inquiries', num: 1, fmt: F.int },
        { key: 'move', label: 'Move-ins', num: 1, fmt: F.int }],
    });
  };

  // ---- Channels tab
  B.chanCards = (h, r, o) => {
    const c = COL(), t = r.t, list = chanStats(t);
    h.innerHTML = (o.noHead ? '' : `<p class="kpi-head"><b>By channel</b> · ${esc(r.sc.label)} · ${esc(r.label)}</p>`) + `<div class="chan-grid${list.length === 3 ? ' n3' : ''}">` + list.map(x => `
      <section class="chan" style="--c:${c[x.k]}"><div class="chan-h"><h3>${esc(NAME[x.k])}</h3><span>${F.pct(x.spend / t.spendAll, 0)} of ad investment</span></div>
      <dl class="chan-stats"><div><dt>Investment</dt><dd>${F.usd(x.spend)}</dd></div><div><dt>${x.k === 'board' ? 'Board calls' : 'Inquiries'}</dt><dd>${F.int(x.inq)}</dd></div>
      <div><dt>Impressions</dt><dd>${F.compact(x.imps)}</dd></div><div><dt>Cost per inquiry</dt><dd>${usdOr(x.cpi)}</dd></div></dl></section>`).join('') + '</div>';
  };
  B.chanTable = (h, r, o) => {
    const list = chanStats(r.t), t = r.t;
    card(h, 'Channel detail', `${esc(r.sc.label)} · ${esc(r.label)}`, '<div class="t"></div>' + (o.bare || o.lean ? '' : `<p class="note">Billboards have no clicks; their inquiries are calls to the phone number shown only on the board. Plays: an 8-second spot every 96 seconds, ${F.int(L.meta.plays_day)} a day.</p>`), o);
    C.table(h.querySelector('.t'), {
      rows: list.map(x => Object.assign({ name: NAME[x.k] }, x)), sort: { key: 'spend', dir: -1 }, noSort: !!(o.bare || o.print), compact: !!(o.bare || o.print),
      total: { name: 'All paid ads', spend: t.spendAll, imps: t.impsAll, inq: t.inq.ads, cpi: t.cpi, tourRate: t.tourRate },
      columns: [
        { key: 'name', label: 'Channel' }, { key: 'spend', label: 'Investment', num: 1, fmt: F.usd }, { key: 'imps', label: 'Impressions', num: 1, fmt: v => F.compact(v) },
        ...(o.bare || o.lean ? [] : [{ key: 'ctr', label: 'Click rate', num: 1, fmt: v => v == null ? dash : F.pct(v, 2) }, { key: 'cpc', label: 'Cost / click', num: 1, fmt: v => v == null ? dash : F.usd2(v) }]),
        { key: 'inq', label: 'Inquiries', num: 1, fmt: F.int }, { key: 'cpi', label: 'Cost / inquiry', num: 1, fmt: usdOr },
        { key: 'tourRate', label: 'Toured', num: 1, fmt: v => v == null ? dash : F.pct(v, 0) }],
    });
  };
  B.chanTrend = (h, r, o) => {
    const c = COL(), ids = r.sc.ids;
    const g = r.len > 70 ? 'month' : r.len > 14 ? 'week' : 'day';
    const bk = buckets(r.i0, r.i1, g), ks = CHN.filter(k => r.t.spend[k] > 0);
    card(h, 'Paid-ad inquiries by channel', `${esc(r.sc.label)} · ${esc(r.label)} · per ${g}`, legend(ks.map(k => [c[k], NAME[k], 'box'])) + '<div class="chart"></div>', o);
    const vals = bk.map(b => roll(ids, b.i0, b.i1));
    C.bars(h.querySelector('.chart'), {
      label: 'Paid-ad inquiries by channel', labels: bk.map(b => b.label), height: o.h || 260, yFmt: v => F.int(v),
      series: ks.map(k => ({ name: NAME[k], color: c[k], values: vals.map(t => t.inq[k]) })),
      partial: bk.map(b => g === 'week' ? b.i1 - b.i0 < 6 : g === 'month' ? b.i1 - b.i0 < 27 : false),
      tip: i => `<div class="tip-title">${esc(bk[i].long)}</div>` + ks.map(k => C.tipRow(c[k], NAME[k], F.int(vals[i].inq[k]))).join('') + C.tipRow('', 'All paid ads', F.int(vals[i].inq.ads)),
    });
  };
  B.chanWhere = (h, r, o) => {
    const c = COL();
    const isComm = r.sc.type === 'comm';
    const groups = r.sc.type === 'all' ? L.regions.map(rg => ({ name: rg.name, ids: CM.filter(x => x.region === rg.key).map(x => x.i) }))
      : (isComm ? [{ name: r.sc.label, ids: r.sc.ids }, { name: `All ${CM.length} communities`, ids: ALL }] : r.sc.ids.map(i => ({ name: CM[i].name, ids: [i] })));
    const avg = {}; CHN.forEach(k => { const t = r.company; avg[k] = t.inq[k] ? t.spend[k] / t.inq[k] : null; });
    const rows = groups.map(gp => { const t = roll(gp.ids, r.i0, r.i1), o2 = { name: gp.name }; CHN.forEach(k => { o2[k] = t.spend[k] > 0 ? (t.inq[k] ? t.spend[k] / t.inq[k] : Infinity) : null; }); return o2; });
    const cell = () => v => v == null ? `<span class="muted">${dash}</span>` : v === Infinity ? '<span class="muted">No inquiries</span>' : F.usd(v);
    card(h, 'Cost per inquiry by channel', `${esc(r.label)} · shaded green when under the all-community average for that channel, orange when over`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), {
      rows, noSort: !!(o.bare || o.print) || isComm, sort: isComm ? null : { key: 'gs', dir: 1 }, compact: true,
      columns: [{ key: 'name', label: r.sc.type === 'all' ? 'Region' : 'Community' }].concat(CHN.map(k => ({ key: k, label: SHORTCH[k], num: 1, fmt: cell(k) }))),
      after: el => {
        el.querySelectorAll('tbody tr').forEach(tr => {
          const name = tr.querySelector('th').textContent, row = rows.find(x => x.name === name);
          CHN.forEach((k, ki) => {
            const v = row[k], td = tr.children[ki + 1];
            if (v == null || !avg[k]) return;
            if (v === Infinity || v > avg[k] * 1.1) td.style.background = c.bad; else if (v < avg[k] * 0.9) td.style.background = c.good;
          });
        });
      },
    });
  };
  B.boards = (h, r, o) => {
    const ids = r.sc.ids.filter(i => CM[i].board);
    if (!ids.length) {
      card(h, 'Billboards', esc(r.label), `<p class="empty">No digital board in our inventory sits within ${L.meta.board_max_miles} miles of ${r.sc.type === 'comm' ? 'this community' : 'these communities'}, so the billboard share of the sample budget goes to Google and Meta.</p>`, o);
      return;
    }
    const rows = ids.map(i => { const c = CM[i], t = r.rows[i]; return { c, name: c.name, where: c.board.where, miles: c.board.miles, imps: t.imps.board, calls: t.inq.board, tours: t.tour.board }; });
    const lim = o.limit ? rows.sort((a, b) => b.calls - a.calls).slice(0, o.limit) : rows;
    card(h, 'Billboards near each community', `${esc(r.label)} · ${ids.length} of ${r.sc.ids.length} communities have a digital board within ${L.meta.board_max_miles} miles${o.limit && rows.length > o.limit ? ` · top ${o.limit} by calls` : ''}`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), {
      rows: lim, sort: { key: 'calls', dir: -1 }, noSort: !!(o.bare || o.print), compact: !!(o.bare || o.print),
      columns: [
        { key: 'name', label: 'Community', fmt: (v, x) => cName(x.c, { noBtn: o.bare, print: o.print }) },
        { key: 'where', label: 'Board', fmt: (v, x) => `<span class="cname"><span>${esc(x.c.board.where)}</span><small>${esc(x.c.board.city)} · ${esc(x.c.board.operator)}</small></span>` },
        { key: 'miles', label: 'Miles away', num: 1, fmt: v => F.dec(v, 1) }, ...(o.print ? [] : [{ key: 'imps', label: 'Impressions', num: 1, fmt: v => F.compact(v) }]),
        { key: 'calls', label: 'Calls', num: 1, fmt: F.int }, { key: 'tours', label: 'Tours', num: 1, fmt: F.int }],
    });
  };

  // ------------------------------------------------------------------ layouts
  const att = o => o ? ` data-o='${JSON.stringify(o)}'` : '';
  const blk = (name, cls, o) => `<section class="card ${cls || ''}" data-b="${name}"${att(o)}></section>`;
  const div = (name, cls, o) => `<div class="${cls || ''}" data-b="${name}"${att(o)}></div>`;
  const TABS = {
    overview: () => div('answer', 'answer-host') + div('kpisOverview', 'kpi-host') + `<div class="grid">
      ${blk('investment', 'span-5')}${blk('trend', 'span-7')}
      ${blk('sources', 'span-5')}${blk('funnel', 'span-7')}
      ${blk('map', 'span-7')}${R().sc.type === 'comm' ? blk('compare', 'span-5') : blk('regions', 'span-5')}</div>`,
    communities: () => div('kpisComms', 'kpi-host') + `<div class="grid">
      ${blk('map', 'span-7')}${blk('regions', 'span-5')}
      ${blk('scorecard', 'span-12')}</div>`,
    channels: () => div('chanCards', 'kpi-host') + `<div class="grid">
      ${blk('chanTable', 'span-12')}
      ${blk('chanTrend', 'span-6')}${blk('chanWhere', 'span-6')}
      ${blk('boards', 'span-12')}</div>`,
  };

  function mount(root) {
    const r = R();
    root.querySelectorAll('[data-b]').forEach(host => {
      const fn = B[host.dataset.b];
      let o = {}; try { o = host.dataset.o ? JSON.parse(host.dataset.o) : {}; } catch (e) { /* ignore */ }
      scopeEl = host;
      try { fn(host, r, o); } catch (e) { console.error('block failed', host.dataset.b, e); host.innerHTML = '<p class="note">This part could not be drawn.</p>'; }
    });
  }

  // ------------------------------------------------------------------ slides
  const titleSub = r => r.sc.type === 'all' ? `${CM.length} senior living communities · Minnesota & Wisconsin` : r.sc.type === 'region' ? `${r.sc.ids.length} communities · ${esc(r.sc.label)}` : `${esc(r.sc.comm.city)}, ${esc(r.sc.comm.state)} · ${esc(REG[r.sc.region])}`;
  const titleName = r => r.sc.type === 'all' ? 'Lifespark' : r.sc.type === 'region' ? `Lifespark · ${esc(r.sc.label)}` : esc(r.sc.label);
  const slideHead = (k) => `<div class="slide-top"><span class="st-logo"><img src="${LOGO}" alt=""></span><span class="st-brand">Saint Paul Agency</span><span class="st-kicker">${esc(k)}</span><span class="pill sample">Sample data</span></div>`;
  const SAMPLE_PILL = 'Sample data · illustrative budget, not a promised result';
  function slideDefs(r) {
    const nb = { bare: 1, noHead: 1 };
    return [
      { cls: 'title', html: `<div class="title-wrap"><span class="t-logo"><img src="${LOGO}" alt="Saint Paul Agency"></span><div><div class="t-eyebrow">Advertising and business results</div><h2>${titleName(r)}</h2><div class="t-sub">${titleSub(r)}</div><div class="t-period">${esc(r.label)}</div><div class="t-by">Prepared by Saint Paul Agency</div></div></div><span class="pill sample t-pill">${SAMPLE_PILL}</span>` },
      { k: 'Summary', title: 'The headline', body: div('answer') + div('kpisOverview', 'kpi-host', Object.assign({ noContext: 1 }, nb)) },
      { k: 'Ad investment', title: 'Where the budget goes and what came in', body: `<div class="cols-2">${div('investment', 'panel', { bare: 1 })}${div('trend', 'panel', { bare: 1, h: 300 })}</div>` },
      { k: 'Inquiries', title: 'Inquiries by source, through to move-ins', body: `<div class="cols-2">${div('sources', 'panel', { bare: 1 })}${div('funnel', 'panel', { bare: 1 })}</div>` },
      { k: 'Communities', title: r.sc.type === 'comm' ? 'Where it sits' : 'Every community on the map', body: div('map', 'panel', { bare: 1, mh: 470, smh: 300 }) },
      { k: 'Communities', title: r.sc.type === 'comm' ? 'How it compares' : 'By region', body: div(r.sc.type === 'comm' ? 'compare' : 'regions', 'panel', { bare: 1 }) },
      { k: 'Channels', title: 'Each paid channel', body: div('chanCards', '', nb) },
      { k: 'Channels', title: 'Channel detail', body: div('chanTable', 'panel', { bare: 1 }) + div('chanTrend', 'panel', { bare: 1, h: 190 }) },
      { k: 'Billboards', title: 'Billboards near the communities', body: div('boards', 'panel', { bare: 1, limit: 7 }) },
      { cls: 'end', html: `<div class="title-wrap"><span class="t-logo"><img src="${LOGO}" alt="Saint Paul Agency"></span><div><h2>Thank you</h2><div class="t-sub">Every view works for the whole company, a region or one community.</div><div class="t-by">Saint Paul Agency · saintpaulagency.com</div></div></div><span class="pill sample t-pill">${SAMPLE_PILL}</span>` },
    ];
  }
  function renderSlide() {
    const r = R(), defs = slideDefs(r), n = defs.length;
    state.slide = Math.max(0, Math.min(n - 1, state.slide));
    const s = defs[state.slide];
    const stage = document.getElementById('stage');
    stage.innerHTML = s.html ? `<section class="slide ${s.cls}">${s.html}</section>` :
      `<section class="slide ${s.cls || ''}">${slideHead(s.k)}<h2 class="slide-title">${esc(s.title)}</h2><p class="slide-sub">${esc(r.sc.label)} · ${esc(r.label)}</p><div class="slide-body">${s.body}</div><div class="slide-foot"><span>Lifespark · Sample data, illustrative budget</span><span>${state.slide + 1} / ${n}</span></div></section>`;
    mount(stage);
    document.getElementById('slideCount').textContent = `${state.slide + 1} / ${n}`;
    document.getElementById('slideList').innerHTML = defs.map((d, k) => `<button class="sl${k === state.slide ? ' on' : ''}" data-k="${k}"><span>${k + 1}</span>${esc(d.title || (d.cls === 'title' ? 'Title' : 'Thank you'))}</button>`).join('');
    fitStage();
  }
  function fitStage() {
    const vp = document.getElementById('deckViewport'), stage = document.getElementById('stage');
    if (!vp || !stage) return;
    const fs = document.fullscreenElement === vp;
    const w = vp.clientWidth, h = fs ? vp.clientHeight : w * 9 / 16;
    if (!fs) vp.style.height = h + 'px'; else vp.style.height = '';
    const s = Math.min(w / 1280, h / 720);
    stage.style.transform = `translate(${(w - 1280 * s) / 2}px, ${(h - 720 * s) / 2}px) scale(${s})`;
  }

  // ------------------------------------------------------------------ report
  function reportHtml(r) {
    const head = `<header class="sheet-h"><span class="sh-logo"><img src="${LOGO}" alt=""></span><span class="sh-brand">Saint Paul Agency</span><span class="sh-right">${esc(r.sc.label)} · ${esc(r.label)}</span></header>`;
    const foot = n => `<footer class="sheet-f"><span>Sample data: community names are Lifespark's; the budget and every result are made up.</span><span>Page ${n}</span></footer>`;
    let n = 1;
    const sheet = (title, body) => `<article class="sheet">${head}<h2 class="sheet-title">${esc(title)}</h2><div class="sheet-body">${body}</div>${foot(++n)}</article>`;
    const big = tableScope(r).ids.length > 14, comm = r.sc.type === 'comm';
    const pages = [
      `<article class="sheet cover"><div class="cover-in"><span class="c-logo"><img src="${LOGO}" alt="Saint Paul Agency"></span><div class="c-eyebrow">Advertising and business results</div><h1>${titleName(r)}</h1><div class="c-sub">${titleSub(r)}</div><div class="c-period">${esc(r.label)}</div><div class="c-by">Prepared by Saint Paul Agency</div><span class="pill sample">${SAMPLE_PILL}</span></div></article>`,
      sheet('Summary', div('answer', 'answer-host') + div('kpisOverview', 'kpi-host') + `<div class="r-cols">${div('investment', 'rcard', { print: 1 })}${div('sources', 'rcard', { print: 1 })}</div>`),
      sheet('Inquiries, tours and move-ins', div('trend', 'rcard', { h: 210, print: 1 }) + div('funnel', 'rcard', { print: 1 })),
      sheet(comm ? 'Where it sits and how it compares' : 'Communities on the map', div('map', 'rcard', { mh: 330, smh: 220, print: 1 }) + (comm ? div('compare', 'rcard', { print: 1 }) : div('regions', 'rcard', { print: 1 }))),
    ];
    if (big) {
      pages.push(sheet('Community scorecard', div('scorecard', 'rcard', { part: 1, compact: 1, print: 1 })));
      pages.push(sheet('Community scorecard, continued', div('scorecard', 'rcard', { part: 2, compact: 1, print: 1 })));
    } else pages.push(sheet('Community scorecard', div('kpisComms', 'kpi-host') + div('scorecard', 'rcard', { compact: 1, print: 1 })));
    pages.push(sheet('Channels', div('chanCards', 'kpi-host', { noHead: 1 }) + div('chanTable', 'rcard', { lean: 1, print: 1 })));
    pages.push(sheet('Billboards and cost per inquiry by channel', div('boards', 'rcard', { limit: r.sc.type === 'region' ? 6 : 8, print: 1 }) + div('chanWhere', 'rcard', { print: 1 })));
    pages.push(sheet('Definitions and data', `<section class="rcard"><div class="card-h"><h3>Definitions</h3></div>${glossaryHtml()}</section>` +
      `<section class="rcard"><div class="card-h"><h3>Where the numbers come from</h3></div><ul class="bullets"><li><b>Ads:</b> daily spend, impressions and clicks per community from Google Ads, Meta and the billboard vendor.</li><li><b>Sales CRM:</b> every inquiry, tour and move-in with its lead source (call tracking, web forms, Meta lead forms, referrals).</li><li><b>Occupancy:</b> units and daily move-ins and move-outs per community.</li><li><b>Sample:</b> community names and addresses are Lifespark’s (lifespark.com, Dec 2026). The ${F.usd(BUDGET)} monthly budget per community is illustrative, not Lifespark’s actual budget, and every result is made up.</li></ul></section>`));
    return pages.join('');
  }
  function glossaryHtml() {
    const items = [
      ['Sample budget', `${F.usd(BUDGET)} per community a month is an illustrative sample budget, not Lifespark’s actual budget or a promised result.`],
      ['Paid-ad inquiry', 'An inquiry whose lead source is Google Ads (Search or Performance Max), Meta, or a billboard’s own phone number.'],
      ['Total inquiries', 'Every new lead in the sales CRM from any source: paid ads, the website and organic search, referrals and walk-ins.'],
      ['Tour', 'A scheduled visit that happened. Tours and move-ins are counted on the day they happen.'],
      ['Total move-ins', 'Every move-in in the period from all sources. Lead source shows where the inquiry first came from; it doesn’t mean an ad alone produced the move-in.'],
      ['Cost per inquiry', 'A channel’s spend divided by that channel’s inquiries in the same period.'],
      ['Occupancy', 'Shown as context: occupied units divided by units at the end of the period.'],
      ['Billboard', `A share of a digital board within ${L.meta.board_max_miles} miles of the community: an 8-second spot every 96 seconds. Calls come to a number shown only on the board.`],
    ];
    return `<dl class="gloss">${items.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
  }
  let printing = false;
  function renderReport() {
    const host = document.getElementById('sheets');
    host.style.zoom = '';
    host.innerHTML = reportHtml(R());
    mount(host);
    fitSheets();
  }
  function fitSheets() {
    const wrap = document.getElementById('sheets');
    if (!wrap) return;
    if (printing) { wrap.style.zoom = ''; return; }
    const avail = document.getElementById('view-report').clientWidth - 16;
    const z = Math.min(1, avail / 816);
    wrap.style.zoom = z < 1 ? z : '';
  }

  // ------------------------------------------------------------------ data view
  function csvEsc(v) { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  const CHKEY = { gs: 'google_search', gp: 'google_pmax', meta: 'meta', board: 'billboard' };
  const DATASETS = [
    { file: 'communities.csv', title: 'Communities', desc: 'Every community: address, region, units, sample monthly budget and its billboard. Names and addresses are Lifespark’s; units and budget are sample values.', fixed: 1,
      head: ['community_id', 'community', 'address', 'city', 'state', 'zip', 'region', 'latitude', 'longitude', 'units_sample', 'monthly_sample_ad_budget_usd', 'billboard_location', 'billboard_miles_away'],
      rows: sc => sc.ids.map(i => { const c = CM[i]; return [c.id, c.name, c.address, c.city, c.state, c.zip, REG[c.region], c.lat, c.lon, c.units, BUDGET, c.board ? c.board.where + ', ' + c.board.city : '', c.board ? c.board.miles : '']; }) },
    { file: 'ad_daily.csv', title: 'Ads · daily by community and channel', desc: 'Spend, impressions and clicks from Google Ads (Search, Performance Max), Meta and the billboard vendor.',
      head: ['date', 'community_id', 'channel', 'spend_usd', 'impressions', 'clicks'],
      rows: (sc, a, b) => { const out = []; for (let i = a; i <= b; i++) sc.ids.forEach(ci => { const ad = L.ads[ci]; Object.keys(ad).forEach(k => out.push([D[i], CM[ci].id, CHKEY[k], (ad[k].spend[i] / 100).toFixed(2), ad[k].imps[i], ad[k].clicks ? ad[k].clicks[i] : ''])); }); return out; } },
    { file: 'crm_daily.csv', title: 'Sales CRM · daily by community and lead source', desc: 'Inquiries, tours and move-ins by lead source, every source included.',
      head: ['date', 'community_id', 'source_key', 'source', 'inquiries', 'tours', 'move_ins'],
      rows: (sc, a, b) => { const out = []; for (let i = a; i <= b; i++) sc.ids.forEach(ci => { const f = L.funnel[ci]; SRC.forEach(s => { const v = [f.inq[s], f.tour[s], f.move[s]].map(x => x.charCodeAt(i) - 48); if (v[0] || v[1] || v[2]) out.push([D[i], CM[ci].id, s, LONG[s], ...v]); }); }); return out; } },
    { file: 'occupancy_daily.csv', title: 'Occupancy · daily by community', desc: 'Units, occupied units at the end of each day, move-ins and move-outs.',
      head: ['date', 'community_id', 'units', 'occupied_end_of_day', 'move_ins', 'move_outs'],
      rows: (sc, a, b) => { const out = []; sc.ids.forEach(ci => { const f = L.funnel[ci]; for (let i = a; i <= b; i++) { let mi = 0; SRC.forEach(s => { mi += f.move[s].charCodeAt(i) - 48; }); out.push([D[i], CM[ci].id, CM[ci].units, P[ci].occ[i], mi, f.out.charCodeAt(i) - 48]); } }); return out; } },
  ];
  function summaryText(r) {
    const t = r.t;
    return `Lifespark · ${r.sc.label}: summary (${r.label})\n` +
      `• Ad investment: ${F.usd(t.spendAll)} (sample budget, ${F.usd(BUDGET)} per community a month): ${CHN.filter(k => t.spend[k]).map(k => NAME[k] + ' ' + F.usd(t.spend[k])).join(' · ')}\n` +
      `• Inquiries: ${F.int(t.inq.all)} from all sources, ${F.int(t.inq.ads)} of them from paid ads (${F.pct(t.paidShare, 0)})\n` +
      `• Total move-ins (all sources): ${F.int(t.move.all)}\n` +
      `• Context: occupancy ${F.pct(t.occ)} at ${fmtDay(r.i1, true)}\n` +
      `(Sample data for illustration. Community names are real; the budget and results are made up.)`;
  }
  function renderData() {
    const r = R(), sc = r.sc, host = document.getElementById('dataBody');
    host.innerHTML = `
      <section class="card span-12"><div class="card-h"><h3>Copy a summary</h3><p class="card-sub">${esc(sc.label)} · ${esc(r.label)} · ready to paste into an email</p></div>
        <pre class="summary" id="summaryText">${esc(summaryText(r))}</pre><button class="btn" id="copySummary">Copy summary</button></section>
      <section class="card span-12"><div class="card-h"><h3>Download the data</h3><p class="card-sub">Every number in this report comes from these files. <b>Full file</b> has all ${CM.length} communities, ${period(0, AE)}. <b>This selection</b> has ${esc(sc.label)} for ${esc(r.label)}.</p></div>
        <div class="ds-list">${DATASETS.map((d, k) => {
          const n = d.rows(sc, r.i0, r.i1).length;
          return `<div class="ds"><div class="ds-main"><div class="ds-title">${esc(d.title)}</div><div class="ds-desc">${esc(d.desc)}</div><div class="ds-meta">${F.int(n)} rows in this selection</div></div>
            <div class="ds-btns"><a class="btn ghost" href="data/${d.file}" download>Full file</a><button class="btn" data-ds="${k}">This selection</button><button class="btn ghost" data-pv="${k}" aria-expanded="false">Preview</button></div>
            <div class="ds-preview" id="pv${k}" hidden></div></div>`;
        }).join('')}</div></section>
      <section class="card span-12"><div class="card-h"><h3>Definitions</h3></div>${glossaryHtml()}</section>`;
    host.querySelectorAll('[data-ds]').forEach(b => b.addEventListener('click', () => {
      const d = DATASETS[+b.dataset.ds], rows = d.rows(sc, r.i0, r.i1);
      const csv = [d.head].concat(rows).map(x => x.map(csvEsc).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = d.file.replace('.csv', `_${sc.key}${d.fixed ? '' : `_${D[r.i0]}_to_${D[r.i1]}`}.csv`);
      document.body.appendChild(a); a.click(); a.remove();
    }));
    host.querySelectorAll('[data-pv]').forEach(b => b.addEventListener('click', () => {
      const k = +b.dataset.pv, d = DATASETS[k], pv = document.getElementById('pv' + k);
      if (!pv.hidden) { pv.hidden = true; b.setAttribute('aria-expanded', 'false'); return; }
      const rows = d.rows(sc, r.i0, r.i1).slice(0, 8);
      pv.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr>${d.head.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">First ${rows.length} rows · ${esc(sc.label)} · ${esc(r.label)}</p>`;
      pv.hidden = false; b.setAttribute('aria-expanded', 'true');
    }));
    document.getElementById('copySummary').addEventListener('click', ev => {
      const txt = summaryText(r);
      const done = () => { ev.target.textContent = 'Copied'; setTimeout(() => { ev.target.textContent = 'Copy summary'; }, 1600); };
      const selectPre = () => { const sel = window.getSelection(), rgn = document.createRange(); rgn.selectNodeContents(document.getElementById('summaryText')); sel.removeAllRanges(); sel.addRange(rgn); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, selectPre); else selectPre();
    });
  }

  // ------------------------------------------------------------------ render + controls
  function locOptions() {
    const opt = (v, t) => `<option value="${v}"${state.loc === v ? ' selected' : ''}>${esc(t)}</option>`;
    let h = opt('all', `All communities (${CM.length})`);
    h += `<optgroup label="Regions">${L.regions.map(rg => opt('r-' + rg.key, `${rg.name} (${CM.filter(c => c.region === rg.key).length})`)).join('')}</optgroup>`;
    L.regions.forEach(rg => { h += `<optgroup label="${esc(rg.name)}">${CM.filter(c => c.region === rg.key).map(c => opt('c-' + c.id, c.name)).join('')}</optgroup>`; });
    return h;
  }
  function renderScopeBar(r) {
    const sc = r.sc, back = sc.type === 'all' ? '' : `<button class="linkbtn" data-open="all">Back to all communities</button>`;
    let h;
    const tag = `<span class="scope-tag">Sample budget: ${F.usd(BUDGET)} per community a month</span>`;
    if (sc.type === 'all') h = `<span>Showing <b>all ${CM.length} communities</b></span>${tag}<span>Pick a region or community under <b>Location</b>, or click one on the map.</span>`;
    else if (sc.type === 'region') h = `<span>Showing <b>${esc(sc.label)}</b> · ${plural(sc.ids.length, 'community', 'communities')}</span>${tag}${back}`;
    else {
      const c = sc.comm;
      h = `<span>Showing <b>${esc(c.name)}</b> · ${esc(c.address)}, ${esc(c.city)}, ${esc(c.state)}</span><span class="scope-tag">${esc(REG[c.region])}</span>` +
        (c.board ? `<span class="scope-tag">Billboard ${F.dec(c.board.miles, 1)} mi away</span>` : '') + `<button class="linkbtn" data-open="r-${c.region}">${esc(REG[c.region])}</button>${back}`;
    }
    document.getElementById('scopeBar').innerHTML = h;
  }
  function renderFilters() {
    const r = R();
    document.getElementById('loc').innerHTML = locOptions();
    document.getElementById('loc').value = state.loc;
    document.getElementById('presets').innerHTML = PRESETS.map(p => `<button class="chip${state.preset === p.key ? ' on' : ''}" data-p="${p.key}" aria-pressed="${state.preset === p.key}">${esc(p.label)}</button>`).join('');
    document.getElementById('dFrom').value = D[state.i0]; document.getElementById('dTo').value = D[state.i1];
    document.getElementById('periodText').innerHTML = `<b>${esc(r.label)}</b> · ${r.len} day${r.len === 1 ? '' : 's'}`;
    const g = grainOf(r);
    document.querySelectorAll('#grain button').forEach(b => { const on = b.dataset.g === g; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    document.getElementById('grainWrap').hidden = !(state.view === 'dashboard' && state.tab === 'overview');
  }
  function render() {
    document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== 'view-' + state.view; });
    document.querySelectorAll('#views button').forEach(b => { const on = b.dataset.v === state.view; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    renderFilters();
    C.tip.hide();
    if (state.view === 'dashboard') {
      renderScopeBar(R());
      document.querySelectorAll('#tabs button').forEach(b => { const on = b.dataset.t === state.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      const body = document.getElementById('tabBody');
      body.innerHTML = TABS[state.tab]();
      mount(body);
    } else if (state.view === 'slides') renderSlide();
    else if (state.view === 'report') renderReport();
    else if (state.view === 'data') renderData();
    writeHash();
  }
  function openScope(key) {
    state.loc = key;
    if (key.startsWith('c-') && state.tab === 'communities') state.tab = 'overview';
    render();
    if (state.view === 'dashboard') { const top = document.getElementById('scopeBar'); if (top && top.getBoundingClientRect().top < 0) window.scrollTo({ top: 0 }); }
  }
  function writeHash() {
    const h = `v=${state.view}${state.view === 'dashboard' ? '&t=' + state.tab : ''}${state.view === 'slides' ? '&s=' + (state.slide + 1) : ''}&l=${state.loc}&p=${state.preset === 'custom' ? D[state.i0] + '_' + D[state.i1] : state.preset}`;
    if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h);
  }
  function setCustom(a, b) {
    a = Math.max(AS, Math.min(AE, a)); b = Math.max(AS, Math.min(AE, b));
    if (a > b) [a, b] = [b, a];
    const pr = PRESETS.find(p => p.i0 === a && p.i1 === b);
    state.preset = pr ? pr.key : 'custom'; state.i0 = a; state.i1 = b;
  }
  function readHash() {
    const q = new URLSearchParams(location.hash.slice(1));
    if (['dashboard', 'slides', 'report', 'data'].includes(q.get('v'))) state.view = q.get('v');
    if (TABS[q.get('t')]) state.tab = q.get('t');
    if (q.get('s')) state.slide = Math.max(0, (+q.get('s') || 1) - 1);
    const l = q.get('l'); if (l) state.loc = scopeOf(l).key;
    const p = q.get('p');
    if (p) {
      const pr = PRESETS.find(x => x.key === p);
      if (pr) { state.preset = p; state.i0 = pr.i0; state.i1 = pr.i1; }
      else if (/^\d{4}-\d\d-\d\d_\d{4}-\d\d-\d\d$/.test(p)) { const [a, b] = p.split('_'); if (IX[a] != null && IX[b] != null) setCustom(IX[a], IX[b]); }
    }
  }
  const go = { slide(d) { state.slide = d === 'home' ? 0 : d === 'end' ? 99 : state.slide + d; renderSlide(); writeHash(); } };

  function wire() {
    document.getElementById('views').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; state.view = b.dataset.v; render(); window.scrollTo(0, 0); });
    document.getElementById('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return; state.tab = b.dataset.t; render(); });
    document.getElementById('tabs').addEventListener('keydown', e => {
      const keys = Object.keys(TABS), k = keys.indexOf(state.tab);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { state.tab = keys[(k + (e.key === 'ArrowRight' ? 1 : keys.length - 1)) % keys.length]; render(); document.querySelector(`#tabs [data-t="${state.tab}"]`).focus(); }
    });
    document.getElementById('loc').addEventListener('change', e => { state.loc = scopeOf(e.target.value).key; state.slide = Math.min(state.slide, 1); render(); });
    document.getElementById('main').addEventListener('click', e => {
      const b = e.target.closest('[data-open]'); if (!b || b.closest('#view-slides, #view-report')) return;
      openScope(b.dataset.open);
    });
    document.getElementById('presets').addEventListener('click', e => {
      const b = e.target.closest('button[data-p]'); if (!b) return;
      const p = PRESETS.find(x => x.key === b.dataset.p); state.preset = p.key; state.i0 = p.i0; state.i1 = p.i1; state.grain = 'auto'; render();
    });
    ['dFrom', 'dTo'].forEach(id => {
      const inp = document.getElementById(id);
      inp.min = D[AS]; inp.max = D[AE];
      inp.addEventListener('change', () => { const a = IX[document.getElementById('dFrom').value], b = IX[document.getElementById('dTo').value]; if (a == null || b == null) return; setCustom(a, b); state.grain = 'auto'; render(); });
    });
    document.getElementById('grain').addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (!b) return; state.grain = b.dataset.g; render(); });
    document.getElementById('themeBtn').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('spa-theme', next); } catch (e) { /* storage unavailable */ }
      render();
    });
    document.getElementById('linkBtn').addEventListener('click', ev => {
      writeHash();
      const btn = ev.currentTarget, done = () => { btn.querySelector('span').textContent = 'Link copied'; setTimeout(() => { btn.querySelector('span').textContent = 'Copy link'; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(done, () => {}); else done();
    });
    document.getElementById('printBtn').addEventListener('click', () => window.print());
    document.getElementById('prevSlide').addEventListener('click', () => go.slide(-1));
    document.getElementById('nextSlide').addEventListener('click', () => go.slide(1));
    document.getElementById('slideList').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; state.slide = +b.dataset.k; renderSlide(); writeHash(); });
    document.getElementById('fsBtn').addEventListener('click', () => {
      const vp = document.getElementById('deckViewport');
      if (document.fullscreenElement) document.exitFullscreen(); else if (vp.requestFullscreen) vp.requestFullscreen().catch(() => {});
    });
    document.getElementById('deckViewport').addEventListener('click', e => {
      if (e.target.closest('.overlay, .pt, .hb-row, th, tr, button, a, .heat-cell')) return;
      const q = e.currentTarget.getBoundingClientRect();
      go.slide((e.clientX - q.left) > q.width / 3 ? 1 : -1);
    });
    document.addEventListener('fullscreenchange', () => setTimeout(fitStage, 50));
    document.addEventListener('keydown', e => {
      if (state.view !== 'slides' || e.target.closest('input, select, textarea, .overlay')) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { go.slide(1); e.preventDefault(); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { go.slide(-1); e.preventDefault(); }
      else if (e.key === 'Home') go.slide('home');
      else if (e.key === 'End') go.slide('end');
      else if (e.key === 'f' || e.key === 'F') document.getElementById('fsBtn').click();
    });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('svg, .hb-row, .heat-cell, #tip')) C.tip.hide(); });
    let rz, lastW = document.getElementById('tabBody').clientWidth;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        if (state.view === 'slides') fitStage();
        else if (state.view === 'report') fitSheets();
        else if (state.view === 'dashboard') { const w = document.getElementById('tabBody').clientWidth; if (w !== lastW) { lastW = w; mount(document.getElementById('tabBody')); } }
      }, 150);
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ev => {
      let saved = null; try { saved = localStorage.getItem('spa-theme'); } catch (e) { /* ignore */ }
      if (!saved) { document.documentElement.dataset.theme = ev.matches ? 'dark' : 'light'; render(); }
    });
    let prevView = null;
    window.addEventListener('beforeprint', () => {
      printing = true;
      if (state.view !== 'report') { prevView = state.view; document.getElementById('view-report').hidden = false; }
      renderReport();
    });
    window.addEventListener('afterprint', () => {
      printing = false;
      if (prevView) { document.getElementById('view-report').hidden = true; prevView = null; }
      fitSheets();
    });
  }

  window.addEventListener('hashchange', () => { readHash(); render(); });
  readHash();
  wire();
  render();
  window.__ls = { state, R, render };
})();
