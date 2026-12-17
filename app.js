'use strict';
{
const KEY = 'huntingcoach.v1';
const $ = s => document.querySelector(s);
const view = $('#view');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = n => String(n).padStart(2, '0');
const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtTime = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const fmtDate = t => new Date(t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const SPECIES = { cottontail: 'Cottontail', quail: 'Quail', other: 'Other' };

// ---------- state ----------
const blank = () => ({ theme: 'auto', lessons: {}, quiz: {}, gates: {}, checks: {}, homework: {}, pins: [], spots: [], routes: [], seeded: {}, mapLayer: 'topo', trip: {}, hunts: [], active: null, meat: [], lastLoc: null });
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = blank(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save on this phone'); } };
try { navigator.storage?.persist?.(); } catch (e) {}
S.routes ||= []; S.seeded ||= {};
if (!S.seeded.raggedtop) { S.routes.push(JSON.parse(JSON.stringify(ROUTE_DRAFTS[0]))); S.seeded.raggedtop = 1; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 2200);
}
function applyTheme() {
  const r = document.documentElement;
  if (S.theme === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = S.theme;
  const m = document.querySelector('meta[name=theme-color]');
  m.content = S.theme === 'red' ? '#000000' : '#1c1a17';
}
applyTheme();

// ---------- location ----------
function getPos(timeout = 15000) {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('No GPS on this device'));
    navigator.geolocation.getCurrentPosition(p => {
      const loc = { lat: p.coords.latitude, lon: p.coords.longitude, acc: Math.round(p.coords.accuracy), t: Date.now() };
      S.lastLoc = loc; save(); res(loc);
    }, e => rej(new Error(e.code === 1 ? 'Location permission is off. Turn it on for this app in your phone settings.' : 'No GPS fix yet. Step into the open and try again.')),
    { enableHighAccuracy: true, timeout, maximumAge: 20000 });
  });
}
const R = Math.PI / 180;
function dist(a, b) {
  const dLat = (b.lat - a.lat) * R, dLon = (b.lon - a.lon) * R;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
function bearing(a, b) {
  const y = Math.sin((b.lon - a.lon) * R) * Math.cos(b.lat * R);
  const x = Math.cos(a.lat * R) * Math.sin(b.lat * R) - Math.sin(a.lat * R) * Math.cos(b.lat * R) * Math.cos((b.lon - a.lon) * R);
  return (Math.atan2(y, x) / R + 360) % 360;
}
const fmtDist = m => { const yd = m * 1.0936; return yd < 1000 ? `${Math.round(yd)} yd` : `${(m / 1609.34).toFixed(2)} mi`; };
const card8 = d => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8];
function dms(v, pos, neg) {
  const a = Math.abs(v), d = Math.floor(a), mf = (a - d) * 60, m = Math.floor(mf), s = ((mf - m) * 60).toFixed(1);
  return `${d}° ${m}' ${s}" ${v >= 0 ? pos : neg}`;
}

// ---------- sun ----------
function sunEvent(date, lat, lon, rise, zenith) {
  const start = new Date(date.getFullYear(), 0, 0);
  const N = Math.floor((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 864e5);
  const lngHour = lon / 15, t = N + ((rise ? 6 : 18) - lngHour) / 24;
  const M = 0.9856 * t - 3.289;
  let L = (M + 1.916 * Math.sin(M * R) + 0.020 * Math.sin(2 * M * R) + 282.634 + 360) % 360;
  let RA = (Math.atan(0.91764 * Math.tan(L * R)) / R + 360) % 360;
  RA = (RA + Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90) / 15;
  const sinDec = 0.39782 * Math.sin(L * R), cosDec = Math.cos(Math.asin(sinDec));
  const cosH = (Math.cos(zenith * R) - sinDec * Math.sin(lat * R)) / (cosDec * Math.cos(lat * R));
  if (cosH > 1 || cosH < -1) return null;
  const H = (rise ? 360 - Math.acos(cosH) / R : Math.acos(cosH) / R) / 15;
  const T = H + RA - 0.06571 * t - 6.622;
  const UT = ((T - lngHour) % 24 + 24) % 24;
  const mid = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  let ms = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) + UT * 36e5;
  while (ms < mid) ms += 864e5;
  while (ms >= mid + 864e5) ms -= 864e5;
  return ms;
}
function sunDay(loc, d = new Date()) {
  return {
    dawn: sunEvent(d, loc.lat, loc.lon, true, 96), rise: sunEvent(d, loc.lat, loc.lon, true, 90.833),
    set: sunEvent(d, loc.lat, loc.lon, false, 90.833), dusk: sunEvent(d, loc.lat, loc.lon, false, 96)
  };
}

// ---------- compass ----------
let heading = null, compassOn = false;
function onOrient(e) {
  let h = null;
  if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
  else if (e.absolute && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
  if (h != null) { heading = (h + (screen.orientation?.angle || 0)) % 360; drawGo(); }
}
async function startCompass() {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') { toast('Compass permission denied'); return; }
    }
    if ('ondeviceorientationabsolute' in window) addEventListener('deviceorientationabsolute', onOrient);
    else addEventListener('deviceorientation', onOrient);
    compassOn = true; render();
  } catch (e) { toast('Compass not available'); }
}

// ---------- helpers ----------
const level = () => { for (const L of LEVELS) if (L.gates.some((g, i) => !S.gates[`${L.n}-${i}`])) return L; return LEVELS[LEVELS.length - 1]; };
const gatesDone = L => L.gates.filter((g, i) => S.gates[`${L.n}-${i}`]).length;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const openSeasons = () => { const today = parseD(localDate()); return SEASONS.filter(s => parseD(s.open) <= today && today <= parseD(s.close)); };
const daysLeft = s => Math.round((parseD(s.close) - parseD(localDate())) / 864e5);
const active = () => S.hunts.find(h => h.id === S.active);
function takenToday(sp) {
  const today = localDate(); let n = 0;
  for (const h of S.hunts) for (const e of h.events) if (e.type === 'harvest' && e.sp === sp && localDate(new Date(e.t)) === today) n++;
  return n;
}
function harvestCounts(h) { const c = {}; for (const e of h.events) if (e.type === 'harvest') c[e.sp] = (c[e.sp] || 0) + 1; return c; }
const EVT = { saw: 'Saw game', sign: 'Sign', hit: 'Shot: hit', miss: 'Shot: miss', lost: 'Lost animal', note: 'Note', harvest: 'Harvest' };
const checklist = (id, items, store) => `<ul class="check">${items.map((it, i) => {
  const on = store[i]; return `<li><label><input type="checkbox" data-chk="${id}" data-i="${i}" ${on ? 'checked' : ''}><span class="${on ? 'done' : ''}">${esc(it)}</span></label></li>`;
}).join('')}</ul>`;

// ---------- views ----------
const V = {};

V.home = () => {
  const L = level(), done = gatesDone(L), next = L.gates.findIndex((g, i) => !S.gates[`${L.n}-${i}`]);
  const nextLesson = LESSONS.find(l => !S.lessons[l.id]);
  const h = active();
  const sun = S.lastLoc ? sunDay(S.lastLoc) : null;
  return `
  ${h ? `<a class="card hero" href="#log" style="display:block;text-decoration:none"><div class="mute">Hunt in progress since ${fmtTime(h.start)}</div><div class="big">${esc(h.place || 'Hunt')}</div><div>Tap to log what you see</div></a>` : ''}
  <div class="card ${h ? '' : 'hero'}">
    <div class="mute">Level ${L.n} of 4</div>
    <div class="big" style="font-size:${h ? 26 : 34}px;font-weight:800;line-height:1.05">${esc(L.name)}</div>
    <p style="margin-top:6px">${esc(L.focus)}</p>
    <div class="bar" style="background:rgba(0,0,0,.15)"><i style="width:${done / L.gates.length * 100}%"></i></div>
    <p class="mute" style="margin-top:6px">${done} of ${L.gates.length} gates passed${next >= 0 ? `. Next: ${esc(L.gates[next])}` : ''}</p>
  </div>
  <div class="card">
    <h3 style="margin-top:0">Open now in Arizona</h3>
    ${openSeasons().map(s => `<div class="ev"><span><b>${esc(s.name)}</b><br><span class="mute">${s.bag} a day, ${s.poss} in possession. ${esc(s.methods)}</span></span><span class="pill on">${daysLeft(s)} days left</span></div>`).join('') || '<p class="mute">Nothing in this list is open today.</p>'}
    <p class="mute" style="margin-top:8px">Checked ${REGS_CHECKED}. Always confirm in the current AZGFD booklet.</p>
  </div>
  ${sun ? `<div class="card"><h3 style="margin-top:0">Light today</h3><div class="grid2">
    <div><div class="mute">First light</div><div class="stat">${sun.dawn ? fmtTime(sun.dawn) : '–'}</div></div>
    <div><div class="mute">Last light</div><div class="stat">${sun.dusk ? fmtTime(sun.dusk) : '–'}</div></div></div>
    <p class="mute" style="margin-top:8px">Sunrise ${sun.rise ? fmtTime(sun.rise) : '–'}, sunset ${sun.set ? fmtTime(sun.set) : '–'}, at your last saved location.</p></div>` : ''}
  ${S.routes[0] ? (() => { const r = S.routes[S.routes.length - 1], t = routeTimes(r); return `<a class="card" href="#route-${r.id}" style="display:block;text-decoration:none;color:inherit"><div class="mute">Next walk</div><b style="font-size:20px">${esc(r.name)}</b><div class="mute">${fmtMi(routeLen(r))}${t && t.sun.dawn ? ` · start at first light ${fmtTime(t.sun.dawn)}, back around ${fmtTime(t.back)}` : ''}</div></a>`; })() : ''}
  ${nextLesson ? `<a class="card" href="#lesson-${nextLesson.id}" style="display:block;text-decoration:none;color:inherit"><div class="mute">Your next lesson</div><b style="font-size:20px">${esc(nextLesson.title)}</b><div class="mute">${nextLesson.mins} minutes</div></a>` : ''}
  <div class="card"><h3 style="margin-top:0">Homework</h3>${checklist('homework', HOMEWORK, S.homework)}</div>`;
};

V.learn = () => `
  <h2>Learn</h2>
  <div class="card list">${LESSONS.map(l => `<a href="#lesson-${l.id}"><span>${typeof l.n === 'number' ? 'Lesson ' + l.n : 'Species'}: ${esc(l.title)}</span><span class="pill ${S.lessons[l.id] ? 'on' : ''}">${S.lessons[l.id] ? 'Done' : l.mins + ' min'}</span></a>`).join('')}</div>
  <h3>Quick cards for the field</h3>
  <div class="card list">${FIELD_CARDS.map(c => `<a href="#fc-${c.id}"><span>${esc(c.title)}</span><span>›</span></a>`).join('')}</div>
  <h3>Your path</h3>
  ${LEVELS.map(L => `<div class="card"><div class="row" style="justify-content:space-between"><b>Level ${L.n}: ${esc(L.name)}</b><span class="pill ${gatesDone(L) === L.gates.length ? 'on' : ''}">${gatesDone(L)}/${L.gates.length}</span></div>
    <p class="mute">${esc(L.focus)}</p>
    ${checklist('gate-' + L.n, L.gates, Object.fromEntries(L.gates.map((g, i) => [i, S.gates[`${L.n}-${i}`]])))}</div>`).join('')}`;

function renderBlock([k, a, b]) {
  if (k === 'p') return `<p>${esc(a)}</p>`;
  if (k === 'h') return `<h3>${esc(a)}</h3>`;
  if (k === 'ol' || k === 'ul') return `<${k}>${a.map(x => `<li>${esc(x)}</li>`).join('')}</${k}>`;
  if (k === 'link') return `<p><a href="${esc(b)}" target="_blank" rel="noopener">${esc(a)} ↗</a></p>`;
  return '';
}
V.lesson = id => {
  const l = LESSONS.find(x => x.id === id); if (!l) return V.learn();
  const ans = (S.quiz[id] ||= {});
  return `<a href="#learn" class="mute">‹ Learn</a>
  <h2>${esc(l.title)}</h2>
  <div class="card lesson">${l.body.map(renderBlock).join('')}</div>
  ${l.quiz ? `<div class="card"><h3 style="margin-top:0">Check yourself</h3>${l.quiz.map((q, qi) => `<div class="q"><b>${esc(q.q)}</b>${q.a.map((a, ai) => {
    const picked = ans[qi] === ai; const cls = picked ? (ai === q.c ? 'right' : 'wrong') : (ans[qi] != null && ai === q.c ? 'right' : '');
    return `<button class="${cls}" data-quiz="${id}" data-q="${qi}" data-a="${ai}">${esc(a)}</button>`;
  }).join('')}</div>`).join('')}</div>` : ''}
  <button class="big ${S.lessons[id] ? '' : 'pri'}" data-learned="${id}">${S.lessons[id] ? 'Learned ✓ (tap to undo)' : 'Mark as learned'}</button>`;
};
V.fc = id => {
  const c = FIELD_CARDS.find(x => x.id === id); if (!c) return V.learn();
  return `<a href="#learn" class="mute">‹ Learn</a><h2>${esc(c.title)}</h2><div class="card lesson" style="font-size:20px"><ol>${c.items.map(i => `<li>${esc(i)}</li>`).join('')}</ol></div>`;
};

const allSpots = () => SHOOT_SPOTS.concat(S.spots || []);
function inPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt.lat) !== (yj > pt.lat) && pt.lon < (xj - xi) * (pt.lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function parseCoords(t) {
  t = t.trim();
  const dec = t.match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if (dec) return { lat: +dec[1], lon: +dec[2] };
  const parts = [...t.matchAll(/(\d+(?:\.\d+)?)\s*°\s*(?:(\d+(?:\.\d+)?)\s*['’′]\s*)?(?:(\d+(?:\.\d+)?)\s*["”″]\s*)?([NSEW])/gi)];
  if (parts.length !== 2) return null;
  const v = m => { const x = +m[1] + (+m[2] || 0) / 60 + (+m[3] || 0) / 3600; return /[SW]/i.test(m[4]) ? -x : x; };
  const a = parts.find(m => /[NS]/i.test(m[4])), b = parts.find(m => /[EW]/i.test(m[4]));
  return a && b ? { lat: v(a), lon: v(b) } : null;
}
function shootMap() {
  const pts = allSpots().map(p => [p.lon, p.lat]).concat(IRONWOOD, SHOOT_TOWNS.map(t => [t[2], t[1]]));
  if (S.lastLoc && dist(S.lastLoc, { lat: 32.4, lon: -111.2 }) < 150000) pts.push([S.lastLoc.lon, S.lastLoc.lat]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const k = Math.cos(32.4 * R), W = 380, pad = 22, px = 70;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sc = (W - 2 * px) / ((x1 - x0) * k), H = Math.round((y1 - y0) * sc + 2 * pad + 14);
  const X = lon => px + (lon - x0) * k * sc, Y = lat => pad + 14 + (y1 - lat) * sc;
  const shown = [];
  const lab = p => { const x = X(p.lon), y = Y(p.lat); if (shown.some(([a, c]) => Math.abs(a - x) < 60 && Math.abs(c - y) < 16)) return ''; shown.push([x, y]); return `<text x="${x}" y="${y - 12}" fill="var(--ink)" font-size="12" font-weight="700" text-anchor="${x > W - 110 ? 'end' : x < 80 ? 'start' : 'middle'}">${esc(p.label.replace(' (yours)', '').replace(' area', ''))}</text>`; };
  const poly = IRONWOOD.map(([lo, la]) => `${X(lo).toFixed(1)},${Y(la).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:var(--bg);border-radius:10px" role="img" aria-label="Map of shooting spots">
    <polygon points="${poly}" fill="rgba(198,40,40,.18)" stroke="#c62828" stroke-width="2"/>
    <text x="${X(-111.64)}" y="${Y(32.29)}" fill="#c62828" font-size="12" font-weight="700" text-anchor="middle">Ironwood Forest NM</text>
    <text x="${X(-111.64)}" y="${Y(32.29) + 14}" fill="#c62828" font-size="11" text-anchor="middle">no target shooting</text>
    ${SHOOT_TOWNS.map(([n, la, lo]) => `<circle cx="${X(lo)}" cy="${Y(la)}" r="3" fill="var(--mute)"/><text x="${n === 'Marana' ? X(lo) - 6 : X(lo) + 6}" y="${n === 'Marana' ? Y(la) + 4 : Y(la) + 13}" fill="var(--mute)" font-size="11" text-anchor="${n === 'Marana' ? 'end' : 'start'}">${n}</text>`).join('')}
    ${allSpots().map(p => `<a href="#go-${p.id}"><circle cx="${X(p.lon)}" cy="${Y(p.lat)}" r="8" fill="var(--orange)" stroke="#1c1a17" stroke-width="1.5"/>${lab(p)}</a>`).join('')}
    ${S.lastLoc && pts.length > allSpots().length + IRONWOOD.length + SHOOT_TOWNS.length ? `<circle cx="${X(S.lastLoc.lon)}" cy="${Y(S.lastLoc.lat)}" r="6" fill="#1e88e5" stroke="#fff" stroke-width="2"/>` : ''}
  </svg>`;
}
V.shoot = () => `<a href="#field" class="mute">‹ Field</a><h2>Target shooting</h2>
  <div class="card">${shootMap()}<p class="mute" style="margin-top:8px">Tap a spot to get distance and bearing. The blue dot is your last saved location.</p></div>
  <div class="card list">${allSpots().map(p => `<a href="#go-${p.id}"><span>${esc(p.label)}<br><span class="mute">${esc(p.land || 'Your saved spot. Check who manages the land.')}${S.lastLoc ? ' · ' + fmtDist(dist(S.lastLoc, p)) : ''}</span></span><span>Go ›</span></a>`).join('')}</div>
  <div class="card"><h3 style="margin-top:0">Check the land where you stand</h3>
    <button class="pri" style="width:100%" data-landcheck>Check this spot</button>
    <div id="landOut" style="margin-top:10px"></div></div>
  <div class="card"><h3 style="margin-top:0">Save a spot</h3>
    <label for="spName" style="margin-top:0">Name</label><input id="spName" placeholder="Wash north of the tank">
    <label for="spCoords">Coordinates (leave empty to use where you are)</label><input id="spCoords" placeholder='32°36&apos;03.2"N 111°15&apos;10.4"W'>
    <button style="width:100%;margin-top:10px" data-addspot>Save spot</button></div>
  <div class="card"><h3 style="margin-top:0">Rules every time</h3><ul style="padding-left:22px">${SHOOT_RULES.map(r => `<li style="margin:6px 0">${esc(r)}</li>`).join('')}</ul>
    ${SHOOT_LINKS.map(([t, u]) => `<p><a href="${u}" target="_blank" rel="noopener">${t} ↗</a></p>`).join('')}</div>`;
async function landCheck() {
  const out = $('#landOut'); out.textContent = 'Getting GPS…';
  let l; try { l = await getPos(); } catch (e) { out.textContent = e.message; return; }
  const iw = inPoly(l, IRONWOOD);
  let html = `<p><b>${l.lat.toFixed(5)}, ${l.lon.toFixed(5)}</b></p>` + (iw ? '<p style="color:var(--bad);font-weight:700">You are inside Ironwood Forest National Monument. Target shooting is closed here.</p>' : '<p>Not inside Ironwood Forest National Monument.</p>');
  out.innerHTML = html + '<p class="mute">Asking BLM who manages this land…</p>';
  try {
    const q = `geometry=${l.lon},${l.lat}&geometryType=esriGeometryPoint&sr=4326&tolerance=1&mapExtent=${l.lon - .05},${l.lat - .05},${l.lon + .05},${l.lat + .05}&imageDisplay=400,400,96&returnGeometry=false&f=json`;
    const base = 'https://gis.blm.gov/arcgis/rest/services/lands/';
    const [a, b] = await Promise.all([fetch(`${base}BLM_Natl_SMA_LimitedScale/MapServer/identify?layers=all:1&${q}`).then(r => r.json()), fetch(`${base}BLM_Natl_NLCS_NM_NCA_poly/MapServer/identify?layers=all&${q}`).then(r => r.json())]);
    const ag = a.results?.[0]?.attributes || {}, code = ag.ADMIN_AGENCY_CODE;
    const names = { BLM: 'BLM land', USFS: 'National Forest', ST: 'State Trust land', PVT: 'Private land', NPS: 'National Park Service', FWS: 'National Wildlife Refuge', BIA: 'Tribal land', DOD: 'Military land', LG: 'City or county land' };
    const mon = b.results?.[0]?.value;
    const verdict = { BLM: 'Shooting is generally allowed outside closed areas.', USFS: 'Shooting is generally allowed outside posted closures.', ST: 'Target shooting is not allowed here.', PVT: 'You need the owner\u2019s permission.', NPS: 'Shooting is not allowed.', FWS: 'Shooting is not allowed.', BIA: 'You need tribal permission.', DOD: 'Stay out.', LG: 'Usually closed. Check local rules.' }[code] || '';
    out.innerHTML = html + `<p><b>${esc(names[code] || (a.results?.length ? code || 'Unknown' : 'No record (often private land)'))}</b>${mon ? `, inside <b>${esc(mon)}</b>` : ''}. ${esc(verdict)}</p><p class="mute">From BLM's land map, which can be out of date. Posted signs and closures win.</p>`;
  } catch (e) { out.innerHTML = html + '<p class="mute">No signal, so I could only check the Ironwood boundary. Try again when you have service.</p>'; }
}

// ---------- routes ----------
let map = null, post = null;
const xy = (o, p) => [(p[1] - o[1]) * 111320 * Math.cos(o[0] * R), (p[0] - o[0]) * 110540];
const segs = r => { const pts = r.pts.slice(); if (r.loop && pts.length > 2) pts.push(pts[0]); return pts; };
const routeLen = r => { const p = segs(r); let m = 0; for (let i = 1; i < p.length; i++) m += dist({ lat: p[i - 1][0], lon: p[i - 1][1] }, { lat: p[i][0], lon: p[i][1] }); return m; };
function along(r, here) {
  const p = segs(r); let best = { off: Infinity, at: 0 }, acc = 0;
  for (let i = 1; i < p.length; i++) {
    const a = [0, 0], b = xy(p[i - 1], p[i]), h = xy(p[i - 1], [here.lat, here.lon]);
    const L2 = b[0] ** 2 + b[1] ** 2, t = L2 ? Math.max(0, Math.min(1, (h[0] * b[0] + h[1] * b[1]) / L2)) : 0;
    const off = Math.hypot(h[0] - t * b[0], h[1] - t * b[1]), len = Math.sqrt(L2);
    if (off < best.off) best = { off, at: acc + t * len };
    acc += len;
  }
  return { ...best, total: acc };
}
const fmtMi = m => `${(m / 1609.34).toFixed(2)} mi`;
const fmtDur = h => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
function routeTimes(r) {
  if (!r.pts.length) return null;
  const d = r.date ? parseD(r.date) : new Date(Date.now() + 864e5);
  const sun = sunDay({ lat: r.pts[0][0], lon: r.pts[0][1] }, d), hrs = routeLen(r) / 1609.34 / (r.pace || 1.5);
  return { d, sun, hrs, back: sun.dawn ? sun.dawn + hrs * 36e5 : null };
}
function routeStats(r) {
  const t = routeTimes(r);
  return `<div class="grid3"><div><div class="stat" style="font-size:26px">${fmtMi(routeLen(r))}</div><div class="mute">distance</div></div>
    <div><div class="stat" style="font-size:26px">${t ? fmtDur(t.hrs) : '–'}</div><div class="mute">at ${r.pace || 1.5} mph</div></div>
    <div><div class="stat" style="font-size:26px">${r.pts.length}</div><div class="mute">points</div></div></div>
    ${t && t.sun.dawn ? `<p style="margin-top:10px">${fmtDate(t.d.getTime())}: first light <b>${fmtTime(t.sun.dawn)}</b>, sunrise ${fmtTime(t.sun.rise)}. Start walking at first light and you're back at the truck around <b>${fmtTime(t.back)}</b>.</p>` : ''}`;
}
function baseLayers() {
  const mk = k => L.tileLayer(TILE_LAYERS[k].url, { maxNativeZoom: 16, maxZoom: 18, attribution: 'USGS The National Map' });
  return { topo: mk('topo'), sat: mk('sat') };
}
function makeMap(el, center, zoom) {
  if (map) { map.remove(); map = null; }
  map = L.map(el, { zoomControl: true, attributionControl: true }).setView(center, zoom);
  const layers = baseLayers(); layers[S.mapLayer === 'sat' ? 'sat' : 'topo'].addTo(map);
  map._hc = layers; map.attributionControl.setPrefix('Leaflet');
  return map;
}
function setLayer(k) { if (!map) return; const l = map._hc; map.removeLayer(l.topo); map.removeLayer(l.sat); l[k].addTo(map); S.mapLayer = k; save(); }
const routeStyle = { color: '#f26a1b', weight: 5, opacity: .95 };
const dot = (ll, color, r = 7) => L.circleMarker(ll, { radius: r, color: '#1c1a17', weight: 2, fillColor: color, fillOpacity: 1 });
function drawRoute(r, layerGroup) {
  layerGroup.clearLayers();
  if (!r.pts.length) return;
  L.polyline(segs(r), routeStyle).addTo(layerGroup);
  dot(r.pts[0], '#2f7d32', 9).bindTooltip('Start').addTo(layerGroup);
  if (!r.loop && r.pts.length > 1) dot(r.pts[r.pts.length - 1], '#c62828', 8).bindTooltip('End').addTo(layerGroup);
  r.pts.slice(1).forEach(p => L.circleMarker(p, { radius: 3, color: '#fff', weight: 1, fillColor: '#f26a1b', fillOpacity: 1 }).addTo(layerGroup));
}
function extras(group) {
  const t = S.pins.find(p => p.label === 'Truck'); if (t) dot([t.lat, t.lon], '#ffffff', 7).bindTooltip('Truck').addTo(group);
  L.polygon(IRONWOOD.map(([lo, la]) => [la, lo]), { color: '#c62828', weight: 1.5, fill: false, dashArray: '6 6', interactive: false }).addTo(group);
}

// offline tiles
function tilesFor(bounds, z0 = 11, z1 = 16) {
  const out = [];
  const tx = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
  const ty = (lat, z) => { const r = lat * R; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
  for (let z = z0; z <= z1; z++) {
    const x0 = tx(bounds.w, z), x1 = tx(bounds.e, z), y0 = ty(bounds.n, z), y1 = ty(bounds.s, z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (const k of ['topo', 'sat']) out.push(TILE_LAYERS[k].url.replace('{z}', z).replace('{y}', y).replace('{x}', x));
  }
  return out;
}
async function saveOffline(r, btn) {
  if (!('caches' in window)) return toast('This browser cannot save maps');
  const la = r.pts.map(p => p[0]), lo = r.pts.map(p => p[1]), pad = 0.012;
  const urls = tilesFor({ n: Math.max(...la) + pad, s: Math.min(...la) - pad, w: Math.min(...lo) - pad, e: Math.max(...lo) + pad });
  const c = await caches.open('hc-tiles'); let done = 0, fail = 0;
  const work = urls.slice(), run = async () => { while (work.length) { const u = work.pop();
    try { if (!(await c.match(u))) { let res; try { res = await fetch(u, { mode: 'cors' }); } catch (e) { res = await fetch(u, { mode: 'no-cors' }); } if (res.ok || res.type === 'opaque') await c.put(u, res); else fail++; } } catch (e) { fail++; }
    done++; btn.textContent = `Saving map… ${Math.round(done / urls.length * 100)}%`; } };
  await Promise.all([run(), run(), run(), run(), run(), run()]);
  r.offline = Date.now(); save();
  btn.textContent = fail ? `Saved, but ${fail} of ${urls.length} pieces failed. Try again with better signal.` : `Map saved for offline (${urls.length} pieces)`;
}

V.routes = () => `<a href="#field" class="mute">‹ Field</a><h2>Routes</h2>
  <div class="card list">${S.routes.map(r => `<a href="#route-${r.id}"><span>${esc(r.name)}<br><span class="mute">${fmtMi(routeLen(r))}${r.loop ? ' loop' : ''}${r.offline ? ' · saved offline' : ''}</span></span><span>›</span></a>`).join('') || '<p class="mute">No routes yet.</p>'}</div>
  <button class="big pri" data-newroute>Plan a new route</button>`;

V.route = id => {
  const r = S.routes.find(x => x.id === id); if (!r) return V.routes();
  post = () => {
    const c = r.pts.length ? r.pts[0] : S.lastLoc ? [S.lastLoc.lat, S.lastLoc.lon] : [32.4367, -111.2254];
    makeMap($('#map'), c, r.pts.length ? 15 : 13);
    const g = L.layerGroup().addTo(map), x = L.layerGroup().addTo(map); extras(x); drawRoute(r, g);
    if (r.pts.length > 1) map.fitBounds(L.latLngBounds(segs(r)), { padding: [30, 30] });
    map.on('click', e => { if (!S.editing) return; r.pts.push([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]); save(); drawRoute(r, g); $('#rStats').innerHTML = routeStats(r); });
    map._route = g;
  };
  return `<a href="#routes" class="mute">‹ Routes</a>
  <input id="rName" data-route="${r.id}" data-f="name" value="${esc(r.name)}" style="font-size:20px;font-weight:700;margin:6px 0 10px">
  <div class="grid2" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-bottom:8px"><button class="sm ${S.editing ? 'pri' : ''}" data-edit>${S.editing ? 'Drawing…' : 'Draw'}</button><button class="sm" data-undo>Undo</button><button class="sm" data-loop>${r.loop ? 'Loop ✓' : 'Make loop'}</button><button class="sm" data-layer>${S.mapLayer === 'sat' ? 'Topo' : 'Satellite'}</button></div>
  <div id="map" style="height:58vh;border-radius:12px;border:1px solid var(--line)"></div>
  <p class="mute" style="margin-top:6px">Tap Draw, then tap the map to add points. Orange is your route, green is the start. The dashed red line is the Ironwood Forest NM boundary.</p>
  <div class="card" id="rStats">${routeStats(r)}</div>
  <div class="card">
    <label for="rDate" style="margin-top:0">Walk date</label><input id="rDate" type="date" data-route="${r.id}" data-f="date" value="${esc(r.date || localDate(new Date(Date.now() + 864e5)))}">
    <label for="rPace">Pace</label><select id="rPace" data-route="${r.id}" data-f="pace">${[[1, 'Slow hunt, 1 mph'], [1.5, 'Scouting, 1.5 mph'], [2.5, 'Hiking, 2.5 mph']].map(([v, l]) => `<option value="${v}" ${(+r.pace || 1.5) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label for="rNotes">Notes</label><textarea id="rNotes" data-route="${r.id}" data-f="notes">${esc(r.notes)}</textarea>
  </div>
  <button class="big pri" data-walk="${r.id}" style="margin-bottom:10px">Start walk</button>
  <div class="grid2" style="margin-bottom:10px"><button data-offline="${r.id}">${r.offline ? 'Map saved offline ✓ (update)' : 'Save map for offline'}</button><button data-routetrip="${r.id}">Put in trip plan</button></div>
  <button class="sm danger" data-delroute="${r.id}">Delete route</button>`;
};

let walkWatch = null;
V.walk = id => {
  const r = S.routes.find(x => x.id === id); if (!r) return V.routes();
  post = () => {
    makeMap($('#map'), r.pts[0] || [32.44, -111.22], 15);
    const g = L.layerGroup().addTo(map), x = L.layerGroup().addTo(map); extras(x); drawRoute(r, g);
    if (r.pts.length > 1) map.fitBounds(L.latLngBounds(segs(r)), { padding: [30, 30] });
    let me = null, follow = true;
    map.on('dragstart', () => follow = false);
    $('#wCenter').onclick = () => { follow = true; if (me) map.setView(me.getLatLng(), Math.max(map.getZoom(), 16)); };
    walkWatch = navigator.geolocation?.watchPosition(p => {
      const h = { lat: p.coords.latitude, lon: p.coords.longitude }; S.lastLoc = { ...h, acc: p.coords.accuracy, t: Date.now() };
      if (!me) me = L.circleMarker([h.lat, h.lon], { radius: 9, color: '#fff', weight: 3, fillColor: '#1e88e5', fillOpacity: 1 }).addTo(map); else me.setLatLng([h.lat, h.lon]);
      if (follow) map.panTo([h.lat, h.lon]);
      const a = along(r, h), st = { lat: r.pts[0][0], lon: r.pts[0][1] }, bs = bearing(h, st);
      $('#wLeft').textContent = fmtMi(Math.max(0, a.total - a.at));
      $('#wBack').textContent = `${fmtDist(dist(h, st))} ${card8(bs)}`;
      $('#wOff').textContent = a.off > 60 ? `${fmtDist(a.off)} off route` : 'On route';
      $('#wOff').style.color = a.off > 60 ? 'var(--bad)' : 'var(--good)';
    }, () => { $('#wOff').textContent = 'Waiting for GPS'; }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  };
  return `<a href="#route-${r.id}" class="mute">‹ ${esc(r.name)}</a>
  <div class="grid3" style="margin:8px 0"><div><div class="stat" style="font-size:24px" id="wLeft">–</div><div class="mute">left on route</div></div>
    <div><div class="stat" style="font-size:24px" id="wBack">–</div><div class="mute">straight to start</div></div>
    <div><div class="stat" style="font-size:18px;line-height:1.3" id="wOff">Getting GPS…</div></div></div>
  <div id="map" style="height:62vh;border-radius:12px;border:1px solid var(--line)"></div>
  <div class="grid2" style="margin-top:10px"><button id="wCenter">Center on me</button><button data-layer>${S.mapLayer === 'sat' ? 'Topo' : 'Satellite'}</button></div>
  <p class="mute" style="margin-top:8px">Map pieces you haven't saved offline won't show without signal, but your position and the route always work.</p>`;
};

const PIN_TYPES = ['Truck', 'Rabbit', 'Covey', 'Sign', 'Water', 'Other'];
V.field = () => {
  const sun = S.lastLoc ? sunDay(S.lastLoc) : null;
  const truck = S.pins.find(p => p.label === 'Truck');
  return `<h2>Field</h2>
  ${truck ? `<a href="#go-${truck.id}" class="btn pri big" style="width:100%;margin-bottom:14px">Back to truck</a>` : ''}
  <div class="card"><h3 style="margin-top:0">Drop a pin here</h3>
    <div class="grid3">${PIN_TYPES.map(t => `<button data-pin="${t}">${t}</button>`).join('')}</div>
    ${S.pins.length ? `<div class="list" style="margin-top:12px">${S.pins.slice().reverse().map(p => `<a href="#go-${p.id}"><span>${esc(p.label)}<br><span class="mute">${fmtTime(p.t)} · ${fmtDate(p.t)}</span></span><span>Go ›</span></a>`).join('')}</div>
    <button class="sm danger" style="margin-top:10px" data-clearpins>Clear all pins</button>` : '<p class="mute" style="margin-top:10px">Pin your truck before you walk away from it.</p>'}
  </div>
  <div class="grid2" style="margin-bottom:14px"><a href="#routes" class="btn big">Routes</a><a href="#shoot" class="btn big">Shooting spots</a></div>
  <div class="card"><h3 style="margin-top:0">Light today</h3>
    ${sun ? `<div class="grid2">
      <div><div class="mute">First light</div><div class="stat">${sun.dawn ? fmtTime(sun.dawn) : '–'}</div></div>
      <div><div class="mute">Last light</div><div class="stat">${sun.dusk ? fmtTime(sun.dusk) : '–'}</div></div>
      <div><div class="mute">Sunrise</div><div class="stat" style="font-size:24px">${sun.rise ? fmtTime(sun.rise) : '–'}</div></div>
      <div><div class="mute">Sunset</div><div class="stat" style="font-size:24px">${sun.set ? fmtTime(sun.set) : '–'}</div></div></div>
      <p class="mute" style="margin-top:8px">For ${S.lastLoc.lat.toFixed(3)}, ${S.lastLoc.lon.toFixed(3)}, as of ${fmtTime(S.lastLoc.t)}. Arizona small game: daylight hours. The booklet's rule of thumb: if you can see well enough to shoot safely, you are legal. Never shoot unless you can clearly identify your target and what is beyond it.</p>` : '<p class="mute">Get your location once and the times work offline after that.</p>'}
    <button class="sm" data-locate>Update my location</button>
  </div>
  <div class="card"><h3 style="margin-top:0">Quick cards</h3><div class="grid2">${FIELD_CARDS.map(c => `<a class="btn" href="#fc-${c.id}">${esc(c.title)}</a>`).join('')}</div></div>
  <button class="big" data-theme-toggle>${S.theme === 'red' ? 'Leave red night mode' : 'Red night mode'}</button>`;
};

let goId = null, watchId = null, here = null;
V.go = id => {
  const p = S.pins.find(x => x.id === id) || allSpots().find(x => x.id === id); if (!p) return V.field();
  goId = id; const isPin = S.pins.includes(p), mine = (S.spots || []).includes(p);
  if (watchId == null && navigator.geolocation) watchId = navigator.geolocation.watchPosition(pos => {
    here = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: Math.round(pos.coords.accuracy) };
    S.lastLoc = { ...here, t: Date.now() }; drawGo();
  }, () => { const s = $('#goStatus'); if (s) s.textContent = 'Waiting for GPS. Step into the open.'; }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  setTimeout(drawGo);
  return `<a href="${isPin ? '#field' : '#shoot'}" class="mute">‹ ${isPin ? 'Field' : 'Shooting spots'}</a><h2>To: ${esc(p.label)}</h2>
  <div class="card" style="text-align:center">
    <svg class="arrow" id="goArrow" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="3" opacity=".3"/><path d="M50 8 L70 62 L50 52 L30 62 Z" fill="var(--orange)"/></svg>
    <div class="stat" id="goDist" style="font-size:44px">–</div>
    <div id="goBear" style="font-size:20px;font-weight:700"></div>
    <p class="mute" id="goStatus">Getting GPS…</p>
    ${compassOn ? '' : '<button class="sm" data-compass>Turn on compass arrow</button>'}
  </div>
  <p class="mute">The bearing is true north. Your baseplate compass points to magnetic north, which is about 10° east of true north in Arizona. Without the compass arrow, face the bearing with your compass and walk to a landmark on that line.</p>
  ${p.note ? `<div class="card"><b>${esc(p.land)}</b><p style="margin-top:6px">${esc(p.note)}</p></div>` : ''}
  <a class="btn" style="width:100%;margin-bottom:12px" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" target="_blank" rel="noopener">Driving directions (needs signal)</a>
  ${isPin ? `<button class="sm danger" data-delpin="${p.id}">Delete this pin</button>` : mine ? `<button class="sm danger" data-delspot="${p.id}">Delete this spot</button>` : ''}`;
};
function drawGo() {
  const p = S.pins.find(x => x.id === goId) || allSpots().find(x => x.id === goId), d = $('#goDist'); if (!p || !d) return;
  if (!here) return;
  const m = dist(here, p), b = bearing(here, p);
  d.textContent = fmtDist(m);
  $('#goBear').textContent = `Bearing ${Math.round(b)}° ${card8(b)}`;
  $('#goStatus').textContent = `GPS accurate to about ${Math.round(here.acc * 1.0936)} yd${compassOn && heading == null ? '. Move the phone in a figure 8 to wake the compass.' : ''}`;
  const rot = heading == null ? b : b - heading;
  $('#goArrow').style.transform = `rotate(${rot}deg)`;
}

V.log = () => {
  const h = active();
  const meatLbs = S.meat.reduce((a, m) => a + (Number(m.lbs) || 0), 0), meals = S.meat.reduce((a, m) => a + (m.meals?.length || 0), 0);
  const taken = S.meat.reduce((a, m) => a + (Number(m.count) || 0), 0);
  return `<h2>Log</h2>
  ${h ? huntActiveCard(h) : `<div class="card"><h3 style="margin-top:0">Start a hunt</h3>
    <label for="hPlace">Where</label><input id="hPlace" placeholder="Area or wash name">
    <label for="hSp">Hunting for</label><select id="hSp"><option value="both">Cottontail and quail</option><option value="cottontail">Cottontail</option><option value="quail">Quail</option></select>
    <label for="hGun">Carrying</label><select id="hGun"><option>12 gauge</option><option>.22 takedown</option><option>12 gauge and .22</option><option>Bow</option></select>
    <label for="hWx">Weather and wind</label><input id="hWx" placeholder="Clear, 38°F, light wind from the east">
    <button class="big pri" style="margin-top:14px" data-starthunt>Start hunt</button></div>`}
  <div class="card"><h3 style="margin-top:0">Meat log</h3>
    <div class="grid3"><div><div class="stat">${taken}</div><div class="mute">animals</div></div><div><div class="stat">${meatLbs.toFixed(1)}</div><div class="mute">lb of meat</div></div><div><div class="stat">${meals}</div><div class="mute">meals</div></div></div>
    <div class="list" style="margin-top:10px">${S.meat.slice().reverse().map(m => `<a href="#meat-${m.id}"><span>${m.count} ${esc(SPECIES[m.sp] || m.sp)}<br><span class="mute">${fmtDate(m.t)}${m.lbs ? ` · ${m.lbs} lb` : ' · add weight'}</span></span><span>›</span></a>`).join('') || '<p class="mute">Every harvest you log lands here, so you can track the meat and the meals you make from it.</p>'}</div>
  </div>
  <h3>Past hunts</h3>
  <div class="card list">${S.hunts.filter(x => x.id !== S.active).slice().reverse().map(x => { const c = harvestCounts(x); const tot = Object.values(c).reduce((a, b) => a + b, 0);
    return `<a href="#hunt-${x.id}"><span>${esc(x.place || 'Hunt')}<br><span class="mute">${fmtDate(x.start)} · ${x.events.length} entries · ${tot} taken</span></span><span>›</span></a>`; }).join('') || '<p class="mute">No hunts logged yet.</p>'}</div>`;
};
function huntActiveCard(h) {
  const sps = h.sp === 'both' ? ['cottontail', 'quail'] : [h.sp];
  return `<div class="card hero"><div class="mute">Hunting since ${fmtTime(h.start)}</div><div class="big" style="font-size:28px">${esc(h.place || 'Hunt')}</div></div>
  <div class="card"><h3 style="margin-top:0">Bag today</h3>
    ${sps.map(sp => { const n = takenToday(sp), lim = BAG[sp];
      return `<div class="row" style="justify-content:space-between;margin:8px 0"><span><b>${SPECIES[sp]}</b><br><span class="mute">${n} of ${lim} today</span></span>
      <span class="row"><button class="sm" data-unharvest="${sp}" aria-label="Remove one ${SPECIES[sp]}">−</button><button class="pri" data-harvest="${sp}">+1 ${SPECIES[sp]}</button></span></div>
      <div class="bar"><i style="width:${Math.min(100, n / lim * 100)}%;${n >= lim ? 'background:var(--bad)' : ''}"></i></div>${n >= lim ? '<p style="color:var(--bad);font-weight:700;margin-top:6px">Daily bag reached. Unload for this species.</p>' : ''}`; }).join('')}
  </div>
  <div class="grid2" style="margin-bottom:14px">${['saw', 'sign', 'hit', 'miss', 'lost', 'note'].map(t => `<button class="big" data-ev="${t}">${EVT[t]}</button>`).join('')}</div>
  <div class="card"><h3 style="margin-top:0">This hunt</h3>${evList(h)}</div>
  <button class="big pri" data-endhunt>End hunt</button><p></p>`;
}
const evList = h => h.events.slice().reverse().map(e => `<div class="ev"><span><b>${EVT[e.type]}${e.sp ? ': ' + SPECIES[e.sp] : ''}</b>${e.note ? `<br>${esc(e.note)}` : ''}</span><span class="mute">${fmtTime(e.t)}${e.lat ? '<br>📍' : ''}</span></div>`).join('') || '<p class="mute">Tap a button above when something happens. Each entry saves the time and place.</p>';

V.hunt = id => {
  const h = S.hunts.find(x => x.id === id); if (!h) return V.log();
  return `<a href="#log" class="mute">‹ Log</a><h2>${esc(h.place || 'Hunt')}</h2>
  <p class="mute">${fmtDate(h.start)}, ${fmtTime(h.start)} to ${h.end ? fmtTime(h.end) : '…'} · ${esc(h.gun)} · ${esc(h.wx)}</p>
  <div class="card"><label for="hNotes" style="margin-top:0">What worked, what didn't, and what to do next time</label><textarea id="hNotes" data-huntnotes="${h.id}">${esc(h.notes)}</textarea></div>
  <div class="card">${evList(h)}</div>
  <button class="sm danger" data-delhunt="${h.id}">Delete this hunt</button>`;
};
V.meat = id => {
  const m = S.meat.find(x => x.id === id); if (!m) return V.log();
  return `<a href="#log" class="mute">‹ Log</a><h2>${m.count} ${esc(SPECIES[m.sp] || m.sp)}</h2><p class="mute">${fmtDate(m.t)}</p>
  <div class="card">
    <label for="mLbs" style="margin-top:0">Cleaned meat weight (lb)</label><input id="mLbs" inputmode="decimal" data-meat="${m.id}" data-f="lbs" value="${esc(m.lbs)}">
    <label for="mCuts">Cuts and how you stored it</label><textarea id="mCuts" data-meat="${m.id}" data-f="cuts" placeholder="2 whole rabbits, vacuum sealed, freezer">${esc(m.cuts)}</textarea>
  </div>
  <div class="card"><h3 style="margin-top:0">Meals made</h3>
    ${(m.meals || []).map((x, i) => `<div class="ev"><span>${esc(x.dish)}<br><span class="mute">${esc(x.date)}</span></span><button class="sm" data-delmeal="${i}" data-m="${m.id}">Remove</button></div>`).join('') || '<p class="mute">No meals yet.</p>'}
    <label for="mealDish">Dish</label><input id="mealDish" placeholder="Braised rabbit with green chile">
    <label for="mealDate">Date</label><input id="mealDate" type="date" value="${localDate()}">
    <button class="pri" style="margin-top:10px;width:100%" data-addmeal="${m.id}">Add meal</button>
  </div>
  <button class="sm danger" data-delmeat="${m.id}">Delete this entry</button>`;
};

const TRIP = [['who', 'Who is going', 'Me, plus partner name'], ['where', 'Where you will hunt', 'BLM land north of the wash, GMU 37B'], ['park', 'Where you park', 'Road and mile marker, or coordinates'],
  ['vehicle', 'Vehicle', 'Grey Tacoma, AZ plate'], ['start', 'Leaving at', '5:30 AM'], ['back', 'Back by', '1 PM'], ['alarm', 'Call for help if no word by', '4 PM: call 911 and the county sheriff'], ['contact', 'Your contact', 'Name and phone'], ['notes', 'Notes', 'Carrying water, first aid kit, whistle']];
const tripText = () => { const t = S.trip;
  return `HUNT TRIP PLAN (${fmtDate(Date.now())})\n` + TRIP.filter(([k]) => k !== 'contact').map(([k, l]) => `${l}: ${t[k] || '-'}`).join('\n') + `\nIf I don't check in by the time above, call 911 and give them this plan.`; };
V.kit = () => `<h2>Kit</h2>
  <h3>Trip plan</h3>
  <div class="card">${TRIP.map(([k, l, ph]) => `<label for="trip-${k}">${l}</label><input id="trip-${k}" data-trip="${k}" value="${esc(S.trip[k])}" placeholder="${esc(ph)}">`).join('')}
    <button class="sm" style="margin-top:10px" data-trippark>Use the truck pin for parking</button>
    <div class="grid2" style="margin-top:12px"><button class="pri" data-tripshare>Send plan</button><button data-tripback>Send "I'm back"</button></div>
    <p class="mute" style="margin-top:8px">This opens your phone's share sheet so you can text it. It only sends when you have signal.</p></div>
  ${CHECKLISTS.map(c => { const st = S.checks[c.id] ||= {}; const n = Object.values(st).filter(Boolean).length;
    return `<h3>${esc(c.name)}</h3><div class="card"><div class="row" style="justify-content:space-between"><span class="mute">${n} of ${c.items.length} ready</span><button class="sm" data-reset="${c.id}">Reset</button></div>${checklist(c.id, c.items, st)}</div>`; }).join('')}
  <h3>Settings</h3>
  <div class="card"><label for="themeSel" style="margin-top:0">Look</label>
    <select id="themeSel">${[['auto', 'Match my phone'], ['light', 'Light (bright sun)'], ['dark', 'Dark'], ['red', 'Red night mode']].map(([v, l]) => `<option value="${v}" ${S.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <h3>Backup</h3>
    <p class="mute">Everything is stored only on this phone. Make a backup now and then, and before you change phones.</p>
    <div class="grid2"><button data-export>Save backup</button><button data-import>Restore backup</button></div>
    <input type="file" id="impFile" accept=".json,application/json" hidden>
    <h3>About</h3>
    <p class="mute">HuntingCoach v1. Regulations checked ${REGS_CHECKED}. The current AZGFD booklet is always the final word. Works offline once you add it to your home screen.</p>
  </div>`;

// ---------- router ----------
function render() {
  const hash = (location.hash || '#home').slice(1);
  const [, name, arg] = hash.match(/^([a-z]+)(?:-(.+))?$/) || [, 'home'];
  if (name !== 'go' && watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; here = null; goId = null; }
  if (walkWatch != null && name !== 'walk') { navigator.geolocation.clearWatch(walkWatch); walkWatch = null; }
  if (map && !['route', 'walk'].includes(name)) { map.remove(); map = null; }
  if (name !== 'route') S.editing = false;
  post = null;
  const fn = V[name] || V.home;
  view.innerHTML = fn(arg);
  if (post) { try { post(); } catch (e) { console.error(e); } }
  const tab = { home: 'home', learn: 'learn', lesson: 'learn', fc: 'learn', field: 'field', go: 'field', shoot: 'field', routes: 'field', route: 'field', walk: 'field', log: 'log', hunt: 'log', meat: 'log', kit: 'kit' }[name] || 'home';
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === tab));
}
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

// ---------- actions ----------
function addEvent(type, extra = {}) {
  const h = active(); if (!h) return;
  const e = { id: uid(), t: Date.now(), type, ...extra };
  h.events.push(e); save(); render();
  getPos(10000).then(l => { e.lat = +l.lat.toFixed(6); e.lon = +l.lon.toFixed(6); e.acc = l.acc; save(); if (location.hash.startsWith('#log')) render(); }).catch(() => {});
}
function share(text) {
  if (navigator.share) navigator.share({ text }).catch(() => {});
  else navigator.clipboard?.writeText(text).then(() => toast('Copied. Paste it into a text.'), () => toast('Could not copy'));
}

document.addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.quiz) { S.quiz[d.quiz][d.q] = +d.a; save(); render(); }
  else if (d.learned) { S.lessons[d.learned] = !S.lessons[d.learned]; save(); render(); if (S.lessons[d.learned]) toast('Nice work'); }
  else if (d.pin) {
    toast('Getting GPS…');
    try { const l = await getPos(); if (d.pin === 'Truck') S.pins = S.pins.filter(p => p.label !== 'Truck');
      S.pins.push({ id: uid(), label: d.pin, lat: l.lat, lon: l.lon, acc: l.acc, t: Date.now() }); save(); render(); toast(`${d.pin} pinned (±${Math.round(l.acc * 1.0936)} yd)`); }
    catch (e) { toast(e.message); }
  }
  else if ('clearpins' in d) { if (b.dataset.armed) { S.pins = []; save(); render(); } else { b.dataset.armed = 1; b.textContent = 'Tap again to clear all pins'; } }
  else if (d.delpin) { if (b.dataset.armed) { S.pins = S.pins.filter(p => p.id !== d.delpin); save(); location.hash = '#field'; } else { b.dataset.armed = 1; b.textContent = 'Tap again to delete'; } }
  else if ('locate' in d) { toast('Getting GPS…'); try { await getPos(); render(); toast('Location updated'); } catch (e) { toast(e.message); } }
  else if ('compass' in d) startCompass();
  else if ('landcheck' in d) landCheck();
  else if ('newroute' in d) { const r = { id: 'r' + uid(), name: 'New route', pts: [], loop: false, pace: 1.5, notes: '' }; S.routes.push(r); S.editing = true; save(); location.hash = '#route-' + r.id; }
  else if ('edit' in d) { S.editing = !S.editing; b.classList.toggle('pri', S.editing); b.textContent = S.editing ? 'Drawing…' : 'Draw'; }
  else if ('undo' in d || 'loop' in d) { const r = S.routes.find(x => location.hash === '#route-' + x.id); if (!r) return;
    if ('undo' in d) r.pts.pop(); else { r.loop = !r.loop; b.textContent = r.loop ? 'Loop ✓' : 'Make loop'; }
    save(); drawRoute(r, map._route); $('#rStats').innerHTML = routeStats(r); }
  else if ('layer' in d) { setLayer(S.mapLayer === 'sat' ? 'topo' : 'sat'); b.textContent = S.mapLayer === 'sat' ? 'Topo' : 'Satellite'; }
  else if (d.walk) location.hash = '#walk-' + d.walk;
  else if (d.offline) { const r = S.routes.find(x => x.id === d.offline); if (r.pts.length) saveOffline(r, b); else toast('Draw the route first'); }
  else if (d.routetrip) { const r = S.routes.find(x => x.id === d.routetrip), t = routeTimes(r);
    S.trip.where = `${r.name} (${fmtMi(routeLen(r))}${r.loop ? ' loop' : ''})`; if (r.pts[0]) S.trip.park = `${r.pts[0][0].toFixed(5)}, ${r.pts[0][1].toFixed(5)}`;
    if (t && t.back) S.trip.back = fmtTime(t.back + 36e5); save(); location.hash = '#kit'; toast('Trip plan filled in. Check it, then send.'); }
  else if (d.delroute) { if (b.dataset.armed) { S.routes = S.routes.filter(x => x.id !== d.delroute); save(); location.hash = '#routes'; } else { b.dataset.armed = 1; b.textContent = 'Tap again to delete'; } }
  else if ('addspot' in d) {
    const name = $('#spName').value.trim() || 'My spot', txt = $('#spCoords').value.trim();
    let c = txt ? parseCoords(txt) : null;
    if (txt && !c) return toast('Could not read those coordinates');
    if (!c) { toast('Getting GPS…'); try { c = await getPos(); } catch (e) { return toast(e.message); } }
    (S.spots ||= []).push({ id: 's' + uid(), label: name, lat: +c.lat.toFixed(6), lon: +c.lon.toFixed(6), t: Date.now() });
    save(); render(); toast('Spot saved');
  }
  else if (d.delspot) { if (b.dataset.armed) { S.spots = S.spots.filter(p => p.id !== d.delspot); save(); location.hash = '#shoot'; } else { b.dataset.armed = 1; b.textContent = 'Tap again to delete'; } }
  else if ('themeToggle' in d) { S.theme = S.theme === 'red' ? 'auto' : 'red'; save(); applyTheme(); render(); }
  else if ('starthunt' in d) {
    const h = { id: uid(), start: Date.now(), place: $('#hPlace').value.trim(), sp: $('#hSp').value, gun: $('#hGun').value, wx: $('#hWx').value.trim(), notes: '', events: [] };
    S.hunts.push(h); S.active = h.id; save(); render(); toast('Hunt started. Be safe.');
  }
  else if (d.ev) {
    if (d.ev === 'note' || d.ev === 'sign' || d.ev === 'saw') {
      const box = document.createElement('div'); box.className = 'card';
      box.innerHTML = `<label for="evNote" style="margin-top:0">${EVT[d.ev]}: details (optional)</label><input id="evNote" placeholder="${d.ev === 'saw' ? 'Covey of 12 flushed north' : d.ev === 'sign' ? 'Fresh droppings under mesquite' : 'Note'}"><div class="grid2" style="margin-top:10px"><button class="pri" data-evsave="${d.ev}">Save</button><button data-evcancel>Cancel</button></div>`;
      b.closest('.grid2').after(box); $('#evNote').focus();
    } else addEvent(d.ev);
  }
  else if (d.evsave) addEvent(d.evsave, { note: $('#evNote').value.trim() });
  else if ('evcancel' in d) render();
  else if (d.harvest) { addEvent('harvest', { sp: d.harvest }); const n = takenToday(d.harvest); if (n >= BAG[d.harvest]) toast('Daily bag reached'); }
  else if (d.unharvest) { const h = active(); const i = h.events.map(e => e.type === 'harvest' && e.sp === d.unharvest).lastIndexOf(true); if (i >= 0) { h.events.splice(i, 1); save(); render(); } }
  else if ('endhunt' in d) {
    if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Tap again to end the hunt'; return; }
    const h = active(); h.end = Date.now(); S.active = null;
    for (const [sp, n] of Object.entries(harvestCounts(h))) S.meat.push({ id: uid(), huntId: h.id, t: h.end, sp, count: n, lbs: '', cuts: '', meals: [] });
    save(); location.hash = '#hunt-' + h.id; toast('Hunt saved. Unload and check every gun.');
  }
  else if (d.delhunt) { if (b.dataset.armed) { S.hunts = S.hunts.filter(h => h.id !== d.delhunt); save(); location.hash = '#log'; } else { b.dataset.armed = 1; b.textContent = 'Tap again to delete. The meat log stays.'; } }
  else if (d.addmeal) { const m = S.meat.find(x => x.id === d.addmeal), dish = $('#mealDish').value.trim(); if (!dish) return toast('Name the dish'); (m.meals ||= []).push({ dish, date: $('#mealDate').value }); save(); render(); toast('Meal logged'); }
  else if (d.delmeal) { const m = S.meat.find(x => x.id === d.m); m.meals.splice(+d.delmeal, 1); save(); render(); }
  else if (d.delmeat) { if (b.dataset.armed) { S.meat = S.meat.filter(m => m.id !== d.delmeat); save(); location.hash = '#log'; } else { b.dataset.armed = 1; b.textContent = 'Tap again to delete'; } }
  else if (d.reset) { S.checks[d.reset] = {}; save(); render(); }
  else if ('trippark' in d) { const t = S.pins.find(p => p.label === 'Truck'); if (!t) return toast('Pin the truck first in the Field tab'); S.trip.park = `${t.lat.toFixed(5)}, ${t.lon.toFixed(5)}`; save(); render(); }
  else if ('tripshare' in d) share(tripText());
  else if ('tripback' in d) share(`I'm back at the truck and safe. (${fmtTime(Date.now())})`);
  else if ('export' in d) {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), name = `huntingcoach-backup-${localDate()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) navigator.share({ files: [file], title: name }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  }
  else if ('import' in d) $('#impFile').click();
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.chk) {
    const id = t.dataset.chk, i = +t.dataset.i;
    if (id === 'homework') S.homework[i] = t.checked;
    else if (id.startsWith('gate-')) { const k = `${id.slice(5)}-${i}`; if (t.checked) S.gates[k] = localDate(); else delete S.gates[k]; }
    else (S.checks[id] ||= {})[i] = t.checked;
    save(); render();
  } else if (t.id === 'themeSel') { S.theme = t.value; save(); applyTheme(); }
  else if (t.id === 'impFile' && t.files[0]) {
    t.files[0].text().then(txt => { const o = JSON.parse(txt); if (!o || !Array.isArray(o.hunts)) throw 0; S = Object.assign(blank(), o); save(); applyTheme(); render(); toast('Backup restored'); })
      .catch(() => toast('That file is not a HuntingCoach backup'));
  }
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset.trip) { S.trip[t.dataset.trip] = t.value; save(); }
  else if (t.dataset.huntnotes) { S.hunts.find(h => h.id === t.dataset.huntnotes).notes = t.value; save(); }
  else if (t.dataset.route) { const r = S.routes.find(x => x.id === t.dataset.route); r[t.dataset.f] = t.dataset.f === 'pace' ? +t.value : t.value; save(); if (['date', 'pace'].includes(t.dataset.f)) $('#rStats').innerHTML = routeStats(r); }
  else if (t.dataset.meat) { S.meat.find(m => m.id === t.dataset.meat)[t.dataset.f] = t.value; save(); }
});

// ---------- SOS ----------
let sosWatch = null, whistleOn = false, whistleT = null, strobeT = null, ac = null;
function sosRender(loc, err) {
  const el = $('#sos');
  el.innerHTML = `<div class="row" style="justify-content:space-between"><b style="font-size:22px">Emergency</b><button class="sm" data-sosclose>Close</button></div>
  <div class="card" style="margin-top:12px"><div style="color:#aaa">Your position${loc ? ` (±${Math.round(loc.acc * 1.0936)} yd)` : ''}</div>
    ${loc ? `<div class="coord">${loc.lat.toFixed(5)}<br>${loc.lon.toFixed(5)}</div><div style="font-size:20px;margin-top:6px">${dms(loc.lat, 'N', 'S')}<br>${dms(loc.lon, 'E', 'W')}</div>` : `<div style="font-size:22px">${esc(err || 'Getting GPS…')}</div>`}
    ${loc ? '<button class="sm" style="margin-top:10px" data-copyloc>Copy position</button>' : ''}</div>
  <a class="btn pri big" href="tel:911" style="width:100%;margin-bottom:6px;background:#c62828;border-color:#c62828;color:#fff">Call 911</a>
  <p style="color:#aaa;margin:0 0 12px;font-size:15px">With no signal, a 911 text sometimes gets through when a call won't. Read the numbers above to the dispatcher.</p>
  <div class="grid2"><button class="big" data-whistle>${whistleOn ? 'Stop whistle' : 'Whistle'}</button><button class="big" data-strobe>Strobe light</button></div>
  ${FIELD_CARDS.filter(c => ['stop', 'bleed', 'snake', 'heat', 'cold'].includes(c.id)).map(c => `<div class="card" style="margin-top:12px"><b style="font-size:19px">${esc(c.title)}</b><ol style="padding-left:22px;font-size:18px">${c.items.map(i => `<li>${esc(i)}</li>`).join('')}</ol></div>`).join('')}`;
}
let sosLoc = null;
function openSOS() {
  $('#sos').classList.add('open'); sosLoc = S.lastLoc; sosRender(sosLoc, null);
  if (navigator.geolocation) sosWatch = navigator.geolocation.watchPosition(p => {
    sosLoc = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, t: Date.now() }; S.lastLoc = sosLoc; save(); sosRender(sosLoc);
  }, e => sosRender(sosLoc, e.code === 1 ? 'Location permission is off.' : 'No GPS fix. Step into the open.'), { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}
function closeSOS() { $('#sos').classList.remove('open'); if (sosWatch != null) navigator.geolocation.clearWatch(sosWatch); sosWatch = null; stopWhistle(); }
function blast() {
  ac ||= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume?.();
  [0, 1.4, 2.8].forEach(s => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 3150;
    g.gain.value = .9; o.connect(g).connect(ac.destination); o.start(ac.currentTime + s); o.stop(ac.currentTime + s + 1); });
}
function stopWhistle() { whistleOn = false; clearInterval(whistleT); }
$('#sosBtn').addEventListener('click', openSOS);
$('#sos').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('sosclose' in b.dataset) closeSOS();
  else if ('whistle' in b.dataset) { if (whistleOn) stopWhistle(); else { whistleOn = true; blast(); whistleT = setInterval(blast, 7000); } sosRender(sosLoc); }
  else if ('strobe' in b.dataset) {
    const s = $('#strobe'); s.style.display = 'block'; let on = false;
    strobeT = setInterval(() => { on = !on; s.style.background = on ? '#fff' : '#000'; }, 250);
    toast('Tap the screen to stop');
  }
  else if ('copyloc' in b.dataset && sosLoc) navigator.clipboard?.writeText(`${sosLoc.lat.toFixed(5)}, ${sosLoc.lon.toFixed(5)}`).then(() => toast('Copied'));
});
$('#strobe').addEventListener('click', () => { clearInterval(strobeT); $('#strobe').style.display = 'none'; });

// ---------- boot ----------
render();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(r => {
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('Update ready. Close and reopen the app.'); }); });
  }).catch(() => {});
}
}
