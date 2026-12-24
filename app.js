/* Checo REC · prototipo. Los datos viven en localStorage (clave checorec.v1). */
(function () {
'use strict';

/* ---------- constantes ---------- */
const LS_KEY = 'checorec.v1';
const COLORS = ['#2F6BEB', '#E8590C', '#0FA37F', '#C2255C', '#7048E8', '#C99700', '#0A9FBF', '#D63939'];
const ACCENTS = [['Acero', '#2C4A66'], ['Naranja', '#D9480F'], ['Azul', '#2F6BEB'], ['Verde', '#0B8A64'], ['Magenta', '#C2255C'], ['Violeta', '#7048E8']];
const DEF_PRICES = [['Reel o TikTok vertical (30 s)', 150], ['Video corto (60 s)', 250], ['Video promocional (1 a 2 min)', 450]];   // CAMBIO v4: precios de ejemplo del cotizador
const STAGE_KEYS = ['guion', 'grabar', 'editar', 'publicado'];
const DEF_STAGES = { guion: 'Guion', grabar: 'Por grabar', editar: 'En edición', publicado: 'Publicado' };
// CAMBIO v3: condiciones por defecto de cada contrato (se pueden cambiar en Ajustes y en cada contrato)
const DEF_TERMS = { advancePct: 50, graceDays: 5, lateRate: 2, suspendDays: 15, revisions: 2 };
const METHODS = ['Efectivo', 'Transferencia', 'QR', 'Otro'];
const ORD = ['PRIMERA', 'SEGUNDA', 'TERCERA', 'CUARTA', 'QUINTA', 'SEXTA', 'SÉPTIMA', 'OCTAVA', 'NOVENA', 'DÉCIMA', 'DÉCIMA PRIMERA', 'DÉCIMA SEGUNDA', 'DÉCIMA TERCERA', 'DÉCIMA CUARTA', 'DÉCIMA QUINTA', 'DÉCIMA SEXTA', 'DÉCIMA SÉPTIMA', 'DÉCIMA OCTAVA', 'DÉCIMA NOVENA', 'VIGÉSIMA']; // CAMBIO v5: hasta 20 cláusulas, con el formato del abogado
const ROUTES = [['hoy', 'Hoy'], ['calendario', 'Calendario'], ['contratos', 'Contratos'], ['videos', 'Videos'], ['gastos', 'Gastos'], ['ajustes', 'Ajustes']];
const EXP_CATS = ['Transporte', 'Equipo', 'Música y licencias', 'Alimentación', 'Locación', 'Edición externa', 'Publicidad', 'Internet y software', 'Otros'];
const DAY3 = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
const DAYF = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const MON3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONF = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const ICON = {
  hoy: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  contratos: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  videos: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  gastos: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  prev: '<path d="M15 6l-6 6 6 6"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const svg = (k, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const safeColor = (x, fb) => /^#[0-9a-f]{6}$/i.test(x || '') ? x : fb;
const pad = n => String(n).padStart(2, '0');
const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dow = d => (d.getDay() + 6) % 7;
const startOfWeek = d => addDays(d, -dow(d));
const todayStr = () => ds(new Date());
const diffDays = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const tm = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fmtDay = s => { const d = pd(s); return `${DAY3[dow(d)]} ${d.getDate()} ${MON3[d.getMonth()]}`; };
const fmtLong = d => `${DAYF[dow(d)]} ${d.getDate()} de ${MONF[d.getMonth()]}`;
const rel = s => { const n = diffDays(s, todayStr()); if (n === 0) return 'hoy'; if (n === 1) return 'mañana'; if (n === -1) return 'ayer'; return n > 0 ? `en ${n} días` : `hace ${-n} días`; };
function num(n) {
  n = Math.round((+n || 0) * 100) / 100;
  const neg = n < 0; n = Math.abs(n);
  let [i, d] = n.toFixed(2).split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-' : '') + i + (d === '00' ? '' : ',' + d);
}
const money = n => `${S.settings.cur} ${num(n)}`;

/* ---------- estado ---------- */
let S = null;
const UI = { hubId: '', hubTab: 'pagos', calMode: 'mes', cursor: todayStr(), sel: todayStr(), calContract: '', vFilter: '', cFilter: 'activo', gMonth: todayStr().slice(0, 7) + '-01', gContract: '' };

function fresh() {
  return { v: 3, demo: false, settings: { name: 'Checo', accent: ACCENTS[0][1], palette: 1, theme: 'auto', prices: DEF_PRICES.map(([name, price]) => ({ name, price })), cur: 'Bs', stages: { ...DEF_STAGES }, fullName: '', ci: '', city: 'La Paz', address: '', sig: '', receiptNext: 1, terms: { ...DEF_TERMS } }, contracts: [], videos: [], expenses: [] };
}
function cleanPrices(a) {   // CAMBIO v4: lista de tipos de video y precios del cotizador
  const out = (Array.isArray(a) ? a : []).filter(p => p && String(p.name || '').trim()).slice(0, 12).map(p => ({ name: String(p.name).trim().slice(0, 40), price: Math.min(1e7, Math.max(0, r2(p.price))) }));
  return out.length ? out : DEF_PRICES.map(([name, price]) => ({ name, price }));
}
function normalize(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const base = fresh(), rs = raw.settings || {};
  const st = { ...base, demo: !!raw.demo, settings: { ...base.settings, ...rs, stages: { ...DEF_STAGES, ...(rs.stages || {}) } } };
  // CAMBIO v3: datos para contratos y recibos
  st.settings.terms = cleanTerms(rs.terms, DEF_TERMS);
  st.settings.sig = safeImg(rs.sig);
  st.settings.theme = ['auto', 'light', 'dark'].includes(rs.theme) ? rs.theme : 'auto'; // CAMBIO: tema elegido a mano
  // CAMBIO v5: paleta acero. Una sola vez, el naranja de fábrica pasa a Acero (si Checo elige Naranja después, se respeta).
  if (!rs.palette && (!rs.accent || rs.accent === '#D9480F')) st.settings.accent = ACCENTS[0][1];
  st.settings.palette = 1;
  st.settings.prices = cleanPrices(rs.prices);   // CAMBIO v4
  st.settings.receiptNext = Math.max(1, parseInt(rs.receiptNext, 10) || 1);
  ['fullName', 'ci', 'city', 'address'].forEach(k => { st.settings[k] = String(rs[k] == null ? base.settings[k] : rs[k]).slice(0, 80); });
  st.contracts = (Array.isArray(raw.contracts) ? raw.contracts : []).filter(c => c && c.id).map(c => {
    const o = { title: '', notes: '', status: 'activo', amount: 0, paid: 0, deadline: '', total: 1, phone: '', ci: '', ...c, color: safeColor(c.color, COLORS[0]) };
    // CAMBIO v3: fecha de inicio, condiciones, cobros (con recibos) y firma
    o.startDate = /^\d{4}-\d\d-\d\d$/.test(c.startDate || '') ? c.startDate : (c.createdAt ? ds(new Date(c.createdAt)) : todayStr());
    o.terms = cleanTerms(c.terms, st.settings.terms);
    o.payments = Array.isArray(c.payments)
      ? c.payments.filter(p => p && p.id).map(p => ({ method: '', note: '', receiptNo: 0, ...p, amount: +p.amount || 0, date: String(p.date || todayStr()), receiptNo: parseInt(p.receiptNo, 10) || 0 }))
      : ((+c.paid || 0) > 0 ? [{ id: 'op' + c.id, date: o.startDate, amount: +c.paid, method: '', note: 'Saldo inicial', receiptNo: 0 }] : []);
    o.paid = sum(o.payments, 'amount');
    o.sign = cleanSign(c.sign);
    ['legalName', 'rep', 'repCI', 'address'].forEach(k => { o[k] = String(o[k] == null ? '' : o[k]).slice(0, 160); });   // CAMBIO v3.1: partes del contrato
    o.docHtml = cleanHtml(c.docHtml);
    o.reminders = (Array.isArray(c.reminders) ? c.reminders : []).filter(r => r && /^\d{4}-\d\d-\d\d/.test(String(r.at || ''))).slice(-20).map(r => ({ at: String(r.at).slice(0, 30), level: Math.min(3, Math.max(1, parseInt(r.level, 10) || 1)) }));   // CAMBIO v4: avisos de cobro enviados
    return o;
  });
  st.videos = (Array.isArray(raw.videos) ? raw.videos : []).filter(v => v && v.id).map(v => ({
    title: '', date: '', start: '', end: '', place: '', notes: '', ...v, stage: STAGE_KEYS.includes(v.stage) ? v.stage : 'guion', delivery: v.delivery === 'preview' || v.delivery === 'final' ? v.delivery : 'none'   // CAMBIO v4
  }));
  st.expenses = (Array.isArray(raw.expenses) ? raw.expenses : []).filter(x => x && x.id).map(x => ({
    concept: '', cat: 'Otros', contractId: '', notes: '', ...x, amount: +x.amount || 0, date: String(x.date || todayStr())
  }));
  return st;
}
const HTML_OK = new Set(['P', 'H1', 'H2', 'H3', 'B', 'STRONG', 'I', 'EM', 'U', 'BR', 'UL', 'OL', 'LI', 'DIV', 'SPAN']);
const HTML_DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'FORM', 'INPUT', 'BUTTON', 'SVG', 'MATH', 'IMG', 'VIDEO', 'AUDIO', 'NOSCRIPT', 'TEMPLATE', 'CANVAS', 'TEXTAREA', 'SELECT', 'BASE']);
function cleanHtml(html) {
  if (!html) return '';
  const src = new DOMParser().parseFromString('<body>' + String(html).slice(0, 60000), 'text/html').body, out = document.createElement('div');
  (function walk(from, to) {
    from.childNodes.forEach(n => {
      if (n.nodeType === 3) to.appendChild(document.createTextNode(n.textContent));
      else if (n.nodeType === 1 && !HTML_DROP.has(n.tagName)) {
        if (HTML_OK.has(n.tagName)) {
          const e = document.createElement(n.tagName.toLowerCase()), m = /text-align:\s*(left|center|right|justify)/i.exec(n.getAttribute('style') || '');
          if (m) e.style.textAlign = m[1].toLowerCase();
          walk(n, e); to.appendChild(e);
        } else walk(n, to);
      }
    });
  })(src, out);
  return out.innerHTML.trim();
}
const clamp = (v, lo, hi, fb) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fb; };
function cleanTerms(t, fb) {
  t = t || {}; fb = fb || DEF_TERMS;
  return { advancePct: clamp(t.advancePct, 0, 100, fb.advancePct), graceDays: Math.round(clamp(t.graceDays, 0, 90, fb.graceDays)), lateRate: clamp(t.lateRate, 0, 20, fb.lateRate), suspendDays: Math.round(clamp(t.suspendDays, 0, 365, fb.suspendDays)), revisions: Math.round(clamp(t.revisions, 0, 20, fb.revisions)) };
}
const safeImg = x => (typeof x === 'string' && x.length < 400000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(x)) ? x : '';
function cleanSign(g) {
  if (!g || typeof g !== 'object' || !g.doc || typeof g.doc !== 'object' || !Array.isArray(g.doc.clauses)) return null;
  const t = x => String(x == null ? '' : x).slice(0, 200), d = g.doc;
  return {
    at: t(g.at), clientName: t(g.clientName), clientCI: t(g.clientCI), clientSig: safeImg(g.clientSig), checoName: t(g.checoName), checoCI: t(g.checoCI), checoSig: safeImg(g.checoSig),
    hash: /^[0-9a-f]{64}$/.test(g.hash || '') ? g.hash : '',
    doc: { title: t(d.title), client: t(d.client), intro: String(d.intro || '').slice(0, 3000), clauses: d.clauses.slice(0, 30).map(k => ({ h: t(k && k.h), p: String((k && k.p) || '').slice(0, 3000) })), dateText: t(d.dateText), ...(d.html ? { html: cleanHtml(d.html) } : {}) }
  };
}
function load() { try { return normalize(JSON.parse(localStorage.getItem(LS_KEY) || 'null')); } catch (e) { return null; } }
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* sin almacenamiento: se queda en memoria */ } }
function commit() { save(); render(); }

function demoState() {
  const st = fresh(); st.demo = true;
  const D = n => ds(addDays(new Date(), n));
  const cs = [
    { client: 'Café Mirador', title: 'Reels del menú y del local', total: 8, amount: 2400, paid: 1200, deadline: D(21), color: COLORS[0] },
    { client: 'Gimnasio Fuerza', title: 'Serie de rutinas de 30 segundos', total: 6, amount: 1800, paid: 1800, deadline: D(9), color: COLORS[1] },
    { client: 'Moda Sol', title: 'Lanzamiento de colección', total: 4, amount: 1500, paid: 500, deadline: D(4), color: COLORS[3] },
    { client: 'Dental Sonrisa', title: 'Testimonios de pacientes', total: 5, amount: 2000, paid: 0, deadline: D(30), color: COLORS[2] }
  ];
  const starts = [-20, -30, -12, -9];
  st.contracts = cs.map((c, i) => ({ id: 'dc' + i, notes: '', status: 'activo', demo: true, phone: '', ci: '', startDate: D(starts[i]), terms: { ...DEF_TERMS }, payments: [], sign: null, ...c }));
  // CAMBIO v3: cobros con recibo, mora real (Moda Sol y Dental Sonrisa) y dos contratos firmados
  const PAY = [[0, 1200, -20, 'Transferencia', 'Anticipo', 1], [1, 900, -28, 'Efectivo', 'Anticipo', 2], [1, 900, -10, 'Transferencia', 'Saldo', 3], [2, 500, -11, 'QR', 'Anticipo parcial', 4]];
  PAY.forEach((r, i) => st.contracts[r[0]].payments.push({ id: 'dp' + i, date: D(r[2]), amount: r[1], method: r[3], note: r[4], receiptNo: r[5] }));
  st.contracts.forEach(c => { c.paid = r2(sum(c.payments, 'amount')); });
  st.settings.receiptNext = 5;
  const prevS = S; S = st; st.settings.fullName = 'Checo (ejemplo)'; st.settings.ci = '0000000';
  try {
    [1, 2].forEach(i => {
      const c = st.contracts[i], at = pd(c.startDate); at.setHours(11, 30); c.ci = '0000000';
      const sg = { at: at.toISOString(), clientName: c.client, clientCI: '0000000', clientSig: demoSig(i), checoName: 'Checo (ejemplo)', checoCI: '0000000', checoSig: demoSig(i + 3), doc: buildContract(c, c.startDate) };
      sg.hash = sha256(JSON.stringify([sg.doc, sg.clientName, sg.clientCI, sg.checoName, sg.checoCI, sg.at])); c.sign = sg;
    });
  } finally { S = prevS; st.settings.fullName = ''; st.settings.ci = ''; }
  const V = [
    [0, 'Tour del local', 'publicado', -6, '10:00', '11:30', 'En el local'],
    [0, 'Latte art en cámara lenta', 'publicado', -3, '15:00', '16:00', 'En el local'],
    [0, 'Menú del día', 'editar', -2, '09:00', '10:00', 'En el local'],
    [0, 'Promo 2x1 de los jueves', 'grabar', 0, '15:00', '17:00', 'En el local'],
    [0, 'Detrás de la barra', 'grabar', 2, '10:00', '12:00', 'En el local'],
    [0, 'Postres de la casa', 'guion', 5, '11:00', '12:30', 'En el local'],
    [0, 'Testimonio del dueño', 'guion', null],
    [0, 'Cierre de campaña', 'guion', null],
    [1, 'Rutina de piernas', 'publicado', -8, '07:00', '08:00', 'En el gimnasio'],
    [1, 'Rutina de brazos', 'publicado', -5, '07:00', '08:00', 'En el gimnasio'],
    [1, 'Calentamiento exprés', 'grabar', -1, '18:00', '19:00', 'En el gimnasio'],
    [1, 'Rutina de espalda', 'grabar', 0, '18:00', '19:30', 'En el gimnasio'],
    [1, 'Cardio sin equipo', 'guion', 3, '07:00', '08:00', 'En el gimnasio'],
    [1, 'Errores comunes', 'guion', null],
    [2, 'Teaser de la colección', 'publicado', -4, '16:00', '17:00', 'En la tienda'],
    [2, 'Lookbook de día', 'grabar', 1, '10:00', '12:00', 'En la tienda'],
    [2, 'Lookbook de noche', 'grabar', 1, '11:00', '13:00', 'En la tienda'],
    [2, 'Unboxing de pedido', 'guion', null],
    [3, 'Testimonio 1', 'guion', 7, '16:00', '17:00', 'Consultorio'],
    [3, 'Testimonio 2', 'guion', 7, '17:00', '18:00', 'Consultorio'],
    [3, 'Presentación del equipo', 'guion', null],
    [3, 'Consejos de limpieza', 'guion', null],
    [3, 'Antes y después', 'guion', null]
  ];
  st.videos = V.map((r, i) => ({
    id: 'dv' + i, demo: true, contractId: 'dc' + r[0], title: r[1], stage: r[2], date: r[3] == null ? '' : D(r[3]),
    start: r[4] || '', end: r[5] || '', place: r[6] || '', notes: '', createdAt: i,
    delivery: r[2] === 'publicado' && r[0] === 1 ? 'final' : r[2] === 'publicado' && r[0] === 2 ? 'preview' : 'none'   // CAMBIO v4: ejemplos de entrega
  }));
  const X = [
    [0, 'Pasajes al local', 40, -6, 'Transporte'], [0, 'Licencia de música', 120, -6, 'Música y licencias'], [0, 'Almuerzo del equipo', 65, -3, 'Alimentación'],
    [1, 'Alquiler de luz LED', 150, -5, 'Equipo'], [1, 'Pasajes', 30, -5, 'Transporte'], [2, 'Edición de reel (externo)', 200, -4, 'Edición externa'],
    [2, 'Impulsar publicación', 100, -2, 'Publicidad'], [3, 'Taxi al consultorio', 25, -1, 'Transporte'],
    [null, 'Internet del mes', 180, -10, 'Internet y software'], [null, 'Batería extra para la cámara', 250, -14, 'Equipo']
  ];
  st.expenses = X.map((r, i) => ({ id: 'de' + i, demo: true, contractId: r[0] == null ? '' : 'dc' + r[0], concept: r[1], amount: r[2], date: D(r[3]), cat: r[4], notes: '', createdAt: i }));
  return st;
}

/* ---------- consultas ---------- */
const stageLabel = k => (S.settings.stages[k] || DEF_STAGES[k]);
const cOf = id => S.contracts.find(c => c.id === id);
const vOf = id => S.videos.find(v => v.id === id);
const bySlot = (a, b) => (a.start || '99:99').localeCompare(b.start || '99:99') || a.title.localeCompare(b.title);
const sum = (arr, k) => arr.reduce((t, x) => t + (+x[k] || 0), 0);
const cExp = id => sum(S.expenses.filter(x => x.contractId === id), 'amount');

function stats(c) {
  const vs = S.videos.filter(v => v.contractId === c.id);
  const n = { guion: 0, grabar: 0, editar: 0, publicado: 0 };
  vs.forEach(v => n[v.stage]++);
  return { n, made: vs.length, pub: n.publicado, total: Math.max(+c.total || 0, vs.length) };
}
function span(v) {
  if (!v.start) return null;
  const s = tm(v.start); let e = v.end ? tm(v.end) : s + 60;
  if (e <= s) e = s + 60;
  return [s, e];
}
function conflictsOf(v) {
  if (!v.date || v.stage === 'publicado') return [];
  const a = span(v); if (!a) return [];
  return S.videos.filter(o => o.id !== v.id && o.date === v.date && o.stage !== 'publicado').filter(o => { const b = span(o); return b && a[0] < b[1] && b[0] < a[1]; });
}
const hasConflict = v => conflictsOf(v).length > 0;
function dueInfo(c) {
  if (c.status === 'terminado') return { text: 'Contrato terminado', cls: '' };
  if (!c.deadline) return { text: 'Sin fecha de entrega', cls: '' };
  const n = diffDays(c.deadline, todayStr());
  if (n < 0) return { text: `Entrega vencida ${rel(c.deadline)}`, cls: 'bad' };
  if (n <= 7) return { text: `Entrega ${rel(c.deadline)}`, cls: 'warn' };
  return { text: `Entrega ${fmtDay(c.deadline)}`, cls: '' };
}
function alerts() {
  const out = [], today = todayStr(), seen = new Set();
  S.contracts.forEach(c => {   // CAMBIO v3: pagos atrasados primero
    const L = lateInfo(c);
    if (L.late.length) out.push({ kind: 'bad', mark: '!', html: `<b>${esc(c.client)}</b> tiene un pago atrasado de ${esc(money(L.pend))} (${L.over} días)${c.sign && L.interest > 0 ? ` · interés ${esc(money(L.interest))}` : ''}`, action: 'hub', id: c.id, btn: ['msg-collect', 'Cobrar'] });
    else if (L.grace.length) out.push({ kind: 'warn', mark: '!', html: `<b>${esc(c.client)}</b>: venció un pago de ${esc(money(sum(L.grace, 'pend')))} (en días de gracia)`, action: 'hub', id: c.id, btn: ['msg-collect', 'Recordar'] });
  });
  S.contracts.filter(c => c.status !== 'terminado').forEach(c => {   // CAMBIO v4: entrega protegida
    const H = holdInfo(c);
    if (H.debt.length) out.push({ kind: 'bad', mark: '!', html: `Entregaste ${H.debt.length} ${H.debt.length === 1 ? 'final' : 'finales'} a <b>${esc(c.client)}</b> con ${esc(money(H.pend))} sin cobrar`, action: 'delivery', id: c.id });
    else if (H.held.length) out.push({ kind: 'warn', mark: '!', html: `<b>${esc(c.client)}</b> tiene ${H.held.length} ${H.held.length === 1 ? 'video terminado' : 'videos terminados'} y debe ${esc(money(H.pend))}: manda solo vista previa`, action: 'delivery', id: c.id });
  });
  S.videos.forEach(v => {
    if (v.stage === 'publicado' || !v.date || v.date < today) return;
    conflictsOf(v).forEach(o => {
      const k = [v.id, o.id].sort().join('|'); if (seen.has(k)) return; seen.add(k);
      out.push({ kind: 'bad', mark: '!', html: `Choque de horario el ${fmtDay(v.date)}: <b>${esc(v.title)}</b> y <b>${esc(o.title)}</b>`, action: 'edit-video', id: v.id });
    });
  });
  S.videos.filter(v => v.date && v.date < today && (v.stage === 'guion' || v.stage === 'grabar')).sort((a, b) => a.date.localeCompare(b.date)).forEach(v => {
    out.push({ kind: 'warn', mark: '!', html: `Sigue sin marcar como grabado: <b>${esc(v.title)}</b> (${rel(v.date)})`, action: 'edit-video', id: v.id, btn: ['mark-rec', 'Grabado'] });
  });
  S.contracts.filter(c => c.status === 'activo' && c.deadline).forEach(c => {
    const st = stats(c), n = diffDays(c.deadline, today);
    if (n <= 7 && st.pub < st.total) {
      out.push({ kind: n < 0 ? 'bad' : 'warn', mark: '!', html: `<b>${esc(c.client)}</b> ${n < 0 ? 'se venció' : 'entrega'} ${rel(c.deadline)} y faltan ${st.total - st.pub} ${st.total - st.pub === 1 ? 'video' : 'videos'} por publicar`, action: 'edit-contract', id: c.id });
    }
  });
  const nodate = S.videos.filter(v => !v.date && v.stage !== 'publicado').length;
  if (nodate) out.push({ kind: 'info', mark: 'i', html: `${nodate} ${nodate === 1 ? 'video sin fecha' : 'videos sin fecha'} para agendar`, href: '#calendario' });
  return out;
}

/* ---------- piezas de HTML ---------- */
const stagePill = k => `<span class="pill"><i class="sd s-${k}"></i>${esc(stageLabel(k))}</span>`;
const timeLabel = v => v.start ? (v.end ? `${v.start}–${v.end}` : v.start) : 'Sin hora';
const emptyMsg = (t, s) => `<div class="empty"><b>${esc(t)}</b>${esc(s)}</div>`;
const conName = v => { const c = cOf(v.contractId); return c ? c.client : 'Sin contrato'; };
const conCol = v => safeColor((cOf(v.contractId) || {}).color, '#7B8799');
const alertBadge = '<span class="badge-bad" title="Choca con otra grabación" aria-label="Choque de horario">!</span>';

function rowHTML(v) {
  const canMark = v.stage === 'guion' || v.stage === 'grabar';
  return `<div class="row ${v.stage === 'publicado' ? 'is-pub' : ''}" style="--c:${conCol(v)}" data-action="edit-video" data-id="${v.id}" tabindex="0" role="button">
    <div class="r-time mono">${esc(timeLabel(v))}</div>
    <div><div class="r-title">${esc(v.title)}</div><div class="r-sub"><i class="dot" style="--c:${conCol(v)}"></i>${esc(conName(v))}${v.place ? ' · ' + esc(v.place) : ''}</div></div>
    <div class="r-end">${hasConflict(v) ? alertBadge : ''}${canMark ? `<button class="btn sm" data-action="mark-rec" data-id="${v.id}">Grabado</button>` : stagePill(v.stage)}</div>
  </div>`;
}
function chipHTML(v) {
  const cf = hasConflict(v);
  return `<button class="chip ${v.stage === 'publicado' ? 'is-pub' : ''}" style="--c:${conCol(v)}" data-drag="video:${v.id}" data-action="edit-video" data-id="${v.id}" title="${esc(v.title)} · ${esc(conName(v))}">${v.start ? `<span class="t">${v.start}</span>` : ''}<span class="n">${esc(v.title)}</span>${cf ? alertBadge : ''}</button>`;
}
function wcardHTML(v, showTime = true) {
  return `<div class="wcard ${v.stage === 'publicado' ? 'is-pub' : ''}" style="--c:${conCol(v)}" data-drag="video:${v.id}" data-action="edit-video" data-id="${v.id}" tabindex="0" role="button">
    ${showTime ? `<span class="wt"><span>${esc(timeLabel(v))}</span>${hasConflict(v) ? alertBadge : ''}</span>` : ''}
    <b>${esc(v.title)}</b><small>${esc(conName(v))}${v.place ? ' · ' + esc(v.place) : ''}</small></div>`;
}
function filterChips(action, current, extra = '') {
  const list = S.contracts.filter(c => c.status !== 'terminado');
  return `<div class="filters" role="group" aria-label="Filtrar por contrato"><button class="fchip ${!current ? 'on' : ''}" data-action="${action}" data-id="">Todos</button>${list.map(c => `<button class="fchip ${current === c.id ? 'on' : ''}" data-action="${action}" data-id="${c.id}"><i style="--c:${safeColor(c.color, '#888')}"></i>${esc(c.client)}</button>`).join('')}${extra}</div>`;
}
const pageHead = (title, sub, actions) => `<header class="head"><div><h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div><div class="head-actions">${actions || ''}</div></header>`;
const bannerHTML = () => `<div class="banner"><span><b>Estos son datos de ejemplo.</b> Muévelos, arrástralos y mira cómo responde. Cuando quieras empezar en serio:</span><button class="btn primary sm" data-action="clear-demo">Empezar con mis contratos</button></div>`;

/* ---------- vistas ---------- */
function viewHoy() {
  const today = todayStr(), h = new Date().getHours();
  const hi = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const items = S.videos.filter(v => v.date === today).sort(bySlot);
  const al = alerts(), urgent = al.filter(a => a.kind !== 'info').length;
  const todo = items.filter(v => v.stage === 'guion' || v.stage === 'grabar').length;
  let lede = items.length ? `Hoy tienes ${items.length} ${items.length === 1 ? 'grabación' : 'grabaciones'}${todo && todo !== items.length ? ` (${todo} por hacer)` : ''}` : 'Hoy no tienes grabaciones';
  lede += urgent ? ` y ${urgent} ${urgent === 1 ? 'cosa' : 'cosas'} por revisar.` : '. Todo en orden.';

  let up = '';
  for (let i = 1; i <= 7; i++) {
    const d = addDays(new Date(), i), s = ds(d), list = S.videos.filter(v => v.date === s).sort(bySlot);
    if (!list.length) continue;
    up += `<div class="dgroup"><h3>${i === 1 ? 'Mañana' : cap(DAYF[dow(d)])} <span class="muted">${d.getDate()} ${MON3[d.getMonth()]}</span></h3>${list.map(v => rowHTML(v)).join('')}</div>`;
  }
  const act = S.contracts.filter(c => c.status === 'activo');
  const mini = act.length ? act.map(c => {
    const st = stats(c), due = dueInfo(c);
    return `<div class="cp" style="--c:${safeColor(c.color, '#888')}" data-action="edit-contract" data-id="${c.id}" tabindex="0" role="button">
      <div class="cp-top"><b><i class="dot"></i>${esc(c.client)}</b><small>${st.pub}/${st.total} publicados</small></div>
      ${stackBar(st)}<div class="r-sub" style="margin-top:6px">${esc(due.text)}</div></div>`;
  }).join('') : emptyMsg('Sin contratos activos', 'Agrega uno para empezar a planear.');
  const amount = sum(S.contracts, 'amount'), paid = sum(S.contracts, 'paid'), owed = Math.max(0, amount - paid);
  const spentM = sum(S.expenses.filter(x => x.date.slice(0, 7) === today.slice(0, 7)), 'amount');
  const lateTot = r2(S.contracts.reduce((t, c) => t + lateInfo(c).pend, 0));

  return `<section class="hero"><p class="eyebrow">${fmtLong(new Date())}</p><h1>${hi}, <em>${esc(S.settings.name)}</em></h1><p class="lede">${lede}</p></section>
  ${S.demo ? bannerHTML() : onboard()}
  <div class="cols">
    <div class="stack-col">
      <section class="card"><div class="ch"><h2>Hoy</h2><button class="btn sm" data-action="new-video" data-date="${today}">+ Grabación</button></div>
        ${items.length ? items.map(v => rowHTML(v)).join('') : emptyMsg('Sin grabaciones hoy', 'Agenda una desde el calendario o con el botón de arriba.')}</section>
      <section class="card"><div class="ch"><h2>Próximos 7 días</h2><a class="link" href="#calendario">Ver calendario</a></div>
        ${up || emptyMsg('Semana libre', 'No hay nada agendado para los próximos 7 días.')}</section>
    </div>
    <div class="stack-col">
      <section class="card"><div class="ch"><h2>Atención</h2></div>${alertsHTML(al)}</section>
      <section class="card"><div class="ch"><h2>Contratos</h2><a class="link" href="#contratos">Ver todos</a></div>${mini}</section>
      <section class="card"><div class="ch"><h2>Por cobrar</h2><a class="link" href="#contratos">Cobros</a></div>
        <p class="big">${esc(money(owed))}<small>de ${esc(money(amount))}</small></p>
        <div class="pbar" style="margin-top:14px"><i style="width:${amount ? Math.min(100, paid / amount * 100) : 0}%"></i></div>
        <p class="r-sub" style="margin-top:8px">Cobrado ${esc(money(paid))} · Gastos del mes ${esc(money(spentM))}</p>
        ${lateTot > 0 ? `<p class="r-sub neg" style="margin-top:6px"><b>Atrasado ${esc(money(lateTot))}</b></p>` : ''}</section>
    </div>
  </div>`;
}
function alertsHTML(al) {
  if (!al.length) return `<p class="ok-line">${svg('check', 18)} Todo en orden. Nada pendiente.</p>`;
  return al.map(a => {
    const inner = `<span class="ai" aria-hidden="true">${a.mark}</span><span class="at">${a.html}</span>${a.btn ? `<button class="btn sm" data-action="${a.btn[0]}" data-id="${a.id}">${a.btn[1]}</button>` : ''}`;
    return a.href ? `<a class="alert ${a.kind}" href="${a.href}">${inner}</a>` : `<div class="alert ${a.kind}" data-action="${a.action}" data-id="${a.id}" tabindex="0" role="button">${inner}</div>`;
  }).join('');
}
function onboard() {
  const hasC = S.contracts.length > 0, hasD = S.videos.some(v => v.date);
  if (hasC && hasD) return '';
  const step = (n, done, t, p, btn) => `<li class="${done ? 'done' : ''}"><span class="n">${done ? svg('check', 16) : n}</span><div><b>${t}</b><p>${p}</p></div>${done ? '' : btn}</li>`;
  return `<section class="card onboard"><h2>Empecemos</h2><ol class="steps">
    ${step(1, hasC, 'Agrega tu primer contrato', 'Cliente, cuántos videos incluye, cuánto pagan y cuándo entregas. Los videos se crean solos.', '<button class="btn primary sm" data-action="new-contract">Agregar contrato</button>')}
    ${step(2, hasD, 'Ponle fecha a una grabación', 'Desde el calendario o con el botón de cada video.', hasC ? '<button class="btn primary sm" data-action="new-video">Agendar</button>' : '')}
  </ol><p class="tip">Para cambiar una grabación de día, arrástrala en el calendario. En el celular, mantén presionado y arrastra.</p></section>`;
}
function stackBar(st) {
  const tot = Math.max(1, st.total);
  return `<div class="sbar" title="${st.pub} publicados de ${st.total}">${['publicado', 'editar', 'grabar', 'guion'].map(k => st.n[k] ? `<i class="s-${k}" style="width:${st.n[k] / tot * 100}%"></i>` : '').join('')}</div>`;
}

function viewCalendario() {
  const cur = pd(UI.cursor), mode = UI.calMode, today = todayStr();
  const vids = S.videos.filter(v => !UI.calContract || v.contractId === UI.calContract);
  const byDate = {}; vids.forEach(v => { if (v.date) (byDate[v.date] = byDate[v.date] || []).push(v); });
  Object.values(byDate).forEach(a => a.sort(bySlot));
  let title, body;
  if (mode === 'mes') {
    title = `${cap(MONF[cur.getMonth()])} ${cur.getFullYear()}`;
    const first = new Date(cur.getFullYear(), cur.getMonth(), 1), dim = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
    const weeks = Math.ceil((dow(first) + dim) / 7), start = startOfWeek(first);
    let cells = '';
    for (let i = 0; i < weeks * 7; i++) {
      const d = addDays(start, i), s = ds(d), list = byDate[s] || [];
      cells += `<div class="day ${d.getMonth() !== cur.getMonth() ? 'out' : ''} ${s === today ? 'today' : ''} ${s === UI.sel ? 'sel' : ''}" data-drop="date:${s}" data-action="sel-day" data-date="${s}" tabindex="0" role="button" aria-label="${fmtLong(d)}, ${list.length} grabaciones">
        <span class="num">${d.getDate()}</span>
        <button class="add" data-action="new-video" data-date="${s}" aria-label="Agregar grabación el ${fmtDay(s)}">+</button>
        <div class="chips">${list.slice(0, 3).map(chipHTML).join('')}${list.length > 3 ? `<span class="more">+${list.length - 3} más</span>` : ''}</div>
        <div class="dots">${list.slice(0, 5).map(v => `<i style="--c:${conCol(v)}"></i>`).join('')}</div></div>`;
    }
    const selList = (byDate[UI.sel] || []);
    body = `<div class="month"><div class="dow">${DAY3.map(d => `<span>${d}</span>`).join('')}</div><div class="mgrid">${cells}</div></div>
      <section class="card daypanel"><div class="ch"><h2>${cap(fmtLong(pd(UI.sel)))}</h2><button class="btn sm" data-action="new-video" data-date="${UI.sel}">+ Grabación</button></div>
      ${selList.length ? selList.map(v => rowHTML(v)).join('') : emptyMsg('Día libre', 'No hay grabaciones. Arrastra un video de “Por programar” o agrega una.')}</section>`;
  } else {
    const ws = startOfWeek(cur), we = addDays(ws, 6);
    title = `${ws.getDate()} ${MON3[ws.getMonth()]} – ${we.getDate()} ${MON3[we.getMonth()]} ${we.getFullYear()}`;
    let cols = '';
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i), s = ds(d), list = byDate[s] || [];
      cols += `<div class="wcol ${s === today ? 'today' : ''}" data-drop="date:${s}"><div class="wh"><span class="wd">${DAY3[i]}</span><span class="wn">${d.getDate()}</span></div>
        <div class="wlist">${list.map(v => wcardHTML(v)).join('')}</div>
        <button class="add" data-action="new-video" data-date="${s}" aria-label="Agregar grabación el ${fmtDay(s)}">+</button></div>`;
    }
    body = `<div class="week">${cols}</div>`;
  }
  const tray = vids.filter(v => !v.date && v.stage !== 'publicado').sort((a, b) => a.title.localeCompare(b.title));
  const trayHTML = `<aside class="card tray" data-drop="tray"><div class="ch"><h2>Por programar</h2><span class="count">${tray.length}</span></div>
    <p class="hint">Arrastra un video a un día. En el celular, mantén presionado y arrastra.</p>
    <div class="wlist">${tray.length ? tray.map(v => wcardHTML(v, false)).join('') : '<p class="hint">Todo tiene fecha.</p>'}</div></aside>`;
  return `${pageHead('Calendario', '', `<button class="btn primary" data-action="new-video" data-date="${mode === 'mes' ? UI.sel : today}">+ Nueva grabación</button>`)}
  <div class="cal-bar"><div class="nav-group"><button class="icon-btn" data-action="cal-prev" aria-label="Anterior">${svg('prev', 18)}</button><button class="btn sm" data-action="cal-today">Hoy</button><button class="icon-btn" data-action="cal-next" aria-label="Siguiente">${svg('next', 18)}</button><h2 class="cal-title">${title}</h2></div>
    <div class="seg" role="group" aria-label="Vista"><button class="${mode === 'mes' ? 'on' : ''}" data-action="cal-mode" data-mode="mes">Mes</button><button class="${mode === 'semana' ? 'on' : ''}" data-action="cal-mode" data-mode="semana">Semana</button></div></div>
  ${filterChips('cal-filter', UI.calContract)}
  <div class="calgrid ${mode === 'semana' ? 'wk' : ''}"><div>${body}</div>${trayHTML}</div>`;
}

function viewContratos() {
  const all = S.contracts, f = UI.cFilter;
  const list = all.filter(c => f === 'todos' || c.status === f);
  const amount = sum(all, 'amount'), paid = sum(all, 'paid'), spent = sum(S.expenses, 'amount');
  const cnt = k => all.filter(c => c.status === k).length;
  const lateAll = all.map(c => ({ c, L: lateInfo(c) })).filter(x => x.L.late.length), lateSum = r2(lateAll.reduce((t, x) => t + x.L.pend, 0));
  const lateBanner = lateAll.length ? `<div class="late"><b>${esc(money(lateSum))} en pagos atrasados</b> en ${lateAll.length} ${lateAll.length === 1 ? 'contrato' : 'contratos'}: ${lateAll.map(x => `<button type="button" class="lnk" data-action="hub" data-id="${x.c.id}">${esc(x.c.client)}</button>`).join(', ')}.<div class="set-row" style="margin-top:8px"><button type="button" class="btn sm primary" data-action="bulk">Recordatorios de cobro</button></div></div>` : '';
  const chips = [['activo', `Activos (${cnt('activo')})`], ['pausado', `Pausados (${cnt('pausado')})`], ['terminado', `Terminados (${cnt('terminado')})`], ['todos', 'Todos']]
    .map(([k, l]) => `<button class="fchip ${f === k ? 'on' : ''}" data-action="c-filter" data-id="${k}">${l}</button>`).join('');
  const cards = list.map(c => {
    const st = stats(c), due = dueInfo(c), L = lateInfo(c), pend = Math.max(0, (+c.amount || 0) - (+c.paid || 0)), ex = cExp(c.id), gain = (+c.paid || 0) - ex;
    const leg = STAGE_KEYS.slice().reverse().filter(k => st.n[k]).map(k => `<span><i class="sd s-${k}"></i>${st.n[k]} ${esc(stageLabel(k).toLowerCase())}</span>`).join('');
    return `<article class="card ccard ${c.status !== 'activo' ? 'off' : ''}" style="--c:${safeColor(c.color, '#888')}" data-action="edit-contract" data-id="${c.id}" tabindex="0" role="button">
      <div class="c-head"><div><h3>${esc(c.client)}${c.demo ? '<span class="tag">ejemplo</span>' : ''}</h3><p>${esc(c.title || 'Sin descripción')}</p></div><span class="pill">${esc(cap(c.status))}</span></div>
      <div>${stackBar(st)}<div class="legend"><span><b>${st.pub}</b> de ${st.total} publicados</span>${leg}</div></div>
      <div class="c-meta"><span class="${due.cls}">${esc(due.text)}</span><span>${st.made} ${st.made === 1 ? 'video creado' : 'videos creados'}</span></div>
      <div class="c-pay"><div class="line"><span>Cobrado</span><b>${esc(money(c.paid))} / ${esc(money(c.amount))}</b></div>
        <div class="pbar"><i style="width:${c.amount ? Math.min(100, c.paid / c.amount * 100) : 0}%"></i></div>
        <div class="line">${pend > 0 ? `<span>Falta <b>${esc(money(pend))}</b></span><button class="btn sm" data-action="pay" data-id="${c.id}">Registrar cobro</button>` : `<span style="color:var(--ok);font-weight:600">${(+c.amount || 0) > 0 ? 'Pagado completo' : 'Sin monto definido'}</span>`}</div>
        <div class="line"><span>Gastos <b>${esc(money(ex))}</b> · Ganancia <b class="${gain < 0 ? 'neg' : ''}">${esc(money(gain))}</b></span><button class="btn sm" data-action="new-expense" data-contract="${c.id}">+ Gasto</button></div>
        <div class="line">${L.late.length ? `<span class="neg"><b>Atrasado ${esc(money(L.pend))}</b> · ${L.over} días</span>` : `<span>${c.sign ? 'Contrato firmado' : 'Contrato sin firmar'}</span>`}<button class="btn sm" data-action="hub" data-id="${c.id}">Cobros y contrato</button></div></div>
    </article>`;
  }).join('');
  return `${pageHead('Contratos', 'Cada contrato lleva sus videos, su entrega y sus cobros.', '<button class="btn" data-action="quote">Cotizar</button><button class="btn primary" data-action="new-contract">+ Nuevo contrato</button>')}
  <div class="sumstrip"><div class="sum"><span>Contratado</span><b>${esc(money(amount))}</b></div><div class="sum"><span>Cobrado</span><b>${esc(money(paid))}</b></div><div class="sum"><span>Gastos</span><b>${esc(money(spent))}</b></div><div class="sum ${paid - spent < 0 ? 'neg' : 'pos'}"><span>Ganancia real</span><b>${esc(money(paid - spent))}</b></div><div class="sum due"><span>Por cobrar</span><b>${esc(money(Math.max(0, amount - paid)))}</b></div></div>
  ${lateBanner}<div class="filters">${chips}</div>
  ${cards ? `<div class="cgrid">${cards}</div>` : `<div class="card">${emptyMsg(all.length ? 'Nada en esta lista' : 'Aún no hay contratos', all.length ? 'Cambia el filtro para ver los demás.' : 'Agrega el primero con el botón de arriba.')}</div>`}`;
}

function viewVideos() {
  const vids = S.videos.filter(v => !UI.vFilter || v.contractId === UI.vFilter);
  const cols = STAGE_KEYS.map(k => {
    const list = vids.filter(v => v.stage === k).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || bySlot(a, b));
    const next = STAGE_KEYS[STAGE_KEYS.indexOf(k) + 1];
    return `<section class="kcol" data-drop="stage:${k}"><header><i class="sd s-${k}"></i><h3>${esc(stageLabel(k))}</h3><span class="count">${list.length}</span><button class="icon-btn sm" data-action="new-video" data-stage="${k}" aria-label="Agregar en ${esc(stageLabel(k))}">+</button></header>
      <div class="kstack">${list.map(v => `<article class="kcard" style="--c:${conCol(v)}" data-drag="video:${v.id}" data-action="edit-video" data-id="${v.id}" tabindex="0" role="button">
        <div class="k-top"><span class="k-con"><i class="dot" style="--c:${conCol(v)}"></i>${esc(conName(v))}</span>${hasConflict(v) ? alertBadge : ''}</div>
        <h4>${esc(v.title)}</h4>
        <div class="k-meta">${v.date ? `<span class="mono">${fmtDay(v.date)}${v.start ? ' · ' + v.start : ''}</span>` : '<span class="muted">Sin fecha</span>'}${v.place ? `<span>${esc(v.place)}</span>` : ''}</div>
        ${delivBadge(v)}
        ${next ? `<button class="adv" data-nodrag data-action="advance" data-id="${v.id}">Pasar a ${esc(stageLabel(next))} →</button>` : ''}</article>`).join('')}</div></section>`;
  }).join('');
  return `${pageHead('Videos', 'Arrastra cada video por su camino, del guion a publicado.', '<button class="btn primary" data-action="new-video">+ Nuevo video</button>')}
  ${filterChips('v-filter', UI.vFilter)}<div class="board">${cols}</div>`;
}

const monthLabel = key => { const [y, m] = key.split('-').map(Number); return `${cap(MONF[m - 1])} ${y}`; };
function xrowHTML(x) {
  const c = cOf(x.contractId);
  return `<div class="xrow" style="--c:${c ? safeColor(c.color, '#888') : '#7B8799'}" data-action="edit-expense" data-id="${x.id}" tabindex="0" role="button">
    <div><div class="r-title">${esc(x.concept)}</div><div class="r-sub"><i class="dot"></i>${esc(c ? c.client : 'General')} · ${esc(x.cat || 'Otros')}</div></div>
    <b class="amt mono">${esc(money(x.amount))}</b></div>`;
}
function viewGastos() {
  const key = UI.gMonth.slice(0, 7);
  const all = S.expenses.filter(x => !UI.gContract || (UI.gContract === '__gen' ? !x.contractId : x.contractId === UI.gContract));
  const mine = all.filter(x => x.date.slice(0, 7) === key).sort((a, b) => b.date.localeCompare(a.date) || a.concept.localeCompare(b.concept));
  const totM = sum(mine, 'amount'), totA = sum(all, 'amount');
  const gc = UI.gContract && UI.gContract !== '__gen' ? cOf(UI.gContract) : null;
  const profit = gc ? (+gc.paid || 0) - totA : sum(S.contracts, 'paid') - sum(S.expenses, 'amount');
  const cats = {}; mine.forEach(x => { const k = x.cat || 'Otros'; cats[k] = (cats[k] || 0) + (+x.amount || 0); });
  const catList = Object.entries(cats).sort((a, b) => b[1] - a[1]), max = catList.length ? catList[0][1] : 1;
  const days = {}; mine.forEach(x => { (days[x.date] = days[x.date] || []).push(x); });
  const dayHTML = Object.keys(days).sort().reverse().map(d => `<div class="dgroup"><h3>${cap(fmtDay(d))} <span class="muted">· ${esc(money(sum(days[d], 'amount')))}</span></h3>${days[d].map(x => xrowHTML(x)).join('')}</div>`).join('');
  const extra = `<button class="fchip ${UI.gContract === '__gen' ? 'on' : ''}" data-action="g-filter" data-id="__gen">Generales</button>`;
  return `${pageHead('Gastos', 'Anota lo que gastas y mira cuánto te queda de cada contrato.', '<button class="btn" data-action="report">Reporte del mes</button><button class="btn primary" data-action="new-expense">+ Nuevo gasto</button>')}
  <div class="sumstrip"><div class="sum"><span>Gastos de ${esc(monthLabel(key).toLowerCase())}</span><b>${esc(money(totM))}</b></div><div class="sum"><span>Gastos ${gc ? 'del contrato' : 'totales'}</span><b>${esc(money(totA))}</b></div><div class="sum ${profit < 0 ? 'neg' : 'pos'}"><span>Ganancia real${gc ? ' del contrato' : ''}</span><b>${esc(money(profit))}</b></div></div>
  <div class="cal-bar"><div class="nav-group"><button class="icon-btn" data-action="g-prev" aria-label="Mes anterior">${svg('prev', 18)}</button><button class="btn sm" data-action="g-today">Este mes</button><button class="icon-btn" data-action="g-next" aria-label="Mes siguiente">${svg('next', 18)}</button><h2 class="cal-title">${esc(monthLabel(key))}</h2></div></div>
  ${filterChips('g-filter', UI.gContract, extra)}
  <div class="cols"><section class="card"><div class="ch"><h2>Movimientos</h2><span class="count">${mine.length}</span></div>${dayHTML || emptyMsg('Sin gastos este mes', 'Anota el primero con el botón de arriba.')}</section>
  <section class="card"><div class="ch"><h2>Por categoría</h2></div>${catList.length ? catList.map(([k, v]) => `<div class="cat"><span>${esc(k)}</span><div class="pbar"><i style="width:${v / max * 100}%"></i></div><b class="mono">${esc(money(v))}</b></div>`).join('') : emptyMsg('Nada que mostrar', 'Aquí verás en qué se va tu dinero.')}</section></div>`;
}
function gStep(n) { const [y, m] = UI.gMonth.split('-').map(Number); UI.gMonth = ds(new Date(y, m - 1 + n, 1)); render(); }

function viewAjustes() {
  const st = S.settings;
  return `${pageHead('Ajustes', 'Hazlo tuyo. Los cambios se guardan solos.', '')}
  <div class="setgrid">
    <section class="card"><div class="ch"><h2>Perfil</h2></div><div class="fields">
      <label class="f">Tu nombre<input id="set-name" value="${esc(st.name)}" maxlength="24" autocomplete="off"></label>
      <label class="f">Moneda<select id="set-cur"><option ${st.cur === 'Bs' ? 'selected' : ''}>Bs</option><option ${st.cur === '$us' ? 'selected' : ''}>$us</option></select></label>
      <div class="f span2">Tema<div class="set-row">${THEMES.map(([k, n]) => `<button type="button" class="btn sm" data-action="set-theme" data-t="${k}" aria-pressed="${st.theme === k}">${n}</button>`).join('')}</div></div>
      <div class="f span2">Color de acento<div class="set-row">${ACCENTS.map(([n, c]) => `<button class="sw-btn" style="--c:${c}" data-action="set-accent" data-c="${c}" aria-pressed="${st.accent === c}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div></div></section>
    <section class="card"><div class="ch"><h2>Contratos y recibos</h2></div><p class="r-sub" style="margin-bottom:10px">Estos datos salen en tus contratos y recibos.</p><div class="fields">
      <label class="f">Tu nombre completo<input id="set-fullname" value="${esc(st.fullName)}" maxlength="80" autocomplete="off"></label>
      <label class="f">Tu C.I.<input id="set-ci" value="${esc(st.ci)}" maxlength="40" autocomplete="off"></label>
      <label class="f">Ciudad<input id="set-city" value="${esc(st.city)}" maxlength="40" autocomplete="off"></label>
      <label class="f span2">Tu domicilio (sale en el contrato)<input id="set-address" value="${esc(st.address)}" maxlength="80" placeholder="Calle, zona, ciudad" autocomplete="off"></label>
      <div class="f">Tu firma<div class="sigprev">${st.sig ? `<img src="${st.sig}" alt="Tu firma">` : '<span class="r-sub">Aún no tienes firma guardada</span>'}</div>
        <div class="set-row"><button class="btn sm" data-action="my-sig">${st.sig ? 'Cambiar firma' : 'Dibujar mi firma'}</button>${st.sig ? '<button class="btn sm danger" data-action="my-sig-del">Quitar</button>' : ''}</div></div></div>
      <h3 class="h3" style="margin-top:16px">Condiciones por defecto de cada contrato nuevo</h3><div class="fields">
      <label class="f">Anticipo (% del total)<input data-term="advancePct" type="number" min="0" max="100" step="1" value="${esc(st.terms.advancePct)}"></label>
      <label class="f">Días de gracia<input data-term="graceDays" type="number" min="0" max="90" step="1" value="${esc(st.terms.graceDays)}"></label>
      <label class="f">Interés por mora (% mensual)<input data-term="lateRate" type="number" min="0" max="20" step="0.1" value="${esc(st.terms.lateRate)}"></label>
      <label class="f">Pausar el trabajo tras (días)<input data-term="suspendDays" type="number" min="0" max="365" step="1" value="${esc(st.terms.suspendDays)}"></label>
      <label class="f">Rondas de cambios incluidas<input data-term="revisions" type="number" min="0" max="20" step="1" value="${esc(st.terms.revisions)}"></label></div></section>
    <section class="card"><div class="ch"><h2>Etapas de un video</h2></div><p class="r-sub" style="margin-bottom:10px">Cambia los nombres como te acomode.</p><div class="fields">
      ${STAGE_KEYS.map(k => `<label class="f">${esc(DEF_STAGES[k])}<input data-stage-name="${k}" value="${esc(stageLabel(k))}" maxlength="20" autocomplete="off"></label>`).join('')}</div></section>
    <section class="card"><div class="ch"><h2>Respaldo</h2></div>
      <p class="r-sub" style="margin-bottom:10px">Tus datos viven en este navegador. Descarga el archivo o copia el texto y guárdalo en un lugar seguro (por ejemplo, en un mensaje a ti mismo). Para restaurar, abre el archivo o pega el texto y pulsa Importar.</p>
      <label class="f">Respaldo<textarea id="backup" rows="4" placeholder="Pulsa “Copiar respaldo” o pega aquí un respaldo para importarlo" spellcheck="false"></textarea></label>
      <div class="set-row" style="margin-top:10px"><button class="btn primary sm" data-action="backup-download">Descargar archivo</button><button class="btn sm" data-action="backup-copy">Copiar respaldo</button><button class="btn sm" data-action="backup-import">Importar</button><label class="btn sm" style="cursor:pointer">Abrir archivo<input type="file" id="backup-file" accept=".json,application/json" hidden></label></div></section>
    <section class="card"><div class="ch"><h2>Datos</h2></div><div class="set-row">
      ${S.contracts.length === 0 ? '<button class="btn sm" data-action="load-demo">Cargar datos de ejemplo</button>' : ''}
      <button class="btn sm danger" data-action="wipe">Borrar todo</button></div>
      <p class="r-sub" style="margin-top:10px">Borrar todo se puede deshacer durante unos segundos.</p></section>
  </div>`;
}

const VIEWS = { hoy: viewHoy, calendario: viewCalendario, contratos: viewContratos, videos: viewVideos, gastos: viewGastos, ajustes: viewAjustes };
const route = () => { const r = location.hash.slice(1); return VIEWS[r] ? r : 'hoy'; };

/* CAMBIO: tema claro / oscuro elegido por el usuario (auto = el del dispositivo) */
const THEMES = [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']];
function isDark() { const t = S && S.settings.theme; return t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
function applyTheme() {
  const t = S ? S.settings.theme : 'auto', root = document.documentElement;
  if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', isDark() ? '#0E1A26' : '#F4F6F8');
  $$('[data-action=toggle-theme]').forEach(b => { const d = isDark(); b.setAttribute('aria-label', d ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'); b.title = b.getAttribute('aria-label'); b.innerHTML = d ? SUN : MOON; });
}
const SUN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme());

function render() {
  if (!S) return;
  applyTheme();
  // CAMBIO v5: con Acero el color lo pone el tema (acero en claro, metal en oscuro); con otro acento se fija ese color
  const ac = safeColor(S.settings.accent, ACCENTS[0][1]), rs0 = document.documentElement.style;
  if (ac.toLowerCase() === ACCENTS[0][1].toLowerCase()) { rs0.removeProperty('--accent'); rs0.removeProperty('--on-accent'); } else { rs0.setProperty('--accent', ac); rs0.setProperty('--on-accent', '#fff'); }
  const r = route(), y = window.scrollY;
  $$('[data-r]').forEach(a => { const on = a.dataset.r === r; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $$('.bn').forEach(el => { el.textContent = S.settings.name || 'Checo'; });
  $('#view').innerHTML = VIEWS[r]();
  window.scrollTo(0, y);
}
function buildNav() {
  const html = ROUTES.map(([k, l]) => `<a href="#${k}" data-r="${k}">${svg(k)}<span>${l}</span></a>`).join('');
  $('#nav').innerHTML = html; $('#tabs').innerHTML = html;
}

/* ---------- ventanas (formularios) ---------- */
function openModal(html, cls = '', onOpen) {
  const d = $('#dlg'); d.innerHTML = html; d.className = cls;
  Object.keys(PADS).forEach(k => { delete PADS[k]; });
  if (!d.open) d.showModal();
  if (onOpen) onOpen();
  const first = document.activeElement;   // CAMBIO: el autoenfoque no le quita el foco a quien ya empezó a escribir en otro campo
  setTimeout(() => { const a = d.querySelector('[autofocus]'); if (a && document.activeElement === first) a.focus(); }, 30);
}
function closeModal() { const d = $('#dlg'); if (d.open) d.close(); }
const closeBtn = `<button type="button" class="icon-btn" data-action="close" aria-label="Cerrar">${svg('close', 18)}</button>`;

function openContractForm(c) {
  const isNew = !c;
  if (isNew) { const used = new Set(S.contracts.map(x => x.color)); c = { client: '', title: '', total: 4, amount: '', paid: '', deadline: '', phone: '', ci: '', legalName: '', rep: '', repCI: '', address: '', startDate: todayStr(), status: 'activo', color: COLORS.find(k => !used.has(k)) || COLORS[S.contracts.length % COLORS.length], notes: '' }; }
  const vids = isNew ? [] : S.videos.filter(v => v.contractId === c.id).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  openModal(`<form id="f-contract" class="form" data-id="${isNew ? '' : c.id}">
    <div class="m-head"><h2>${isNew ? 'Nuevo contrato' : 'Editar contrato'}</h2>${closeBtn}</div>
    <div class="fields">
      <label class="f span2">Cliente<input name="client" required value="${esc(c.client)}" autocomplete="off" ${isNew ? 'autofocus' : ''}></label>
      <label class="f span2">Trabajo<input name="title" value="${esc(c.title)}" placeholder="Ej. Reels del menú y del local" autocomplete="off"></label>
      <label class="f">Videos del contrato<input name="total" type="number" min="1" step="1" required inputmode="numeric" value="${esc(c.total)}"></label>
      <label class="f">Estado<select name="status">${['activo', 'pausado', 'terminado'].map(s => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${cap(s)}</option>`).join('')}</select></label>
      <label class="f">Monto total (${esc(S.settings.cur)})<input name="amount" type="number" min="0" step="any" inputmode="decimal" value="${esc(c.amount)}" ${c.sign ? 'readonly title="Contrato firmado: quita las firmas para cambiar el monto"' : ''}></label>
      <label class="f">${isNew ? 'Anticipo ya recibido' : 'Cobrado'} (${esc(S.settings.cur)})<input name="paid" type="number" min="0" step="any" inputmode="decimal" value="${esc(c.paid)}" ${isNew ? '' : 'readonly title="Los cobros se registran en Cobros y recibos"'}></label>
      <label class="f">Fecha de inicio<input name="startDate" type="date" value="${esc(c.startDate)}"></label>
      <label class="f">Fecha de entrega<input name="deadline" type="date" value="${esc(c.deadline)}"></label>
      <label class="f">WhatsApp del cliente<input name="phone" type="tel" inputmode="tel" value="${esc(c.phone)}" placeholder="Ej. 71234567" autocomplete="off"></label>
      <label class="f">C.I. / NIT del cliente<input name="ci" value="${esc(c.ci)}" autocomplete="off"></label>
      <details class="span2 legal" ${c.legalName || c.rep || c.address ? 'open' : ''}><summary>Datos legales para el contrato (nombre completo, representante, domicilio)</summary><div class="sub2">
        <label class="f span2">Nombre completo o razón social<input name="legalName" value="${esc(c.legalName)}" placeholder="Como figura en su carnet o NIT" autocomplete="off"></label>
        <label class="f">Representante (si es empresa)<input name="rep" value="${esc(c.rep)}" autocomplete="off"></label>
        <label class="f">C.I. del representante<input name="repCI" value="${esc(c.repCI)}" autocomplete="off"></label>
        <label class="f span2">Domicilio del cliente<input name="address" value="${esc(c.address)}" placeholder="Calle, zona, ciudad" autocomplete="off"></label></div></details>
      <fieldset class="f span2"><legend>Color</legend><div class="swatches">${COLORS.map(k => `<label class="sw" style="--c:${k}"><input type="radio" name="color" value="${k}" ${c.color === k ? 'checked' : ''} aria-label="Color ${k}"><span></span></label>`).join('')}</div></fieldset>
      <label class="f span2">Notas<textarea name="notes" rows="3">${esc(c.notes)}</textarea></label>
      ${isNew ? '<label class="check span2"><input type="checkbox" name="mk" checked> Crear los videos vacíos en la etapa “Guion”</label>' : ''}
    </div>
    ${isNew ? '' : `<div class="vl-head"><h3>Cobros, recibos y contrato</h3><button type="button" class="btn sm primary" data-action="hub" data-id="${c.id}">Abrir</button></div>
      <div class="vl-head"><h3>Videos de este contrato (${vids.length})</h3><button type="button" class="btn sm" data-action="new-video" data-contract="${c.id}">+ Video</button></div>
      <div class="vlist">${vids.length ? vids.map(v => rowHTML(v)).join('') : '<p class="hint-line" style="padding:12px">Aún no hay videos.</p>'}</div>`}
    <div class="m-foot">${isNew ? '' : `<button type="button" class="btn ghost danger" data-action="del-contract" data-id="${c.id}">Eliminar</button>`}<span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div>
  </form>`);
}
function submitContract(form) {
  const f = new FormData(form), id = form.dataset.id;
  const o = {
    client: String(f.get('client')).trim(), title: String(f.get('title')).trim(), total: Math.max(1, parseInt(f.get('total'), 10) || 1),
    status: f.get('status'), amount: Math.max(0, +f.get('amount') || 0), paid: Math.max(0, +f.get('paid') || 0), deadline: f.get('deadline') || '',
    color: safeColor(f.get('color'), COLORS[0]), notes: String(f.get('notes')).trim(),
    // CAMBIO v3
    phone: String(f.get('phone') || '').trim().slice(0, 30), ci: String(f.get('ci') || '').trim().slice(0, 40), startDate: f.get('startDate') || todayStr(),
    legalName: String(f.get('legalName') || '').trim().slice(0, 160), rep: String(f.get('rep') || '').trim().slice(0, 160), repCI: String(f.get('repCI') || '').trim().slice(0, 40), address: String(f.get('address') || '').trim().slice(0, 160)
  };
  if (!o.client) { toast('Escribe el nombre del cliente'); return; }
  if (id) { const k = cOf(id), { paid, ...rest } = o; if (k.sign) delete rest.amount; Object.assign(k, rest); }   // CAMBIO: lo cobrado solo cambia con cobros; firmado = monto fijo
  else {
    if (S.demo) dropDemo();
    if (o.amount > 0) o.paid = Math.min(o.paid, o.amount);
    const c = { id: uid(), createdAt: Date.now(), ...o, terms: { ...S.settings.terms }, payments: [], sign: null };
    if (o.paid > 0) c.payments.push({ id: uid(), date: o.startDate, amount: o.paid, method: '', note: 'Anticipo recibido', receiptNo: 0 });
    syncPaid(c);
    S.contracts.push(c);
    if (f.get('mk')) for (let i = 1; i <= o.total; i++) S.videos.push({ id: uid(), createdAt: Date.now() + i, contractId: c.id, title: `Video ${i}`, stage: 'guion', date: '', start: '', end: '', place: '', notes: '' });
  }
  closeModal(); commit(); toast(id ? 'Contrato guardado' : 'Contrato creado');
}
function dropDemo() {
  S.contracts = S.contracts.filter(c => !c.demo); S.videos = S.videos.filter(v => !v.demo); S.expenses = S.expenses.filter(x => !x.demo); S.demo = false;
  S.settings.receiptNext = 1 + Math.max(0, ...S.contracts.flatMap(c => c.payments.map(p => p.receiptNo)));   // CAMBIO: los recibos de ejemplo no dejan huecos
}

function openVideoForm(v, def = {}) {
  if (!S.contracts.length) { toast('Primero agrega un contrato'); openContractForm(); return; }
  const isNew = !v;
  if (isNew) {
    const first = S.contracts.find(c => c.status === 'activo') || S.contracts[0];
    v = { title: '', contractId: def.contractId || UI.vFilter || UI.calContract || first.id, stage: def.stage || 'guion', date: def.date || '', start: '', end: '', place: '', notes: '' };
  }
  openModal(`<form id="f-video" class="form" data-id="${isNew ? '' : v.id}">
    <div class="m-head"><h2>${isNew ? 'Nuevo video' : 'Editar video'}</h2>${closeBtn}</div>
    <div class="fields">
      <label class="f span2">Título<input name="title" required value="${esc(v.title)}" autocomplete="off" ${isNew ? 'autofocus' : ''}></label>
      <label class="f">Contrato<select name="contractId">${S.contracts.map(c => `<option value="${c.id}" ${c.id === v.contractId ? 'selected' : ''}>${esc(c.client)}</option>`).join('')}</select></label>
      <label class="f">Etapa<select name="stage">${STAGE_KEYS.map(k => `<option value="${k}" ${k === v.stage ? 'selected' : ''}>${esc(stageLabel(k))}</option>`).join('')}</select></label>
      <label class="f">Fecha de grabación<input name="date" type="date" value="${esc(v.date)}"></label>
      <div class="f" style="grid-template-columns:1fr 1fr;gap:10px"><label class="f">Inicio<input name="start" type="time" value="${esc(v.start)}"></label><label class="f">Fin<input name="end" type="time" value="${esc(v.end)}"></label></div>
      <p class="hint-line span2" id="v-hint" aria-live="polite"></p>
      <label class="f span2">Lugar<input name="place" value="${esc(v.place)}" placeholder="Ej. Local del cliente" autocomplete="off"></label>
      <label class="f span2">Entrega al cliente<select name="delivery">${Object.entries(DELIV).map(([k, l]) => `<option value="${k}" ${k === delivOf(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="hint-line span2" id="v-hold" aria-live="polite"></p>
      <label class="check span2" id="v-force" hidden><input type="checkbox" name="force"> Entregar el final aunque falte cobrar (excepción)</label>
      <label class="f span2">Guion o notas<textarea name="notes" rows="4">${esc(v.notes)}</textarea></label>
    </div>
    <div class="m-foot">${isNew ? '' : `<button type="button" class="btn ghost danger" data-action="del-video" data-id="${v.id}">Eliminar</button>`}<span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div>
  </form>`);
  updateHint(); updateHold();
}
function updateHint() {
  const form = $('#f-video'); if (!form) return;
  const f = new FormData(form), hint = $('#v-hint');
  const tmp = { id: form.dataset.id || '__new', date: f.get('date') || '', start: f.get('start') || '', end: f.get('end') || '', stage: f.get('stage') };
  if (tmp.start && tmp.end && tm(tmp.end) <= tm(tmp.start)) { hint.className = 'hint-line span2 bad'; hint.textContent = 'La hora de fin debe ser después de la de inicio.'; return; }
  const cf = conflictsOf(tmp);
  hint.className = 'hint-line span2' + (cf.length ? ' bad' : '');
  hint.textContent = cf.length ? `Choca con “${cf[0].title}” (${timeLabel(cf[0])}).` : (tmp.date && !tmp.start ? 'Agrega una hora para detectar choques con otras grabaciones.' : '');
}
function submitVideo(form) {
  const f = new FormData(form), id = form.dataset.id;
  const o = { title: String(f.get('title')).trim(), contractId: f.get('contractId'), stage: f.get('stage'), date: f.get('date') || '', start: f.get('start') || '', end: f.get('end') || '', place: String(f.get('place')).trim(), notes: String(f.get('notes')).trim(), delivery: ['none', 'preview', 'final'].includes(f.get('delivery')) ? f.get('delivery') : 'none' };
  if (!o.title) { toast('Escribe un título'); return; }
  if (o.start && o.end && tm(o.end) <= tm(o.start)) { toast('La hora de fin debe ser después de la de inicio'); return; }
  if (!o.start) o.end = '';
  { const k = id ? vOf(id) : null, c = cOf(o.contractId);   // CAMBIO v4: no entregar el final si falta cobrar (salvo excepción marcada)
    if (o.delivery === 'final' && (!k || delivOf(k) !== 'final') && c && pendOf(c) > 0 && !f.get('force')) { toast(`${c.client} debe ${money(pendOf(c))}: deja vista previa o marca la excepción`); return; } }
  let prev = null, v;
  if (id) { v = vOf(id); prev = v.stage; Object.assign(v, o); }
  else { v = { id: uid(), createdAt: Date.now(), ...o }; if ((cOf(o.contractId) || {}).demo) v.demo = true; S.videos.push(v); }
  closeModal(); commit();
  if (o.stage === 'publicado' && prev !== 'publicado') confetti();
  const cf = conflictsOf(v);
  toast(cf.length ? `Guardado. Ojo: choca con “${cf[0].title}”` : 'Video guardado');
}
function openExpenseForm(x, def = {}) {
  const isNew = !x;
  if (isNew) x = { concept: '', amount: '', date: def.date || todayStr(), cat: 'Otros', contractId: def.contractId || (UI.gContract && UI.gContract !== '__gen' ? UI.gContract : ''), notes: '' };
  openModal(`<form id="f-expense" class="form" data-id="${isNew ? '' : x.id}">
    <div class="m-head"><h2>${isNew ? 'Nuevo gasto' : 'Editar gasto'}</h2>${closeBtn}</div>
    <div class="fields">
      <label class="f span2">Concepto<input name="concept" required value="${esc(x.concept)}" placeholder="Ej. Pasajes a la grabación" autocomplete="off" ${isNew ? 'autofocus' : ''}></label>
      <label class="f">Monto (${esc(S.settings.cur)})<input name="amount" type="number" min="0.01" step="any" inputmode="decimal" required value="${esc(x.amount)}"></label>
      <label class="f">Fecha<input name="date" type="date" required value="${esc(x.date)}"></label>
      <label class="f">Categoría<select name="cat">${EXP_CATS.map(k => `<option ${k === x.cat ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
      <label class="f">Contrato<select name="contractId"><option value="">General (sin contrato)</option>${S.contracts.map(c => `<option value="${c.id}" ${c.id === x.contractId ? 'selected' : ''}>${esc(c.client)}</option>`).join('')}</select></label>
      <label class="f span2">Notas<textarea name="notes" rows="2">${esc(x.notes)}</textarea></label>
    </div>
    <div class="m-foot">${isNew ? '' : `<button type="button" class="btn ghost danger" data-action="del-expense" data-id="${x.id}">Eliminar</button>`}<span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div>
  </form>`);
}
function submitExpense(form) {
  const f = new FormData(form), id = form.dataset.id;
  const o = { concept: String(f.get('concept')).trim(), amount: Math.round((+f.get('amount') || 0) * 100) / 100, date: f.get('date') || todayStr(), cat: f.get('cat'), contractId: f.get('contractId') || '', notes: String(f.get('notes')).trim() };
  if (!o.concept) { toast('Escribe en qué gastaste'); return; }
  if (o.amount <= 0) { toast('Escribe un monto mayor a cero'); return; }
  const cur = id ? S.expenses.find(x => x.id === id) : null;
  if (cur) Object.assign(cur, o);
  else { const x = { id: uid(), createdAt: Date.now(), ...o }; if ((cOf(o.contractId) || {}).demo) x.demo = true; S.expenses.push(x); UI.gMonth = o.date.slice(0, 7) + '-01'; }
  closeModal(); commit(); toast(cur ? 'Gasto guardado' : 'Gasto anotado');
}
/* ---------- v3: cobros, mora, recibos, contrato y firma ---------- */
const r2 = n => Math.round((+n || 0) * 100) / 100;
const fmtDMY = s => { if (!s) return '—'; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
const fmtTS = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${fmtDMY(ds(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const longDate = s => { const d = pd(s); return `${d.getDate()} de ${MONF[d.getMonth()]} de ${d.getFullYear()}`; };
const recNo = n => 'REC-' + String(n).padStart(4, '0');
const syncPaid = c => { c.paid = r2(sum(c.payments, 'amount')); };
const signerOf = () => S.settings.fullName || S.settings.name || '';

// Calendario de pagos que sale de las condiciones; los cobros se asignan en orden (primero el anticipo).
function scheduleOf(c) {
  const amt = +c.amount || 0; if (amt <= 0) return [];
  const t = c.terms, today = todayStr(), pct = t.advancePct;
  let items;
  if (pct >= 100) items = [{ key: 'all', label: 'Pago único', amount: amt, due: c.startDate }];
  else if (pct <= 0) items = [{ key: 'bal', label: 'Pago contra entrega', amount: amt, due: c.deadline || '' }];
  else { const adv = Math.round(amt * pct) / 100; items = [{ key: 'adv', label: `Anticipo (${num(pct)}%)`, amount: adv, due: c.startDate }, { key: 'bal', label: 'Saldo contra entrega', amount: r2(amt - adv), due: c.deadline || '' }]; }
  let left = +c.paid || 0;
  return items.map(it => {
    const alloc = Math.min(left, it.amount); left = Math.max(0, left - alloc);
    const pend = r2(it.amount - alloc);
    let status = 'pendiente', over = 0, late = 0, interest = 0;
    if (pend <= 0) status = 'pagado';
    else if (it.due) {
      over = diffDays(today, it.due);
      if (over > 0) { late = over - t.graceDays; if (late > 0) { status = 'atrasado'; interest = r2(pend * t.lateRate / 100 * late / 30); } else status = 'gracia'; }
    }
    return { ...it, paid: alloc, pend, status, over: Math.max(0, over), late: Math.max(0, late), interest };
  });
}
function lateInfo(c) {
  const items = scheduleOf(c), late = items.filter(i => i.status === 'atrasado'), grace = items.filter(i => i.status === 'gracia');
  return { items, late, grace, pend: r2(sum(late, 'pend')), interest: r2(sum(late, 'interest')), over: late.reduce((m, i) => Math.max(m, i.over), 0) };
}

// SHA-256 (código de integridad del contrato firmado)
function sha256(str) {
  const b = new TextEncoder().encode(str), l = b.length, n = ((l + 8) >> 6) + 1, w = new Uint32Array(n * 16);
  for (let i = 0; i < l; i++) w[i >> 2] |= b[i] << (24 - (i & 3) * 8);
  w[l >> 2] |= 0x80 << (24 - (l & 3) * 8); w[n * 16 - 1] = l * 8;
  const pr = []; for (let k = 2; pr.length < 64; k++) if (pr.every(p => k % p)) pr.push(k);
  const fr = x => Math.floor((x - Math.floor(x)) * 4294967296), K = pr.map(p => fr(Math.cbrt(p)));
  let h = pr.slice(0, 8).map(p => fr(Math.sqrt(p)));
  const rr = (x, k) => (x >>> k) | (x << (32 - k)), W = new Uint32Array(64);
  for (let o = 0; o < w.length; o += 16) {
    for (let i = 0; i < 16; i++) W[i] = w[o + i];
    for (let i = 16; i < 64; i++) { const a = W[i - 15], c = W[i - 2]; W[i] = (W[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + W[i - 7] + (rr(c, 17) ^ rr(c, 19) ^ (c >>> 10))) >>> 0; }
    let [a, b2, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b2) ^ (a & c) ^ (b2 & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b2; b2 = a; a = (t1 + t2) >>> 0;
    }
    const v = [a, b2, c, d, e, f, g, hh]; h = h.map((x, i) => (x + v[i]) >>> 0);
  }
  return h.map(x => x.toString(16).padStart(8, '0')).join('');
}
const shortHash = h => h ? h.slice(0, 24).replace(/(.{6})/g, '$1 ').trim().toUpperCase() : '';

// Número a letras (español)
const W_U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const W_T = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const W_H = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
function w999(n) {
  if (n === 100) return 'cien';
  const h = Math.floor(n / 100), r = n % 100; let t = W_H[h];
  if (r) { if (t) t += ' '; if (r < 30) t += W_U[r]; else { t += W_T[Math.floor(r / 10)]; if (r % 10) t += ' y ' + W_U[r % 10]; } }
  return t;
}
const apo = t => t.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');
function words(n) {
  n = Math.floor(n); if (n === 0) return 'cero';
  const m = Math.floor(n / 1e6), k = Math.floor(n % 1e6 / 1e3), r = n % 1000, p = [];
  if (m) p.push(m === 1 ? 'un millón' : apo(w999(m)) + ' millones');
  if (k) p.push(k === 1 ? 'mil' : apo(w999(k)) + ' mil');
  if (r) p.push(w999(r));
  return p.join(' ');
}
function amountWords(n) {
  n = r2(n); const e = Math.floor(n), c = Math.round((n - e) * 100), w = words(e);
  return `Son: ${cap(w)} ${pad(c)}/100 ${S.settings.cur === '$us' ? 'dólares estadounidenses' : 'bolivianos'}`;
}

// El contrato se arma con los datos y las condiciones; al firmar se guarda una copia exacta.
// CAMBIO v5: estructura tomada del boceto del abogado (partes, antecedentes, objeto, alcance, plazos,
// honorarios, obligaciones, naturaleza civil, confidencialidad, terminación, controversias, conformidad)
// + cláusulas propias de cobro (anticipo, entrega protegida, mora, suspensión, revisiones, cancelación).
// Un renglón = un párrafo (se separan con \n). OJO: el orden de las claves del doc no se toca (lo usa el hash).
function buildContract(c, when) {
  const T = c.terms, S0 = S.settings, blank = '________', amt = +c.amount || 0, pct = T.advancePct, n = Math.max(1, +c.total || 1);
  const me = S0.fullName || S0.name || blank, meCI = S0.ci || blank, city = S0.city || 'La Paz', today = when || todayStr();
  const party = c.legalName || c.client, vid = n === 1 ? 'video' : 'videos';
  const cl = [], no = () => cl.length + 1, add = (h, ...lines) => cl.push([h, lines.filter(Boolean).join('\n')]);
  const sc = scheduleOf(c).map(i => `${i.label}: ${money(i.amount)}${i.due ? `, a más tardar el ${fmtDMY(i.due)}` : ', al momento de la entrega'}`).join('; ');
  const meTxt = `${me}, mayor de edad, hábil por derecho, con C.I. ${meCI}, con domicilio en ${S0.address || blank}, quien actúa en ejercicio libre e independiente de su actividad`;
  const clTxt = c.rep
    ? `${party}${c.ci ? `, con NIT/C.I. ${c.ci}` : ''}, representada en este acto por ${c.rep}, mayor de edad, hábil por derecho, con C.I. ${c.repCI || blank}, acreditando su personería mediante ${blank}, con domicilio en ${c.address || blank}`
    : `${party}, mayor de edad, hábil por derecho, con C.I./NIT ${c.ci || blank}, con domicilio en ${c.address || blank}`;
  add('DE LAS PARTES INTERVINIENTES', 'Intervienen en la celebración de este contrato:',
    `1. Por una parte, y en calidad de EL PRESTADOR, ${meTxt}.`,
    `2. Por otra parte, y en calidad de EL CLIENTE, ${clTxt}.`);
  add('ANTECEDENTES', '2.1. EL PRESTADOR se dedica a la producción de videos y contenido audiovisual para marketing.',
    `2.2. EL CLIENTE requiere contratar la producción de ${n} ${vid}${c.title ? `: ${c.title}` : ''}.`);
  add('OBJETO DEL CONTRATO', `Por el presente contrato, EL CLIENTE contrata los servicios independientes de EL PRESTADOR para que produzca ${n} ${vid} de marketing${c.title ? `: ${c.title}` : ''}, sin subordinación ni dependencia laboral.`);
  add('ALCANCE DE LOS SERVICIOS', `El precio pactado cubre exclusivamente la producción (grabación, edición y entrega) de ${n} ${vid}, con las rondas de cambios de la cláusula de REVISIONES.`,
    '4.1. Trabajos adicionales: cualquier requerimiento fuera de este alcance (videos o grabaciones extra, cambios de guion después de aprobado, nuevos formatos) se acordará antes y por escrito, con su alcance, plazo y precio.',
    '4.2. Gastos externos: los gastos acordados por escrito (locación, viáticos, publicidad pagada, licencias) corren por cuenta de EL CLIENTE.');
  add('PLAZOS Y CRONOGRAMA',
    pct > 0 ? `${no()}.1. Anticipo y agenda: el anticipo del ${num(pct)}% debe pagarse antes de la primera grabación. Sin anticipo no se reserva fecha de grabación.` : '',
    `${no()}.${pct > 0 ? 2 : 1}. Entrega: ${c.deadline ? `la fecha de entrega prevista es el ${fmtDMY(c.deadline)}` : 'la fecha de entrega se fijará por escrito entre las partes'}.`,
    `${no()}.${pct > 0 ? 3 : 2}. Corrimiento de plazos: si EL CLIENTE entrega tarde el material, los accesos, las aprobaciones o el anticipo, los plazos de EL PRESTADOR se corren automáticamente por la misma cantidad de días de retraso.`);
  add('PLAZO DE VIGENCIA', `Este contrato rige desde ${c.startDate ? `el ${fmtDMY(c.startDate)}` : 'su firma'} hasta la entrega de los videos finales y el pago total del precio. Cualquier ampliación o nueva producción se acuerda por escrito entre ambas partes.`);
  add('PRECIO Y FORMA DE PAGO', amt > 0
    ? `${no()}.1. Monto: por la producción íntegra de los servicios de este contrato, EL CLIENTE pagará a EL PRESTADOR un precio total de ${money(amt)} (${amountWords(amt).replace(/^Son: /, '')}).`
    : `${no()}.1. Monto: el precio total es de ${blank}.`,
    amt > 0
      ? `${no()}.2. Modalidad y oportunidad de pago: ${sc}. Los pagos pueden hacerse en efectivo, transferencia o QR, y EL PRESTADOR entregará un recibo por cada pago.`
      : `${no()}.2. Modalidad y oportunidad de pago: se pagará en las fechas que las partes acuerden por escrito. EL PRESTADOR entregará un recibo por cada pago.`);
  add('ENTREGA DE LOS VIDEOS Y PROPIEDAD DEL MATERIAL', 'Mientras exista saldo pendiente, EL PRESTADOR entregará solo vistas previas (con marca de agua o en baja calidad). Los videos finales y la autorización para usarlos se entregan al pagar el 100% del precio, y recién entonces quedan en propiedad y libre disponibilidad de EL CLIENTE. EL PRESTADOR conserva el material original hasta el pago total.');
  if (T.lateRate > 0) add('MORA E INTERESES', `Si EL CLIENTE no paga en la fecha acordada, tiene ${T.graceDays} ${T.graceDays === 1 ? 'día' : 'días'} de gracia. Pasado ese plazo, el saldo vencido genera un interés por mora del ${num(T.lateRate)}% mensual (interés simple, calculado por día) hasta el pago efectivo.`);
  if (T.suspendDays > 0) add('SUSPENSIÓN DEL TRABAJO', `Si el atraso supera ${T.suspendDays} días desde el vencimiento, EL PRESTADOR puede pausar el trabajo y no entregar material hasta que se regularice el pago. Los plazos de entrega se extienden por el mismo tiempo.`);
  add('REVISIONES', `El precio incluye ${T.revisions} ${T.revisions === 1 ? 'ronda' : 'rondas'} de cambios por video. Las rondas adicionales se cotizan aparte.`);
  add('OBLIGACIONES DE LAS PARTES', 'Para la adecuada ejecución del servicio:',
    'EL PRESTADOR se obliga a producir los videos con calidad profesional y a entregarlos en los plazos pactados.',
    'EL CLIENTE se obliga a:',
    'a) Entregar a tiempo los textos, guiones, logos, accesos y demás información necesaria para producir los videos.',
    'b) Facilitar la locación, los permisos y las personas que deban participar en las grabaciones.',
    'c) Designar un contacto único para coordinar y aprobar los avances.',
    'd) Responder las aprobaciones y pagar los montos en la forma y plazos establecidos.',
    'e) Responder por los derechos de los logos, marcas, música e imágenes de terceros que entregue para los videos.');
  add('NATURALEZA CIVIL Y COMERCIAL (AUSENCIA DE RELACIÓN LABORAL)', 'Las partes dejan expresa constancia de que este contrato es de naturaleza estrictamente civil y comercial (prestación de servicios independientes de producción audiovisual), por lo que no existe ni existirá relación laboral, subordinación jurídica, dependencia económica ni sujeción a horario fijo bajo la Ley General del Trabajo.',
    'En consecuencia, EL CLIENTE queda exento del pago de sueldos, aguinaldos, indemnizaciones, vacaciones y aportes a la seguridad social respecto de EL PRESTADOR.');
  add('NO EXCLUSIVIDAD', 'EL PRESTADOR conserva plena libertad para prestar servicios a terceros, siempre que no genere un conflicto de intereses directo con EL CLIENTE ni comprometa el cumplimiento de los plazos pactados.');
  add('CONFIDENCIALIDAD', 'Cada parte guardará reserva sobre la información comercial de la otra a la que acceda por este contrato (precios, estrategias, clientes, material sin publicar). Esta obligación rige durante el contrato y por dos (2) años después de su terminación, cualquiera sea la causa.');
  add('CANCELACIÓN, TERMINACIÓN Y RESOLUCIÓN',
    `${no()}.1. Cancelación por EL CLIENTE: si EL CLIENTE cancela el contrato, lo notificará por escrito; el anticipo no se devuelve, el trabajo ya grabado o editado a esa fecha se cobra según el avance, y EL PRESTADOR puede retener el material hasta recibir ese pago.`,
    `${no()}.2. Resolución por incumplimiento: el incumplimiento grave y reiterado de las obligaciones esenciales por cualquiera de las partes faculta a la parte cumplidora a exigir la resolución del contrato, previa intimación escrita de subsanación en un plazo de diez (10) días hábiles.`);
  add('SOLUCIÓN DE CONTROVERSIAS Y DOMICILIO', `Toda controversia derivada de la interpretación, ejecución o terminación de este contrato se resolverá primero por trato directo y conciliación entre las partes, dentro de los quince (15) días siguientes a la notificación de la controversia. Si no hay acuerdo, las partes se someten a los Juzgados Públicos en materia Civil y Comercial de la ciudad de ${city}, y señalan como domicilios legales los indicados en la cláusula PRIMERA.`);
  add('FIRMA ELECTRÓNICA', 'Las partes aceptan firmar este contrato de forma electrónica, con su firma dibujada en pantalla, y reconocen como prueba la fecha y hora registradas y el código de integridad del documento. Si lo desean, podrán además certificar sus firmas ante autoridad competente.');
  add('CONFORMIDAD Y ACEPTACIÓN', 'En señal de plena conformidad con todas y cada una de las cláusulas que anteceden, las partes suscriben este contrato sin que medie presión alguna, bajo un mismo tenor y para un solo efecto.');
  return {
    title: 'CONTRATO PRIVADO DE PRESTACIÓN DE SERVICIOS DE PRODUCCIÓN AUDIOVISUAL', client: party,
    intro: `Conste por el presente documento privado de PRESTACIÓN DE SERVICIOS DE PRODUCCIÓN AUDIOVISUAL DE NATURALEZA CIVIL Y COMERCIAL, celebrado en ${city}, a ${longDate(today)}, que conforme a los Arts. 450, 519, 732 y siguientes del Código Civil Boliviano y disposiciones conexas del Código de Comercio tiene fuerza de ley entre las partes, suscrito al tenor de las siguientes cláusulas:`,
    clauses: cl.map((k, i) => ({ h: `${ORD[i]}: ${k[0]}`, p: k[1] })), dateText: `${city}, ${longDate(today)}`
  };
}

/* ---- firma dibujada en pantalla ---- */
const PADS = {};
function initPad(key) {
  const cv = document.querySelector(`canvas[data-pad="${key}"]`); if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 480, h = cv.clientHeight || 150;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#0E1A2B';
  const P = { drawn: false, down: false, lx: 0, ly: 0 };
  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } P.down = true; [P.lx, P.ly] = pt(e); g.beginPath(); g.arc(P.lx, P.ly, 1.2, 0, 7); g.fill(); P.drawn = true; cv.classList.add('has'); });
  cv.addEventListener('pointermove', e => { if (!P.down) return; const [x, y] = pt(e); g.beginPath(); g.moveTo(P.lx, P.ly); g.lineTo(x, y); g.stroke(); P.lx = x; P.ly = y; });
  const up = () => { P.down = false; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  P.clear = () => { g.clearRect(0, 0, w, h); P.drawn = false; cv.classList.remove('has'); };
  P.data = () => { const t = document.createElement('canvas'); t.width = 480; t.height = Math.round(h * 480 / w); t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height); return t.toDataURL('image/png'); };
  PADS[key] = P;
}
function demoSig(seed) {
  try {
    const cv = document.createElement('canvas'); cv.width = 480; cv.height = 150; const g = cv.getContext('2d');
    g.strokeStyle = '#0E1A2B'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    g.moveTo(30, 100); g.bezierCurveTo(70 + seed * 7, 20, 110, 150, 150 + seed * 5, 60); g.bezierCurveTo(190, 10, 220 + seed * 9, 140, 270, 70); g.bezierCurveTo(310, 20, 340, 110, 420, 55); g.stroke();
    g.beginPath(); g.moveTo(40, 118); g.lineTo(400, 112 - seed * 3); g.stroke();
    return safeImg(cv.toDataURL('image/png'));
  } catch (e) { return ''; }
}

/* ---- piezas de HTML ---- */
const STATUS_TXT = { pagado: 'Pagado', pendiente: 'Pendiente', gracia: 'En gracia', atrasado: 'Atrasado' };
const STATUS_CLS = { pagado: 'ok', pendiente: '', gracia: 'warn', atrasado: 'bad' };
function sigBlock(doc, sg) {
  const box = (img, name, ci, role) => `<div class="sig"><div class="sigimg">${img ? `<img src="${img}" alt="Firma de ${esc(name)}">` : ''}</div><div class="sigline"></div><b>${esc(name || '________________')}</b><span>C.I. ${esc(ci || '__________')}</span><span>${role}</span></div>`;
  const who = sg ? sg.clientName : doc.client, mine = sg ? sg.checoName : signerOf();
  return `<div class="sigs">${box(sg && sg.checoSig, mine, sg ? sg.checoCI : S.settings.ci, 'EL PRESTADOR')}${box(sg && sg.clientSig, who, sg ? sg.clientCI : '', `EL CLIENTE${sg && doc.client && sg.clientName !== doc.client ? ' · ' + esc(doc.client) : ''}`)}</div>`;
}
// Si Checo editó el texto a mano, ese texto manda; si no, se arma solo con los datos.
function currentDoc(c) {
  const d = buildContract(c);
  return c.docHtml ? { title: d.title, client: d.client, intro: '', clauses: [], dateText: d.dateText, html: cleanHtml(c.docHtml) } : d;
}
const paras = t => String(t || '').split('\n').map(x => `<p>${esc(x)}</p>`).join(''); // CAMBIO v5: un renglón = un párrafo
const docToHtml = d => `<h1>${esc(d.title)}</h1><p>${esc(d.intro)}</p>${d.clauses.map(k => `<h3>${esc(k.h)}</h3>${paras(k.p)}`).join('')}`;
const docBodyHTML = doc => doc.html ? cleanHtml(doc.html) : `<h1>${esc(doc.title)}</h1><p>${esc(doc.intro)}</p>${doc.clauses.map(k => `<h3>${esc(k.h)}</h3>${paras(k.p)}`).join('')}`;
function openDocEditor(c) {
  const tb = (cmd, label, val, title) => `<button type="button" class="btn sm" data-action="ed-cmd" data-cmd="${cmd}"${val ? ` data-val="${val}"` : ''} title="${title}" aria-label="${title}">${label}</button>`;
  openModal(`<div class="form docdlg">
    <div class="m-head noprint"><h2>Editar contrato</h2>${closeBtn}</div>
    <div class="edtool noprint" role="toolbar" aria-label="Formato del texto">${tb('bold', '<b>N</b>', '', 'Negrita')}${tb('italic', '<i>K</i>', '', 'Cursiva')}${tb('underline', '<u>S</u>', '', 'Subrayado')}<i class="vsep"></i>${tb('formatBlock', 'Título', 'h3', 'Convertir en título')}${tb('formatBlock', 'Texto', 'p', 'Texto normal')}<i class="vsep"></i>${tb('insertUnorderedList', '• Lista', '', 'Lista con viñetas')}${tb('insertOrderedList', '1. Lista', '', 'Lista numerada')}<i class="vsep"></i>${tb('justifyLeft', 'Izq.', '', 'Alinear a la izquierda')}${tb('justifyCenter', 'Centro', '', 'Centrar')}${tb('justifyFull', 'Justif.', '', 'Justificar')}<i class="vsep"></i>${tb('undo', '↶', '', 'Deshacer')}${tb('redo', '↷', '', 'Rehacer')}</div>
    <div class="docscroll"><article class="paper"><div id="ced" class="ced" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Texto del contrato">${c.docHtml ? cleanHtml(c.docHtml) : docToHtml(buildContract(c))}</div></article></div>
    <p class="hint-line noprint" style="padding:8px 22px 0">Escribe directo sobre el contrato. La fecha y las firmas se agregan solas al final. Los cálculos de mora usan las condiciones del contrato, no este texto.</p>
    <div class="m-foot noprint"><button type="button" class="btn ghost danger" data-action="ed-reset" data-id="${c.id}">Volver a la plantilla</button><span class="grow"></span><button type="button" class="btn ghost" data-action="view-contract" data-id="${c.id}">Cancelar</button><button type="button" class="btn primary" data-action="ed-save" data-id="${c.id}">Guardar texto</button></div>
  </div>`, 'wide', () => { try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { /* sin soporte */ } });
}
function openContractDoc(c) {
  const sg = c.sign, doc = sg ? sg.doc : currentDoc(c);
  openModal(`<div class="form docdlg">
    <div class="m-head noprint"><h2>${sg ? 'Contrato firmado' : 'Vista previa del contrato'}</h2>${closeBtn}</div>
    <div class="docscroll"><article class="paper">${sg ? '' : '<p class="draft">BORRADOR · SIN FIRMAR</p>'}${docBodyHTML(doc)}<p class="dt">${esc(doc.dateText)}</p>${sigBlock(doc, sg)}
      ${sg ? `<p class="fine">Firmado electrónicamente el ${esc(fmtTS(sg.at))}. Código de integridad (SHA-256): ${esc(sg.hash)}</p>` : ''}</article></div>
    <div class="m-foot noprint"><button type="button" class="btn ghost" data-action="hub" data-id="${c.id}" data-tab="contrato">Volver</button><span class="grow"></span>${sg ? `<button type="button" class="btn" data-action="verify" data-id="${c.id}">Verificar integridad</button>` : `<button type="button" class="btn" data-action="edit-doc" data-id="${c.id}">Editar texto</button><button type="button" class="btn" data-action="sign-contract" data-id="${c.id}">Firmar</button>`}<button type="button" class="btn primary" data-action="print">Imprimir o guardar PDF</button></div>
  </div>`, 'wide');
}
function paidAfter(c, p) { const i = c.payments.indexOf(p); return r2(sum(c.payments.slice(0, i + 1), 'amount')); }
function openReceipt(c, p) {
  const left = Math.max(0, r2((+c.amount || 0) - paidAfter(c, p))), concept = `Pago del contrato «${c.title || 'servicio de video'}»${p.note ? ` — ${p.note}` : ''}`;
  openModal(`<div class="form docdlg">
    <div class="m-head noprint"><h2>Recibo ${esc(recNo(p.receiptNo))}</h2>${closeBtn}</div>
    <div class="docscroll"><article class="paper receipt"><div class="rhead"><div><h1>RECIBO</h1><p class="rno">${esc(recNo(p.receiptNo))}</p></div><div class="rbig">${esc(money(p.amount))}</div></div>
      <dl><dt>Fecha</dt><dd>${esc(fmtDMY(p.date))}</dd><dt>Recibí de</dt><dd>${esc(c.legalName || c.client)}${c.ci ? ` · C.I./NIT ${esc(c.ci)}` : ''}</dd><dt>La suma de</dt><dd>${esc(amountWords(p.amount))}</dd>
      <dt>Por concepto de</dt><dd>${esc(concept)}</dd><dt>Forma de pago</dt><dd>${esc(p.method || '—')}</dd><dt>Saldo pendiente</dt><dd>${esc(money(left))}</dd></dl>
      <div class="sigs one"><div class="sig"><div class="sigimg">${S.settings.sig ? `<img src="${S.settings.sig}" alt="Firma">` : ''}</div><div class="sigline"></div><b>${esc(signerOf() || '________________')}</b><span>C.I. ${esc(S.settings.ci || '__________')}</span><span>Recibí conforme</span></div></div></article></div>
    <div class="m-foot noprint"><button type="button" class="btn ghost" data-action="hub" data-id="${c.id}" data-tab="pagos">Volver</button><span class="grow"></span><button type="button" class="btn" data-action="msg-receipt" data-contract="${c.id}" data-id="${p.id}">Enviar por WhatsApp</button><button type="button" class="btn primary" data-action="print">Imprimir o guardar PDF</button></div>
  </div>`, 'wide');
}
function openHub(c, tab) {
  UI.hubId = c.id; if (tab) UI.hubTab = tab;
  const L = lateInfo(c), pend = Math.max(0, (+c.amount || 0) - (+c.paid || 0)), T = c.terms, signed = !!c.sign, tb = UI.hubTab;
  const tabs = `<div class="tabsel"><button type="button" class="fchip ${tb === 'pagos' ? 'on' : ''}" data-action="hub-tab" data-id="pagos">Cobros y recibos</button><button type="button" class="fchip ${tb === 'contrato' ? 'on' : ''}" data-action="hub-tab" data-id="contrato">Contrato y firma</button></div>`;
  let body;
  if (tb === 'pagos') {
    const sched = L.items.map(i => `<div class="srow"><div><b>${esc(i.label)}</b><span class="r-sub">Vence ${i.due ? esc(fmtDMY(i.due)) : 'al entregar'}${i.status === 'atrasado' ? ` · ${i.over} días de atraso` : i.status === 'gracia' ? ` · ${i.over} ${i.over === 1 ? 'día' : 'días'} de gracia` : ''}</span></div><div class="amt">${esc(money(i.amount))}</div><span class="pill ${STATUS_CLS[i.status]}">${STATUS_TXT[i.status]}</span></div>`).join('') || '<p class="hint-line">Pon un monto total al contrato para ver el calendario de pagos.</p>';
    const late = L.late.length ? `<div class="late"><b>Pago atrasado: ${esc(money(L.pend))}</b> · ${L.over} días desde el vencimiento.<br>${signed
      ? `Interés por mora hasta hoy: <b>${esc(money(L.interest))}</b> (${num(T.lateRate)}% mensual). Total a reclamar: <b>${esc(money(r2(L.pend + L.interest)))}</b>.`
      : `El interés por mora (${num(T.lateRate)}% mensual, ${esc(money(L.interest))} hasta hoy) solo se puede exigir si está en un contrato firmado. <button type="button" class="lnk" data-action="hub-tab" data-id="contrato">Ir a firmar</button>`}
      <div class="set-row" style="margin-top:10px"><button type="button" class="btn sm primary" data-action="msg-collect" data-id="${c.id}">Mensaje de cobro (${esc(LEVEL_TXT[reminderLevel(c) || 1].toLowerCase())})</button></div>${lastReminder(c) ? `<span class="r-sub">Último aviso ${esc(agoTxt(lastReminder(c).ago))} (${esc(LEVEL_TXT[lastReminder(c).level])}).</span>` : ''}</div>` : '';
    const pays = c.payments.slice().sort((a, b) => b.date.localeCompare(a.date)).map(p => `<div class="srow"><div><b>${esc(money(p.amount))}</b><span class="r-sub">${esc(fmtDMY(p.date))}${p.method ? ' · ' + esc(p.method) : ''}${p.note ? ' · ' + esc(p.note) : ''}</span></div>
      <button type="button" class="btn sm" data-action="${p.receiptNo ? 'view-receipt' : 'issue-receipt'}" data-contract="${c.id}" data-id="${p.id}">${p.receiptNo ? esc(recNo(p.receiptNo)) : 'Emitir recibo'}</button>
      <button type="button" class="icon-btn" data-action="del-payment" data-contract="${c.id}" data-id="${p.id}" aria-label="Eliminar cobro">${svg('close', 16)}</button></div>`).join('') || '<p class="hint-line">Aún no hay cobros registrados.</p>';
    body = `<div class="hubsum"><div class="sum"><span>Contratado</span><b>${esc(money(c.amount))}</b></div><div class="sum"><span>Cobrado</span><b>${esc(money(c.paid))}</b></div><div class="sum ${pend > 0 ? 'due' : 'pos'}"><span>Falta</span><b>${esc(money(pend))}</b></div></div>
      ${late}${deliveryBox(c)}<h3 class="h3">Calendario de pagos</h3>${sched}<div class="vl-head" style="margin:14px 0 4px"><h3 class="h3" style="margin:0">Cobros registrados</h3><button type="button" class="btn sm primary" data-action="pay" data-id="${c.id}">+ Registrar cobro</button></div>${pays}`;
  } else {
    body = `${signed
      ? `<div class="signed"><b>Contrato firmado</b> el ${esc(fmtTS(c.sign.at))} por ${esc(c.sign.clientName)} y ${esc(c.sign.checoName)}.<br><span class="r-sub">Código de integridad: ${esc(shortHash(c.sign.hash))}</span></div>`
      : '<div class="unsigned"><b>Sin firmar.</b> Mientras no esté firmado, los intereses y el resto de las condiciones no están pactados con el cliente.</div>'}
      <h3 class="h3">Condiciones ${signed ? '(las del contrato firmado)' : ''}</h3>
      <ul class="terms"><li>Anticipo: <b>${num(T.advancePct)}%</b> antes de grabar</li><li>Días de gracia: <b>${T.graceDays}</b></li><li>Interés por mora: <b>${num(T.lateRate)}% mensual</b></li><li>Pausa del trabajo tras <b>${T.suspendDays}</b> días de atraso</li><li>Revisiones incluidas: <b>${T.revisions}</b></li><li>Videos finales: <b>al pagar el 100%</b></li></ul>
      ${!signed && c.docHtml ? '<p class="hint-line" style="color:var(--warn)">El texto del contrato está editado a mano: ya no se actualiza solo con los datos.</p>' : ''}
      <div class="set-row"><button type="button" class="btn primary sm" data-action="view-contract" data-id="${c.id}">${signed ? 'Ver contrato firmado' : 'Ver y firmar contrato'}</button>
      ${signed ? `<button type="button" class="btn sm danger" data-action="unsign" data-id="${c.id}">Quitar firmas</button>` : `<button type="button" class="btn sm" data-action="edit-doc" data-id="${c.id}">Editar texto</button><button type="button" class="btn sm" data-action="edit-terms" data-id="${c.id}">Cambiar condiciones</button>`}</div>
      <p class="hint-line" style="margin-top:12px">Plantilla orientativa. Antes de usarla con clientes reales, que un abogado o notario la revise (sobre todo el interés por mora).</p>`;
  }
  openModal(`<div class="form hub"><div class="m-head"><div><h2>${esc(c.client)}</h2><p class="r-sub">${esc(c.title || 'Sin descripción')}</p></div>${closeBtn}</div>${tabs}<div class="hubbody">${body}</div>
    <div class="m-foot"><button type="button" class="btn ghost" data-action="edit-contract" data-id="${c.id}">Editar contrato</button><span class="grow"></span><button type="button" class="btn" data-action="close">Cerrar</button></div></div>`, 'wide');
}
function openTermsForm(c) {
  const T = c.terms, fld = (k, l, step = 1, max = 100) => `<label class="f">${l}<input name="${k}" type="number" min="0" max="${max}" step="${step}" inputmode="decimal" required value="${esc(T[k])}"></label>`;
  openModal(`<form id="f-terms" class="form" data-id="${c.id}"><div class="m-head"><h2>Condiciones del contrato</h2>${closeBtn}</div>
    <div class="fields">${fld('advancePct', 'Anticipo (% del total)', 1, 100)}${fld('graceDays', 'Días de gracia', 1, 90)}${fld('lateRate', 'Interés por mora (% mensual)', 0.1, 20)}${fld('suspendDays', 'Pausar el trabajo tras (días de atraso)', 1, 365)}${fld('revisions', 'Rondas de cambios incluidas', 1, 20)}
    <p class="span2 hint-line">Con 0% de anticipo todo se paga contra entrega. Con 100% se paga todo al inicio. Un interés muy alto puede no ser válido: usa algo razonable.</p></div>
    <div class="m-foot"><span class="grow"></span><button type="button" class="btn ghost" data-action="hub" data-id="${c.id}" data-tab="contrato">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>`);
}
function submitTerms(form) {
  const c = cOf(form.dataset.id); if (!c || c.sign) return;
  const f = new FormData(form), o = {}; ['advancePct', 'graceDays', 'lateRate', 'suspendDays', 'revisions'].forEach(k => { o[k] = f.get(k); });
  c.terms = cleanTerms(o, c.terms); save(); render(); openHub(c, 'contrato'); toast(c.docHtml ? 'Condiciones guardadas. Ojo: el texto editado a mano no cambia solo.' : 'Condiciones guardadas');
}
function openSignForm(c) {
  const S0 = S.settings;
  openModal(`<form id="f-sign" class="form" data-id="${c.id}"><div class="m-head"><h2>Firmar contrato</h2>${closeBtn}</div>
    <div class="fields"><p class="span2 hint-line">Revisen el contrato juntos. Al firmar se guarda tal como se ve, con fecha y hora.</p>
      <label class="f">Nombre completo de quien firma por el cliente<input name="cname" required value="${esc(c.rep || c.legalName || c.client)}" autocomplete="off"></label>
      <label class="f">C.I. de quien firma<input name="cci" required value="${esc(c.rep ? c.repCI : c.ci)}" autocomplete="off"></label>
      <div class="f span2">Firma del cliente<canvas class="pad" data-pad="client" aria-label="Espacio para la firma del cliente"></canvas><button type="button" class="adv" data-action="pad-clear" data-id="client">Borrar y firmar de nuevo</button></div>
      <label class="f">Tu nombre completo<input name="mname" required value="${esc(S0.fullName || '')}" autocomplete="off"></label>
      <label class="f">Tu C.I.<input name="mci" required value="${esc(S0.ci || '')}" autocomplete="off"></label>
      <div class="f span2">Tu firma${S0.sig ? `<div class="sigprev"><img src="${S0.sig}" alt="Tu firma guardada"></div><span class="r-sub">Se usa tu firma guardada. Puedes cambiarla en Ajustes.</span>` : '<canvas class="pad" data-pad="me" aria-label="Espacio para tu firma"></canvas><button type="button" class="adv" data-action="pad-clear" data-id="me">Borrar y firmar de nuevo</button><span class="r-sub">Se guardará para tus próximos contratos y recibos.</span>'}</div>
    </div><div class="m-foot"><button type="button" class="btn ghost" data-action="view-contract" data-id="${c.id}">Ver contrato</button><span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Firmar</button></div></form>`, '', () => { initPad('client'); initPad('me'); });
}
function submitSign(form) {
  const c = cOf(form.dataset.id); if (!c) return;
  const f = new FormData(form), S0 = S.settings, v = k => String(f.get(k) || '').trim();
  const cname = v('cname'), cci = v('cci'), mname = v('mname'), mci = v('mci'), pc = PADS.client, pm = PADS.me;
  if (!cname || !cci || !mname || !mci) { toast('Completa los nombres y los C.I.'); return; }
  if (!pc || !pc.drawn) { toast('Falta la firma del cliente'); return; }
  if (!S0.sig && (!pm || !pm.drawn)) { toast('Falta tu firma'); return; }
  S0.fullName = mname; S0.ci = mci; if (!S0.sig && pm) S0.sig = safeImg(pm.data());
  if (c.rep || cname !== (c.legalName || c.client)) { c.rep = cname; c.repCI = cci; } else c.ci = cci;   // CAMBIO v3.1: si firma otra persona, queda como representante
  const doc = currentDoc(c), at = new Date().toISOString();
  const sg = { at, clientName: cname, clientCI: cci, clientSig: safeImg(pc.data()), checoName: mname, checoCI: mci, checoSig: S0.sig, doc };
  sg.hash = sha256(JSON.stringify([doc, cname, cci, mname, mci, at]));
  c.sign = sg; closeModal(); commit(); toast('Contrato firmado'); openContractDoc(c);
}
function openMySig() {
  openModal(`<form id="f-mysig" class="form"><div class="m-head"><h2>Tu firma</h2>${closeBtn}</div>
    <div class="fields"><div class="f span2">Dibuja tu firma con el dedo o el mouse<canvas class="pad" data-pad="me" aria-label="Espacio para tu firma"></canvas><button type="button" class="adv" data-action="pad-clear" data-id="me">Borrar y firmar de nuevo</button></div></div>
    <div class="m-foot"><span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Guardar firma</button></div></form>`, '', () => initPad('me'));
}
function submitMySig() {
  const pm = PADS.me; if (!pm || !pm.drawn) { toast('Dibuja tu firma primero'); return; }
  S.settings.sig = safeImg(pm.data()); closeModal(); commit(); toast('Firma guardada');
}

/* ---- mensajes (WhatsApp) ---- */
const waPhone = p => { let d = String(p || '').replace(/\D/g, ''); if (/^[67]\d{7}$/.test(d)) d = '591' + d; return d; };
function receiptMsg(c, p) {
  const left = Math.max(0, r2((+c.amount || 0) - paidAfter(c, p)));
  return `Hola ${c.client}, te envío el recibo ${recNo(p.receiptNo)} por ${money(p.amount)} del contrato «${c.title || 'de videos'}» (${fmtDMY(p.date)}).\n${left > 0 ? `Saldo pendiente: ${money(left)}.` : 'Con este pago el contrato queda pagado completo.'}\n¡Gracias!`;
}
function openMsg(title, text, phone, back, ctx) {
  UI.msgCtx = ctx || null;   // CAMBIO v4: al enviar un cobro se anota el aviso
  openModal(`<div class="form"><div class="m-head"><h2>${esc(title)}</h2>${closeBtn}</div>
    <div class="fields"><label class="f span2">Mensaje (puedes editarlo)<textarea id="msg-text" rows="9">${esc(text)}</textarea></label>
    <p class="span2 hint-line">${phone ? '' : 'Este cliente no tiene teléfono guardado: WhatsApp te pedirá elegir el contacto. '}Si el botón no abre WhatsApp, copia el mensaje y pégalo en el chat.</p></div>
    <div class="m-foot">${back === '__bulk' ? '<button type="button" class="btn ghost" data-action="bulk">Volver</button>' : `<button type="button" class="btn ghost" data-action="hub" data-id="${back}" data-tab="pagos">Volver</button>`}<span class="grow"></span><button type="button" class="btn" data-action="copy-msg">Copiar</button><button type="button" class="btn primary" data-action="wa-open" data-phone="${esc(phone || '')}">Abrir WhatsApp</button></div></div>`);
}

/* ---------- v4: cobranza por niveles, entrega protegida, cotizador y reporte mensual ---------- */
const DAYMS = 864e5;
const pendOf = c => Math.max(0, r2((+c.amount || 0) - (+c.paid || 0)));
const daysSince = iso => Math.max(0, Math.floor((Date.now() - new Date(iso)) / DAYMS));
const agoTxt = n => n === 0 ? 'hoy' : n === 1 ? 'hace 1 día' : `hace ${n} días`;
const copyText = t => {
  try { return navigator.clipboard.writeText(t).then(() => toast('Copiado'), () => toast('No se pudo copiar: selecciónalo y cópialo a mano')); } catch (e) { toast('No se pudo copiar: selecciónalo y cópialo a mano'); }
};

/* ----- cobranza: el tono sube con los días de atraso (1 amable, 2 firme, 3 formal) ----- */
const LEVEL_TXT = ['', 'Amable', 'Firme', 'Formal'];
function reminderLevel(c) {
  const L = lateInfo(c);
  if (!L.late.length) return L.grace.length ? 1 : 0;
  return L.over <= 7 ? 1 : L.over <= 15 ? 2 : 3;
}
function bulkRows() {
  return S.contracts.filter(c => c.status !== 'terminado').map(c => ({ c, L: lateInfo(c), lv: reminderLevel(c) })).filter(x => x.lv > 0).sort((a, b) => b.L.over - a.L.over);
}
function noteReminder() {
  const x = UI.msgCtx; if (!x) return; UI.msgCtx = null;
  const c = cOf(x.cid); if (!c) return;
  c.reminders = (c.reminders || []).concat({ at: new Date().toISOString(), level: x.level }).slice(-20);
  commit();
}
function lastReminder(c) { const r = (c.reminders || []).slice(-1)[0]; return r ? { ...r, ago: daysSince(r.at) } : null; }
function openBulk() {
  const rows = bulkRows(), tot = r2(rows.reduce((t, x) => t + (x.L.late.length ? x.L.pend : sum(x.L.grace, 'pend')), 0));
  const list = rows.map(({ c, L, lv }) => {
    const last = lastReminder(c), recent = last && last.ago < 3, amt = L.late.length ? L.pend : sum(L.grace, 'pend');
    return `<div class="srow bulk"><div><b>${esc(c.client)}</b><span class="r-sub">${esc(money(amt))} · ${L.late.length ? `${L.over} días de atraso` : 'en días de gracia'} · ${last ? `último aviso ${agoTxt(last.ago)} (${LEVEL_TXT[last.level]})` : 'sin avisos todavía'}</span></div>
      <span class="pill ${lv === 1 ? 'warn' : 'bad'}">${LEVEL_TXT[lv]}</span>
      <button type="button" class="btn sm ${recent ? '' : 'primary'}" data-action="msg-collect" data-id="${c.id}" data-bulk="1">${recent ? 'Avisar de nuevo' : 'Preparar aviso'}</button></div>`;
  }).join('');
  openModal(`<div class="form hub"><div class="m-head"><div><h2>Recordatorios de cobro</h2><p class="r-sub">${rows.length ? `${rows.length} ${rows.length === 1 ? 'cliente' : 'clientes'} · ${esc(money(tot))} por cobrar` : 'Todo al día'}</p></div>${closeBtn}</div>
    <div class="hubbody">${rows.length ? `<p class="hint-line">El tono sube solo según los días de atraso: amable hasta 7, firme hasta 15 y formal después. Siempre puedes editar el mensaje antes de enviarlo.</p>${list}` : '<div class="empty"><b>Nadie tiene pagos vencidos</b>Cuando algún cliente se atrase, aparecerá aquí.</div>'}</div>
    <div class="m-foot"><span class="grow"></span><button type="button" class="btn" data-action="close">Cerrar</button></div></div>`, 'wide');
}
function collectMsg(c) {
  const L = lateInfo(c), pend = pendOf(c), lv = reminderLevel(c) || 1, T = c.terms;
  let t = `${lv === 3 ? 'Estimado/a' : 'Hola'} ${c.client}, te escribo por el contrato «${c.title || 'de videos'}».\n\nPagos registrados: ${money(c.paid)} de ${money(c.amount)}.`;
  if (L.late.length) {
    t += `\nTienes un pago vencido de ${money(L.pend)} (venció el ${fmtDMY(L.late[0].due)}, hace ${L.over} días).`;
    if (c.sign && L.interest > 0) t += `\nSegún el contrato firmado, el interés por mora (${num(T.lateRate)}% mensual) es de ${money(L.interest)} hasta hoy, por lo que el total es ${money(r2(L.pend + L.interest))}.`;
  } else if (pend > 0) t += `\nEl saldo pendiente es ${money(pend)}.`;
  const hold = 'Mientras exista saldo pendiente solo puedo compartir vistas previas; los videos finales se entregan al completar el pago.';
  if (lv === 1) t += `\n\n${hold} ¿Me confirmas para cuándo realizarás el pago? Gracias.`;
  else if (lv === 2) t += `\n\nPara no detener la producción necesito que regularices este pago esta semana. ${hold} Por favor confírmame la fecha exacta de pago.`;
  else {
    t += `\n\nEl atraso ya es de ${L.over} días. `;
    t += c.sign ? `Conforme al contrato firmado, si el atraso supera ${T.suspendDays} días el trabajo queda en pausa y no se entregan videos finales hasta regularizar el pago.` : 'Si no se regulariza, tendré que pausar la producción y no podré entregar los videos finales.';
    t += ' Te pido pagar en las próximas 48 horas o escribirme hoy con una fecha de pago concreta. Quedo atento.';
  }
  return t;
}

/* ----- entrega protegida: vista previa vs. final entregado ----- */
const DELIV = { none: 'Sin enviar', preview: 'Vista previa', final: 'Final entregado' };
const delivOf = v => (v.delivery === 'preview' || v.delivery === 'final') ? v.delivery : 'none';
function holdInfo(c) {
  const vids = S.videos.filter(v => v.contractId === c.id), pend = pendOf(c), n = { none: 0, preview: 0, final: 0 };
  vids.forEach(v => { n[delivOf(v)]++; });
  return { pend, n, total: vids.length, vids, held: pend > 0 ? vids.filter(v => v.stage === 'publicado' && delivOf(v) === 'none') : [], debt: pend > 0 ? vids.filter(v => delivOf(v) === 'final') : [] };
}
function delivBadge(v) {
  const c = cOf(v.contractId), d = delivOf(v), pend = c ? pendOf(c) : 0;
  if (d === 'final') return pend > 0 ? '<span class="dl bad">Final entregado con deuda</span>' : '<span class="dl ok">Entregado</span>';
  if (d === 'preview') return '<span class="dl">Vista previa enviada</span>';
  if (v.stage === 'publicado') return pend > 0 ? '<span class="dl warn">Retenido: falta cobrar</span>' : '<span class="dl ok">Listo para entregar</span>';
  return '';
}
function deliveryBox(c) {
  const H = holdInfo(c); if (!H.total) return '';
  return `<div class="dbox ${H.pend > 0 ? 'hold' : ''}"><div><b>Entrega de videos</b><span class="r-sub">${H.n.final} finales entregados · ${H.n.preview} con vista previa · ${H.n.none} sin enviar. ${H.pend > 0 ? `Finales retenidos hasta cobrar ${esc(money(H.pend))}.` : 'Sin saldo pendiente: puedes entregar los finales.'}</span></div><button type="button" class="btn sm" data-action="delivery" data-id="${c.id}">Gestionar</button></div>`;
}
function openDelivery(c, keep) {
  if (!keep) UI.force = false;
  const H = holdInfo(c);
  const vids = H.vids.slice().sort((a, b) => STAGE_KEYS.indexOf(b.stage) - STAGE_KEYS.indexOf(a.stage) || a.title.localeCompare(b.title));
  const rows = vids.map(v => { const d = delivOf(v); return `<div class="srow drow"><div><b>${esc(v.title)}</b><span class="r-sub">${esc(stageLabel(v.stage))}</span></div><div class="seg">${['none', 'preview', 'final'].map(k => `<button type="button" class="fchip ${d === k ? 'on' : ''}" data-action="set-deliv" data-id="${v.id}" data-d="${k}" aria-pressed="${d === k}">${DELIV[k]}</button>`).join('')}</div></div>`; }).join('') || '<p class="hint-line">Este contrato aún no tiene videos.</p>';
  const box = H.pend > 0
    ? `<div class="late"><b>Falta cobrar ${esc(money(H.pend))}.</b> Mientras haya saldo pendiente solo se entrega vista previa (cláusula de entrega del contrato).<label class="check" style="margin-top:8px"><input type="checkbox" id="deliv-force" ${UI.force ? 'checked' : ''}> Entregar el final igual (excepción)</label></div>`
    : '<div class="signed"><b>Sin saldo pendiente.</b> Puedes entregar los videos finales.</div>';
  openModal(`<div class="form hub"><div class="m-head"><div><h2>Entrega · ${esc(c.client)}</h2><p class="r-sub">${esc(c.title || 'Sin descripción')}</p></div>${closeBtn}</div>
    <div class="hubbody">${box}<h3 class="h3">Videos</h3>${rows}</div>
    <div class="m-foot"><button type="button" class="btn ghost" data-action="hub" data-id="${c.id}" data-tab="pagos">Volver</button><span class="grow"></span><button type="button" class="btn" data-action="close">Cerrar</button></div></div>`, 'wide');
}
function setDeliv(v, d) {
  const c = cOf(v.contractId);
  if (d === 'final' && delivOf(v) !== 'final' && c && pendOf(c) > 0 && !UI.force) { toast(`Falta cobrar ${money(pendOf(c))}: por ahora solo vista previa`); return false; }
  v.delivery = d; commit(); return true;
}
function updateHold() {
  const form = $('#f-video'); if (!form) return;
  const f = new FormData(form), c = cOf(f.get('contractId')), pend = c ? pendOf(c) : 0, risk = f.get('delivery') === 'final' && pend > 0;
  const h = $('#v-hold'), fx = $('#v-force');
  h.textContent = risk ? `Ojo: ${c.client} aún debe ${money(pend)}. Con saldo pendiente solo se entrega vista previa.` : '';
  h.className = 'hint-line span2' + (risk ? ' bad' : '');
  fx.hidden = !risk; if (!risk) fx.querySelector('input').checked = false;
}

/* ----- cotizador ----- */
const qRowHTML = (l = {}) => `<div class="qrow"><input name="qn" value="${esc(l.name || '')}" placeholder="Tipo de video" maxlength="40" autocomplete="off" aria-label="Tipo de video"><label class="qf"><span>Cant.</span><input name="qq" type="number" min="0" max="99" step="1" inputmode="numeric" value="${l.qty == null ? 0 : l.qty}" aria-label="Cantidad"></label><label class="qf"><span>Precio c/u</span><input name="qp" type="number" min="0" step="any" inputmode="decimal" value="${l.price == null ? '' : l.price}" aria-label="Precio de cada uno"></label><button type="button" class="icon-btn" data-action="q-del" aria-label="Quitar fila">${svg('close', 16)}</button></div>`;
function quoteRead(form) {
  const rows = [...form.querySelectorAll('.qrow')];
  const lines = rows.map(r => ({ name: r.querySelector('[name=qn]').value.trim().slice(0, 40), qty: Math.min(99, Math.max(0, parseInt(r.querySelector('[name=qq]').value, 10) || 0)), price: Math.max(0, +r.querySelector('[name=qp]').value || 0) }));
  const g = k => form.elements[k] ? form.elements[k].value : '';
  return { lines, extra: Math.max(0, +g('extra') || 0), disc: Math.min(50, Math.max(0, +g('disc') || 0)), adv: Math.min(100, Math.max(0, +g('adv') || 0)) };
}
function quoteCalc(q) {
  const sub = r2(q.lines.reduce((t, l) => t + l.qty * l.price, 0)), disc = r2(sub * q.disc / 100), total = r2(sub - disc + q.extra), adv = r2(total * q.adv / 100);
  return { sub, disc, total, adv, rest: r2(total - adv), videos: q.lines.reduce((t, l) => t + l.qty, 0) };
}
function quoteRefresh() {
  const form = $('#f-quote'); if (!form) return;
  const q = quoteRead(form), K = quoteCalc(q);
  $('#q-tot').innerHTML = `Total <b>${esc(money(K.total))}</b>`;   // CAMBIO: el total siempre a la vista, aunque el formulario haga scroll
  $('#q-sum').innerHTML = `<div class="qs"><span>Subtotal</span><b>${esc(money(K.sub))}</b></div>${K.disc ? `<div class="qs"><span>Descuento ${num(q.disc)}%</span><b>− ${esc(money(K.disc))}</b></div>` : ''}${q.extra ? `<div class="qs"><span>Costos extra</span><b>${esc(money(q.extra))}</b></div>` : ''}
    <div class="qs tot"><span>Total · ${K.videos} ${K.videos === 1 ? 'video' : 'videos'}</span><b>${esc(money(K.total))}</b></div><div class="qs"><span>Anticipo ${num(q.adv)}%</span><b>${esc(money(K.adv))}</b></div><div class="qs"><span>Saldo contra entrega</span><b>${esc(money(K.rest))}</b></div>`;
}
function quoteText(form) {
  const q = quoteRead(form), K = quoteCalc(q), client = String(form.elements.client.value || '').trim();
  const ls = q.lines.filter(l => l.qty > 0).map(l => `• ${l.qty} × ${l.name || 'Video'} — ${money(l.qty * l.price)}${l.qty > 1 ? ` (${money(l.price)} c/u)` : ''}`);
  let t = `Cotización${client ? ' para ' + client : ''}\n\n${ls.join('\n') || '• (sin videos)'}`;
  if (K.disc) t += `\nDescuento ${num(q.disc)}%: − ${money(K.disc)}`;
  if (q.extra) t += `\nCostos extra: ${money(q.extra)}`;
  t += `\n\nTOTAL: ${money(K.total)}\nAnticipo (${num(q.adv)}%) para reservar la fecha de grabación: ${money(K.adv)}\nSaldo contra entrega: ${money(K.rest)}`;
  return t;
}
function openQuote() {
  const T = S.settings.terms, rows = S.settings.prices.map((p, i) => ({ name: p.name, qty: i === 0 ? 1 : 0, price: p.price }));
  openModal(`<form id="f-quote" class="form"><div class="m-head"><h2>Cotizar</h2>${closeBtn}</div>
    <div class="fields">
      <label class="f span2">Cliente<input name="client" required maxlength="60" autocomplete="off" autofocus></label>
      <label class="f span2">Trabajo (opcional)<input name="title" maxlength="120" placeholder="Si lo dejas vacío se arma solo con los videos" autocomplete="off"></label>
      <div class="f span2">Videos<div class="qhead"><span>Tipo</span><span>Cant.</span><span>Precio c/u</span><span></span></div><div id="q-rows">${rows.map(qRowHTML).join('')}</div><div><button type="button" class="btn sm" data-action="q-add">+ Agregar tipo</button></div></div>
      <label class="f">Costos extra (${esc(S.settings.cur)})<input name="extra" type="number" min="0" step="any" inputmode="decimal" value="0"></label>
      <label class="f">Descuento (%)<input name="disc" type="number" min="0" max="50" step="any" inputmode="decimal" value="0"></label>
      <label class="f">Anticipo (%)<input name="adv" type="number" min="0" max="100" step="1" inputmode="numeric" value="${esc(T.advancePct)}"></label>
      <label class="f">Fecha de entrega<input name="deadline" type="date"></label>
      <label class="f span2">WhatsApp del cliente<input name="phone" type="tel" inputmode="tel" placeholder="Ej. 71234567" autocomplete="off"></label>
      <div class="span2 qsum" id="q-sum" aria-live="polite"></div>
      <p class="span2 hint-line">Los precios de arriba son de ejemplo: cámbialos por los tuyos.</p>
      <label class="check span2"><input type="checkbox" name="saveprices" checked> Guardar estos tipos y precios para la próxima cotización</label>
    </div>
    <div class="m-foot"><button type="button" class="btn ghost" data-action="close">Cancelar</button><span class="grow qtot" id="q-tot" aria-live="polite"></span><button type="button" class="btn" data-action="q-copy">Copiar cotización</button><button class="btn primary" type="submit">Crear contrato</button></div></form>`);
  quoteRefresh();
}
function submitQuote(form) {
  const f = new FormData(form), q = quoteRead(form), K = quoteCalc(q), client = String(f.get('client') || '').trim();
  const lines = q.lines.filter(l => l.qty > 0).map(l => ({ ...l, name: l.name || 'Video' }));
  if (!client) { toast('Escribe el nombre del cliente'); return; }
  if (!lines.length) { toast('Pon al menos un video en la cotización'); return; }
  if (K.total <= 0) { toast('El total es cero: revisa los precios'); return; }
  if (S.demo) dropDemo();
  const used = new Set(S.contracts.map(x => x.color));
  const title = (String(f.get('title') || '').trim() || lines.map(l => `${l.qty} ${l.name}`).join(' + ')).slice(0, 120);
  const c = {
    id: uid(), createdAt: Date.now(), client, title, total: Math.max(1, K.videos), status: 'activo', amount: K.total, paid: 0, deadline: f.get('deadline') || '',
    color: COLORS.find(k => !used.has(k)) || COLORS[S.contracts.length % COLORS.length], notes: quoteText(form), phone: String(f.get('phone') || '').trim().slice(0, 30), ci: '', startDate: todayStr(),
    legalName: '', rep: '', repCI: '', address: '', docHtml: '', terms: { ...S.settings.terms, advancePct: q.adv }, payments: [], sign: null, reminders: []
  };
  S.contracts.push(c);
  let n = 0;
  lines.forEach(l => { for (let j = 1; j <= l.qty; j++) { n++; S.videos.push({ id: uid(), createdAt: Date.now() + n, contractId: c.id, title: l.qty > 1 ? `${l.name} ${j}` : l.name, stage: 'guion', date: '', start: '', end: '', place: '', notes: '', delivery: 'none' }); } });
  if (f.get('saveprices')) { const p = cleanPrices(q.lines.filter(l => l.name).map(l => ({ name: l.name, price: l.price }))); if (p.length) S.settings.prices = p; }
  closeModal(); commit(); toast('Contrato creado desde la cotización'); openHub(c, 'contrato');
}

/* ----- reporte mensual ----- */
function reportData(key) {
  const inM = d => String(d || '').slice(0, 7) === key;
  const rows = S.contracts.map(c => {
    const cob = r2(sum(c.payments.filter(p => inM(p.date)), 'amount')), gas = r2(sum(S.expenses.filter(x => x.contractId === c.id && inM(x.date)), 'amount'));
    return { c, cob, gas, gan: r2(cob - gas), pend: c.status === 'terminado' ? 0 : pendOf(c) };
  }).filter(r => r.cob || r.gas || r.pend);
  const gen = r2(sum(S.expenses.filter(x => inM(x.date) && !cOf(x.contractId)), 'amount'));
  const cob = r2(rows.reduce((t, r) => t + r.cob, 0)), gas = r2(rows.reduce((t, r) => t + r.gas, 0) + gen);
  const cats = {}; S.expenses.filter(x => inM(x.date)).forEach(x => { const k = x.cat || 'Otros'; cats[k] = r2((cats[k] || 0) + (+x.amount || 0)); });
  const vids = S.videos.filter(v => inM(v.date)), late = S.contracts.map(c => lateInfo(c)).filter(L => L.late.length);
  return {
    rows, gen, cob, gas, gan: r2(cob - gas), pend: r2(rows.reduce((t, r) => t + r.pend, 0)), cats: Object.entries(cats).sort((a, b) => b[1] - a[1]),
    recibos: S.contracts.reduce((t, c) => t + c.payments.filter(p => p.receiptNo && inM(p.date)).length, 0), grab: vids.length, hechas: vids.filter(v => v.stage === 'editar' || v.stage === 'publicado').length,
    late: late.length, lateSum: r2(late.reduce((t, L) => t + L.pend, 0))
  };
}
function openReport() {
  const key = UI.gMonth.slice(0, 7), R = reportData(key), who = S.settings.fullName || S.settings.name;
  const tr = R.rows.map(r => `<tr><td>${esc(r.c.client)}</td><td class="n">${esc(money(r.cob))}</td><td class="n">${esc(money(r.gas))}</td><td class="n ${r.gan < 0 ? 'neg' : ''}">${esc(money(r.gan))}</td><td class="n">${esc(money(r.pend))}</td></tr>`).join('')
    + (R.gen ? `<tr><td>Gastos generales</td><td class="n">—</td><td class="n">${esc(money(R.gen))}</td><td class="n neg">${esc(money(-R.gen))}</td><td class="n">—</td></tr>` : '');
  const cr = R.cats.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${esc(money(v))}</td></tr>`).join('');
  openModal(`<div class="form docdlg"><div class="m-head noprint"><h2>Reporte del mes</h2>${closeBtn}</div>
    <div class="tabsel noprint"><div class="nav-group"><button type="button" class="icon-btn" data-action="r-prev" aria-label="Mes anterior">${svg('prev', 18)}</button><b class="rmonth">${esc(monthLabel(key))}</b><button type="button" class="icon-btn" data-action="r-next" aria-label="Mes siguiente">${svg('next', 18)}</button></div></div>
    <div class="docscroll"><article class="paper rep"><h1>REPORTE MENSUAL · ${esc(monthLabel(key).toUpperCase())}</h1><p class="rsub">${esc(who)} · generado el ${esc(fmtDMY(todayStr()))}</p>
      <div class="rkpi"><div><span>Cobrado</span><b>${esc(money(R.cob))}</b></div><div><span>Gastos</span><b>${esc(money(R.gas))}</b></div><div><span>Ganancia real</span><b class="${R.gan < 0 ? 'neg' : ''}">${esc(money(R.gan))}</b></div><div><span>Falta cobrar hoy</span><b>${esc(money(R.pend))}</b></div></div>
      <h3>POR CONTRATO</h3>${tr ? `<table class="rtab"><thead><tr><th>Cliente</th><th class="n">Cobrado</th><th class="n">Gastos</th><th class="n">Ganancia</th><th class="n">Falta cobrar</th></tr></thead><tbody>${tr}</tbody></table>` : '<p>Sin movimientos este mes.</p>'}
      <h3>GASTOS POR CATEGORÍA</h3>${cr ? `<table class="rtab"><tbody>${cr}</tbody></table>` : '<p>Sin gastos este mes.</p>'}
      <h3>ACTIVIDAD</h3><p>Grabaciones agendadas: <b>${R.grab}</b> (${R.hechas} ya grabadas). Recibos emitidos: <b>${R.recibos}</b>.${R.late ? ` Pagos atrasados hoy: <b>${R.late}</b> ${R.late === 1 ? 'cliente' : 'clientes'} por ${esc(money(R.lateSum))}.` : ' No hay pagos atrasados hoy.'}</p>
      <p class="fine">Cobrado = pagos con fecha de este mes. «Falta cobrar» y los atrasos son los saldos de hoy, no los del mes.</p></article></div>
    <div class="m-foot noprint"><span class="grow"></span><button type="button" class="btn" data-action="close">Cerrar</button><button type="button" class="btn primary" data-action="print">Imprimir o guardar PDF</button></div></div>`, 'wide');
}
function rStep(n) { const [y, m] = UI.gMonth.split('-').map(Number); UI.gMonth = ds(new Date(y, m - 1 + n, 1)); render(); openReport(); }

/* ---- cobros ---- */
function openPayForm(c) {
  const pend = Math.max(0, (+c.amount || 0) - (+c.paid || 0));
  openModal(`<form id="f-pay" class="form" data-id="${c.id}">
    <div class="m-head"><h2>Registrar cobro</h2>${closeBtn}</div>
    <div class="fields"><p class="span2 r-sub">${esc(c.client)} · falta ${esc(money(pend))}</p>
      <label class="f">Monto recibido (${esc(S.settings.cur)})<input name="amt" type="number" min="0" step="any" inputmode="decimal" required value="${pend || ''}" autofocus></label>
      <label class="f">Fecha<input name="date" type="date" required value="${todayStr()}"></label>
      <label class="f">Forma de pago<select name="method">${METHODS.map(m => `<option>${m}</option>`).join('')}</select></label>
      <label class="f">Nota (opcional)<input name="note" maxlength="100" placeholder="Ej. Anticipo" autocomplete="off"></label></div>
    <div class="m-foot"><span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Registrar y ver recibo</button></div></form>`);
}
function submitPay(form) {
  const c = cOf(form.dataset.id), f = new FormData(form), x = r2(f.get('amt'));
  if (!c || x <= 0) { toast('Escribe un monto mayor a cero'); return; }
  const pend = (+c.amount || 0) > 0 ? Math.max(0, r2(c.amount - c.paid)) : Infinity;
  if (x > pend) { toast(`El cobro supera lo que falta (${money(pend)})`); return; }
  const rn = S.settings.receiptNext++;
  const p = { id: uid(), date: String(f.get('date') || todayStr()), amount: x, method: METHODS.includes(f.get('method')) ? f.get('method') : '', note: String(f.get('note') || '').trim().slice(0, 100), receiptNo: rn };
  c.payments.push(p); syncPaid(c); closeModal(); commit(); openReceipt(c, p);
  toast(`Cobro registrado: ${money(x)}`, 'Deshacer', () => {
    const k = cOf(c.id); if (!k) return;
    k.payments = k.payments.filter(y => y.id !== p.id); syncPaid(k); if (S.settings.receiptNext === rn + 1) S.settings.receiptNext = rn; closeModal(); commit();
  });
}


/* ---------- avisos, deshacer y confeti ---------- */
let toastT;
function toast(msg, act, fn) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button class="btn sm" data-action="toast-act">${esc(act)}</button>` : ''}`;
  t._fn = fn || null; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 6000);
}
function withUndo(msg, fn) {
  const snap = JSON.stringify(S);
  fn(); commit();
  toast(msg, 'Deshacer', () => { S = normalize(JSON.parse(snap)); commit(); });
}
function patchVideo(id, patch, msg) {
  const v = vOf(id); if (!v) return;
  const prev = {}; Object.keys(patch).forEach(k => { prev[k] = v[k]; });
  Object.assign(v, patch); commit();
  if (patch.stage === 'publicado' && prev.stage !== 'publicado') confetti();
  const cf = conflictsOf(v);
  toast(cf.length ? `${msg} · Ojo: choca con “${cf[0].title}”` : msg, 'Deshacer', () => { const x = vOf(id); if (x) { Object.assign(x, prev); commit(); } });
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = $('#fx'), ctx = cv.getContext('2d'), w = cv.width = innerWidth, h = cv.height = innerHeight;
  const cols = [S.settings.accent, '#E5383B', '#2F6BEB', '#0FA37F', '#F2B705'];
  const P = Array.from({ length: 90 }, () => ({ x: w / 2 + (Math.random() - .5) * w * .25, y: h * .7, vx: (Math.random() - .5) * 15, vy: -(9 + Math.random() * 12), r: 3 + Math.random() * 4, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - .5) * .4 }));
  let f = 0;
  (function step() {
    ctx.clearRect(0, 0, w, h);
    P.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); });
    if (++f < 95) requestAnimationFrame(step); else ctx.clearRect(0, 0, w, h);
  })();
}

/* ---------- acciones ---------- */
const nextStage = k => STAGE_KEYS[STAGE_KEYS.indexOf(k) + 1];
const A = {
  close: () => closeModal(),
  'toast-act': () => { const t = $('#toast'); const fn = t._fn; t.classList.remove('show'); t._fn = null; if (fn) fn(); },
  'new-video': el => { closeModal(); openVideoForm(null, { date: el.dataset.date, stage: el.dataset.stage, contractId: el.dataset.contract }); },
  'edit-video': el => { const v = vOf(el.dataset.id); if (v) { closeModal(); openVideoForm(v); } },
  'new-expense': el => { closeModal(); openExpenseForm(null, { contractId: el.dataset.contract, date: el.dataset.date }); },
  'edit-expense': el => { const x = S.expenses.find(y => y.id === el.dataset.id); if (x) { closeModal(); openExpenseForm(x); } },
  'del-expense': el => { const id = el.dataset.id; closeModal(); withUndo('Gasto eliminado', () => { S.expenses = S.expenses.filter(x => x.id !== id); }); },
  'g-prev': () => gStep(-1), 'g-next': () => gStep(1),
  'g-today': () => { UI.gMonth = todayStr().slice(0, 7) + '-01'; render(); },
  'g-filter': el => { UI.gContract = el.dataset.id; render(); },
  'new-contract': () => { closeModal(); openContractForm(); },
  'edit-contract': el => { const c = cOf(el.dataset.id); if (c) { closeModal(); openContractForm(c); } },
  pay: el => { const c = cOf(el.dataset.id); if (c) openPayForm(c); },
  // CAMBIO v3: cobros, recibos, contrato y firma
  hub: el => { const c = cOf(el.dataset.id); if (c) openHub(c, el.dataset.tab || 'pagos'); },   // CAMBIO: siempre abre en Cobros salvo que se pida otra pestaña
  'hub-tab': el => { const c = cOf(UI.hubId); UI.hubTab = el.dataset.id; if (c) openHub(c); },
  'view-receipt': el => { const c = cOf(el.dataset.contract), p = c && c.payments.find(x => x.id === el.dataset.id); if (p) openReceipt(c, p); },
  'issue-receipt': el => { const c = cOf(el.dataset.contract), p = c && c.payments.find(x => x.id === el.dataset.id); if (p) { p.receiptNo = S.settings.receiptNext++; save(); render(); openReceipt(c, p); } },
  'del-payment': el => { const cid = el.dataset.contract, id = el.dataset.id; closeModal(); withUndo('Cobro eliminado', () => { const c = cOf(cid); if (c) { c.payments = c.payments.filter(p => p.id !== id); syncPaid(c); } }); },
  'msg-collect': el => { const c = cOf(el.dataset.id); if (c) openMsg(`Mensaje de cobro (${LEVEL_TXT[reminderLevel(c) || 1].toLowerCase()})`, collectMsg(c), c.phone, el.dataset.bulk ? '__bulk' : c.id, { cid: c.id, level: reminderLevel(c) || 1 }); },
  bulk: () => openBulk(),
  quote: () => openQuote(),
  'q-add': () => { $('#q-rows').insertAdjacentHTML('beforeend', qRowHTML({ qty: 0 })); const r = $$('#q-rows .qrow'); r[r.length - 1].querySelector('input').focus(); quoteRefresh(); },
  'q-del': el => { const rows = $$('#q-rows .qrow'); if (rows.length > 1) { el.closest('.qrow').remove(); quoteRefresh(); } else toast('Deja al menos un tipo de video'); },
  'q-copy': () => { const f = $('#f-quote'); if (f) copyText(quoteText(f)); },
  delivery: el => { const c = cOf(el.dataset.id); if (c) openDelivery(c); },
  'set-deliv': el => { const v = vOf(el.dataset.id); if (!v) return; if (setDeliv(v, el.dataset.d)) { const c = cOf(v.contractId); if (c) openDelivery(c, true); } },
  report: () => openReport(),
  'r-prev': () => rStep(-1), 'r-next': () => rStep(1),
  'msg-receipt': el => { const c = cOf(el.dataset.contract), p = c && c.payments.find(x => x.id === el.dataset.id); if (p) openMsg('Recibo por WhatsApp', receiptMsg(c, p), c.phone, c.id); },
  'copy-msg': () => {
    noteReminder();
    const ta = $('#msg-text'); ta.focus(); ta.select();
    try { navigator.clipboard.writeText(ta.value).then(() => toast('Mensaje copiado'), () => toast('Selecciónalo y cópialo con el teclado')); } catch (e) { toast('Selecciónalo y cópialo con el teclado'); }
  },
  'wa-open': el => { noteReminder(); window.open(`https://wa.me/${waPhone(el.dataset.phone)}?text=${encodeURIComponent($('#msg-text').value)}`, '_blank', 'noopener'); toast('Abriendo WhatsApp…'); },
  'edit-terms': el => { const c = cOf(el.dataset.id); if (c && !c.sign) openTermsForm(c); },
  'edit-doc': el => { const c = cOf(el.dataset.id); if (c && !c.sign) openDocEditor(c); },
  'ed-cmd': el => { const ed = $('#ced'); if (!ed) return; ed.focus(); const v = el.dataset.val; document.execCommand(el.dataset.cmd, false, v && el.dataset.cmd === 'formatBlock' ? `<${v}>` : (v || null)); },
  'ed-save': el => {
    const c = cOf(el.dataset.id), ed = $('#ced'); if (!c || c.sign || !ed) return;
    const h = cleanHtml(ed.innerHTML);
    if (!h.replace(/<[^>]*>/g, '').trim()) { toast('El contrato no puede quedar vacío'); return; }
    c.docHtml = h; save(); render(); openContractDoc(c); toast('Texto del contrato guardado');
  },
  'ed-reset': el => { const id = el.dataset.id; closeModal(); withUndo('Se volvió a la plantilla del contrato', () => { const c = cOf(id); if (c && !c.sign) c.docHtml = ''; }); },
  verify: el => {
    const c = cOf(el.dataset.id), g = c && c.sign; if (!g) return;
    toast(sha256(JSON.stringify([g.doc, g.clientName, g.clientCI, g.checoName, g.checoCI, g.at])) === g.hash ? 'Íntegro: el contrato no cambió desde la firma' : 'Atención: el contenido no coincide con el código de la firma');
  },
  'view-contract': el => { const c = cOf(el.dataset.id); if (c) openContractDoc(c); },
  'sign-contract': el => { const c = cOf(el.dataset.id); if (c && !c.sign) openSignForm(c); },
  unsign: el => { const id = el.dataset.id; closeModal(); withUndo('Firmas quitadas. El contrato volvió a borrador.', () => { const c = cOf(id); if (c) c.sign = null; }); },
  print: () => window.print(),
  'pad-clear': el => { const p = PADS[el.dataset.id]; if (p) p.clear(); },
  'my-sig': () => openMySig(),
  'my-sig-del': () => { S.settings.sig = ''; commit(); toast('Firma quitada'); },
  'del-video': el => { const id = el.dataset.id; closeModal(); withUndo('Video eliminado', () => { S.videos = S.videos.filter(v => v.id !== id); }); },
  'del-contract': el => { const id = el.dataset.id; closeModal(); withUndo('Contrato eliminado. Sus gastos pasan a Generales.', () => { S.contracts = S.contracts.filter(c => c.id !== id); S.videos = S.videos.filter(v => v.contractId !== id); S.expenses.forEach(x => { if (x.contractId === id) x.contractId = ''; }); }); },
  'mark-rec': el => { const v = vOf(el.dataset.id); if (v) { closeModal(); patchVideo(v.id, { stage: 'editar' }, `“${v.title}” marcado como grabado`); } },
  advance: el => { const v = vOf(el.dataset.id), n = v && nextStage(v.stage); if (n) patchVideo(v.id, { stage: n }, `Movido a ${stageLabel(n)}`); },
  'sel-day': el => { UI.sel = el.dataset.date; render(); },
  'cal-prev': () => calStep(-1), 'cal-next': () => calStep(1),
  'cal-today': () => { UI.cursor = UI.sel = todayStr(); render(); },
  'cal-mode': el => { UI.calMode = el.dataset.mode; render(); },
  'cal-filter': el => { UI.calContract = el.dataset.id; render(); },
  'v-filter': el => { UI.vFilter = el.dataset.id; render(); },
  'c-filter': el => { UI.cFilter = el.dataset.id; render(); },
  'clear-demo': () => withUndo('Ejemplos borrados. Todo listo para tus contratos.', dropDemo),
  'load-demo': () => { S = demoState(); commit(); toast('Datos de ejemplo cargados'); },
  wipe: () => withUndo('Todo borrado', () => { const keep = S.settings; S = fresh(); S.settings = keep; }),
  'set-theme': el => { S.settings.theme = ['auto', 'light', 'dark'].includes(el.dataset.t) ? el.dataset.t : 'auto'; commit(); },
  'toggle-theme': () => { S.settings.theme = isDark() ? 'light' : 'dark'; commit(); },
  'set-accent': el => { S.settings.accent = el.dataset.c; commit(); },
  'backup-download': () => {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `checo-rec-respaldo-${todayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('Respaldo descargado');
  },
  'backup-copy': () => {
    const ta = $('#backup'); ta.value = JSON.stringify(S); ta.focus(); ta.select();
    let ok = false;
    try { navigator.clipboard.writeText(ta.value).then(() => toast('Respaldo copiado'), () => toast('Selecciónalo y cópialo con el teclado')); ok = true; } catch (e) { /* sin portapapeles */ }
    if (!ok) toast('Selecciónalo y cópialo con el teclado');
  },
  'backup-import': () => importText($('#backup').value)
};
function importText(txt) {
  let n = null;
  try { const raw = JSON.parse(txt); if (raw && Array.isArray(raw.contracts) && Array.isArray(raw.videos)) n = normalize(raw); } catch (e) { /* texto inválido */ }
  if (!n) { toast('Ese texto no es un respaldo válido'); return; }
  const snap = JSON.stringify(S); S = n; commit();
  toast('Respaldo importado', 'Deshacer', () => { S = normalize(JSON.parse(snap)); commit(); });
}
function calStep(n) {
  const d = pd(UI.cursor);
  if (UI.calMode === 'mes') { d.setMonth(d.getMonth() + n, 1); UI.cursor = ds(d); UI.sel = ds(d); }
  else { UI.cursor = ds(addDays(d, 7 * n)); }
  render();
}

/* ---------- eventos globales ---------- */
let suppressClick = false;
document.addEventListener('click', e => {
  if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
  const dlg = $('#dlg');
  if (e.target === dlg) { closeModal(); return; }
  const el = e.target.closest('[data-action]');
  if (el && A[el.dataset.action]) A[el.dataset.action](el, e);
}, true);
document.addEventListener('mousedown', e => { if (e.target.closest('.edtool')) e.preventDefault(); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-action]')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'f-contract') submitContract(f); else if (f.id === 'f-video') submitVideo(f); else if (f.id === 'f-pay') submitPay(f); else if (f.id === 'f-expense') submitExpense(f);
  else if (f.id === 'f-quote') submitQuote(f); else if (f.id === 'f-terms') submitTerms(f); else if (f.id === 'f-sign') submitSign(f); else if (f.id === 'f-mysig') submitMySig();
});
document.addEventListener('input', e => { if (e.target.closest('#f-video')) { updateHint(); updateHold(); } if (e.target.closest('#f-quote')) quoteRefresh(); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'deliv-force') UI.force = t.checked;
  else if (t.id === 'set-name') { S.settings.name = t.value.trim() || 'Checo'; save(); $$('.bn').forEach(el => { el.textContent = S.settings.name; }); }
  else if (t.id === 'set-cur') { S.settings.cur = t.value; save(); }
  else if (t.id === 'set-fullname' || t.id === 'set-ci' || t.id === 'set-city' || t.id === 'set-address') { S.settings[{ 'set-fullname': 'fullName', 'set-ci': 'ci', 'set-city': 'city', 'set-address': 'address' }[t.id]] = t.value.trim().slice(0, 80); save(); }
  else if (t.dataset && t.dataset.term) { S.settings.terms = cleanTerms({ ...S.settings.terms, [t.dataset.term]: t.value }, S.settings.terms); t.value = S.settings.terms[t.dataset.term]; save(); }
  else if (t.dataset && t.dataset.stageName) { S.settings.stages[t.dataset.stageName] = t.value.trim() || DEF_STAGES[t.dataset.stageName]; save(); }
  else if (t.id === 'backup-file' && t.files && t.files[0]) {
    const r = new FileReader(); r.onload = () => importText(String(r.result)); r.readAsText(t.files[0]); t.value = '';
  } else if (t.closest('#f-video')) updateHint();
});
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

/* ---------- arrastrar y soltar (mouse y táctil) ---------- */
const D = { el: null, pending: false, active: false, touch: false, x: 0, y: 0, sx: 0, sy: 0, type: '', id: '', ghost: null, over: null, t: 0, raf: 0, off: { x: 0, y: 0 } };
document.addEventListener('pointerdown', e => {
  if (e.button > 0 || D.el) return;
  const el = e.target.closest('[data-drag]');
  if (!el || e.target.closest('[data-nodrag]')) return;
  const [type, id] = el.dataset.drag.split(':');
  Object.assign(D, { el, type, id, pending: true, active: false, touch: e.pointerType !== 'mouse', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
  if (D.touch) D.t = setTimeout(() => { if (D.pending) startDrag(); }, 280);
});
document.addEventListener('pointermove', e => {
  if (!D.el) return;
  D.x = e.clientX; D.y = e.clientY;
  if (D.pending) {
    const mv = Math.hypot(D.x - D.sx, D.y - D.sy);
    if (D.touch) { if (mv > 9) endDrag(); } else if (mv > 5) startDrag();
    return;
  }
  if (D.active) moveGhost();
});
document.addEventListener('pointerup', () => {
  if (!D.el) return;
  if (D.active) {
    const tg = D.over, type = D.type, id = D.id;
    endDrag(); suppressClick = true; setTimeout(() => { suppressClick = false; }, 80);
    if (tg) dropOn(type, id, tg.dataset.drop);
  } else endDrag();
});
document.addEventListener('pointercancel', () => { if (D.el) endDrag(); });
document.addEventListener('touchmove', e => { if (D.active && e.cancelable) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (D.el) e.preventDefault(); });
function startDrag() {
  clearTimeout(D.t); D.pending = false; D.active = true;
  const r = D.el.getBoundingClientRect();
  D.off = { x: D.x - r.left, y: D.y - r.top };
  const g = D.el.cloneNode(true);
  g.classList.add('drag-ghost'); ['data-drag', 'data-action', 'tabindex', 'role'].forEach(a => g.removeAttribute(a));
  g.style.width = r.width + 'px';
  document.body.appendChild(g); D.ghost = g;
  D.el.classList.add('dragging'); document.body.classList.add('is-dragging');
  if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* sin vibración */ } }
  moveGhost(); loopScroll();
}
function moveGhost() {
  D.ghost.style.left = (D.x - D.off.x) + 'px'; D.ghost.style.top = (D.y - D.off.y) + 'px';
  refreshOver();
}
function refreshOver() {
  const t = document.elementFromPoint(D.x, D.y), tg = t ? t.closest('[data-drop]') : null;
  if (tg !== D.over) { if (D.over) D.over.classList.remove('drop-over'); D.over = tg; if (tg) tg.classList.add('drop-over'); }
}
function loopScroll() {
  if (!D.active) return;
  const m = 70, vh = window.innerHeight; let dy = 0;
  if (D.y < m) dy = -Math.ceil((m - D.y) / 5); else if (D.y > vh - m) dy = Math.ceil((D.y - (vh - m)) / 5);
  if (dy) { window.scrollBy(0, dy); refreshOver(); }
  const b = $('.board');
  if (b) { const r = b.getBoundingClientRect(); if (D.y > r.top && D.y < r.bottom) { const dx = D.x < r.left + 50 ? -12 : D.x > r.right - 50 ? 12 : 0; if (dx) { b.scrollLeft += dx; refreshOver(); } } }
  D.raf = requestAnimationFrame(loopScroll);
}
function endDrag() {
  clearTimeout(D.t); cancelAnimationFrame(D.raf);
  if (D.ghost) D.ghost.remove();
  if (D.el) D.el.classList.remove('dragging');
  if (D.over) D.over.classList.remove('drop-over');
  document.body.classList.remove('is-dragging');
  Object.assign(D, { el: null, ghost: null, over: null, pending: false, active: false });
}
function dropOn(type, id, target) {
  if (type !== 'video') return;
  const v = vOf(id); if (!v) return;
  const [kind, val] = target.split(':');
  if (kind === 'date' && v.date !== val) patchVideo(id, { date: val }, `“${v.title}” movido al ${fmtDay(val)}`);
  else if (kind === 'stage' && v.stage !== val) patchVideo(id, { stage: val }, `“${v.title}” pasó a ${stageLabel(val)}`);
  else if (kind === 'tray' && v.date) patchVideo(id, { date: '' }, `“${v.title}” quitado del calendario`);
}

/* ---------- arranque ---------- */
function start(d) {
  S = load() || normalize(d && d.S) || demoState();
  buildNav(); render(); save();
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ S }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { /* sin modo sin conexión */ });
})();
