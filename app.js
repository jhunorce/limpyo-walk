/* LIMPYO Walk – baseline environmental walk-through app (CTU Tuburan PCO).
   Data stays on this phone (IndexedDB) until exported. No server. */
'use strict';
{
// ------------------------------------------------------------------ reference data
const SECTIONS = {
  lab: '1. Laboratory / Shop', clinic: '2. Clinic', canteen: '3. Canteen / Food Stalls', hometel: '4. Hometel',
  septic: '5. Septic Tanks and Drainage Outfalls', genset: '6. Generator Set', waste: '7. Waste Areas and Grounds'
};
const SHEET_A = [
  ['A. Waste', ['Segregated bins present and labeled (biodegradable, recyclable, residual, special)', 'No mixed, overflowing, burned, or buried waste',
    'Special or hazardous waste seen (batteries, lamps, e-waste, chemicals, sharps, used oil)']],
  ['B. Chemicals and Materials', ['Chemicals, fuels, paints, or cleaning agents stored here', 'Containers labeled and closed; no leaks or stains on floor', 'Safety Data Sheets available']],
  ['C. Water and Drainage', ['Floor drains, sinks, or canals present; where they discharge is known', 'No oil, chemical, grease, or slurry in drains or canals', 'Water leaks, standing water, or foul odor']],
  ['D. Air, Noise, and Surroundings', ['Smoke, fumes, dust, or strong odor', 'Noise source (generator, machines, pumps)', 'Trees, plants, or soil showing damage or staining']],
  ['E. Safety and Emergency', ['Spill kit, fire extinguisher, and PPE available', 'Walkways and exits unobstructed']]
];
const SHEET_B = {
  lab: ['Chemical inventory matches the shelves (cross-check FORM 22 / FORM 8)', 'Incompatible chemicals separated; flammables in a cabinet',
    'Expired, unlabeled, or unknown chemicals present (list in remarks)', 'Waste chemicals or used oil collected in labeled containers',
    'Sink or drain used for chemical disposal', 'Mercury items (thermometers, lamps) or asbestos materials present'],
  clinic: ['Health-care waste segregated (yellow / black / sharps)', 'Sharps in puncture-proof containers; storage closed and secured', 'Expired medicines kept apart for proper disposal'],
  canteen: ['Grease trap installed and cleaned; no grease in canals', 'Used cooking oil stored for collection, not poured out', 'Food waste set aside for composting'],
  hometel: ['Kitchen grease trap and laundry wastewater outlet checked', 'Room bins segregated; housekeeping chemicals labeled'],
  septic: ['Location of each septic tank and outfall known (mark on sketch)', 'Septic tank cover intact; no overflow or seepage', 'Last desludging date known (write in remarks)',
    'Discharge point reaches a canal, creek, or the sea (describe in remarks)'],
  genset: ['Rated capacity (kVA) and fuel type recorded', 'Fuel and used oil stored on a bund or tray; no stains on soil', 'Exhaust smoke visible during operation; running hours logged'],
  waste: ['Temporary waste holding area roofed, fenced, and on a hard floor', 'Signs of open burning or buried waste on campus', 'Old equipment, e-waste, or condemned items piled outdoors']
};
// Items where "Yes" is the problem (so a Yes opens the issue prompt instead of a No).
const YES_IS_BAD = new Set(['A3', 'C9', 'D10', 'D11', 'D12', 'lab3', 'lab5', 'lab6', 'waste2', 'waste3', 'genset3']);

// Schedule from Memo PCO-2026-003
const VISITS = [
  { id: 'v01', date: '2027-01-06', time: '8:00 – 9:00 AM', title: 'Administration Office and records / supply storage', head: 'Mrs. Emmylou A. Tabotabo, Administrative Officer V', sec: [], rooms: ['Administration Office', 'Records storage', 'Supply storage'] },
  { id: 'v02', date: '2027-01-06', time: '9:00 – 10:30 AM', title: 'Campus Maintenance Office, shop, and fuel / generator area', head: 'Engr. Servando B. Uy III, OIC Chairperson, Campus Maintenance Department', sec: ['lab', 'genset', 'waste'], rooms: ['Maintenance Office', 'Maintenance shop', 'Fuel storage', 'Generator set'] },
  { id: 'v03', date: '2027-01-06', time: '10:30 – 11:15 AM', title: 'Campus Clinic', head: 'Mr. Napthali B. Tanjusay, Campus Nurse', sec: ['clinic'], rooms: ['Clinic'] },
  { id: 'v04', date: '2027-01-06', time: '11:15 AM – 12:00 NN', title: 'Library', head: 'Dr. Lorenel D. Gako, College Librarian', sec: [], rooms: ['Library'] },
  { id: 'v05', date: '2027-01-06', time: '1:00 – 2:00 PM', title: 'Canteen (kitchen, storage, grease trap)', head: 'Mrs. Akie C. Birao, Manager, Hometel and Canteen', sec: ['canteen'], rooms: ['Canteen kitchen', 'Canteen storage', 'Dining area'] },
  { id: 'v06', date: '2027-01-06', time: '2:00 – 3:00 PM', title: 'Hometel (rooms, kitchen, laundry)', head: 'Mrs. Akie C. Birao, Manager, Hometel and Canteen', sec: ['hometel'], rooms: ['Hometel rooms', 'Hometel kitchen', 'Laundry area'] },
  { id: 'v07', date: '2027-01-06', time: '3:00 – 4:00 PM', title: 'Food Innovation Center', head: 'Mrs. Vicel B. Albaño, Director, Food Innovation Center', sec: ['lab', 'canteen'], rooms: ['Processing area', 'Storage'] },
  { id: 'v08', date: '2027-01-06', time: '4:00 – 5:00 PM', title: 'SSF-FabLab', head: 'Mr. Siegfried D. Mendoza, Director, SSF-FabLab', sec: ['lab'], rooms: ['FabLab'] },
  { id: 'v09', date: '2027-01-07', time: '8:00 AM – 12:00 NN', title: 'College of Technology laboratories and shops', head: 'Engr. Fernando N. Mangubat Jr., Dean, College of Technology', sec: ['lab'], rooms: ['Shop', 'Laboratory', 'Stockroom'] },
  { id: 'v10', date: '2027-01-07', time: '1:00 – 3:30 PM', title: 'College of Arts and Sciences laboratories', head: 'Dr. Lanny Merryl N. Gallarde, Dean, College of Arts and Sciences', sec: ['lab'], rooms: ['Chemistry Laboratory', 'Biology Laboratory', 'Physics Laboratory', 'Stockroom'] },
  { id: 'v11', date: '2027-01-07', time: '3:30 – 5:00 PM', title: 'BSHM laboratories (kitchens, bar, housekeeping)', head: 'Dr. Ronald M. Dela Cruz, Chairperson, BSHM', sec: ['lab', 'canteen'], rooms: ['Kitchen laboratory', 'Bar', 'Housekeeping laboratory'] },
  { id: 'v12', date: '2027-01-11', time: '8:00 AM – 12:00 NN', title: 'College of Agriculture laboratories, farm, and agricultural chemical storage', head: 'Dr. Melanie L. Tecson, Dean, College of Agriculture', sec: ['lab', 'waste'], rooms: ['Laboratory', 'Agricultural chemical storage', 'Farm area', 'Livestock area'] },
  { id: 'v13', date: '2027-01-11', time: '1:00 – 5:00 PM', title: 'College of Engineering laboratories and shops', head: 'Engr. Alden Q. Gabuya Jr., Dean, College of Engineering', sec: ['lab'], rooms: ['Construction Materials Testing Laboratory', 'Geotechnical Laboratory', 'Hydraulics Laboratory', 'Surveying Laboratory', 'Shop', 'Stockroom'] },
  { id: 'v14', date: '2027-01-12', time: '8:00 – 10:30 AM', title: 'College of Education laboratories and shops', head: 'Dr. Adelliosa G. Menchavez, Dean, College of Education', sec: ['lab'], rooms: ['Laboratory', 'Shop', 'Stockroom'] }
];
const DAYS = [['2027-01-06', 'Jan 6'], ['2027-01-07', 'Jan 7'], ['2027-01-11', 'Jan 11'], ['2027-01-12', 'Jan 12'], ['other', 'Other areas']];
const PCO_NAME = 'JOENIFER JR. L. MONTEBON, R.C.E., S.O.2';

// ------------------------------------------------------------------ helpers
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const stamp = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const slug = s => String(s).replace(/[^A-Za-z0-9]+/g, '').slice(0, 28) || 'Area';
const fmtDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); };
function toast(msg, ms = 2400) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
const latTxt = (lat, lon, acc) => lat == null ? 'GPS not available' :
  `${Math.abs(lat).toFixed(6)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(6)}° ${lon >= 0 ? 'E' : 'W'}${acc != null ? ` (±${Math.round(acc)} m)` : ''}`;

// ------------------------------------------------------------------ storage (IndexedDB)
let DB;
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('limpyo-walk', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('rooms', { keyPath: 'id' }).createIndex('visit', 'visitId');
      d.createObjectStore('photos', { keyPath: 'id' }).createIndex('room', 'roomId');
      d.createObjectStore('visits', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
function tx(store, mode, fn) {
  return new Promise((res, rej) => {
    const t = DB.transaction(store, mode), s = t.objectStore(store); let out;
    Promise.resolve(fn(s)).then(v => out = v);
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const put = (store, v) => tx(store, 'readwrite', s => reqP(s.put(v)));
const del = (store, k) => tx(store, 'readwrite', s => reqP(s.delete(k)));
const get = (store, k) => tx(store, 'readonly', s => reqP(s.get(k)));
const all = store => tx(store, 'readonly', s => reqP(s.getAll()));
const byIndex = (store, idx, k) => tx(store, 'readonly', s => reqP(s.index(idx).getAll(k)));

async function allVisits() { const extra = await all('visits'); return VISITS.concat(extra.sort((a, b) => a.created - b.created)); }
async function getVisit(id) { return VISITS.find(v => v.id === id) || await get('visits', id); }

// ------------------------------------------------------------------ GPS
const gps = { fix: null, watch: null, err: null };
function startGPS() {
  if (!('geolocation' in navigator) || gps.watch != null) return;
  gps.watch = navigator.geolocation.watchPosition(p => { gps.fix = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, t: Date.now() }; gps.err = null; paintGPS(); },
    e => { gps.err = e.message || 'GPS error'; paintGPS(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
function freshFix() {
  if (gps.fix && Date.now() - gps.fix.t < 60000) return Promise.resolve(gps.fix);
  if (!('geolocation' in navigator)) return Promise.resolve(null);
  return new Promise(res => navigator.geolocation.getCurrentPosition(
    p => { gps.fix = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, t: Date.now() }; res(gps.fix); },
    () => res(gps.fix || null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 20000 }));
}
function gpsChip() {
  const f = gps.fix, cls = f ? (f.acc <= 25 ? 'good' : '') : (gps.err ? 'bad' : '');
  const txt = f ? `GPS ±${Math.round(f.acc)} m` : (gps.err ? 'GPS off' : 'GPS…');
  return `<span class="gps ${cls}" id="gpsChip"><i></i>${txt}</span>`;
}
function paintGPS() { const c = $('gpsChip'); if (c) c.outerHTML = gpsChip(); }

// ------------------------------------------------------------------ EXIF (DateTimeOriginal + GPS) writer
function exifSegment(date, fix) {
  const enc = s => { const b = new TextEncoder().encode(s + '\0'); return b; };
  const dt = `${date.getFullYear()}:${pad(date.getMonth() + 1)}:${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  const rat = list => { const b = new Uint8Array(list.length * 8), v = new DataView(b.buffer); list.forEach(([n, d], i) => { v.setUint32(i * 8, n, true); v.setUint32(i * 8 + 4, d, true); }); return b; };
  const dms = x => { x = Math.abs(x); const d = Math.floor(x), mf = (x - d) * 60, m = Math.floor(mf), s = Math.round((mf - m) * 60 * 10000); return [[d, 1], [m, 1], [s, 10000]]; };
  const E = (tag, type, count, bytes) => ({ tag, type, count, bytes });
  const ifd0 = [E(0x010F, 2, 0, enc('CTU Tuburan PCO')), E(0x0131, 2, 0, enc('LIMPYO Walk')), E(0x0132, 2, 0, enc(dt)), E(0x8769, 4, 1, null)];
  const exif = [E(0x9003, 2, 0, enc(dt)), E(0x9004, 2, 0, enc(dt))];
  let gpsI = null;
  if (fix) {
    gpsI = [E(0x0000, 1, 4, new Uint8Array([2, 3, 0, 0])), E(0x0001, 2, 2, enc(fix.lat >= 0 ? 'N' : 'S')), E(0x0002, 5, 3, rat(dms(fix.lat))),
      E(0x0003, 2, 2, enc(fix.lon >= 0 ? 'E' : 'W')), E(0x0004, 5, 3, rat(dms(fix.lon)))];
    if (fix.alt != null) gpsI.push(E(0x0005, 1, 1, new Uint8Array([fix.alt < 0 ? 1 : 0])), E(0x0006, 5, 1, rat([[Math.round(Math.abs(fix.alt) * 100), 100]])));
    if (fix.acc != null) gpsI.push(E(0x001F, 5, 1, rat([[Math.round(fix.acc * 100), 100]])));
    ifd0.push(E(0x8825, 4, 1, null));
  }
  for (const L of [ifd0, exif, gpsI]) if (L) { L.forEach(e => { if (e.type === 2) e.count = e.bytes.length; }); L.sort((a, b) => a.tag - b.tag); }
  const size = L => 2 + L.length * 12 + 4 + L.reduce((s, e) => s + (e.bytes && e.bytes.length > 4 ? e.bytes.length + (e.bytes.length & 1) : 0), 0);
  const o0 = 8, oE = o0 + size(ifd0), oG = oE + size(exif), total = oG + (gpsI ? size(gpsI) : 0);
  const buf = new Uint8Array(total), v = new DataView(buf.buffer);
  buf.set([0x49, 0x49, 0x2A, 0x00]); v.setUint32(4, 8, true);
  const write = (L, off) => {
    v.setUint16(off, L.length, true); let data = off + 2 + L.length * 12 + 4;
    L.forEach((e, i) => {
      const p = off + 2 + i * 12; v.setUint16(p, e.tag, true); v.setUint16(p + 2, e.type, true);
      if (e.tag === 0x8769) { v.setUint32(p + 4, 1, true); v.setUint32(p + 8, oE, true); return; }
      if (e.tag === 0x8825) { v.setUint32(p + 4, 1, true); v.setUint32(p + 8, oG, true); return; }
      v.setUint32(p + 4, e.count, true);
      if (e.bytes.length <= 4) buf.set(e.bytes, p + 8);
      else { v.setUint32(p + 8, data, true); buf.set(e.bytes, data); data += e.bytes.length + (e.bytes.length & 1); }
    });
    v.setUint32(off + 2 + L.length * 12, 0, true);
  };
  write(ifd0, o0); write(exif, oE); if (gpsI) write(gpsI, oG);
  const seg = new Uint8Array(4 + 6 + total);
  seg.set([0xFF, 0xE1]); new DataView(seg.buffer).setUint16(2, 2 + 6 + total);
  seg.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4); seg.set(buf, 10);
  return seg;
}
async function withExif(blob, date, fix) {
  const src = new Uint8Array(await blob.arrayBuffer());
  let i = 2; // skip SOI; drop an APP0 (JFIF) right after it
  if (src[2] === 0xFF && src[3] === 0xE0) i = 4 + ((src[4] << 8) | src[5]);
  const seg = exifSegment(date, fix);
  const out = new Uint8Array(2 + seg.length + src.length - i);
  out.set([0xFF, 0xD8]); out.set(seg, 2); out.set(src.subarray(i), 2 + seg.length);
  return new Blob([out], { type: 'image/jpeg' });
}

// ------------------------------------------------------------------ photo capture + stamp
async function loadBitmap(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); }); }
}
async function stampPhoto(file, room, no, when, fix) {
  const bmp = await loadBitmap(file);
  const W0 = bmp.width, H0 = bmp.height, k = Math.min(1, 1920 / Math.max(W0, H0));
  const W = Math.round(W0 * k), H = Math.round(H0 * k);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, W, H);
  const fs = Math.max(16, Math.round(Math.min(W, H) * 0.032)), band = Math.round(fs * 3.6);
  g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(0, H - band, W, band);
  g.fillStyle = '#0B5D4B'; g.fillRect(0, H - band, Math.round(fs * 0.45), band);
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  const x = Math.round(fs * 1.0);
  g.font = `700 ${fs}px system-ui, sans-serif`;
  const l1 = `P-${pad(no)}  •  ${room.visitShort}  –  ${room.name}`;
  g.fillText(fit(g, l1, W - x * 2), x, H - band + band * 0.32);
  g.font = `500 ${Math.round(fs * 0.86)}px system-ui, sans-serif`;
  const l2 = `${stamp(when)}  •  ${latTxt(fix?.lat, fix?.lon, fix?.acc)}  •  CTU Tuburan PCO`;
  g.fillText(fit(g, l2, W - x * 2), x, H - band + band * 0.72);
  const blob0 = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
  const blob = await withExif(blob0, when, fix);
  const t = document.createElement('canvas'), tk = 360 / Math.max(W, H); t.width = Math.round(W * tk); t.height = Math.round(H * tk);
  t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  return { blob, thumb: t.toDataURL('image/jpeg', 0.72), w: W, h: H };
}
function fit(g, s, max) { if (g.measureText(s).width <= max) return s; while (s.length > 4 && g.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; }

// ------------------------------------------------------------------ app state + routing
const S = { day: null, visit: null, room: null, tab: 'details' };
function go(view, args = {}) { Object.assign(S, args); S.view = view; render(); window.scrollTo(0, 0); }

async function render() {
  const v = $('view');
  try {
    if (S.view === 'visit') return await renderVisit(v);
    if (S.view === 'room') return await renderRoom(v);
    if (S.view === 'data') return await renderData(v);
    return await renderHome(v);
  } catch (e) { console.error(e); v.innerHTML = `<div class="card">Something went wrong: ${esc(e.message)}</div>`; }
}
function header(title, sub, back, extra = '') {
  $('top').innerHTML = `${back ? `<button class="iconbtn" id="back" aria-label="Back">‹</button>` : ''}<h1>${esc(title)}<small>${esc(sub)}</small></h1>${extra}`;
  if (back) $('back').onclick = back;
}
function clearChrome() { document.querySelectorAll('nav.bot,.fab').forEach(e => e.remove()); }

// ---------- home
async function renderHome(v) {
  clearChrome();
  header('LIMPYO Walk', 'Baseline walk-through · Pollution Control Office', null, `<button class="iconbtn" id="dataBtn">Data</button>`);
  $('dataBtn').onclick = () => go('data');
  const visits = await allVisits(), rooms = await all('rooms'), photos = await all('photos');
  if (!S.day) { const t = ymd(new Date()); S.day = DAYS.some(d => d[0] === t) ? t : '2027-01-06'; }
  const issues = rooms.reduce((n, r) => n + (r.issues || []).length, 0);
  const done = rooms.filter(r => r.status === 'done').length;
  const list = visits.filter(x => S.day === 'other' ? !DAYS.slice(0, 4).some(d => d[0] === x.date) : x.date === S.day);
  v.innerHTML = `
    <div class="hero"><div><b>${done}/${rooms.length}</b><span>areas signed</span></div><div><b>${photos.length}</b><span>photos</span></div><div><b>${issues}</b><span>issues logged</span></div></div>
    <div class="tabs">${DAYS.map(([k, l]) => `<button data-day="${k}" class="${S.day === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${list.map(x => {
      const rs = rooms.filter(r => r.visitId === x.id), d = rs.filter(r => r.status === 'done').length, iss = rs.reduce((n, r) => n + (r.issues || []).length, 0);
      return `<button class="visit" data-v="${esc(x.id)}"><span class="time">${esc(x.time || (x.date ? fmtDate(x.date) : ''))}</span><b>${esc(x.title)}</b>
      <span class="muted">${esc(x.head || '')}</span><div class="row" style="margin-top:8px">${rs.length ? `<span class="pill ${d === rs.length ? 'ok' : 'amber'}">${d}/${rs.length} signed</span>` : '<span class="pill">Not started</span>'}${iss ? `<span class="pill red">${iss} issue${iss > 1 ? 's' : ''}</span>` : ''}</div>
      ${rs.length ? `<div class="bar"><i style="width:${Math.round(100 * d / rs.length)}%"></i></div>` : ''}</button>`;
    }).join('') || '<div class="empty">No areas on this day.</div>'}
    ${S.day === 'other' ? `<button class="btn block" id="addVisit">+ Add an area or visit</button>` : ''}
    <p class="muted" style="margin-top:14px">Schedule from Memo PCO-2026-003. Data stays on this phone until you export it from <b>Data</b>.</p>`;
  v.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { S.day = b.dataset.day; render(); });
  v.querySelectorAll('[data-v]').forEach(b => b.onclick = () => go('visit', { visit: b.dataset.v }));
  if ($('addVisit')) $('addVisit').onclick = addVisitSheet;
}
function addVisitSheet() {
  sheet(`<h2 class="sec" style="margin-top:0">New area or visit</h2>
    <label class="f" for="nvT">Area / visit name</label><input class="t" id="nvT" placeholder="e.g., Septic tanks and drainage outfalls">
    <label class="f" for="nvH">Head / in-charge</label><input class="t" id="nvH">
    <label class="f" for="nvD">Date</label><input class="t" id="nvD" type="date" value="${ymd(new Date())}">
    <label class="f">Checklist sections</label><div class="chips" id="nvS">${Object.entries(SECTIONS).map(([k, l]) => `<button class="chip" data-k="${k}">${esc(l.slice(3))}</button>`).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="btn ghost grow" data-close>Cancel</button><button class="btn grow" id="nvOk">Add</button></div>`, sh => {
    sh.querySelectorAll('#nvS .chip').forEach(c => c.onclick = () => c.classList.toggle('on'));
    $('nvOk').onclick = async () => {
      const title = $('nvT').value.trim(); if (!title) return toast('Enter a name');
      const sec = [...sh.querySelectorAll('#nvS .chip.on')].map(c => c.dataset.k);
      const id = 'x' + uid();
      await put('visits', { id, date: $('nvD').value, time: '', title, head: $('nvH').value.trim(), sec, rooms: [], created: Date.now() });
      closeSheet(); go('visit', { visit: id });
    };
  });
}

// ---------- visit
async function renderVisit(v) {
  clearChrome();
  const x = await getVisit(S.visit); if (!x) return go('home');
  header(x.title, `${x.date ? fmtDate(x.date) : ''}${x.time ? ' · ' + x.time : ''}`, () => go('home'));
  const rooms = (await byIndex('rooms', 'visit', x.id)).sort((a, b) => a.created - b.created);
  const photos = await all('photos');
  v.innerHTML = `
    <div class="card"><div class="kv"><span>Head</span><span>${esc(x.head || '—')}</span><span>Schedule</span><span>${esc(x.time || '—')}</span></div></div>
    <h2 class="sec">Rooms and areas walked</h2>
    ${rooms.map(r => {
      const n = photos.filter(p => p.roomId === r.id).length, iss = (r.issues || []).length, ans = answered(r);
      return `<button class="visit" data-r="${r.id}"><b>${esc(r.name)}</b><span class="muted">${r.started ? 'Started ' + esc(r.started.slice(11, 16)) : ''} · ${ans.done}/${ans.total} checked · ${n} photo${n === 1 ? '' : 's'}</span>
      <div class="row" style="margin-top:8px">${r.status === 'done' ? '<span class="pill ok">Signed</span>' : '<span class="pill amber">Open</span>'}${iss ? `<span class="pill red">${iss} issue${iss > 1 ? 's' : ''}</span>` : ''}</div></button>`;
    }).join('') || '<div class="empty">No room recorded yet. Add the first room below.</div>'}
    <div class="card"><label class="f" style="margin-top:0" for="rn">Add a room or area</label>
      <div class="chips" style="margin-bottom:10px">${(x.rooms || []).map(n => `<button class="chip" data-sug="${esc(n)}">${esc(n)}</button>`).join('')}</div>
      <div class="row"><input class="t grow" id="rn" placeholder="Room name (e.g., Chemistry Laboratory)"><button class="btn" id="addRoom">Add</button></div></div>
    ${rooms.length ? `<button class="btn ghost block" id="visitPdf">Visit report (PDF, all rooms)</button>` : ''}
    ${x.id.startsWith('x') ? `<button class="btn light block" style="margin-top:10px" id="delVisit">Delete this area</button>` : ''}`;
  v.querySelectorAll('[data-r]').forEach(b => b.onclick = () => go('room', { room: b.dataset.r, tab: 'details' }));
  v.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { $('rn').value = b.dataset.sug; $('rn').focus(); });
  $('addRoom').onclick = async () => {
    const name = $('rn').value.trim(); if (!name) return toast('Enter the room name');
    const now = new Date();
    const r = { id: 'r' + uid(), visitId: x.id, visitTitle: x.title, visitShort: shortName(x.title), name, sec: [...(x.sec || [])], info: { incharge: '', walkedWith: '', weather: '' },
      a: {}, b: {}, baseline: '', sketch: '', issues: [], sig: {}, status: 'open', photoSeq: 0, created: Date.now(), started: stamp(now) };
    await put('rooms', r); startGPS(); go('room', { room: r.id, tab: 'details' });
  };
  if ($('visitPdf')) $('visitPdf').onclick = () => makeReport(rooms.map(r => r.id), `${slug(x.title)}_Visit_Report`);
  if ($('delVisit')) $('delVisit').onclick = () => confirmSheet('Delete this area and all its rooms and photos?', async () => {
    for (const r of rooms) await deleteRoom(r.id); await del('visits', x.id); go('home');
  });
}
function shortName(t) { return t.replace(/ laboratories.*| \(.*|, shop.*| and records.*/i, '').replace('College of ', 'C. ').slice(0, 40); }
function itemsFor(r) {
  const out = []; let n = 0;
  SHEET_A.forEach(([g, its], gi) => its.forEach(t => { n++; out.push({ key: 'ABCDE'[gi] + n, sheet: 'a', group: g, n, text: t }); }));
  let m = 0;
  Object.keys(SECTIONS).filter(k => r.sec.includes(k)).forEach(k => SHEET_B[k].forEach((t, i) => { m++; out.push({ key: k + (i + 1), sheet: 'b', group: SECTIONS[k], n: m, text: t }); }));
  return out;
}
function answered(r) { const it = itemsFor(r); return { total: it.length, done: it.filter(i => (r[i.sheet][i.key] || {}).v).length }; }

// ---------- room
const TABS = [['details', 'Details', 'M4 6h16M4 12h16M4 18h10'], ['check', 'Checklist', 'M5 12l4 4L19 7'], ['photos', 'Photos', 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z'],
  ['issues', 'Issues', 'M12 4l9 16H3zM12 10v4M12 17v.5'], ['sign', 'Sign & PDF', 'M4 19c4-1 5-6 8-6s2 4 5 4 3-3 3-3M4 21h16']];
async function renderRoom(v) {
  const r = await get('rooms', S.room); if (!r) return go('home');
  startGPS();
  header(r.name, r.visitTitle, () => go('visit', { visit: r.visitId }), gpsChip());
  clearChrome();
  const nav = document.createElement('nav'); nav.className = 'bot';
  nav.innerHTML = TABS.map(([k, l, d]) => `<button data-t="${k}" class="${S.tab === k ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>${l}</button>`).join('');
  document.body.appendChild(nav);
  nav.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.tab = b.dataset.t; renderRoom(v); window.scrollTo(0, 0); });
  if (r.status !== 'done') {
    const fab = document.createElement('button'); fab.className = 'fab'; fab.setAttribute('aria-label', 'Take photo');
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="4"/></svg>';
    fab.onclick = () => takePhoto(r.id); document.body.appendChild(fab);
  }
  const T = { details: tabDetails, check: tabCheck, photos: tabPhotos, issues: tabIssues, sign: tabSign }[S.tab];
  await T(v, r);
}
const save = r => { r.updated = Date.now(); return put('rooms', r); };
const locked = r => r.status === 'done';

async function tabDetails(v, r) {
  const x = await getVisit(r.visitId);
  v.innerHTML = `<div class="card">
    <div class="kv"><span>Visit</span><span>${esc(r.visitTitle)}</span><span>Head</span><span>${esc(x?.head || '—')}</span><span>Started</span><span>${esc(r.started)}</span></div>
    <label class="f" for="fName">Room / area name</label><input class="t" id="fName" value="${esc(r.name)}">
    <label class="f" for="fInc">Area in-charge present</label><input class="t" id="fInc" value="${esc(r.info.incharge)}" placeholder="Name of lab / shop in-charge">
    <label class="f" for="fWith">Walked with</label><input class="t" id="fWith" value="${esc(r.info.walkedWith)}">
    <label class="f" for="fWx">Weather</label><input class="t" id="fWx" value="${esc(r.info.weather)}" placeholder="Sunny, cloudy, rainy…">
    <label class="f">Checklist sections for this room (Sheet B)</label>
    <div class="chips" id="secs">${Object.entries(SECTIONS).map(([k, l]) => `<button class="chip ${r.sec.includes(k) ? 'on' : ''}" data-k="${k}">${esc(l.slice(3))}</button>`).join('')}</div>
    <label class="f" for="fBase">Baseline description: condition of the area today</label>
    <textarea class="t" id="fBase" placeholder="Floors, drains, soil, plants, storage, nearby water…">${esc(r.baseline)}</textarea>
    <label class="f" for="fSk">Layout notes (bins, storage, drains, photo positions)</label>
    <textarea class="t" id="fSk" style="min-height:70px">${esc(r.sketch)}</textarea></div>
    <button class="btn light block" id="delRoom">Delete this room</button>`;
  const bind = (id, fn) => $(id).addEventListener('change', async e => { fn(e.target.value); await save(r); });
  bind('fName', s => r.name = s.trim() || r.name); bind('fInc', s => r.info.incharge = s); bind('fWith', s => r.info.walkedWith = s);
  bind('fWx', s => r.info.weather = s); bind('fBase', s => r.baseline = s); bind('fSk', s => r.sketch = s);
  v.querySelectorAll('#secs .chip').forEach(c => c.onclick = async () => {
    if (locked(r)) return toast('Signed record – unlock it first in Sign & PDF');
    const k = c.dataset.k; r.sec = r.sec.includes(k) ? r.sec.filter(s => s !== k) : r.sec.concat(k); c.classList.toggle('on'); await save(r);
  });
  if (locked(r)) v.querySelectorAll('input,textarea').forEach(e => e.disabled = true);
  $('delRoom').onclick = () => confirmSheet(`Delete “${r.name}” with all its photos?`, async () => { await deleteRoom(r.id); go('visit', { visit: r.visitId }); });
}
async function deleteRoom(id) { for (const p of await byIndex('photos', 'room', id)) await del('photos', p.id); await del('rooms', id); }

async function tabCheck(v, r) {
  const items = itemsFor(r); let grp = '';
  v.innerHTML = `<div class="card" id="cl">${items.map(i => {
    const a = r[i.sheet][i.key] || {}, head = i.group !== grp ? `<h2 class="sec">${i.sheet === 'a' ? 'Sheet A · ' : 'Sheet B · '}${esc(i.group)}</h2>` : ''; grp = i.group;
    return `${head}<div class="item" data-k="${i.key}" data-s="${i.sheet}"><p><span class="n">${i.n}</span>${esc(i.text)}</p>
      <div class="seg">${['Y', 'N', 'NA'].map(o => `<button data-o="${o}" class="${a.v === o ? o : ''}">${o === 'Y' ? 'Yes' : o === 'N' ? 'No' : 'N/A'}</button>`).join('')}</div>
      <input class="t rm" placeholder="Remarks / photo no." value="${esc(a.r || '')}" ${a.r || a.v === 'N' || (a.v === 'Y' && YES_IS_BAD.has(i.key)) ? '' : 'hidden'}></div>`;
  }).join('')}</div><p class="muted">“Yes” on items that describe a problem (e.g., chemicals in the sink) is flagged automatically.</p>`;
  v.querySelectorAll('.item').forEach(el => {
    const k = el.dataset.k, s = el.dataset.s, rm = el.querySelector('.rm');
    el.querySelectorAll('[data-o]').forEach(b => b.onclick = async () => {
      if (locked(r)) return toast('Signed record – unlock it first in Sign & PDF');
      const o = b.dataset.o, cur = r[s][k] || {};
      cur.v = cur.v === o ? undefined : o; r[s][k] = cur;
      el.querySelectorAll('[data-o]').forEach(x => x.className = x.dataset.o === cur.v ? cur.v : '');
      const bad = cur.v === 'N' || (cur.v === 'Y' && YES_IS_BAD.has(k));
      if (bad) { rm.hidden = false; }
      await save(r);
      if (bad && !(r.issues || []).some(x => x.item === k)) {
        const it = itemsFor(r).find(x => x.key === k);
        sheet(`<h2 class="sec" style="margin-top:0">Log this as an issue?</h2><p>${esc(it.text)}</p>
          <label class="f" for="isT">What was found</label><textarea class="t" id="isT" style="min-height:70px"></textarea>
          <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Not now</button><button class="btn light grow" id="isPh">Issue + photo</button><button class="btn grow" id="isOk">Log issue</button></div>`, () => {
          const add = async ph => { const txt = $('isT').value.trim() || it.text; r.issues.push({ id: uid(), item: k, text: txt, action: '', follow: '', target: '' }); await save(r); closeSheet(); toast('Issue logged'); if (ph) takePhoto(r.id, k); };
          $('isOk').onclick = () => add(false); $('isPh').onclick = () => add(true);
        });
      }
    });
    rm.addEventListener('change', async () => { const cur = r[s][k] || {}; cur.r = rm.value; r[s][k] = cur; await save(r); });
  });
  if (locked(r)) v.querySelectorAll('input').forEach(e => e.disabled = true);
}

async function tabPhotos(v, r) {
  const ph = (await byIndex('photos', 'room', r.id)).sort((a, b) => a.no - b.no);
  v.innerHTML = `${ph.length ? `<div class="grid">${ph.map(p => `<button class="ph" data-p="${p.id}"><img src="${p.thumb}" alt="Photo P-${pad(p.no)}"><div><b>P-${pad(p.no)}</b> ${esc(p.caption || '')}<br><span class="muted">${esc(p.ts.slice(11, 16))} · ${p.lat != null ? '±' + Math.round(p.acc) + ' m' : 'no GPS'}</span></div></button>`).join('')}</div>`
    : '<div class="empty">No photos yet. Tap the green camera button.</div>'}
    <p class="muted">Each photo is stamped with its number, area, date, time and GPS, and the GPS is also written into the file (EXIF), so Google Photos and Maps can place it.</p>`;
  v.querySelectorAll('[data-p]').forEach(b => b.onclick = () => photoSheet(b.dataset.p, r));
}
let camCtx = null;
function takePhoto(roomId, item) { camCtx = { roomId, item }; freshFix(); const c = $('cam'); c.value = ''; c.click(); }
async function onCapture(file) {
  if (!file || !camCtx) return;
  const when = new Date(); const ctx = camCtx; camCtx = null;
  toast('Stamping photo…', 1500);
  const r = await get('rooms', ctx.roomId); const fix = await freshFix();
  r.photoSeq = (r.photoSeq || 0) + 1; const no = r.photoSeq; await save(r);
  const out = await stampPhoto(file, r, no, when, fix);
  const p = { id: 'p' + uid(), roomId: r.id, no, blob: out.blob, thumb: out.thumb, w: out.w, h: out.h, ts: stamp(when), lat: fix?.lat ?? null, lon: fix?.lon ?? null, acc: fix?.acc ?? null,
    caption: '', facing: '', finding: ctx.item ? 'Issue' : 'OK', item: ctx.item || '' };
  await put('photos', p);
  S.tab = 'photos'; await render(); photoSheet(p.id, r, true);
}
async function photoSheet(id, r, isNew) {
  const p = await get('photos', id); const url = URL.createObjectURL(p.blob);
  sheet(`<img class="big" src="${url}" alt="Photo P-${pad(p.no)}">
    <div class="row" style="margin-top:10px"><span class="pill">P-${pad(p.no)}</span><span class="muted">${esc(p.ts)}</span></div>
    <p class="muted" style="margin:6px 0 0">${esc(latTxt(p.lat, p.lon, p.acc))}${p.lat != null ? ` · <a href="https://maps.google.com/?q=${p.lat},${p.lon}" target="_blank" rel="noopener">map</a>` : ''}</p>
    <label class="f" for="pc">What the photo shows</label><input class="t" id="pc" value="${esc(p.caption)}">
    <label class="f" for="pf">Location / direction facing</label><input class="t" id="pf" value="${esc(p.facing)}" placeholder="e.g., north wall, sink area">
    <label class="f">Finding</label><div class="chips" id="pfd">${['OK', 'Issue'].map(o => `<button class="chip ${p.finding === o ? 'on' : ''}" data-o="${o}">${o}</button>`).join('')}</div>
    <div class="row" style="margin-top:16px">${locked(r) ? '' : '<button class="btn light" id="pdel">Delete</button>'}<button class="btn ghost grow" id="pshare">Share</button><button class="btn grow" id="pok">${isNew ? 'Save' : 'Done'}</button></div>`, () => {
    $('pfd').querySelectorAll('.chip').forEach(c => c.onclick = () => { $('pfd').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); p.finding = c.dataset.o; });
    $('pok').onclick = async () => { p.caption = $('pc').value.trim(); p.facing = $('pf').value.trim(); await put('photos', p); URL.revokeObjectURL(url); closeSheet(); render(); };
    $('pshare').onclick = () => shareOrDownload([new File([p.blob], photoName(r, p), { type: 'image/jpeg' })]);
    if ($('pdel')) $('pdel').onclick = () => confirmSheet(`Delete photo P-${pad(p.no)}? Its number will not be reused.`, async () => { await del('photos', p.id); render(); });
  });
  if (isNew) setTimeout(() => $('pc')?.focus(), 250);
}
const photoName = (r, p) => `${slug(r.name)}_${p.ts.slice(0, 10)}_P-${pad(p.no)}.jpg`;

async function tabIssues(v, r) {
  const items = itemsFor(r);
  v.innerHTML = `${(r.issues || []).map((s, i) => `<div class="card issue" data-i="${i}">
      <div class="row"><b class="grow">Issue ${i + 1}</b>${s.item ? `<span class="pill">Item ${esc(items.find(x => x.key === s.item)?.n ?? '')}</span>` : ''}</div>
      <label class="f">Issue found</label><textarea class="t" data-f="text" style="min-height:64px">${esc(s.text)}</textarea>
      <label class="f">Immediate action</label><input class="t" data-f="action" value="${esc(s.action)}">
      <label class="f">Follow-up (FORM 12 / 13 No.)</label><input class="t" data-f="follow" value="${esc(s.follow)}">
      <label class="f">Target date</label><input class="t" data-f="target" type="date" value="${esc(s.target)}">
      ${locked(r) ? '' : '<button class="btn light" style="margin-top:10px" data-del>Remove</button>'}</div>`).join('') || '<div class="empty">No issues logged. Answers that show a problem in the checklist ask to be logged here.</div>'}
    ${locked(r) ? '' : '<button class="btn block" id="addIs">+ Add issue</button>'}`;
  v.querySelectorAll('[data-i]').forEach(c => {
    const s = r.issues[+c.dataset.i];
    c.querySelectorAll('[data-f]').forEach(f => f.addEventListener('change', async () => { s[f.dataset.f] = f.value; await save(r); }));
    const d = c.querySelector('[data-del]'); if (d) d.onclick = () => confirmSheet('Remove this issue?', async () => { r.issues.splice(+c.dataset.i, 1); await save(r); render(); });
  });
  if ($('addIs')) $('addIs').onclick = async () => { r.issues.push({ id: uid(), item: '', text: '', action: '', follow: '', target: '' }); await save(r); render(); };
  if (locked(r)) v.querySelectorAll('input,textarea').forEach(e => e.disabled = true);
}

async function tabSign(v, r) {
  const a = answered(r), n = (await byIndex('photos', 'room', r.id)).length;
  v.innerHTML = `<div class="card"><div class="kv"><span>Checklist</span><span>${a.done}/${a.total} answered</span><span>Photos</span><span>${n}</span><span>Issues</span><span>${r.issues.length}</span></div></div>
    ${locked(r) ? `<div class="card"><span class="pill ok">Signed ${esc(r.signedAt || '')}</span><div class="row" style="margin-top:12px">
        <div class="grow"><p class="muted" style="margin:0">PCO</p><img src="${r.sig.pco}" alt="PCO signature" style="width:100%;max-height:90px;object-fit:contain"></div>
        <div class="grow"><p class="muted" style="margin:0">${esc(r.sig.incName || 'Area in-charge')}</p><img src="${r.sig.inc}" alt="In-charge signature" style="width:100%;max-height:90px;object-fit:contain"></div></div></div>
      <button class="btn block" id="pdf">Room report (PDF)</button>
      <button class="btn light block" style="margin-top:10px" id="unlock">Unlock to edit (clears signatures)</button>`
    : `<div class="card"><label class="f" style="margin-top:0">Walk-through by (PCO): ${esc(PCO_NAME)}</label><canvas class="sig" id="s1"></canvas>
      <div class="row" style="justify-content:flex-end"><button class="btn light" data-clr="s1" style="margin-top:6px;min-height:38px">Clear</button></div>
      <label class="f" for="incN">Area in-charge (printed name)</label><input class="t" id="incN" value="${esc(r.info.incharge)}">
      <canvas class="sig" id="s2" style="margin-top:8px"></canvas>
      <div class="row" style="justify-content:flex-end"><button class="btn light" data-clr="s2" style="margin-top:6px;min-height:38px">Clear</button></div></div>
      <button class="btn block" id="signOk">Sign and close this room</button>
      <button class="btn ghost block" style="margin-top:10px" id="pdf">Draft report (PDF)</button>`}`;
  $('pdf').onclick = () => makeReport([r.id], `${slug(r.name)}_${r.started.slice(0, 10)}_Baseline`);
  if (locked(r)) {
    $('unlock').onclick = () => confirmSheet('Unlock this room? Both signatures will be cleared and must be signed again.', async () => { r.status = 'open'; r.sig = {}; r.signedAt = ''; await save(r); render(); });
    return;
  }
  const p1 = pad_(($('s1'))), p2 = pad_($('s2'));
  v.querySelectorAll('[data-clr]').forEach(b => b.onclick = () => (b.dataset.clr === 's1' ? p1 : p2).clear());
  $('signOk').onclick = async () => {
    if (p1.empty() || p2.empty()) return toast('Both signatures are needed');
    const name = $('incN').value.trim(); if (!name) return toast('Enter the in-charge name');
    r.sig = { pco: p1.data(), inc: p2.data(), incName: name }; r.info.incharge = name; r.status = 'done'; r.signedAt = stamp(new Date());
    await save(r); toast('Signed. Room closed.'); render();
  };
}
function pad_(cv) {
  const dpr = Math.max(1, window.devicePixelRatio || 1), rc = cv.getBoundingClientRect();
  cv.width = rc.width * dpr; cv.height = rc.height * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#0a1f3a';
  let drawing = false, used = false, last = null;
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = e => { drawing = true; used = true; last = pt(e); cv.setPointerCapture(e.pointerId); g.beginPath(); g.arc(last[0], last[1], 1.1, 0, 7); g.fillStyle = g.strokeStyle; g.fill(); };
  cv.onpointermove = e => { if (!drawing) return; const p = pt(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; };
  cv.onpointerup = cv.onpointercancel = () => drawing = false;
  return { clear: () => { g.clearRect(0, 0, cv.width, cv.height); used = false; }, empty: () => !used, data: () => cv.toDataURL('image/png') };
}

// ---------- data screen (export / backup / restore)
async function renderData(v) {
  clearChrome(); header('Data and backup', 'Everything is stored on this phone', () => go('home'));
  const rooms = await all('rooms'), photos = await all('photos');
  const bytes = photos.reduce((s, p) => s + (p.blob?.size || 0), 0);
  let est = ''; try { const e = await navigator.storage?.estimate?.(); if (e) est = ` · ${(e.usage / 1048576).toFixed(0)} MB used of ${(e.quota / 1073741824).toFixed(1)} GB available`; } catch { }
  v.innerHTML = `<div class="card"><div class="kv"><span>Rooms</span><span>${rooms.length}</span><span>Photos</span><span>${photos.length} (${(bytes / 1048576).toFixed(1)} MB)</span></div><p class="muted">${esc(est.slice(3))}</p></div>
    <button class="btn block" id="sum">Summary report of all visits (PDF)</button>
    <button class="btn block" style="margin-top:10px" id="all">Full report: every room with photos (PDF)</button>
    <h2 class="sec">Backup</h2>
    <p class="muted">Back up at the end of each walk-through day. The ZIP holds all photos (with GPS in the files), the data, and can be restored on this or another phone.</p>
    <button class="btn ghost block" id="bk">Back up everything (ZIP)</button>
    <button class="btn light block" style="margin-top:10px" id="rs">Restore from a backup ZIP</button>
    <h2 class="sec">Keep data safe</h2>
    <p class="muted">Do not clear Chrome’s site data for this app. Install it from Chrome’s menu (<b>Add to Home screen</b>) so Android keeps its storage.</p>`;
  $('sum').onclick = () => makeSummary();
  $('all').onclick = async () => makeReport((await all('rooms')).sort((a, b) => a.created - b.created).map(r => r.id), 'LIMPYO_Walk_Full_Report');
  $('bk').onclick = backup;
  $('rs').onclick = () => { const f = $('restoreFile'); f.value = ''; f.click(); };
}

// ------------------------------------------------------------------ sheets / dialogs
function sheet(html, init) {
  closeSheet(); const s = document.createElement('div'); s.className = 'sheet'; s.id = 'sheet';
  s.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`;
  s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-close]')) closeSheet(); });
  document.body.appendChild(s); init && init(s);
}
function closeSheet() { $('sheet')?.remove(); }
function confirmSheet(msg, yes) {
  sheet(`<p style="font-size:17px;margin-top:0">${esc(msg)}</p><div class="row"><button class="btn ghost grow" data-close>Cancel</button><button class="btn red grow" id="cyes">Yes</button></div>`,
    () => $('cyes').onclick = async () => { closeSheet(); await yes(); });
}

// ------------------------------------------------------------------ share / download
async function shareOrDownload(files) {
  try { if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, title: files[0].name }); return; } }
  catch (e) { if (e.name === 'AbortError') return; }
  for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
}
function saveFile(blob, name) {
  sheet(`<h2 class="sec" style="margin-top:0">${esc(name)}</h2><p class="muted">${(blob.size / 1048576).toFixed(2)} MB</p>
    <div class="row"><button class="btn ghost grow" id="fdl">Download</button><button class="btn grow" id="fsh">Share…</button></div>
    <button class="btn light block" style="margin-top:10px" data-close>Close</button>`, () => {
    const f = new File([blob], name, { type: blob.type });
    $('fdl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
    $('fsh').onclick = () => shareOrDownload([f]);
  });
}

// ------------------------------------------------------------------ ZIP (store method) writer / reader
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
async function makeZip(entries) { // [{name, data:Uint8Array|Blob|string}]
  const parts = [], central = []; let off = 0; const d = new Date();
  const dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)), dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate());
  for (const e of entries) {
    const data = typeof e.data === 'string' ? new TextEncoder().encode(e.data) : e.data instanceof Blob ? new Uint8Array(await e.data.arrayBuffer()) : e.data;
    const nm = new TextEncoder().encode(e.name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nm, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dt, true); c.setUint16(14, dd, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + data.length;
  }
  const cs = central.reduce((s, p) => s + p.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
async function readZip(blob) {
  const b = new Uint8Array(await blob.arrayBuffer()), v = new DataView(b.buffer); let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Not a ZIP file');
  const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = {};
  for (let i = 0; i < n; i++) {
    const meth = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    if (meth !== 0) throw new Error('This ZIP was changed by another program; restore the original backup file');
    const ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true); out[name] = b.subarray(ds, ds + size); p += 46 + nl + xl + cl;
  }
  return out;
}
async function backup() {
  toast('Preparing backup…');
  const rooms = await all('rooms'), photos = await all('photos'), visits = await all('visits');
  const files = [{ name: 'data.json', data: JSON.stringify({ app: 'LIMPYO Walk', version: 1, exported: stamp(new Date()), visits, rooms,
    photos: photos.map(({ blob, ...p }) => ({ ...p, file: `photos/${p.id}.jpg` })) }, null, 1) }];
  const names = {};
  for (const p of photos) {
    files.push({ name: `photos/${p.id}.jpg`, data: p.blob });
    const r = rooms.find(x => x.id === p.roomId); if (r) names[p.id] = photoName(r, p);
  }
  files.push({ name: 'photo_names.csv', data: 'file,name,timestamp,latitude,longitude,accuracy_m,caption\n' + photos.map(p => [p.id + '.jpg', names[p.id] || '', p.ts, p.lat ?? '', p.lon ?? '', p.acc != null ? Math.round(p.acc) : '', `"${(p.caption || '').replace(/"/g, '""')}"`].join(',')).join('\n') });
  saveFile(await makeZip(files), `LIMPYO_Walk_Backup_${stamp(new Date()).replace(/[: ]/g, '-').slice(0, 16)}.zip`);
}
async function restore(file) {
  try {
    const z = await readZip(file); if (!z['data.json']) throw new Error('data.json missing');
    const d = JSON.parse(new TextDecoder().decode(z['data.json']));
    confirmSheet(`Restore ${d.rooms.length} rooms and ${d.photos.length} photos from ${d.exported}? Records with the same ID on this phone are replaced; others are kept.`, async () => {
      for (const x of d.visits || []) await put('visits', x);
      for (const r of d.rooms) await put('rooms', r);
      for (const p of d.photos) { const data = z[p.file]; if (!data) continue; const { file: _f, ...rest } = p; await put('photos', { ...rest, blob: new Blob([data], { type: 'image/jpeg' }) }); }
      toast('Backup restored'); go('home');
    });
  } catch (e) { toast('Restore failed: ' + e.message, 4000); }
}

// ------------------------------------------------------------------ PDF reports (pdf-lib)
let LH = null;
async function letterhead() { if (LH) return LH; try { LH = new Uint8Array(await (await fetch('letterhead.jpg')).arrayBuffer()); } catch { LH = false; } return LH; }
const WIN = new Set([...'•–—‘’“”…€°±ñÑáéíóúÁÉÍÓÚüÜ']);
const clean = s => String(s ?? '').replace(/[\u2212]/g, '-').replace(/\r/g, '').split('').map(c => (c.charCodeAt(0) < 256 && c.charCodeAt(0) >= 32) || c === '\n' || WIN.has(c) ? c : '?').join('');
async function pdfDoc() {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.create(); doc.setTitle('LIMPYO Walk Report'); doc.setAuthor('CTU Tuburan Pollution Control Office'); doc.setCreator('LIMPYO Walk');
  const F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold), FI = await doc.embedFont(StandardFonts.HelveticaOblique);
  const lhBytes = await letterhead(); const lh = lhBytes ? await doc.embedJpg(lhBytes) : null;
  const G = rgb(0.043, 0.365, 0.294), TINT = rgb(0.91, 0.953, 0.933), INK = rgb(0.08, 0.14, 0.13), MUTE = rgb(0.36, 0.43, 0.41), LINE = rgb(0.62, 0.72, 0.68), RED = rgb(0.7, 0.14, 0.1), WHITE = rgb(1, 1, 1);
  const M = 40, PW = 595.28, PH = 841.89, CW = PW - 2 * M, made = stamp(new Date());
  const P = { doc, F, FB, FI, G, TINT, INK, MUTE, LINE, RED, WHITE, M, PW, PH, CW, page: null, y: 0, n: 0 };
  P.newPage = () => {
    P.page = doc.addPage([PW, PH]); P.n++;
    let y = PH - 28;
    if (lh) { const h = CW * lh.height / lh.width; P.page.drawImage(lh, { x: M, y: y - h, width: CW, height: h }); y -= h + 4; }
    P.page.drawText('POLLUTION CONTROL OFFICE', { x: PW / 2 - FB.widthOfTextAtSize('POLLUTION CONTROL OFFICE', 11) / 2, y: y - 12, size: 11, font: FB, color: INK });
    P.page.drawLine({ start: { x: M, y: y - 18 }, end: { x: PW - M, y: y - 18 }, thickness: 1, color: INK });
    P.y = y - 34;
    P.page.drawText(clean(`LIMPYO Walk · baseline walk-through record · generated ${made} · page ${P.n}`), { x: M, y: 22, size: 7.5, font: FI, color: MUTE });
  };
  P.need = h => { if (P.y - h < 40) P.newPage(); };
  P.wrap = (t, font, size, w) => {
    const out = []; for (const para of clean(t).split('\n')) {
      let line = ''; for (const word of para.split(/\s+/)) {
        const test = line ? line + ' ' + word : word;
        if (font.widthOfTextAtSize(test, size) <= w) line = test;
        else { if (line) out.push(line); let wd = word; while (font.widthOfTextAtSize(wd, size) > w && wd.length > 1) { let k = wd.length; while (k > 1 && font.widthOfTextAtSize(wd.slice(0, k), size) > w) k--; out.push(wd.slice(0, k)); wd = wd.slice(k); } line = wd; }
      } out.push(line);
    } return out;
  };
  P.text = (t, { size = 10, font = F, color = INK, gap = 4, center = false, x = M, w = CW } = {}) => {
    for (const l of P.wrap(t, font, size, w)) { P.need(size + 3); const lx = center ? PW / 2 - font.widthOfTextAtSize(l, size) / 2 : x; P.page.drawText(l, { x: lx, y: P.y - size, size, font, color }); P.y -= size + 3; }
    P.y -= gap;
  };
  P.table = (widths, rows, { head = true, size = 8.5, fills = [] } = {}) => {
    const scale = CW / widths.reduce((a, b) => a + b, 0), W = widths.map(w => w * scale);
    const drawRow = (cells, isHead, fill) => {
      const lines = cells.map((c, i) => P.wrap(c ?? '', isHead || (c && c.bold) ? FB : F, size, W[i] - 8));
      const h = Math.max(...lines.map(l => l.length)) * (size + 2.5) + 7;
      if (P.y - h < 40) { P.newPage(); if (!isHead && head) drawRow(rows[0], true); }
      let x = M;
      cells.forEach((c, i) => {
        const f = isHead ? G : fill; if (f) P.page.drawRectangle({ x, y: P.y - h, width: W[i], height: h, color: f });
        P.page.drawRectangle({ x, y: P.y - h, width: W[i], height: h, borderColor: LINE, borderWidth: 0.6 });
        lines[i].forEach((l, k) => P.page.drawText(l, { x: x + 4, y: P.y - 4 - size - k * (size + 2.5) + 1, size, font: isHead ? FB : F, color: isHead ? WHITE : (c && c.red ? RED : INK) }));
        x += W[i];
      });
      P.y -= h;
    };
    rows.forEach((r, i) => drawRow(r.map(c => (c && typeof c === 'object') ? c.t : c).map((t, j) => Object.assign(new String(t ?? ''), typeof r[j] === 'object' && r[j] ? r[j] : {})), head && i === 0, fills[i]));
    P.y -= 8;
  };
  P.title = (t, sub) => { P.need(50); P.text(t, { size: 13, font: FB, center: true, gap: 0 }); if (sub) P.text(sub, { size: 8.5, font: F, color: MUTE, center: true, gap: 6 }); };
  P.h = t => { P.need(70); P.page.drawRectangle({ x: M, y: P.y - 16, width: CW, height: 16, color: G }); P.page.drawText(clean(t), { x: M + 5, y: P.y - 11.5, size: 9, font: FB, color: WHITE }); P.y -= 20; };
  return P;
}
const ans = v => v === 'Y' ? 'Yes' : v === 'N' ? 'No' : v === 'NA' ? 'N/A' : '—';
async function roomSection(P, r, first) {
  const x = await getVisit(r.visitId), photos = (await byIndex('photos', 'room', r.id)).sort((a, b) => a.no - b.no);
  if (!first) P.newPage();
  P.title('BASELINE SITE CONDITION RECORD', 'Baseline walk-through (Sheets A, B and C) · LIMPYO Policy Framework · DAO 2014-02');
  P.table([1.2, 2, 1.1, 1.7], [
    [{ t: 'Visit / area', bold: true }, x?.title || r.visitTitle, { t: 'Room', bold: true }, r.name],
    [{ t: 'Head', bold: true }, x?.head || '', { t: 'In-charge present', bold: true }, r.info.incharge],
    [{ t: 'Started', bold: true }, r.started, { t: 'Signed', bold: true }, r.signedAt || 'Not yet signed (draft)'],
    [{ t: 'Walked with', bold: true }, r.info.walkedWith, { t: 'Weather', bold: true }, r.info.weather],
    [{ t: 'Sections', bold: true }, r.sec.length ? r.sec.map(k => SECTIONS[k].slice(3)).join(', ') : 'General checklist only', { t: 'Photos', bold: true }, String(photos.length)]
  ], { head: false, fills: [P.TINT, null, P.TINT, null, P.TINT] });
  const items = itemsFor(r);
  for (const sh of ['a', 'b']) {
    const its = items.filter(i => i.sheet === sh); if (!its.length) continue;
    P.h(sh === 'a' ? 'SHEET A · GENERAL CONDITION' : 'SHEET B · AREA-SPECIFIC CHECKLIST');
    const rows = [['No.', 'Item', 'Answer', 'Remarks / photo no.']]; let g = ''; const fills = [null];
    its.forEach(i => {
      if (i.group !== g) { rows.push(['', { t: i.group, bold: true }, '', '']); fills.push(P.TINT); g = i.group; }
      const a = r[sh][i.key] || {}, bad = a.v === 'N' || (a.v === 'Y' && YES_IS_BAD.has(i.key));
      rows.push([String(i.n), i.text, { t: ans(a.v), bold: true, red: bad }, a.r || '']); fills.push(null);
    });
    P.table([0.45, 4.4, 0.8, 2.2], rows, { fills });
  }
  P.h('BASELINE DESCRIPTION: CONDITION OF THE AREA TODAY'); P.text(r.baseline || '(none recorded)', { size: 9.5, gap: 6 });
  if (r.sketch) { P.h('LAYOUT NOTES'); P.text(r.sketch, { size: 9.5, gap: 6 }); }
  P.h('ISSUES FOUND DURING THE WALK-THROUGH');
  if (r.issues.length) P.table([0.4, 3, 2, 1.6, 1], [['No.', 'Issue found', 'Immediate action', 'Follow-up (FORM 12 / 13)', 'Target date']].concat(r.issues.map((s, i) => [String(i + 1), s.text, s.action, s.follow, s.target])));
  else P.text('No issues recorded.', { size: 9.5, gap: 6 });
  // signatures
  P.need(110); P.y -= 6;
  const half = P.CW / 2, sy = P.y;
  for (const [i, lbl, img, name, pos] of [[0, 'Walk-through by:', r.sig.pco, PCO_NAME, 'Pollution Control Officer'], [1, 'Area in-charge:', r.sig.inc, r.sig.incName || r.info.incharge || '', 'Signature over printed name']]) {
    const x0 = P.M + i * half;
    P.page.drawText(lbl, { x: x0, y: sy - 10, size: 9.5, font: P.F, color: P.INK });
    if (img) { const im = await P.doc.embedPng(img); const h = 46, w = Math.min(half - 30, h * im.width / im.height); P.page.drawImage(im, { x: x0 + 10, y: sy - 66, width: w, height: h }); }
    P.page.drawLine({ start: { x: x0, y: sy - 70 }, end: { x: x0 + half - 30, y: sy - 70 }, thickness: 0.8, color: P.INK });
    P.page.drawText(clean(name), { x: x0, y: sy - 82, size: 9, font: P.FB, color: P.INK });
    P.page.drawText(pos + (r.signedAt ? ` · ${r.signedAt}` : ''), { x: x0, y: sy - 93, size: 8, font: P.F, color: P.MUTE });
  }
  P.y = sy - 104;
  // photo log + photos
  if (photos.length) {
    P.newPage(); P.title('SHEET C · PHOTO AND EVIDENCE LOG', `${r.name} · ${r.visitTitle}`);
    P.table([0.7, 1.35, 2.2, 2.6, 1.6, 0.8], [['Photo', 'Date / time', 'What the photo shows', 'GPS (lat, long, accuracy)', 'Location / facing', 'Finding']].concat(
      photos.map(p => [`P-${pad(p.no)}`, p.ts, p.caption, latTxt(p.lat, p.lon, p.acc), p.facing, { t: p.finding, red: p.finding === 'Issue', bold: p.finding === 'Issue' }])), { size: 8 });
    const cols = 2, gap = 12, bw = (P.CW - gap) / cols, bh = 200;
    let col = 0;
    for (const p of photos) {
      if (col === 0) P.need(bh + 34);
      const im = await P.doc.embedJpg(new Uint8Array(await p.blob.arrayBuffer()));
      const k = Math.min(bw / im.width, bh / im.height), w = im.width * k, h = im.height * k, x0 = P.M + col * (bw + gap);
      P.page.drawRectangle({ x: x0, y: P.y - bh, width: bw, height: bh, color: P.TINT });
      P.page.drawImage(im, { x: x0 + (bw - w) / 2, y: P.y - bh + (bh - h) / 2, width: w, height: h });
      const cap = P.wrap(`P-${pad(p.no)}  ${p.caption || ''}`, P.FB, 8.5, bw)[0] || '';
      P.page.drawText(cap, { x: x0, y: P.y - bh - 11, size: 8.5, font: P.FB, color: P.INK });
      P.page.drawText(clean(`${p.ts} · ${latTxt(p.lat, p.lon, p.acc)}`).slice(0, 90), { x: x0, y: P.y - bh - 22, size: 7.5, font: P.F, color: P.MUTE });
      col++; if (col === cols) { col = 0; P.y -= bh + 32; }
    }
    if (col) P.y -= bh + 32;
  }
}
async function makeReport(ids, name) {
  if (!window.PDFLib) return toast('PDF engine not loaded – open the app once with internet');
  sheet('<p style="margin:0">Building the PDF report…</p><p class="muted" id="prog"></p>');
  try {
    const P = await pdfDoc(); P.newPage(); let i = 0;
    for (const id of ids) { const r = await get('rooms', id); if (!r) continue; if ($('prog')) $('prog').textContent = `${++i} of ${ids.length}: ${r.name}`; await roomSection(P, r, i === 1); }
    const bytes = await P.doc.save(); closeSheet(); saveFile(new Blob([bytes], { type: 'application/pdf' }), name + '.pdf');
  } catch (e) { console.error(e); closeSheet(); toast('PDF failed: ' + e.message, 5000); }
}
async function makeSummary() {
  if (!window.PDFLib) return toast('PDF engine not loaded');
  const P = await pdfDoc(); P.newPage();
  P.title('PRELIMINARY INSPECTION AND WALK-THROUGH: SUMMARY OF FINDINGS', 'Memo PCO-2026-003 · January 6, 7, 11 and 12, 2027');
  const visits = await allVisits(), rooms = await all('rooms'), photos = await all('photos');
  const rows = [['Visit / area', 'Rooms', 'Signed', 'Photos', 'Issues']];
  for (const v of visits) {
    const rs = rooms.filter(r => r.visitId === v.id);
    rows.push([`${v.title}${v.date ? ` (${v.date})` : ''}`, String(rs.length), String(rs.filter(r => r.status === 'done').length), String(photos.filter(p => rs.some(r => r.id === p.roomId)).length), { t: String(rs.reduce((n, r) => n + r.issues.length, 0)), bold: true }]);
  }
  P.table([4.4, 0.8, 0.8, 0.8, 0.8], rows);
  P.h('ALL ISSUES FOUND');
  const ir = [['Area / room', 'Issue found', 'Immediate action', 'Follow-up', 'Target']];
  for (const r of rooms.sort((a, b) => a.created - b.created)) for (const s of r.issues) ir.push([`${shortName(r.visitTitle)} – ${r.name}`, s.text, s.action, s.follow, s.target]);
  if (ir.length > 1) P.table([2, 3, 2, 1.3, 1], ir); else P.text('No issues recorded yet.', { size: 9.5 });
  const bytes = await P.doc.save(); saveFile(new Blob([bytes], { type: 'application/pdf' }), 'LIMPYO_Walk_Summary.pdf');
}

// ------------------------------------------------------------------ boot
$('cam').addEventListener('change', e => onCapture(e.target.files[0]));
$('restoreFile').addEventListener('change', e => e.target.files[0] && restore(e.target.files[0]));
(async () => {
  try { DB = await openDB(); } catch (e) { $('view').innerHTML = `<div class="card">This browser blocked storage, so the app cannot save records. Open it in Chrome (not a private tab). ${esc(e.message)}</div>`; return; }
  try { await navigator.storage?.persist?.(); } catch { }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  go('home');
})();
}
