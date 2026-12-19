/* Checo REC · prototipo. Los datos viven en localStorage (clave checorec.v1). */
(function () {
'use strict';

/* ---------- constantes ---------- */
const LS_KEY = 'checorec.v1';
const COLORS = ['#2F6BEB', '#E8590C', '#0FA37F', '#C2255C', '#7048E8', '#C99700', '#0A9FBF', '#D63939'];
const ACCENTS = [['Naranja', '#D9480F'], ['Azul', '#2F6BEB'], ['Verde', '#0B8A64'], ['Magenta', '#C2255C'], ['Violeta', '#7048E8']];
const STAGE_KEYS = ['guion', 'grabar', 'editar', 'publicado'];
const DEF_STAGES = { guion: 'Guion', grabar: 'Por grabar', editar: 'En edición', publicado: 'Publicado' };
const ROUTES = [['hoy', 'Hoy'], ['calendario', 'Calendario'], ['contratos', 'Contratos'], ['videos', 'Videos'], ['ajustes', 'Ajustes']];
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
const UI = { calMode: 'mes', cursor: todayStr(), sel: todayStr(), calContract: '', vFilter: '', cFilter: 'activo' };

function fresh() {
  return { v: 1, demo: false, settings: { name: 'Checo', accent: ACCENTS[0][1], cur: 'Bs', stages: { ...DEF_STAGES } }, contracts: [], videos: [] };
}
function normalize(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const base = fresh(), rs = raw.settings || {};
  const st = { ...base, demo: !!raw.demo, settings: { ...base.settings, ...rs, stages: { ...DEF_STAGES, ...(rs.stages || {}) } } };
  st.contracts = (Array.isArray(raw.contracts) ? raw.contracts : []).filter(c => c && c.id).map(c => ({
    title: '', notes: '', status: 'activo', amount: 0, paid: 0, deadline: '', total: 1, ...c, color: safeColor(c.color, COLORS[0])
  }));
  st.videos = (Array.isArray(raw.videos) ? raw.videos : []).filter(v => v && v.id).map(v => ({
    title: '', date: '', start: '', end: '', place: '', notes: '', ...v, stage: STAGE_KEYS.includes(v.stage) ? v.stage : 'guion'
  }));
  return st;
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
  st.contracts = cs.map((c, i) => ({ id: 'dc' + i, notes: '', status: 'activo', demo: true, ...c }));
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
    start: r[4] || '', end: r[5] || '', place: r[6] || '', notes: '', createdAt: i
  }));
  return st;
}

/* ---------- consultas ---------- */
const stageLabel = k => (S.settings.stages[k] || DEF_STAGES[k]);
const cOf = id => S.contracts.find(c => c.id === id);
const vOf = id => S.videos.find(v => v.id === id);
const bySlot = (a, b) => (a.start || '99:99').localeCompare(b.start || '99:99') || a.title.localeCompare(b.title);
const sum = (arr, k) => arr.reduce((t, x) => t + (+x[k] || 0), 0);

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
function filterChips(action, current) {
  const list = S.contracts.filter(c => c.status !== 'terminado');
  return `<div class="filters" role="group" aria-label="Filtrar por contrato"><button class="fchip ${!current ? 'on' : ''}" data-action="${action}" data-id="">Todos</button>${list.map(c => `<button class="fchip ${current === c.id ? 'on' : ''}" data-action="${action}" data-id="${c.id}"><i style="--c:${safeColor(c.color, '#888')}"></i>${esc(c.client)}</button>`).join('')}</div>`;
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
        <p class="r-sub" style="margin-top:8px">Cobrado ${esc(money(paid))}</p></section>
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
  const amount = sum(all, 'amount'), paid = sum(all, 'paid');
  const cnt = k => all.filter(c => c.status === k).length;
  const chips = [['activo', `Activos (${cnt('activo')})`], ['pausado', `Pausados (${cnt('pausado')})`], ['terminado', `Terminados (${cnt('terminado')})`], ['todos', 'Todos']]
    .map(([k, l]) => `<button class="fchip ${f === k ? 'on' : ''}" data-action="c-filter" data-id="${k}">${l}</button>`).join('');
  const cards = list.map(c => {
    const st = stats(c), due = dueInfo(c), pend = Math.max(0, (+c.amount || 0) - (+c.paid || 0));
    const leg = STAGE_KEYS.slice().reverse().filter(k => st.n[k]).map(k => `<span><i class="sd s-${k}"></i>${st.n[k]} ${esc(stageLabel(k).toLowerCase())}</span>`).join('');
    return `<article class="card ccard ${c.status !== 'activo' ? 'off' : ''}" style="--c:${safeColor(c.color, '#888')}" data-action="edit-contract" data-id="${c.id}" tabindex="0" role="button">
      <div class="c-head"><div><h3>${esc(c.client)}${c.demo ? '<span class="tag">ejemplo</span>' : ''}</h3><p>${esc(c.title || 'Sin descripción')}</p></div><span class="pill">${esc(cap(c.status))}</span></div>
      <div>${stackBar(st)}<div class="legend"><span><b>${st.pub}</b> de ${st.total} publicados</span>${leg}</div></div>
      <div class="c-meta"><span class="${due.cls}">${esc(due.text)}</span><span>${st.made} ${st.made === 1 ? 'video creado' : 'videos creados'}</span></div>
      <div class="c-pay"><div class="line"><span>Cobrado</span><b>${esc(money(c.paid))} / ${esc(money(c.amount))}</b></div>
        <div class="pbar"><i style="width:${c.amount ? Math.min(100, c.paid / c.amount * 100) : 0}%"></i></div>
        <div class="line">${pend > 0 ? `<span>Falta <b>${esc(money(pend))}</b></span><button class="btn sm" data-action="pay" data-id="${c.id}">Registrar cobro</button>` : `<span style="color:var(--ok);font-weight:600">${(+c.amount || 0) > 0 ? 'Pagado completo' : 'Sin monto definido'}</span>`}</div></div>
    </article>`;
  }).join('');
  return `${pageHead('Contratos', 'Cada contrato lleva sus videos, su entrega y sus cobros.', '<button class="btn primary" data-action="new-contract">+ Nuevo contrato</button>')}
  <div class="sumstrip"><div class="sum"><span>Contratado</span><b>${esc(money(amount))}</b></div><div class="sum"><span>Cobrado</span><b>${esc(money(paid))}</b></div><div class="sum due"><span>Por cobrar</span><b>${esc(money(Math.max(0, amount - paid)))}</b></div></div>
  <div class="filters">${chips}</div>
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
        ${next ? `<button class="adv" data-nodrag data-action="advance" data-id="${v.id}">Pasar a ${esc(stageLabel(next))} →</button>` : ''}</article>`).join('')}</div></section>`;
  }).join('');
  return `${pageHead('Videos', 'Arrastra cada video por su camino, del guion a publicado.', '<button class="btn primary" data-action="new-video">+ Nuevo video</button>')}
  ${filterChips('v-filter', UI.vFilter)}<div class="board">${cols}</div>`;
}

function viewAjustes() {
  const st = S.settings;
  return `${pageHead('Ajustes', 'Hazlo tuyo. Los cambios se guardan solos.', '')}
  <div class="setgrid">
    <section class="card"><div class="ch"><h2>Perfil</h2></div><div class="fields">
      <label class="f">Tu nombre<input id="set-name" value="${esc(st.name)}" maxlength="24" autocomplete="off"></label>
      <label class="f">Moneda<select id="set-cur"><option ${st.cur === 'Bs' ? 'selected' : ''}>Bs</option><option ${st.cur === '$us' ? 'selected' : ''}>$us</option></select></label>
      <div class="f span2">Color de acento<div class="set-row">${ACCENTS.map(([n, c]) => `<button class="sw-btn" style="--c:${c}" data-action="set-accent" data-c="${c}" aria-pressed="${st.accent === c}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div></div></section>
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

const VIEWS = { hoy: viewHoy, calendario: viewCalendario, contratos: viewContratos, videos: viewVideos, ajustes: viewAjustes };
const route = () => { const r = location.hash.slice(1); return VIEWS[r] ? r : 'hoy'; };

function render() {
  if (!S) return;
  document.documentElement.style.setProperty('--accent', safeColor(S.settings.accent, ACCENTS[0][1]));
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
function openModal(html) {
  const d = $('#dlg'); d.innerHTML = html;
  if (!d.open) d.showModal();
  setTimeout(() => { const a = d.querySelector('[autofocus]'); if (a) a.focus(); }, 30);
}
function closeModal() { const d = $('#dlg'); if (d.open) d.close(); }
const closeBtn = `<button type="button" class="icon-btn" data-action="close" aria-label="Cerrar">${svg('close', 18)}</button>`;

function openContractForm(c) {
  const isNew = !c;
  if (isNew) { const used = new Set(S.contracts.map(x => x.color)); c = { client: '', title: '', total: 4, amount: '', paid: '', deadline: '', status: 'activo', color: COLORS.find(k => !used.has(k)) || COLORS[S.contracts.length % COLORS.length], notes: '' }; }
  const vids = isNew ? [] : S.videos.filter(v => v.contractId === c.id).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  openModal(`<form id="f-contract" class="form" data-id="${isNew ? '' : c.id}">
    <div class="m-head"><h2>${isNew ? 'Nuevo contrato' : 'Editar contrato'}</h2>${closeBtn}</div>
    <div class="fields">
      <label class="f span2">Cliente<input name="client" required value="${esc(c.client)}" autocomplete="off" ${isNew ? 'autofocus' : ''}></label>
      <label class="f span2">Trabajo<input name="title" value="${esc(c.title)}" placeholder="Ej. Reels del menú y del local" autocomplete="off"></label>
      <label class="f">Videos del contrato<input name="total" type="number" min="1" step="1" required inputmode="numeric" value="${esc(c.total)}"></label>
      <label class="f">Estado<select name="status">${['activo', 'pausado', 'terminado'].map(s => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${cap(s)}</option>`).join('')}</select></label>
      <label class="f">Monto total (${esc(S.settings.cur)})<input name="amount" type="number" min="0" step="any" inputmode="decimal" value="${esc(c.amount)}"></label>
      <label class="f">Cobrado (${esc(S.settings.cur)})<input name="paid" type="number" min="0" step="any" inputmode="decimal" value="${esc(c.paid)}"></label>
      <label class="f">Fecha de entrega<input name="deadline" type="date" value="${esc(c.deadline)}"></label>
      <fieldset class="f"><legend>Color</legend><div class="swatches">${COLORS.map(k => `<label class="sw" style="--c:${k}"><input type="radio" name="color" value="${k}" ${c.color === k ? 'checked' : ''} aria-label="Color ${k}"><span></span></label>`).join('')}</div></fieldset>
      <label class="f span2">Notas<textarea name="notes" rows="3">${esc(c.notes)}</textarea></label>
      ${isNew ? '<label class="check span2"><input type="checkbox" name="mk" checked> Crear los videos vacíos en la etapa “Guion”</label>' : ''}
    </div>
    ${isNew ? '' : `<div class="vl-head"><h3>Videos de este contrato (${vids.length})</h3><button type="button" class="btn sm" data-action="new-video" data-contract="${c.id}">+ Video</button></div>
      <div class="vlist">${vids.length ? vids.map(v => rowHTML(v)).join('') : '<p class="hint-line" style="padding:12px">Aún no hay videos.</p>'}</div>`}
    <div class="m-foot">${isNew ? '' : `<button type="button" class="btn ghost danger" data-action="del-contract" data-id="${c.id}">Eliminar</button>`}<span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div>
  </form>`);
}
function submitContract(form) {
  const f = new FormData(form), id = form.dataset.id;
  const o = {
    client: String(f.get('client')).trim(), title: String(f.get('title')).trim(), total: Math.max(1, parseInt(f.get('total'), 10) || 1),
    status: f.get('status'), amount: Math.max(0, +f.get('amount') || 0), paid: Math.max(0, +f.get('paid') || 0), deadline: f.get('deadline') || '',
    color: safeColor(f.get('color'), COLORS[0]), notes: String(f.get('notes')).trim()
  };
  if (!o.client) { toast('Escribe el nombre del cliente'); return; }
  if (id) { Object.assign(cOf(id), o); }
  else {
    if (S.demo) dropDemo();
    const c = { id: uid(), createdAt: Date.now(), ...o };
    S.contracts.push(c);
    if (f.get('mk')) for (let i = 1; i <= o.total; i++) S.videos.push({ id: uid(), createdAt: Date.now() + i, contractId: c.id, title: `Video ${i}`, stage: 'guion', date: '', start: '', end: '', place: '', notes: '' });
  }
  closeModal(); commit(); toast(id ? 'Contrato guardado' : 'Contrato creado');
}
function dropDemo() { S.contracts = S.contracts.filter(c => !c.demo); S.videos = S.videos.filter(v => !v.demo); S.demo = false; }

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
      <label class="f span2">Guion o notas<textarea name="notes" rows="4">${esc(v.notes)}</textarea></label>
    </div>
    <div class="m-foot">${isNew ? '' : `<button type="button" class="btn ghost danger" data-action="del-video" data-id="${v.id}">Eliminar</button>`}<span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div>
  </form>`);
  updateHint();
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
  const o = { title: String(f.get('title')).trim(), contractId: f.get('contractId'), stage: f.get('stage'), date: f.get('date') || '', start: f.get('start') || '', end: f.get('end') || '', place: String(f.get('place')).trim(), notes: String(f.get('notes')).trim() };
  if (!o.title) { toast('Escribe un título'); return; }
  if (o.start && o.end && tm(o.end) <= tm(o.start)) { toast('La hora de fin debe ser después de la de inicio'); return; }
  if (!o.start) o.end = '';
  let prev = null, v;
  if (id) { v = vOf(id); prev = v.stage; Object.assign(v, o); }
  else { v = { id: uid(), createdAt: Date.now(), ...o }; if ((cOf(o.contractId) || {}).demo) v.demo = true; S.videos.push(v); }
  closeModal(); commit();
  if (o.stage === 'publicado' && prev !== 'publicado') confetti();
  const cf = conflictsOf(v);
  toast(cf.length ? `Guardado. Ojo: choca con “${cf[0].title}”` : 'Video guardado');
}
function openPayForm(c) {
  const pend = Math.max(0, (+c.amount || 0) - (+c.paid || 0));
  openModal(`<form id="f-pay" class="form" data-id="${c.id}">
    <div class="m-head"><h2>Registrar cobro</h2>${closeBtn}</div>
    <div class="fields"><p class="span2 r-sub">${esc(c.client)} · falta ${esc(money(pend))}</p>
      <label class="f span2">Monto recibido (${esc(S.settings.cur)})<input name="amt" type="number" min="0" step="any" inputmode="decimal" required value="${pend || ''}" autofocus></label></div>
    <div class="m-foot"><span class="grow"></span><button type="button" class="btn ghost" data-action="close">Cancelar</button><button class="btn primary" type="submit">Registrar</button></div></form>`);
}
function submitPay(form) {
  const c = cOf(form.dataset.id), x = +new FormData(form).get('amt') || 0;
  if (!c || x <= 0) { toast('Escribe un monto mayor a cero'); return; }
  const before = c.paid; c.paid = (+c.paid || 0) + x;
  if (c.amount > 0) c.paid = Math.min(c.paid, c.amount);
  closeModal(); commit();
  toast(`Cobro registrado: ${money(x)}`, 'Deshacer', () => { const k = cOf(c.id); if (k) { k.paid = before; commit(); } });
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
  'new-contract': () => { closeModal(); openContractForm(); },
  'edit-contract': el => { const c = cOf(el.dataset.id); if (c) { closeModal(); openContractForm(c); } },
  pay: el => { const c = cOf(el.dataset.id); if (c) openPayForm(c); },
  'del-video': el => { const id = el.dataset.id; closeModal(); withUndo('Video eliminado', () => { S.videos = S.videos.filter(v => v.id !== id); }); },
  'del-contract': el => { const id = el.dataset.id; closeModal(); withUndo('Contrato y sus videos eliminados', () => { S.contracts = S.contracts.filter(c => c.id !== id); S.videos = S.videos.filter(v => v.contractId !== id); }); },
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
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-action]')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'f-contract') submitContract(f); else if (f.id === 'f-video') submitVideo(f); else if (f.id === 'f-pay') submitPay(f);
});
document.addEventListener('input', e => { if (e.target.closest('#f-video')) updateHint(); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'set-name') { S.settings.name = t.value.trim() || 'Checo'; save(); $$('.bn').forEach(el => { el.textContent = S.settings.name; }); }
  else if (t.id === 'set-cur') { S.settings.cur = t.value; save(); }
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
  g.classList.add('ghost'); ['data-drag', 'data-action', 'tabindex', 'role'].forEach(a => g.removeAttribute(a));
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
