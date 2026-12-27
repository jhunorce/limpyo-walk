/* LIMPYO Walk v2 – baseline environmental inspection app (CTU Tuburan Pollution Control Office).
   All data stays on this phone (IndexedDB) until exported. No server. */
'use strict';
{
// ------------------------------------------------------------------ reference data
const MEDIA = { sw: 'Solid waste (RA 9003)', hw: 'Chemicals and hazardous waste (RA 6969)', wq: 'Water and wastewater (RA 9275)', air: 'Air and noise (RA 8749)', saf: 'Safety and emergency readiness' };
const SECTIONS = {
  lab: '1. Laboratory / Shop', clinic: '2. Clinic', canteen: '3. Canteen / Food Stalls', hometel: '4. Hometel',
  septic: '5. Septic Tanks and Drainage Outfalls', genset: '6. Generator Set', waste: '7. Waste Areas and Grounds'
};
// [text, media, legal basis]
const SHEET_A = [
  ['A. Waste', [
    ['Segregated bins present and labeled (biodegradable, recyclable, residual, special)', 'sw', 'RA 9003 Sec. 21; LIMPYO'],
    ['No mixed, overflowing, burned, or buried waste', 'sw', 'RA 9003 Sec. 48'],
    ['Special or hazardous waste seen (batteries, lamps, e-waste, chemicals, sharps, used oil)', 'hw', 'RA 6969; DAO 2013-22']]],
  ['B. Chemicals and Materials', [
    ['Chemicals, fuels, paints, or cleaning agents stored here', 'hw', 'RA 6969; DAO 2013-22'],
    ['Containers labeled and closed; no leaks or stains on floor', 'hw', 'DAO 2013-22'],
    ['Safety Data Sheets available', 'hw', 'RA 6969; RA 11058']]],
  ['C. Water and Drainage', [
    ['Floor drains, sinks, or canals present; where they discharge is known', 'wq', 'RA 9275; DAO 2016-08'],
    ['No oil, chemical, grease, or slurry in drains or canals', 'wq', 'RA 9275 Sec. 27'],
    ['Water leaks, standing water, or foul odor', 'wq', 'RA 9275; PD 856']]],
  ['D. Air, Noise, and Surroundings', [
    ['Smoke, fumes, dust, or strong odor', 'air', 'RA 8749; DAO 2000-81'],
    ['Noise source (generator, machines, pumps)', 'air', 'NPCC MC 002 (1980)'],
    ['Trees, plants, or soil showing damage or staining', 'hw', 'RA 6969; LIMPYO baseline']]],
  ['E. Safety and Emergency', [
    ['Spill kit, fire extinguisher, and PPE available', 'saf', 'RA 11058; DAO 2013-22'],
    ['Walkways and exits unobstructed', 'saf', 'RA 11058; RA 9514']]]
];
const SHEET_B = {
  lab: [['Chemical inventory matches the shelves (cross-check FORM 22 / FORM 8)', 'hw', 'RA 6969; DAO 2005-27'],
    ['Incompatible chemicals separated; flammables in a cabinet', 'hw', 'DAO 2013-22'],
    ['Expired, unlabeled, or unknown chemicals present (list in remarks)', 'hw', 'DAO 2013-22'],
    ['Waste chemicals or used oil collected in labeled containers', 'hw', 'DAO 2013-22'],
    ['Sink or drain used for chemical disposal', 'wq', 'RA 9275 Sec. 27; DAO 2013-22'],
    ['Mercury items (thermometers, lamps) or asbestos materials present', 'hw', 'CCO: DAO 2019-20; DAO 2000-02']],
  clinic: [['Health-care waste segregated (yellow / black / sharps)', 'hw', 'DENR-DOH JAO 2005-02; DAO 2013-22 (M501)'],
    ['Sharps in puncture-proof containers; storage closed and secured', 'hw', 'DENR-DOH JAO 2005-02'],
    ['Expired medicines kept apart for proper disposal', 'hw', 'DAO 2013-22 (M503)']],
  canteen: [['Grease trap installed and cleaned; no grease in canals', 'wq', 'RA 9275; PD 856'],
    ['Used cooking oil stored for collection, not poured out', 'hw', 'DAO 2013-22 (I102); RA 9275'],
    ['Food waste set aside for composting', 'sw', 'RA 9003 Sec. 43']],
  hometel: [['Kitchen grease trap and laundry wastewater outlet checked', 'wq', 'RA 9275; PD 856'],
    ['Room bins segregated; housekeeping chemicals labeled', 'sw', 'RA 9003 Sec. 21; RA 6969']],
  septic: [['Location of each septic tank and outfall known (mark on sketch)', 'wq', 'RA 9275; PD 856'],
    ['Septic tank cover intact; no overflow or seepage', 'wq', 'RA 9275; PD 856'],
    ['Last desludging date known (write in remarks)', 'wq', 'RA 9275 Sec. 7; PD 856'],
    ['Discharge point reaches a canal, creek, or the sea (describe in remarks)', 'wq', 'RA 9275; DAO 2016-08']],
  genset: [['Rated capacity (kVA) and fuel type recorded', 'air', 'RA 8749; DAO 2000-81'],
    ['Fuel and used oil stored on a bund or tray; no stains on soil', 'hw', 'DAO 2013-22; RA 9275'],
    ['Exhaust smoke visible during operation; running hours logged', 'air', 'RA 8749; DAO 2000-81']],
  waste: [['Temporary waste holding area roofed, fenced, and on a hard floor', 'sw', 'RA 9003 Sec. 32; DAO 2013-22'],
    ['Signs of open burning or buried waste on campus', 'sw', 'RA 9003 Sec. 48; RA 8749 Sec. 20'],
    ['Old equipment, e-waste, or condemned items piled outdoors', 'hw', 'DAO 2013-22 (M506)']]
};
// Items where "Yes" is the problem.
const YES_IS_BAD = new Set(['A3', 'C9', 'D10', 'D11', 'D12', 'lab3', 'lab5', 'lab6', 'waste2', 'waste3', 'genset3']);
const HWLIST = [["Hydrochloric acid (muriatic acid)", "B202", "", ""], ["Sulfuric acid (incl. battery acid)", "B201", "", ""], ["Nitric acid", "B203", "", ""], ["Phosphoric acid", "B204", "", ""], ["Hydrofluoric acid", "B205", "", ""], ["Acetic acid, glacial", "B208", "", ""], ["Other acids (citric, oxalic, etc.)", "B299", "", ""], ["Sodium hydroxide (caustic soda, lye)", "C301", "", ""], ["Potassium hydroxide", "C302", "", ""], ["Ammonium hydroxide (ammonia solution)", "C304", "", ""], ["Lime (quicklime, hydrated lime)", "C305", "", ""], ["Alkaline cleaners and degreasers (water-based)", "C303", "", ""], ["Ethanol / denatured alcohol", "G704", "", ""], ["Methanol", "G704", "", ""], ["Isopropyl alcohol", "G704", "", ""], ["Acetone", "G704", "", ""], ["Hexane", "G704", "", ""], ["Toluene", "G704", "", ""], ["Xylene", "G704", "", ""], ["Benzene", "G704", "PCL", ""], ["Chloroform", "G703", "PCL", ""], ["Carbon tetrachloride", "L403", "PCL", "ODS"], ["Trichloroethylene / other chlorinated solvents", "G703", "", ""], ["Paint thinner / lacquer thinner", "G704", "", ""], ["Kerosene", "G704", "", ""], ["Gasoline", "G704", "", ""], ["Diesel fuel", "I101", "", ""], ["Hydrogen peroxide (above 8%)", "E501", "", ""], ["Potassium permanganate", "E501", "", ""], ["Hypochlorites (bleach, calcium hypochlorite)", "E501", "", ""], ["Nitrates (ammonium, potassium, sodium nitrate)", "E501", "", ""], ["Reactive metals (sodium, potassium, calcium metal)", "E599", "", ""], ["Picric acid and other unstable chemicals", "E503", "", ""], ["Silver nitrate and other silver salts", "D499", "", ""], ["Copper sulfate and other copper salts", "D499", "", ""], ["Potassium dichromate / chromium (VI) compounds", "D405", "PCL", ""], ["Lead compounds (lead nitrate, lead acetate, litharge)", "D406", "", "Lead"], ["Cadmium compounds", "D404", "PCL", ""], ["Arsenic compounds", "D402", "PCL", ""], ["Barium compounds (barium chloride, nitrate)", "D403", "", ""], ["Mercury, mercury compounds and devices (thermometers, manometers, barometers)", "D407", "", "Mercury"], ["Cyanide compounds (sodium / potassium cyanide)", "A101", "", "Cyanide"], ["Formaldehyde / formalin", "L401", "PCL", ""], ["Phenol", "L401", "", ""], ["Indicators, stains and dyes (phenolphthalein, crystal violet, methylene blue)", "F699", "", ""], ["Sodium hexametaphosphate (dispersing agent)", "D499", "", ""], ["Used engine, gear, transmission and hydraulic oil", "I101", "", ""], ["Grease", "I101", "", ""], ["Oil-soaked rags, oil filters and absorbents", "I104", "", ""], ["Brake fluid", "G704", "", ""], ["Engine coolant / antifreeze (ethylene glycol)", "L401", "", ""], ["Used cooking oil", "I102", "", ""], ["Grease-trap waste", "H802", "", ""], ["Transformer oil, old capacitors and ballasts (possible PCB)", "L404", "", "PCB"], ["Solvent-based paint, enamel, primer, spray paint", "F601", "", ""], ["Water-based (latex) paint", "F699", "", ""], ["Epoxy and polyester resins and hardeners", "F604", "", ""], ["Contact cement, rubber cement and solvent adhesives", "F604", "", ""], ["Textile dyes, fabric paints and bleaching agents", "F699", "", ""], ["Printer ink and toner cartridges", "F603", "", ""], ["Asphalt / bitumen and emulsions", "F699", "", ""], ["Wood preservatives and treated-wood chemicals", "M504", "", ""], ["Asbestos-containing materials (old gaskets, board, insulation)", "M502", "", "Asbestos"], ["Insecticides", "M504", "", ""], ["Herbicides (e.g., glyphosate, paraquat)", "M504", "", ""], ["Fungicides", "M504", "", ""], ["Rodenticides", "M504", "", ""], ["Veterinary drugs and vaccines (expired)", "M503", "", ""], ["Disinfectants (quaternary ammonium, iodine, phenolic)", "C399", "", ""], ["Inorganic fertilizers (urea, complete, ammonium sulfate)", "", "", ""], ["Compressed gases (oxygen, acetylene, LPG, CO₂, nitrogen)", "", "", ""], ["Refrigerants (R-22, R-134a, R-410A)", "L403", "", "ODS"], ["Lead-acid batteries", "D406", "", "Lead"], ["Dry cells and rechargeable batteries (Ni-Cd, Li-ion)", "D404 / M507", "", ""], ["Fluorescent and other mercury-containing lamps", "D407", "", "Mercury"], ["Solder, solder dross and flux", "D406", "", "Lead"], ["PCB-etching chemicals (ferric chloride)", "D499", "", ""], ["E-waste (circuit boards, monitors, computers)", "M506", "", ""], ["Empty chemical containers (not decontaminated)", "J201", "", ""], ["Sharps and infectious / pathological health-care waste", "M501", "", ""], ["Expired medicines and pharmaceuticals", "M503", "", ""]];
const CLASS = ['Observation', 'Minor', 'Major', 'Critical'];
const LAWS = [
  ['PD 1586', 'Philippine Environmental Impact Statement System'],
  ['RA 9003', 'Ecological Solid Waste Management Act of 2000'],
  ['RA 6969', 'Toxic Substances and Hazardous and Nuclear Wastes Control Act of 1990; DAO 2013-22 (hazardous waste management); DAO 2005-27 (Priority Chemical List) and the Chemical Control Orders'],
  ['RA 9275', 'Philippine Clean Water Act of 2004; DAO 2016-08 and DAO 2021-19 (water quality guidelines and effluent standards)'],
  ['RA 8749', 'Philippine Clean Air Act of 1999; DAO 2000-81 (implementing rules)'],
  ['DAO 2014-02', 'Revised guidelines for Pollution Control Officer accreditation (duties of the PCO)'],
  ['LIMPYO', 'CTU Tuburan LIMPYO Policy Framework; Memo PCO-2026-003']
];

// Schedule from Memo PCO-2026-003
const VISITS = [
  { id: 'v01', date: '2027-01-06', time: '8:00 – 9:00 AM', title: 'Administration Office and records / supply storage', head: 'Mrs. Emmylou A. Tabotabo, Administrative Officer V', sec: [], rooms: [] },
  { id: 'v02', date: '2027-01-06', time: '9:00 – 10:30 AM', title: 'Campus Maintenance Office, shop, and fuel / generator area', head: 'Engr. Servando B. Uy III, OIC Chairperson, Campus Maintenance Department', sec: ['lab', 'genset', 'waste'], rooms: [] },
  { id: 'v03', date: '2027-01-06', time: '10:30 – 11:15 AM', title: 'Campus Clinic', head: 'Mr. Napthali B. Tanjusay, Campus Nurse', sec: ['clinic'], rooms: [] },
  { id: 'v04', date: '2027-01-06', time: '11:15 AM – 12:00 NN', title: 'Library', head: 'Dr. Lorenel D. Gako, College Librarian', sec: [], rooms: [] },
  { id: 'v05', date: '2027-01-06', time: '1:00 – 2:00 PM', title: 'Canteen (kitchen, storage, grease trap)', head: 'Mrs. Akie C. Birao, Manager, Hometel and Canteen', sec: ['canteen'], rooms: [] },
  { id: 'v06', date: '2027-01-06', time: '2:00 – 3:00 PM', title: 'Hometel (rooms, kitchen, laundry)', head: 'Mrs. Akie C. Birao, Manager, Hometel and Canteen', sec: ['hometel'], rooms: [] },
  { id: 'v07', date: '2027-01-06', time: '3:00 – 4:00 PM', title: 'Food Innovation Center', head: 'Mrs. Vicel B. Albaño, Director, Food Innovation Center', sec: ['lab', 'canteen'], rooms: [] },
  { id: 'v08', date: '2027-01-06', time: '4:00 – 5:00 PM', title: 'SSF-FabLab', head: 'Mr. Siegfried D. Mendoza, Director, SSF-FabLab', sec: ['lab'], rooms: [] },
  { id: 'v09', date: '2027-01-07', time: '8:00 AM – 12:00 NN', title: 'College of Technology laboratories and shops', head: 'Engr. Fernando N. Mangubat Jr., Dean, College of Technology', sec: ['lab'], rooms: [] },
  { id: 'v10', date: '2027-01-07', time: '1:00 – 3:30 PM', title: 'College of Arts and Sciences laboratories', head: 'Dr. Lanny Merryl N. Gallarde, Dean, College of Arts and Sciences', sec: ['lab'], rooms: [] },
  { id: 'v11', date: '2027-01-07', time: '3:30 – 5:00 PM', title: 'BSHM laboratories (kitchens, bar, housekeeping)', head: 'Dr. Ronald M. Dela Cruz, Chairperson, BS Hospitality Management', sec: ['lab', 'canteen'], rooms: [] },
  { id: 'v12', date: '2027-01-11', time: '8:00 AM – 12:00 NN', title: 'College of Agriculture laboratories, farm, and agricultural chemical storage', head: 'Dr. Melanie L. Tecson, Dean, College of Agriculture', sec: ['lab', 'waste'], rooms: [] },
  { id: 'v13', date: '2027-01-11', time: '1:00 – 5:00 PM', title: 'College of Engineering laboratories and shops', head: 'Engr. Alden Q. Gabuya Jr., Dean, College of Engineering', sec: ['lab'], rooms: [] },
  { id: 'v14', date: '2027-01-12', time: '8:00 – 10:30 AM', title: 'College of Education laboratories and shops', head: 'Dr. Adelliosa G. Menchavez, Dean, College of Education', sec: ['lab'], rooms: [] }
];
const DAYS = [['2027-01-06', 'Jan 6'], ['2027-01-07', 'Jan 7'], ['2027-01-11', 'Jan 11'], ['2027-01-12', 'Jan 12'], ['other', 'Other areas']];
const PCO = ['JOENIFER JR. L. MONTEBON, R.C.E., S.O.2', 'Pollution Control Officer'];
const CD = ['MA. CARLA Y. ABAQUITA, Dev.Ed.D., R.Ch.E.', 'Managing Head / Campus Director'];
const DEFAULT_PURPOSE = 'To record the baseline (current) environmental condition of the area before LIMPYO implementation; to identify the wastes, chemicals, drains, and emission sources that need segregation, storage, or control; to determine which DENR-EMB permits and registrations apply to the campus; and to set the priorities for LIMPYO implementation. This is a fact-finding inspection, and no penalty attaches to the conditions found.';

// Room inventories (DENR-aligned field logs)
const LISTS = {
  hw: { title: 'Hazardous waste and chemical inventory', law: 'RA 6969; DAO 2013-22; DAO 2005-27 (PCL); CCOs', add: 'Add waste / chemical',
    fields: [['waste', 'Waste or chemical', 'hwpick'], ['code', 'DAO 2013-22 code', 'text'], ['flag', 'PCL / CCO', 'text'], ['qty', 'Quantity (e.g., 3 bottles, 20 L)', 'text'],
      ['container', 'Container', 'sel:Original bottle|Drum / pail|Jerry can|Sack / bag|Box|Loose / none|Other'], ['label', 'Labeled?', 'sel:Yes|No|Partly'],
      ['storage', 'Where stored', 'text'], ['since', 'Stored since / age', 'text'], ['remarks', 'Remarks', 'text']] },
  wq: { title: 'Drains, sinks, and outfalls', law: 'RA 9275; DAO 2016-08; DAO 2021-19; PD 856', add: 'Add drain / outfall',
    fields: [['label', 'Name / ID (e.g., Sink 1, Outfall OF-1)', 'text'], ['kind', 'Type', 'sel:Sink|Floor drain|Canal / ditch|Septic tank|Grease trap|Outfall pipe|Other'],
      ['receives', 'Discharges to', 'sel:Canal / drainage|Creek / river|Sea|Septic tank|Ground / soak pit|Unknown'], ['color', 'Color of water', 'sel:Clear|Cloudy|Brown|Gray|Black|Colored'],
      ['odor', 'Odor', 'sel:None|Mild|Strong'], ['sheen', 'Oil or grease sheen', 'sel:No|Yes'], ['foam', 'Foam or solids', 'sel:No|Yes'], ['flow', 'Flowing at time of visit', 'sel:No|Yes'],
      ['gps', 'GPS position', 'gps'], ['remarks', 'Remarks', 'text']] },
  air: { title: 'Air emission and noise sources', law: 'RA 8749; DAO 2000-81; NPCC MC 002 (1980)', add: 'Add source',
    fields: [['source', 'Source', 'sel:Generator set|LPG / wood stove|Oven / kiln / furnace|Spray painting|Welding|Fume hood|Vehicle|Open burning|Machinery (noise)|Other'],
      ['capacity', 'Capacity / rating (e.g., 60 kVA)', 'text'], ['fuel', 'Fuel', 'sel:Diesel|Gasoline|LPG|Wood / charcoal|Electric|None|Other'],
      ['hours', 'Hour meter / hours of use', 'text'], ['smoke', 'Visible smoke', 'sel:None|Light|Dark'], ['control', 'Control device (hood, muffler, stack)', 'text'], ['remarks', 'Remarks', 'text']] }
};
const BINS = [['bio', 'Biodegradable (green)'], ['rec', 'Recyclable (blue)'], ['res', 'Residual (black)'], ['spe', 'Special / hazardous (red)']];

// ------------------------------------------------------------------ helpers
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const stamp = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = d => d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const slug = s => String(s).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'Area';
const fmtDate = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }); };
function toast(msg, ms = 2400) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
const latTxt = (lat, lon, acc) => lat == null ? 'GPS not available' :
  `${Math.abs(lat).toFixed(6)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(6)}° ${lon >= 0 ? 'E' : 'W'}${acc != null ? ` (±${Math.round(acc)} m)` : ''}`;
const splitHead = h => { const i = (h || '').indexOf(', '); return i < 0 ? [h || '', ''] : [h.slice(0, i), h.slice(i + 2)]; };

// ------------------------------------------------------------------ storage (IndexedDB)
let DB;
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('limpyo-walk', 2);
    r.onupgradeneeded = e => {
      const d = r.result;
      if (e.oldVersion < 1) {
        d.createObjectStore('rooms', { keyPath: 'id' }).createIndex('visit', 'visitId');
        d.createObjectStore('photos', { keyPath: 'id' }).createIndex('room', 'roomId');
        d.createObjectStore('visits', { keyPath: 'id' });
      }
      if (e.oldVersion < 2) d.createObjectStore('meta', { keyPath: 'id' });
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
async function getMeta(v) {
  const m = await get('meta', v.id) || {};
  const [hn, hp] = splitHead(v.head);
  return Object.assign({ id: v.id, date: v.date && v.date !== 'other' ? v.date : '', timeIn: '', timeOut: '', headName: hn, headPos: hp, incharge: '', present: '', purpose: DEFAULT_PURPOSE, recs: '', rating: '' }, m);
}
function normRoom(r) {
  r.ans = r.ans || {}; r.fx = r.fx || {}; r.fu = r.fu || {}; r.a = r.a || {}; r.b = r.b || {}; r.issues = r.issues || []; r.hw = r.hw || []; r.wq = r.wq || []; r.air = r.air || []; r.bins = r.bins || {}; r.info = r.info || {};
  return r;
}

// ------------------------------------------------------------------ GPS
const gps = { fix: null, watch: null, err: null };
const mkFix = p => ({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, t: Date.now() });
function startGPS() {
  if (!('geolocation' in navigator) || gps.watch != null) return;
  gps.watch = navigator.geolocation.watchPosition(p => { gps.fix = mkFix(p); gps.err = null; paintGPS(); },
    e => { gps.err = e.message || 'GPS error'; paintGPS(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}
function freshFix() {
  if (gps.fix && Date.now() - gps.fix.t < 60000) return Promise.resolve(gps.fix);
  if (!('geolocation' in navigator)) return Promise.resolve(null);
  return new Promise(res => navigator.geolocation.getCurrentPosition(p => { gps.fix = mkFix(p); res(gps.fix); },
    () => res(gps.fix || null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 20000 }));
}
function gpsChip() {
  const f = gps.fix, cls = f ? (f.acc <= 25 ? 'good' : '') : (gps.err ? 'bad' : '');
  return `<span class="gps ${cls}" id="gpsChip"><i></i>${f ? `GPS ±${Math.round(f.acc)} m` : (gps.err ? 'GPS off' : 'GPS…')}</span>`;
}
function paintGPS() { const c = $('gpsChip'); if (c) c.outerHTML = gpsChip(); }

// ------------------------------------------------------------------ area types and tailored checklists
// Result codes: ok = compliant · O = Observation · m = Minor · M = Major · C = Critical
// Severity matrix (fixed rule per item; one level higher when harm or an active release is seen)
const SEV = {
  O: { name: 'Observation', due: 0, act: 'Record for the baseline; improve at the next opportunity.' },
  m: { name: 'Minor', due: 30, act: 'Correct within 30 days; the unit acts on its own; FORM 12 may be issued.' },
  M: { name: 'Major', due: 7, act: 'Correct within 7 days; FORM 12 issued; PCO verifies on site.' },
  C: { name: 'Critical', due: 1, act: 'Stop the activity and contain it now; FORM 13 within 24 hours; report to DENR-EMB within 24 hours if reportable (DAO 2014-02); FORM 23 if harm occurred.' }
};
const SEV_ORDER = ['ok', 'O', 'm', 'M', 'C'];
const MATRIX = [
  ['Critical', 'Immediate danger to people or the environment: an active spill, leak, or discharge of chemicals, oil, or hazardous waste; fire or explosion hazard (e.g., LPG leak); exposed sharps or broken mercury where people pass; open burning of hazardous waste.', 'Immediately; within 24 hours'],
  ['Major', 'Probable violation of a law or DENR rule, or a likely risk of harm: hazardous waste mixed with ordinary trash or unlabeled; chemicals or used oil poured into drains; open burning or dumping; incompatible chemicals stored together; exits blocked; unsecured gas cylinders.', 'Within 7 days'],
  ['Minor', 'A LIMPYO or legal requirement not met, with low risk and correctable by the unit: no segregated bins, unlabeled bins, mixed recyclables, no SDS, missing spill kit or extinguisher, uncleaned grease trap.', 'Within 30 days'],
  ['Observation', 'Good-practice gap or baseline information, with no requirement breached: single-use plastics in use, lights left on, records not yet kept, items to monitor.', 'Next inspection'],
  ['Escalation', 'Any item goes one level higher (up to Critical) when harm or an active release is observed at the time of inspection.', '']
];
// option helpers: [label, result]
const YES = r => [['Yes', 'ok'], ['No', r]];
const NOY = r => [['No', 'ok'], ['Yes', r]];
const BINS_O = [['Segregated set present (biodegradable, recyclable, residual)', 'ok'], ['Bins present but not a segregated set', 'm'], ['No bins', 'm']];
const LABEL_O = [['All labeled / color-coded', 'ok'], ['Some labeled', 'O'], ['None labeled', 'm']];
const SEG_O = [['Segregated correctly', 'ok'], ['Some mixing', 'O'], ['Mixed', 'm']];
const EXT_O = [['Present and charged', 'ok'], ['Expired or not charged', 'm'], ['None', 'm']];
const EXIT_O = [['Clear', 'ok'], ['Partly obstructed', 'm'], ['Blocked', 'M']];
const SPEC_O = [['None found', 'ok'], ['Kept apart and labeled', 'O'], ['Kept apart, not labeled', 'm'], ['Mixed with ordinary trash', 'M']];
// item: [id, what to check, what to look for, options, legal basis, photo ('req' always, 'find' if a finding), count label, recommended action]
const I = (id, q, look, opts, law, photo = 'find', count = '', reco = '') => ({ id, q, look, opts, law, photo, count, reco });
const COMMON_BINS = p => [
  I(p + 'bin', 'Waste bins', 'Count the bins. Is there a set for biodegradable, recyclable, and residual waste?', BINS_O, 'RA 9003 Sec. 21; LIMPYO', 'req', 'Number of bins', 'Provide a segregated set of bins (biodegradable, recyclable, residual) with lids.'),
  I(p + 'lab', 'Bin labels and colors', 'Are the bins labeled or color-coded (green, blue, black, red)?', LABEL_O, 'RA 9003 Sec. 21; LIMPYO', 'find', '', 'Label and color-code all bins.'),
  I(p + 'seg', 'Contents of bins', 'Look inside the bins. Is the waste in the right bin?', SEG_O, 'RA 9003 Sec. 21', 'req', '', 'Brief the staff and users on segregation; post the bin guide.'),
  I(p + 'ovf', 'Bin condition', 'Are bins covered, clean, and not overflowing?', [['Good', 'ok'], ['Overflowing or uncovered', 'm']], 'RA 9003; PD 856', 'find', '', 'Empty bins on schedule; replace lids.')
];
const TYPES = {
  office: { name: 'Office', icon: 'M4 20V6l8-3 8 3v14M9 20v-5h6v5', items: [
    ...COMMON_BINS('of'),
    I('ofspc', 'Special waste', 'Used batteries, ink or toner cartridges, busted lamps, old electronics.', SPEC_O, 'RA 6969; DAO 2013-22', 'find', '', 'Keep special waste in a labeled box and turn it over to the PCO.'),
    I('ofppr', 'Paper reuse and recyclables', 'Is there a box for scratch paper or recyclables?', YES('O'), 'RA 9003 Sec. 21; LIMPYO', 'find', '', 'Set up a recyclables box.'),
    I('ofchm', 'Cleaning chemicals', 'Alcohol, bleach, insecticide: labeled, closed, away from heat?', [['None kept', 'ok'], ['Labeled and stored properly', 'ok'], ['Unlabeled or open', 'm']], 'RA 6969; RA 11058', 'find', '', 'Label and close all chemical containers.'),
    I('ofplc', 'Single-use plastics', 'Plastic cups, utensils, bottled water in use?', [['None seen', 'ok'], ['Some in use', 'O']], 'LIMPYO; REFILL Policy', 'find', '', 'Shift to reusable tumblers and utensils.'),
    I('ofenr', 'Lights and equipment', 'Lights, aircon, and equipment off in unused rooms?', [['Off when not in use', 'ok'], ['Left on', 'O']], 'Last Out, Lights Out Policy', 'find', '', 'Apply Last Out, Lights Out.'),
    I('ofold', 'Old or condemned equipment', 'Unused computers, furniture, or appliances stored?', [['None', 'ok'], ['Stored indoors', 'O'], ['Piled outdoors', 'm']], 'DAO 2013-22 (M506)', 'find', 'Number of items', 'List items for proper disposal through the Property Office.'),
    I('ofext', 'Fire extinguisher', 'Present, charged, within reach?', EXT_O, 'RA 9514; RA 11058', 'find', '', 'Provide or recharge the fire extinguisher.'),
    I('ofexi', 'Exits and walkways', 'Are doors and walkways free of boxes and furniture?', EXIT_O, 'RA 9514; RA 11058', 'find', '', 'Clear the exits now.')
  ] },
  classroom: { name: 'Classrooms (group)', group: true, icon: 'M3 5h18v11H3zM8 20h8M12 16v4', items: [
    I('clbin', 'Rooms with segregated bins', 'Count the rooms in this floor or building that have a segregated set of bins.', [['All rooms', 'ok'], ['Some rooms', 'm'], ['No room', 'm']], 'RA 9003 Sec. 21; LIMPYO', 'req', 'Rooms with segregated bins', 'Provide segregated bins in every classroom or at each floor.'),
    I('clseg', 'Contents of bins', 'Look inside the bins in a few rooms. Is the waste in the right bin?', SEG_O, 'RA 9003 Sec. 21', 'req', '', 'Brief the classes on segregation; post the bin guide.'),
    I('cllit', 'Litter on floors and hallways', 'Paper, wrappers, plastic on floors, under chairs, in hallways.', [['Clean', 'ok'], ['Some litter', 'O'], ['Heavy litter', 'm']], 'RA 9003 Sec. 48; LIMPYO', 'req', '', 'Assign class cleaners; schedule daily clean-up.'),
    I('clhall', 'Collection point', 'Is there a floor or hallway collection point with segregated bins?', YES('O'), 'RA 9003; LIMPYO', 'find', '', 'Set a hallway collection point.'),
    I('clplc', 'Single-use plastics', 'Plastic bottles and cups left in rooms?', [['None seen', 'ok'], ['Some', 'O']], 'LIMPYO; REFILL Policy', 'find', '', 'Promote tumblers and the refill stations.'),
    I('clenr', 'Lights and fans', 'Lights and fans off in empty rooms?', [['Off when empty', 'ok'], ['Left on', 'O']], 'Last Out, Lights Out Policy', 'find', 'Rooms with lights left on', 'Apply Last Out, Lights Out.'),
    I('clold', 'Broken chairs and equipment', 'Broken chairs, old projectors, or appliances stored in rooms or halls?', [['None', 'ok'], ['Some stored', 'O'], ['Piled in halls or outdoors', 'm']], 'DAO 2013-22 (M506); RA 9514', 'find', '', 'Turn over condemned items to the Property Office.'),
    I('clext', 'Fire extinguishers on the floor', 'At least one per floor, charged?', EXT_O, 'RA 9514', 'find', '', 'Provide or recharge the extinguishers.'),
    I('clexi', 'Exits and stairways', 'Clear of chairs, boxes, and stored items?', EXIT_O, 'RA 9514; RA 11058', 'find', '', 'Clear the exits now.')
  ] },
  lab: { name: 'Laboratory', icon: 'M9 3h6M10 3v6L5 19a1 1 0 001 1h12a1 1 0 001-1l-5-10V3', items: [
    ...COMMON_BINS('lb').slice(0, 3),
    I('lbinv', 'Chemical inventory', 'Is a current list of chemicals kept, and does it match the shelves (FORM 22 / FORM 8)?', [['Up to date and matches', 'ok'], ['Kept but outdated', 'm'], ['None', 'm']], 'RA 6969; DAO 2005-27', 'req', 'Number of chemical containers (approx.)', 'Update the inventory (FORM 8) and FORM 22.'),
    I('lblbl', 'Container labels', 'Are all chemical containers labeled with the name and hazard?', [['All labeled', 'ok'], ['Some unlabeled', 'm'], ['Many unlabeled', 'M']], 'RA 6969; DAO 2013-22', 'req', 'Unlabeled containers', 'Label every container; set aside unknowns for the PCO.'),
    I('lbsds', 'Safety Data Sheets', 'SDS available for the chemicals kept?', [['Yes, for all', 'ok'], ['Some only', 'm'], ['None', 'm']], 'RA 6969; RA 11058', 'find', '', 'Print or download the SDS and keep them in a binder.'),
    I('lbinc', 'Storage by compatibility', 'Acids apart from bases; oxidizers apart from flammables; flammables in a cabinet?', [['Separated properly', 'ok'], ['Partly mixed', 'm'], ['Incompatibles together', 'M']], 'DAO 2013-22; RA 11058', 'req', '', 'Rearrange by compatibility; store flammables in a cabinet.'),
    I('lbexp', 'Expired or unknown chemicals', 'Old, expired, unlabeled, or unknown chemicals on shelves?', [['None', 'ok'], ['Some, set aside', 'm'], ['Mixed with stock', 'M']], 'DAO 2013-22', 'find', 'Containers', 'Set aside and list them for disposal through a DENR-registered TSD facility.'),
    I('lbhwc', 'Waste chemical containers', 'Are waste chemicals collected in closed, labeled containers (waste name and code)?', [['Yes, labeled', 'ok'], ['Collected, not labeled', 'm'], ['No collection', 'M']], 'DAO 2013-22', 'req', 'Waste containers', 'Provide labeled waste containers per waste type.'),
    I('lbsnk', 'Disposal into sink or drain', 'Ask and look: are chemicals, solvents, or stains poured into the sink?', [['No', 'ok'], ['Yes, sometimes', 'M'], ['Active discharge seen', 'C']], 'RA 9275 Sec. 27; DAO 2013-22', 'find', '', 'Stop sink disposal; collect waste chemicals in containers.'),
    I('lbspl', 'Spill kit and emergency equipment', 'Spill kit, eyewash, fire extinguisher, PPE available?', [['Complete', 'ok'], ['Some missing', 'm'], ['None', 'm']], 'RA 11058; DAO 2013-22', 'find', '', 'Provide a spill kit and PPE; check the extinguisher.'),
    I('lbhg', 'Mercury items', 'Mercury thermometers, manometers, or lamps?', [['None', 'ok'], ['Present, intact', 'O'], ['Broken or spilled', 'C']], 'CCO: DAO 2019-20', 'find', 'Items', 'Replace with mercury-free devices; store intact items for proper disposal.'),
    I('lbhood', 'Fume hood and ventilation', 'Fume hood working; room ventilated?', [['Working', 'ok'], ['No hood needed', 'ok'], ['Not working', 'm']], 'RA 11058', 'find', '', 'Repair the fume hood.'),
    I('lbgas', 'Gas cylinders', 'Cylinders chained or secured, capped, away from heat?', [['None', 'ok'], ['Secured', 'ok'], ['Not secured', 'M']], 'RA 11058; RA 9514', 'find', 'Cylinders', 'Chain the cylinders upright.'),
    I('lbglass', 'Broken glass and sharps', 'A separate box for broken glass and sharps?', YES('m'), 'DAO 2013-22; RA 11058', 'find', '', 'Provide a puncture-proof container for broken glass.'),
    I('lbleak', 'Leaks and stains', 'Stains, leaks, or residues on floors, benches, or shelves?', [['None', 'ok'], ['Old stains', 'O'], ['Fresh leak', 'm'], ['Active leak spreading', 'C']], 'RA 6969; DAO 2013-22', 'find', '', 'Clean up with the spill kit; find the source.'),
    I('lbexi', 'Exits and walkways', 'Clear of boxes and equipment?', EXIT_O, 'RA 9514; RA 11058', 'find', '', 'Clear the exits now.')
  ] },
  shop: { name: 'Shop / workshop', icon: 'M14 6l4 4-8 8H6v-4zM14 6l2-2 4 4-2 2', items: [
    ...COMMON_BINS('sh').slice(0, 3),
    I('shuo', 'Used oil', 'Used engine or hydraulic oil collected in a closed, labeled container?', [['None generated', 'ok'], ['Collected and labeled', 'ok'], ['Collected, not labeled', 'm'], ['Poured or dumped', 'M']], 'DAO 2013-22 (I101); RA 9275', 'req', 'Liters (approx.)', 'Collect used oil in a labeled drum for a DENR-registered recycler.'),
    I('shrag', 'Oily rags, filters, absorbents', 'Kept apart from ordinary trash?', [['None', 'ok'], ['Kept apart', 'ok'], ['Mixed with trash', 'M']], 'DAO 2013-22 (I104)', 'find', '', 'Provide a labeled bin for oily waste.'),
    I('shbat', 'Lead-acid batteries', 'Stored upright on a tray, not thrown with trash?', [['None', 'ok'], ['Stored properly', 'ok'], ['Leaking or on bare floor', 'm'], ['Thrown with trash', 'M']], 'DAO 2013-22 (D406); CCO lead DAO 2013-24', 'find', 'Batteries', 'Store batteries upright on a tray for turnover.'),
    I('shpnt', 'Paints, thinners, solvents', 'Closed, labeled, away from flames and welding?', [['None', 'ok'], ['Stored properly', 'ok'], ['Open or unlabeled', 'm'], ['Near flames or welding', 'M']], 'DAO 2013-22; RA 9514', 'find', '', 'Close and label containers; move away from hot work.'),
    I('shscr', 'Scrap metal, sawdust, offcuts', 'Collected and kept for recycling?', [['Collected', 'ok'], ['Scattered', 'O']], 'RA 9003', 'find', '', 'Provide a scrap bin for recycling.'),
    I('shfloor', 'Oil and chemical stains', 'Stains on floor or soil; do they reach a drain?', [['None', 'ok'], ['Stains, contained', 'm'], ['Reaching a drain or soil', 'M'], ['Active flow to drain', 'C']], 'RA 9275 Sec. 27; DAO 2013-22', 'find', '', 'Clean with absorbent; put drip trays under machines.'),
    I('shfume', 'Fumes and dust', 'Welding fumes, grinding dust, spray paint: ventilation or extraction?', [['Adequate', 'ok'], ['Poor ventilation', 'm']], 'RA 8749; RA 11058', 'find', '', 'Improve ventilation or add local exhaust.'),
    I('shnoise', 'Noise', 'Loud machines; hearing protection used?', [['Low or protected', 'ok'], ['Loud, no protection', 'O']], 'NPCC MC 002 (1980); RA 11058', 'find', '', 'Provide ear protection.'),
    I('shewst', 'E-waste and electrical scrap', 'Old boards, wires, components, monitors?', [['None', 'ok'], ['Kept apart', 'O'], ['Mixed with trash', 'M']], 'DAO 2013-22 (M506)', 'find', '', 'Keep e-waste in a labeled box for turnover.'),
    I('shgas', 'Gas cylinders (welding)', 'Oxygen and acetylene cylinders chained and capped?', [['None', 'ok'], ['Secured', 'ok'], ['Not secured', 'M']], 'RA 11058; RA 9514', 'find', 'Cylinders', 'Chain the cylinders upright, apart.'),
    I('shext', 'Fire extinguisher', 'Present, charged, near hot work?', EXT_O, 'RA 9514; RA 11058', 'find', '', 'Provide or recharge the extinguisher.'),
    I('shexi', 'Exits and walkways', 'Clear of materials and equipment?', EXIT_O, 'RA 9514; RA 11058', 'find', '', 'Clear the exits now.')
  ] },
  kitchen: { name: 'Kitchen lab / food processing', icon: 'M6 3v8a3 3 0 006 0V3M9 3v18M17 3c-2 2-2 6 0 8v10', items: [
    ...COMMON_BINS('kt').slice(0, 3),
    I('ktfood', 'Food waste', 'Food scraps and peelings set aside for composting?', [['Set aside', 'ok'], ['Mixed with residual', 'm']], 'RA 9003 Sec. 43', 'req', '', 'Provide a food-waste bin for the compost facility.'),
    I('ktgt', 'Grease trap', 'Grease trap installed under the sink; cleaned?', [['Present and clean', 'ok'], ['Present, not cleaned', 'm'], ['None', 'm'], ['Overflowing', 'M']], 'RA 9275; PD 856', 'req', '', 'Install or clean the grease trap; keep a cleaning log (FORM 7).'),
    I('ktuco', 'Used cooking oil', 'Stored in a closed container for collection?', [['Stored for collection', 'ok'], ['None generated', 'ok'], ['Poured into sink or drain', 'M']], 'DAO 2013-22 (I102); RA 9275', 'find', 'Liters (approx.)', 'Collect UCO for a registered collector (FORM 6).'),
    I('ktlpg', 'LPG tanks and hoses', 'Tanks upright, hoses and regulators in good condition, no gas smell?', [['None used', 'ok'], ['Good condition', 'ok'], ['Worn hose or regulator', 'm'], ['Gas leak smelled', 'C']], 'RA 9514; RA 11058', 'find', 'Tanks', 'Replace worn hoses; check for leaks with soapy water.'),
    I('ktdrn', 'Floor drains and canal', 'Food bits, grease, or foam in the drain or canal outside?', [['Clean', 'ok'], ['Some food or grease', 'm'], ['Heavy grease or foam reaching canal', 'M']], 'RA 9275 Sec. 27', 'find', '', 'Put strainers on drains; clean the grease trap.'),
    I('ktchm', 'Cleaning and pest-control chemicals', 'Labeled, stored away from food?', [['Stored properly', 'ok'], ['Unlabeled or near food', 'm']], 'RA 6969; PD 856', 'find', '', 'Label and store chemicals away from food.'),
    I('ktplc', 'Single-use packaging', 'Plastic containers, cups, and straws used?', [['None or minimal', 'ok'], ['In use', 'O']], 'LIMPYO; REFILL Policy', 'find', '', 'Shift to reusable or compostable packaging.'),
    I('ktext', 'Fire extinguisher or fire blanket', 'Present and charged near the cooking area?', EXT_O, 'RA 9514', 'find', '', 'Provide an extinguisher and a fire blanket.'),
    I('ktexi', 'Exits and walkways', 'Clear?', EXIT_O, 'RA 9514; RA 11058', 'find', '', 'Clear the exits now.')
  ] },
  canteen: { name: 'Canteen / food stall', icon: 'M3 10h18M5 10l1 10h12l1-10M8 10V6a4 4 0 018 0v4', items: [
    ...COMMON_BINS('cn'),
    I('cndin', 'Diners’ bins and tray return', 'Bins in the dining area; diners clear their own trash (Dine & Shine)?', [['Bins and tray return in place', 'ok'], ['Bins only', 'O'], ['None', 'm']], 'Dine & Shine Policy; RA 9003', 'req', 'Dining-area bins', 'Set up dining-area bins and a tray-return counter.'),
    I('cnfood', 'Food waste', 'Leftovers and peelings set aside for composting or feed?', [['Set aside', 'ok'], ['Mixed with residual', 'm']], 'RA 9003 Sec. 43', 'find', '', 'Provide a food-waste bin.'),
    I('cngt', 'Grease trap', 'Installed and cleaned?', [['Present and clean', 'ok'], ['Present, not cleaned', 'm'], ['None', 'm'], ['Overflowing', 'M']], 'RA 9275; PD 856', 'req', '', 'Install or clean the grease trap (FORM 7).'),
    I('cnuco', 'Used cooking oil', 'Stored in a closed container for collection?', [['Stored for collection', 'ok'], ['None generated', 'ok'], ['Poured into sink or drain', 'M']], 'DAO 2013-22 (I102); RA 9275', 'find', 'Liters (approx.)', 'Collect UCO for a registered collector (FORM 6).'),
    I('cnlpg', 'LPG tanks and hoses', 'Upright, good hoses, no gas smell?', [['None used', 'ok'], ['Good condition', 'ok'], ['Worn hose or regulator', 'm'], ['Gas leak smelled', 'C']], 'RA 9514; RA 11058', 'find', 'Tanks', 'Replace worn hoses; check for leaks.'),
    I('cndrn', 'Drains and canal', 'Grease, food, or foam in drains or the canal?', [['Clean', 'ok'], ['Some', 'm'], ['Heavy, reaching canal', 'M']], 'RA 9275 Sec. 27', 'find', '', 'Put strainers on drains; clean the grease trap.'),
    I('cnplc', 'Single-use plastics', 'Plastic cups, straws, styro, sachets?', [['None or minimal', 'ok'], ['In use', 'O']], 'LIMPYO; REFILL Policy', 'find', '', 'Shift to reusable or compostable items.'),
    I('cnext', 'Fire extinguisher', 'Present and charged?', EXT_O, 'RA 9514', 'find', '', 'Provide or recharge the extinguisher.')
  ] },
  clinic: { name: 'Clinic', icon: 'M12 5v14M5 12h14', items: [
    I('ckseg', 'Health-care waste segregation', 'Separate bins: yellow (infectious), black (general), sharps container?', [['Fully segregated', 'ok'], ['Partly segregated', 'm'], ['Infectious mixed with general', 'M']], 'DENR-DOH JAO 2005-02; DAO 2013-22 (M501)', 'req', 'Bins', 'Provide color-coded bins with liners and labels.'),
    I('cksharp', 'Sharps', 'Needles in a puncture-proof container, not over three-fourths full?', [['Proper', 'ok'], ['Container over-full', 'm'], ['Loose sharps in bins', 'M'], ['Exposed where people pass', 'C']], 'DENR-DOH JAO 2005-02', 'req', '', 'Use a puncture-proof sharps container; seal and replace when three-fourths full.'),
    I('ckstore', 'Infectious waste storage', 'Bagged, closed, labeled, away from the patient area?', [['Proper', 'ok'], ['Not labeled or open', 'm']], 'DENR-DOH JAO 2005-02', 'find', '', 'Store in a closed, labeled area.'),
    I('ckpick', 'Collection by a licensed transporter', 'Is there a pick-up arrangement and record?', [['Yes, with records', 'ok'], ['No arrangement', 'm']], 'DAO 2013-22 (manifest system)', 'find', '', 'Contract a DENR-registered transporter and treater.'),
    I('ckmed', 'Expired medicines', 'Kept apart and listed for proper disposal?', [['None', 'ok'], ['Kept apart', 'ok'], ['Mixed with stock or trash', 'm']], 'DAO 2013-22 (M503)', 'find', 'Items', 'List and set aside expired medicines.'),
    I('ckhg', 'Mercury devices', 'Mercury thermometers or BP apparatus?', [['None', 'ok'], ['Present, intact', 'O'], ['Broken or spilled', 'C']], 'CCO: DAO 2019-20', 'find', 'Items', 'Replace with digital devices.'),
    I('ckdis', 'Disinfectants', 'Labeled, closed, stored safely?', [['Proper', 'ok'], ['Unlabeled or open', 'm']], 'RA 6969', 'find', '', 'Label and close containers.'),
    I('ckgen', 'General waste bins', 'Bins for ordinary waste, segregated?', BINS_O, 'RA 9003 Sec. 21', 'find', '', 'Provide segregated bins.')
  ] },
  hometel: { name: 'Hometel', icon: 'M3 20V10l9-6 9 6v10M9 20v-6h6v6', items: [
    I('htbin', 'Bins in rooms and halls', 'Count rooms with segregated bins.', [['All rooms', 'ok'], ['Some rooms', 'm'], ['None', 'm']], 'RA 9003 Sec. 21', 'req', 'Rooms with segregated bins', 'Provide segregated bins per room or per floor.'),
    I('htseg', 'Contents of bins', 'Waste in the right bin?', SEG_O, 'RA 9003 Sec. 21', 'find', '', 'Brief housekeeping and guests.'),
    I('htgt', 'Kitchen grease trap', 'Installed and cleaned?', [['Present and clean', 'ok'], ['Not cleaned', 'm'], ['None', 'm'], ['Overflowing', 'M']], 'RA 9275; PD 856', 'find', '', 'Install or clean the grease trap.'),
    I('htlaun', 'Laundry wastewater', 'Where does laundry water go? Suds or foam in the canal?', [['To septic or treatment', 'ok'], ['To canal, clear', 'O'], ['To canal with foam', 'm']], 'RA 9275; DAO 2016-08', 'req', '', 'Route laundry water to the septic system; use low-phosphate detergent.'),
    I('hthk', 'Housekeeping chemicals', 'Labeled, stored safely?', [['Proper', 'ok'], ['Unlabeled', 'm']], 'RA 6969', 'find', '', 'Label all chemicals.'),
    I('htplc', 'Single-use amenities', 'Plastic toiletries, bottled water, sachets?', [['None or minimal', 'ok'], ['In use', 'O']], 'LIMPYO; REFILL Policy', 'find', '', 'Use refillable dispensers.'),
    I('htenr', 'Energy and water use', 'Lights, aircon, faucets off in vacant rooms; leaks?', [['Good', 'ok'], ['Some waste', 'O']], 'Last Out, Lights Out Policy', 'find', '', 'Check vacant rooms daily.'),
    I('htext', 'Fire safety', 'Extinguishers per floor; exits clear?', [['Good', 'ok'], ['Extinguisher missing or expired', 'm'], ['Exit blocked', 'M']], 'RA 9514', 'find', '', 'Provide extinguishers; clear exits.')
  ] },
  storage: { name: 'Stockroom / storage / library', icon: 'M4 7h16v13H4zM4 7l2-4h12l2 4M9 12h6', items: [
    ...COMMON_BINS('st').slice(0, 2),
    I('starr', 'Arrangement and aisles', 'Items on shelves, aisles clear, nothing stacked against exits?', [['Orderly', 'ok'], ['Crowded', 'O'], ['Exit or aisle blocked', 'M']], 'RA 9514; RA 11058', 'req', '', 'Rearrange and clear the aisles.'),
    I('stchm', 'Chemicals, paints, fuels stored', 'Labeled, closed, apart from paper and electrical items?', [['None stored', 'ok'], ['Stored properly', 'ok'], ['Unlabeled or open', 'm'], ['Flammables beside paper or heat', 'M']], 'DAO 2013-22; RA 9514', 'find', 'Containers', 'Move flammables to a cabinet away from paper.'),
    I('stcond', 'Condemned items and e-waste', 'Old equipment, computers, furniture piling up?', [['None', 'ok'], ['Some', 'O'], ['Large pile', 'm']], 'DAO 2013-22 (M506)', 'find', 'Items', 'Process disposal through the Property Office.'),
    I('stpest', 'Moisture, mold, pests', 'Leaks, mold, termites, rodents?', [['None', 'ok'], ['Signs seen', 'O']], 'PD 856', 'find', '', 'Repair leaks; schedule pest control.'),
    I('strec', 'Old records', 'Records due for disposal piling up?', [['None', 'ok'], ['Some', 'O']], 'RA 9470; RA 9003', 'find', '', 'Follow the records disposal schedule; recycle paper.'),
    I('stext', 'Fire extinguisher', 'Present and charged?', EXT_O, 'RA 9514', 'find', '', 'Provide or recharge the extinguisher.')
  ] },
  farm: { name: 'Farm / livestock area', icon: 'M4 20h16M6 20V10l6-5 6 5v10M10 20v-5h4v5', items: [
    I('fmman', 'Manure management', 'Manure composted or piled near drains or the creek?', [['Composted or managed', 'ok'], ['Piled, away from water', 'O'], ['Piled near drains or creek', 'M']], 'RA 9275; RA 9003', 'req', '', 'Compost manure away from waterways.'),
    I('fmww', 'Wastewater from pens', 'Washwater from pens: where does it go?', [['Septic or lagoon', 'ok'], ['Soak pit', 'O'], ['Straight to canal or creek', 'M']], 'RA 9275; DAO 2016-08', 'req', '', 'Route pen washwater to a septic tank or lagoon.'),
    I('fmdead', 'Dead animals', 'How are they disposed of?', [['Buried properly / not applicable', 'ok'], ['Left exposed or thrown in creek', 'M']], 'PD 856; RA 9275', 'find', '', 'Bury with lime away from water.'),
    I('fmcont', 'Empty pesticide containers', 'Rinsed and kept for collection, or burned or dumped?', [['None', 'ok'], ['Kept for collection', 'ok'], ['Reused for other uses', 'm'], ['Burned or dumped', 'M']], 'DAO 2013-22 (J201); RA 9003 Sec. 48', 'find', 'Containers', 'Triple-rinse and keep for a registered collector.'),
    I('fmburn', 'Open burning', 'Ash or burn marks from burning farm waste or plastic?', [['None', 'ok'], ['Old burn marks', 'M'], ['Burning now', 'C']], 'RA 9003 Sec. 48; RA 8749 Sec. 20', 'find', '', 'Stop burning; compost farm waste.'),
    I('fmvet', 'Veterinary medicines', 'Expired drugs and used syringes kept apart?', [['Proper', 'ok'], ['Mixed with trash', 'M']], 'DAO 2013-22 (M501, M503)', 'find', '', 'Use a sharps container; list expired drugs.'),
    I('fmrun', 'Runoff to waterways', 'Signs of soil, manure, or chemicals washing into the creek?', [['None', 'ok'], ['Some', 'm'], ['Heavy', 'M']], 'RA 9275', 'find', '', 'Add buffer strips or silt traps.'),
    I('fmbin', 'Bins', 'Segregated bins at the farm office or shed?', BINS_O, 'RA 9003', 'find', '', 'Provide segregated bins.')
  ] },
  agrichem: { name: 'Agri-chemical storage', icon: 'M7 3h10v4l2 3v11H5V10l2-3z', items: [
    I('acinv', 'Inventory of pesticides and fertilizers', 'List with names, quantities, and dates?', [['Up to date', 'ok'], ['Outdated', 'm'], ['None', 'm']], 'RA 6969; FPA rules', 'req', 'Containers', 'Keep an inventory (FORM 8).'),
    I('aclbl', 'Labels', 'Original labels intact; no decanting into food or drink bottles?', [['All labeled', 'ok'], ['Some unlabeled', 'm'], ['In food or drink bottles', 'M']], 'RA 6969; RA 11058', 'req', '', 'Keep chemicals in original containers.'),
    I('acroom', 'Storage room', 'Locked, ventilated, raised from the floor, away from food and feed?', [['Proper', 'ok'], ['Some lacking', 'm'], ['With food or feed', 'M']], 'RA 6969; RA 11058', 'req', '', 'Store in a locked, ventilated room away from food and feed.'),
    I('acexp', 'Expired or banned products', 'Old or banned pesticides?', [['None', 'ok'], ['Some', 'M']], 'DAO 2013-22 (M504)', 'find', 'Containers', 'List for disposal through a DENR-registered TSD facility.'),
    I('acspill', 'Spills and leaks', 'Spilled powder or liquid on floor or soil?', [['None', 'ok'], ['Old stains', 'm'], ['Active leak', 'C']], 'RA 6969; DAO 2013-22', 'find', '', 'Contain and clean up with absorbent.'),
    I('acppe', 'PPE for handlers', 'Gloves, masks, goggles available?', [['Available', 'ok'], ['Lacking', 'm']], 'RA 11058', 'find', '', 'Provide PPE.')
  ] },
  genset: { name: 'Generator set and fuel area', icon: 'M4 8h12v10H4zM16 11h3v4h-3M7 12h6', items: [
    I('gscap', 'Generator details', 'Record the rated kVA, fuel type, and hour meter (also log it under Air sources).', [['Recorded', 'ok'], ['Cannot be read', 'O']], 'RA 8749; DAO 2000-81', 'req', 'kVA', 'Keep an operation log (FORM 16).'),
    I('gsbund', 'Fuel storage', 'Fuel drums or tank on a bund or tray?', [['Bunded', 'ok'], ['No bund', 'm'], ['Spill on soil', 'M'], ['Active leak', 'C']], 'DAO 2013-22; RA 9275', 'req', 'Liters stored', 'Put fuel on a bund or drip tray.'),
    I('gsoil', 'Used oil and filters', 'Collected in labeled containers?', [['Collected and labeled', 'ok'], ['Not labeled', 'm'], ['Dumped on soil or drain', 'M']], 'DAO 2013-22 (I101, I104)', 'find', '', 'Collect for a DENR-registered recycler.'),
    I('gssmk', 'Exhaust smoke', 'Smoke when running (ask for a short test run if allowed)?', [['Clear or light', 'ok'], ['Dark smoke', 'm'], ['Not run', 'O']], 'RA 8749; DAO 2000-81', 'find', '', 'Tune the engine; check filters.'),
    I('gsnoise', 'Noise', 'Enclosure or muffler; noise reaching classrooms?', [['Controlled', 'ok'], ['Loud', 'O']], 'NPCC MC 002 (1980)', 'find', '', 'Provide an acoustic enclosure.'),
    I('gsext', 'Fire safety', 'Extinguisher present; No Smoking sign?', [['Present', 'ok'], ['Missing', 'm']], 'RA 9514', 'find', '', 'Provide an extinguisher and signs.')
  ] },
  septic: { name: 'Septic tanks and drainage', icon: 'M3 14h18M6 14v5h12v-5M8 10c0-2 2-3 4-3s4 1 4 3', items: [
    I('sploc', 'Location', 'Locate the tank and its outfall; take GPS (also log under Drains).', [['Located and marked', 'ok'], ['Location uncertain', 'O']], 'RA 9275; PD 856', 'req', 'Number of tanks', 'Mark the tank and outfall on the site plan.'),
    I('spcov', 'Cover and manhole', 'Cover intact and closed?', [['Intact', 'ok'], ['Cracked', 'm'], ['Open or broken', 'M']], 'PD 856; RA 11058', 'find', '', 'Repair the cover.'),
    I('spovf', 'Overflow and seepage', 'Wet ground, odor, or sludge around the tank?', [['None', 'ok'], ['Signs of seepage', 'M'], ['Overflowing to canal or creek', 'C']], 'RA 9275; PD 856', 'find', '', 'Schedule desludging; repair the tank.'),
    I('spdes', 'Desludging', 'When was it last desludged?', [['Within 5 years', 'ok'], ['Over 5 years or unknown', 'O']], 'RA 9275 Sec. 7; PD 856', 'find', '', 'Schedule desludging by an accredited service provider.'),
    I('spout', 'Discharge point', 'Where does the outfall go? Condition of the water there?', [['Clear', 'ok'], ['Cloudy or odorous', 'm'], ['Black, foamy, or sewage seen', 'M']], 'RA 9275; DAO 2016-08 / 2021-19', 'req', '', 'Investigate the source; consider a discharge permit if required.'),
    I('spclog', 'Canals and drains', 'Garbage or silt clogging canals?', [['Clear', 'ok'], ['Partly clogged', 'm'], ['Blocked', 'M']], 'RA 9003; RA 9275', 'find', '', 'Declog and install trash screens.')
  ] },
  wastearea: { name: 'Waste holding area / MRF', icon: 'M5 7h14l-1 13H6zM9 7V4h6v3', items: [
    I('waroof', 'Structure', 'Roofed, fenced, on a hard floor?', [['Complete', 'ok'], ['Partly', 'm'], ['Open ground', 'm']], 'RA 9003 Sec. 32', 'req', '', 'Build or improve the holding area (see MRF plans).'),
    I('wacomp', 'Segregated compartments', 'Separate areas for biodegradable, recyclable, residual, special?', [['Yes', 'ok'], ['Partly', 'm'], ['All mixed', 'M']], 'RA 9003 Sec. 21-22', 'req', '', 'Mark compartments by waste type.'),
    I('wahw', 'Hazardous waste stored here', 'Batteries, lamps, chemicals, e-waste: labeled and apart?', [['None', 'ok'], ['Apart and labeled', 'ok'], ['Apart, not labeled', 'm'], ['Mixed with ordinary waste', 'M']], 'DAO 2013-22', 'find', '', 'Move to a labeled hazardous waste storage area.'),
    I('waburn', 'Burning or burying', 'Ash, burn marks, or buried waste?', [['None', 'ok'], ['Signs found', 'M'], ['Burning now', 'C']], 'RA 9003 Sec. 48; RA 8749 Sec. 20', 'find', '', 'Stop open burning and burying.'),
    I('waleach', 'Leachate, odor, pests', 'Liquid seeping, strong odor, flies, rats?', [['None', 'ok'], ['Some', 'm'], ['Leachate reaching drains', 'M']], 'RA 9003; RA 9275', 'find', '', 'Contain leachate; collect more often.'),
    I('warec', 'Records', 'Waste transfer and MRF logs kept (FORM 4, 5)?', [['Kept', 'ok'], ['Not kept', 'O']], 'RA 9003; LIMPYO', 'find', '', 'Start FORM 4 and FORM 5.')
  ] },
  cr: { name: 'Comfort room', icon: 'M8 4a2 2 0 100 4 2 2 0 000-4zM6 10h4v10H6zM14 4h4v16h-4', items: [
    I('crbin', 'Bins', 'Covered bins; sanitary napkin bins in the women’s CR?', [['Complete', 'ok'], ['Some missing', 'O'], ['None', 'm']], 'RA 9003; PD 856', 'req', 'Bins', 'Provide covered bins and sanitary bins.'),
    I('crleak', 'Leaks and water waste', 'Leaking faucets or flush; running water?', [['None', 'ok'], ['Leaks', 'O']], 'RA 9275; LIMPYO', 'find', 'Leaking fixtures', 'Repair leaks.'),
    I('crdrn', 'Floor drain and odor', 'Clogged drain, strong odor, overflow?', [['Good', 'ok'], ['Clogged or odorous', 'm'], ['Sewage overflow', 'M']], 'PD 856', 'find', '', 'Declog; check the septic line.'),
    I('crchm', 'Cleaning chemicals', 'Labeled, not left within reach?', [['Proper', 'ok'], ['Unlabeled', 'm']], 'RA 6969', 'find', '', 'Label and store chemicals.')
  ] },
  grounds: { name: 'Open grounds', icon: 'M12 3l7 12H5zM12 15v6', items: [
    I('grlit', 'Litter', 'Plastic, wrappers, bottles on the ground?', [['Clean', 'ok'], ['Some litter', 'O'], ['Heavy litter', 'm']], 'RA 9003 Sec. 48', 'req', '', 'Schedule clean-ups; add bins along walkways.'),
    I('grdump', 'Open dumping', 'Piles of mixed waste dumped on the ground?', [['None', 'ok'], ['Small pile', 'm'], ['Large dump', 'M']], 'RA 9003 Sec. 48', 'find', '', 'Remove the pile; stop dumping.'),
    I('grburn', 'Open burning', 'Ash or burn marks; burning now?', [['None', 'ok'], ['Old burn marks', 'M'], ['Burning now', 'C']], 'RA 9003 Sec. 48; RA 8749 Sec. 20', 'find', '', 'Stop burning; compost leaves.'),
    I('grstain', 'Soil staining and damaged plants', 'Oil or chemical stains; dying trees or plants?', [['None', 'ok'], ['Some', 'm'], ['Spreading or reaching water', 'M']], 'RA 6969; RA 9275', 'find', '', 'Find the source; clean up.'),
    I('grwater', 'Stagnant water', 'Containers, tires, or pools holding water (dengue risk)?', [['None', 'ok'], ['Some', 'm']], 'PD 856', 'find', '', 'Remove containers; drain pools.'),
    I('grcond', 'Condemned items outdoors', 'Old equipment or e-waste exposed to rain?', [['None', 'ok'], ['Some', 'm']], 'DAO 2013-22 (M506)', 'find', 'Items', 'Move under a roof for disposal.')
  ] },
  other: { name: 'Other area', icon: 'M12 4v16M4 12h16', items: [
    ...COMMON_BINS('ot'),
    I('otspc', 'Special or hazardous waste', 'Batteries, lamps, chemicals, e-waste, sharps, used oil?', SPEC_O, 'RA 6969; DAO 2013-22', 'find', '', 'Keep apart, label, and turn over to the PCO.'),
    I('otdrn', 'Drains and discharges', 'Oil, chemicals, or wastewater going to drains or soil?', [['None', 'ok'], ['Some', 'm'], ['Reaching canal or creek', 'M'], ['Active discharge', 'C']], 'RA 9275 Sec. 27', 'find', '', 'Stop the discharge; contain.'),
    I('otair', 'Smoke, dust, odor, noise', 'Any emission or nuisance?', [['None', 'ok'], ['Some', 'O'], ['Heavy', 'm']], 'RA 8749', 'find', '', 'Control the source.'),
    I('otsaf', 'Fire safety and exits', 'Extinguisher present; exits clear?', [['Good', 'ok'], ['Extinguisher missing', 'm'], ['Exit blocked', 'M']], 'RA 9514', 'find', '', 'Provide an extinguisher; clear exits.')
  ] }
};
const TYPE_ORDER = ['office', 'classroom', 'lab', 'shop', 'kitchen', 'canteen', 'clinic', 'hometel', 'storage', 'farm', 'agrichem', 'genset', 'septic', 'wastearea', 'cr', 'grounds', 'other'];
const up = s => SEV_ORDER[Math.min(4, Math.max(1, SEV_ORDER.indexOf(s) + 1))];
const itemsOf = r => (TYPES[r.type] || TYPES.other).items;
// result of one answer: 'ok' | O | m | M | C | '' (unanswered) | 'na'
function resultOf(it, a) {
  if (!a || a.o == null) return '';
  if (a.o === -1) return 'na';
  const base = it.opts[a.o]?.[1] || '';
  return base && base !== 'ok' && a.harm ? up(base) : base;
}
function autoFindings(r) {
  const out = [];
  itemsOf(r).forEach((it, i) => {
    const a = r.ans?.[it.id], res = resultOf(it, a);
    if (!res || res === 'ok' || res === 'na') return;
    const x = r.fx?.[it.id] || {};
    out.push({ key: it.id, n: i + 1, q: it.q, text: `${it.q}: ${it.opts[a.o][0]}${a.count ? ` (${it.count || 'count'}: ${a.count})` : ''}${a.harm ? '; harm or active release observed' : ''}${a.note ? `. ${a.note}` : ''}`,
      cls: SEV[res].name, sev: res, law: it.law, reco: x.reco || it.reco, action: x.action || '', follow: x.follow || '', auto: true, harm: !!a.harm, count: a.count || '', status: (r.fu || {})[it.id]?.s || '' });
  });
  (r.issues || []).forEach(s => out.push({ ...s, key: 'x' + s.id, q: (s.text || '').slice(0, 60), sev: s.sev || ({ Observation: 'O', Minor: 'm', Major: 'M', Critical: 'C' }[s.cls] || 'm'), auto: false, status: (r.fu || {})['x' + s.id]?.s || '' }));
  return out.sort((a, b) => SEV_ORDER.indexOf(b.sev) - SEV_ORDER.indexOf(a.sev));
}
// ------------------------------------------------------------------ due dates and follow-up status
const addDays = (s, d) => { const [y, m, da] = s.split('-').map(Number); return ymd(new Date(y, m - 1, da + d)); };
const dueOf = (r, sev) => { const d = SEV[sev]?.due; const base = (r.started || stamp(new Date())).slice(0, 10); return d ? addDays(base, d) : ''; };
const dueTxtOf = (r, sev) => { const d = SEV[sev]?.due; if (d === 1) return 'Immediately (24 h)'; return d ? fmtDate(dueOf(r, sev)) : 'Next inspection'; };
const fuOf = (r, key) => (r.fu || {})[key] || {};
const statusTxt = s => s === 'corrected' ? 'Corrected' : s === 'open' ? 'Still open' : 'Open';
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

// ------------------------------------------------------------------ app state + routing
const S = { day: null, visit: null, room: null, tab: 'details' };
function go(view, args = {}) { Object.assign(S, args); S.view = view; closeSheet(); render(); window.scrollTo(0, 0); }
async function render() {
  const v = $('view');
  try {
    if (S.view === 'visit') return await renderVisit(v);
    if (S.view === 'room') return await renderRoom(v);
    if (S.view === 'data') return await renderData(v);
    if (S.view === 'dash') return await renderDash(v);
    return await renderHome(v);
  } catch (e) { console.error(e); v.innerHTML = `<div class="card">Something went wrong: ${esc(e.message)}</div>`; }
}
function header(title, sub, back, extra = '') {
  $('top').innerHTML = `${back ? `<button class="iconbtn" id="back" aria-label="Back">‹</button>` : ''}<h1>${esc(title)}<small>${esc(sub)}</small></h1>${extra}`;
  if (back) $('back').onclick = back;
}
function clearChrome() { document.querySelectorAll('nav.bot,.fab').forEach(e => e.remove()); }
const sevCount = (rs, s) => rs.reduce((n, r) => n + autoFindings(r).filter(f => f.sev === s).length, 0);
const issueCount = rs => rs.reduce((n, r) => n + autoFindings(r).length, 0);
const majorCount = rs => sevCount(rs, 'M') + sevCount(rs, 'C');

// ---------- home
async function renderHome(v) {
  clearChrome();
  header('LIMPYO Walk', 'Baseline inspection · Pollution Control Office', null, `<button class="iconbtn" id="dashBtn">Findings</button><button class="iconbtn" id="dataBtn">Data</button>`);
  $('dataBtn').onclick = () => go('data'); $('dashBtn').onclick = () => go('dash');
  const visits = await allVisits(), rooms = (await all('rooms')).map(normRoom), photos = await all('photos'), metas = await all('meta');
  if (!S.day) { const t = ymd(new Date()); S.day = DAYS.some(d => d[0] === t) ? t : '2027-01-06'; }
  const doneV = visits.filter(x => metas.find(m => m.id === x.id)?.timeOut).length;
  const list = visits.filter(x => S.day === 'other' ? !DAYS.slice(0, 4).some(d => d[0] === x.date) : x.date === S.day);
  v.innerHTML = `
    <div class="hero"><div><b>${doneV}/${visits.length}</b><span>areas inspected</span></div><div><b>${photos.length}</b><span>photos</span></div><div><b>${issueCount(rooms)}</b><span>findings</span></div></div>
    <div class="tabs">${DAYS.map(([k, l]) => `<button data-day="${k}" class="${S.day === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${list.map(x => {
      const rs = rooms.filter(r => r.visitId === x.id), m = metas.find(y => y.id === x.id) || {}, iss = issueCount(rs), maj = majorCount(rs);
      const st = m.timeOut ? '<span class="pill ok">Inspected</span>' : rs.length ? '<span class="pill amber">In progress</span>' : '<span class="pill">Not started</span>';
      return `<button class="visit" data-v="${esc(x.id)}"><span class="time">${esc(x.time || fmtDate(x.date))}</span><b>${esc(x.title)}</b>
      <span class="muted">${esc(x.head || '')}</span><div class="row" style="margin-top:8px">${st}${rs.length ? `<span class="pill">${rs.length} room${rs.length > 1 ? 's' : ''}</span>` : ''}${iss ? `<span class="pill red">${iss} finding${iss > 1 ? 's' : ''}${maj ? ` · ${maj} major/critical` : ''}</span>` : ''}</div></button>`;
    }).join('') || '<div class="empty">No areas on this day.</div>'}
    ${S.day === 'other' ? `<button class="btn block" id="addVisit">+ Add an area</button>` : ''}
    <p class="muted" style="margin-top:14px">Schedule from Memo PCO-2026-003. Records stay on this phone; back them up from <b>Data</b> after each day.</p>`;
  v.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { S.day = b.dataset.day; render(); });
  v.querySelectorAll('[data-v]').forEach(b => b.onclick = () => go('visit', { visit: b.dataset.v }));
  if ($('addVisit')) $('addVisit').onclick = addVisitSheet;
}
function addVisitSheet() {
  sheet(`<h2 class="sec" style="margin-top:0">New area</h2>
    <label class="f" for="nvT">Area name</label><input class="t" id="nvT" placeholder="e.g., Septic tanks and drainage outfalls">
    <label class="f" for="nvH">Head / supervisor (name, position)</label><input class="t" id="nvH" placeholder="e.g., Engr. Juan Dela Cruz, Chairperson">
    <label class="f" for="nvD">Date</label><input class="t" id="nvD" type="date" value="${ymd(new Date())}">
    <div class="row" style="margin-top:16px"><button class="btn ghost grow" data-close>Cancel</button><button class="btn grow" id="nvOk">Add</button></div>`, sh => {
    sh.querySelectorAll('#nvS .chip').forEach(c => c.onclick = () => c.classList.toggle('on'));
    $('nvOk').onclick = async () => {
      const title = $('nvT').value.trim(); if (!title) return toast('Enter a name');
      const id = 'x' + uid();
      await put('visits', { id, date: $('nvD').value, time: '', title, head: $('nvH').value.trim(), sec: [], rooms: [], created: Date.now() });
      go('visit', { visit: id });
    };
  });
}

// ---------- visit (area)
async function renderVisit(v) {
  clearChrome();
  const x = await getVisit(S.visit); if (!x) return go('home');
  const m = await getMeta(x);
  header(x.title, `${fmtDate(m.date || x.date)}${x.time ? ' · ' + x.time : ''}`, () => go('home'));
  const rooms = (await byIndex('rooms', 'visit', x.id)).map(normRoom).sort((a, b) => a.created - b.created);
  const photos = await all('photos');
  const auto = autoRating(rooms);
  const list = Array.isArray(m.roomList) ? m.roomList : [...(x.rooms || [])];
  const covered = list.filter(n => rooms.some(z => (z.listName || z.name) === n)).length;
  const extra = rooms.filter(z => !list.includes(z.listName || z.name));
  v.innerHTML = `
    <div class="card">
      <div class="row"><b class="grow">Inspection details</b>${m.timeOut ? '<span class="pill ok">Inspected</span>' : ''}</div>
      <div class="two"><div><label class="f" for="mDate">Date</label><input class="t" id="mDate" type="date" value="${esc(m.date)}"></div>
        <div><label class="f" for="mIn">Time in</label><input class="t" id="mIn" type="time" value="${esc(m.timeIn)}"></div>
        <div><label class="f" for="mOut">Time out</label><input class="t" id="mOut" type="time" value="${esc(m.timeOut)}"></div></div>
      <label class="f" for="mHead">Head / supervisor (signs “Noted by”)</label><input class="t" id="mHead" value="${esc(m.headName)}">
      <label class="f" for="mHeadP">Position</label><input class="t" id="mHeadP" value="${esc(m.headPos)}">
      <label class="f" for="mInc">Laboratory / shop in-charge (signs “Conforme”; one name per line)</label><textarea class="t" id="mInc" style="min-height:64px">${esc(m.incharge)}</textarea>
      <label class="f" for="mPres">Other persons present</label><input class="t" id="mPres" value="${esc(m.present)}">
    </div>
    <div class="row" style="margin-top:16px"><h2 class="sec grow" style="margin:0">Laboratories, shops, and rooms</h2><span class="pill">${covered}/${list.length} inspected</span></div>
    <p class="muted" style="margin:4px 0 10px">Tap a room to inspect it. Edit the list to match the actual labs and shops of this unit.</p>
    ${list.map((name, i) => {
      const r = rooms.find(z => (z.listName || z.name) === name);
      if (!r) return `<button class="visit pend" data-new="${i}"><b>${esc(name)}</b><span class="muted">${m.roomTypes?.[name] ? esc(TYPES[m.roomTypes[name]].name) + ' · ' : ''}Not yet inspected · tap to start</span></button>`;
      const n = photos.filter(p => p.roomId === r.id).length, iss = autoFindings(r).length, a = answered(r), np = needPhotos(r, photos).length;
      return `<button class="visit" data-r="${r.id}"><b>${esc(r.name)}</b><span class="muted">${esc(typeName(r))} · ${a.done}/${a.total} checked · ${n} photo${n === 1 ? '' : 's'} · ${r.hw.length} HW · ${r.wq.length} drains · ${r.air.length} air</span>
      <div class="row" style="margin-top:8px">${r.status === 'done' ? '<span class="pill ok">Done</span>' : '<span class="pill amber">In progress</span>'}${iss ? `<span class="pill red">${iss} finding${iss > 1 ? 's' : ''}</span>` : ''}${np ? `<span class="pill amber">${np} photo${np > 1 ? 's' : ''} needed</span>` : ''}</div></button>`;
    }).join('') || '<div class="empty">No labs, shops, or rooms entered yet. Tap <b>Edit list</b> to type all of them at once, or <b>+ Add a room</b> to add one.</div>'}
    ${extra.map(r => `<button class="visit" data-r="${r.id}"><b>${esc(r.name)}</b><span class="muted">${esc(typeName(r))} · not in the list · ${autoFindings(r).length} finding(s)</span></button>`).join('')}
    <div class="row" style="margin-bottom:12px"><button class="btn ghost grow" id="editList">Edit list (${list.length})</button><button class="btn light grow" id="addOne">+ Add a room</button></div>
    <div class="card">
      <label class="f" style="margin-top:0">Overall rating</label>
      <div class="chips" id="rate">${['Compliant', 'Minor findings', 'Non-compliant'].map(o => `<button class="chip ${(m.rating || auto) === o ? 'on' : ''}" data-o="${o}">${o}</button>`).join('')}</div>
      <p class="muted" style="margin:6px 0 0">Suggested from the findings: <b>${auto}</b>${m.rating ? '' : ' (used unless you pick another)'}.</p>
      <label class="f" for="mRecs">Recommendations for this area</label><textarea class="t" id="mRecs" placeholder="e.g., Provide a labeled hazardous waste container; register waste chemicals for pick-up by a DENR-registered TSD facility…">${esc(m.recs)}</textarea>
      <label class="f" for="mPur">Purpose (printed in the report)</label><textarea class="t" id="mPur" style="min-height:110px">${esc(m.purpose)}</textarea>
    </div>
    ${m.timeOut ? '' : `<button class="btn block" id="finish">Finish inspection (records time out)</button>`}
    <h2 class="sec">Inspection report for this area</h2>
    <p class="muted">Detailed report with letterhead, findings by media, inventories, photo documentation with GPS, and blank lines for wet signatures (inspector, in-charge, head, and Campus Director).</p>
    <div class="row"><button class="btn grow" id="rPdf">PDF report</button><button class="btn ghost grow" id="rDocx">Word (DOCX)</button></div>
    <h2 class="sec">Follow-up report</h2>
    <p class="muted">After a re-inspection: each finding with its status (corrected or still open) and before-and-after photos.</p>
    <div class="row"><button class="btn light grow" id="fPdf">Follow-up PDF</button><button class="btn light grow" id="fDocx">Follow-up Word</button></div>
    ${x.id.startsWith('x') ? `<button class="btn light block" style="margin-top:14px" id="delVisit">Delete this area</button>` : ''}`;
  const saveM = async () => put('meta', m);
  const bind = (id, k) => $(id).addEventListener('change', async e => { m[k] = e.target.value; await saveM(); });
  [['mDate', 'date'], ['mIn', 'timeIn'], ['mOut', 'timeOut'], ['mHead', 'headName'], ['mHeadP', 'headPos'], ['mInc', 'incharge'], ['mPres', 'present'], ['mRecs', 'recs'], ['mPur', 'purpose']].forEach(([i, k]) => bind(i, k));
  $('rate').querySelectorAll('.chip').forEach(c => c.onclick = async () => { m.rating = m.rating === c.dataset.o ? '' : c.dataset.o; await saveM(); render(); });
  v.querySelectorAll('[data-r]').forEach(b => b.onclick = () => go('room', { room: b.dataset.r, tab: 'details' }));
  const startRoom = async (name, listName, type, nRooms) => {
    const now = new Date();
    if (!m.timeIn) { m.timeIn = `${pad(now.getHours())}:${pad(now.getMinutes())}`; if (!m.date) m.date = ymd(now); }
    if (listName) { m.roomTypes = m.roomTypes || {}; m.roomTypes[listName] = type; }
    await saveM();
    const r = normRoom({ id: 'r' + uid(), visitId: x.id, visitTitle: x.title, visitShort: shortName(x.title), name, listName, type, nRooms: nRooms || '', by: phoneUser(), sec: [], info: {}, baseline: '', sketch: '', status: 'open', photoSeq: 0, created: Date.now(), started: stamp(now) });
    await put('rooms', r); startGPS(); go('room', { room: r.id, tab: 'check' });
  };
  v.querySelectorAll('[data-new]').forEach(b => b.onclick = () => { const n = list[+b.dataset.new]; typeSheet(n, m.roomTypes?.[n], (t, k) => startRoom(n, n, t, k)); });
  $('addOne').onclick = () => typeSheet('', '', async (t, k, n, keep) => {
    if (keep && !list.includes(n)) { m.roomList = list.concat(n); await saveM(); }
    await startRoom(n, keep ? n : undefined, t, k);
  }, true);
  $('editList').onclick = () => sheet(`<h2 class="sec" style="margin-top:0">Labs, shops, and rooms of this unit</h2>
    <p class="muted" style="margin:0">One per line, in the order you will walk them. Rooms already inspected keep their records.</p>
    <textarea class="t" id="rl" style="min-height:260px;margin-top:10px">${esc(list.join('\n'))}</textarea>
    <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Cancel</button><button class="btn grow" id="rlOk">Save list</button></div>`, () => {
    $('rlOk').onclick = async () => { m.roomList = [...new Set($('rl').value.split('\n').map(z => z.trim()).filter(Boolean))]; await saveM(); closeSheet(); render(); };
  });
  if ($('finish')) $('finish').onclick = async () => { const n = new Date(); m.timeOut = `${pad(n.getHours())}:${pad(n.getMinutes())}`; await saveM(); toast('Inspection finished'); render(); };
  $('rPdf').onclick = () => buildReport(x.id, 'pdf');
  $('rDocx').onclick = () => buildReport(x.id, 'docx');
  $('fPdf').onclick = () => runBuild(() => followupModel(x.id), 'pdf'); $('fDocx').onclick = () => runBuild(() => followupModel(x.id), 'docx');
  if ($('delVisit')) $('delVisit').onclick = () => confirmSheet('Delete this area and all its rooms and photos?', async () => {
    for (const r of rooms) await deleteRoom(r.id); await del('visits', x.id); await del('meta', x.id); go('home');
  });
}
function typeSheet(name, preset, done, askName) {
  sheet(`<h2 class="sec" style="margin-top:0">${askName ? 'Add a room or area' : esc(name)}</h2>
    ${askName ? `<label class="f" for="rn">Name (e.g., Chemistry Laboratory, Accounting Office, 2nd floor classrooms)</label><input class="t" id="rn">` : ''}
    <label class="f">What type of area is this? The checklist depends on it.</label>
    <div class="tgrid">${TYPE_ORDER.map(k => `<button class="tbtn ${preset === k ? 'on' : ''}" data-k="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${TYPES[k].icon}"/></svg>${esc(TYPES[k].name)}</button>`).join('')}</div>
    <div id="grp" hidden><label class="f" for="nr">Number of classrooms in this group</label><input class="t" id="nr" type="number" min="1" inputmode="numeric"></div>
    ${askName ? '<label class="chk"><input type="checkbox" id="rnList" checked> Also add it to this unit’s list</label>' : ''}
    <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Cancel</button><button class="btn grow" id="tOk">Start inspecting</button></div>`, sh => {
    let t = preset || '';
    const sync = () => { sh.querySelectorAll('.tbtn').forEach(b => b.classList.toggle('on', b.dataset.k === t)); $('grp').hidden = !TYPES[t]?.group; };
    sh.querySelectorAll('.tbtn').forEach(b => b.onclick = () => { t = b.dataset.k; sync(); }); sync();
    if (askName) setTimeout(() => $('rn').focus(), 100);
    $('tOk').onclick = () => {
      const n = askName ? $('rn').value.trim() : name; if (!n) return toast('Enter the name');
      if (!t) return toast('Pick the type of area');
      done(t, $('nr').value.trim(), n, askName ? $('rnList').checked : false);
    };
  });
}
const typeName = r => (TYPES[r.type] || TYPES.other).name + (TYPES[r.type]?.group && r.nRooms ? ` (${r.nRooms} rooms)` : '');
function needPhotos(r, photos) {
  const have = new Set(photos.filter(p => p.roomId === r.id && p.item).map(p => p.item));
  return itemsOf(r).filter(it => { const res = resultOf(it, r.ans?.[it.id]); if (!res || res === 'na') return false;
    return !have.has(it.id) && (it.photo === 'req' || res !== 'ok'); }).map(it => it.id);
}
function shortName(t) { return t.replace(/ laboratories.*| \(.*|, shop.*| and records.*/i, '').replace('College of ', 'C. ').slice(0, 40); }
function answered(r) { const it = itemsOf(r); return { total: it.length, done: it.filter(i => r.ans?.[i.id]?.o != null).length }; }
function autoRating(rooms) { if (majorCount(rooms)) return 'Non-compliant'; if (rooms.some(r => autoFindings(r).some(f => f.sev === 'm'))) return 'Minor findings'; return 'Compliant'; }

// ---------- room
const TABS = [['details', 'Details', 'M4 6h16M4 12h16M4 18h10'], ['check', 'Checklist', 'M5 12l4 4L19 7'], ['logs', 'Logs', 'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3'],
  ['photos', 'Photos', 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z'], ['issues', 'Findings', 'M12 4l9 16H3zM12 10v4M12 17v.5']];
async function renderRoom(v) {
  const r0 = await get('rooms', S.room); if (!r0) return go('home');
  const r = normRoom(r0);
  startGPS();
  header(r.name, r.visitTitle, () => go('visit', { visit: r.visitId }), gpsChip());
  clearChrome();
  const nav = document.createElement('nav'); nav.className = 'bot';
  nav.innerHTML = TABS.map(([k, l, d]) => `<button data-t="${k}" class="${S.tab === k ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>${l}</button>`).join('');
  document.body.appendChild(nav);
  nav.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.tab = b.dataset.t; renderRoom(v); window.scrollTo(0, 0); });
  const fab = document.createElement('button'); fab.className = 'fab'; fab.setAttribute('aria-label', 'Take photo');
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="4"/></svg>';
  fab.onclick = () => takePhoto(r.id); document.body.appendChild(fab);
  await ({ details: tabDetails, check: tabCheck, logs: tabLogs, photos: tabPhotos, issues: tabIssues }[S.tab])(v, r);
}
const save = r => { r.updated = Date.now(); return put('rooms', r); };

async function tabDetails(v, r) {
  v.innerHTML = `<div class="card">
    <div class="kv"><span>Area</span><span>${esc(r.visitTitle)}</span><span>Started</span><span>${esc(r.started)}</span></div>
    <label class="f" for="fName">Room / area name</label><input class="t" id="fName" value="${esc(r.name)}">
    <label class="f" for="fInc">In-charge of this room</label><input class="t" id="fInc" value="${esc(r.info.incharge || '')}">
    <label class="f" for="fWx">Weather</label><input class="t" id="fWx" value="${esc(r.info.weather || '')}" placeholder="Sunny, cloudy, rainy…">
    <label class="f">Type of area</label><div class="row"><span class="pill grow" style="justify-content:flex-start">${esc(typeName(r))}</span><button class="btn light" id="chType">Change</button></div>
    ${TYPES[r.type]?.group ? `<label class="f" for="fNr">Number of classrooms in this group</label><input class="t" id="fNr" type="number" min="1" inputmode="numeric" value="${esc(r.nRooms || '')}">` : ''}
    <label class="f" for="fBase">Baseline description: condition of the room today</label>
    <div class="microw"><textarea class="t" id="fBase" placeholder="Floors, drains, soil, plants, storage, nearby water…">${esc(r.baseline)}</textarea>${MIC}</div>
    <label class="f" for="fSk">Layout notes (bins, storage, drains, photo positions)</label>
    <div class="microw"><textarea class="t" id="fSk" style="min-height:70px">${esc(r.sketch)}</textarea>${MIC}</div>
    </div>
    <button class="btn block" id="doneRoom">${r.status === 'done' ? 'Reopen this room' : 'Mark this room as done'}</button>
    <button class="btn ghost block" style="margin-top:10px" id="copyRoom">Copy this room (for a similar lab or office)</button>
    <button class="btn light block" style="margin-top:10px" id="delRoom">Delete this room</button>`;
  bindMics(v);
  $('copyRoom').onclick = () => sheet(`<h2 class="sec" style="margin-top:0">Copy “${esc(r.name)}”</h2>
    <label class="f" for="cpN">Name of the new room</label><input class="t" id="cpN">
    <label class="chk"><input type="checkbox" id="cpA"> Also copy the checklist answers as a starting point</label>
    <p class="muted">Type, in-charge, and weather are copied. Photos, logs, and findings are not.</p>
    <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Cancel</button><button class="btn grow" id="cpOk">Create copy</button></div>`, () => {
    setTimeout(() => $('cpN').focus(), 100);
    $('cpOk').onclick = async () => { const n = $('cpN').value.trim(); if (!n) return toast('Enter the name');
      const now = new Date(), m = await getMeta(await getVisit(r.visitId)); m.roomList = Array.isArray(m.roomList) ? m.roomList : [];
      if (!m.roomList.includes(n)) m.roomList.push(n); m.roomTypes = m.roomTypes || {}; m.roomTypes[n] = r.type; await put('meta', m);
      const c = normRoom({ id: 'r' + uid(), visitId: r.visitId, visitTitle: r.visitTitle, visitShort: r.visitShort, name: n, listName: n, type: r.type, nRooms: r.nRooms, by: phoneUser(),
        sec: [], info: { incharge: r.info.incharge, weather: r.info.weather }, ans: $('cpA').checked ? JSON.parse(JSON.stringify(r.ans)) : {}, baseline: '', sketch: '', status: 'open', photoSeq: 0, created: Date.now(), started: stamp(now) });
      await put('rooms', c); go('room', { room: c.id, tab: 'check' }); };
  });
  const bind = (id, fn) => $(id).addEventListener('change', async e => { fn(e.target.value); await save(r); });
  bind('fName', s => r.name = s.trim() || r.name); bind('fInc', s => r.info.incharge = s); bind('fWx', s => r.info.weather = s);
  bind('fBase', s => r.baseline = s); bind('fSk', s => r.sketch = s);
  if ($('fNr')) bind('fNr', s => r.nRooms = s);
  $('chType').onclick = () => typeSheet(r.name, r.type, async (t, k) => { r.type = t; if (k) r.nRooms = k; await save(r); closeSheet(); render(); });
  $('doneRoom').onclick = async () => { r.status = r.status === 'done' ? 'open' : 'done'; await save(r); toast(r.status === 'done' ? 'Room marked done' : 'Room reopened'); go('visit', { visit: r.visitId }); };
  $('delRoom').onclick = () => confirmSheet(`Delete “${r.name}” with all its photos?`, async () => { await deleteRoom(r.id); go('visit', { visit: r.visitId }); });
}
async function deleteRoom(id) { for (const p of await byIndex('photos', 'room', id)) await del('photos', p.id); await del('rooms', id); }

async function tabCheck(v, r) {
  if (!TYPES[r.type]) { v.innerHTML = '<div class="empty">Pick the type of area first.</div>'; return typeSheet(r.name, '', async (t, k) => { r.type = t; if (k) r.nRooms = k; await save(r); closeSheet(); render(); }); }
  const photos = await byIndex('photos', 'room', r.id), have = id => photos.filter(p => p.item === id).length, need = new Set(needPhotos(r, photos));
  const items = itemsOf(r), a0 = answered(r);
  v.innerHTML = `<div class="card"><div class="row"><b class="grow">${esc(typeName(r))} checklist</b><span class="pill">${a0.done}/${a0.total}</span></div>
    <p class="muted" style="margin:4px 0 0">Pick what you see. The app rates each answer with the severity matrix. 📷 marks items that need a photo.</p></div>
    ${items.map((it, i) => { const a = r.ans[it.id] || {}, res = resultOf(it, a);
      return `<div class="card item2 ${res && res !== 'ok' && res !== 'na' ? 'res-' + res : ''}" data-id="${it.id}">
      <div class="row"><b class="grow"><span class="n">${i + 1}</span>${esc(it.q)}</b>${res ? `<span class="pill sev-${res}">${res === 'ok' ? 'Compliant' : res === 'na' ? 'N/A' : SEV[res].name}</span>` : ''}</div>
      <p class="look">${esc(it.look)}</p><span class="law">${esc(it.law)}</span>
      <div class="opts">${it.opts.map((o, k) => `<button class="opt ${a.o === k ? 'on r-' + o[1] : ''}" data-k="${k}">${esc(o[0])}</button>`).join('')}<button class="opt ${a.o === -1 ? 'on r-na' : ''}" data-k="-1">Not applicable</button></div>
      ${it.count ? `<label class="f">${esc(it.count)}</label><input class="t cnt" type="number" min="0" inputmode="numeric" value="${esc(a.count ?? '')}">` : ''}
      <div class="row" style="margin-top:8px"><button class="btn ${need.has(it.id) ? '' : 'light'} cam" style="min-height:40px">📷 Photo${have(it.id) ? ` (${have(it.id)})` : need.has(it.id) ? ' needed' : ''}</button>
        <label class="chk" style="margin:0"><input type="checkbox" class="harm" ${a.harm ? 'checked' : ''}> Harm or active release seen</label></div>
      <div class="microw" style="margin-top:8px"><input class="t note" placeholder="Notes (what exactly, where, how many)" value="${esc(a.note || '')}">${MIC}</div></div>`; }).join('')}`;
  bindMics(v);
  v.querySelectorAll('.item2').forEach(el => {
    const id = el.dataset.id;
    const cur = () => (r.ans[id] = r.ans[id] || {});
    el.querySelectorAll('.opt').forEach(b => b.onclick = async () => { const k = +b.dataset.k, c = cur(); c.o = c.o === k ? null : k; await save(r); const y = window.scrollY; await render(); window.scrollTo(0, y); });
    el.querySelector('.cnt')?.addEventListener('change', async e => { cur().count = e.target.value; await save(r); });
    el.querySelector('.note').addEventListener('change', async e => { cur().note = e.target.value; await save(r); });
    el.querySelector('.harm').addEventListener('change', async e => { cur().harm = e.target.checked; await save(r); const y = window.scrollY; await render(); window.scrollTo(0, y); });
    el.querySelector('.cam').onclick = () => takePhoto(r.id, id);
  });
}

// ---------- logs (HW inventory, drains/outfalls, air sources)
async function tabLogs(v, r) {
  v.innerHTML = Object.entries(LISTS).map(([key, L]) => `<div class="card"><div class="row"><b class="grow">${esc(L.title)}</b><span class="pill">${r[key].length}</span></div>
    <p class="muted" style="margin:2px 0 8px">${esc(L.law)}</p>
    ${r[key].map((e, i) => `<button class="logrow" data-l="${key}" data-i="${i}"><b>${esc(logTitle(key, e))}</b><span class="muted">${esc(logSub(key, e))}</span></button>`).join('')}
    <button class="btn light block" data-add="${key}">+ ${esc(L.add)}</button></div>`).join('');
  v.querySelectorAll('[data-add]').forEach(b => b.onclick = () => logSheet(r, b.dataset.add, -1));
  v.querySelectorAll('[data-l]').forEach(b => b.onclick = () => logSheet(r, b.dataset.l, +b.dataset.i));
}
function logTitle(key, e) { return key === 'hw' ? `${e.waste || 'Waste / chemical'}${e.code ? ' · ' + e.code : ''}` : key === 'wq' ? `${e.label || e.kind || 'Drain'} → ${e.receives || '?'}` : `${e.source || 'Source'}${e.capacity ? ' · ' + e.capacity : ''}`; }
function logSub(key, e) {
  if (key === 'hw') return [e.qty, e.container, e.label ? 'labeled: ' + e.label : '', e.storage].filter(Boolean).join(' · ');
  if (key === 'wq') return [e.color, e.odor ? 'odor ' + e.odor.toLowerCase() : '', e.sheen === 'Yes' ? 'oil sheen' : '', e.lat != null ? latTxt(e.lat, e.lon, e.acc) : ''].filter(Boolean).join(' · ');
  return [e.fuel, e.hours, e.smoke ? 'smoke ' + e.smoke.toLowerCase() : ''].filter(Boolean).join(' · ');
}
function logSheet(r, key, idx) {
  const L = LISTS[key], e = idx >= 0 ? { ...r[key][idx] } : {};
  const field = ([k, label, type]) => {
    if (type === 'hwpick') return `<label class="f" for="lf_${k}">${label}</label><input class="t" id="lf_${k}" list="hwl" value="${esc(e[k] || '')}" placeholder="Type to search the DAO 2013-22 list"><datalist id="hwl">${HWLIST.map(h => `<option value="${esc(h[0])}">`).join('')}</datalist>`;
    if (type === 'gps') return `<label class="f">${label}</label><div class="row"><span class="muted grow" id="lf_gpsTxt">${e.lat != null ? esc(latTxt(e.lat, e.lon, e.acc)) : 'Not recorded'}</span><button class="btn light" id="lf_gps">Use current GPS</button></div>`;
    if (type.startsWith('sel:')) return `<label class="f">${label}</label><div class="chips" data-sel="${k}">${type.slice(4).split('|').map(o => `<button class="chip ${e[k] === o ? 'on' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    return `<label class="f" for="lf_${k}">${label}</label><input class="t" id="lf_${k}" value="${esc(e[k] || '')}">`;
  };
  sheet(`<h2 class="sec" style="margin-top:0">${esc(L.title)}</h2><p class="muted" style="margin:0">${esc(L.law)}</p>${L.fields.map(field).join('')}
    <div class="row" style="margin-top:16px">${idx >= 0 ? '<button class="btn light" id="lfDel">Delete</button>' : ''}<button class="btn ghost grow" data-close>Cancel</button><button class="btn grow" id="lfOk">Save</button></div>`, sh => {
    sh.querySelectorAll('[data-sel]').forEach(g => g.querySelectorAll('.chip').forEach(c => c.onclick = () => { const on = !c.classList.contains('on'); g.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); if (on) c.classList.add('on'); }));
    const wf = $('lf_waste');
    if (wf) wf.addEventListener('change', () => { const h = HWLIST.find(x => x[0] === wf.value); if (h) { if (!$('lf_code').value) $('lf_code').value = h[1]; if (!$('lf_flag').value) $('lf_flag').value = [h[2], h[3] ? 'CCO ' + h[3] : ''].filter(Boolean).join(', '); } });
    if ($('lf_gps')) $('lf_gps').onclick = async () => { $('lf_gpsTxt').textContent = 'Getting position…'; gps.fix = null; const f = await freshFix(); if (f) { e.lat = f.lat; e.lon = f.lon; e.acc = f.acc; } $('lf_gpsTxt').textContent = f ? latTxt(f.lat, f.lon, f.acc) : 'GPS not available'; };
    $('lfOk').onclick = async () => {
      L.fields.forEach(([k, , type]) => {
        if (type === 'gps') return;
        if (type.startsWith('sel:')) e[k] = sh.querySelector(`[data-sel="${k}"] .chip.on`)?.dataset.o || '';
        else e[k] = $('lf_' + k).value.trim();
      });
      if (idx >= 0) r[key][idx] = e; else r[key].push(e);
      await save(r); closeSheet(); render();
    };
    if ($('lfDel')) $('lfDel').onclick = async () => { r[key].splice(idx, 1); await save(r); closeSheet(); render(); };
  });
}

// ---------- photos
async function tabPhotos(v, r) {
  const ph = (await byIndex('photos', 'room', r.id)).sort((a, b) => a.no - b.no);
  v.innerHTML = `${ph.length ? `<div class="grid">${ph.map(p => `<button class="ph" data-p="${p.id}"><img src="${p.thumb}" alt="Photo P-${pad(p.no)}"><div><b>P-${pad(p.no)}</b> ${esc(p.caption || '')}<br><span class="muted">${esc(p.ts.slice(11, 16))} · ${p.lat != null ? '±' + Math.round(p.acc) + ' m' : 'no GPS'}</span></div></button>`).join('')}</div>`
    : '<div class="empty">No photos yet. Tap the green camera button.</div>'}
    <p class="muted">Each photo is stamped with its number, area, date, time and GPS, and the GPS and time are also written into the file (EXIF).</p>`;
  v.querySelectorAll('[data-p]').forEach(b => b.onclick = () => photoSheet(b.dataset.p, r));
}
let camCtx = null;
function takePhoto(roomId, item) { camCtx = { roomId, item }; freshFix(); const c = $('cam'); c.value = ''; c.click(); }
async function onCapture(file) {
  if (!file || !camCtx) return;
  const when = new Date(), ctx = camCtx; camCtx = null;
  toast('Stamping photo…', 1500);
  const r = normRoom(await get('rooms', ctx.roomId)); const fix = await freshFix();
  r.photoSeq = (r.photoSeq || 0) + 1; const no = r.photoSeq; await save(r);
  const out = await stampPhoto(file, r, no, when, fix);
  const it = ctx.item ? itemsOf(r).find(i => i.id === ctx.item) : null, res = it ? resultOf(it, r.ans?.[it.id]) : '';
  const p = { id: 'p' + uid(), roomId: r.id, no, blob: out.blob, thumb: out.thumb, w: out.w, h: out.h, ts: stamp(when), lat: fix?.lat ?? null, lon: fix?.lon ?? null, acc: fix?.acc ?? null,
    caption: it ? it.q : '', facing: '', finding: res && res !== 'ok' && res !== 'na' ? 'Finding' : 'OK', item: ctx.item || '' };
  await put('photos', p);
  if (!ctx.item) S.tab = 'photos'; await render(); photoSheet(p.id, r, true);
}
async function photoSheet(id, r, isNew) {
  const p = await get('photos', id); const url = URL.createObjectURL(p.blob);
  sheet(`<img class="big" src="${url}" alt="Photo P-${pad(p.no)}">
    <div class="row" style="margin-top:10px"><span class="pill">P-${pad(p.no)}</span><span class="muted">${esc(p.ts)}</span>${p.item ? `<span class="muted">· ${esc(itemsOf(r).find(i => i.id === p.item)?.q || '')}</span>` : ''}</div>
    <p class="muted" style="margin:6px 0 0">${esc(latTxt(p.lat, p.lon, p.acc))}${p.lat != null ? ` · <a href="https://maps.google.com/?q=${p.lat},${p.lon}" target="_blank" rel="noopener">map</a>` : ''}</p>
    <label class="f" for="pc">What the photo shows</label><input class="t" id="pc" value="${esc(p.caption)}">
    <label class="f" for="pf">Location / direction facing</label><input class="t" id="pf" value="${esc(p.facing)}" placeholder="e.g., north wall, sink area">
    <label class="f">Finding</label><div class="chips" id="pfd">${['OK', 'Finding'].map(o => `<button class="chip ${p.finding === o || (o === 'Finding' && p.finding === 'Issue') ? 'on' : ''}" data-o="${o}">${o}</button>`).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="btn light" id="pdel">Delete</button><button class="btn ghost grow" id="pshare">Share</button><button class="btn grow" id="pok">${isNew ? 'Save' : 'Done'}</button></div>`, () => {
    $('pfd').querySelectorAll('.chip').forEach(c => c.onclick = () => { $('pfd').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c)); p.finding = c.dataset.o; });
    $('pok').onclick = async () => { p.caption = $('pc').value.trim(); p.facing = $('pf').value.trim(); await put('photos', p); URL.revokeObjectURL(url); closeSheet(); render(); };
    $('pshare').onclick = () => shareOrDownload([new File([p.blob], photoName(r, p), { type: 'image/jpeg' })]);
    $('pdel').onclick = () => confirmSheet(`Delete photo P-${pad(p.no)}? Its number will not be reused.`, async () => { await del('photos', p.id); render(); });
  });
  if (isNew) setTimeout(() => $('pc')?.focus(), 250);
}
const photoName = (r, p) => `${slug(r.name)}_${p.ts.slice(0, 10)}_P-${pad(p.no)}.jpg`;

// ---------- findings
async function tabIssues(v, r) {
  const all = autoFindings(r), photos = await byIndex('photos', 'room', r.id);
  const nAfter = k => photos.filter(p => p.item === 'after:' + k).length;
  const fuBlock = f => { const u = fuOf(r, f.key);
    return `<div class="fu"><label class="f">Follow-up status</label><div class="chips" data-fu="${f.key}">${['open', 'corrected'].map(s => `<button class="chip ${u.s === s ? 'on' : ''}" data-s="${s}">${s === 'open' ? 'Still open (re-inspected)' : 'Corrected'}</button>`).join('')}</div>
      ${u.date ? `<p class="muted" style="margin:4px 0 0">Updated ${esc(u.date)}</p>` : ''}
      <div class="microw" style="margin-top:6px"><input class="t" data-fun="${f.key}" placeholder="Follow-up note (what was done)" value="${esc(u.note || '')}">${MIC}</div>
      <div class="row" style="margin-top:8px"><button class="btn light" data-after="${f.key}" style="min-height:40px">📷 After photo${nAfter(f.key) ? ` (${nAfter(f.key)})` : ''}</button>
        ${f.sev !== 'O' ? `<button class="btn ghost" data-f12="${f.key}" style="min-height:40px">Notice (FORM 12)</button>` : ''}
        ${f.sev === 'C' ? `<button class="btn red" data-f13="${f.key}" style="min-height:40px">Incident report (FORM 13)</button>` : ''}</div></div>`; };
  const auto = all.filter(f => f.auto);
  v.innerHTML = `<div class="card"><b>Findings from the checklist</b><p class="muted" style="margin:4px 0 0">Rated by the severity matrix. Use the follow-up status and after photos when you re-inspect.</p></div>
    ${auto.map(f => `<div class="card issue sv-${f.sev}" data-fx="${f.key}"><div class="row"><span class="pill sev-${f.sev}">${SEV[f.sev].name}</span><span class="muted grow">Item ${f.n} · due ${esc(dueTxtOf(r, f.sev))}</span>${f.status === 'corrected' ? '<span class="pill ok">Corrected</span>' : ''}</div>
      <p style="margin:8px 0 2px">${esc(f.text)}</p><span class="law">${esc(f.law)}</span>
      <label class="f">Recommended corrective action</label><input class="t" data-f="reco" value="${esc(f.reco)}">
      <label class="f">Immediate action taken</label><input class="t" data-f="action" value="${esc(f.action)}">
      <label class="f">Follow-up form No. (FORM 12 / 13 / 23)</label><input class="t" data-f="follow" value="${esc(f.follow)}">${fuBlock(f)}</div>`).join('') || '<div class="empty">No findings from the checklist yet.</div>'}
    <h2 class="sec">Other findings (not in the checklist)</h2>
    ${r.issues.map((s, i) => { const f = all.find(x => x.key === 'x' + s.id) || { key: 'x' + s.id, sev: 'm' }; return `<div class="card issue sv-${f.sev}" data-i="${i}">
      <label class="f" style="margin-top:0">Finding</label><div class="microw"><textarea class="t" data-f="text" style="min-height:64px">${esc(s.text)}</textarea>${MIC}</div>
      <label class="f">Level (see Data → Severity matrix)</label><div class="chips" data-cls>${CLASS.map(c => `<button class="chip ${s.cls === c ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
      <label class="f">Legal basis</label><input class="t" data-f="law" value="${esc(s.law || '')}">
      <label class="f">Recommended corrective action</label><input class="t" data-f="reco" value="${esc(s.reco || '')}">
      <label class="f">Immediate action taken</label><input class="t" data-f="action" value="${esc(s.action || '')}">
      <label class="f">Follow-up form No.</label><input class="t" data-f="follow" value="${esc(s.follow || '')}">
      ${fuBlock(f)}<button class="btn light" style="margin-top:10px" data-del>Remove</button></div>`; }).join('')}
    <button class="btn block" id="addIs">+ Add another finding</button>`;
  bindMics(v);
  v.querySelectorAll('[data-fx]').forEach(c => { const k = c.dataset.fx; c.querySelectorAll('[data-f]').forEach(f => f.addEventListener('change', async () => { r.fx[k] = r.fx[k] || {}; r.fx[k][f.dataset.f] = f.value; await save(r); })); });
  v.querySelectorAll('[data-i]').forEach(c => {
    const s = r.issues[+c.dataset.i];
    c.querySelectorAll('[data-f]').forEach(f => f.addEventListener('change', async () => { s[f.dataset.f] = f.value; await save(r); }));
    c.querySelectorAll('[data-cls] .chip').forEach(b => b.onclick = async () => { s.cls = b.dataset.c; s.sev = { Observation: 'O', Minor: 'm', Major: 'M', Critical: 'C' }[s.cls]; await save(r); render(); });
    c.querySelector('[data-del]').onclick = () => confirmSheet('Remove this finding?', async () => { r.issues.splice(+c.dataset.i, 1); await save(r); render(); });
  });
  v.querySelectorAll('[data-fu]').forEach(g => g.querySelectorAll('.chip').forEach(b => b.onclick = async () => { const k = g.dataset.fu; r.fu[k] = { ...(r.fu[k] || {}), s: r.fu[k]?.s === b.dataset.s ? '' : b.dataset.s, date: stamp(new Date()) }; await save(r); const y = window.scrollY; await render(); window.scrollTo(0, y); }));
  v.querySelectorAll('[data-fun]').forEach(i => i.addEventListener('change', async () => { const k = i.dataset.fun; r.fu[k] = { ...(r.fu[k] || {}), note: i.value, date: stamp(new Date()) }; await save(r); }));
  v.querySelectorAll('[data-after]').forEach(b => b.onclick = () => takePhoto(r.id, 'after:' + b.dataset.after));
  v.querySelectorAll('[data-f12]').forEach(b => b.onclick = () => formSheet(r.id, b.dataset.f12, 12));
  v.querySelectorAll('[data-f13]').forEach(b => b.onclick = () => formSheet(r.id, b.dataset.f13, 13));
  $('addIs').onclick = async () => { r.issues.push({ id: uid(), item: '', text: '', cls: 'Minor', sev: 'm', law: '', action: '', reco: '', follow: '' }); await save(r); render(); };
}
function formSheet(roomId, key, n) {
  sheet(`<h2 class="sec" style="margin-top:0">${n === 12 ? 'Notice of Non-Compliance (FORM 12)' : 'Incident and Spill Report (FORM 13)'}</h2>
    <p class="muted">Filled in from this finding, its photos, and the area details, with blank lines for wet signatures.</p>
    <div class="row"><button class="btn grow" id="fmP">PDF</button><button class="btn ghost grow" id="fmD">Word (DOCX)</button></div>
    <button class="btn light block" style="margin-top:10px" data-close>Close</button>`, () => {
    const mk = () => n === 12 ? form12Model(roomId, key) : form13Model(roomId, key);
    $('fmP').onclick = () => runBuild(mk, 'pdf'); $('fmD').onclick = () => runBuild(mk, 'docx');
  });
}

// ---------- findings dashboard
async function renderDash(v) {
  clearChrome(); header('All findings', 'Open findings across every area', () => go('home'));
  const rooms = (await all('rooms')).map(normRoom), today = ymd(new Date());
  S.df = S.df || 'open';
  const rows = []; rooms.forEach(r => autoFindings(r).forEach(f => rows.push({ r, f, due: dueOf(r, f.sev) })));
  const open = rows.filter(x => x.f.status !== 'corrected');
  const over = open.filter(x => x.due && x.due < today);
  const pick = rows.filter(x => S.df === 'all' ? true : S.df === 'open' ? x.f.status !== 'corrected' : S.df === 'over' ? (x.f.status !== 'corrected' && x.due && x.due < today) : S.df === 'done' ? x.f.status === 'corrected' : x.f.sev === S.df && x.f.status !== 'corrected')
    .sort((a, b) => SEV_ORDER.indexOf(b.f.sev) - SEV_ORDER.indexOf(a.f.sev) || (a.due || '9').localeCompare(b.due || '9'));
  const cnt = k => open.filter(x => x.f.sev === k).length;
  v.innerHTML = `<div class="hero" style="grid-template-columns:repeat(4,1fr)"><div><b>${cnt('C')}</b><span>critical</span></div><div><b>${cnt('M')}</b><span>major</span></div><div><b>${cnt('m')}</b><span>minor</span></div><div><b>${over.length}</b><span>overdue</span></div></div>
    <div class="tabs">${[['open', 'Open'], ['over', 'Overdue'], ['C', 'Critical'], ['M', 'Major'], ['m', 'Minor'], ['O', 'Observations'], ['done', 'Corrected'], ['all', 'All']].map(([k, l]) => `<button data-df="${k}" class="${S.df === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${pick.map(({ r, f, due }) => `<button class="visit" data-room="${r.id}"><div class="row"><span class="pill sev-${f.sev}">${SEV[f.sev].name}</span>${f.status === 'corrected' ? '<span class="pill ok">Corrected</span>' : due && due < today ? '<span class="pill red">Overdue</span>' : ''}<span class="muted grow" style="text-align:right">${esc(dueTxtOf(r, f.sev))}</span></div>
      <b style="margin-top:6px">${esc(f.text)}</b><span class="muted">${esc(shortName(r.visitTitle))} – ${esc(r.name)}</span></button>`).join('') || '<div class="empty">Nothing here.</div>'}`;
  v.querySelectorAll('[data-df]').forEach(b => b.onclick = () => { S.df = b.dataset.df; render(); });
  v.querySelectorAll('[data-room]').forEach(b => b.onclick = () => go('room', { room: b.dataset.room, tab: 'issues' }));
}

// ---------- voice notes
const MIC = '<button type="button" class="mic" aria-label="Dictate">🎤</button>';
function bindMics(root) {
  root.querySelectorAll('.mic').forEach(b => b.onclick = () => {
    const f = b.previousElementSibling, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return toast('Tap the microphone on your keyboard to dictate into this field.', 3500);
    const rec = new SR(); rec.lang = 'en-PH'; rec.interimResults = false; rec.maxAlternatives = 1;
    b.classList.add('on'); toast('Listening…', 1500);
    rec.onresult = e => { const t = e.results[0][0].transcript; f.value = (f.value ? f.value.trim() + ' ' : '') + t; f.dispatchEvent(new Event('change', { bubbles: true })); };
    rec.onerror = () => toast('Voice input not available here; use the keyboard microphone.', 3500);
    rec.onend = () => b.classList.remove('on');
    try { rec.start(); } catch { b.classList.remove('on'); }
  });
}
const phoneUser = () => { try { return localStorage.getItem('lw_user') || ''; } catch { return ''; } };

// ---------- data screen
async function renderData(v) {
  clearChrome(); header('Data and backup', 'Everything is stored on this phone', () => go('home'));
  const rooms = await all('rooms'), photos = await all('photos');
  const bytes = photos.reduce((s, p) => s + (p.blob?.size || 0), 0);
  let est = ''; try { const e = await navigator.storage?.estimate?.(); if (e) est = `${(e.usage / 1048576).toFixed(0)} MB used of ${(e.quota / 1073741824).toFixed(1)} GB available`; } catch { }
  v.innerHTML = `<div class="card"><div class="kv"><span>Rooms</span><span>${rooms.length}</span><span>Photos</span><span>${photos.length} (${(bytes / 1048576).toFixed(1)} MB)</span></div><p class="muted">${esc(est)}</p></div>
    <h2 class="sec">This phone</h2>
    <div class="card"><label class="f" style="margin-top:0" for="pu">Name of the person using this phone (shown as “Assisted by” when records are merged)</label><input class="t" id="pu" value="${esc(phoneUser())}" placeholder="Leave blank on the PCO's phone"></div>
    <h2 class="sec">Registers and exports</h2>
    <div class="card"><b>Hazardous waste register</b><p class="muted" style="margin:2px 0 8px">All hazardous waste and chemical entries from every room, grouped by DAO 2013-22 code, for the generator registration and the SMR.</p>
      <div class="row"><button class="btn grow" id="hwP">PDF</button><button class="btn ghost grow" id="hwD">Word</button></div></div>
    <div class="card"><b>Campus map of inspection points</b><p class="muted" style="margin:2px 0 8px">Photos and drains plotted from GPS, with a north arrow and scale.</p>
      <button class="btn ghost block" id="mapB">Map image (JPEG)</button></div>
    <div class="card"><b>Excel workbook</b><p class="muted" style="margin:2px 0 8px">Rooms, checklist answers, findings with status, inventories, drains, air sources, and the photo log.</p>
      <button class="btn ghost block" id="xlsB">Export to Excel (.xlsx)</button></div>
    <h2 class="sec">Severity matrix</h2>
    <div class="card">${MATRIX.map(([l, d, t]) => `<p style="margin:0 0 10px"><span class="pill ${l === 'Critical' || l === 'Major' ? 'red' : l === 'Minor' ? 'amber' : ''}">${l}</span> ${esc(d)}${t ? ` <b>${esc(t)}</b>` : ''}</p>`).join('')}</div>
    <h2 class="sec">Summary of findings (all areas)</h2>
    <div class="row"><button class="btn grow" id="sumP">PDF</button><button class="btn ghost grow" id="sumD">Word (DOCX)</button></div>
    <h2 class="sec">Backup</h2>
    <p class="muted">Back up at the end of each inspection day. The ZIP holds all photos (with GPS in the files) and the data, and can be restored on this or another phone.</p>
    <button class="btn ghost block" id="bk">Back up everything (ZIP)</button>
    <button class="btn light block" style="margin-top:10px" id="rs">Restore from a backup ZIP</button>
    <button class="btn light block" style="margin-top:10px" id="mg">Merge records from another phone (its backup ZIP)</button>
    <p class="muted">To work with an assistant: the assistant inspects other buildings on their phone, makes a backup ZIP, and sends it to you. Merge it here; rooms, photos, and findings are added to yours.</p>
    <h2 class="sec">Keep data safe</h2>
    <p class="muted">Do not clear Chrome’s site data for this app. Install it from Chrome’s menu (<b>Add to Home screen</b>) so Android keeps its storage.</p>`;
  $('sumP').onclick = () => buildSummary('pdf'); $('sumD').onclick = () => buildSummary('docx');
  $('bk').onclick = backup;
  $('rs').onclick = () => { RESTORE_MERGE = false; const f = $('restoreFile'); f.value = ''; f.click(); };
  $('mg').onclick = () => { RESTORE_MERGE = true; const f = $('restoreFile'); f.value = ''; f.click(); };
  $('pu').addEventListener('change', e => { try { localStorage.setItem('lw_user', e.target.value.trim()); } catch { } toast('Saved'); });
  $('hwP').onclick = () => runBuild(hwModel, 'pdf'); $('hwD').onclick = () => runBuild(hwModel, 'docx');
  $('mapB').onclick = async () => { const rooms = (await all('rooms')).map(normRoom); const im = await mapImage(rooms, await all('photos'), 'All inspected areas'); if (!im) return toast('No GPS points yet'); saveFile(new Blob([im.bytes], { type: 'image/jpeg' }), 'LIMPYO_Walk_Campus_Map.jpg'); };
  $('xlsB').onclick = async () => { try { saveFile(await exportExcel(), `LIMPYO_Walk_Data_${ymd(new Date())}.xlsx`); } catch (e) { toast('Export failed: ' + e.message); } };
}

// ------------------------------------------------------------------ sheets / dialogs / files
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
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
async function saveNative(name, blob, share) {
  const Pl = window.Capacitor.Plugins, b64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
  let uri = null;
  try { uri = (await Pl.Filesystem.writeFile({ path: 'LIMPYO Walk/' + name, data: b64, directory: 'DOCUMENTS', recursive: true })).uri; toast('Saved to Documents/LIMPYO Walk: ' + name, 3500); }
  catch (e) { uri = (await Pl.Filesystem.writeFile({ path: name, data: b64, directory: 'CACHE' })).uri; }
  if (share) { try { await Pl.Share.share({ title: name, files: [uri], dialogTitle: name }); } catch (e) { } }
}
async function shareOrDownload(files) {
  if (NATIVE && window.Capacitor.Plugins?.Filesystem) { for (const f of files) await saveNative(f.name, f, true); return; }
  try { if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, title: files[0].name }); return; } }
  catch (e) { if (e.name === 'AbortError') return; }
  for (const f of files) dl(f, f.name);
}
function dl(blob, name) {
  if (NATIVE && window.Capacitor.Plugins?.Filesystem) { saveNative(name, blob, false).catch(() => toast('Could not save the file')); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function saveFile(blob, name) {
  sheet(`<h2 class="sec" style="margin-top:0">${esc(name)}</h2><p class="muted">${(blob.size / 1048576).toFixed(2)} MB</p>
    <div class="row"><button class="btn ghost grow" id="fdl">Download</button><button class="btn grow" id="fsh">Share…</button></div>
    <button class="btn light block" style="margin-top:10px" data-close>Close</button>`, () => {
    const f = new File([blob], name, { type: blob.type });
    $('fdl').onclick = () => dl(f, name);
    $('fsh').onclick = () => shareOrDownload([f]);
  });
}

// ------------------------------------------------------------------ photo stamp
async function loadBitmap(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { return await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); }); }
}
function fit(g, s, max) { if (g.measureText(s).width <= max) return s; while (s.length > 4 && g.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; }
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
  g.fillText(fit(g, `P-${pad(no)}  •  ${room.visitShort}  –  ${room.name}`, W - x * 2), x, H - band + band * 0.32);
  g.font = `500 ${Math.round(fs * 0.86)}px system-ui, sans-serif`;
  g.fillText(fit(g, `${stamp(when)}  •  ${latTxt(fix?.lat, fix?.lon, fix?.acc)}  •  CTU Tuburan PCO`, W - x * 2), x, H - band + band * 0.72);
  const blob0 = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
  const blob = await withExif(blob0, when, fix);
  const t = document.createElement('canvas'), tk = 360 / Math.max(W, H); t.width = Math.round(W * tk); t.height = Math.round(H * tk);
  t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  return { blob, thumb: t.toDataURL('image/jpeg', 0.72), w: W, h: H };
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
// ------------------------------------------------------------------ backup / restore
async function backup() {
  toast('Preparing backup…');
  const rooms = await all('rooms'), photos = await all('photos'), visits = await all('visits'), meta = await all('meta');
  const files = [{ name: 'data.json', data: JSON.stringify({ app: 'LIMPYO Walk', version: 2, exported: stamp(new Date()), visits, meta, rooms,
    photos: photos.map(({ blob, ...p }) => ({ ...p, file: `photos/${p.id}.jpg` })) }, null, 1) }];
  const names = {};
  for (const p of photos) { files.push({ name: `photos/${p.id}.jpg`, data: p.blob }); const r = rooms.find(x => x.id === p.roomId); if (r) names[p.id] = photoName(r, p); }
  files.push({ name: 'photo_names.csv', data: 'file,name,timestamp,latitude,longitude,accuracy_m,caption\n' + photos.map(p => [p.id + '.jpg', names[p.id] || '', p.ts, p.lat ?? '', p.lon ?? '', p.acc != null ? Math.round(p.acc) : '', `"${(p.caption || '').replace(/"/g, '""')}"`].join(',')).join('\n') });
  saveFile(await makeZip(files), `LIMPYO_Walk_Backup_${stamp(new Date()).replace(/[: ]/g, '-').slice(0, 16)}.zip`);
}
let RESTORE_MERGE = false;
async function restore(file) {
  try {
    const z = await readZip(file); if (!z['data.json']) throw new Error('data.json missing');
    const d = JSON.parse(new TextDecoder().decode(z['data.json'])), merge = RESTORE_MERGE;
    confirmSheet(merge ? `Merge ${d.rooms.length} rooms and ${d.photos.length} photos from the other phone (${d.exported})? Your own records are kept; a room recorded on both phones keeps the newer version.`
      : `Restore ${d.rooms.length} rooms and ${d.photos.length} photos from ${d.exported}? Records with the same ID on this phone are replaced; others are kept.`, async () => {
      for (const x of d.visits || []) if (!merge || !(await get('visits', x.id))) await put('visits', x);
      for (const x of d.meta || []) {
        const cur = merge ? await get('meta', x.id) : null;
        if (!cur) { await put('meta', x); continue; }
        const out = { ...x, ...cur };
        for (const k of Object.keys(x)) if (cur[k] == null || cur[k] === '') out[k] = x[k];
        out.roomList = [...new Set([...(cur.roomList || []), ...(x.roomList || [])])]; out.roomTypes = { ...(x.roomTypes || {}), ...(cur.roomTypes || {}) };
        if (cur.incharge && x.incharge && cur.incharge !== x.incharge) out.incharge = [...new Set((cur.incharge + '\n' + x.incharge).split('\n').map(t => t.trim()).filter(Boolean))].join('\n');
        await put('meta', out);
      }
      let nr = 0, np = 0;
      for (const r of d.rooms) { const cur = merge ? await get('rooms', r.id) : null; if (!cur || (r.updated || 0) >= (cur.updated || 0)) { await put('rooms', r); nr++; } }
      for (const p of d.photos) { if (merge && await get('photos', p.id)) continue; const data = z[p.file]; if (!data) continue; const { file: _f, ...rest } = p; await put('photos', { ...rest, blob: new Blob([data], { type: 'image/jpeg' }) }); np++; }
      toast(merge ? `Merged ${nr} rooms and ${np} photos` : 'Backup restored', 3500); go('home');
    });
  } catch (e) { toast('Restore failed: ' + e.message, 4000); }
}

// ------------------------------------------------------------------ report model (shared by PDF and DOCX)
const ansTxt = v => v === 'Y' ? 'Yes' : v === 'N' ? 'No' : v === 'NA' ? 'N/A' : '—';
const C = (t, o = {}) => Object.assign({ t: String(t ?? '') }, o);
const t12 = s => { if (!s) return ''; const [h, m] = s.split(':').map(Number); return `${(h % 12) || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
async function reportNo(visitId) { const vs = await allVisits(); return `PCO-BIR-2027-${pad(vs.findIndex(v => v.id === visitId) + 1)}`; }

async function visitModel(visitId) {
  const x = await getVisit(visitId), m = await getMeta(x), no = await reportNo(visitId);
  const rooms = (await byIndex('rooms', 'visit', visitId)).map(normRoom).sort((a, b) => a.created - b.created);
  const allPh = await all('photos');
  const B = [];
  const inch = (m.incharge || '').split('\n').map(s => s.trim()).filter(Boolean);
  const inchAll = inch.length ? inch : [...new Set(rooms.map(r => r.info.incharge).filter(Boolean))];
  const list = Array.isArray(m.roomList) ? m.roomList : [...(x.rooms || [])];
  const notIn = list.filter(n => !rooms.some(z => (z.listName || z.name) === n));
  const weather = [...new Set(rooms.map(r => r.info.weather).filter(Boolean))].join('; ');
  B.push({ t: 'title', text: 'BASELINE ENVIRONMENTAL INSPECTION REPORT', sub: `Report No. ${no}  ·  Reference: Memo PCO-2026-003` });
  B.push({ t: 'h', text: 'I. GENERAL INFORMATION' });
  B.push({ t: 'kv', rows: [['Area / office inspected', x.title], ['Head / supervisor', [m.headName, m.headPos].filter(Boolean).join(', ')], ['Laboratory / shop in-charge', inchAll.join('; ') || '—'],
    ['Date of inspection', fmtDate(m.date) || '—'], ['Time in – time out', `${t12(m.timeIn) || '—'} – ${t12(m.timeOut) || '—'}`], ['Inspected by', `${PCO[0]}, ${PCO[1]}`], ...([...new Set(rooms.map(r => r.by).filter(Boolean))].length ? [['Assisted by', [...new Set(rooms.map(r => r.by).filter(Boolean))].join('; ')]] : []),
    ['Other persons present', m.present || '—'], ['Rooms / areas covered', `${rooms.length}${list.length ? ` of ${list.length} listed` : ''}: ` + (rooms.map((r, i) => `${i + 1}. ${r.name}`).join('   ') || '—')], ['Not inspected', notIn.join('; ') || 'None'], ['Weather', weather || '—']] });
  B.push({ t: 'h', text: 'II. PURPOSE AND LEGAL BASIS' });
  B.push({ t: 'p', text: m.purpose || DEFAULT_PURPOSE });
  B.push({ t: 'p', text: 'The inspection was conducted with reference to the following:' });
  B.push({ t: 'table', widths: [1.3, 6], head: ['Reference', 'Coverage'], rows: LAWS.map(([a, b]) => [C(a, { b: true }), b]) });

  // III summary
  const sc = k => rooms.reduce((n, r) => n + autoFindings(r).filter(f => f.sev === k).length, 0);
  const rating = m.rating || autoRating(rooms);
  const insDate = m.date || ymd(new Date());
  const dueTxt = k => { const d = SEV[k].due; if (d === 1) return 'Immediately'; if (!d) return 'Next inspection'; const [y, mo, da] = insDate.split('-').map(Number); return fmtDate(ymd(new Date(y, mo - 1, da + d))); };
  B.push({ t: 'h', text: 'III. SUMMARY OF FINDINGS' });
  B.push({ t: 'kv', rows: [['Overall rating', rating], ['Findings', `${sc('C')} critical  ·  ${sc('M')} major  ·  ${sc('m')} minor  ·  ${sc('O')} observation(s)`],
    ['Inventories', `${rooms.reduce((n, r) => n + r.hw.length, 0)} hazardous waste / chemical entries  ·  ${rooms.reduce((n, r) => n + r.wq.length, 0)} drains or outfalls  ·  ${rooms.reduce((n, r) => n + r.air.length, 0)} air / noise sources`],
    ['Photos', `${allPh.filter(p => rooms.some(r => r.id === p.roomId)).length} geotagged photos`]] });
  B.push({ t: 'table', widths: [2.6, 1.8, 0.9, 1, 0.7, 0.7, 0.7, 0.8], head: ['Room / area', 'Type', 'Items checked', 'Compliant', 'Obs.', 'Minor', 'Major', 'Critical'],
    rows: rooms.map(r => { const its = itemsOf(r), res = its.map(it => resultOf(it, r.ans[it.id])), f = autoFindings(r), n = k => f.filter(x => x.sev === k).length;
      return [r.name, typeName(r), String(res.filter(x => x && x !== 'na').length), String(res.filter(x => x === 'ok').length), String(n('O')), String(n('m')), C(String(n('M')), { b: n('M') > 0, red: n('M') > 0 }), C(String(n('C')), { b: n('C') > 0, red: n('C') > 0 })]; }) });
  B.push({ t: 'p', i: true, size: 8, text: 'Findings are rated with the PCO severity matrix (Annex A): Critical – act immediately; Major – correct within 7 days; Minor – within 30 days; Observation – for the baseline.' });

  // IV details per room
  B.push({ t: 'h', text: 'IV. DETAILED FINDINGS BY ROOM' });
  rooms.forEach((r, ri) => {
    const nPh = allPh.filter(p => p.roomId === r.id).length;
    B.push({ t: 'sub', text: `IV.${ri + 1}  ${r.name}` });
    B.push({ t: 'kv', rows: [['Type of area', typeName(r)], ['In-charge', r.info.incharge || '—'], ['Photos', String(nPh)]] });
    B.push({ t: 'p', text: `**Baseline condition.** ${r.baseline || 'Not described.'}` });
    if (r.sketch) B.push({ t: 'p', text: `**Layout notes.** ${r.sketch}` });
    const ph = allPh.filter(p => p.roomId === r.id);
    B.push({ t: 'table', widths: [0.4, 2.2, 2.9, 1.5, 1], head: ['No.', 'Item checked', 'What was found', 'Legal basis', 'Result'],
      rows: itemsOf(r).map((it, i) => { const a = r.ans[it.id] || {}, res = resultOf(it, a), pn = ph.filter(p => p.item === it.id).map(p => 'P-' + pad(p.no)).join(', ');
        const found = a.o == null ? 'Not checked' : a.o === -1 ? 'Not applicable' : [it.opts[a.o][0], a.count ? `${it.count}: ${a.count}` : '', a.harm ? 'harm or active release seen' : '', a.note, pn ? `photo ${pn}` : ''].filter(Boolean).join('; ');
        const lab = !res ? '—' : res === 'ok' ? 'Compliant' : res === 'na' ? 'N/A' : SEV[res].name;
        return [String(i + 1), it.q, found, it.law, C(lab, { b: res && res !== 'ok' && res !== 'na', red: res === 'M' || res === 'C' })]; }) });
    if (r.hw.length) B.push({ t: 'table', caption: 'Hazardous waste and chemical inventory (RA 6969; DAO 2013-22)', widths: [0.4, 2.4, 0.8, 1, 1.1, 1, 0.75, 1.6],
      head: ['No.', 'Waste / chemical', 'Code', 'PCL / CCO', 'Quantity', 'Container', 'Labeled', 'Storage / age / remarks'],
      rows: r.hw.map((e, i) => [String(i + 1), e.waste, e.code, e.flag, e.qty, e.container, C(e.label, { red: e.label === 'No', b: e.label === 'No' }), [e.storage, e.since, e.remarks].filter(Boolean).join('; ')]) });
    if (r.wq.length) B.push({ t: 'table', caption: 'Drains, sinks, and outfalls (RA 9275; DAO 2016-08)', widths: [0.4, 1.5, 1.1, 1.3, 2.3, 2.2],
      head: ['No.', 'ID / type', 'Discharges to', 'Water', 'Observations', 'GPS'],
      rows: r.wq.map((e, i) => [String(i + 1), [e.label, e.kind].filter(Boolean).join(' – '), e.receives, [e.color, e.odor ? 'odor ' + e.odor.toLowerCase() : ''].filter(Boolean).join(', '),
        C([e.sheen === 'Yes' ? 'oil / grease sheen' : '', e.foam === 'Yes' ? 'foam or solids' : '', e.flow === 'Yes' ? 'flowing' : 'not flowing', e.remarks].filter(Boolean).join('; '), { red: e.sheen === 'Yes' || e.foam === 'Yes' }), e.lat != null ? latTxt(e.lat, e.lon, e.acc) : '—']) });
    if (r.air.length) B.push({ t: 'table', caption: 'Air emission and noise sources (RA 8749; DAO 2000-81)', widths: [0.4, 1.7, 1.3, 1, 1.1, 0.9, 2.4],
      head: ['No.', 'Source', 'Capacity', 'Fuel', 'Hours', 'Smoke', 'Control device / remarks'],
      rows: r.air.map((e, i) => [String(i + 1), e.source, e.capacity, e.fuel, e.hours, C(e.smoke, { red: e.smoke === 'Dark', b: e.smoke === 'Dark' }), [e.control, e.remarks].filter(Boolean).join('; ')]) });
  });
  if (!rooms.length) B.push({ t: 'p', text: 'No room has been recorded for this area yet.' });

  // V findings
  B.push({ t: 'h', text: 'V. FINDINGS AND RECOMMENDED ACTIONS' });
  const allF = []; rooms.forEach(r => autoFindings(r).forEach(f => allF.push({ r, f })));
  allF.sort((a, b) => SEV_ORDER.indexOf(b.f.sev) - SEV_ORDER.indexOf(a.f.sev));
  if (allF.length) B.push({ t: 'table', widths: [0.4, 1.15, 2.2, 1.05, 1.25, 1.7, 1.1, 0.9, 0.85], head: ['No.', 'Room', 'Finding', 'Level', 'Legal basis', 'Recommended action', 'Action taken / follow-up', 'Target', 'Status'],
    rows: allF.map(({ r, f }, i) => [String(i + 1), r.name, f.text, C(SEV[f.sev].name, { b: true, red: f.sev === 'M' || f.sev === 'C' }), f.law || '', f.reco || '', [f.action, f.follow].filter(Boolean).join('; '), dueTxt(f.sev), C(statusTxt(f.status), { b: f.status === 'corrected' })]) });
  else B.push({ t: 'p', text: 'No findings were recorded.' });
  B.push({ t: 'h', text: 'VI. RECOMMENDATIONS' });
  B.push({ t: 'p', text: m.recs || '—' });

  // VII photos
  const photos = [];
  for (const r of rooms) for (const p of allPh.filter(p => p.roomId === r.id).sort((a, b) => a.no - b.no)) photos.push({ r, p });
  B.push({ t: 'h', text: 'VII. PHOTO DOCUMENTATION' });
  if (photos.length) {
    B.push({ t: 'table', widths: [0.7, 1.6, 1.3, 2.4, 2.2, 0.8], head: ['Photo', 'Room', 'Date / time', 'What the photo shows', 'GPS (latitude, longitude, accuracy)', 'Finding'],
      rows: photos.map(({ r, p }) => [`P-${pad(p.no)}`, r.name, p.ts, [p.caption || itemsOf(r).find(i => i.id === p.item)?.q, p.facing].filter(Boolean).join(' – '), latTxt(p.lat, p.lon, p.acc), C(p.finding === 'Issue' ? 'Finding' : p.finding, { red: p.finding !== 'OK' })]) });
    const items = [];
    for (const { r, p } of photos) items.push({ bytes: new Uint8Array(await p.blob.arrayBuffer()), w: p.w, h: p.h, cap: `${r.name} · P-${pad(p.no)}${p.caption ? ' – ' + p.caption : ''}`, meta: `${p.ts} · ${latTxt(p.lat, p.lon, p.acc)}` });
    B.push({ t: 'photos', items });
  } else B.push({ t: 'p', text: 'No photos were taken.' });

  // VIII signatures
  B.push({ t: 'h', text: 'VIII. SIGNATURES' });
  B.push({ t: 'p', keep: true, size: 8.5, i: true, text: 'The persons below confirm that this report reflects the conditions observed during the inspection.' });
  const sig = [{ label: 'Inspected by:', name: PCO[0], pos: PCO[1] }];
  (inchAll.length ? inchAll : ['']).forEach(n => sig.push({ label: 'Conforme:', name: n.toUpperCase(), pos: 'Laboratory / Shop In-charge' }));
  sig.push({ label: 'Noted by:', name: (m.headName || '').toUpperCase(), pos: m.headPos || 'Head of Office' });
  sig.push({ label: 'Approved by:', name: CD[0], pos: CD[1] });
  B.push({ t: 'sigs', items: sig });
  const mp = await mapImage(rooms, allPh, x.title);
  if (mp) { B.push({ t: 'h', text: 'ANNEX B. LOCATION MAP OF INSPECTION POINTS' }); B.push({ t: 'img', ...mp, cap: 'Photo points (P-numbers) and drains or outfalls (OF) plotted from the phone GPS. Positions are approximate (see the accuracy of each photo).' }); }
  B.push({ t: 'h', text: 'ANNEX A. SEVERITY MATRIX USED IN THIS REPORT' });
  B.push({ t: 'table', widths: [1.1, 5, 1.3], head: ['Level', 'When it applies', 'Correct within'], rows: MATRIX.map(([a, b, c]) => [C(a, { b: true }), b, c]) });
  return { title: `Baseline Environmental Inspection Report – ${x.title}`, no, file: `${no}_${slug(x.title)}`, blocks: B };
}
async function summaryModel() {
  const visits = await allVisits(), rooms = (await all('rooms')).map(normRoom), metas = await all('meta'), photos = await all('photos');
  const B = [{ t: 'title', text: 'PRELIMINARY INSPECTION AND WALK-THROUGH: SUMMARY OF FINDINGS', sub: 'Memo PCO-2026-003  ·  January 6, 7, 11, and 12, 2027' }];
  B.push({ t: 'h', text: 'I. AREAS INSPECTED' });
  const rows = [];
  for (const [i, v] of visits.entries()) {
    const rs = rooms.filter(r => r.visitId === v.id), m = metas.find(y => y.id === v.id) || {};
    const n = c => rs.reduce((k, r) => k + autoFindings(r).filter(f => f.cls === c).length, 0);
    rows.push([`PCO-BIR-2027-${pad(i + 1)}`, v.title, fmtDate(m.date || v.date), String(rs.length), rs.length ? (m.rating || autoRating(rs)) : 'Not yet inspected',
      C(String(n('Critical')), { red: n('Critical') > 0, b: n('Critical') > 0 }), C(String(n('Major')), { red: n('Major') > 0, b: n('Major') > 0 }), String(n('Minor')), String(n('Observation')), String(photos.filter(p => rs.some(r => r.id === p.roomId)).length)]);
  }
  B.push({ t: 'table', widths: [1.3, 2.5, 1.2, 0.6, 1.2, 0.6, 0.6, 0.6, 0.6, 0.6], head: ['Report No.', 'Area', 'Date', 'Rooms', 'Rating', 'Crit.', 'Major', 'Minor', 'Obs.', 'Photos'], rows });
  B.push({ t: 'h', text: 'II. ALL FINDINGS' });
  const fr = []; let k = 0;
  for (const v of visits) for (const r of rooms.filter(r => r.visitId === v.id).sort((a, b) => a.created - b.created)) for (const f of autoFindings(r))
    fr.push([String(++k), `${shortName(v.title)} – ${r.name}`, f.text, C(SEV[f.sev].name, { b: true, red: f.sev === 'M' || f.sev === 'C' }), f.law || '', [f.reco, f.follow].filter(Boolean).join('; '), SEV[f.sev].due === 1 ? 'Immediately' : SEV[f.sev].due ? `${SEV[f.sev].due} days` : 'Next inspection']);
  if (fr.length) B.push({ t: 'table', widths: [0.4, 1.8, 2.6, 0.9, 1.4, 2, 1], head: ['No.', 'Area / room', 'Finding', 'Class', 'Legal basis', 'Recommended action / follow-up', 'Target'], rows: fr });
  else B.push({ t: 'p', text: 'No findings recorded yet.' });
  const mp = await mapImage(rooms, photos, 'All inspected areas');
  if (mp) { B.push({ t: 'h', text: 'III. CAMPUS MAP OF INSPECTION POINTS' }); B.push({ t: 'img', ...mp, cap: 'Photo points and drains or outfalls plotted from the phone GPS.' }); }
  B.push({ t: 'h', text: 'IV. SIGNATURES' });
  B.push({ t: 'sigs', items: [{ label: 'Prepared by:', name: PCO[0], pos: PCO[1] }, { label: 'Approved by:', name: CD[0], pos: CD[1] }] });
  return { title: 'Summary of Findings – Preliminary Inspection and Walk-Through', no: 'PCO-BIR-2027 Summary', file: 'PCO-BIR-2027_Summary_of_Findings', blocks: B };
}
// ---------- numbering for notices and incident reports
async function nextNo(kind) { const c = await get('meta', '_ctr') || { id: '_ctr', car: 0, inc: 0 }; c[kind] = (c[kind] || 0) + 1; await put('meta', c); return c[kind]; }
async function findingCtx(roomId, key) {
  const r = normRoom(await get('rooms', roomId)), x = await getVisit(r.visitId), m = await getMeta(x);
  const f = autoFindings(r).find(z => z.key === key); if (!f) throw new Error('Finding not found');
  const ph = (await byIndex('photos', 'room', r.id)).sort((a, b) => a.no - b.no);
  const itemKey = f.auto ? f.key : null, evid = ph.filter(p => p.item === itemKey || p.item === 'after:' + key);
  const store = f.auto ? (r.fx[key] = r.fx[key] || {}) : r.issues.find(s => 'x' + s.id === key);
  return { r, x, m, f, evid, store };
}
const photoItems = (list, label) => Promise.all(list.map(async p => ({ bytes: new Uint8Array(await p.blob.arrayBuffer()), w: p.w, h: p.h, cap: `${label ? label + ' · ' : ''}P-${pad(p.no)}${p.caption ? ' – ' + p.caption : ''}`, meta: `${p.ts} · ${latTxt(p.lat, p.lon, p.acc)}` })));
async function form12Model(roomId, key) {
  const { r, x, m, f, evid, store } = await findingCtx(roomId, key);
  if (!store.car) { store.car = `CAR-2027-${String(await nextNo('car')).padStart(3, '0')}`; await save(r); }
  const before = evid.filter(p => !String(p.item).startsWith('after:')), B = [];
  B.push({ t: 'title', text: 'NOTICE OF NON-COMPLIANCE AND CORRECTIVE ACTION REQUEST', sub: `CTUTC-PCO-FORM 12  ·  ${store.car}` });
  B.push({ t: 'kv', rows: [['CAR No.', store.car], ['Date issued', fmtDate(ymd(new Date()))], ['Issued to', [m.headName, m.headPos].filter(Boolean).join(', ') || '—'],
    ['Area / office', `${x.title} – ${r.name}`], ['Policy and section violated', f.law || '—'], ['Level', `${SEV[f.sev].name} (${SEV[f.sev].act})`],
    ['Responsible party (person / unit)', r.info.incharge || '—'], ['Related FORM 13 / 23 No.', f.follow || '—'], ['Inspection reference', `${await reportNo(x.id)}; inspected ${r.started}`]] });
  B.push({ t: 'h', text: 'A. FINDING / DESCRIPTION OF NON-COMPLIANCE' }); B.push({ t: 'p', text: f.text });
  B.push({ t: 'p', text: `**Evidence.** ${before.length ? before.map(p => `photo P-${pad(p.no)} (${p.ts}; ${latTxt(p.lat, p.lon, p.acc)})`).join('; ') : 'see the inspection report'}.` });
  B.push({ t: 'h', text: 'B. HARM CAUSED' }); B.push({ t: 'p', text: f.harm ? '[X] Harm or an active release was observed at the time of inspection. Describe it in A and attach FORM 13; serious harm requires FORM 23.' : '[ ] No harm or active release was observed at the time of inspection.' });
  B.push({ t: 'h', text: 'C. IMMEDIATE CORRECTION TAKEN' }); B.push({ t: 'p', text: f.action || '____________________________________________________________________________' });
  B.push({ t: 'h', text: 'D. ROOT CAUSE AND CORRECTIVE ACTION PLAN (to be filled in by the area)' }); B.push({ t: 'p', text: '____________________________________________________________________________\n____________________________________________________________________________\n____________________________________________________________________________' });
  B.push({ t: 'h', text: 'E. REMEDY REQUIRED' }); B.push({ t: 'p', text: f.reco || '—' });
  B.push({ t: 'kv', rows: [['Target completion date', dueTxtOf(r, f.sev)], ['Responsible person', '______________________________'], ['Estimated cost / paid or borne by', '______________________________']] });
  B.push({ t: 'h', text: 'F. VERIFICATION ON SITE (PCO)' }); B.push({ t: 'p', text: 'Date of site check: ________________   Before-and-after photo nos.: ________________\n[ ] Effective / Closed      [ ] Not effective – re-issue / escalate' });
  if (before.length) { B.push({ t: 'h', text: 'PHOTO EVIDENCE' }); B.push({ t: 'photos', items: await photoItems(before) }); }
  B.push({ t: 'sigs', items: [{ label: 'Issued by:', name: PCO[0], pos: PCO[1] }, { label: 'Received by (Unit Head):', name: (m.headName || '').toUpperCase(), pos: m.headPos || '' }, { label: 'Verified by (PCO):', name: PCO[0], pos: PCO[1] }] });
  return { title: `Notice of Non-Compliance ${store.car}`, no: `CTUTC-PCO-FORM 12 · ${store.car}`, file: `${store.car}_FORM12_${slug(r.name)}`, blocks: B };
}
async function form13Model(roomId, key) {
  const { r, x, m, f, evid, store } = await findingCtx(roomId, key);
  if (!store.inc) { store.inc = `IR-2027-${String(await nextNo('inc')).padStart(3, '0')}`; await save(r); }
  const before = evid.filter(p => !String(p.item).startsWith('after:')), g = before.find(p => p.lat != null), B = [];
  B.push({ t: 'title', text: 'ENVIRONMENTAL INCIDENT AND SPILL REPORT', sub: `CTUTC-PCO-FORM 13  ·  ${store.inc}` });
  B.push({ t: 'kv', rows: [['Incident No.', store.inc], ['Date and time discovered', before[0]?.ts || r.started], ['Exact location', `${x.title} – ${r.name}${g ? `; ${latTxt(g.lat, g.lon, g.acc)}` : ''}`],
    ['Reported by', `${PCO[0]}, ${PCO[1]}`], ['Activity / source', f.q || '—'], ['What was found', f.text], ['Estimated quantity', f.count || '______________'],
    ['Suspected responsible party', r.info.incharge || '______________'], ['Persons affected / injured', '______________']] });
  B.push({ t: 'h', text: 'A. CONDITION OF THE AREA BEFORE THE INCIDENT (baseline)' }); B.push({ t: 'p', text: r.baseline || 'Not described in the inspection record.' });
  B.push({ t: 'h', text: 'B. HARM OBSERVED' }); B.push({ t: 'p', text: f.harm ? '[X] Harm or active release observed at the time of inspection.' : '[ ] Not observed at the time of inspection.' });
  B.push({ t: 'h', text: 'RESPONSE STEPS TAKEN' });
  B.push({ t: 'table', widths: [0.5, 4.2, 0.8, 2.5], head: ['No.', 'Step', 'Done', 'Remarks'], rows: ['STOP the activity', 'ISOLATE the area', 'INFORM the supervisor, PCO, and Safety Officer', 'CONSULT the Safety Data Sheet', 'PROTECT with PPE', 'CONTROL with the spill kit', 'PREVENT entry to drains', 'COLLECT contaminated materials', 'REPORT injuries or releases', 'DOCUMENT the incident'].map((t, i) => [String(i + 1), t, '[ ]', i === 0 && f.action ? f.action : '']) });
  B.push({ t: 'h', text: 'C. ROOT CAUSE, WASTE GENERATED BY CLEAN-UP, AND CORRECTIVE ACTION' }); B.push({ t: 'p', text: '____________________________________________________________________________\n____________________________________________________________________________' });
  B.push({ t: 'p', text: '**For PCO use.** Reportable to DENR-EMB within 24 hours (DAO 2014-02)?  [ ] Yes – report filed on ____________  [ ] No.   Remedy needed?  [ ] None  [ ] Clean-up only  [ ] Restoration or cost recovery – open FORM 23 No. ________' });
  if (before.length) { B.push({ t: 'h', text: 'PHOTO EVIDENCE' }); B.push({ t: 'photos', items: await photoItems(before) }); }
  B.push({ t: 'sigs', items: [{ label: 'Reported by:', name: PCO[0], pos: PCO[1] }, { label: 'Received by (area in-charge):', name: (r.info.incharge || '').toUpperCase(), pos: 'Laboratory / Shop / Area In-charge' },
    { label: 'Noted by:', name: (m.headName || '').toUpperCase(), pos: m.headPos || '' }, { label: 'Approved by:', name: CD[0], pos: CD[1] }] });
  return { title: `Incident Report ${store.inc}`, no: `CTUTC-PCO-FORM 13 · ${store.inc}`, file: `${store.inc}_FORM13_${slug(r.name)}`, blocks: B };
}
async function followupModel(visitId) {
  const x = await getVisit(visitId), m = await getMeta(x), no = await reportNo(visitId);
  const rooms = (await byIndex('rooms', 'visit', visitId)).map(normRoom).sort((a, b) => a.created - b.created), allPh = await all('photos');
  const rows = []; rooms.forEach(r => autoFindings(r).forEach(f => rows.push({ r, f })));
  const lastFu = rows.map(({ r, f }) => fuOf(r, f.key).date).filter(Boolean).sort().pop();
  const n = s => rows.filter(({ f }) => (f.status || '') === s).length;
  const B = [{ t: 'title', text: 'FOLLOW-UP INSPECTION REPORT', sub: `Report No. ${no}-FU  ·  Reference: Memo PCO-2026-003` }];
  B.push({ t: 'h', text: 'I. GENERAL INFORMATION' });
  B.push({ t: 'kv', rows: [['Area / office', x.title], ['Head / supervisor', [m.headName, m.headPos].filter(Boolean).join(', ')], ['Baseline inspection', fmtDate(m.date) || '—'], ['Follow-up inspection', lastFu ? lastFu.slice(0, 16) : 'Not yet done'], ['Inspected by', `${PCO[0]}, ${PCO[1]}`]] });
  B.push({ t: 'h', text: 'II. STATUS OF FINDINGS' });
  B.push({ t: 'kv', rows: [['Corrected', String(n('corrected'))], ['Still open (re-inspected)', String(n('open'))], ['Not yet re-inspected', String(n(''))]] });
  rows.sort((a, b) => SEV_ORDER.indexOf(b.f.sev) - SEV_ORDER.indexOf(a.f.sev));
  B.push({ t: 'table', widths: [0.4, 1.3, 2.6, 1, 1.1, 1, 2], head: ['No.', 'Room', 'Finding', 'Level', 'Due', 'Status', 'Follow-up note'],
    rows: rows.map(({ r, f }, i) => [String(i + 1), r.name, f.text, C(SEV[f.sev].name, { b: true, red: f.sev === 'M' || f.sev === 'C' }), dueTxtOf(r, f.sev), C(statusTxt(f.status), { b: true, red: f.status === 'open' }), fuOf(r, f.key).note || ''] ) });
  B.push({ t: 'h', text: 'III. BEFORE-AND-AFTER PHOTOS' });
  let any = false;
  for (const { r, f } of rows) {
    const bef = allPh.filter(p => p.roomId === r.id && f.auto && p.item === f.key), aft = allPh.filter(p => p.roomId === r.id && p.item === 'after:' + f.key);
    if (!aft.length) continue; any = true;
    B.push({ t: 'sub', text: `${r.name}: ${f.q}` });
    B.push({ t: 'photos', items: [...await photoItems(bef.slice(0, 2), 'BEFORE'), ...await photoItems(aft.slice(0, 2), 'AFTER')] });
  }
  if (!any) B.push({ t: 'p', text: 'No after photos have been taken yet.' });
  B.push({ t: 'h', text: 'IV. SIGNATURES' });
  const inch = (m.incharge || '').split('\n').map(t => t.trim()).filter(Boolean);
  B.push({ t: 'sigs', items: [{ label: 'Inspected by:', name: PCO[0], pos: PCO[1] }, ...(inch.length ? inch : ['']).map(t => ({ label: 'Conforme:', name: t.toUpperCase(), pos: 'Laboratory / Shop In-charge' })),
    { label: 'Noted by:', name: (m.headName || '').toUpperCase(), pos: m.headPos || '' }, { label: 'Approved by:', name: CD[0], pos: CD[1] }] });
  return { title: `Follow-up Inspection Report – ${x.title}`, no: `${no}-FU`, file: `${no}-FU_${slug(x.title)}`, blocks: B };
}
async function hwModel() {
  const rooms = (await all('rooms')).map(normRoom), visits = await allVisits(), ent = [];
  rooms.forEach(r => r.hw.forEach(e => ent.push({ r, e, v: visits.find(v => v.id === r.visitId) })));
  const groups = {}; ent.forEach(z => { const k = z.e.code || 'Unclassified'; (groups[k] = groups[k] || []).push(z); });
  const B = [{ t: 'title', text: 'HAZARDOUS WASTE AND CHEMICAL REGISTER', sub: 'Compiled from the baseline inspection  ·  RA 6969; DAO 2013-22; DAO 2005-27' }];
  B.push({ t: 'h', text: 'I. SUMMARY BY DAO 2013-22 WASTE CODE' });
  B.push({ t: 'table', widths: [1, 3, 0.8, 1, 3.2], head: ['Code', 'Wastes / chemicals', 'Entries', 'Unlabeled', 'Where found'],
    rows: Object.keys(groups).sort().map(k => { const g = groups[k]; return [C(k, { b: true }), [...new Set(g.map(z => z.e.waste))].join('; '), String(g.length), C(String(g.filter(z => z.e.label === 'No').length), { red: g.some(z => z.e.label === 'No') }), [...new Set(g.map(z => `${shortName(z.r.visitTitle)} – ${z.r.name}`))].join('; ')]; }) });
  B.push({ t: 'h', text: 'II. ALL ENTRIES' });
  B.push({ t: 'table', widths: [0.4, 1.8, 2.2, 0.8, 1, 1, 0.9, 0.8, 1.6], head: ['No.', 'Area – room', 'Waste / chemical', 'Code', 'PCL / CCO', 'Quantity', 'Container', 'Labeled', 'Storage / remarks'],
    rows: ent.map(({ r, e }, i) => [String(i + 1), `${shortName(r.visitTitle)} – ${r.name}`, e.waste, e.code, e.flag, e.qty, e.container, C(e.label, { red: e.label === 'No' }), [e.storage, e.since, e.remarks].filter(Boolean).join('; ')]) });
  if (!ent.length) B.push({ t: 'p', text: 'No hazardous waste or chemical entries recorded yet.' });
  B.push({ t: 'p', i: true, size: 8, text: 'Use this register to prepare the hazardous waste generator registration and the hazardous waste section of the Self-Monitoring Report, and to plan pick-up by a DENR-registered transporter and TSD facility.' });
  B.push({ t: 'sigs', items: [{ label: 'Prepared by:', name: PCO[0], pos: PCO[1] }, { label: 'Noted by:', name: CD[0], pos: CD[1] }] });
  return { title: 'Hazardous Waste and Chemical Register', no: 'HW Register', file: 'LIMPYO_Walk_HW_Register', blocks: B };
}

// ---------- map of GPS points (drawn offline)
async function mapImage(rooms, photos, title) {
  const pts = [];
  rooms.forEach(r => {
    photos.filter(p => p.roomId === r.id && p.lat != null && !String(p.item).startsWith('after:')).forEach(p => { const it = itemsOf(r).find(i => i.id === p.item), res = it ? resultOf(it, r.ans[it.id]) : ''; pts.push({ lat: p.lat, lon: p.lon, k: 'p', bad: p.finding !== 'OK' || (res && res !== 'ok' && res !== 'na'), lab: `P-${pad(p.no)}`, room: r.name }); });
    r.wq.forEach((e, i) => { if (e.lat != null) pts.push({ lat: e.lat, lon: e.lon, k: 'w', lab: e.label || `OF-${i + 1}`, room: r.name }); });
  });
  if (!pts.length) return null;
  const W = 1600, H = 1150, M = 90, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let la0 = Math.min(...pts.map(p => p.lat)), la1 = Math.max(...pts.map(p => p.lat)), lo0 = Math.min(...pts.map(p => p.lon)), lo1 = Math.max(...pts.map(p => p.lon));
  const kx = Math.cos((la0 + la1) / 2 * Math.PI / 180), padD = 0.0004;
  if (la1 - la0 < padD) { la0 -= padD; la1 += padD; } if (lo1 - lo0 < padD) { lo0 -= padD; lo1 += padD; }
  const sx = (W - 2 * M - 260) / ((lo1 - lo0) * kx), sy = (H - 2 * M - 60) / (la1 - la0), sc = Math.min(sx, sy);
  const X = lo => M + (lo - lo0) * kx * sc, Y = la => H - M - (la - la0) * sc;
  g.fillStyle = '#f7faf8'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#dfe8e4'; g.lineWidth = 1; for (let i = 0; i <= 10; i++) { const x = M + i * (W - 2 * M - 260) / 10, y = M + 40 + i * (H - 2 * M - 40) / 10; g.beginPath(); g.moveTo(x, M + 40); g.lineTo(x, H - M); g.stroke(); g.beginPath(); g.moveTo(M, y); g.lineTo(W - M - 260, y); g.stroke(); }
  g.fillStyle = '#152521'; g.font = '700 34px Arial'; g.fillText('Location map of inspection points', M, 58); g.font = '22px Arial'; g.fillStyle = '#5d6f6a'; g.fillText(String(title).slice(0, 90), M, 88);
  const placed = [];
  pts.forEach(p => {
    const x = X(p.lon), y = Y(p.lat);
    if (p.k === 'w') { g.fillStyle = '#1565c0'; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x + 12, y + 9); g.lineTo(x - 12, y + 9); g.closePath(); g.fill(); }
    else { g.fillStyle = p.bad ? '#b42318' : '#0b5d4b'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
    let ly = y - 16; while (placed.some(q => Math.abs(q[0] - x) < 70 && Math.abs(q[1] - ly) < 22)) ly -= 22; placed.push([x, ly]);
    g.font = '600 19px Arial'; g.fillStyle = '#152521'; g.fillText(p.lab, x + 13, ly);
  });
  // legend, north arrow, scale
  const lx = W - M - 230; g.fillStyle = '#fff'; g.strokeStyle = '#c9d8d1'; g.lineWidth = 2; g.fillRect(lx, M + 40, 230, 175); g.strokeRect(lx, M + 40, 230, 175);
  g.fillStyle = '#152521'; g.font = '700 22px Arial'; g.fillText('Legend', lx + 16, M + 76);
  const leg = [['#0b5d4b', 'Photo, compliant', 0], ['#b42318', 'Photo, finding', 0], ['#1565c0', 'Drain / outfall', 1]];
  leg.forEach(([col, t, tri], i) => { const yy = M + 112 + i * 40; g.fillStyle = col; if (tri) { g.beginPath(); g.moveTo(lx + 28, yy - 12); g.lineTo(lx + 39, yy + 8); g.lineTo(lx + 17, yy + 8); g.closePath(); g.fill(); } else { g.beginPath(); g.arc(lx + 28, yy, 9, 0, 7); g.fill(); } g.fillStyle = '#152521'; g.font = '19px Arial'; g.fillText(t, lx + 50, yy + 6); });
  const ax = lx + 115, ay = M + 360; g.fillStyle = '#152521'; g.beginPath(); g.moveTo(ax, ay - 70); g.lineTo(ax + 16, ay - 30); g.lineTo(ax, ay - 40); g.lineTo(ax - 16, ay - 30); g.closePath(); g.fill(); g.font = '700 24px Arial'; g.fillText('N', ax - 8, ay - 76 + 2);
  const mpp = 1 / sc * 111320; const nice = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(v => v / mpp > 120) || 1000, bl = nice / mpp;
  g.fillStyle = '#152521'; g.fillRect(M, H - 48, bl, 8); g.font = '19px Arial'; g.fillText(`0`, M - 4, H - 56); g.fillText(`${nice} m`, M + bl - 20, H - 56);
  g.fillStyle = '#5d6f6a'; g.font = '17px Arial'; g.fillText(`${pts.length} points · GPS from phone, WGS 84 · drawn by LIMPYO Walk`, M + bl + 40, H - 42);
  const url = c.toDataURL('image/jpeg', 0.9), bin = atob(url.split(',')[1]), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, w: W, h: H };
}

// ---------- Excel export (SpreadsheetML written by hand)
async function exportExcel() {
  const rooms = (await all('rooms')).map(normRoom), photos = await all('photos'), visits = await allVisits();
  const vt = r => visits.find(v => v.id === r.visitId)?.title || r.visitTitle;
  const sheets = [
    ['Rooms', ['Area', 'Room', 'Type', 'In-charge', 'Started', 'Status', 'Recorded by'], rooms.map(r => [vt(r), r.name, typeName(r), r.info.incharge, r.started, r.status, r.by])],
    ['Checklist', ['Area', 'Room', 'No.', 'Item', 'Answer', 'Count', 'Harm seen', 'Notes', 'Result', 'Legal basis'], rooms.flatMap(r => itemsOf(r).map((it, i) => { const a = r.ans[it.id] || {}, res = resultOf(it, a);
      return [vt(r), r.name, i + 1, it.q, a.o == null ? '' : a.o === -1 ? 'Not applicable' : it.opts[a.o][0], a.count ? Number(a.count) : '', a.harm ? 'Yes' : '', a.note, !res ? '' : res === 'ok' ? 'Compliant' : res === 'na' ? 'N/A' : SEV[res].name, it.law]; }))],
    ['Findings', ['Area', 'Room', 'Finding', 'Level', 'Legal basis', 'Recommended action', 'Action taken', 'Follow-up form', 'Due', 'Status', 'Follow-up note'], rooms.flatMap(r => autoFindings(r).map(f => [vt(r), r.name, f.text, SEV[f.sev].name, f.law, f.reco, f.action, f.follow, dueOf(r, f.sev) || 'Next inspection', statusTxt(f.status), fuOf(r, f.key).note]))],
    ['Hazardous waste', ['Area', 'Room', 'Waste / chemical', 'Code', 'PCL / CCO', 'Quantity', 'Container', 'Labeled', 'Storage', 'Since', 'Remarks'], rooms.flatMap(r => r.hw.map(e => [vt(r), r.name, e.waste, e.code, e.flag, e.qty, e.container, e.label, e.storage, e.since, e.remarks]))],
    ['Drains', ['Area', 'Room', 'ID', 'Type', 'Discharges to', 'Color', 'Odor', 'Oil sheen', 'Foam / solids', 'Flowing', 'Latitude', 'Longitude', 'Accuracy (m)', 'Remarks'], rooms.flatMap(r => r.wq.map(e => [vt(r), r.name, e.label, e.kind, e.receives, e.color, e.odor, e.sheen, e.foam, e.flow, e.lat ?? '', e.lon ?? '', e.acc != null ? Math.round(e.acc) : '', e.remarks]))],
    ['Air sources', ['Area', 'Room', 'Source', 'Capacity', 'Fuel', 'Hours', 'Smoke', 'Control device', 'Remarks'], rooms.flatMap(r => r.air.map(e => [vt(r), r.name, e.source, e.capacity, e.fuel, e.hours, e.smoke, e.control, e.remarks]))],
    ['Photos', ['Area', 'Room', 'Photo', 'File name', 'Date and time', 'Latitude', 'Longitude', 'Accuracy (m)', 'What it shows', 'Facing', 'Finding', 'Item'], photos.map(p => { const r = rooms.find(z => z.id === p.roomId); if (!r) return null; const it = itemsOf(r).find(i => i.id === String(p.item).replace('after:', ''));
      return [vt(r), r.name, 'P-' + pad(p.no), photoName(r, p), p.ts, p.lat ?? '', p.lon ?? '', p.acc != null ? Math.round(p.acc) : '', p.caption, p.facing, p.finding, (String(p.item).startsWith('after:') ? 'AFTER – ' : '') + (it?.q || '')]; }).filter(Boolean)]
  ];
  const col = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const cell = (v, ref, st) => v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${X(v)}</t></is></c>`;
  const sheetXml = (head, rows) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${head.map((h, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(60, Math.max(12, h.length + 4, ...rows.slice(0, 200).map(r => String(r[i] ?? '').length * 0.9)))}" customWidth="1"/>`).join('')}</cols><sheetData>`
    + `<row r="1">${head.map((h, i) => cell(h, col(i) + 1, ' s="1"')).join('')}</row>` + rows.map((r, ri) => `<row r="${ri + 2}">${r.map((v, i) => cell(v, col(i) + (ri + 2), ' s="2"')).join('')}</row>`).join('') + `</sheetData><autoFilter ref="A1:${col(head.length - 1)}${rows.length + 1}"/></worksheet>`;
  const files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${X(s[0])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${sheets.map((s, i) => s[2].length ? `` : '').join('')}<definedNames>${sheets.map((s, i) => `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${X(s[0])}'!$A$1:$${col(s[1].length - 1)}$${s[2].length + 1}</definedName>`).join('')}</definedNames></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B5D4B"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFC9D8D1"/></left><right style="thin"><color rgb="FFC9D8D1"/></right><top style="thin"><color rgb="FFC9D8D1"/></top><bottom style="thin"><color rgb="FFC9D8D1"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s[1], s[2]) }))
  ];
  return new Blob([await makeZip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

async function buildReport(visitId, kind) { await runBuild(() => visitModel(visitId), kind); }
async function buildSummary(kind) { await runBuild(summaryModel, kind); }
async function runBuild(fn, kind) {
  sheet('<p style="margin:0">Building the report…</p><p class="muted">Large photo sets take a few seconds.</p>');
  try {
    const M = await fn();
    const blob = kind === 'pdf' ? await renderPDF(M) : await renderDOCX(M);
    saveFile(blob, `${M.file}.${kind}`);
  } catch (e) { console.error(e); closeSheet(); toast('Report failed: ' + e.message, 5000); }
}
let LH = null;
async function letterhead() { if (LH !== null) return LH; try { LH = new Uint8Array(await (await fetch('letterhead.jpg')).arrayBuffer()); } catch { LH = false; } return LH; }

// ------------------------------------------------------------------ PDF renderer (pdf-lib)
const WIN = new Set([...'•–—‘’“”…€°±ñÑáéíóúÁÉÍÓÚüÜ']);
const clean = s => String(s ?? '').replace(/\u2212/g, '-').replace(/\r/g, '').split('').map(c => (c.charCodeAt(0) < 256 && c.charCodeAt(0) >= 32) || c === '\n' || WIN.has(c) ? c : '?').join('');
async function renderPDF(M) {
  if (!window.PDFLib) throw new Error('PDF engine not loaded – open the app once with internet');
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.create(); doc.setTitle(M.title); doc.setAuthor('CTU Tuburan Pollution Control Office'); doc.setCreator('LIMPYO Walk');
  const F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold), FI = await doc.embedFont(StandardFonts.HelveticaOblique);
  const lhB = await letterhead(), lh = lhB ? await doc.embedJpg(lhB) : null;
  const G = rgb(0.043, 0.365, 0.294), TINT = rgb(0.91, 0.953, 0.933), INK = rgb(0.08, 0.14, 0.13), MUTE = rgb(0.36, 0.43, 0.41), LINE = rgb(0.6, 0.7, 0.66), RED = rgb(0.7, 0.14, 0.1), WHITE = rgb(1, 1, 1);
  const Mg = 40, PW = 595.28, PH = 841.89, CW = PW - 2 * Mg, made = stamp(new Date());
  let page, y = 0, n = 0;
  const newPage = () => {
    page = doc.addPage([PW, PH]); n++; let yy = PH - 26;
    if (lh) { const h = CW * lh.height / lh.width; page.drawImage(lh, { x: Mg, y: yy - h, width: CW, height: h }); yy -= h + 2; }
    const t = 'POLLUTION CONTROL OFFICE'; page.drawText(t, { x: PW / 2 - FB.widthOfTextAtSize(t, 11) / 2, y: yy - 12, size: 11, font: FB, color: INK });
    page.drawLine({ start: { x: Mg, y: yy - 17 }, end: { x: PW - Mg, y: yy - 17 }, thickness: 1, color: INK });
    y = yy - 30;
    page.drawText(clean(`${M.no} · LIMPYO Walk · generated ${made}`), { x: Mg, y: 22, size: 7.5, font: FI, color: MUTE });
  };
  const need = h => { if (y - h < 42) newPage(); };
  const wrap = (t, font, size, w) => {
    const out = []; for (const para of clean(t).split('\n')) {
      let line = ''; for (const word of para.split(/\s+/)) {
        if (!word) continue; const test = line ? line + ' ' + word : word;
        if (font.widthOfTextAtSize(test, size) <= w) line = test;
        else { if (line) out.push(line); let wd = word; while (font.widthOfTextAtSize(wd, size) > w && wd.length > 1) { let k = wd.length; while (k > 1 && font.widthOfTextAtSize(wd.slice(0, k), size) > w) k--; out.push(wd.slice(0, k)); wd = wd.slice(k); } line = wd; }
      } out.push(line);
    } return out;
  };
  const para = (text, { size = 9.5, italic = false, center = false, color = INK } = {}) => {
    // supports **bold** lead-in
    const mt = /^\*\*(.+?)\*\*\s*(.*)$/s.exec(text);
    if (mt) { const lead = clean(mt[1]); const lw = FB.widthOfTextAtSize(lead + ' ', size); const lines = wrap(mt[2], F, size, CW - lw);
      need(size + 4); page.drawText(lead, { x: Mg, y: y - size, size, font: FB, color }); lines.forEach((l, i) => { if (i) need(size + 3); page.drawText(l, { x: i ? Mg : Mg + lw, y: y - size, size, font: F, color }); y -= size + 3; }); if (!lines.length) y -= size + 3; y -= 4; return; }
    const font = italic ? FI : F;
    for (const l of wrap(text, font, size, CW)) { need(size + 3); page.drawText(l, { x: center ? PW / 2 - font.widthOfTextAtSize(l, size) / 2 : Mg, y: y - size, size, font, color }); y -= size + 3; }
    y -= 4;
  };
  const table = (widths, head, rows, { size = 8, kv = false } = {}) => {
    const sc = CW / widths.reduce((a, b) => a + b, 0), W = widths.map(w => w * sc);
    const norm = c => typeof c === 'object' && c ? c : { t: String(c ?? '') };
    const draw = (cells, isHead) => {
      cells = cells.map(norm);
      const lines = cells.map((c, i) => wrap(c.t, isHead || c.b || (kv && i === 0) ? FB : F, size, W[i] - 7));
      const h = Math.max(1, ...lines.map(l => l.length)) * (size + 2.4) + 6;
      if (y - h < 42) { newPage(); if (!isHead && head) draw(head, true); }
      let x = Mg;
      cells.forEach((c, i) => {
        const fill = isHead ? G : (c.fill || (kv && i === 0)) ? TINT : null;
        if (fill) page.drawRectangle({ x, y: y - h, width: W[i], height: h, color: fill });
        page.drawRectangle({ x, y: y - h, width: W[i], height: h, borderColor: LINE, borderWidth: 0.5 });
        const font = isHead || c.b || (kv && i === 0) ? FB : F;
        lines[i].forEach((l, k) => page.drawText(l, { x: x + 3.5, y: y - 3 - size - k * (size + 2.4) + 1, size, font, color: isHead ? WHITE : c.red ? RED : INK }));
        x += W[i];
      });
      y -= h;
    };
    if (head) draw(head, true); rows.forEach(r => draw(r, false)); y -= 8;
  };
  newPage();
  for (const b of M.blocks) {
    if (b.t === 'title') { need(46); para(b.text, { size: 13, center: true }); y += 2; para(b.sub, { size: 8.5, center: true, color: MUTE }); y -= 2; }
    else if (b.t === 'h') { need(70); page.drawRectangle({ x: Mg, y: y - 16, width: CW, height: 16, color: G }); page.drawText(clean(b.text), { x: Mg + 5, y: y - 11.5, size: 9.5, font: FB, color: WHITE }); y -= 22; }
    else if (b.t === 'sub') { need(80); page.drawText(clean(b.text), { x: Mg, y: y - 11, size: 10.5, font: FB, color: G }); y -= 17; }
    else if (b.t === 'p') para(b.text, { size: b.size || 9.5, italic: b.i });
    else if (b.t === 'kv') table([1.6, 5], null, b.rows.map(([k, v]) => [k, v]), { size: 8.5, kv: true });
    else if (b.t === 'table') { if (b.caption) { need(60); page.drawText(clean(b.caption), { x: Mg, y: y - 9, size: 8.5, font: FB, color: INK }); y -= 13; } table(b.widths, b.head, b.rows, { size: 7.8 }); }
    else if (b.t === 'photos') {
      const cols = 2, gap = 12, bw = (CW - gap) / cols, bh = 190; let col = 0;
      for (const it of b.items) {
        if (col === 0) need(bh + 34);
        const im = await doc.embedJpg(it.bytes), k = Math.min(bw / im.width, bh / im.height), w = im.width * k, h = im.height * k, x0 = Mg + col * (bw + gap);
        page.drawRectangle({ x: x0, y: y - bh, width: bw, height: bh, color: TINT });
        page.drawImage(im, { x: x0 + (bw - w) / 2, y: y - bh + (bh - h) / 2, width: w, height: h });
        page.drawText(wrap(it.cap, FB, 8.3, bw)[0] || '', { x: x0, y: y - bh - 11, size: 8.3, font: FB, color: INK });
        page.drawText(wrap(it.meta, F, 7.3, bw)[0] || '', { x: x0, y: y - bh - 21, size: 7.3, font: F, color: MUTE });
        if (++col === cols) { col = 0; y -= bh + 30; }
      }
      if (col) y -= bh + 30;
    } else if (b.t === 'img') {
      const im = await doc.embedJpg(b.bytes), w = CW, h = CW * b.h / b.w; need(h + 26);
      page.drawImage(im, { x: Mg, y: y - h, width: w, height: h }); y -= h + 4; para(b.cap || '', { size: 7.8, italic: true, color: MUTE });
    } else if (b.t === 'sigs') {
      const half = CW / 2; need(Math.min(600, Math.ceil(b.items.length / 2) * 98 + 10));
      for (let i = 0; i < b.items.length; i += 2) {
        need(92);
        b.items.slice(i, i + 2).forEach((s, j) => {
          const x0 = Mg + j * half;
          page.drawText(clean(s.label), { x: x0, y: y - 10, size: 9.5, font: F, color: INK });
          page.drawLine({ start: { x: x0, y: y - 50 }, end: { x: x0 + half - 34, y: y - 50 }, thickness: 0.8, color: INK });
          page.drawText(clean(s.name || ' '), { x: x0, y: y - 62, size: 9, font: FB, color: INK });
          page.drawText(clean(s.pos), { x: x0, y: y - 73, size: 8.3, font: F, color: MUTE });
          page.drawText('Date: ____________________', { x: x0, y: y - 85, size: 8.3, font: F, color: MUTE });
        });
        y -= 98;
      }
    }
  }
  return new Blob([await doc.save()], { type: 'application/pdf' });
}

// ------------------------------------------------------------------ DOCX renderer (WordprocessingML, stored ZIP)
const X = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
async function renderDOCX(M) {
  const GREEN = '0B5D4B', TINT = 'E8F3EE', RED = 'B42318', MUTE = '5D6F6A';
  const PW = 11906, PH = 16838, MAR = 1000, CW = PW - 2 * MAR, EMU = 635; // twips -> EMU
  const media = []; let rid = 10;
  const addImg = (bytes, rels) => { const id = 'rId' + (++rid), name = `image${media.length + 1}.jpeg`; media.push({ name, bytes }); rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`); return id; };
  let pic = 0;
  const drawing = (id, wT, hT) => { pic++; const cx = Math.round(wT * EMU), cy = Math.round(hT * EMU);
    return `<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${pic}" name="Picture ${pic}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${pic}" name="Picture ${pic}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>`; };
  const rpr = ({ b, i, sz = 19, color } = {}) => `<w:rPr>${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}${color ? `<w:color w:val="${color}"/>` : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>`;
  const run = (t, o) => `<w:r>${rpr(o)}${String(t ?? '').split('\n').map((l, k) => `${k ? '<w:br/>' : ''}<w:t xml:space="preserve">${X(l)}</w:t>`).join('')}</w:r>`;
  const P = (inner, { jc = 'left', before = 0, after = 80, keep = false, shade, border, ind } = {}) => `<w:p><w:pPr>${keep ? '<w:keepNext/>' : ''}${border ? `<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="1" w:color="${border}"/></w:pBdr>` : ''}${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ''}<w:spacing w:before="${before}" w:after="${after}"/>${ind ? `<w:ind w:left="${ind}" w:right="${ind}"/>` : ''}<w:jc w:val="${jc}"/></w:pPr>${inner}</w:p>`;
  const bold = (t, o = {}) => { const mt = /^\*\*(.+?)\*\*\s*(.*)$/s.exec(t); return mt ? run(mt[1] + ' ', { ...o, b: true }) + run(mt[2], o) : run(t, o); };
  const BRD = `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="9FB8AE"/>`).join('')}</w:tblBorders>`;
  const NOB = `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="nil"/>`).join('')}</w:tblBorders>`;
  const cellX = (c, w, { head, kv0, keep } = {}) => {
    c = typeof c === 'object' && c ? c : { t: String(c ?? '') };
    const fill = head ? GREEN : (c.fill || kv0) ? TINT : null;
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}<w:tcMar><w:top w:w="30" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/></w:tcMar></w:tcPr>`
      + P(run(c.t, { b: head || c.b || kv0, sz: 16, color: head ? 'FFFFFF' : c.red ? RED : null }), { after: 0, keep }) + '</w:tc>';
  };
  const tbl = (widths, head, rows, { kv = false, keep = false } = {}) => {
    const sc = CW / widths.reduce((a, b) => a + b, 0), W = widths.map(w => Math.floor(w * sc)); W[W.length - 1] += CW - W.reduce((a, b) => a + b, 0);
    return `<w:tbl><w:tblPr><w:tblW w:w="${CW}" w:type="dxa"/>${BRD}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${W.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`
      + (head ? `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${head.map((h, i) => cellX(h, W[i], { head: true, keep: true })).join('')}</w:tr>` : '')
      + rows.map(r => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((c, i) => cellX(c, W[i], { kv0: kv && i === 0, keep })).join('')}</w:tr>`).join('') + '</w:tbl>' + P('', { after: 60 });
  };
  const rels = [], body = [];
  for (const b of M.blocks) {
    if (b.t === 'title') { body.push(P(run(b.text, { b: true, sz: 26 }), { jc: 'center', before: 60, after: 0 }), P(run(b.sub, { sz: 17, color: MUTE }), { jc: 'center', after: 140 })); }
    else if (b.t === 'h') body.push(P(run(b.text, { b: true, sz: 19, color: 'FFFFFF' }), { shade: GREEN, before: 140, after: 80, keep: true, ind: 80 }));
    else if (b.t === 'sub') body.push(P(run(b.text, { b: true, sz: 21, color: GREEN }), { before: 160, after: 60, keep: true }));
    else if (b.t === 'p') body.push(P(bold(b.text, { sz: b.size ? Math.round(b.size * 2) : 19, i: b.i, color: b.i ? MUTE : null }), { jc: 'both', after: 80, keep: !!b.keep }));
    else if (b.t === 'kv') body.push(tbl([1.6, 5], null, b.rows, { kv: true, keep: b.rows.length <= 5 }));
    else if (b.t === 'table') { if (b.caption) body.push(P(run(b.caption, { b: true, sz: 17 }), { before: 60, after: 40, keep: true })); body.push(tbl(b.widths, b.head, b.rows)); }
    else if (b.t === 'photos') {
      const cw = Math.floor(CW / 2), maxW = cw - 200, maxH = 3600; const rowsX = [];
      for (let i = 0; i < b.items.length; i += 2) {
        rowsX.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${[0, 1].map(j => {
          const it = b.items[i + j]; if (!it) return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${P('')}</w:tc>`;
          const k = Math.min(maxW / it.w, maxH / it.h), id = addImg(it.bytes, rels);
          return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${P(`<w:r>${drawing(id, it.w * k, it.h * k)}</w:r>`, { jc: 'center', before: 80, after: 30 })}${P(run(it.cap, { b: true, sz: 16 }), { after: 0 })}${P(run(it.meta, { sz: 14, color: MUTE }), { after: 80 })}</w:tc>`;
        }).join('')}</w:tr>`);
      }
      body.push(`<w:tbl><w:tblPr><w:tblW w:w="${cw * 2}" w:type="dxa"/>${NOB}<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/></w:tblGrid>${rowsX.join('')}</w:tbl>`, P(''));
    } else if (b.t === 'img') {
      const id = addImg(b.bytes, rels); body.push(P(`<w:r>${drawing(id, CW, CW * b.h / b.w)}</w:r>`, { jc: 'center', after: 40 }), P(run(b.cap || '', { i: true, sz: 15, color: MUTE }), { after: 100 }));
    } else if (b.t === 'sigs') {
      const cw = Math.floor(CW / 2), rr = [];
      for (let i = 0; i < b.items.length; i += 2) { const kp = i + 2 < b.items.length; rr.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${[0, 1].map(j => { const s = b.items[i + j];
        return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${s ? P(run(s.label, { sz: 19 }), { before: 160, after: 520, keep: true }) + P(run(s.name || ' ', { b: true, sz: 19 }), { after: 0, border: '000000', keep: true }) + P(run(s.pos, { sz: 17, color: MUTE }), { after: 0, keep: true }) + P(run('Date: ____________________', { sz: 17, color: MUTE }), { before: 60, after: 120, keep: kp }) : P('', { keep: kp })}</w:tc>`; }).join('')}</w:tr>`); }
      body.push(`<w:tbl><w:tblPr><w:tblW w:w="${cw * 2}" w:type="dxa"/>${NOB}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:right w:w="400" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${cw}"/><w:gridCol w:w="${cw}"/></w:tblGrid>${rr.join('')}</w:tbl>`);
    }
  }
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  // header with letterhead
  const hrels = [];
  const lhB = await letterhead(); let hdr = '';
  if (lhB) { const id = addImg(lhB, hrels); hdr += P(`<w:r>${drawing(id, CW, CW * 196 / 1011)}</w:r>`, { jc: 'center', after: 0 }); }
  hdr += P(run('POLLUTION CONTROL OFFICE', { b: true, sz: 22 }), { jc: 'center', after: 0, border: '000000' });
  const headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${hdr}</w:hdr>`;
  const fld = c => `<w:r>${rpr({ sz: 15, color: MUTE })}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rpr({ sz: 15, color: MUTE })}<w:instrText xml:space="preserve"> ${c} </w:instrText></w:r><w:r>${rpr({ sz: 15, color: MUTE })}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rpr({ sz: 15, color: MUTE })}<w:t>1</w:t></w:r><w:r>${rpr({ sz: 15, color: MUTE })}<w:fldChar w:fldCharType="end"/></w:r>`;
  const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}>${P(run(`${M.no} · LIMPYO Walk · generated ${stamp(new Date())} · Page `, { sz: 15, color: MUTE }) + fld('PAGE') + run(' of ', { sz: 15, color: MUTE }) + fld('NUMPAGES'), { after: 0 })}</w:ftr>`;
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body.join('')}<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:footerReference w:type="default" r:id="rIdF"/><w:pgSz w:w="${PW}" w:h="${PH}"/><w:pgMar w:top="2300" w:right="${MAR}" w:bottom="900" w:left="${MAR}" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="19"/><w:szCs w:val="19"/><w:lang w:val="en-PH"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
  const ctypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const R = (items) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.join('')}</Relationships>`;
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(M.title)}</dc:title><dc:creator>CTU Tuburan Pollution Control Office</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;
  const files = [
    { name: '[Content_Types].xml', data: ctypes },
    { name: '_rels/.rels', data: R(['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>', '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>']) },
    { name: 'docProps/core.xml', data: core },
    { name: 'word/document.xml', data: docXml },
    { name: 'word/styles.xml', data: stylesXml },
    { name: 'word/header1.xml', data: headerXml },
    { name: 'word/footer1.xml', data: footerXml },
    { name: 'word/_rels/document.xml.rels', data: R(['<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>', '<Relationship Id="rIdH" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>', '<Relationship Id="rIdF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>', ...rels]) },
    { name: 'word/_rels/header1.xml.rels', data: R(hrels) },
    ...media.map(m => ({ name: 'word/media/' + m.name, data: m.bytes }))
  ];
  const z = await makeZip(files);
  return new Blob([z], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

// ------------------------------------------------------------------ boot
$('cam').addEventListener('change', e => onCapture(e.target.files[0]));
$('restoreFile').addEventListener('change', e => e.target.files[0] && restore(e.target.files[0]));
(async () => {
  try { DB = await openDB(); } catch (e) { $('view').innerHTML = `<div class="card">This browser blocked storage, so the app cannot save records. Open it in Chrome (not a private tab). ${esc(e.message)}</div>`; return; }
  try { await navigator.storage?.persist?.(); } catch { }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !NATIVE) navigator.serviceWorker.register('sw.js').catch(() => { });
  go('home');
})();
}
