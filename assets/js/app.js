/* Lifespark — ad performance by community (sample). Saint Paul Agency. */
(function () {
  'use strict';
  const L = window.LS, C = window.VC, esc = C.esc;

  // ------------------------------------------------------------------ dates
  const D = [];
  for (let t = Date.parse(L.meta.start + 'T12:00:00Z'), e = Date.parse(L.meta.end + 'T12:00:00Z'); t <= e; t += 864e5) D.push(new Date(t).toISOString().slice(0, 10));
  const N = D.length, IX = {}; D.forEach((d, i) => { IX[d] = i; });
  const AS = IX[L.meta.ads_start], AE = N - 1, BS = 0, BE = AS - 1;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WDF = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dt = i => new Date(D[i] + 'T12:00:00Z');
  const wday = i => (dt(i).getUTCDay() + 6) % 7;
  const LOGO = 'assets/img/spa-logo.png';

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
    pts: (v, d) => { const t = Math.abs(v * 100).toFixed(d == null ? 1 : d); return (+t === 0 ? '' : v > 0 ? '+' : '−') + t + ' pts'; },
    sgn: (v, d) => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(d == null ? 0 : d) + '%',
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
  const LONG = { gs: 'Google Ads · Search', gp: 'Google Ads · Performance Max', meta: 'Meta · Facebook & Instagram', board: 'Billboards', org: 'Website & organic search', ref: 'Referrals & walk-ins' };
  const SHORTCH = { gs: 'Search', gp: 'PMax', meta: 'Meta', board: 'Billboard' };
  const REG = {}; L.regions.forEach(r => { REG[r.key] = r.name; });
  const CM = L.communities.map((c, i) => Object.assign({ i }, c));
  const BYID = {}; CM.forEach(c => { BYID[c.id] = c; });
  const ADV = CM.filter(c => c.group === 'ads').map(c => c.i), CMP = CM.filter(c => c.group === 'comparison').map(c => c.i);
  const inMetro = c => !!L.geo.points[c.id].m;

  // prefix sums per community: any date range sums in constant time
  const P = CM.map((c, ci) => {
    const f = L.funnel[ci], o = {};
    ['inq', 'tour', 'move'].forEach(st => { o[st] = {}; SRC.forEach(s => { const str = f[st][s], a = new Int32Array(N + 1); for (let i = 0; i < N; i++) a[i + 1] = a[i] + str.charCodeAt(i) - 48; o[st][s] = a; }); });
    o.occ = new Int32Array(N); o.out = new Int32Array(N + 1);
    let v = c.occ_start;
    for (let i = 0; i < N; i++) {
      let mi = 0; SRC.forEach(s => { mi += f.move[s].charCodeAt(i) - 48; });
      const out = f.out.charCodeAt(i) - 48;
      o.out[i + 1] = o.out[i] + out; v += mi - out; o.occ[i] = v;
    }
    const a = L.ads[ci];
    o.ads = null;
    if (a) {
      o.ads = {};
      Object.keys(a).forEach(k => { o.ads[k] = {}; Object.keys(a[k]).forEach(m => { const arr = a[k][m], pre = new Float64Array(N + 1); for (let i = 0; i < N; i++) pre[i + 1] = pre[i] + (i >= AS ? arr[i - AS] : 0); o.ads[k][m] = pre; }); });
    }
    return o;
  });
  const rs = (pre, i0, i1) => pre[i1 + 1] - pre[i0];
  const occAt = (ci, i) => i < 0 ? CM[ci].occ_start : P[ci].occ[i];

  function roll(ids, i0, i1) {
    const t = { ids, n: ids.length, units: 0, spend: {}, imps: {}, clicks: {}, inq: {}, tour: {}, move: {}, occEnd: 0, occMay: 0, nAdv: 0, nBoard: 0, unitsAdv: 0 };
    CHN.forEach(k => { t.spend[k] = 0; t.imps[k] = 0; t.clicks[k] = 0; });
    SRC.forEach(s => { t.inq[s] = 0; t.tour[s] = 0; t.move[s] = 0; });
    ids.forEach(ci => {
      const c = CM[ci], p = P[ci];
      t.units += c.units;
      SRC.forEach(s => { t.inq[s] += rs(p.inq[s], i0, i1); t.tour[s] += rs(p.tour[s], i0, i1); t.move[s] += rs(p.move[s], i0, i1); });
      t.occEnd += p.occ[i1]; t.occMay += p.occ[BE];
      if (p.ads) {
        t.nAdv++; t.unitsAdv += c.units; if (c.board) t.nBoard++;
        Object.keys(p.ads).forEach(k => { t.spend[k] += rs(p.ads[k].spend, i0, i1) / 100; t.imps[k] += rs(p.ads[k].imps, i0, i1); if (p.ads[k].clicks) t.clicks[k] += rs(p.ads[k].clicks, i0, i1); });
      }
    });
    const sumK = (o, ks) => ks.reduce((a, k) => a + o[k], 0);
    t.spendAll = sumK(t.spend, CHN); t.impsAll = sumK(t.imps, CHN);
    ['inq', 'tour', 'move'].forEach(st => { const a = sumK(t[st], ADS), b = sumK(t[st], OTHER); t[st].ads = a; t[st].other = b; t[st].all = a + b; });
    t.cpi = t.inq.ads ? t.spendAll / t.inq.ads : null;
    t.cpmi = t.move.ads ? t.spendAll / t.move.ads : null;
    t.occ = t.units ? t.occEnd / t.units : 0; t.occB = t.units ? t.occMay / t.units : 0; t.occChg = t.occ - t.occB;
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
    } else sc = { type: 'all', key: 'all', label: 'All communities', ids: CM.map(c => c.i) };
    sc.adv = sc.ids.filter(i => CM[i].group === 'ads'); sc.cmp = sc.ids.filter(i => CM[i].group === 'comparison');
    sc.phrase = sc.type === 'all' ? `all ${CM.length} communities` : sc.type === 'region' ? `the ${sc.ids.length} ${sc.label} communities` : sc.label;
    sc.cmpOnly = sc.adv.length === 0;
    return sc;
  }

  const cache = {}, rowCache = {};
  function rowsFor(i0, i1) {
    const k = i0 + '-' + i1;
    if (!rowCache[k]) rowCache[k] = CM.map(c => roll([c.i], i0, i1));
    return rowCache[k];
  }
  function didFor(sc, i0, i1) {
    const ids = sc.adv.length ? sc.adv : sc.ids;
    const rate = (set, a, b, st) => { const t = roll(set, a, b); return t.units ? t[st].all / t.units * 100 / (b - a + 1) * 30.44 : 0; };
    const o = {
      advBefore: rate(ids, BS, BE, 'move'), advAfter: rate(ids, i0, i1, 'move'),
      cmpBefore: rate(CMP, BS, BE, 'move'), cmpAfter: rate(CMP, i0, i1, 'move'),
      advInqB: rate(ids, BS, BE, 'inq'), advInqA: rate(ids, i0, i1, 'inq'),
      cmpInqB: rate(CMP, BS, BE, 'inq'), cmpInqA: rate(CMP, i0, i1, 'inq'),
    };
    o.advChg = o.advAfter / o.advBefore - 1; o.cmpChg = o.cmpAfter / o.cmpBefore - 1;
    const ta = roll(ids, i0, i1), tc = roll(CMP, i0, i1);
    o.advOcc = ta.occChg; o.cmpOcc = tc.occChg; o.advOccNow = ta.occ; o.cmpOccNow = tc.occ;
    const days = i1 - i0 + 1;
    o.expected = o.advBefore * (o.cmpAfter / o.cmpBefore) * ta.units / 100 * days / 30.44;
    o.actual = ta.move.all; o.extra = o.actual - o.expected; o.adMoves = ta.move.ads;
    return o;
  }
  function ctxFor(key, i0, i1) {
    const ck = key + '|' + i0 + '-' + i1;
    if (cache[ck]) return cache[ck];
    const sc = scopeOf(key);
    const mk = (a, b) => ({ i0: a, i1: b, len: b - a + 1, label: period(a, b), t: roll(sc.ids, a, b), a: roll(sc.adv, a, b) });
    const r = mk(i0, i1);
    r.sc = sc;
    let p0 = i0 - r.len, p1 = i0 - 1;
    if (D[i0].slice(8) === '01' && (!D[i1 + 1] || D[i1 + 1].slice(8) === '01')) {
      const n = (+D[i1].slice(0, 4) - +D[i0].slice(0, 4)) * 12 + (+D[i1].slice(5, 7) - +D[i0].slice(5, 7)) + 1;
      p0 = i0; for (let k = 0; k < n && p0 > 0; k++) { p0--; while (p0 > 0 && D[p0].slice(8) !== '01') p0--; }
    }
    r.prev = p0 >= AS ? mk(p0, p1) : null;
    r.rows = rowsFor(i0, i1);
    r.did = didFor(sc, i0, i1);
    r.company = roll(ADV, i0, i1);
    cache[ck] = r;
    return r;
  }

  // ------------------------------------------------------------------ state
  const PRESETS = [
    { key: 'all', label: 'Full campaign', i0: AS, i1: AE },
    ...[5, 6, 7, 8, 9, 10].map(m => { const ds = D.map((d, i) => [d, i]).filter(([d, i]) => i >= AS && +d.slice(5, 7) === m + 1); return { key: MON[m].toLowerCase(), label: MON[m], i0: ds[0][1], i1: ds[ds.length - 1][1] }; }),
    { key: 'l30', label: 'Last 30 days', i0: AE - 29, i1: AE },
    { key: 'l7', label: 'Last 7 days', i0: AE - 6, i1: AE },
  ];
  const state = { view: 'dashboard', tab: 'overview', preset: 'all', i0: AS, i1: AE, grain: 'auto', slide: 0, loc: 'all' };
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
      ads: g('--s-ads'), cmp: g('--s-cmp'), base: g('--s-ref'), dark,
      div: dark ? ['#ff8a5c', '#a24f2c', '#56617a', '#3f8ee6', '#a9cff7'] : ['#b8461b', '#eaa07c', '#c3cad8', '#6fa6ea', '#1d5aa8'],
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
  function delta(cur, prev, tone, vsLabel, pts) {
    if (prev == null || !isFinite(prev) || cur == null) return '';
    if (!pts && prev === 0) return '';
    const d = pts ? cur - prev : cur / prev - 1;
    if (Math.abs(d) < 0.0005) return `<div class="delta flat">No change <span class="vs">vs ${esc(vsLabel)}</span></div>`;
    const up = d > 0;
    const cls = tone === 'neutral' ? 'flat' : ((up && tone === 'up-good') || (!up && tone === 'up-bad') ? 'good' : 'bad');
    return `<div class="delta ${cls}"><span aria-hidden="true">${up ? '▲' : '▼'}</span> ${pts ? Math.abs(d * 100).toFixed(1) + ' pts' : Math.abs(d * 100).toFixed(1) + '%'} <span class="vs">vs ${esc(vsLabel)}</span></div>`;
  }
  function kpiRow(host, r, tiles, o) {
    o = o || {};
    const list = o.n ? tiles.slice(0, o.n) : tiles;
    const head = o.noHead ? '' : `<p class="kpi-head"><b>${esc(o.head || 'Key numbers')}</b> · ${esc(r.sc.label)} · ${esc(r.label)}${r.prev && !o.noCompare ? ` · arrows compare with ${esc(r.prev.label)}` : ''}</p>`;
    host.innerHTML = head + `<div class="kpis${list.length === 3 ? ' cols-3' : ''}">${list.map(t => `
      <div class="kpi"><div class="kpi-label">${esc(t.label)}</div><div class="kpi-value">${t.value}</div>${t.delta || ''}${t.note ? `<div class="kpi-note">${t.note}</div>` : ''}</div>`).join('')}</div>`;
  }
  const vsPrev = (r, cur, prev, tone) => r.prev ? delta(cur, prev, tone, 'previous period') : '';
  const cName = (c, o) => o && o.print ? `<b>${esc(c.name)}</b>${c.group === 'comparison' ? ' <small class="nb">· no ads</small>' : ''}` : `<span class="cname">${o && o.noBtn ? `<b>${esc(c.name)}</b>` : `<button class="linkbtn" data-open="c-${c.id}">${esc(c.name)}</button>`}<small>${esc(c.city)}, ${esc(c.state)}${c.group === 'comparison' ? ' · Comparison, no ads' : (o && o.region ? ' · ' + esc(REG[c.region]) : '')}</small></span>`;
  const usdOr = v => v == null ? dash : F.usd(v);
  function months(r) {
    const a = D[r.i0], b = D[r.i1], next = D[r.i1 + 1];
    if (a.slice(8) !== '01' || (next && next.slice(8) !== '01')) return 0;
    return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)) + 1;
  }

  // ------------------------------------------------------------------ narrative
  function answerText(r) {
    const t = r.t, sc = r.sc, d = r.did;
    const head = `<strong>${esc(sc.label)} · ${esc(r.label)}:</strong> `;
    if (sc.cmpOnly) {
      return head + `${esc(sc.label)} is in the <strong>comparison group</strong> (no ads ran here). Inquiries <strong>${F.int(t.inq.all)}</strong>, tours <strong>${F.int(t.tour.all)}</strong>, move-ins <strong>${F.int(t.move.all)}</strong>. Occupancy moved <strong>${F.pts(t.occChg)}</strong> since May 31, while the advertised communities moved <strong>${F.pts(r.company.occChg)}</strong>.`;
    }
    const a = r.a;
    const who = sc.type === 'comm' ? '' : ` at ${plural(a.nAdv, 'community', 'communities')}`;
    return head + `${F.usd(a.spendAll)} in ads${who} brought <strong>${F.int(a.inq.ads)} inquiries</strong>, <strong>${F.int(a.tour.ads)} tours</strong> and <strong>${F.int(a.move.ads)} move-ins</strong>` +
      (a.cpmi ? `, about <strong>${F.usd(a.cpmi)} per move-in</strong>` : '') + '. ' +
      (sc.type === 'comm' ? `Occupancy is <strong>${F.pct(a.occ)}</strong>, <strong>${F.pts(a.occChg)}</strong> since the ads started; communities without ads moved ${F.pts(d.cmpOcc)}.`
        : `Occupancy at the advertised communities moved <strong>${F.pts(d.advOcc)}</strong> since the ads started; the comparison communities without ads moved <strong>${F.pts(d.cmpOcc)}</strong>.`);
  }
  function chanStats(t) {
    return CHN.filter(k => t.spend[k] > 0).map(k => ({
      k, spend: t.spend[k], imps: t.imps[k], clicks: t.clicks[k], inq: t.inq[k], tour: t.tour[k], move: t.move[k],
      cpi: t.inq[k] ? t.spend[k] / t.inq[k] : null, cpmi: t.move[k] ? t.spend[k] / t.move[k] : null,
      ctr: t.imps[k] && t.clicks[k] ? t.clicks[k] / t.imps[k] : null, cpc: t.clicks[k] ? t.spend[k] / t.clicks[k] : null,
      tourRate: t.inq[k] ? t.tour[k] / t.inq[k] : null,
    }));
  }
  function ranked(r) {
    return r.sc.adv.map(i => ({ c: CM[i], t: r.rows[i] })).filter(x => x.t.move.ads > 0).sort((a, b) => a.t.cpmi - b.t.cpmi);
  }
  // ------------------------------------------------------------------ blocks
  const B = {};
  B.answer = (h, r) => { h.innerHTML = `<p class="answer">${answerText(r)}</p>`; };

  B.kpisOverview = (h, r, o) => {
    const t = r.t, a = r.a, p = r.prev ? r.prev.a : null, pt = r.prev ? r.prev.t : null;
    if (r.sc.cmpOnly) {
      kpiRow(h, r, [
        { label: 'Inquiries', value: F.int(t.inq.all), delta: vsPrev(r, t.inq.all, pt && pt.inq.all, 'up-good'), note: 'All sources · no ads here' },
        { label: 'Tours', value: F.int(t.tour.all), delta: vsPrev(r, t.tour.all, pt && pt.tour.all, 'up-good') },
        { label: 'Move-ins', value: F.int(t.move.all), delta: vsPrev(r, t.move.all, pt && pt.move.all, 'up-good') },
        { label: 'Occupancy', value: F.pct(t.occ), delta: delta(t.occ, t.occB, 'up-good', 'May 31', true), note: `Before ads (May 31): ${F.pct(t.occB)}` },
      ], o);
      return;
    }
    const m = months(r);
    const spendNote = r.sc.type === 'comm'
      ? CHN.filter(k => a.spend[k]).map(k => nw(esc(NAME[k].replace('Performance Max', 'PMax')) + ' ' + F.usdK(a.spend[k]))).join(' · ')
      : `${F.usd(L.meta.budget_month)} a month per community · ${plural(a.nAdv, 'community', 'communities')}` + (m >= 2 ? `<br>${nw('Per month: ' + F.usdK(a.spendAll / m))}` : '');
    kpiRow(h, r, [
      { label: 'Ad investment', value: F.usd(a.spendAll), delta: vsPrev(r, a.spendAll, p && p.spendAll, 'neutral'), note: spendNote },
      { label: 'Inquiries from ads', value: F.int(a.inq.ads), delta: vsPrev(r, a.inq.ads, p && p.inq.ads, 'up-good'), note: `${F.pct(a.inq.all ? a.inq.ads / a.inq.all : 0, 0)} of all inquiries · ${a.cpi ? F.usd(a.cpi) + ' each' : dash}` },
      { label: 'Move-ins from ads', value: F.int(a.move.ads), delta: vsPrev(r, a.move.ads, p && p.move.ads, 'up-good'), note: `${a.cpmi ? F.usd(a.cpmi) + ' per move-in' : 'None yet in this period'} · ${F.pct(a.move.all ? a.move.ads / a.move.all : 0, 0)} of all move-ins` },
      { label: r.sc.type === 'comm' ? 'Occupancy' : 'Occupancy, advertised', value: F.pct(a.occ), delta: delta(a.occ, a.occB, 'up-good', 'May 31', true), note: `Before ads (May 31): ${F.pct(a.occB)}` + (r.sc.type === 'comm' ? ` · ${F.int(a.occEnd)} of ${F.int(a.units)} units` : '') },
    ], o);
  };

  B.funnel = (h, r, o) => {
    const c = COL(), t = r.t, cmpOnly = r.sc.cmpOnly;
    const rows = [['Inquiries', 'inq'], ['Tours', 'tour'], ['Move-ins', 'move']];
    const rate = (st0, st1, part) => t[st0][part] ? F.pct(t[st1][part] / t[st0][part], 0) : dash;
    const seg = (v, all, col) => all && v ? `<span class="fn-seg" style="width:${(v / all * 100).toFixed(2)}%;background:${col}"></span>` : '';
    let html = cmpOnly ? '' : legend([[c.ads, 'From ads', 'box'], [c.ref, 'Other sources', 'box']]);
    html += '<div class="funnel">';
    rows.forEach(([lab, st], k) => {
      if (k) html += `<div class="fn-row"><span></span><div class="fn-step">↓ ${cmpOnly ? `${rate(rows[k - 1][1], st, 'all')} moved on` : `${rate(rows[k - 1][1], st, 'ads')} of ad ${rows[k - 1][0].toLowerCase()} · ${rate(rows[k - 1][1], st, 'other')} of others`}</div></div>`;
      html += `<div class="fn-row"><span class="fn-label">${lab}</span><div class="fn-bar">${cmpOnly ? seg(t[st].all, t[st].all, c.ref) : seg(t[st].ads, t[st].all, c.ads) + seg(t[st].other, t[st].all, c.ref)}</div>` +
        `<div class="fn-nums">${cmpOnly ? `<span>All sources <b>${F.int(t[st].all)}</b></span>` : `<span>Ads <b>${F.int(t[st].ads)}</b> · Other <b>${F.int(t[st].other)}</b></span><span>Total <b>${F.int(t[st].all)}</b></span>`}</div></div>`;
    });
    html += '</div>';
    card(h, 'From inquiry to move-in', `${esc(r.sc.label)} · ${esc(r.label)} · ${cmpOnly ? 'all sources; no ads ran here' : 'bars show the share from ads'}`, html, o);
  };

  function divColor(c, v, m) { return C.interp(c.div, 0.5 + Math.max(-1, Math.min(1, v / m)) / 2); }
  function mapScale(r) {
    const vals = CM.map(c => Math.abs(r.rows[c.i].occChg)).sort((a, b) => a - b);
    return Math.max(0.04, Math.ceil(vals[Math.floor(vals.length * 0.85)] * 100 / 2) * 2 / 100);
  }
  function commTip(r) {
    return p => {
      const c = BYID[p.id], t = r.rows[c.i];
      return `<div class="tip-title">${esc(c.name)}</div><div class="tip-sub">${esc(c.city)}, ${esc(c.state)} · ${esc(REG[c.region])}${c.group === 'comparison' ? ' · comparison, no ads' : ''}</div>` +
        C.tipRow('', 'Occupancy', F.pct(t.occ)) + C.tipRow('', 'Since May 31', F.pts(t.occChg)) +
        (c.group === 'ads' ? C.tipRow('', 'Ad spend', F.usd(t.spendAll)) + C.tipRow('', 'Move-ins from ads', F.int(t.move.ads)) + C.tipRow('', 'Cost per move-in', usdOr(t.cpmi)) : C.tipRow('', 'Move-ins', F.int(t.move.all))) +
        `<div class="tip-sub">${esc(r.label)}${p.click ? ' · click to open' : ''}</div>`;
    };
  }
  function drawCommMap(host, r, o) {
    const c = COL(), m = mapScale(r), sc = r.sc, inScope = new Set(sc.ids);
    const pts = CM.map(cc => {
      const g = L.geo.points[cc.id];
      return { id: cc.id, name: cc.name, m: g.m, s: g.s, color: cc.group === 'ads' ? divColor(c, r.rows[cc.i].occChg, m) : null, sel: sc.type === 'comm' && sc.comm.id === cc.id, dim: sc.type === 'region' && !inScope.has(cc.i), click: !o.bare };
    });
    const nMetro = CM.filter(inMetro).length;
    C.commMap(host.querySelector('.map-host'), {
      geo: L.geo, points: pts, label: 'Map of Lifespark communities', maxHeight: o.mh || 560, sideMaxHeight: o.smh, metroLabel: `Twin Cities area (${nMetro})`,
      tip: commTip(r), onClick: o.bare ? null : p => openScope('c-' + p.id),
    });
    const lg = document.createElement('div');
    lg.className = 'map-legend';
    lg.innerHTML = `<div class="ml-group"><span class="ml-title">Occupancy since May 31</span><span class="ramp-legend"><span>${F.pts(-m, 0)} or less</span><span class="ramp" style="background:linear-gradient(90deg,${c.div.join(',')})"></span><span>${F.pts(m, 0)} or more</span></span></div>` +
      `<div class="ml-group"><span class="lg"><i class="pt-cmp"></i>Comparison, no ads</span>${sc.type === 'comm' ? '<span class="lg"><i class="pt-sel"></i>Selected</span>' : ''}${sc.type === 'region' ? `<span class="lg"><i class="pt-dot"></i>${esc(sc.label)}; others faded</span>` : ''}</div>` +
      `<p class="map-note">Twin Cities area on the left; the rest of Minnesota and Wisconsin on the right.</p>`;
    host.querySelector('.cmap-b').appendChild(lg);
  }
  B.map = (h, r, o) => {
    card(h, 'Where occupancy moved', `${esc(r.label)} · each dot is a community; ${o.bare || o.print ? 'color shows the change since the ads started' : 'click one to open it'}`, '<div class="map-host"></div>', o);
    drawCommMap(h, r, o);
  };

  B.rank = (h, r, o) => {
    if (r.sc.type === 'comm') return B.compare(h, r, o);
    const list = ranked(r), n = Math.min(o.n || 5, Math.floor(list.length / 2));
    if (n < 1) { card(h, 'Cost per move-in by community', esc(r.label), '<p class="empty">Not enough ad move-ins in this period to rank communities. Pick a longer period.</p>', o); return; }
    const li = x => `<li>${cName(x.c, { noBtn: o.bare })}<span class="v">${F.usd(x.t.cpmi)}<small>${plural(x.t.move.ads, 'move-in')}</small></span></li>`;
    card(h, 'Cost per move-in by community', `${esc(r.label)} · ad spend divided by move-ins from ads`,
      `<div class="rank"><div><h4>Lowest cost per move-in</h4><ol>${list.slice(0, n).map(li).join('')}</ol></div><div><h4>Highest cost per move-in</h4><ol>${list.slice(-n).reverse().map(li).join('')}</ol></div></div>` +
      (o.bare ? '' : `<p class="note">${list.length} of ${r.sc.adv.length} advertised communities had an ad move-in in this period.</p>`), o);
  };
  B.compare = (h, r, o) => {
    const c = r.sc.comm, t = r.rows[c.i], comp = r.company, nA = ADV.length;
    const avg = v => v / nA;
    const rankOf = (fn, asc) => { const vals = ADV.map(i => fn(r.rows[i])).filter(v => v != null).sort((a, b) => asc ? a - b : b - a); const v = fn(t); return v == null ? null : vals.indexOf(v) + 1; };
    let rows;
    if (c.group === 'comparison') {
      const tc = roll(CMP, r.i0, r.i1), days = r.len;
      const per100 = (x, st) => x[st].all / x.units * 100 / days * 30.44;
      rows = [
        { m: 'Inquiries per 100 units a month', a: F.dec(per100(t, 'inq'), 1), b: F.dec(per100(tc, 'inq'), 1), c: F.dec(per100(comp, 'inq'), 1) },
        { m: 'Move-ins per 100 units a month', a: F.dec(per100(t, 'move'), 2), b: F.dec(per100(tc, 'move'), 2), c: F.dec(per100(comp, 'move'), 2) },
        { m: 'Occupancy', a: F.pct(t.occ), b: F.pct(tc.occ), c: F.pct(comp.occ) },
        { m: 'Change since May 31', a: F.pts(t.occChg), b: F.pts(tc.occChg), c: F.pts(comp.occChg) },
      ];
      card(h, `How ${esc(c.name)} compares`, `${esc(r.label)} · no ads here`, '<div class="t"></div>', o);
      C.table(h.querySelector('.t'), { noSort: true, rows, columns: [{ key: 'm', label: 'Measure' }, { key: 'a', label: 'This community', num: 1 }, { key: 'b', label: 'All comparison', num: 1 }, { key: 'c', label: 'Advertised', num: 1 }] });
      return;
    }
    const rk = (fn, asc) => { const k = rankOf(fn, asc); return k ? `#${k} of ${nA}` : dash; };
    rows = [
      { m: 'Inquiries from ads', a: F.int(t.inq.ads), b: F.dec(avg(comp.inq.ads), 0), k: rk(x => x.inq.ads) },
      { m: 'Cost per inquiry', a: usdOr(t.cpi), b: usdOr(comp.cpi), k: rk(x => x.cpi, true) },
      { m: 'Tour rate, ad inquiries', a: t.tourRate == null ? dash : F.pct(t.tourRate, 0), b: F.pct(comp.tourRate, 0), k: rk(x => x.tourRate) },
      { m: 'Move-ins from ads', a: F.int(t.move.ads), b: F.dec(avg(comp.move.ads), 1), k: rk(x => x.move.ads) },
      { m: 'Cost per move-in', a: usdOr(t.cpmi), b: usdOr(comp.cpmi), k: rk(x => x.cpmi, true) },
      { m: 'Occupancy change', a: F.pts(t.occChg), b: F.pts(comp.occChg), k: rk(x => x.occChg) },
    ];
    card(h, `How ${esc(c.name)} compares`, `${esc(r.label)} · against the average advertised community`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), { noSort: true, rows, columns: [{ key: 'm', label: 'Measure' }, { key: 'a', label: 'This community', num: 1 }, { key: 'b', label: 'Average', num: 1 }, { key: 'k', label: 'Rank', num: 1 }] });
  };

  function linesCard(h, r, o, spec) {
    const bk = spec.bk || buckets(r.i0, r.i1, grainOf(r));
    const items = spec.series.map(s => [s.color, s.name]).concat(spec.ref ? [[spec.ref.color, spec.ref.legend, 'dash']] : []);
    card(h, spec.title, spec.sub || `${esc(r.sc.label)} · ${esc(r.label)} · ${grainWord(r)}`, (items.length > 1 ? legend(items) : '') + '<div class="chart"></div>' + (spec.note ? `<p class="note">${spec.note}</p>` : ''), o);
    C.lines(h.querySelector('.chart'), {
      label: spec.title, labels: bk.map(b => b.label), height: o.h || spec.h || 260, yFmt: spec.yFmt, yMin: spec.yMin, yMinSpan: spec.yMinSpan,
      xFmt: (i, long) => long ? bk[i].long : bk[i].label, events: spec.events,
      series: spec.series.map(s => ({ name: s.name, color: s.color, area: !spec.noArea, dots: spec.dots, values: bk.map(b => s.fn(b)) })),
      ref: spec.ref ? { value: spec.ref.value } : null, xTicks: spec.xTicks !== undefined ? spec.xTicks : monthTicks(bk),
    });
  }
  B.trend = (h, r, o) => {
    const c = COL(), ids = r.sc.ids;
    const perDay = (b, part) => { const t = roll(ids, b.i0, b.i1); return t.inq[part] / (b.i1 - b.i0 + 1); };
    const base = roll(ids, BS, BE).inq.all / (BE - BS + 1);
    const series = [{ name: 'All inquiries', color: c.ads, fn: b => perDay(b, 'all') }];
    if (!r.sc.cmpOnly) series.push({ name: 'From ads', color: c.gs, fn: b => perDay(b, 'ads') });
    linesCard(h, r, o, {
      title: 'Inquiries', yFmt: (v, t) => t ? F.dec(v, 1) + ' per day' : F.dec(v, v && v < 10 && v % 1 ? 1 : 0),
      series, ref: { value: base, color: c.base, legend: `Before ads (Jan–May): ${F.dec(base, 1)} per day` },
    });
  };
  B.sources = (h, r, o) => {
    const c = COL(), t = r.t, col = { gs: c.gs, gp: c.gp, meta: c.meta, board: c.board, org: c.org, ref: c.ref };
    const rows = SRC.filter(k => t.inq[k] > 0 || OTHER.includes(k)).map(k => ({ label: LONG[k], value: t.inq[k], display: `${F.int(t.inq[k])} · ${F.pct(t.inq.all ? t.inq[k] / t.inq.all : 0, 0)}`, color: col[k], sub: o.print ? '' : `${F.int(t.tour[k])} tours · ${plural(t.move[k], 'move-in')}` }));
    card(h, 'Inquiries by source', `${esc(r.sc.label)} · ${esc(r.label)} · from the sales CRM`, '<div class="hbars"></div>', o);
    C.hbars(h.querySelector('.hbars'), { rows });
  };

  // ---- Communities tab
  function tableScope(r) { return r.sc.type === 'comm' ? scopeOf('r-' + r.sc.region) : r.sc; }
  B.kpisComms = (h, r, o) => {
    const sc = tableScope(r), adv = sc.adv.map(i => ({ c: CM[i], t: r.rows[i] }));
    const cp = adv.filter(x => x.t.cpmi).map(x => x.t.cpmi).sort((a, b) => a - b);
    const med = cp.length ? cp[Math.floor((cp.length - 1) / 2)] : null;
    const up = adv.filter(x => x.t.occChg > 0).length, cmpUp = sc.cmp.filter(i => r.rows[i].occChg > 0).length;
    const best = adv.slice().sort((a, b) => b.t.occChg - a.t.occChg)[0];
    const rr = Object.assign({}, r, { sc });
    kpiRow(h, rr, [
      { label: 'Communities', value: F.int(sc.ids.length), note: `${sc.adv.length} advertised · ${sc.cmp.length} comparison` },
      { label: 'Median cost per ad move-in', value: usdOr(med), note: cp.length ? `Range ${F.usd(cp[0])} – ${F.usd(cp[cp.length - 1])}` : 'No ad move-ins yet' },
      { label: 'Occupancy up since May 31', value: `${up} of ${adv.length}`, note: sc.cmp.length ? `Comparison: ${cmpUp} of ${sc.cmp.length}` : 'Advertised communities' },
      { label: 'Biggest occupancy gain', value: best ? F.pts(best.t.occChg) : dash, note: best ? esc(best.c.name) : '' },
    ], Object.assign({ noCompare: true, head: r.sc.type === 'comm' ? `${REG[r.sc.region]}, where ${r.sc.label} is` : 'Communities' }, o));
  };
  B.scorecard = (h, r, o) => {
    const sc = tableScope(r);
    let ids = sc.ids.slice();
    if (o.part) { ids.sort((a, b) => CM[a].name.localeCompare(CM[b].name)); const half = Math.ceil(ids.length / 2); ids = o.part === 1 ? ids.slice(0, half) : ids.slice(half); }
    const rows = ids.map(i => {
      const c = CM[i], t = r.rows[i], ads = c.group === 'ads';
      return { c, name: c.name, spend: ads ? t.spendAll : null, inq: ads ? t.inq.ads : null, tour: ads ? t.tour.ads : null, move: ads ? t.move.ads : null, cpmi: ads ? t.cpmi : null, occ: t.occ, chg: t.occChg };
    });
    const tot = roll(sc.ids, r.i0, r.i1), ta = roll(sc.adv, r.i0, r.i1);
    const showTour = !o.compact;
    const sub = o.part ? `${esc(r.label)} · "Ad" columns count only leads from ads` : `${esc(sc.label)} · ${esc(r.label)} · ${o.bare ? '' : 'sort any column · click a name to open it · '}"Ad" columns count only leads from ads`;
    card(h, o.part ? `Every community, ${o.part === 1 ? 'A–' + rows[rows.length - 1].name.slice(0, 1) : rows[0].name.slice(0, 1) + '–Z'}` : (o.title || 'Community scorecard'), sub, '<div class="t"></div>', o);
    const nm = v => v == null ? `<span class="muted">${dash}</span>` : F.int(v);
    C.table(h.querySelector('.t'), {
      rows, sort: o.part ? null : { key: 'chg', dir: -1 }, noSort: !!(o.bare || o.print), compact: !!(o.bare || o.print),
      rowAttr: x => `data-c="${x.c.id}"${r.sc.type === 'comm' && r.sc.comm.id === x.c.id ? ' class="sel-row"' : ''}`,
      total: o.part === 1 ? null : { name: `${sc.label}: ${sc.ids.length}`, spend: ta.spendAll, inq: ta.inq.ads, tour: ta.tour.ads, move: ta.move.ads, cpmi: ta.cpmi, occ: tot.occ, chg: tot.occChg },
      columns: [
        { key: 'name', label: 'Community', fmt: (v, x) => x.c ? cName(x.c, { noBtn: o.bare, print: o.print, region: sc.type === 'all' && !o.bare && !o.print }) : `<b>${esc(v)}</b>` },
        { key: 'spend', label: 'Ad spend', num: 1, fmt: v => v == null ? `<span class="muted">${dash}</span>` : F.usd(v) },
        { key: 'inq', label: 'Ad inquiries', num: 1, fmt: nm },
        ...(showTour ? [{ key: 'tour', label: 'Ad tours', num: 1, fmt: nm }] : []),
        { key: 'move', label: 'Ad move-ins', num: 1, fmt: nm },
        { key: 'cpmi', label: 'Cost / move-in', num: 1, fmt: (v, x) => v == null ? `<span class="muted">${dash}</span>` : F.usd(v) },
        { key: 'occ', label: 'Occupancy', num: 1, fmt: v => F.pct(v) },
        { key: 'chg', label: 'Since May 31', num: 1, fmt: v => `<span class="${v > 0.0005 ? 'pos' : v < -0.0005 ? 'neg' : ''}">${F.pts(v)}</span>` },
      ],
    });
  };
  B.regions = (h, r, o) => {
    const rows = L.regions.map(rg => {
      const ids = CM.filter(c => c.region === rg.key).map(c => c.i), adv = ids.filter(i => CM[i].group === 'ads');
      const ta = roll(adv, r.i0, r.i1);
      return { key: rg.key, name: rg.name, n: ids.length, spend: ta.spendAll, move: ta.move.ads, cpmi: ta.cpmi, chg: ta.occChg };
    });
    card(h, 'By region', `${esc(r.label)} · advertised communities${o.bare || o.print ? '' : ' · click a region to open it'}`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), {
      rows, sort: { key: 'chg', dir: -1 }, noSort: !!(o.bare || o.print), compact: !!o.print,
      rowAttr: x => (r.sc.region === x.key ? 'class="sel-row"' : ''),
      columns: [
        { key: 'name', label: 'Region', fmt: (v, x) => o.print ? `<b>${esc(v)}</b> <small class="nb">· ${x.n}</small>` : `<span class="cname">${o.bare ? `<b>${esc(v)}</b>` : `<button class="linkbtn" data-open="r-${x.key}">${esc(v)}</button>`}<small>${plural(x.n, 'community', 'communities')}</small></span>` },
        { key: 'move', label: 'Ad move-ins', num: 1, fmt: F.int },
        { key: 'cpmi', label: 'Cost / move-in', num: 1, fmt: usdOr },
        { key: 'chg', label: 'Occupancy', num: 1, fmt: v => `<span class="${v > 0.0005 ? 'pos' : v < -0.0005 ? 'neg' : ''}">${F.pts(v)}</span>` }],
    });
  };

  // ---- Channels tab
  B.chanCards = (h, r, o) => {
    const c = COL(), a = r.a, list = chanStats(a);
    if (!list.length) { h.innerHTML = `<p class="empty">No ads ran for ${esc(r.sc.label)}; it is in the comparison group.</p>`; return; }
    h.innerHTML = (o.noHead ? '' : `<p class="kpi-head"><b>By channel</b> · ${esc(r.sc.label)} · ${esc(r.label)}</p>`) + `<div class="chan-grid${list.length === 3 ? ' n3' : ''}">` + list.map(x => `
      <section class="chan" style="--c:${c[x.k]}"><div class="chan-h"><h3>${esc(NAME[x.k])}</h3><span>${F.pct(x.spend / a.spendAll, 0)} of ad spend</span></div>
      <dl class="chan-stats"><div><dt>Investment</dt><dd>${F.usd(x.spend)}</dd></div><div><dt>Inquiries</dt><dd>${F.int(x.inq)}</dd></div>
      <div><dt>Cost per inquiry</dt><dd>${usdOr(x.cpi)}</dd></div><div><dt>Move-ins</dt><dd>${F.int(x.move)}</dd></div></dl></section>`).join('') + '</div>';
  };
  B.chanTable = (h, r, o) => {
    const list = chanStats(r.a), a = r.a;
    if (!list.length) { card(h, 'Channel detail', esc(r.label), '<p class="empty">No ads ran here.</p>', o); return; }
    card(h, 'Channel detail', `${esc(r.sc.label)} · ${esc(r.label)}`, '<div class="t"></div>' + (o.bare || o.lean ? '' : `<p class="note">Billboards have no clicks; their inquiries are calls to the phone number shown only on the board. Plays: an 8-second spot every 256 seconds, ${F.int(L.meta.plays_day)} a day.</p>`), o);
    C.table(h.querySelector('.t'), {
      rows: list.map(x => Object.assign({ name: NAME[x.k] }, x)), sort: { key: 'spend', dir: -1 }, noSort: !!(o.bare || o.print), compact: !!(o.bare || o.print),
      total: { name: 'All ads', spend: a.spendAll, imps: a.impsAll, inq: a.inq.ads, cpi: a.cpi, tourRate: a.tourRate, move: a.move.ads, cpmi: a.cpmi },
      columns: [
        { key: 'name', label: 'Channel' }, { key: 'spend', label: 'Spend', num: 1, fmt: F.usd }, { key: 'imps', label: 'Impressions', num: 1, fmt: v => F.compact(v) },
        ...(o.bare || o.lean ? [] : [{ key: 'ctr', label: 'Click rate', num: 1, fmt: v => v == null ? dash : F.pct(v, 2) }, { key: 'cpc', label: 'Cost / click', num: 1, fmt: v => v == null ? dash : F.usd2(v) }]),
        { key: 'inq', label: 'Inquiries', num: 1, fmt: F.int }, { key: 'cpi', label: 'Cost / inquiry', num: 1, fmt: usdOr },
        { key: 'tourRate', label: 'Toured', num: 1, fmt: v => v == null ? dash : F.pct(v, 0) },
        { key: 'move', label: 'Move-ins', num: 1, fmt: F.int }, { key: 'cpmi', label: 'Cost / move-in', num: 1, fmt: usdOr }],
    });
  };
  B.chanTrend = (h, r, o) => {
    const c = COL(), ids = r.sc.adv;
    const g = r.len > 70 ? 'month' : r.len > 14 ? 'week' : 'day';
    const bk = buckets(r.i0, r.i1, g), ks = CHN.filter(k => r.a.spend[k] > 0);
    card(h, 'Inquiries from each channel', `${esc(r.sc.label)} · ${esc(r.label)} · per ${g}`, legend(ks.map(k => [c[k], NAME[k], 'box'])) + '<div class="chart"></div>', o);
    const vals = bk.map(b => roll(ids, b.i0, b.i1));
    C.bars(h.querySelector('.chart'), {
      label: 'Inquiries from each channel', labels: bk.map(b => b.label), height: o.h || 260, yFmt: v => F.int(v),
      series: ks.map(k => ({ name: NAME[k], color: c[k], values: vals.map(t => t.inq[k]) })),
      partial: bk.map(b => g === 'week' ? b.i1 - b.i0 < 6 : g === 'month' ? b.i1 - b.i0 < 27 : false),
      tip: i => `<div class="tip-title">${esc(bk[i].long)}</div>` + ks.map(k => C.tipRow(c[k], NAME[k], F.int(vals[i].inq[k]))).join('') + C.tipRow('', 'All ads', F.int(vals[i].inq.ads)),
    });
  };
  B.chanWhere = (h, r, o) => {
    const c = COL();
    const isComm = r.sc.type === 'comm';
    const groups = r.sc.type === 'all' ? L.regions.map(rg => ({ name: rg.name, ids: CM.filter(x => x.region === rg.key && x.group === 'ads').map(x => x.i) }))
      : (isComm ? [{ name: r.sc.label, ids: r.sc.adv }, { name: 'All advertised', ids: ADV }] : r.sc.adv.map(i => ({ name: CM[i].name, ids: [i] })));
    if (!r.sc.adv.length) { card(h, 'Cost per inquiry by channel', esc(r.label), '<p class="empty">No ads ran here.</p>', o); return; }
    const avg = {}; CHN.forEach(k => { const t = r.company; avg[k] = t.inq[k] ? t.spend[k] / t.inq[k] : null; });
    const rows = groups.map(gp => { const t = roll(gp.ids, r.i0, r.i1), o2 = { name: gp.name }; CHN.forEach(k => { o2[k] = t.spend[k] > 0 ? (t.inq[k] ? t.spend[k] / t.inq[k] : Infinity) : null; }); return o2; });
    const cell = k => v => v == null ? `<span class="muted">${dash}</span>` : v === Infinity ? '<span class="muted">No inquiries</span>' : F.usd(v);
    card(h, 'Cost per inquiry by channel', `${esc(r.label)} · shaded green when cheaper than the company average, orange when dearer`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), {
      rows, noSort: !!(o.bare || o.print) || isComm, sort: isComm ? null : { key: 'gs', dir: 1 }, compact: true,
      columns: [{ key: 'name', label: r.sc.type === 'all' ? 'Region' : 'Community' }].concat(CHN.map(k => ({ key: k, label: SHORTCH[k], num: 1, fmt: cell(k) }))),
      after: el => {
        // shade cells against the company average for that channel
        const body = el.querySelectorAll('tbody tr');
        body.forEach(tr => {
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
    const ids = r.sc.adv.filter(i => CM[i].board);
    if (!ids.length) {
      card(h, 'Billboards', esc(r.label), `<p class="empty">${r.sc.cmpOnly ? 'No ads ran here.' : `No digital board in our inventory sits within ${L.meta.board_max_miles} miles of ${r.sc.type === 'comm' ? 'this community' : 'these communities'}, so the billboard share of the budget went to Google and Meta.`}</p>`, o);
      return;
    }
    const rows = ids.map(i => { const c = CM[i], t = r.rows[i]; return { c, name: c.name, where: c.board.where, miles: c.board.miles, imps: t.imps.board, calls: t.inq.board, tours: t.tour.board, move: t.move.board }; });
    const lim = o.limit ? rows.sort((a, b) => b.calls - a.calls).slice(0, o.limit) : rows;
    card(h, 'Billboards near each community', `${esc(r.label)} · ${ids.length} of ${r.sc.adv.length} advertised communities have a digital board within ${L.meta.board_max_miles} miles${o.limit && rows.length > o.limit ? ` · top ${o.limit} by calls` : ''}`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), {
      rows: lim, sort: { key: 'calls', dir: -1 }, noSort: !!(o.bare || o.print), compact: !!(o.bare || o.print),
      columns: [
        { key: 'name', label: 'Community', fmt: (v, x) => cName(x.c, { noBtn: o.bare, print: o.print }) },
        { key: 'where', label: 'Board', fmt: (v, x) => `<span class="cname"><span>${esc(x.c.board.where)}</span><small>${esc(x.c.board.city)} · ${esc(x.c.board.operator)}</small></span>` },
        { key: 'miles', label: 'Miles away', num: 1, fmt: v => F.dec(v, 1) }, ...(o.print ? [] : [{ key: 'imps', label: 'Impressions', num: 1, fmt: v => F.compact(v) }]),
        { key: 'calls', label: 'Calls', num: 1, fmt: F.int }, { key: 'move', label: 'Move-ins', num: 1, fmt: F.int }],
    });
  };

  // ---- Did the ads work?
  B.kpisLift = (h, r, o) => {
    const d = r.did, cmpOnly = r.sc.cmpOnly, all = cmpOnly ? didFor(scopeOf('all'), r.i0, r.i1) : d;
    const lab = cmpOnly ? r.sc.label : r.sc.type === 'all' ? 'advertised' : r.sc.type === 'comm' ? r.sc.label : 'advertised · ' + r.sc.label;
    kpiRow(h, r, [
      { label: `Move-ins, ${lab}`, value: F.sgn(d.advChg), note: `${F.dec(d.advBefore, 2)} → ${F.dec(d.advAfter, 2)} per 100 units a month, Jan–May → this period` },
      { label: 'Move-ins, comparison (no ads)', value: F.sgn(d.cmpChg), note: `${F.dec(d.cmpBefore, 2)} → ${F.dec(d.cmpAfter, 2)} per 100 units a month` },
      { label: `Occupancy, ${lab}`, value: F.pts(d.advOcc), note: `Since May 31 · now ${F.pct(d.advOccNow)}` },
      { label: 'Occupancy, comparison (no ads)', value: F.pts(d.cmpOcc), note: `Since May 31 · now ${F.pct(d.cmpOccNow)}` },
    ].concat(cmpOnly ? [] : []), Object.assign({ noCompare: true, head: 'Before and after June 1' }, o));
  };
  function weekEnds(i1) { const out = []; let s = 0; while (s <= i1) { let e = s; while (e < i1 && wday(e + 1) !== 0) e++; out.push({ i0: s, i1: e, label: fmtDay(s), long: 'Week of ' + period(s, e) }); s = e + 1; } return out; }
  B.occTrend = (h, r, o) => {
    const c = COL(), adv = r.sc.adv.length ? r.sc.adv : r.sc.ids;
    const bk = weekEnds(r.i1);
    const occ = (ids, i) => { let a = 0, u = 0; ids.forEach(ci => { a += P[ci].occ[i]; u += CM[ci].units; }); return a / u; };
    const sA = bk.map(b => occ(adv, b.i1)), sC = bk.map(b => occ(CMP, b.i1));
    const lo = Math.floor((Math.min(...sA, ...sC) - 0.01) * 50) / 50;
    const startIdx = bk.findIndex(b => b.i0 <= AS && b.i1 >= AS);
    const nameA = r.sc.cmpOnly ? r.sc.label : r.sc.type === 'all' ? 'Advertised communities' : r.sc.type === 'comm' ? r.sc.label : `Advertised · ${r.sc.label}`;
    linesCard(h, r, o, {
      title: 'Occupancy before and after the ads', sub: `Week by week, Jan 1 – ${fmtDay(r.i1, true)} · end of each week`, bk, h: o.h || 270, noArea: true,
      yMin: lo, yFmt: (v, t) => F.pct(v, t ? 1 : 0), events: startIdx >= 0 ? [{ i: startIdx, label: 'Ads start Jun 1' }] : [],
      series: [{ name: nameA, color: c.ads, fn: (b, k) => occ(adv, b.i1) }, { name: 'Comparison, no ads', color: c.cmp, fn: b => occ(CMP, b.i1) }],
    });
  };
  B.moveTrend = (h, r, o) => {
    const c = COL(), adv = r.sc.adv.length ? r.sc.adv : r.sc.ids;
    const bk = buckets(0, r.i1, 'month');
    const per100 = (ids, b) => { const t = roll(ids, b.i0, b.i1); return t.move.all / t.units * 100 / (b.i1 - b.i0 + 1) * 30.44; };
    linesCard(h, r, o, {
      title: 'Move-ins per 100 units', sub: `Month by month, Jan – ${MON[dt(r.i1).getUTCMonth()]} ${dt(r.i1).getUTCFullYear()} · a short last month is scaled to 30 days`, bk, h: o.h || 250, noArea: true, dots: true, xTicks: null,
      yFmt: (v, t) => t ? F.dec(v, 2) : F.dec(v, v % 1 ? 1 : 0), events: [{ i: 5, label: 'Ads start' }],
      series: [{ name: r.sc.cmpOnly ? r.sc.label : 'Advertised', color: c.ads, fn: b => per100(adv, b) }, { name: 'Comparison, no ads', color: c.cmp, fn: b => per100(CMP, b) }],
    });
  };
  B.beforeAfter = (h, r, o) => {
    const adv = r.sc.adv.length ? r.sc.adv : r.sc.ids;
    const per = (ids, a, b, st) => { const t = roll(ids, a, b); return t[st].all / t.units * 100 / (b - a + 1) * 30.44; };
    const rows = [['Inquiries', 'inq', 1], ['Tours', 'tour', 1], ['Move-ins', 'move', 2]].map(([m, st, d]) => ({
      m, a0: F.dec(per(adv, BS, BE, st), d), a1: F.dec(per(adv, r.i0, r.i1, st), d), c0: F.dec(per(CMP, BS, BE, st), d), c1: F.dec(per(CMP, r.i0, r.i1, st), d) }));
    const ta = roll(adv, r.i0, r.i1), tc = roll(CMP, r.i0, r.i1);
    rows.push({ m: 'Occupancy', a0: F.pct(ta.occB), a1: F.pct(ta.occ), c0: F.pct(tc.occB), c1: F.pct(tc.occ) });
    const g = r.sc.type === 'comm' ? 'Here' : 'Ads';
    card(h, 'Before and after, side by side', `Per 100 units a month · "${g}" = ${r.sc.type === 'comm' ? esc(r.sc.label) : 'advertised communities'}, "No ads" = comparison group · before = Jan–May, after = ${esc(r.label)}`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), { noSort: true, compact: !!(o.bare || o.print), rows, columns: [
      { key: 'm', label: 'Measure' }, { key: 'a0', label: `${g} before`, num: 1 }, { key: 'a1', label: `${g} after`, num: 1 },
      { key: 'c0', label: 'No ads before', num: 1 }, { key: 'c1', label: 'No ads after', num: 1 }] });
  };
  B.regionLift = (h, r, o) => {
    const rows = L.regions.map(rg => {
      const ids = CM.filter(c => c.region === rg.key && c.group === 'ads').map(c => c.i);
      const dd = didFor({ adv: ids, ids }, r.i0, r.i1);
      return { key: rg.key, name: rg.name, before: dd.advBefore, after: dd.advAfter, chg: dd.advChg, occ: dd.advOcc };
    });
    card(h, 'By region, before and after', `${esc(r.label)} vs Jan–May · move-ins per 100 units a month, advertised communities`, '<div class="t"></div>', o);
    C.table(h.querySelector('.t'), {
      rows, sort: { key: 'chg', dir: -1 }, noSort: !!(o.bare || o.print), compact: !!(o.bare || o.print), rowAttr: x => (r.sc.region === x.key ? 'class="sel-row"' : ''),
      total: (() => { const dd = r.sc.type === 'all' ? r.did : didFor(scopeOf('all'), r.i0, r.i1); return { name: 'All advertised', before: dd.advBefore, after: dd.advAfter, chg: dd.advChg, occ: dd.advOcc }; })(),
      columns: [
        { key: 'name', label: 'Region' }, { key: 'before', label: 'Jan–May', num: 1, fmt: v => F.dec(v, 2) }, { key: 'after', label: 'This period', num: 1, fmt: v => F.dec(v, 2) },
        { key: 'chg', label: 'Change', num: 1, fmt: v => `<span class="${v > 0 ? 'pos' : 'neg'}">${F.sgn(v)}</span>` },
        { key: 'occ', label: 'Occupancy since May 31', num: 1, fmt: v => `<span class="${v > 0.0005 ? 'pos' : v < -0.0005 ? 'neg' : ''}">${F.pts(v)}</span>` }],
    });
    if (!o.bare) h.insertAdjacentHTML('beforeend', `<p class="note">Comparison group, same months: ${F.dec(dd0().cmpBefore, 2)} → ${F.dec(dd0().cmpAfter, 2)} move-ins per 100 units a month (${F.sgn(dd0().cmpChg)}), occupancy ${F.pts(dd0().cmpOcc)}.</p>`);
    function dd0() { return didFor(scopeOf('all'), r.i0, r.i1); }
  };

  // ------------------------------------------------------------------ layouts
  const att = o => o ? ` data-o='${JSON.stringify(o)}'` : '';
  const blk = (name, cls, o) => `<section class="card ${cls || ''}" data-b="${name}"${att(o)}></section>`;
  const div = (name, cls, o) => `<div class="${cls || ''}" data-b="${name}"${att(o)}></div>`;
  const TABS = {
    overview: () => div('answer', 'answer-host') + div('kpisOverview', 'kpi-host') + `<div class="grid">
      ${blk('map', 'span-7')}<div class="span-5 stack">${blk('funnel')}${blk('sources')}</div>
      ${blk('trend', 'span-12')}
      ${blk('rank', 'span-12')}</div>`,
    communities: () => div('kpisComms', 'kpi-host') + `<div class="grid">
      ${blk('map', 'span-7')}${blk('regions', 'span-5')}
      ${blk('scorecard', 'span-12')}</div>`,
    channels: () => div('chanCards', 'kpi-host') + `<div class="grid">
      ${blk('chanTable', 'span-12')}
      ${blk('chanTrend', 'span-6')}${blk('chanWhere', 'span-6')}
      ${blk('boards', 'span-12')}</div>`,
    results: () => div('kpisLift', 'kpi-host') + `<div class="grid">
      ${blk('occTrend', 'span-12')}
      ${blk('moveTrend', 'span-7')}${blk('beforeAfter', 'span-5')}
      ${blk('regionLift', 'span-12')}</div>`,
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
  const titleSub = r => r.sc.type === 'all' ? `${CM.length} senior living communities · Minnesota & Wisconsin` : r.sc.type === 'region' ? `${r.sc.ids.length} communities · ${esc(r.sc.label)}` : `${esc(r.sc.comm.city)}, ${esc(r.sc.comm.state)} · ${esc(REG[r.sc.region])}${r.sc.cmpOnly ? ' · comparison, no ads' : ''}`;
  const titleName = r => r.sc.type === 'all' ? 'Lifespark' : r.sc.type === 'region' ? `Lifespark · ${esc(r.sc.label)}` : esc(r.sc.label);
  const slideHead = (k, r) => `<div class="slide-top"><span class="st-logo"><img src="${LOGO}" alt=""></span><span class="st-brand">Saint Paul Agency</span><span class="st-kicker">${esc(k)}</span><span class="pill sample">Sample data</span></div>`;
  function slideDefs(r) {
    const nb = { bare: 1, noHead: 1 };
    const cmpOnly = r.sc.cmpOnly;
    const defs = [
      { cls: 'title', html: `<div class="title-wrap"><span class="t-logo"><img src="${LOGO}" alt="Saint Paul Agency"></span><div><div class="t-eyebrow">Ad performance review</div><h2>${titleName(r)}</h2><div class="t-sub">${titleSub(r)}</div><div class="t-period">${esc(r.label)}</div><div class="t-by">Prepared by Saint Paul Agency</div></div></div><span class="pill sample t-pill">Sample data · for illustration</span>` },
      { k: 'Summary', title: 'The headline', body: div('answer') + div('kpisOverview', 'kpi-host', nb) },
      { k: 'Summary', title: 'From inquiry to move-in', body: `<div class="cols-2">${div('funnel', 'panel', { bare: 1 })}${div('sources', 'panel', { bare: 1 })}</div>` },
      { k: 'Communities', title: r.sc.type === 'comm' ? 'Where it sits' : 'Where occupancy moved', body: div('map', 'panel', { bare: 1, mh: 470, smh: 300 }) },
      { k: 'Communities', title: r.sc.type === 'comm' ? 'How it compares' : 'Cost per move-in by community', body: div('rank', 'panel', { bare: 1, n: 5 }) },
    ];
    if (!cmpOnly) {
      defs.push({ k: 'Channels', title: 'What each channel brought', body: div('chanCards', '', nb) });
      defs.push({ k: 'Channels', title: 'Channel detail', body: div('chanTable', 'panel', { bare: 1 }) + div('chanTrend', 'panel', { bare: 1, h: 190 }) });
      defs.push({ k: 'Billboards', title: 'Billboards near the communities', body: div('boards', 'panel', { bare: 1, limit: 7 }) });
    }
    defs.push({ k: 'Before & after', title: 'Occupancy before and after June 1', body: div('kpisLift', 'kpi-host', Object.assign({ n: 3 }, nb)) + div('occTrend', 'panel', { bare: 1, h: 230 }) });
    defs.push({ k: 'Before & after', title: 'Move-ins, advertised and comparison', body: `<div class="cols-2" style="grid-template-columns:1.15fr 1fr">${div('moveTrend', 'panel', { bare: 1, h: 300 })}${div('beforeAfter', 'panel', { bare: 1 })}</div>` });
    defs.push({ cls: 'end', html: `<div class="title-wrap"><span class="t-logo"><img src="${LOGO}" alt="Saint Paul Agency"></span><div><h2>Thank you</h2><div class="t-sub">Every view works for the whole company, a region or one community.</div><div class="t-by">Saint Paul Agency · saintpaulagency.com</div></div></div><span class="pill sample t-pill">Sample data · for illustration</span>` });
    return defs;
  }
  function renderSlide() {
    const r = R(), defs = slideDefs(r), n = defs.length;
    state.slide = Math.max(0, Math.min(n - 1, state.slide));
    const s = defs[state.slide];
    const stage = document.getElementById('stage');
    stage.innerHTML = s.html ? `<section class="slide ${s.cls}">${s.html}</section>` :
      `<section class="slide ${s.cls || ''}">${slideHead(s.k, r)}<h2 class="slide-title">${esc(s.title)}</h2><p class="slide-sub">${esc(r.sc.label)} · ${esc(r.label)}</p><div class="slide-body">${s.body}</div><div class="slide-foot"><span>Lifespark · Ad performance</span><span>${state.slide + 1} / ${n}</span></div></section>`;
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
    const foot = n => `<footer class="sheet-f"><span>Sample data: community names are Lifespark's; every number is made up.</span><span>Page ${n}</span></footer>`;
    let n = 1;
    const sheet = (title, body) => `<article class="sheet">${head}<h2 class="sheet-title">${esc(title)}</h2><div class="sheet-body">${body}</div>${foot(++n)}</article>`;
    const cmpOnly = r.sc.cmpOnly, big = tableScope(r).ids.length > 14;
    const pages = [
      `<article class="sheet cover"><div class="cover-in"><span class="c-logo"><img src="${LOGO}" alt="Saint Paul Agency"></span><div class="c-eyebrow">Ad performance report</div><h1>${titleName(r)}</h1><div class="c-sub">${titleSub(r)}</div><div class="c-period">${esc(r.label)}</div><div class="c-by">Prepared by Saint Paul Agency</div><span class="pill sample">Sample data · for illustration</span></div></article>`,
      sheet('Summary', div('answer', 'answer-host') + div('kpisOverview', 'kpi-host') + `<div class="r-cols">${div('funnel', 'rcard')}${div('sources', 'rcard', { print: 1 })}</div>`),
      sheet(r.sc.type === 'comm' ? 'Where it sits and how it compares' : 'Communities on the map', div('map', 'rcard', { mh: 330, smh: 220, print: 1 }) + (r.sc.type === 'comm' ? div('compare', 'rcard') : div('regions', 'rcard', { print: 1 }))),
    ];
    if (big) {
      pages.push(sheet('Community scorecard', div('scorecard', 'rcard', { part: 1, compact: 1, print: 1 })));
      pages.push(sheet('Community scorecard, continued', div('scorecard', 'rcard', { part: 2, compact: 1, print: 1 })));
    } else pages.push(sheet('Community scorecard', div('kpisComms', 'kpi-host') + div('scorecard', 'rcard', { compact: 1, print: 1 })));
    if (!cmpOnly) {
      pages.push(sheet('Channels', div('chanCards', 'kpi-host', { noHead: 1 }) + div('chanTable', 'rcard', { lean: 1, print: 1 }) + div('chanTrend', 'rcard', { h: 90 })));
      pages.push(sheet('Billboards and cost by channel', div('boards', 'rcard', { limit: r.sc.type === 'region' ? 6 : 8, print: 1 }) + div('chanWhere', 'rcard', { print: 1 })));
    }
    pages.push(sheet('Before and after June 1', div('kpisLift', 'kpi-host') + div('occTrend', 'rcard', { h: 170 }) + div('moveTrend', 'rcard', { h: 150 })));
    pages.push(sheet('Before and after, by region', div('beforeAfter', 'rcard', { print: 1 }) + div('regionLift', 'rcard', { print: 1 })));
    pages.push(sheet('Definitions and data', `<section class="rcard"><div class="card-h"><h3>Definitions</h3></div>${glossaryHtml()}</section>` +
      `<section class="rcard"><div class="card-h"><h3>Where the numbers come from</h3></div><ul class="bullets"><li><b>Ads:</b> daily spend, impressions and clicks per community from Google Ads, Meta and the billboard vendor.</li><li><b>Sales CRM:</b> every inquiry, tour and move-in with its lead source (call tracking, web forms, Meta lead forms).</li><li><b>Occupancy:</b> units and daily move-ins and move-outs per community.</li><li><b>Sample:</b> community names and addresses are Lifespark’s (lifespark.com, Dec 2026); units and every result are made up.</li></ul></section>`));
    return pages.join('');
  }
  function glossaryHtml(short) {
    const items = [
      ['Inquiry', 'A new lead in the sales CRM: a call (tracked number), a web form or a Meta lead form. The source is where the lead came from.'],
      ['From ads', 'Inquiries, tours and move-ins whose lead source is Google Ads (Search or Performance Max), Meta or a billboard phone line.'],
      ['Tour', 'A scheduled visit that happened. Tours and move-ins are counted on the day they happen and credited to the inquiry’s source.'],
      ['Cost per move-in', 'Ad spend divided by move-ins from ads in the same period. Move-ins lag inquiries by weeks, so short periods swing more.'],
      ['Occupancy', 'Occupied units divided by units, at the end of the period. "Since May 31" compares with the day before the ads started.'],
      ['Comparison group', `${CMP.length} communities, one per region, that ran no ads during the campaign.`],
      ['Before and after', 'Jan 1 – May 31 (before the ads) against the period picked above. Rates are per 100 units a month so communities of any size compare.'],
      ['Billboard', `A share of a digital board within ${L.meta.board_max_miles} miles of the community: an 8-second spot every 256 seconds. Calls come to a number shown only on the board.`],
    ];
    return `<dl class="gloss">${(short ? items.slice(0, 8) : items).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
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
    { file: 'communities.csv', title: 'Communities', desc: 'Every community: address, region, units, ad group, monthly budget and its billboard. Names and addresses are Lifespark’s; units are sample values.', fixed: 1,
      head: ['community_id', 'community', 'address', 'city', 'state', 'zip', 'region', 'latitude', 'longitude', 'units_sample', 'group', 'monthly_ad_budget_usd', 'billboard_location', 'billboard_miles_away'],
      rows: sc => sc.ids.map(i => { const c = CM[i]; return [c.id, c.name, c.address, c.city, c.state, c.zip, REG[c.region], c.lat, c.lon, c.units, c.group === 'ads' ? 'Advertised' : 'Comparison (no ads)', c.group === 'ads' ? L.meta.budget_month : 0, c.board ? c.board.where + ', ' + c.board.city : '', c.board ? c.board.miles : '']; }) },
    { file: 'ad_daily.csv', title: 'Ads · daily by community and channel', desc: 'Spend, impressions and clicks from Google Ads (Search, Performance Max), Meta and the billboard vendor.',
      head: ['date', 'community_id', 'channel', 'spend_usd', 'impressions', 'clicks'],
      rows: (sc, a, b) => { const out = []; for (let i = Math.max(a, AS); i <= b; i++) sc.adv.forEach(ci => { const ad = L.ads[ci]; Object.keys(ad).forEach(k => out.push([D[i], CM[ci].id, CHKEY[k], (ad[k].spend[i - AS] / 100).toFixed(2), ad[k].imps[i - AS], ad[k].clicks ? ad[k].clicks[i - AS] : ''])); }); return out; } },
    { file: 'crm_daily.csv', title: 'Sales CRM · daily by community and source', desc: 'Inquiries, tours and move-ins by lead source. The full file starts Jan 1 so the months before the ads can be compared.',
      head: ['date', 'community_id', 'source_key', 'source', 'inquiries', 'tours', 'move_ins'],
      rows: (sc, a, b) => { const out = []; for (let i = a; i <= b; i++) sc.ids.forEach(ci => { const f = L.funnel[ci]; SRC.forEach(s => { const v = [f.inq[s], f.tour[s], f.move[s]].map(x => x.charCodeAt(i) - 48); if (v[0] || v[1] || v[2]) out.push([D[i], CM[ci].id, s, LONG[s], ...v]); }); }); return out; } },
    { file: 'occupancy_daily.csv', title: 'Occupancy · daily by community', desc: 'Units, occupied units at the end of each day, move-ins and move-outs.',
      head: ['date', 'community_id', 'units', 'occupied_end_of_day', 'move_ins', 'move_outs'],
      rows: (sc, a, b) => { const out = []; sc.ids.forEach(ci => { const f = L.funnel[ci]; for (let i = a; i <= b; i++) { let mi = 0; SRC.forEach(s => { mi += f.move[s].charCodeAt(i) - 48; }); out.push([D[i], CM[ci].id, CM[ci].units, P[ci].occ[i], mi, f.out.charCodeAt(i) - 48]); } }); return out; } },
  ];
  function summaryText(r) {
    const a = r.a, d = r.did;
    if (r.sc.cmpOnly) return `Lifespark · ${r.sc.label} (${r.label})\n• Comparison group: no ads ran here.\n• Inquiries ${F.int(r.t.inq.all)} · tours ${F.int(r.t.tour.all)} · move-ins ${F.int(r.t.move.all)}\n• Occupancy ${F.pct(r.t.occ)} (${F.pts(r.t.occChg)} since May 31); advertised communities ${F.pts(r.company.occChg)}\n(Sample data for illustration.)`;
    return `Lifespark · ${r.sc.label}: ad summary (${r.label})\n` +
      `• Ad investment: ${F.usd(a.spendAll)} at ${plural(a.nAdv, 'community', 'communities')} (${CHN.filter(k => a.spend[k]).map(k => NAME[k] + ' ' + F.usd(a.spend[k])).join(' · ')})\n` +
      `• From ads: ${F.int(a.inq.ads)} inquiries (${a.cpi ? F.usd(a.cpi) : dash} each), ${F.int(a.tour.ads)} tours, ${F.int(a.move.ads)} move-ins (${a.cpmi ? F.usd(a.cpmi) : dash} each)\n` +
      `• Occupancy: ${F.pct(a.occ)}, ${F.pts(a.occChg)} since May 31; comparison communities without ads ${F.pts(d.cmpOcc)}\n` +
      `• Move-ins per 100 units vs Jan–May: advertised ${F.sgn(d.advChg)}, comparison ${F.sgn(d.cmpChg)}\n` +
      `(Sample data for illustration. Community names are real; numbers are made up.)`;
  }
  function renderData() {
    const r = R(), sc = r.sc, host = document.getElementById('dataBody');
    host.innerHTML = `
      <section class="card span-12"><div class="card-h"><h3>Copy a summary</h3><p class="card-sub">${esc(sc.label)} · ${esc(r.label)} · ready to paste into an email</p></div>
        <pre class="summary" id="summaryText">${esc(summaryText(r))}</pre><button class="btn" id="copySummary">Copy summary</button></section>
      <section class="card span-12"><div class="card-h"><h3>Download the data</h3><p class="card-sub">Every number in this report comes from these files. <b>Full file</b> has all ${CM.length} communities, Jan 1 – Nov 30 (ads from Jun 1). <b>This selection</b> has ${esc(sc.label)} for ${esc(r.label)}.</p></div>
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
    L.regions.forEach(rg => { h += `<optgroup label="${esc(rg.name)}">${CM.filter(c => c.region === rg.key).map(c => opt('c-' + c.id, c.name + (c.group === 'comparison' ? ' (no ads)' : ''))).join('')}</optgroup>`; });
    return h;
  }
  function renderScopeBar(r) {
    const sc = r.sc, back = sc.type === 'all' ? '' : `<button class="linkbtn" data-open="all">Back to all communities</button>`;
    let h;
    if (sc.type === 'all') h = `<span>Showing <b>all ${CM.length} communities</b></span><span class="scope-tag">${ADV.length} advertised</span><span class="scope-tag cmp">${CMP.length} comparison, no ads</span><span>Pick a region or community under <b>Location</b>, or click one on the map.</span>`;
    else if (sc.type === 'region') h = `<span>Showing <b>${esc(sc.label)}</b></span><span class="scope-tag">${sc.adv.length} advertised</span><span class="scope-tag cmp">${sc.cmp.length} comparison</span>${back}`;
    else {
      const c = sc.comm;
      h = `<span>Showing <b>${esc(c.name)}</b> · ${esc(c.address)}, ${esc(c.city)}, ${esc(c.state)}</span><span class="scope-tag${c.group === 'comparison' ? ' cmp' : ''}">${c.group === 'comparison' ? 'Comparison, no ads' : 'Advertised'}</span><span class="scope-tag">${esc(REG[c.region])}</span>` +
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
