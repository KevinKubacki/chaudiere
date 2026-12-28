/* Chaudière — appli (GitHub Pages). Version affichée : APP_VERSION. */
(function () {
'use strict';
const APP_VERSION = '1.04';
const CFG = window.CHAUDIERE_CONFIG || {};
const $ = s => document.querySelector(s);
const app = $('#app');
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

/* ---------- état ---------- */
const st = {scr: 'home', hist: [], sheet: null, toast: '', th: LS.get('chaudiere-theme') || 'auto',
  pend: {}, draft: {}, busy: false, err: '', chargement: false};
let D = null;
try { D = JSON.parse(LS.get('chaudiere-donnees') || 'null'); } catch (e) {}
let CLE = LS.get('chaudiere-cle') || '';
const h = location.hash.match(/cle=([A-Za-z0-9]+)/);
if (h) { CLE = h[1]; LS.set('chaudiere-cle', CLE); history.replaceState(null, '', location.pathname + location.search); }

/* ---------- outils ---------- */
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const fr = (n, d) => n == null || isNaN(n) ? '—' : (d == null ? String(Math.round(n * 10) / 10) : Number(n).toFixed(d)).replace('.', ',');
const kg = n => n == null ? '—' : Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');
const deg = n => n == null ? '—' : fr(n) + '°';
const DN = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
const MN = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const pd = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const jm = s => { if (!s) return '—'; const d = pd(s); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
const jma = s => { if (!s) return '—'; const d = pd(s); return jm(s) + '/' + d.getFullYear(); };
const hhmm = iso => { if (!iso) return '—'; const d = new Date(iso); return d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0'); };
const dateHeure = iso => { if (!iso) return '—'; const d = new Date(iso); const auj = ymd(d) === ymd(new Date()); return (auj ? 'aujourd’hui' : jma(ymd(d))) + ' à ' + hhmm(iso); };

/* ---------- icônes ---------- */
const ic = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${p}</svg>`;
const IP = {
  thermo: '<path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z"/><path d="M12 9v6"/>',
  flame: '<path d="M12 3c3 4 6 6 6 10a6 6 0 0 1-12 0c0-2 1-4 3-5 0 2 1 3 2 3 0-3 1-5 1-8z"/>',
  tank: '<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M7 13h10"/>',
  house: '<path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z"/>',
  chart: '<path d="M5 20V11M10 20V6M15 20v-8M20 20V9"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  silo: '<path d="M6 8c0-3 12-3 12 0v9l-6 4-6-4z"/><path d="M6 8c0 3 12 3 12 0"/>',
  wrench: '<path d="M14 6a4 4 0 0 0-5 5l-5 5 3 3 5-5a4 4 0 0 0 5-5l-2 2-2-1-1-2z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4"/>',
  ash: '<path d="M5 8h14l-1.5 12h-11z"/><path d="M4 8h16M9 8V5h6v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>'
};
const GEAR = '<path d="M10.3 4.3c.4-1.8 3-1.8 3.4 0a1.7 1.7 0 0 0 2.5 1.1c1.6-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1.1 2.5c1.8.4 1.8 3 0 3.4a1.7 1.7 0 0 0-1.1 2.5c.9 1.6-.8 3.3-2.4 2.4a1.7 1.7 0 0 0-2.5 1.1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 0 0-2.5-1.1c-1.6.9-3.3-.8-2.4-2.4a1.7 1.7 0 0 0-1.1-2.5c-1.8-.4-1.8-3 0-3.4a1.7 1.7 0 0 0 1.1-2.5c-.9-1.6.8-3.3 2.4-2.4 1 .6 2.3.1 2.5-1.1z"/><circle cx="12" cy="12" r="3"/>';
const COL = {fire: '#f2611d', blue: '#3d8fd1', red: '#e0453a', amber: '#d99412', teal: '#1f9e8a', violet: '#7a5cd6', grey: '#8d8680', green: '#2fa36b'};
const it = (n, c, s) => `<span class="it" style="--c:${COL[c]};${s ? '--s:' + s + 'px' : ''}">${ic(IP[n])}</span>`;
const H3 = (n, c, t, x = '') => `<div class="th3">${it(n, c)}<h3>${t}</h3>${x}</div>`;

const MODES = {
  MODE_AUTOMATIC: ['Automatique', 'Suit le programme (confort / réduit)', '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'],
  MODE_BRIDGE_HEATING: ['Party', 'Chauffage une fois : confort jusqu’à la prochaine bascule', '<path d="M5 4h14l-7 8zM12 12v7M8 20h8"/>'],
  MODE_BRIDGE_REDUCTION: ['Absence brève', 'Réduit jusqu’à la prochaine bascule', '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/><path d="M4 4l3 3"/>'],
  MODE_HEATING: ['Confort', 'Reste en confort en permanence', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>'],
  MODE_REDUCTION: ['Réduire', 'Reste en réduit en permanence', '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>'],
  MODE_OFF: ['Arrêt', 'Circuit coupé (protection hors gel)', '<circle cx="12" cy="13" r="7"/><path d="M12 3v8"/>']
};
const ORDRE = ['MODE_OFF', 'MODE_AUTOMATIC', 'MODE_HEATING', 'MODE_BRIDGE_HEATING', 'MODE_REDUCTION', 'MODE_BRIDGE_REDUCTION'];
const PROGS = {
  PROGRAM_AUTOMATIC: ['Chaudière en automatique', 'Fonctionnement normal'],
  PROGRAM_BOILER: ['Eau chaude seulement', 'Plus de chauffage des radiateurs'],
  PROGRAM_STOP_FIRING: ['Arrêt de la combustion', 'La chaudière s’éteint proprement'],
  PROGRAM_OFF: ['Chaudière à l’arrêt', 'Plus de chauffage ni d’eau chaude']
};
const lbl = (k, t) => (t[k] && t[k][0]) || String(k || '—').replace(/^(MODE|PROGRAM|STATE)_/, '').replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase());

/* ---------- appels au script ---------- */
async function lire(silence) {
  if (!CFG.apiUrl || !CLE) return;
  st.chargement = true; if (!silence) draw(1);
  try {
    const r = await fetch(CFG.apiUrl + '?action=etat&cle=' + encodeURIComponent(CLE), {cache: 'no-store'});
    const j = await r.json();
    if (!j.ok) { st.err = j.erreur === 'cle' ? 'cle' : (j.erreur || 'Erreur du script'); }
    else { D = j; st.err = ''; LS.set('chaudiere-donnees', JSON.stringify(j)); }
  } catch (e) { st.err = 'reseau'; }
  st.chargement = false; draw(1);
}
async function envoyer(corps) {
  st.busy = true; draw(1);
  try {
    const r = await fetch(CFG.apiUrl, {method: 'POST', body: JSON.stringify(Object.assign({cle: CLE}, corps))});
    const j = await r.json();
    st.busy = false;
    if (j.erreur === 'cle') { st.err = 'cle'; draw(); return false; }
    if (j.version_script) { D = j; LS.set('chaudiere-donnees', JSON.stringify(j)); }
    if (j.ok === false) { say('Pas envoyé : ' + (j.erreur_commande || j.erreur || 'erreur')); return false; }
    return true;
  } catch (e) { st.busy = false; say('Pas de réseau, rien n’a été envoyé.'); return false; }
}

/* ---------- calculs ---------- */
function zonesUI() { return (D && D.zones) || []; }
function zoneN(n) { return zonesUI().find(z => String(z.n) === String(n)); }
function phase(z) {
  const e = String(z.etat || '').toUpperCase(), m = String((z.p.mode || {}).v || '');
  if (/OFF|FROST|ARRET|STOP/.test(e) || m === 'MODE_OFF') return 'none';
  if (/REDUC|SETBACK|LOWER|ABAISS/.test(e)) return 'reduit';
  if (/HEAT|COMFORT|CONFORT/.test(e)) return 'confort';
  if (/REDUCTION/.test(m)) return 'reduit';
  return 'confort';
}
function phaseTxt(z) {
  const ph = phase(z), m = (z.p.mode || {}).v;
  if (ph === 'none') return 'Coupé';
  const base = ph === 'confort' ? 'En confort' : 'En réduit';
  if (m === 'MODE_BRIDGE_HEATING' || m === 'MODE_BRIDGE_REDUCTION') return base + ' jusqu’à la prochaine bascule';
  if (m === 'MODE_HEATING' || m === 'MODE_REDUCTION') return base + ' (permanent)';
  return base;
}
const cleConsigne = z => phase(z) === 'reduit' ? 'room_temperature_reduction' : 'room_temperature_heating';
// Consigne affichée : soit la consigne elle-même (si le cloud la donne), soit la consigne en cours + le décalage de la zone.
function consigne(z) {
  const ph = phase(z);
  if (ph === 'none') return null;
  const p = z.p[cleConsigne(z)];
  if (p) return {key: cleConsigne(z), p, cur: Number(p.v), aff: v => v, decal: false};
  const c = z.p.room_temperature_correction;
  if (c && z.cible != null) { const cur = Number(c.v); return {key: 'room_temperature_correction', p: c, cur, aff: v => z.cible + (v - cur), decal: true}; }
  return null;
}
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fr(Math.abs(v));
function plages(z) {
  const t = z.p.automatic_times_daily && z.p.automatic_times_daily.times;
  if (!t) return null;
  return t.map(x => { const m = String(x).match(/T(\d\d):(\d\d)PT(?:(\d+)H)?(?:(\d+)M)?/); if (!m) return null;
    const a = +m[1] + m[2] / 60, d = (+(m[3] || 0)) + (+(m[4] || 0)) / 60; return [a, a + d]; }).filter(Boolean).sort((a, b) => a[0] - b[0]);
}
const hm = h => { h = (h + 24) % 24; const m = Math.round((h % 1) * 60); return Math.floor(h) + ' h' + (m ? ' ' + String(m).padStart(2, '0') : ''); };
function ensuite(z) {
  const pl = plages(z), mode = (z.p.mode || {}).v;
  if (!pl || !pl.length || (mode !== 'MODE_AUTOMATIC' && mode !== 'MODE_BRIDGE_HEATING' && mode !== 'MODE_BRIDGE_REDUCTION')) return null;
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  const dans = pl.find(p => h >= p[0] && h < p[1]);
  if (dans) return ['Réduit à', hm(dans[1])];
  const pro = pl.find(p => p[0] > h) || pl[0];
  return ['Confort à', hm(pro[0])];
}

function joursUI() {
  const brut = (D && D.jours) || [];
  const map = {}; brut.forEach(j => { map[j[0]] = j; });
  const auj = new Date(); auj.setHours(0, 0, 0, 0);
  let debut = brut.length ? pd(brut[0][0]) : new Date(auj);
  const min = new Date(auj); min.setDate(min.getDate() - 6);
  if (debut > min) debut = min;
  const out = [];
  for (let d = new Date(debut); d <= auj; d.setDate(d.getDate() + 1)) {
    const k = ymd(d), j = map[k];
    out.push({d: new Date(d), k, kg: j ? j[1] : null, ext: j ? j[4] : null});
  }
  return out;
}
function saison(dt) { const y = dt.getMonth() >= 8 ? dt.getFullYear() : dt.getFullYear() - 1; return y; }
function moisUI() {
  const somme = {}, aDes = {};
  ((D && D.jours) || []).forEach(j => { const m = j[0].slice(0, 7); somme[m] = (somme[m] || 0) + j[1]; aDes[m] = 1; });
  const now = new Date(), y0 = saison(now);
  const out = [];
  for (let d = new Date(y0, 8, 1); d <= now; d.setMonth(d.getMonth() + 1)) {
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    const kp = (d.getFullYear() - 1) + '-' + String(d.getMonth() + 1).padStart(2, '0');
    out.push({lab: MN[d.getMonth()], cur: d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(),
      t: aDes[k] ? somme[k] / 1000 : null, tp: aDes[kp] ? somme[kp] / 1000 : null});
  }
  return out.slice(-6);
}
function degresJours() {
  const now = new Date(), y0 = saison(now);
  const deb = ymd(new Date(y0, 8, 1)), debP = ymd(new Date(y0 - 1, 8, 1));
  const finP = ymd(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()));
  let k = 0, dj = 0, kp = 0, djp = 0;
  ((D && D.jours) || []).forEach(j => {
    if (j[4] == null) return;
    const x = Math.max(0, 17 - j[4]);
    if (j[0] >= deb) { k += j[1]; dj += x; } else if (j[0] >= debP && j[0] <= finP) { kp += j[1]; djp += x; }
  });
  return {cur: dj > 20 ? k / dj : null, prev: djp > 20 ? kp / djp : null};
}

/* ---------- morceaux d'écran ---------- */
function etatConn() {
  if (!D || !D.lu_le) return {c: 'r', t: 'jamais lu'};
  const age = (Date.now() - new Date(D.lu_le).getTime()) / 60000;
  const c = D.erreur || !D.en_ligne ? (age < 120 ? 'o' : 'r') : age < 25 ? '' : age < 120 ? 'o' : 'r';
  return {c, t: hhmm(D.lu_le)};
}
const conn = () => { const e = etatConn(); return `<button class="conn" data-conn>${st.chargement || st.busy ? '<span class="spin"></span>' : `<span class="dot ${e.c}"></span>`}${e.t}</button>`; };
function indic() {
  const c = (D && D.chaudiere) || {};
  return [['thermo', 'blue', 'Dehors', deg(c.dehors)], ['flame', 'fire', 'Chaudière', deg(c.temp)], ['tank', 'red', 'Ballon', c.ballon == null ? '—' : Math.round(c.ballon) + ' %']];
}
const INDP = () => indic().map(([n, c, l, v]) => `<div class="ind"><div>${it(n, c, 26)}<div class="sub">${l}</div></div><div class="num">${v}</div></div>`).join('');
const INDS = () => indic().map(([n, c, l, v]) => `<div class="ind">${it(n, c, 40)}<div><div class="sub">${l}</div><div class="num">${v}</div></div></div>`).join('');

function zoneCard(z) {
  const ph = phase(z), c = consigne(z), p = c && c.p, pend = st.pend[z.n];
  const v = c ? (pend != null ? pend : c.cur) : null;
  const mode = (z.p.mode || {}).v;
  const min = p && p.min != null ? p.min : 5, max = p && p.max != null ? p.max : 30;
  const ens = ensuite(z);
  return `<div class="card house">
<div class="hhead">${it('house', z.n === 1 ? 'fire' : 'violet', 40)}<div style="flex:1"><h3>${esc(z.nom)}</h3><div class="sub">${phaseTxt(z)}</div></div><button class="gear" data-set="${z.n}" aria-label="Réglages de ${esc(z.nom)}">${ic(GEAR)}</button></div>
<div class="kv"><div><span>Départ</span><b>${deg(z.depart)}</b></div><div><span>Voulu</span><b>${deg(z.voulu)}</b></div><div><span>Pompe</span><b>${z.pompe == null ? '—' : z.pompe ? 'Marche' : 'Arrêt'}</b></div><div><span>${ens ? ens[0] : 'Ensuite'}</span><b>${ens ? ens[1] : '—'}</b></div></div>
${z.p.mode ? `<button class="mode" data-mode="${z.n}"><span class="ico">${ic((MODES[mode] || MODES.MODE_AUTOMATIC)[2])}${esc(lbl(mode, MODES))}</span><span aria-hidden="true">▾</span></button>` : ''}
${!c ? '<div class="sub">Pas de consigne dans ce mode.</div>' : `<div class="row"><div><div class="sub">Consigne ${ph === 'confort' ? 'confort' : 'réduit'}</div>${c.decal && v !== 0 ? `<div class="sub">décalage ${sgn(v)}°</div>` : ''}${pend != null ? `<button class="undo" data-cz="${z.n}">Annuler</button>` : ''}</div><div class="step"><button data-z="${z.n}" data-d="-1" aria-label="Baisser" ${v <= min ? 'disabled' : ''}>−</button><span class="num">${fr(c.aff(v))}°</span><button data-z="${z.n}" data-d="1" aria-label="Monter" ${v >= max ? 'disabled' : ''}>+</button>${pend != null ? `<button class="okb" data-send="${z.n}" aria-label="Envoyer ${fr(c.aff(v))}° à la chaudière">${ic(IP.check)}</button>` : ''}</div></div>
${pend != null ? `<div class="pend">Changé de ${fr(c.aff(c.cur))}° à ${fr(c.aff(v))}° · pas encore envoyé</div><button class="cta" data-send="${z.n}">Envoyer ${fr(c.aff(v))}° à la chaudière</button>` : ''}`}</div>`;
}

function consoCard() {
  const days = joursUI(), m = Math.max(1, ...days.map(x => x.kg || 0)), n = days.length;
  return `<div class="card"><div class="row">${H3('chart', 'fire', 'Conso par jour')}<div class="nb"><button data-sc="-1" aria-label="Semaine précédente">‹</button><button data-sc="1" aria-label="Semaine suivante">›</button></div></div>
<div class="wk"><span class="sub" id="wkL">7 derniers jours</span><span class="num" id="wkV">—</span></div>
<div class="days" id="days">${days.map((x, i) => { const w = x.d.getDay(); return `<div class="d${i === n - 1 ? ' today' : ''}${w === 0 || w === 6 ? ' we' : ''}${w === 1 ? ' mon' : ''}"><b>${x.kg == null ? '' : Math.round(x.kg)}</b><div class="col"><i style="height:${x.kg == null ? 0 : x.kg / m * 100}%"></i></div><span>${i === n - 1 ? 'auj.' : DN[w]}<br>${x.d.getDate()}/${x.d.getMonth() + 1}</span></div>`; }).join('')}</div>
<div class="kv" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:6px"><div><span>Moyenne / jour</span><b id="wkA">—</b></div><div><span id="wkML">Jour le plus fort</span><b id="wkM">—</b></div><div><span>Vs semaine d’avant</span><b id="wkP">—</b></div></div>
<div class="leg" style="margin-top:6px"><span>En kg</span><span><i style="background:var(--chip);border:1px solid var(--line)"></i>Week-end</span><span>Glisse pour changer de semaine</span></div></div>`;
}
function wk() {
  const el = $('#days'); if (!el) return;
  const days = joursUI();
  const c0 = el.children[0], cw = c0 ? c0.getBoundingClientRect().width + 6 : 50;
  const last = Math.max(6, Math.min(days.length - 1, Math.round((el.scrollLeft + el.clientWidth) / cw) - 1));
  const first = Math.max(0, last - 6), sel = days.slice(first, last + 1), conn = sel.filter(x => x.kg != null);
  const tot = conn.reduce((a, x) => a + x.kg, 0);
  const prevSel = days.slice(Math.max(0, first - 7), first).filter(x => x.kg != null);
  const pv = prevSel.reduce((a, x) => a + x.kg, 0);
  const f = x => x.d.getDate() + '/' + (x.d.getMonth() + 1);
  $('#wkL').textContent = last === days.length - 1 ? '7 derniers jours' : 'Du ' + f(days[first]) + ' au ' + f(days[last]);
  $('#wkV').textContent = conn.length ? kg(tot) + ' kg' : '—';
  $('#wkA').textContent = conn.length ? Math.round(tot / conn.length) + ' kg' : '—';
  const mx = conn.reduce((a, x) => !a || x.kg > a.kg ? x : a, null);
  $('#wkM').textContent = mx ? Math.round(mx.kg) + ' kg' : '—';
  $('#wkML').textContent = mx ? 'Pic (' + DN[mx.d.getDay()] + ' ' + mx.d.getDate() + ')' : 'Jour le plus fort';
  $('#wkP').textContent = prevSel.length >= 6 && conn.length >= 6 && pv > 0 ? (tot >= pv ? '+' : '') + Math.round((tot - pv) / pv * 100) + ' %' : '—';
}
function monthsCard() {
  const ms = moisUI(), m = Math.max(0.1, ...ms.map(x => Math.max(x.t || 0, x.tp || 0)));
  const y0 = saison(new Date()), tot = ms.reduce((a, x) => a + (x.t || 0), 0);
  const prix = D && D.reglages ? D.reglages.prix_tonne : 0;
  return `<div class="card">${H3('cal', 'violet', 'Les derniers mois')}<div class="sub">Cette saison face à la saison passée, en tonnes</div><div class="months">${ms.map(x => `<div class="m"><span class="lab">${x.lab}${x.cur ? '<br><span class="sub">en cours</span>' : ''}</span><div class="bars">${x.t == null ? '<div class="b vide">pas de relevé</div>' : `<div class="b${x.cur ? ' cur' : ''}" style="width:${x.t / m * 100}%">${fr(x.t, 2)} t</div>`}${x.tp == null ? '' : `<div class="b p" style="width:${x.tp / m * 100}%">${fr(x.tp, 2)}</div>`}</div></div>`).join('')}</div>
<div class="leg"><span><i style="background:var(--fire)"></i>${y0}-${y0 + 1}</span><span><i style="background:var(--grey)"></i>${y0 - 1}-${y0}</span></div>
<div class="row sub" style="margin-top:10px"><span>Depuis septembre</span><span class="num" style="color:var(--ink);font-size:16px;white-space:nowrap;text-align:right">${fr(tot, 2)} t<br>≈ ${kg(tot * prix)} €</span></div></div>`;
}
const ashSvg = (pct, h) => `<svg viewBox="0 0 70 80" height="${h}" aria-label="Cendrier rempli à ${pct} %"><defs><clipPath id="ac${h}"><path d="M12 22h46l-5 52H17z"/></clipPath></defs><path d="M12 22h46l-5 52H17z" fill="var(--chip)" stroke="var(--grey)" stroke-width="2.5" stroke-linejoin="round"/><g clip-path="url(#ac${h})"><rect x="0" y="${74 - pct * .52}" width="70" height="80" fill="#8d8680"/><path d="M0 ${74 - pct * .52}q8-4 17 0t17 0 17 0 19 0" fill="#a8a29c"/></g><path d="M8 16h54v6H8z" fill="var(--grey)"/><path d="M26 16v-6h18v6" fill="none" stroke="var(--grey)" stroke-width="2.5"/></svg>`;
const siloSvg = (pct, h, cls = '') => { const y = Math.max(14, 116 - pct * 1.02); return `<svg ${cls} viewBox="0 0 80 120" height="${h}" aria-label="Silo rempli à ${pct} %"><path d="M10 14h60v76l-30 26-30-26z" fill="var(--chip)" stroke="var(--grey)" stroke-width="2"/>${y < 90 ? `<path d="M10 ${y}h60v${90 - y}l-30 26-30-26z" fill="#c8954f"/>` : `<path d="M${10 + (y - 90) * 30 / 26} ${y}h${60 - 2 * (y - 90) * 30 / 26}l-${30 - (y - 90) * 30 / 26} ${116 - y}z" fill="#c8954f"/>`}<rect x="34" y="4" width="12" height="10" rx="2" fill="var(--grey)"/></svg>`; };
function siloInfo() {
  const s = (D && D.silo) || {}, c = (D && D.cendrier) || {};
  return {s, c, pct: s.pct == null ? 0 : Math.max(0, Math.min(100, s.pct)), cp: c.pct == null ? 0 : c.pct};
}
function siloMini() {
  const {s, c, pct, cp} = siloInfo();
  return `<button class="card sblk tile" data-go="silo" style="display:grid;grid-template-columns:1.5fr 1fr;gap:8px 12px;align-content:start">
<div class="th3">${it('silo', 'amber')}<h3>Silo</h3></div><div class="th3" style="border-left:1px solid var(--line);padding-left:12px">${it('ash', 'grey')}<h3>Cendrier</h3></div>
<div style="display:flex;gap:12px;align-items:center">${siloSvg(pct, 96, 'class="siloimg"')}<div><div class="num sk" style="font-size:30px;line-height:1.1;white-space:nowrap">${kg(s.kg)} kg</div><div class="sub">${s.pct == null ? '' : s.pct + ' %'}${s.autonomie_j != null ? ' · ≈ ' + s.autonomie_j + ' jours' : ''}</div><div class="sub warn">${s.commander_avant ? 'commander avant le ' + jm(s.commander_avant) : 'prévision après quelques jours'}</div></div></div>
<div style="display:flex;gap:10px;align-items:center;border-left:1px solid var(--line);padding-left:12px">${ashSvg(cp, 62)}<div><div class="num ${cp >= 70 ? 'warn' : ''}" style="font-size:26px;line-height:1.1">${c.vide_le ? cp + ' %' : '—'}</div><div class="sub">${!c.vide_le ? 'date du vidage inconnue' : cp >= 90 ? 'à vider' : cp >= 70 ? 'à vider bientôt' : 'OK'}</div></div></div></button>`;
}
function entretiens() { return D && D.entretiens; }
function entMini() {
  const e = entretiens();
  let corps;
  if (!e) corps = '<div class="sub">Pas encore relié à Chez les K</div>';
  else if (e.erreur) corps = `<div class="sub warn">${esc(e.erreur)}</div>`;
  else corps = (e.prochains || []).slice(0, 2).map(p => `<div class="row sub"><span>${esc(p.type)}</span><span>${p.prochaine ? MN[pd(p.prochaine).getMonth()] + ' ' + pd(p.prochaine).getFullYear() : '—'}</span></div>`).join('') || '<div class="sub">Rien de prévu</div>';
  const enRetard = e && !e.erreur && (e.prochains || []).some(p => p.prochaine && p.prochaine < ymd(new Date()));
  return `<button class="card r3 tile" data-go="ent" style="gap:8px">${H3('wrench', 'teal', 'Entretien', e && !e.erreur ? `<span class="num ${enRetard ? 'warn' : 'ok'}" style="margin-left:auto">${enRetard ? 'À prévoir' : 'À jour'}</span>` : '')}${corps}</button>`;
}
function alertMini(court) {
  const d = (D && D.defauts) || {en_cours: [], historique: []}, n = d.en_cours.length, der = d.historique[0];
  return `<button class="card ${court ? 'r3' : ''} tile" data-go="alert" style="display:grid;gap:8px">${H3('bell', n ? 'red' : 'green', n ? n + ' défaut' + (n > 1 ? 's' : '') + ' en cours' : 'Aucun défaut', `<span class="num ${n ? 'bad' : 'ok'}" style="margin-left:auto">${n ? '!' : 'OK'}</span>`)}<div class="row sub"><span>${n ? esc(d.en_cours[0].libelle) : 'Dernier'}</span><span>${n ? '' : der ? esc(der.libelle) + ', ' + jm(der.date.slice(0, 10)) : '—'}</span></div></button>`;
}

/* ---------- écrans ---------- */
const S = {};
S.home = () => (installHtml()) + `<div class="strip">${INDP()}</div>` + zonesUI().map(zoneCard).join('') + consoCard() + monthsCard() + siloMini() + entMini() + alertMini() + verHtml();
S.conso = () => { const dj = degresJours(); const eff = dj.cur && dj.prev ? Math.round((dj.cur / dj.prev - 1) * 100) : null;
  return consoCard() + monthsCard() + `<div class="card">${H3('thermo', 'blue', 'À froid égal')}<div class="list" style="margin-top:8px"><div><span>Par degré-jour cette saison</span><span class="num">${dj.cur ? fr(dj.cur, 1) + ' kg' : '—'}</span></div><div><span>Saison passée</span><span class="num">${dj.prev ? fr(dj.prev, 1) + ' kg' : 'pas encore d’historique'}</span></div><div><span>Effet de tes réglages</span><span class="num ${eff != null && eff < 0 ? 'ok' : ''}">${eff == null ? '—' : (eff > 0 ? '+' : '') + eff + ' %'}</span></div></div><div class="sub" style="margin-top:8px">Degrés-jours base 17 °C : une semaine glaciale ne fausse pas la comparaison.</div></div>`; };
S.silo = () => { const {s, c, pct, cp} = siloInfo(); const l = (D && D.livraisons) || [];
  return `<div class="card" style="display:flex;gap:18px;align-items:center">${siloSvg(pct, 150)}<div><div class="big">${kg(s.kg)}<span style="font-size:20px"> kg</span></div><div class="sub">sur ${fr((s.capacite || 0) / 1000, 1)} t${s.pct == null ? '' : ' · ' + s.pct + ' %'}</div></div></div>
<div class="card" style="display:flex;gap:18px;align-items:center">${ashSvg(cp, 90)}<div style="flex:1"><h3>Cendrier</h3><div class="num ${cp >= 70 ? 'warn' : ''}" style="font-size:30px">${c.vide_le ? cp + ' %' : '—'}</div><div class="sub">${c.vide_le ? kg(c.kg) + ' kg brûlés depuis le vidage du ' + jm(c.vide_le) + ' · plein vers ' + kg(c.seuil) + ' kg (' + (c.source === 'appris' ? 'appris sur tes vidages' : c.source === 'manuel' ? 'fixé à la main' : 'estimation, s’ajuste à chaque vidage noté') + ')' : 'Indique quand tu l’as vidé, ou note l’entretien dans Chez les K.'}</div><div class="row" style="gap:8px;margin-top:8px"><button class="ghost" style="margin:0" data-cendre>Je viens de le vider</button><button class="ghost" style="margin:0" data-cendred>Autre date</button></div></div></div>
<div class="card"><h3>Prévision</h3><div class="list" style="margin-top:8px"><div><span>Conso moyenne (14 j)</span><span class="num">${s.moy14 == null ? '—' : fr(s.moy14) + ' kg/j'}</span></div><div><span>Vide vers</span><span class="num">${s.vide_le ? jma(s.vide_le) : '—'}</span></div><div><span>Commander avant</span><span class="num warn">${s.commander_avant ? jma(s.commander_avant) : '—'}</span></div><div><span>Quantité conseillée</span><span class="num">${s.conseil_kg ? '≈ ' + fr(s.conseil_kg / 1000, 1) + ' t' : '—'}</span></div></div>${s.moy14 == null ? '<div class="sub" style="margin-top:6px">Les prévisions arrivent après quelques jours de relevés.</div>' : ''}</div>
<div class="card"><h3>Livraisons détectées</h3>${l.length ? `<div class="list" style="margin-top:8px">${l.slice(0, 12).map(x => `<div><span>${jma(x.date)}</span><span class="num">+ ${fr(x.kg / 1000, 1)} t</span></div>`).join('')}</div>` : '<div class="sub">Aucune pour l’instant. Elles apparaissent toutes seules quand le stock remonte d’un coup.</div>'}</div>`; };
S.ent = () => { const e = entretiens(), c = (D && D.cendrier) || {};
  const cend = `<div class="due"><b style="font-weight:600">Vider le cendrier</b><span class="num ${c.pct >= 70 ? 'warn' : ''}">${!c.vide_le ? '—' : c.pct >= 90 ? 'À faire' : c.pct >= 70 ? 'Bientôt' : 'OK'}</span><span class="sub">Suivi par la chaudière</span><span class="sub">${c.vide_le ? kg(c.kg) + ' kg sur ' + kg(c.seuil) : ''}</span><div class="meter"><i style="width:${c.pct || 0}%"></i></div></div>`;
  let liste = '', hist = '';
  if (e && !e.erreur) {
    liste = (e.prochains || []).map(p => { const t = p.derniere ? (Date.now() - pd(p.derniere)) / 864e5 : null, f = p.frequence_jours || 365, r = t == null ? 0 : t / f;
      return `<div class="due"><b style="font-weight:600">${esc(p.type)}</b><span class="num ${r >= 1 ? 'bad' : r > .8 ? 'warn' : ''}">${r >= 1 ? 'À faire' : r > .8 ? 'Bientôt' : 'OK'}</span><span class="sub">${p.derniere ? 'Dernier le ' + jma(p.derniere) : 'jamais noté'}</span><span class="sub">${p.prochaine ? 'avant le ' + jma(p.prochaine) : ''}</span><div class="meter"><i style="width:${Math.min(100, r * 100)}%"></i></div></div>`; }).join('');
    hist = (e.entretiens || []).slice(0, 15).map(x => `<div><span>${jma(x.date)} · ${esc(x.type)}${x.prestataire ? ' (' + esc(x.prestataire) + ')' : ''}</span><span class="num">${x.cout != null && x.cout !== '' ? kg(x.cout) + ' €' : ''}</span></div>`).join('');
  }
  return `${e && !e.erreur ? `<span class="src">${ic(IP.house).replace('<svg', '<svg width="14" height="14"')} Repris de Chez les K · lu à ${hhmm(e.lu_le)}</span>` : ''}
<div class="card">${H3('wrench', 'teal', 'À suivre')}${cend}${liste}</div>
<div class="card">${H3('cal', 'violet', 'Historique')}${hist ? `<div class="list" style="margin-top:8px">${hist}</div>` : `<div class="sub" style="margin-top:6px">${!e ? 'Les entretiens viendront de Chez les K, une fois les deux applis reliées.' : e.erreur ? esc(e.erreur) : 'Aucun entretien noté dans Chez les K.'}</div>`}
<div class="sub" style="margin-top:8px">Les entretiens se notent dans Chez les K. Le cendrier vidé est repéré quand la chaudière signale « cendrier ouvert », ou avec le bouton de l’écran Silo.</div></div>`; };
S.alert = () => { const d = (D && D.defauts) || {en_cours: [], historique: []};
  return `<div class="card"><div class="row"><h3>En ce moment</h3><span class="num ${d.en_cours.length ? 'bad' : 'ok'}">${d.en_cours.length ? d.en_cours.length + ' défaut' + (d.en_cours.length > 1 ? 's' : '') : 'Aucun défaut'}</span></div>${d.en_cours.map(x => `<div class="list"><div><span>${esc(x.libelle)}</span><span class="sub">${x.depuis ? 'depuis ' + dateHeure(x.depuis) : ''}</span></div></div>`).join('')}</div>
<div class="card"><h3>Historique</h3>${d.historique.length ? `<div class="list" style="margin-top:8px">${d.historique.map(x => `<div><span>${esc(x.libelle)}</span><span class="sub">${jma(x.date.slice(0, 10))}</span></div>`).join('')}</div>` : '<div class="sub">Rien pour l’instant.</div>'}</div>
<div class="card"><h3>Alertes par mail</h3><div class="sub">Défaut de la chaudière, silo sous 1 tonne, plus de nouvelles depuis 2 heures.</div><div class="seg" style="margin-top:10px"><button data-mail="oui" aria-pressed="${D && D.reglages && D.reglages.mails === 'oui'}">Activées</button><button data-mail="non" aria-pressed="${!(D && D.reglages && D.reglages.mails === 'oui')}">Coupées</button></div></div>`; };
const PRM = [['room_temperature_heating', 'Confort', 'Consignes'], ['room_temperature_reduction', 'Réduit', 'Consignes'], ['room_temperature_correction', 'Décalage de la consigne', 'Consignes'],
  ['steepness', 'Pente', 'Courbe de chauffe'], ['deactivation_limit_heating', 'En confort, au-dessus de', 'Arrêt selon la température dehors'],
  ['deactivation_limit_reduction_day', 'En réduit le jour, au-dessus de', 'Arrêt selon la température dehors'], ['deactivation_limit_reduction_night', 'En réduit la nuit, au-dessus de', 'Arrêt selon la température dehors']];
const fmtP = (k, v) => k === 'steepness' ? fr(Number(v), 2) : k === 'room_temperature_correction' ? sgn(Number(v)) + '°' : fr(Number(v)) + '°';
function draftV(z, k) { const d = st.draft[z.n] || {}; return d[k] != null ? d[k] : Number(z.p[k].v); }
function nbDraft(z) { const d = st.draft[z.n] || {}; return Object.keys(d).filter(k => d[k] !== Number(z.p[k].v)).length; }
S.zone = () => { const z = zoneN(st.zs); if (!z) return '<div class="card">Zone introuvable</div>';
  let g = '', out = '';
  PRM.forEach(([k, t, grp]) => { const p = z.p[k]; if (!p) return;
    if (grp !== g) { out += (g ? '</div>' : '') + `<div class="card"><h3>${grp}</h3>`; g = grp; }
    const v = draftV(z, k), ch = (st.draft[z.n] || {})[k] != null && v !== Number(p.v);
    out += `<div class="prm"><span>${t}</span><div class="step"><button data-k="${k}" data-s="-1" aria-label="Moins" ${p.min != null && v <= p.min ? 'disabled' : ''}>−</button><span class="num${ch ? ' chg' : ''}">${fmtP(k, v)}</span><button data-k="${k}" data-s="1" aria-label="Plus" ${p.max != null && v >= p.max ? 'disabled' : ''}>+</button></div></div>`;
    if (k === 'steepness') out += '<div class="sub">Plus la pente est haute, plus l’eau chauffe quand il gèle.</div>';
  });
  if (g) out += '</div>';
  const n = nbDraft(z);
  const pl = plages(z);
  if (z.p.room_temperature_correction) out = out.replace('<span>Décalage de la consigne</span>', '<span>Décalage de la consigne<br><span class="sub">vaut pour le confort et le réduit</span></span>');
  const manque = ['steepness', 'room_temperature_heating', 'deactivation_limit_heating'].filter(k => !z.p[k]).length;
  return out + `<div class="card"><h3>Horaires du programme</h3><div class="sub">Plages de confort, réduit le reste du temps (lundi-dimanche)</div>${pl ? `<div class="list" style="margin-top:8px">${pl.map((x, i) => `<div><span>${i === 0 ? 'Matin' : i === 1 ? 'Soir' : 'Plage ' + (i + 1)}</span><span class="num">${hm(x[0])} → ${hm(x[1])}</span></div>`).join('')}</div><div class="sub" style="margin-top:6px">Modifiables depuis l’appli dans une prochaine version.</div>` : '<div class="sub">Pas encore lus.</div>'}</div>` +
    (manque ? `<div class="card"><h3>Pente, consignes de base, arrêt selon la température</h3><div class="sub">Le cloud ne les donne pas avec le reste. Ils se règlent pour l’instant sur la chaudière ou sur web.hargassner.at.</div></div>` : '') +
    (n ? `<button class="cta" data-sendp ${st.busy ? 'disabled' : ''}>Envoyer ${n} changement${n > 1 ? 's' : ''} à la chaudière</button><button class="ghost" data-undo>Annuler les changements</button>` : ''); };

function installHtml() {
  if (!st.bip || matchMedia('(display-mode: standalone)').matches) return '';
  return `<div class="inst">${it('flame', 'fire', 30)}<span>Installer l’appli sur cet appareil</span><button data-install>Installer</button></div>`;
}
// Réglages de l'appli : [clé, libellé, unité affichée, pas du + / −, facteur (valeur affichée = valeur × facteur), décimales]
const RG = [['capacite_kg', 'Silo plein', 't', 0.1, 0.001, 1], ['prix_tonne', 'Prix de la tonne', '€', 1, 1, 2], ['seuil_cendrier_kg', 'Cendrier plein vers', 'kg', 10, 1, 0], ['delai_commande_j', 'Commander à l’avance', 'j', 1, 1, 0]];
function rgRow([k, t, u, pas, f, dec], r) {
  const v = Math.round(Number(r[k] || 0) * f * 1000) / 1000;
  return `<div class="prm"><span>${t}</span><div class="step"><button data-rg="${k}" data-s="${-pas}" aria-label="Moins">−</button><label class="rgv"><input id="rg_${k}" data-rgi="${k}" type="text" inputmode="decimal" value="${String(dec ? v : Math.round(v)).replace('.', ',')}" aria-label="${t}"><span>${u}</span></label><button data-rg="${k}" data-s="${pas}" aria-label="Plus">+</button></div></div>`;
}
function rgEnvoyer(k, vAff) {
  const x = RG.find(y => y[0] === k); const v = Math.round(vAff / x[4] * 100) / 100;
  if (!(v > 0)) { say('Valeur invalide'); return; }
  D.reglages[k] = v; clearTimeout(st.rgT); st.rgT = setTimeout(() => envoyer({action: 'reglage', cle_reglage: k, valeur: v}), 700);
}
const verHtml = () => `<div class="ver">Appli V${APP_VERSION} · script ${D && D.version_script ? 'V' + D.version_script : '—'}</div>`;

/* ---------- fenêtres ---------- */
function sheetHtml() {
  const s = st.sheet; if (!s) return '';
  const z = s.z != null ? zoneN(s.z) : null;
  if (s.t === 'mode' && z) {
    const pm = z.p.mode, pg = D.chaudiere && D.chaudiere.p_programme;
    return `<div class="sheet" data-close><div class="card"><h3>${esc(z.nom)} · mode</h3><div class="sub" style="margin-bottom:8px">Choisis le mode, tu confirmes juste après.</div>
${(pm.options || []).slice().sort((a, b) => ORDRE.indexOf(a) - ORDRE.indexOf(b)).map(o => `<button class="opt" data-pick="${esc(o)}" aria-current="${pm.v === o}">${ic((MODES[o] || MODES.MODE_AUTOMATIC)[2])}<span><b>${esc(lbl(o, MODES))}</b><span class="sub">${MODES[o] ? MODES[o][1] : ''}</span></span></button>`).join('')}
${pg && pg.options ? `<div class="grp">Toute la chaudière (les deux maisons)</div>${pg.options.map(o => `<button class="opt" data-prog="${esc(o)}" aria-current="${pg.v === o}">${ic(IP.flame)}<span><b>${esc(lbl(o, PROGS))}</b><span class="sub">${PROGS[o] ? PROGS[o][1] : ''}</span></span></button>`).join('')}` : ''}
<button class="ghost" data-no>Fermer</button></div></div>`;
  }
  if (s.t === 'confm' && z) return `<div class="sheet"><div class="card"><h3>Passer ${esc(z.nom)} en ${esc(lbl(s.m, MODES))} ?</h3><p class="sub">${MODES[s.m] ? MODES[s.m][1] + '.' : ''}${s.m === 'MODE_OFF' ? ' Les radiateurs de ce circuit ne chaufferont plus.' : ''} L’autre maison ne change pas.</p><button class="cta" data-okm ${st.busy ? 'disabled' : ''}>${st.busy ? '<span class="spin"></span> Envoi…' : 'Confirmer'}</button><button class="ghost" data-no>Annuler</button></div></div>`;
  if (s.t === 'confg') return `<div class="sheet"><div class="card"><h3>${esc(lbl(s.m, PROGS))} ?</h3><p class="sub">Cela concerne toute la chaudière, donc les deux maisons.${s.m !== 'PROGRAM_AUTOMATIC' ? ' Pense à la remettre en automatique ensuite.' : ''}</p><button class="cta" data-okg ${st.busy ? 'disabled' : ''}>${st.busy ? '<span class="spin"></span> Envoi…' : 'Confirmer'}</button><button class="ghost" data-no>Annuler</button></div></div>`;
  if (s.t === 'confv' && z) { const c = consigne(z), nv = st.pend[z.n]; return `<div class="sheet"><div class="card"><h3>Envoyer à la chaudière ?</h3><p class="sub">${esc(z.nom)} : consigne de ${fr(c.aff(c.cur))}° à ${fr(c.aff(nv))}°.${c.decal ? ` Décalage de la maison : ${sgn(nv)}° (il vaut aussi pour le confort et le réduit).` : ''} L’autre maison ne change pas.</p><button class="cta" data-okv ${st.busy ? 'disabled' : ''}>${st.busy ? '<span class="spin"></span> Envoi…' : 'Confirmer'}</button><button class="ghost" data-no>Annuler</button></div></div>`; }
  if (s.t === 'zset' && z) return `<div class="sheet" data-close><div class="card"><div class="row"><h3>Réglages · ${esc(z.nom)}</h3><button class="gear" data-no aria-label="Fermer">✕</button></div><div style="display:grid;gap:12px;margin-top:10px">${S.zone()}</div></div></div>`;
  if (s.t === 'confp' && z) { const d = st.draft[z.n] || {}; const ks = Object.keys(d).filter(k => d[k] !== Number(z.p[k].v));
    return `<div class="sheet"><div class="card"><h3>Envoyer ${ks.length} changement${ks.length > 1 ? 's' : ''} ?</h3><div class="list" style="margin:8px 0 12px">${ks.map(k => `<div><span class="sub">${PRM.find(p => p[0] === k)[1]}</span><span class="num">${fmtP(k, z.p[k].v)} → ${fmtP(k, d[k])}</span></div>`).join('')}</div><button class="cta" data-okp ${st.busy ? 'disabled' : ''}>${st.busy ? '<span class="spin"></span> Envoi…' : 'Confirmer'}</button><button class="ghost" data-no>Annuler</button></div></div>`; }
  if (s.t === 'cendred') return `<div class="sheet"><div class="card"><h3>Cendrier vidé le…</h3><p class="sub">Le compteur repart de cette date. Un entretien noté dans Chez les K compte aussi tout seul.</p><input type="date" class="lien" id="dateCendre" max="${ymd(new Date())}" value="${ymd(new Date())}"><div class="err" id="dcErr"></div><button class="cta" data-okcd>Valider</button><button class="ghost" data-no>Annuler</button></div></div>`;
  if (s.t === 'cendre') return `<div class="sheet"><div class="card"><h3>Cendrier vidé aujourd’hui ?</h3><p class="sub">Le compteur repart de zéro à partir d’aujourd’hui.</p><button class="cta" data-okc>Oui, je l’ai vidé</button><button class="ghost" data-no>Annuler</button></div></div>`;
  if (s.t === 'conn') { const e = etatConn(), r = (D && D.reglages) || {};
    return `<div class="sheet" data-close><div class="card"><h3>Connexion et réglages</h3><div class="list" style="margin-top:8px">
<div><span>Dernière lecture</span><span class="num">${D ? dateHeure(D.lu_le) : '—'}</span></div><div><span>Fréquence</span><span class="num">toutes les 10 min</span></div>
<div><span>État</span><span class="num ${e.c === 'r' ? 'bad' : e.c === 'o' ? 'warn' : 'ok'}">${!D ? 'Pas encore de données' : D.erreur ? 'Erreur' : !D.en_ligne ? 'Chaudière hors ligne' : e.c === '' ? 'Connectée' : 'Lecture en retard'}</span></div></div>
${D && D.erreur ? `<div class="err">${esc(D.erreur)}</div>` : ''}
<button class="ghost" data-relire ${st.busy ? 'disabled' : ''}>${st.busy ? '<span class="spin"></span> Lecture…' : 'Relire la chaudière maintenant'}</button>
<div class="grp">Thème</div><div class="seg">${[['auto', 'Auto'], ['lt', 'Clair'], ['dk', 'Sombre']].map(([k, t]) => `<button data-th="${k}" aria-pressed="${st.th === k}">${t}</button>`).join('')}</div><div class="sub" style="margin-top:4px">Auto : clair de 7 h à 19 h, sombre le soir.</div>
${D ? `<div class="grp">Silo et cendrier</div>
${RG.map(x => rgRow(x, r)).join('')}
<div class="sub" style="margin-top:4px">${D.cendrier && D.cendrier.source === 'appris' ? `Cendrier : seuil appris sur tes ${D.cendrier.nb + 1} derniers vidages.` : D.cendrier && D.cendrier.source === 'manuel' ? `Cendrier : seuil fixé à la main. <button class="undo" style="display:inline" data-rgauto>Le laisser apprendre</button>` : 'Cendrier : 800 kg est une valeur de départ. Elle s’ajuste toute seule dès que tu as noté deux vidages.'}</div>` : ''}
${st.bip ? '<button class="cta" data-install style="margin-top:12px">Installer l’appli</button>' : ''}
<div class="ver" style="margin-top:12px">Appli V${APP_VERSION} · script ${D && D.version_script ? 'V' + D.version_script : '—'}</div>
<button class="ghost" data-no>Fermer</button></div></div>`; }
  return '';
}

/* ---------- affichage ---------- */
const titles = {home: 'Chaudière', conso: 'Consommation', silo: 'Silo', ent: 'Entretien', alert: 'Alertes'};
const NAV = [['home', 'Accueil', IP.house], ['conso', 'Conso', '<path d="M5 20V10M12 20V4M19 20v-7"/>'], ['silo', 'Silo', '<path d="M6 8c0-3 12-3 12 0v12H6zM6 8c0 3 12 3 12 0"/>'], ['ent', 'Entretien', IP.wrench], ['alert', 'Alertes', IP.bell]];
const thCls = () => st.th === 'auto' ? (new Date().getHours() >= 7 && new Date().getHours() < 19 ? 'lt' : 'dk') : st.th;
const estTablette = () => innerWidth >= 900 && innerWidth > innerHeight;
const toastHtml = () => st.toast ? `<div class="toast" role="status">${esc(st.toast)}</div>` : '';

function ecranAccueilVide() {
  if (!CFG.apiUrl) return `<div class="card vide-etat">${it('flame', 'fire', 56)}<h3>Installation à terminer</h3><p class="sub">L’adresse du script Google n’est pas encore dans <b>config.js</b>.</p></div>`;
  if (!CLE || st.err === 'cle') return `<div class="card vide-etat">${it('flame', 'fire', 56)}<h3>Ouvre ton lien personnel</h3><p class="sub">${st.err === 'cle' ? 'Ce lien n’est plus valable. ' : ''}Dans le Google Sheet « Chaudière », menu Chaudière › Afficher mon lien personnel. Ouvre-le une fois sur cet appareil, ou colle-le ici.</p><input class="lien" id="lien" placeholder="https://kevinkubacki.github.io/chaudiere/#cle=…" autocomplete="off"><div class="err" id="lienErr"></div><button class="cta" data-lien>Valider</button></div>`;
  if (!D) return `<div class="card vide-etat">${st.err ? `<h3>Pas de réponse</h3><p class="sub">${st.err === 'reseau' ? 'Pas de réseau ou script injoignable.' : esc(st.err)}</p><button class="cta" data-relire2>Réessayer</button>` : '<p class="sub"><span class="spin"></span> Lecture de la chaudière…</p>'}</div>`;
  return null;
}

function draw(keep) {
  const el = $('#days'), sl = el ? el.scrollLeft : null, by = $('.body'), bs = by ? by.scrollTop : 0;
  const vals = {}; document.querySelectorAll('#app input[id]').forEach(i => { vals[i.id] = i.value; });
  const cls = thCls();
  document.querySelector('meta[name=theme-color]').content = cls === 'lt' ? '#f6f1eb' : '#141110';
  const vide = ecranAccueilVide();
  if (estTablette() && !vide) {
    app.className = 'scr tb ' + cls;
    const d = new Date();
    app.innerHTML = `<div class="tabscale" id="ts"><div class="tab scr ${cls}">
<div class="thead"><div><div class="clock">${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}</div><div class="sub">${d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}).replace(/^./, c => c.toUpperCase())}</div></div><div style="display:flex;gap:30px;align-items:center">${INDS()}${conn()}</div></div>
<div class="zcol">${zonesUI().map(zoneCard).join('')}</div>
<div class="cc">${consoCard()}</div><div class="mc">${monthsCard()}</div>
<div class="r3w">${siloMini()}<div>${entMini()}${alertMini(true)}</div></div>
${verHtml()}${sheetHtml()}${toastHtml()}</div></div>`;
    fit();
  } else {
    app.className = 'scr ph ' + cls;
    const scr = vide ? 'home' : st.scr;
    app.innerHTML = `<div class="bar">${st.hist.length && !vide ? '<button class="back" data-back aria-label="Retour">‹</button>' : ''}<h2>${scr === 'zone' ? esc((zoneN(st.zs) || {}).nom || 'Réglages') : titles[scr]}</h2>${vide ? '' : conn()}</div>
<div class="body">${vide || S[scr]()}</div>
${vide ? '' : `<nav class="nav">${NAV.map(([k, t, p]) => `<button data-go="${k}" aria-current="${st.scr === k}">${ic(p)}${t}</button>`).join('')}</nav>`}
${sheetHtml()}${toastHtml()}`;
    const nb = $('.body'); if (keep && nb) nb.scrollTop = bs;
  }
  Object.keys(vals).forEach(k => { const i = document.getElementById(k); if (i) i.value = vals[k]; });
  const d = $('#days');
  if (d) { d.scrollLeft = keep && sl !== null ? sl : d.scrollWidth; d.addEventListener('scroll', wk, {passive: true}); wk(); }
}
function fit() {
  const t = $('#ts'); if (!t) return;
  const k = Math.min(innerWidth / 1160, innerHeight / 720);
  t.style.transform = `translate(${(innerWidth - 1160 * k) / 2}px,${(innerHeight - 720 * k) / 2}px) scale(${k})`;
}
let tt;
function say(t) { st.toast = t; draw(1); clearTimeout(tt); tt = setTimeout(() => { st.toast = ''; draw(1); }, 3200); }

/* ---------- navigation (retour du téléphone) ---------- */
function aller(scr) {
  if (scr === st.scr) return;
  if (scr === 'home' && st.hist.length) { st.saut = 'home'; history.go(-st.hist.length); return; }
  st.hist.push(st.scr); history.pushState({c: 1}, ''); st.scr = scr; draw();
}
function ouvrir(sheet) { if (!st.sheet) history.pushState({c: 1}, ''); st.sheet = sheet; draw(1); }
function fermer() { if (st.sheet) { st.sheet = null; st.saut = 'rien'; history.back(); draw(1); } }
addEventListener('popstate', () => {
  if (st.saut === 'rien') { st.saut = null; return; }
  if (st.saut === 'home') { st.saut = null; st.hist = []; st.scr = 'home'; st.sheet = null; draw(); return; }
  if (st.sheet) { st.sheet = null; draw(1); return; }
  if (st.hist.length) { st.scr = st.hist.pop(); draw(); }
});

/* ---------- clics ---------- */
app.addEventListener('click', async e => {
  const b = e.target.closest('button,[data-close]'); if (!b) return;
  const d = b.dataset;
  if (b.matches('[data-close]') && e.target !== b) return;
  if (b.matches('[data-close]')) return fermer();
  if (d.go) return aller(d.go);
  if (d.back !== undefined) return history.back();
  if (d.sc) { const el = $('#days'); el.scrollBy({left: +d.sc * el.clientWidth, behavior: 'smooth'}); return; }
  if (d.conn !== undefined) return ouvrir({t: 'conn'});
  if (d.th) { st.th = d.th; LS.set('chaudiere-theme', d.th); return draw(1); }
  if (d.no !== undefined) return fermer();
  if (d.lien !== undefined) {
    const v = ($('#lien').value || '').trim(), m = v.match(/cle=([A-Za-z0-9]+)/) || v.match(/^([A-Za-z0-9]{16,})$/);
    if (!m) { $('#lienErr').textContent = 'Colle le lien complet, celui qui finit par #cle=…'; return; }
    CLE = m[1]; LS.set('chaudiere-cle', CLE); st.err = ''; draw(); return lire();
  }
  if (d.relire2 !== undefined) return lire();
  if (d.install !== undefined && st.bip) { st.bip.prompt(); st.bip = null; return draw(1); }
  if (d.relire !== undefined) { if (await envoyer({action: 'relire'})) say('Chaudière relue'); return; }
  if (d.set) {
    st.zs = +d.set; st.draft[st.zs] = {};
    if (estTablette()) return ouvrir({t: 'zset', z: st.zs});
    return aller('zone');
  }
  if (d.mode) return ouvrir({t: 'mode', z: +d.mode});
  if (d.pick) { const z = zoneN(st.sheet.z); if (z.p.mode.v === d.pick) return fermer(); st.sheet = {t: 'confm', z: z.n, m: d.pick}; return draw(1); }
  if (d.prog) { const pg = D.chaudiere.p_programme; if (pg.v === d.prog) return fermer(); st.sheet = {t: 'confg', m: d.prog}; return draw(1); }
  if (d.okm !== undefined) { const s = st.sheet; if (await envoyer({action: 'set', zone: s.z, param: 'mode', value: s.m})) { fermer(); say(zoneN(s.z).nom + ' : ' + lbl(s.m, MODES)); } else draw(1); return; }
  if (d.okg !== undefined) { const s = st.sheet; if (await envoyer({action: 'set', zone: 'chaudiere', param: 'program', value: s.m})) { fermer(); say(lbl(s.m, PROGS)); } else draw(1); return; }
  if (d.z) { const z = zoneN(d.z), c = consigne(z); if (!c) return; const p = c.p, pas = p.pas || 0.5;
    let v = (st.pend[z.n] != null ? st.pend[z.n] : c.cur) + Number(d.d) * pas;
    v = Math.round(v * 100) / 100; if (p.min != null) v = Math.max(p.min, v); if (p.max != null) v = Math.min(p.max, v);
    st.pend[z.n] = v === c.cur ? null : v; return draw(1); }
  if (d.cz) { st.pend[d.cz] = null; return draw(1); }
  if (d.send) return ouvrir({t: 'confv', z: +d.send});
  if (d.okv !== undefined) { const z = zoneN(st.sheet.z), c = consigne(z), v = st.pend[z.n], aff = c.aff(v);
    if (await envoyer({action: 'set', zone: z.n, param: c.key, value: v})) { st.pend[z.n] = null; fermer(); say(z.nom + ' : consigne ' + fr(aff) + '° envoyée'); } else draw(1); return; }
  if (d.k) { const z = zoneN(st.zs), p = z.p[d.k], pas = p.pas || (d.k === 'steepness' ? 0.05 : d.k.indexOf('deactivation') === 0 ? 1 : 0.5);
    let v = Math.round((draftV(z, d.k) + Number(d.s) * pas) * 100) / 100; if (p.min != null) v = Math.max(p.min, v); if (p.max != null) v = Math.min(p.max, v);
    (st.draft[z.n] = st.draft[z.n] || {})[d.k] = v; return draw(1); }
  if (d.undo !== undefined) { st.draft[st.zs] = {}; return draw(1); }
  if (d.sendp !== undefined) { if (st.sheet && st.sheet.t === 'zset') { st.sheet = {t: 'confp', z: st.zs}; return draw(1); } return ouvrir({t: 'confp', z: st.zs}); }
  if (d.okp !== undefined) { const z = zoneN(st.zs), dr = st.draft[z.n] || {}; let n = 0, ok = true;
    for (const k of Object.keys(dr)) { if (dr[k] === Number(zoneN(st.zs).p[k].v)) continue; if (await envoyer({action: 'set', zone: z.n, param: k, value: dr[k]})) n++; else { ok = false; break; } }
    st.draft[z.n] = {}; fermer(); if (ok) say(n + ' changement' + (n > 1 ? 's' : '') + ' envoyé' + (n > 1 ? 's' : '')); return; }
  if (d.cendre !== undefined) return ouvrir({t: 'cendre'});
  if (d.cendred !== undefined) return ouvrir({t: 'cendred'});
  if (d.okcd !== undefined) { const v = $('#dateCendre').value; if (!v || v > ymd(new Date())) { $('#dcErr').textContent = 'Choisis une date passée.'; return; }
    if (await envoyer({action: 'cendrier_vide', date: v})) { fermer(); say('Cendrier vidé le ' + jma(v)); } return; }
  if (d.okc !== undefined) { if (await envoyer({action: 'cendrier_vide'})) { fermer(); say('Compteur du cendrier remis à zéro'); } return; }
  if (d.rg) { const x = RG.find(y => y[0] === d.rg), inp = document.getElementById('rg_' + d.rg);
    const cur = Number(String(inp.value).replace(',', '.')) || 0, nv = Math.max(x[3], Math.round((cur + Number(d.s)) * 100) / 100);
    inp.value = String(x[5] ? nv : Math.round(nv)).replace('.', ','); rgEnvoyer(d.rg, nv); return; }
  if (d.rgauto !== undefined) { if (await envoyer({action: 'reglage', cle_reglage: 'seuil_cendrier_auto', valeur: 'oui'})) say('Le seuil du cendrier s’ajustera tout seul'); return; }
  if (d.mail) { if (await envoyer({action: 'reglage', cle_reglage: 'mails', valeur: d.mail})) say(d.mail === 'oui' ? 'Alertes par mail activées' : 'Alertes par mail coupées'); return; }
});

app.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.rgi; if (!k) return;
  const v = Number(String(e.target.value).replace(',', '.').replace(/[^0-9.]/g, ''));
  if (!(v > 0)) { say('Écris un nombre, par exemple 389,50'); return; } rgEnvoyer(k, v); });
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.rgi) e.target.blur(); });

/* ---------- démarrage ---------- */
addEventListener('beforeinstallprompt', e => { e.preventDefault(); st.bip = e; draw(1); });
addEventListener('resize', () => { const t = estTablette(); if (t !== st.wasTab) { st.wasTab = t; draw(); } else fit(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) lire(true); });
setInterval(() => { if (!document.hidden) lire(true); }, 120000);
setInterval(() => { if (!document.hidden && estTablette() && !st.sheet) draw(1); }, 30000);
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  let recharge = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recharge) return; recharge = true; location.reload(); });
}
st.wasTab = estTablette();
draw();
lire(!!D);
})();
