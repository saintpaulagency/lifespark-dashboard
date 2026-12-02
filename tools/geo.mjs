// Map shapes for the Lifespark page: a Twin Cities metro panel (counties) and a Minnesota + Wisconsin panel (states).
// Usage: node tools/geo.mjs points.json out.json   points.json = { id: [lat, lon, inMetroPanel] }
import fs from 'fs';
import { feature } from 'topojson-client';
import { geoMercator, geoPath, geoBounds } from 'd3-geo';
const atlas = f => JSON.parse(fs.readFileSync(new URL('./node_modules/us-atlas/' + f, import.meta.url)));
const ctopo = atlas('counties-10m.json'), stopo = atlas('states-10m.json');
const counties = feature(ctopo, ctopo.objects.counties).features;
const states = feature(stopo, stopo.objects.states).features;
const pts = JSON.parse(fs.readFileSync(process.argv[2]));
const r1 = v => Math.round(v * 10) / 10;
const round = d => (d || '').replace(/-?\d+\.\d+/g, m => String(r1(+m)));
const box = (a, b, c, d) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[b, a], [b, c], [d, c], [d, a], [b, a]]] } });

// ---- metro panel: fit to the metro communities with a margin
const mp = Object.values(pts).filter(p => p[2]);
let la0 = Math.min(...mp.map(p => p[0])), la1 = Math.max(...mp.map(p => p[0]));
let lo0 = Math.min(...mp.map(p => p[1])), lo1 = Math.max(...mp.map(p => p[1]));
la0 -= 0.07; la1 += 0.07; lo0 -= 0.10; lo1 += 0.10;
const kx = Math.cos((la0 + la1) / 2 * Math.PI / 180);
const MW = 600, MH = Math.round(MW * (la1 - la0) / ((lo1 - lo0) * kx));
const mProj = geoMercator().fitSize([MW, MH], box(la0, lo0, la1, lo1));
const mPath = geoPath(mProj);
const NAMES = { '27003': 'Anoka', '27019': 'Carver', '27037': 'Dakota', '27053': 'Hennepin', '27123': 'Ramsey', '27139': 'Scott', '27163': 'Washington', '27171': 'Wright', '27141': 'Sherburne', '27059': 'Isanti', '27025': 'Chisago', '27095': 'Mille Lacs', '27009': 'Benton', '27145': 'Stearns', '27085': 'McLeod', '27143': 'Sibley', '27079': 'Le Sueur', '27131': 'Rice', '27049': 'Goodhue', '55093': 'Pierce', '55109': 'St. Croix', '55095': 'Polk', '27065': 'Kanabec', '27115': 'Pine' };
const inBox = f => { const [[a, b], [c, d]] = geoBounds(f); return !(c < lo0 || a > lo1 || d < la0 || b > la1); };
const metroC = counties.filter(f => (f.id.startsWith('27') || f.id.startsWith('55')) && inBox(f)).map(f => {
  const c = mPath.centroid(f); return { fips: f.id, name: NAMES[f.id] || '', d: round(mPath(f)), cx: r1(c[0]), cy: r1(c[1]) };
});
const CORE = ['27003', '27019', '27037', '27053', '27123', '27139', '27163'];
metroC.forEach(c => { c.core = CORE.includes(c.fips) ? 1 : 0; });

// ---- state panel: Minnesota + Wisconsin with neighbours for context
const mnwi = states.filter(f => f.id === '27' || f.id === '55');
const SW = 420, sProj = geoMercator().fitExtent([[10, 10], [SW - 10, 10 + 330]], { type: 'FeatureCollection', features: mnwi });
const sPath = geoPath(sProj);
const [[bx0, by0], [bx1, by1]] = sPath.bounds({ type: 'FeatureCollection', features: mnwi });
const SH = Math.ceil(by1 + 10);
const stateF = mnwi.map(f => { const c = sPath.centroid(f); return { fips: f.id, name: f.id === '27' ? 'Minnesota' : 'Wisconsin', d: round(sPath(f)), cx: r1(c[0]), cy: r1(c[1]) }; });
const ctxF = states.filter(f => ['38', '46', '19', '17', '26'].includes(f.id)).map(f => ({ d: round(sPath(f)) }));
const mb = [mProj.invert([0, 0]), mProj.invert([MW, MH])].map(p => sProj(p));

const out = {
  metro: { viewBox: [0, 0, MW, MH], counties: metroC, cities: [['Minneapolis', 44.9778, -93.2650], ['St. Paul', 44.9537, -93.0900]].map(([n, a, b]) => { const p = mProj([b, a]); return { name: n, x: r1(p[0]), y: r1(p[1]) }; }) },
  states: { viewBox: [0, 0, SW, SH], states: stateF, context: ctxF, metroBox: [r1(mb[0][0]), r1(mb[0][1]), r1(mb[1][0]), r1(mb[1][1])] },
  points: {},
};
for (const [k, [lat, lon, inM]] of Object.entries(pts)) {
  const s = sProj([lon, lat]), m = inM ? mProj([lon, lat]) : null;
  out.points[k] = { s: [r1(s[0]), r1(s[1])], m: m ? [r1(m[0]), r1(m[1])] : null };
}
fs.writeFileSync(process.argv[3], JSON.stringify(out));
console.log('metro', MW + 'x' + MH, 'counties', metroC.length, '· states', SW + 'x' + SH, '· points', Object.keys(out.points).length);
