"""Generate the Lifespark SAMPLE dataset (community names are real; every number is made up).

Writes:
  assets/js/data.js   window.LS = {...}  (what the page reads)
  data/*.csv          the same data as plain CSV files for download

Deterministic: same seed -> same numbers on every run.

The shapes match what real data would look like:
  * ad platforms (Google Ads, Meta, billboard vendor): daily spend, impressions, clicks per community
  * the sales CRM (call tracking + web forms + tours + move-ins): one row per lead event with its source
  * occupancy: daily move-ins and move-outs per community, plus the unit count
To go live, replace the generators below with those exports and keep the same output.
"""
import csv, json, math, os, random, subprocess, sys
from datetime import date, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.abspath(os.path.join(HERE, '..'))
rng = random.Random(int(os.environ.get('SEED', 11)))

START, ADS_START, END = date(2026, 1, 1), date(2026, 6, 1), date(2026, 11, 30)
DAYS = [START + timedelta(d) for d in range((END - START).days + 1)]
N = len(DAYS)
AI = (ADS_START - START).days          # index of the first ad day
NA = N - AI                            # ad days

# ---------------------------------------------------------------- budget (exact every calendar month)
BUDGET_MONTH = 2500                    # per advertised community, every month
SPLIT_BOARD = {'gs': 800, 'gp': 450, 'meta': 750, 'board': 500}
SPLIT_NO_BOARD = {'gs': 1100, 'gp': 550, 'meta': 850}
BOARD_MAX_MILES = 5.0                  # a community gets a billboard when one of our digital boards is this close
PLAYS_DAY = 338                        # 8-second spot, 1 in 32 (every 256 seconds), 24 hours

REGIONS = [
    ('north', 'North Metro'), ('eastsouth', 'East & South Metro'), ('west', 'West Metro'),
    ('outer', 'Outer Metro'), ('greater', 'Greater Minnesota'), ('wi', 'Wisconsin'),
]
REGION_OF = {
    'north': ['Arbor Oaks', 'Bel Rae', 'Boden Coon Rapids', 'Cardigan Ridge', 'Gable Pines', 'Landmark of Fridley',
              'NorBella Centerville', 'NorBella Champlin', 'Platinum 55', 'Round Lake', 'Urbana Place', 'Valora of St. Anthony'],
    'eastsouth': ['Birchwood Arbors', 'Boden Apple Valley', 'Boden Maplewood', 'Boulder Ponds', 'Grand 35 Apartments',
                  'Legacy of Farmington', 'Polar Ridge', 'Rosemount Senior Living', 'Woodbury'],
    'west': ['All Saints', 'Carver Ridge', 'Chaska Heights', 'Harrison Bay', 'Minnehaha', 'NorBella Prior Lake', 'NorBella Savage',
             'Prairie Bluffs', 'Providence Place', 'Trails of Orono', 'Valora of Orono', 'Yorkshire of Edina'],
    'outer': ['Cedar Creek', 'Elk River', 'Fremont', 'Legacy of Delano', 'Legacy of St. Michael', 'NorBella Rogers', 'Sterling Pointe'],
    'greater': ['Bluffview Estates', 'Fairway Pines', 'Heritage Pointe', 'Highland', 'Park Gardens of Fergus Falls', 'Sugar Loaf',
                'The Crossings of Willmar'],
    'wi': ['Cardinal View Senior Living', 'Eagle Point', 'Hamilton House', 'Kettle Park', 'Reena Senior Living'],
}
# One community per region runs no ads: the comparison group.
COMPARISON = ['Landmark of Fridley', 'Polar Ridge', 'Harrison Bay', 'Cedar Creek', 'Highland', 'Kettle Park']
APARTMENTS_55 = ['Grand 35 Apartments', 'Platinum 55']
METRO_PANEL = {'north', 'eastsouth', 'west', 'outer'}

# costs by area (Google CPC, Meta CPM): the metro is the most expensive
AREA = {'north': (6.4, 13.5), 'eastsouth': (6.4, 13.5), 'west': (6.8, 14.0), 'outer': (5.7, 12.0), 'greater': (4.8, 10.5), 'wi': (5.3, 11.5)}

SEASON = {12: 1.00, 1: 1.06, 2: 1.02, 3: 1.05, 4: 1.02, 5: 0.98, 6: 0.95, 7: 0.92, 8: 0.94, 9: 1.00, 10: 1.03, 11: 0.97}
DOW_INQ = [1.15, 1.12, 1.10, 1.08, 1.00, 0.72, 0.83]
DOW_SPEND = [1.06, 1.05, 1.05, 1.04, 1.00, 0.88, 0.92]

# funnel rates by source: (tour rate, move-in rate after a tour)
SOURCES = ['gs', 'gp', 'meta', 'board', 'org', 'ref']
SOURCE_NAME = {'gs': 'Google Ads · Search', 'gp': 'Google Ads · Performance Max', 'meta': 'Meta (Facebook & Instagram)',
               'board': 'Billboard', 'org': 'Website & organic search', 'ref': 'Referrals & walk-ins'}
FUNNEL = {'gs': (.32, .26), 'gp': (.22, .20), 'meta': (.15, .19), 'board': (.34, .28), 'org': (.30, .30), 'ref': (.45, .38)}
CANNIBAL = 0.12   # share of organic inquiries that click an ad instead once ads run (counted under the ad)


def alloc(total, weights):
    """Split an integer total by weights; parts always add back to total."""
    s = sum(weights)
    if total <= 0 or s <= 0:
        return [0] * len(weights)
    raw = [total * w / s for w in weights]
    out = [int(math.floor(x)) for x in raw]
    order = sorted(range(len(raw)), key=lambda i: raw[i] - out[i], reverse=True)
    for i in order[:total - sum(out)]:
        out[i] += 1
    return out


def poisson(lam):
    if lam <= 0:
        return 0
    L, k, p = math.exp(-lam), 0, 1.0
    while True:
        p *= rng.random()
        if p <= L:
            return k
        k += 1


def slug(s):
    return ''.join(ch if ch.isalnum() else '-' for ch in s.lower()).strip('-').replace('--', '-')


def miles(a, b, c, d):
    r = math.pi / 180
    return 3958.8 * math.hypot((d - b) * r * math.cos((a + c) / 2 * r), (c - a) * r)


# ---------------------------------------------------------------- communities
src = json.load(open(os.path.join(HERE, 'inputs', 'communities.json')))
inv_js = open(os.path.join(HERE, 'inputs', 'board_inventory.js')).read()
boards_inv = json.loads(inv_js[inv_js.index('{'):inv_js.rindex('}') + 1])['boards']
region_by_name = {n: k for k, names in REGION_OF.items() for n in names}
assert len(region_by_name) == len(src['communities']) == 52, (len(region_by_name), len(src['communities']))

COMMS = []
for name, addr, city, st, z, lat, lon, web in src['communities']:
    reg = region_by_name[name]
    apt = name in APARTMENTS_55
    units = rng.randint(150, 185) if apt else int(max(58, min(150, rng.gauss(98, 20))))
    occ0 = rng.uniform(0.80, 0.91)
    c = {
        'id': slug(name), 'name': name, 'address': addr, 'city': city, 'state': st, 'zip': z, 'lat': lat, 'lon': lon, 'web': web,
        'region': reg, 'units': units, 'type': '55+ apartments' if apt else 'Senior living',
        'group': 'comparison' if name in COMPARISON else 'ads',
        '_rent': int(round(rng.uniform(4100, 4900) if apt else rng.uniform(4800, 6900), -2)),   # kept so the random sequence (and the sample) stays the same
        'occ_start': int(round(units * occ0)),
        'eff': max(0.6, min(1.5, math.exp(rng.gauss(0, 0.18)))),     # how well ads convert here
        'sz': max(0.7, min(1.25, (units / 95) ** 0.7)),             # bigger communities have more vacancies to fill
        'org_rate': rng.uniform(0.105, 0.135) * (0.8 if apt else 1.0),  # organic inquiries per unit per month
        'ref_rate': rng.uniform(0.080, 0.105) * (0.5 if apt else 1.0),  # referral inquiries per unit per month
        'board': None,
    }
    if c['group'] == 'ads':
        best = min(boards_inv, key=lambda b: miles(lat, lon, b['lat'], b['lon']))
        d = miles(lat, lon, best['lat'], best['lon'])
        if d <= BOARD_MAX_MILES:
            c['board'] = {'operator': best['operator'], 'where': best['where'] or 'Digital board', 'city': best['city'],
                          'lat': best['lat'], 'lon': best['lon'], 'miles': round(d, 1), 'plays_day': PLAYS_DAY}
    COMMS.append(c)
COMMS.sort(key=lambda c: c['name'])

# ---------------------------------------------------------------- ad delivery (advertised communities, Jun 1 - Nov 30)
months = sorted({(d.year, d.month) for d in DAYS[AI:]})
for c in COMMS:
    if c['group'] != 'ads':
        c['ads'] = None
        continue
    split = SPLIT_BOARD if c['board'] else SPLIT_NO_BOARD
    assert sum(split.values()) == BUDGET_MONTH
    cpc, cpm = AREA[c['region']]
    cpc *= rng.uniform(0.9, 1.12)
    cpm *= rng.uniform(0.9, 1.1)
    ads = {k: {'spend': [0] * NA, 'imps': [0] * NA, 'clicks': [0] * NA} for k in split}
    for (y, m) in months:
        idx = [i for i in range(NA) if DAYS[AI + i].month == m]
        for k, usd in split.items():
            w = [DOW_SPEND[DAYS[AI + i].weekday()] * rng.uniform(0.9, 1.1) for i in idx] if k != 'board' else [1.0] * len(idx)
            for i, cents in zip(idx, alloc(usd * 100, w)):
                ads[k]['spend'][i] = cents
    for i in range(NA):
        ramp = 0.82 if i < 14 else 1.0     # first two weeks: campaigns learning
        g = ads['gs']; s = g['spend'][i] / 100
        clicks = s / (cpc * rng.uniform(0.9, 1.1)) * ramp
        g['clicks'][i] = int(round(clicks)); g['imps'][i] = int(round(clicks / rng.uniform(0.058, 0.074)))
        g = ads['gp']; s = g['spend'][i] / 100
        clicks = s / (1.55 * rng.uniform(0.85, 1.15)) * ramp
        g['clicks'][i] = int(round(clicks)); g['imps'][i] = int(round(clicks / rng.uniform(0.009, 0.013)))
        g = ads['meta']; s = g['spend'][i] / 100
        imps = s / (cpm * rng.uniform(0.92, 1.08)) * 1000
        g['imps'][i] = int(round(imps)); g['clicks'][i] = int(round(imps * rng.uniform(0.0075, 0.0095)))
        if 'board' in ads:
            g = ads['board']
            g['imps'][i] = int(round(PLAYS_DAY * rng.uniform(10.2, 11.8) * (1.06 if DAYS[AI + i].weekday() < 5 else 0.88)))
            g['clicks'][i] = 0
    if 'board' in ads:
        del ads['board']['clicks']
    c['ads'] = ads

# ---------------------------------------------------------------- the funnel: inquiries -> tours -> move-ins, by source
WARM = 90


def next_weekday(i, sundays_only=False):
    while i < N and ((START + timedelta(i)).weekday() == 6 or (not sundays_only and (START + timedelta(i)).weekday() == 5)):
        i += 1
    return i


for c in COMMS:
    f = {st: {s: [0] * N for s in SOURCES} for st in ('inq', 'tour', 'move')}
    events = []   # (move-in day index, source)
    for i in range(-WARM, N):            # start early so the pipeline is already full on Jan 1
        d = START + timedelta(i)
        season, dow = SEASON[d.month], DOW_INQ[d.weekday()]
        live = c['ads'] is not None and i >= AI
        lam = {
            'org': c['units'] * c['org_rate'] / 30.4 * season * dow * ((1 - CANNIBAL) if live else 1),
            'ref': c['units'] * c['ref_rate'] / 30.4 * season * dow,
        }
        if live:
            a, j = c['ads'], i - AI
            e = c['eff'] * c['sz']
            lam['gs'] = a['gs']['clicks'][j] * 0.052 * e * season
            lam['gp'] = a['gp']['clicks'][j] * 0.0100 * e * season
            lam['meta'] = a['meta']['clicks'][j] * 0.0120 * e * season
            if c['board']:
                lam['board'] = 2.3 / 30.4 * e * dow
        for s, l in lam.items():
            for _ in range(poisson(l)):
                if i >= 0:
                    f['inq'][s][i] += 1
                tr, mr = FUNNEL[s]
                if rng.random() < tr:
                    t = next_weekday(i + 1 + min(20, int(rng.expovariate(1 / 4.5))), sundays_only=True)
                    if t < N:
                        if t >= 0:
                            f['tour'][s][t] += 1
                        if rng.random() < mr:
                            mi = next_weekday(t + 7 + min(70, int(rng.expovariate(1 / 18))))
                            if 0 <= mi < N:
                                events.append((mi, s))
        # move-outs run at the expected pre-ad move-in pace, so occupancy holds roughly flat without ads; move-ins need a free unit
    exp_in = sum(c['units'] * c[r] * FUNNEL[s][0] * FUNNEL[s][1] for r, s in (('org_rate', 'org'), ('ref_rate', 'ref'))) / 30.4
    out_lam = exp_in * rng.uniform(0.98, 1.03)
    plan = [0] * N
    for (y, m) in sorted({(d.year, d.month) for d in DAYS}):
        idx = [i for i, d in enumerate(DAYS) if d.month == m and d.weekday() < 6]
        lm = out_lam * sum(1 for d in DAYS if d.month == m)
        for _ in range(max(0, int(round(rng.gauss(lm, 0.6 * math.sqrt(lm)))))):
            plan[rng.choice(idx)] += 1
    occ = c['occ_start']
    outs = [0] * N
    by_day = {}
    for mi, s in events:
        by_day.setdefault(mi, []).append(s)
    for i in range(N):
        o = min(occ, plan[i])
        outs[i] = o
        occ -= o
        for s in by_day.get(i, []):
            if occ < c['units']:
                f['move'][s][i] += 1
                occ += 1
    c['funnel'] = f
    c['outs'] = outs
    c['occ_end'] = occ


def enc(a):
    """Small daily counts as a digit string (one character per day)."""
    assert max(a) <= 9, max(a)
    return ''.join(str(v) for v in a)


# ---------------------------------------------------------------- map shapes
pts = {c['id']: [c['lat'], c['lon'], c['region'] in METRO_PANEL] for c in COMMS}
tmp = os.path.join(HERE, 'inputs', '_points.json'); geo_out = os.path.join(HERE, 'inputs', '_geo.json')
json.dump(pts, open(tmp, 'w'))
subprocess.run(['node', os.path.join(HERE, 'geo.mjs'), tmp, geo_out], check=True)
GEO = json.load(open(geo_out))
os.remove(tmp); os.remove(geo_out)

# ---------------------------------------------------------------- write data.js
LS = {
    'meta': {
        'client': 'Lifespark', 'start': START.isoformat(), 'end': END.isoformat(), 'ads_start': ADS_START.isoformat(),
        'budget_month': BUDGET_MONTH, 'split_board': SPLIT_BOARD, 'split_no_board': SPLIT_NO_BOARD, 'plays_day': PLAYS_DAY,
        'board_max_miles': BOARD_MAX_MILES, 'built': date(2026, 12, 2).isoformat(),
        'locations_source': 'lifespark.com/our-locations (Dec 2, 2026)',
    },
    'regions': [{'key': k, 'name': n} for k, n in REGIONS],
    'sources': [{'key': s, 'name': SOURCE_NAME[s]} for s in SOURCES],
    'communities': [{k: c[k] for k in ('id', 'name', 'address', 'city', 'state', 'zip', 'lat', 'lon', 'web', 'region', 'units', 'type', 'group', 'occ_start', 'board')} for c in COMMS],
    'funnel': [{st: {s: enc(c['funnel'][st][s]) for s in SOURCES} for st in ('inq', 'tour', 'move')} | {'out': enc(c['outs'])} for c in COMMS],
    'ads': [c['ads'] for c in COMMS],
    'geo': GEO,
}
os.makedirs(os.path.join(SITE, 'assets', 'js'), exist_ok=True)
with open(os.path.join(SITE, 'assets', 'js', 'data.js'), 'w') as fh:
    fh.write('/* Lifespark sample dataset. Community names and locations are real (lifespark.com); every number is made up. Built by tools/make_data.py. */\n')
    fh.write('window.LS = ' + json.dumps(LS, separators=(',', ':')) + ';\n')

# ---------------------------------------------------------------- CSVs
D = os.path.join(SITE, 'data')
os.makedirs(D, exist_ok=True)


def wcsv(name, header, rows):
    with open(os.path.join(D, name), 'w', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(header)
        w.writerows(rows)


RN = dict(REGIONS)
wcsv('communities.csv', ['community_id', 'community', 'address', 'city', 'state', 'zip', 'region', 'latitude', 'longitude', 'website', 'type', 'units_sample',
                         'group', 'monthly_ad_budget_usd', 'billboard_operator', 'billboard_location', 'billboard_city', 'billboard_miles_away'],
     [[c['id'], c['name'], c['address'], c['city'], c['state'], c['zip'], RN[c['region']], c['lat'], c['lon'], c['web'], c['type'], c['units'],
       'Advertised' if c['group'] == 'ads' else 'Comparison (no ads)', BUDGET_MONTH if c['group'] == 'ads' else 0,
       (c['board'] or {}).get('operator', ''), (c['board'] or {}).get('where', ''), (c['board'] or {}).get('city', ''), (c['board'] or {}).get('miles', '')] for c in COMMS])
CH = {'gs': 'google_search', 'gp': 'google_pmax', 'meta': 'meta', 'board': 'billboard'}
rows = []
for i in range(NA):
    for c in COMMS:
        if not c['ads']:
            continue
        for k, a in c['ads'].items():
            rows.append([DAYS[AI + i].isoformat(), c['id'], CH[k], f"{a['spend'][i] / 100:.2f}", a['imps'][i], a.get('clicks', [''] * NA)[i]])
wcsv('ad_daily.csv', ['date', 'community_id', 'channel', 'spend_usd', 'impressions', 'clicks'], rows)
rows = []
for i in range(N):
    for c in COMMS:
        f = c['funnel']
        for s in SOURCES:
            v = (f['inq'][s][i], f['tour'][s][i], f['move'][s][i])
            if any(v):
                rows.append([DAYS[i].isoformat(), c['id'], s, SOURCE_NAME[s], *v])
wcsv('crm_daily.csv', ['date', 'community_id', 'source_key', 'source', 'inquiries', 'tours', 'move_ins'], rows)
rows = []
for c in COMMS:
    occ = c['occ_start']
    for i in range(N):
        mi = sum(c['funnel']['move'][s][i] for s in SOURCES)
        occ += mi - c['outs'][i]
        rows.append([DAYS[i].isoformat(), c['id'], c['units'], occ, mi, c['outs'][i]])
wcsv('occupancy_daily.csv', ['date', 'community_id', 'units', 'occupied_end_of_day', 'move_ins', 'move_outs'], rows)

# ---------------------------------------------------------------- summary
adv = [c for c in COMMS if c['group'] == 'ads']
spend = sum(sum(a['spend']) for c in adv for a in c['ads'].values()) / 100
ad_mi = sum(sum(c['funnel']['move'][s]) for c in adv for s in ('gs', 'gp', 'meta', 'board'))
ad_inq = sum(sum(c['funnel']['inq'][s][AI:]) for c in adv for s in ('gs', 'gp', 'meta', 'board'))
print(f"{len(COMMS)} communities · {len(adv)} advertised · {sum(1 for c in adv if c['board'])} with a billboard")
print(f"spend ${spend:,.0f} · ad inquiries {ad_inq} · ad move-ins {ad_mi} · ${spend / max(1, ad_mi):,.0f} per ad move-in")
for grp in ('ads', 'comparison'):
    cs = [c for c in COMMS if c['group'] == grp]
    u = sum(c['units'] for c in cs)
    o0 = sum(c['occ_start'] for c in cs)
    o1 = sum(c['occ_end'] for c in cs)
    may = sum(c['occ_start'] + sum(c['funnel']['move'][s][i] for s in SOURCES for i in range(AI)) - sum(c['outs'][:AI]) for c in cs)
    print(f"{grp}: occupancy Jan 1 {o0 / u:.1%} · May 31 {may / u:.1%} · Nov 30 {o1 / u:.1%}")
chg = sorted((c['occ_end'] - (c['occ_start'] + sum(c['funnel']['move'][s][i] for s in SOURCES for i in range(AI)) - sum(c['outs'][:AI]))) / c['units'] for c in COMMS)
print(f'occupancy change per community: min {chg[0]:+.1%} · median {chg[len(chg)//2]:+.1%} · max {chg[-1]:+.1%}')
def mrate(cs, a, b):
    u = sum(c['units'] for c in cs)
    return sum(c['funnel']['move'][s][i] for c in cs for s in SOURCES for i in range(a, b)) / u * 100 / (b - a) * 30.44
A = [c for c in COMMS if c['group'] == 'ads']; Cc = [c for c in COMMS if c['group'] == 'comparison']
ra = mrate(A, AI, N) / mrate(A, 0, AI) - 1; rc = mrate(Cc, AI, N) / mrate(Cc, 0, AI) - 1
print(f'move-ins vs Jan-May: advertised {ra:+.0%} · comparison {rc:+.0%}')
print('data.js', os.path.getsize(os.path.join(SITE, 'assets', 'js', 'data.js')) // 1024, 'KB')
