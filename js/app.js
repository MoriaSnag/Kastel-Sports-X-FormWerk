// Formwerk – Oberfläche. Seiten werden als HTML-Text gebaut, Klicks laufen über data-a.
import { EXERCISES } from './exercises.js';
import * as ONB from './onb.js';
import { MUS, MUSF, EQ, CAT, ZONE, RLOAD, RMODE, LVL, eqOf, GOALS, SKILLS, generate, defItem, variantsOf, isUni, musclesOf, inGroup, overlap, loadOf, LOAD, restFor, canDo } from './plans.js';
import * as ST from './stats.js';
import { S, load, save, exportCode, importCode, mergeCode, reset } from './store.js';
import { figure, figInit, guess, moveName, moveOf, lowers, moveByKey, moveKeyOf } from './anim.js';
import { initBody, setLook, TONES, FSTYLES, HCOLS, HAIRS, fatOf, bodyState, setPace, forget, dims, realPose, paintNow, setHeat } from './body.js';
import { mountEditor, fromMove, setBody } from './editor.js';
import * as EAT from './eat.js';
import * as ME from './me.js';
import * as CHECK from './check.js';
import { FIT, rate, adapt, variant, tips, GLOSS, WEEK1, WEEK1_DAYS } from './coach.js';
import { dayKey } from './food.js';
setBody({ dims, realPose, setHeat });

const VERSION = '2.36.0';
const $ = (q) => document.querySelector(q);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const main = $('#main'), sheet = $('#sheet'), tabs = $('#tabs');
let U = { page: 'home', arg: {}, f: { q: '', c: '', m: '', e: '' }, stat: 'load' };
let BY = {};
/** Bibliothek + eigene Übungen. Angepasste Vorlagen (S.mods[id]) überdecken nur die geänderten Felder, das Original bleibt unverändert. */
// Übungsnamen: deutsch (Standard) oder englisch – der jeweils andere Name bleibt als Suchbegriff in `d`.
const named = (e) => S.profile.en || !e.d ? e : { ...e, n: e.d, d: e.n };
/** Aussehen der 3D-Figur aus dem Profil: Statur automatisch aus Größe und Gewicht oder fest gewählt. */
const BUILDS = { auto: ['Automatisch'], s: ['Schlank', -0.6], n: ['Sportlich', 0], k: ['Kräftig', 0.7], xl: ['Sehr kräftig', 1.5] };
// Akzentfarben: [Schlüssel, Name, hell, kräftig, Farbe für die 3D-Figur]
const ACCENTS = [['orange', 'Orange', '#ff8a3d', '#ff5a1f', 0xff7a2f], ['gold', 'Gold', '#f6dc8a', '#d4af37', 0xd4af37], ['eis', 'Eisblau', '#5cc8ff', '#2f8cff', 0x3ca0ff], ['limette', 'Limette', '#d4f55a', '#9bd620', 0xaadc32], ['rot', 'Rot', '#ff6b6b', '#e5283c', 0xf03c46], ['violett', 'Violett', '#b79bff', '#7c5cff', 0x8c6eff]];
const accent = () => ACCENTS.find((x) => x[0] === S.profile.accent) || ACCENTS[0];
function applyAccent() { const k = accent()[0]; if (k === 'orange') delete document.documentElement.dataset.accent; else document.documentElement.dataset.accent = k; try { localStorage.setItem('ks.accent', k); } catch (e) { /* egal */ } }
const accCard = () => `<section class="card"><h3>Akzentfarbe</h3><p class="hint l">Färbt Knöpfe, Ringe, Auswahl und den Zielmuskel der Figur.</p><div class="accs">${ACCENTS.map((x) => `<button data-a="accent" data-k="${x[0]}" class="${x[0] === accent()[0] ? 'on' : ''}" style="--a1:${x[2]};--a2:${x[3]}"><i>${x[0] === accent()[0] ? '✓' : ''}</i>${x[1]}</button>`).join('')}</div></section>`;
const look = () => { const P = S.profile, sex = P.fig === 'f' ? 'f' : 'm', cm = S.nut ? +S.nut.cm : 0, b = BUILDS[P.fbuild]; const style = P.fstyle === 'sport' ? 'sport' : 'studio'; return { style, sex, hair: P.fhair || '', hcol: P.fhcol || 'braun', tone: P.ftone in TONES && !(style === 'sport' && P.ftone === 'studio') ? P.ftone : style === 'studio' ? 'studio' : 'gebraeunt', beard: sex === 'm' && P.fbeard ? 1 : 0, fat: b && b.length > 1 ? b[1] : Math.round(fatOf(+P.kg, cm, sex) * 20) / 20, cm: cm > 0 ? Math.round(cm) : 0, hot: accent()[4], bare: style === 'studio' && P.fbare === '1' ? 1 : 0 }; };
const bodyOf = () => ({ kg: S.profile.kg, ...(S.nut ? { cm: S.nut.cm, age: S.nut.age, sex: S.nut.sex } : {}) });
const all = () => EXERCISES.map((e) => { const b = named(e); return S.mods && S.mods[e.id] ? { ...b, ...S.mods[e.id], mod: 1 } : b; }).concat(S.custom);
const ORIG = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
const reindex = () => { BY = Object.fromEntries(all().map((e) => [e.id, e])); };
const X = (id) => BY[id] || { id, n: 'Gelöschte Übung', m: 'ganz', e: 'none', t: 0, l: 1, c: 'k', p: 'custom', h: '' };

// ---------- Helfer ----------
const pad = (n) => String(n).padStart(2, '0');
const fmt = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };
const dur = (s) => s >= 3600 ? Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min' : Math.max(1, Math.round(s / 60)) + ' min';
const day = (ts) => new Date(ts).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
const isMin = (it) => it.t && X(it.ex).p === 'cardio';
const tgt = (it) => it.t ? (isMin(it) ? Math.round(it.tgt / 60) + ' min' : it.tgt + ' s') : it.tgt + ' Wdh';
const kg = (w) => (Math.round(w * 100) / 100).toString().replace('.', ',');
const line = (it) => `${it.sets} × ${tgt(it)}${it.w ? ' · ' + kg(it.w) + ' kg' : ''}`;
const val = (m) => m.unit === 'kgw' ? kg(m.v) + ' kg' : m.unit === 's' ? fmt(m.v) : m.unit === 'kg' ? kg(Math.round(m.v * 2) / 2) + ' kg' : Math.round(m.v) + ' Wdh';
const plan = (id) => S.plans.find((p) => p.id === id);
const active = () => plan(S.active) || S.plans[0] || null;
// fn = Aktion beim Antippen (z. B. Rückgängig) – dann bleibt die Meldung länger stehen
function toast(t, fn) { const el = $('#toast'); el.textContent = t; el.className = fn ? 'on act' : 'on'; el.onclick = fn ? () => { el.className = ''; el.onclick = null; fn(); } : null; clearTimeout(toast.t); toast.t = setTimeout(() => { el.className = ''; el.onclick = null; }, fn ? 4500 : 2600); }

/** 3D-Figur einer Übung: klein als Standbild, mit cls 'anim' als laufende Bewegung. Solange die Figur lädt, zeigt eine Strichfigur die Bewegung. */
function media(e, cls = '', full = 0) {
  const st = bodyState();
  return `<div class="media fig ${cls}">${st.failed ? '' : `<canvas class="b3" data-ex="${e.id}" ${cls ? 'data-live' : ''}${full ? ' data-full' : ''} width="8" height="8"></canvas>`}${st.ready && !st.failed ? '' : figure(e, !!cls)}</div>`;
}
const chip = (t, c = '') => `<span class="chip ${c}">${esc(t)}</span>`;
/** Feine Muskeln als Text, z. B. „Brust, Trizeps“ (primär). */
const musText = (e, n = 2) => { const l = musclesOf(e).p; return l.length ? l.slice(0, n).map((k) => MUSF[k][0]).join(', ') + (l.length > n ? ' …' : '') : MUS[e.m]; };
/** Muskel-Block im Übungsblatt: primär hervorgehoben, sekundär schlicht. */
const musBlock = (e) => { const { p, s } = musclesOf(e); return `<h3>Muskeln</h3><div class="chips mus">${p.map((k) => chip(MUSF[k][0], 'on')).join('')}${s.map((k) => chip(MUSF[k][0])).join('')}</div><p class="hint" style="text-align:left;margin-top:-4px">Farbig = Hauptarbeit, grau = arbeitet mit.</p>`; };
const tags = (e) => chip(CAT[e.c], 'c-' + e.c) + (e.z && !MUS[e.m].startsWith(ZONE[e.z]) ? chip(ZONE[e.z]) : '') + chip(MUS[e.m]) + chip(EQ[e.e]) + chip(LVL[e.l]) + chip(e.t ? 'auf Zeit' : 'Wiederholungen');

// ---------- Ton ----------
let ac = null;
function beep(freqs, len = 0.13) {
  if (!S.profile.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume();
    freqs.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * (len + 0.05);
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
    });
  } catch (e) { /* kein Ton */ }
}
function say(t) { if (!S.profile.voice || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = 1.05; speechSynthesis.speak(u); } catch (e) { /* keine Sprache */ } }
const buzz = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* kein Vibrieren */ } };
let lock = null;
async function wake(on) { try { if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } else if (!on && lock) { lock.release(); lock = null; } } catch (e) { /* nicht verfügbar */ } }

// ---------- Navigation ----------
const TABS = [['home', 'Heute', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/></svg>'], ['plans', 'Training', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/></svg>'], ['food', 'Essen', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7.5c-2-1.6-6-.8-6 4 0 4 2.6 8 4.6 8 .7 0 1-.4 1.4-.4s.7.4 1.4.4c2 0 4.6-4 4.6-8 0-4.8-4-5.6-6-4z"/><path d="M12 7.5c0-2 1-3.2 2.8-3.7"/></svg>'], ['stats', 'Fortschritt', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/></svg>'], ['profile', 'Profil', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c1-3.6 4-5.3 7.5-5.3s6.500 1.700 7.500 5.300"/></svg>']];
const easy = () => !!S.profile.easy;
const q = (k) => `<button class="q" data-a="gl" data-k="${k}" aria-label="Erklärung: ${GLOSS[k][0]}">?</button>`;
/** v2.14: Erklär-Zeilen („Was heißt …?“) und die geführte erste Woche nur, wenn im Profil eingeschaltet (S.profile.help) – die Begriffe bleiben unter Profil → Begriffe. */
const help = () => !!S.profile.help;
const glrow = (ks) => !help() ? '' : `<div class="gls"><small>Was heißt …?</small>${ks.map((k) => `<button class="chip" data-a="gl" data-k="${k}">${GLOSS[k][0].replace(/ \(.*/, '')}</button>`).join('')}</div>`;
const growCard = () => easy() && S.log.length >= (S.profile.easyAsk || 12) ? `<section class="card grow"><small class="vt">${S.log.length} Trainings geschafft 💪</small><h3>Bereit für mehr?</h3><p class="hint l">Du bist kein Anfänger mehr. Schalte Tempo, Supersätze, Zirkel, Erholungswoche und Herausforderungen frei.</p><button class="btn" data-a="easyoff">Alle Funktionen einschalten</button><button class="btn ghost" data-a="easylater">Später</button></section>` : '';
// ---------- Geführte erste Woche ----------
const day0 = () => new Date().setHours(0, 0, 0, 0);
const guide = () => { const g = S.profile.guide; return g && !g.end ? g : null; };
function gmark(k) { const g = guide(); if (g && !g.done[k]) { g.done[k] = 1; save(); } }
function gDone(k, g) {
  const k0 = dayKey(g.t0), tr = S.log.filter((s) => s.date >= g.t0).length, hs = Object.entries(S.health || {}).filter(([d]) => d >= k0).map((x) => x[1]), fs = Object.entries(S.food || {}).filter(([d]) => d >= k0).map((x) => x[1].length);
  return !!({ plan: S.plans.length, nut: EAT.nutSet(), t1: tr >= 1, t2: tr >= 2, t3: tr >= 3, water: hs.some((h) => h.w >= 2000), sleep: hs.some((h) => h.sl > 0), food1: fs.some((n) => n >= 1), food3: fs.some((n) => n >= 3), weight: (S.weights || []).some((w) => w.d >= g.t0) }[k] || g.done[k]);
}
function guideCard() {
  const g = guide(); if (!g) return '';
  const day = Math.floor((day0() - g.t0) / 864e5) + 1, st = WEEK1.map((t) => [...t, gDone(t[1], g)]), n = st.filter((t) => t[4]).length, over = day > 7;
  if (n > (g.n || 0)) { const first = g.n == null; g.n = n; save(); if (!first) setTimeout(() => { toast(n === st.length ? 'Alle Aufgaben der ersten Woche geschafft 🎉' : 'Aufgabe erledigt ✓'); beep([660, 880]); }, 300); }
  const row = (t) => `<button class="gtk ${t[4] ? 'got' : ''}" data-a="gdo" data-k="${t[1]}"><i>${t[4] ? '✓' : ''}</i><span>${t[2]}<small>${t[3]}</small></span><em>›</em></button>`;
  const now = st.filter((t) => t[0] === day), old = st.filter((t) => t[0] < Math.min(day, 8) && !t[4]);
  return `<section class="card gd1"><small class="vt">Deine erste Woche · ${over ? 'geschafft' : `Tag ${day} von 7`}<button class="lnk in" data-a="gend">ausblenden</button></small>
    <h3>${over ? (n === st.length ? 'Alles erledigt 🎉' : 'Die Woche ist um – stark, dass du drangeblieben bist') : WEEK1_DAYS[day]}</h3><div class="pbar2"><i style="width:${Math.round(n / st.length * 100)}%"></i></div><p class="hint l">${n} von ${st.length} Aufgaben erledigt</p>
    ${now.map(row).join('')}${old.length ? `<small class="vt">Noch offen</small>${old.slice(0, over ? 16 : 3).map(row).join('')}` : ''}
    ${over ? `<button class="btn" data-a="gend">Erste Woche abschließen</button>` : ''}</section>`;
}
const ROOT = { setup: 'profile', check: 'profile', gloss: 'profile', me: 'profile', blood: 'profile',  home: 'home', plans: 'plans', plan: 'plans', wizard: 'plans', lib: 'plans', skills: 'plans', stats: 'stats', session: 'stats', past: 'stats', profile: 'profile', food: 'food', nutset: 'food', mealplan: 'food', shop: 'food', week: 'stats' };
// Seitenwechsel: zwischen Reitern gleitet die Seite in Richtung des Reiters, sonst blendet sie ein
function slide(c) { main.classList.remove('sw', 'sl', 'sr'); void main.offsetWidth; main.classList.add(c); }
function go(page, arg = {}) { if (page === 'week') gmark('week'); const ix = (p) => TABS.findIndex((t) => t[0] === ROOT[p]), a = ix(U.page), b = ix(page); U.page = page; U.arg = arg; closeSheet(); render(); main.scrollTop = 0; slide(a < 0 || b < 0 || a === b ? 'sw' : b > a ? 'sl' : 'sr'); }
function render() {
  setLook(look());
  const full = ['workout', 'wover', 'finish'].includes(U.page);
  tabs.style.display = full || U.page === 'onb' || U.page === 'check' ? 'none' : '';
  const root = ROOT[U.page];
  tabs.innerHTML = TABS.map(([p, n, i]) => `<button data-a="tab" data-p="${p}" class="${root === p ? 'on' : ''}"><i>${i}</i>${n}</button>`).join('');
  // Gleiche Seite neu aufgebaut (z. B. nach ＋/−): ohne Einblende-Animation, sonst blitzt der dunkle Hintergrund kurz durch.
  const same = render.last === U.page; render.last = U.page;
  main.className = 'pg-' + U.page + (same ? ' still' : '');
  main.innerHTML = PAGES[U.page]();
  tick(); paintNow();
  wake(full); EAT.animate();
}
const head = (t, back, right = '') => `<header class="hd">${back ? `<button class="ic" data-a="go" data-p="${back}">‹</button>` : ''}<h1>${esc(t)}</h1>${right}</header>`;

const PAGES = {};
const sv = (d) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  play: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  flame: sv('<path d="M12 3c1 3.2 5 5.4 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8.3 1.6 1 2.6 2 3C11 9 11.3 5.6 12 3z"/>'),
  left: sv('<path d="M15 5l-7 7 7 7"/>'), right: sv('<path d="M9 5l7 7-7 7"/>'), down: sv('<path d="M6 9l6 6 6-6"/>'),
  grid: sv('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
  drop: sv('<path d="M12 3.5s6 6.4 6 10.6a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5z"/>'),
  scale: sv('<rect x="3.5" y="4" width="17" height="16" rx="4"/><path d="M8.5 9.5a5 5 0 0 1 7 0L13 12"/>'),
  moon: sv('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>'),
};
// Umschalter im Bereich Training
const tseg = (on) => `<div class="seg">${[['plans', 'Pläne'], ['lib', 'Übungen'], ['skills', 'Skill-Pfade']].map(([p, n]) => `<button ${p === on ? 'class="on"' : `data-a="go" data-p="${p}"`}>${n}</button>`).join('')}</div>`;
const hello = (st = 0) => `<header class="hd hi"><div><small>${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>${S.profile.name ? 'Hallo ' + esc(S.profile.name) : 'Heute'}</h1></div>${st > 1 ? `<span class="streak">${IC.flame}${st} Wochen</span>` : ''}</header>`;
/** Geschätzte Dauer eines Trainingstags in Minuten (Arbeit + Pausen + Aufwärmen). */
const estMin = (d) => Math.max(5, Math.round(d.items.reduce((a, it) => a + it.sets * ((it.t ? it.tgt : it.tgt * 3.5) + (it.rest || 90)), 0) / 60 / 5) * 5 + (S.profile.warm === 0 ? 0 : 5));

// ---------- Heute ----------
const homeOld = () => {
  const p = active();
  if (!p) return hello() + guideCard() + `
    <section class="hero"><div class="logo">K</div><h2>Training, Ernährung, Gesundheit.</h2>
    <p>Wähle ein Trainingsziel, bekomme einen passenden Plan und behalte Kalorien, Eiweiß, Wasser und Schlaf im Blick.</p>
    <button class="btn big" data-a="wiz">Trainingsziel wählen</button>
    <button class="btn ghost" data-a="go" data-p="lib">Übungen ansehen</button></section>` + EAT.homeCard(0, 0) + EAT.healthCard();
  const d = p.days[p.next % p.days.length], w0 = ST.weekStart(Date.now()), wk = S.log.filter((s) => s.date >= w0);
  const td = (new Date().getDay() + 6) % 7, goal = Math.min(7, p.days.length), st = ST.streak(S.log, Date.now()), pc = Math.min(1, wk.length / goal);
  const nsets = d.items.reduce((a, it) => a + it.sets, 0), first = d.items[0] ? X(d.items[0].ex) : null;
  const chl = chals().filter((c) => c.e > Date.now()).map((c, i) => `<section class="card chs" data-a="go" data-p="stats"><small class="vt">Wochen-Herausforderung</small>${chalCard(c, i, 1)}</section>`).join('');
  const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], mon = new Date(w0);
  const wstrip = days.map((n, i) => { const dt = new Date(mon.getTime() + i * 864e5); return `<i class="${wk.some((s) => (new Date(s.date).getDay() + 6) % 7 === i) ? 'on' : ''}${i === td ? ' td' : ''}"><small>${n}</small>${dt.getDate()}</i>`; }).join('');
  return hello(st) + (S.cur ? `<button class="banner" data-a="resume">${IC.play} Laufendes Training fortsetzen<small>${esc(S.cur.name)}</small></button>` : '') + `
    <section class="today">${first ? `<div class="tfig">${media(first)}</div>` : ''}
      <small class="lbl">Heute dran</small><h2>${esc(d.name)}</h2><p class="sub">${esc(p.name)}</p>
      <div class="kpi"><div><b>${d.items.length}</b>Übungen</div><div><b>${estMin(d)}</b>Minuten</div><div><b>${nsets}</b>Sätze</div></div>
      <div class="wstrip">${wstrip}</div>
      <p class="wkn">${wk.length >= goal ? 'Wochenziel erreicht' : `${wk.length} von ${goal} Trainings diese Woche`}${st > 1 ? '' : st === 1 ? ' · Serie gestartet' : ''}</p>
      <button class="btn big" data-a="start" ${d.items.length ? '' : 'disabled'}>${IC.play} Training starten</button>
      ${p.days.length > 1 ? `<div class="daysel">${p.days.map((x, i) => `<button data-a="pickday" data-i="${i}" class="${i === p.next % p.days.length ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>` : ''}
      <details class="dlist"${U.dl ? ' open' : ''}><summary data-a="dlt">${d.items.length} Übungen ansehen<i>›</i></summary>
      <ol class="prev">${d.items.map((it) => `<li data-a="ex" data-id="${it.ex}">${media(X(it.ex))}<span><b>${esc(X(it.ex).n)}</b><small>${line(it)}</small></span></li>`).join('')}</ol>
      ${d.circ ? '<p class="hint circ">Zirkel – reihum, je ein Satz pro Runde</p>' : ''}
      ${easy() && !deload() ? '' : `<label class="fld chk"><input type="checkbox" ${deload() ? 'checked' : ''} data-c="del"> Erholungswoche ${q('deload')}<small class="dl">${deload() ? 'aktiv bis Sonntag: weniger Sätze, 10 % leichter' : st >= 5 ? `Tipp: nach ${st} Wochen am Stück tut eine leichtere Woche gut` : 'weniger Sätze, 10 % leichter'}</small></label>`}
      <label class="fld chk warm"><input type="checkbox" ${S.profile.warm === 0 ? '' : 'checked'} data-c="pset" data-k="warm"> Mit Aufwärmen starten <small>${warmup(d).map((w) => X(w.ex).n).join(' · ')}</small></label>
      <button class="btn ghost" data-a="go" data-p="plan" data-id="${p.id}" data-day="${p.next % p.days.length}">Plan anpassen</button></details>
    </section>` + EAT.homeCard(wk.length, goal) + guideCard() + growCard() + chl + EAT.weekTeaser();
};
/** v2.14 Startseite „Heute“ als Dashboard im Stil von Kastel Sports: Trainingsziel + Ernährungsringe, darunter das heutige Workout.
 *  Die bisherige Startseite bleibt über S.profile.hold (Einstellungen → „Bisherige Startseite“). */
PAGES.home = () => {
  if (S.profile.hold) return homeOld();
  const p = active(), w0 = ST.weekStart(Date.now()), wk = S.log.filter((s) => s.date >= w0), st = ST.streak(S.log, Date.now());
  const today = S.log.some((s) => new Date(s.date).toDateString() === new Date().toDateString()), goal = p ? Math.min(7, p.days.length) : 0;
  const top = hello(st) + (S.cur ? `<button class="banner" data-a="resume">${IC.play} Laufendes Training fortsetzen<small>${esc(S.cur.name)}</small></button>` : '') + EAT.dashCard({ today, weekDone: wk.length, weekGoal: goal, plan: !!p });
  const extra = (help() ? guideCard() + growCard() : '') + chals().filter((c) => c.e > Date.now()).map((c, i) => `<section class="card chs" data-a="go" data-p="stats"><small class="vt">Wochen-Herausforderung</small>${chalCard(c, i, 1)}</section>`).join('') + EAT.weekTeaser();
  if (!p) return top + `<section class="card tnext"><small class="lbl">Dein Training</small><h2>Noch kein Plan</h2><p class="wmeta">Wähle ein Ziel und bekomme einen passenden Trainingsplan.</p>
    <button class="btn big" data-a="wiz">Trainingsziel wählen</button><div class="lnks"><button data-a="go" data-p="lib">Übungen ansehen</button></div></section>` + extra;
  const di = p.next % p.days.length, d = p.days[di], n = d.items.length;
  return top + `<section class="card tnext"><small class="lbl">Heute · ${esc(p.name)}</small><h2>${esc(d.name)}</h2><p class="wmeta">${n} ${n === 1 ? 'Übung' : 'Übungen'} · ca. ${estMin(d)} min · ${d.items.reduce((a, it) => a + it.sets, 0)} Sätze</p>
      <div class="fstrip">${d.items.slice(0, 5).map((it) => `<button data-a="ex" data-id="${it.ex}" aria-label="${esc(X(it.ex).n)}">${media(X(it.ex))}</button>`).join('')}${n > 5 ? `<button data-a="dlt" class="more">+${n - 5}</button>` : ''}</div>
      <button class="btn big" data-a="start" ${n ? '' : 'disabled'}>${IC.play} ${today ? 'Noch ein Training starten' : 'Training starten'}</button>
      ${p.days.length > 1 ? `<div class="daysel">${p.days.map((x, i) => `<button data-a="pickday" data-i="${i}" class="${i === di ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>` : ''}
      <div class="lnks"><button data-a="dlt">${U.dl ? 'Übungen ausblenden' : 'Übungen ansehen'}</button><button data-a="go" data-p="plan" data-id="${p.id}" data-day="${di}">Anpassen</button></div>
      ${U.dl ? `<ol class="prev">${d.items.map((it) => `<li data-a="ex" data-id="${it.ex}">${media(X(it.ex))}<span><b>${esc(X(it.ex).n)}</b><small>${line(it)}</small></span></li>`).join('')}</ol>
      ${d.circ ? '<p class="hint circ">Zirkel – reihum, je ein Satz pro Runde</p>' : ''}
      ${easy() && !deload() ? '' : `<label class="fld chk"><input type="checkbox" ${deload() ? 'checked' : ''} data-c="del"> Erholungswoche<small class="dl">${deload() ? 'aktiv bis Sonntag: weniger Sätze, 10 % leichter' : 'weniger Sätze, 10 % leichter'}</small></label>`}
      <label class="fld chk warm"><input type="checkbox" ${S.profile.warm === 0 ? '' : 'checked'} data-c="pset" data-k="warm"> Mit Aufwärmen starten <small>${warmup(d).map((w) => X(w.ex).n).join(' · ')}</small></label>` : ''}
    </section>` + extra;
};
/** Muskel-Karte: der 3D-Körper von vorn und hinten, eingefärbt nach den Sätzen je Muskel. */
/** Profil: Aussehen der Figur mit Vorschau. */
function figCard() {
  const P = S.profile, sx = P.fig === 'f' ? 'f' : 'm', hs = HAIRS[sx], L = look();
  const sel = (k, cur, o) => `<select data-c="figp" data-k="${k}">${Object.entries(o).map(([v, t]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  U.fig = { id: '_fig', mv: 'stand', m: 'ganz', map: {} };
  return `<section class="card"><h3>Deine Figur</h3><p class="hint">So siehst du dich in allen Übungen. Statur „Automatisch“ richtet sich grob nach Größe und Gewicht aus „Über mich“ – eine Annäherung, kein Abbild.</p>
  <div class="figrow"><div class="media fig mapc"><canvas class="b3" data-ex="_fig" data-live data-tall="1" data-zoom="0.57" width="8" height="8"></canvas></div><div class="figopt">
  <label class="fld">Figur<select data-c="fig"><option value="m" ${sx === 'f' ? '' : 'selected'}>Mann</option><option value="f" ${sx === 'f' ? 'selected' : ''}>Frau</option></select></label>
  <label class="fld">Stil${sel('fstyle', L.style, FSTYLES)}</label>
  ${L.style === 'studio' ? `<label class="fld">Kleidung${sel('fbare', P.fbare === '1' ? '1' : '0', { 0: 'Sportkleidung', 1: 'Bisherige Figur (ohne)' })}</label>` : ''}
  <label class="fld">Statur${sel('fbuild', P.fbuild || 'auto', Object.fromEntries(Object.entries(BUILDS).map(([k, v]) => [k, v[0]])))}</label>
  <label class="fld">Frisur${sel('fhair', L.hair in hs ? L.hair : Object.keys(hs)[0], hs)}</label>
  ${L.style === 'sport' ? `<label class="fld">Haarfarbe${sel('fhcol', L.hcol, Object.fromEntries(Object.entries(HCOLS).map(([k, v]) => [k, v[1]])))}</label>` : ''}
  ${sx === 'm' ? `<label class="fld chk"><input type="checkbox" ${P.fbeard ? 'checked' : ''} data-c="figp" data-k="fbeard"> Bart</label>` : ''}</div></div>
  <div class="fld">Hautton<div class="skins">${Object.entries(TONES).filter(([k]) => L.style === 'studio' || k !== 'studio').map(([k, [c, t]]) => `<button class="skin ${k === L.tone ? 'on' : ''}" data-a="ftone" data-v="${k}" style="background:${c}" title="${t}" aria-label="${t}"></button>`).join('')}</div><small class="hint l">${esc(TONES[L.tone][1])}${L.style === 'studio' ? ' · die trainierten Muskeln leuchten in der Akzentfarbe' : ''}</small></div></section>`;
}
function muscleMap(since, title, seg = '') {
  const r = ST.muscles(S.log, since, BY), mx = Math.max(0, ...Object.values(r)); if (!mx && !seg) return '';
  U.map = { id: '_map', mv: 'stand', m: 'ganz', map: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, 0.3 + 0.7 * v / mx])) };
  const cv = (turn) => `<div class="media fig mapc"><canvas class="b3" data-ex="_map" data-live data-still="1" data-tall="1" data-turn="${turn}" data-zoom="0.46" width="8" height="8"></canvas></div>`;
  const list = Object.entries(r).sort((a, b) => b[1] - a[1]), none = Object.keys(MUS).filter((k) => k !== 'ganz' && !r[k]).map((k) => MUS[k]);
  return `<section class="card"><h3>${title}</h3>${seg}${mx ? `<div class="mmap">${cv(60)}${cv(240)}<ul>${list.slice(0, 7).map(([k, v]) => `<li><span>${MUS[k]}</span><b>${String(v).replace('.', ',')}</b><i style="width:${v / mx * 100}%"></i></li>`).join('')}</ul></div>
    <p class="hint">Sätze je Muskel (Helfermuskeln anteilig)${none.length ? ' · Noch offen: ' + none.slice(0, 5).join(', ') : ''}</p>` : '<p class="hint">In diesem Zeitraum noch nichts trainiert.</p>'}</section>`;
}

// ---------- Ziel-Auswahl ----------
PAGES.wizard = () => {
  const w = S.wiz, G = GOALS.find((g) => g.id === w.goal), F = G && G.focus.find((f) => f.id === w.focus), rec = !G || G.id !== 'recovery';
  const crumbs = `<div class="crumbs"><button data-a="wstep" data-s="0" class="${w.step === 0 ? 'on' : ''}">${G ? G.icon + ' ' + G.n : '1 Ziel'}</button><button data-a="wstep" data-s="1" ${G ? '' : 'disabled'} class="${w.step === 1 ? 'on' : ''}">${F ? esc(F.n.replace('Skill: ', '')) : '2 Schwerpunkt'}</button>${rec ? `<button data-a="wstep" data-s="4" ${F ? '' : 'disabled'} class="${w.step === 4 ? 'on' : ''}">${w.rz ? '🌿 ' + ZONE[w.rz] : '3 Recovery'}</button>` : ''}<button data-a="wstep" data-s="2" ${F ? '' : 'disabled'} class="${w.step === 2 ? 'on' : ''}">${rec ? 4 : 3} Rahmen</button><button data-a="wstep" data-s="3" ${F ? '' : 'disabled'} class="${w.step === 3 ? 'on' : ''}">${rec ? 5 : 4} Plan</button></div>`;
  let b = '';
  if (w.step === 0) b = `<p class="lead">Was willst du erreichen?</p>` + GOALS.map((g) => `<button class="opt ${g.star ? 'star' : ''}" data-a="wgoal" data-id="${g.id}"><i>${g.icon}</i><span><b>${g.n}${g.star ? ' <em>Schwerpunkt</em>' : ''}</b><small>${g.d}</small></span></button>`).join('');
  else if (w.step === 1) b = `<p class="lead">${G.n}: Worauf liegt der Schwerpunkt?</p>` + G.focus.map((f) => `<button class="opt" data-a="wfocus" data-id="${f.id}"><span><b>${f.n}</b><small>${f.d}</small></span></button>`).join('');
  else if (w.step === 4) {
    // Recovery für einen Bereich zum normalen Ziel dazunehmen (aus Kastel Sports v0.21)
    const sg = (k, list) => `<div class="seg">${list.map(([v, n]) => `<button data-a="wrec" data-k="${k}" data-v="${v}" class="${w[k] === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    b = `<p class="lead">Recovery für einen Bereich?</p><p class="hint l">Zum Beispiel nach einer Verletzung oder bei Beschwerden: Der Bereich bekommt Physio-Übungen, alles andere trainierst du nach deinem Ziel weiter.</p>
    <div class="chips"><button class="chip tg ${w.rz ? '' : 'on'}" data-a="wrec" data-k="rz" data-v="">Nein</button>${Object.entries(ZONE).map(([k, n]) => `<button class="chip tg ${w.rz === k ? 'on' : ''}" data-a="wrec" data-k="rz" data-v="${k}">${n}</button>`).join('')}</div>`;
    if (w.rz) {
      b += `<p class="lead">Wie einbauen?</p>${sg('rmode', Object.entries(RMODE).map(([k, v]) => [k, v[0]]))}<p class="hint l">${RMODE[w.rmode][1]}</p>`;
      if (w.rmode === 'tage') b += `<p class="lead">Reha-Tage pro Woche <small>von ${w.days} Trainingstagen</small></p>${sg('rdays', [1, 2, 3].filter((n) => n < w.days).map((n) => [n, n]))}`;
      if (w.rmode !== 'nur') b += `<p class="lead">${ZONE[w.rz]} im übrigen Training</p>${sg('rload', Object.entries(RLOAD).map(([k, v]) => [k, v[0]]))}<p class="hint l">${RLOAD[w.rload][1]}</p>`;
    }
    b += `<button class="btn big" data-a="wstep" data-s="${w.pre ? 3 : 2}">Weiter</button>`;
  }
  else if (w.step === 2) b = `
    ${w.pre ? `<p class="hint l">Aus deinem Profil übernommen – ändere hier nur, was für diesen Plan anders sein soll.</p>` : ''}
    <p class="lead">Dein Stand</p><div class="seg">${[1, 2, 3].map((l) => `<button data-a="wset" data-k="lvl" data-v="${l}" class="${w.lvl === l ? 'on' : ''}">${LVL[l]}</button>`).join('')}</div>
    <button class="lnk fitl" data-a="fit">${S.profile.fit ? 'Einstufung wiederholen' : 'Unsicher? Kurzer Test in 30 Sekunden'}</button>
    <p class="lead">Trainingstage pro Woche</p><div class="seg">${[2, 3, 4, 5, 6].map((l) => `<button data-a="wset" data-k="days" data-v="${l}" class="${w.days === l ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${ONB.eqPick(w.set, w.extra, 'weq', 'wtog')}
    <button class="btn big" data-a="wstep" data-s="3">Plan vorschlagen</button>`;
  else {
    const p = generate({ ...w, done: S.skills }, all()); U.draft = p; const fitN = S.profile.fit ? adapt(p, S.profile.fit, BY) : 0;
    b = `<section class="card"><small>Vorschlag</small><h2>${esc(p.name)}</h2><p class="hint">${p.info}${fitN ? ' · an deine Einstufung angepasst' : ''}</p>
      ${p.days.map((d) => `<h3 class="${d.reha ? 'rehah' : ''}">${d.reha ? '🌿 ' : ''}${esc(d.name)}</h3><ol class="prev">${d.items.map((it) => `<li data-a="ex" data-id="${it.ex}">${media(X(it.ex))}<span><b>${esc(X(it.ex).n)}${it.reha && !d.reha ? ' <em class="rtg">Reha</em>' : ''}</b><small>${line(it)}${it.statt ? ` · <i class="statt">statt ${esc(X(it.statt).n)}</i>` : ''}${it.lt ? ' · leichter' : ''}</small></span></li>`).join('')}</ol>`).join('')}
      </section>${w.pre ? `<button class="btn ghost" data-a="wstep" data-s="2">Level, Tage oder Geräte ändern</button>` : ''}<button class="btn big" data-a="wtake">Plan übernehmen</button><p class="hint">Danach kannst du jede Übung, Sätze, Wiederholungen, Zeiten und Gewichte frei anpassen.</p>`;
  }
  return head('Neuer Plan', 'plans') + crumbs + b;
};

// ---------- Pläne ----------
PAGES.plans = () => head('Training') + tseg('plans') + (S.plans.length ? S.plans.map((p) => `<button class="opt ${p.id === S.active ? 'on' : ''}" data-a="go" data-p="plan" data-id="${p.id}"><span><b>${esc(p.name)}${p.id === S.active ? ' <em>aktiv</em>' : ''}</b><small>${esc(p.info || '')} · ${p.days.length} ${p.days.length === 1 ? 'Tag' : 'Tage'}</small></span><i>›</i></button>`).join('') : `<p class="empty">Noch kein Plan. Lass dir einen vorschlagen oder bau dir einen eigenen.</p>`) + `
  <button class="btn big" data-a="wiz">＋ Plan vorschlagen lassen</button><button class="btn ghost" data-a="newplan">＋ Leerer Plan</button>
  <section class="card"><h3>Plan von Freunden</h3><p class="hint">Füge einen geteilten Plan-Code ein. Eigene Übungen daraus kommen mit.</p><textarea id="pcode" placeholder="FWP. …"></textarea><button class="btn ghost" data-a="pload">Plan-Code laden</button></section>`;

PAGES.plan = () => {
  const p = plan(U.arg.id); if (!p) return PAGES.plans();
  const di = Math.min(U.arg.day || 0, p.days.length - 1), d = p.days[di];
  const num = (k, i, v, step = 1) => `<input type="number" inputmode="decimal" step="${step}" min="0" value="${v}" data-c="item" data-k="${k}" data-i="${i}">`;
  return head('Plan anpassen', 'plans') + `
    <input class="title" value="${esc(p.name)}" data-c="pname" placeholder="Name des Plans">
    <div class="daysel">${p.days.map((x, i) => `<button data-a="eday" data-i="${i}" class="${i === di ? 'on' : ''}">${esc(x.name)}</button>`).join('')}<button data-a="addday">＋ Tag</button></div>
    ${d ? `<div class="row"><input class="sub" value="${esc(d.name)}" data-c="dname" placeholder="Name des Tages"><button class="ic danger" data-a="delday" title="Tag löschen">🗑</button></div>
    ${glrow(easy() ? ['satz', 'wdh', 'pause', 'steigerung', 'ruhetag'] : ['satz', 'wdh', 'pause', 'tempo', 'supersatz', 'zirkel'])}
    ${easy() && !d.circ ? '' : `<label class="fld chk"><input type="checkbox" ${d.circ ? 'checked' : ''} data-c="dcirc"> Ganzer Tag als Zirkel (bisherige Einstellung: alle Übungen reihum)</label>`}
    ${!d.circ && (!easy() || d.items.some((x) => x.ss)) && d.items.length > 1 ? '<p class="hint l">Mit ⛓ zwischen zwei Übungen fasst du sie in eine Klammer: 2 Übungen = Supersatz, ab 3 = Zirkel. Die übrigen Übungen machst du wie gewohnt Satz für Satz.</p>' : ''}
    ${planItems(d, num)}
    <button class="btn ghost" data-a="addex">＋ Übung hinzufügen</button>
    <button class="btn ghost" data-a="prest">⏱ Pausen nach Belastung neu setzen</button><p class="hint">Schwer 3:00 · normal 1:30 · leicht 0:45 – Grundlage sind Schwierigkeit der Übung, deine Stufe und das Ziel des Plans.</p>` : ''}
    <div class="sp"></div>
    ${p.id === S.active ? '' : `<button class="btn" data-a="setactive">Als aktiven Plan setzen</button>`}
    <button class="btn ghost" data-a="pshare">Plan teilen (Code kopieren)</button>
    <button class="btn ghost danger" data-a="delplan">Plan löschen</button>`;
};

// Plan-Tag: Übungen, verbundene in einer Klammer (.grp); zwischen zwei Übungen der Knopf ⛓ zum Verbinden/Lösen
function planItem(d, it, i, num) { const e = X(it.ex); return `<div class="item">
      <div class="ih" >${media(e)}<b data-a="ex" data-id="${e.id}">${esc(e.n)}</b>${variantsOf(e.id).length ? `<button class="ic" data-a="vars" data-i="${i}" title="Variante wählen">⇄</button>` : ''}<button class="ic" data-a="mv" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'}>↑</button><button class="ic" data-a="mv" data-i="${i}" data-d="1" ${i < d.items.length - 1 ? '' : 'disabled'}>↓</button><button class="ic danger" data-a="rm" data-i="${i}">✕</button></div>
      <div class="ir"><label>Sätze${num('sets', i, it.sets)}</label>
      <label><button class="mode" data-a="mode" data-i="${i}">${it.t ? (isMin(it) ? 'Minuten' : 'Sekunden') : 'Wdh'} ⇄</button>${num('tgt', i, isMin(it) ? Math.round(it.tgt / 60) : it.tgt)}</label>
      <label>kg${num('w', i, it.w, 0.5)}</label><label>Pause s${num('rest', i, it.rest, 5)}</label></div>${it.t ? `<label class="tpo">Timer<select data-c="pman" data-i="${i}"><option value="">an – läuft im Training mit</option><option value="1" ${it.man ? 'selected' : ''}>aus – ${isMin(it) ? 'Minuten' : 'Sekunden'} selbst eintragen</option></select></label>` : `<label class="tpo">Takt<select data-c="tempo" data-i="${i}">${tempoOpts(it.tempo, 'aus – selbst zählen')}</select></label>`}</div>`; }
function planItems(d, num) {
  const its = d.items, link = (i) => d.circ || i >= its.length - 1 || (easy() && !its[i].ss) ? '' : `<button class="glink ${its[i].ss ? 'on' : ''}" data-a="ss" data-i="${i}">${its[i].ss ? '⛓ verbunden – Klammer hier lösen' : '⛓ mit der nächsten Übung verbinden'}</button>`;
  let h = '', L = 0;
  for (let i = 0; i < its.length;) {
    const [a, b] = d.circ ? [i, i] : grp(its, i), n = b - a + 1;
    if (n > 1) {
      const R = Math.max(...its.slice(a, b + 1).map((x) => x.sets)), r = its[b].rest || 0, ch = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[L++ % 26];
      h += `<div class="grp"><p class="gh"><b>⛓ ${grpName(n)} ${ch}</b> · ${n} Übungen · ${R} ${R === 1 ? 'Runde' : 'Runden'}<small>${n === 2 ? 'Im Wechsel ohne Pause' : 'Reihum je ein Satz ohne Pause'}, danach ${r ? fmt(r) + ' Pause' : 'keine Pause'} (Pause der letzten Übung)</small></p>`;
      for (let k = a; k <= b; k++) h += planItem(d, its[k], k, num) + (k < b ? link(k) : '');
      h += '</div>' + link(b);
    } else h += planItem(d, its[i], i, num) + link(i);
    i = b + 1;
  }
  return h;
}

// ---------- Übungen ----------
// Suche: englischer Name und deutscher Name (e.d), ohne Groß-/Kleinschreibung, Umlaute, Bindestriche und Leerzeichen
const fold = (t) => String(t || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9]/g, '');
const libList = () => {
  const f = U.f, q = fold(f.q);
  const l = all().filter((e) => (!f.c || e.c === f.c) && (!f.m || inGroup(e, f.m)) && (!f.e || e.e === f.e) && (!q || fold(e.n + ' ' + (e.d || '')).includes(q)));
  return `<p class="hint">${l.length} Übungen</p>` + l.map((e) => `<button class="ex" data-a="ex" data-id="${e.id}">${media(e)}<span><b>${esc(e.n)}</b><small>${esc(musText(e))} · ${EQ[e.e]} · ${LVL[e.l]}${e.mod ? ' · angepasst' : e.own ? ' · eigene' : ''}</small></span><i>${e.t ? '⏱' : ''}</i></button>`).join('');
};
PAGES.lib = () => {
  const f = U.f, pk = U.arg.pick, sel = (k, o, all) => `<select data-c="filter" data-k="${k}"><option value="">${all}</option>${Object.entries(o).map(([v, n]) => `<option value="${v}" ${f[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  return head(pk ? 'Übung wählen' : 'Übungen', pk ? (pk.past ? 'past' : pk.back || 'plan') : '', pk ? '' : `<button class="ic" data-a="newex">＋</button>`) + `
    ${pk ? '' : tseg('lib')}
    <input class="search" type="search" placeholder="Suchen …" value="${esc(f.q)}" data-c="q" autocapitalize="off">
    <div class="chips">${[['', 'Alle'], ...Object.entries(CAT)].map(([v, n]) => `<button class="chip ${f.c === v ? 'on' : ''}" data-a="fcat" data-v="${v}">${n}</button>`).join('')}</div>
    <div class="row">${sel('m', MUS, 'Alle Muskeln')}${sel('e', EQ, 'Alle Geräte')}</div>
    <div id="liblist">${libList()}</div>`;
};
PAGES.skills = () => head('Skill-Pfade') + tseg('skills') + `
  <p class="hint">Stufe für Stufe zum Ziel. Hake ab, was du sauber kannst – neue Calisthenics-Pläne setzen dann an der richtigen Stelle an.</p>` +
  Object.entries(SKILLS).map(([k, s]) => { const n = s.chain.filter((id) => S.skills[id]).length; return `<section class="card"><h2>${s.n}</h2><div class="bar"><i style="width:${n / s.chain.length * 100}%"></i></div>
    ${s.chain.map((id, i) => `<div class="step ${S.skills[id] ? 'done' : ''}"><button class="tick" data-a="skill" data-id="${id}">${S.skills[id] ? '✓' : i + 1}</button><span data-a="ex" data-id="${id}"><b>${esc(X(id).n)}</b><small>${LVL[X(id).l]}${X(id).t ? ' · auf Zeit' : ''}</small></span></div>`).join('')}</section>`; }).join('');

// ---------- Fortschritt ----------
function bars(vals, labels) {
  const mx = Math.max(1, ...vals);
  return `<div class="bars">${vals.map((v, i) => `<div><span>${v || ''}</span><i style="height:${Math.round(v / mx * 100)}%"></i><small>${labels[i]}</small></div>`).join('')}</div>`;
}
function chart(pts, label) {
  if (pts.length < 2) return `<p class="hint">Nach der zweiten Einheit siehst du hier deine Kurve.</p>`;
  const W = 320, H = 130, v = pts.map((p) => p.v), lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
  const xy = pts.map((p, i) => [12 + i * (W - 24) / (pts.length - 1), H - 18 - (p.v - lo) / sp * (H - 40)]);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}"><polyline points="${xy.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')}"/>${xy.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === xy.length - 1 ? 5 : 3}"/>`).join('')}<text x="12" y="${H - 2}">${day(pts[0].d)}</text><text x="${W - 12}" y="${H - 2}" text-anchor="end">${day(pts[pts.length - 1].d)}</text><text x="${W - 12}" y="12" text-anchor="end">${label || 'Bestwert ' + val({ v: hi, unit: pts[0].unit })}</text></svg>`;
}
function calendar() {
  const now = new Date(), m = new Date(now.getFullYear(), now.getMonth() + (U.calM || 0), 1), y = m.getFullYear(), mo = m.getMonth(), n = new Date(y, mo + 1, 0).getDate(), off = (m.getDay() + 6) % 7;
  const by = {}; S.log.forEach((s) => { const d = new Date(s.date); if (d.getFullYear() === y && d.getMonth() === mo) (by[d.getDate()] = by[d.getDate()] || []).push(s); });
  const cells = [...Array(off)].map(() => '<i></i>').concat([...Array(n)].map((_, i) => { const d = i + 1, s = by[d], td = !U.calM && d === now.getDate(); if (s) return `<button class="on ${td ? 'td' : ''}" data-a="go" data-p="session" data-id="${s[s.length - 1].id}">${d}</button>`; const t = new Date(y, mo, d); return t <= now ? `<button class="add ${td ? 'td' : ''}" data-a="pastnew" data-d="${ymd(t)}" aria-label="Training am ${d}. nachtragen">${d}</button>` : `<i>${d}</i>`; }));
  return `<section class="card"><div class="calh"><button class="ic" data-a="calm" data-d="-1">‹</button><h3>${m.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h3><button class="ic" data-a="calm" data-d="1" ${U.calM ? '' : 'disabled'}>›</button></div>
    <div class="cal">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((x) => `<small>${x}</small>`).join('')}${cells.join('')}</div><p class="hint">${Object.keys(by).length} Trainingstage in diesem Monat · leeren Tag antippen zum Nachtragen</p></section>`;
}
function badgeGrid() {
  chCheck(); const b = ST.badges(S.log, S.chs).concat(EAT.badges()), got = b.filter((x) => x.got).length;
  return `<section class="card"><h3>Abzeichen · ${got} von ${b.length}</h3><div class="badges">${b.map((x) => `<button class="${x.got ? 'on' : ''}" data-a="badge" data-n="${esc(x.n)}" data-d="${esc(x.d)}"><b>${x.i}</b><small>${esc(x.n)}</small></button>`).join('')}</div></section>`;
}
const ARROW = { 1: ['▲', 'up', 'besser'], 0: ['●', 'eq', 'gleich'], '-1': ['▼', 'dn', 'schwächer'] };
// Wochen-Herausforderung: gleiche Aufgabe für alle, die den Code laden; die Stände der Partner kommen mit ihrem Vergleichs-Code (c.ch)
const CHK = { w: ['Einheiten', 4], m: ['Minuten', 150], k: ['kcal', 1200], s: ['Sätze', 60], x: ['Eine Übung …', 100] };
const chUnit = (c) => c.k === 'x' ? (X(c.x).t ? 's ' : '× ') + X(c.x).n : CHK[c.k][0];
// Übungen zur Auswahl: zuerst die aus Plan und Verlauf, sonst alle (eigene Übungen gehen nicht – der Partner hätte sie nicht)
function chExs() { const p = active(), ids = new Set([...(p ? p.days.flatMap((d) => d.items.map((i) => i.ex)) : []), ...S.log.flatMap((s) => s.items.filter((i) => !i.warm).map((i) => i.ex))]); const l = [...ids].map((id) => BY[id]).filter((e) => e && !e.own); return (l.length ? l : Object.values(BY).filter((e) => !e.own)).sort((a, b) => a.n.localeCompare(b.n, 'de')); }
// geschafft = Ziel erreicht; gewonnen = beendet, Ziel erreicht und vor allen Partnern, deren Stand bekannt ist (zählt je Herausforderung einmal → S.chs)
function chCheck() {
  let ch = 0; const st = S.chs || (S.chs = { d: 0, w: 0 });
  for (const c of S.chals || []) {
    const v = ST.chalVal(S.log, c, BY), ps = (S.partners || []).filter((p) => p.c.ch && p.c.ch[c.id] != null).map((p) => p.c.ch[c.id]);
    if (!c.done && v >= c.g) { c.done = 1; st.d++; ch = 1; }
    if (!c.won && c.done && Date.now() >= c.e && ps.length && ps.every((x) => v > x)) { c.won = 1; st.w++; ch = 1; }
  }
  if (ch) save();
}
const chals = () => { chCheck(); return (S.chals = (S.chals || []).filter((c) => c.e > Date.now() - 7 * 864e5)); };
const chCode = (c) => 'FWC.' + btoa(unescape(encodeURIComponent(JSON.stringify(c))));
async function copy(code, msg, lbl) { try { await navigator.clipboard.writeText(code); toast(msg); } catch (e) { prompt(lbl, code); } }
function chalCard(c, i, small) {
  const v = ST.chalVal(S.log, c, BY), over = Date.now() >= c.e, left = Math.ceil((c.e - Date.now()) / 864e5), u = esc(chUnit(c));
  const rows = [['Du', v, 1], ...(S.partners || []).filter((p) => p.c.ch && p.c.ch[c.id] != null).map((p) => [p.n, p.c.ch[c.id], 0])].sort((a, b) => b[1] - a[1]);
  const bar = ([n, x, me]) => `<div class="cr ${me ? 'me' : ''}"><span>${esc(n)}${x >= c.g ? ' ✓' : ''}</span><div class="cb"><i style="width:${Math.min(100, x / c.g * 100)}%"></i></div><b>${x}</b></div>`;
  return `<div class="ch ${over ? 'over' : ''}"><div class="chh"><b>${c.g} ${u}</b><small>${over ? 'beendet' : left <= 1 ? 'letzter Tag' : 'noch ' + left + ' Tage'}${c.by ? ' · von ' + esc(c.by) : ''}</small>${c.won ? '<em>👑</em>' : c.done ? '<em>✓</em>' : ''}${small ? '' : `<button class="ic" data-a="cshare" data-i="${i}" title="Code teilen">⇪</button><button class="ic danger" data-a="cdel" data-i="${i}">✕</button>`}</div>${(small ? rows.filter((r) => r[2]) : rows).map(bar).join('')}${small ? '' : rows.length < 2 ? '<p class="hint">Schick den Code (⇪) an deine Partner. Ihre Stände erscheinen, sobald du ihren Vergleichs-Code lädst.</p>' : over ? `<p class="hint">🏆 ${esc(rows[0][0])} ${rows[0][2] ? 'hast' : 'hat'} gewonnen</p>` : ''}</div>`;
}
// Trainingspartner: Vergleich per Code (kein Server – jeder schickt seinen Code, z. B. per Chat)
function partners() {
  const me = ST.card(S.log, Date.now(), BY), ps = S.partners || [];
  const row = (n, a, b, f = (x) => x) => { const mx = Math.max(a, b, 1e-9), w = a > b ? 'me' : b > a ? 'pa' : ''; return `<div class="vr ${w}"><b>${f(a)}</b><div class="vb"><i style="width:${a / mx * 100}%"></i></div><span>${n}</span><div class="vb r"><i style="width:${b / mx * 100}%"></i></div><b>${f(b)}</b></div>`; };
  return `<section class="card vs"><h3>Trainingspartner</h3><p class="hint">Vergleicht euch per Code – ganz ohne Anmeldung. Verglichen werden die letzten 4 Wochen und gemeinsame Übungen.</p>
    <label class="fld">Dein Name<input value="${esc(S.profile.name || '')}" placeholder="z. B. Alex" maxlength="16" data-c="myname"></label>
    <button class="btn ghost" data-a="vshare">Meinen Vergleichs-Code kopieren</button>
    ${ps.map((p, i) => { const c = p.c, sh = Object.keys(c.b || {}).filter((id) => me.b[id] && BY[id] && me.b[id][1] === c.b[id][1]).slice(0, 8);
      const R = [['Einheiten', me.w, c.w], ['Minuten', me.m, c.m], ['kcal', me.k, c.k], ['Wochen-Serie', me.s, c.s]], E = sh.map((id) => [esc(X(id).n), me.b[id][0], c.b[id][0], (x) => val({ v: x, unit: c.b[id][1] })]);
      const all = [...R, ...E], won = all.filter((r) => r[1] > r[2]).length, lost = all.filter((r) => r[2] > r[1]).length;
      return `<div class="vp"><div class="vh"><b>Du</b><span>${won} : ${lost}</span><b>${esc(p.n)}</b><button class="ic danger" data-a="vdel" data-i="${i}">✕</button></div><p class="hint">Stand ${day(p.d)} · ${won > lost ? 'Du liegst vorn 💪' : lost > won ? esc(p.n) + ' liegt vorn – dranbleiben!' : 'Gleichstand'}</p>
      ${R.map((r) => row(...r)).join('')}${E.length ? '<small class="vt">Bestwerte in gemeinsamen Übungen</small>' + E.map((r) => row(...r)).join('') : '<p class="hint">Noch keine gemeinsame Übung im Verlauf.</p>'}</div>`; }).join('')}
    <div class="vp"><small class="vt">Wochen-Herausforderung</small>${chals().map((c, i) => chalCard(c, i)).join('')}
    <div class="cn"><select id="chkind">${Object.entries(CHK).map(([k, v]) => `<option value="${k}" data-g="${v[1]}">${v[0]}</option>`).join('')}</select><input id="chg" type="number" inputmode="numeric" value="${CHK.w[1]}" min="1"><button class="btn ghost" data-a="cnew">Starten</button><select id="chx" hidden>${chExs().map((e) => `<option value="${e.id}">${esc(e.n)}${e.t ? ' (Sekunden)' : ''}</option>`).join('')}</select></div>
    <p class="hint">Läuft 7 Tage ab heute. Beim Starten wird der Code kopiert – wer ihn lädt, macht mit.</p></div>
    <textarea id="vcode" placeholder="FWV. … oder FWC. … Code vom Partner"></textarea><button class="btn ghost" data-a="vload">Code laden</button></section>`;
}
PAGES.stats = () => {
  if (!S.log.length) return head('Fortschritt') + `<p class="empty">Noch keine Einheit gespeichert. Nach deinem ersten Training findest du hier Verlauf, Kalorien, Belastung und deine Entwicklung je Übung.</p><button class="btn ghost" data-a="pastnew">＋ Training nachtragen</button>` + EAT.statsCard() + badgeGrid();
  const now = ST.weekStart(Date.now()), W = 7 * 864e5, wk = [...Array(8)].map((_, i) => now - (7 - i) * W);
  const F = { load: ['Belastung', ST.load], kcal: ['kcal', (s) => s.kcal], min: ['Minuten', (s) => Math.round(s.dur / 60)], vol: ['Gewicht (kg)', ST.volume] };
  const vals = wk.map((w) => S.log.filter((s) => s.date >= w - 36e5 && s.date < w + W - 36e5).reduce((a, s) => a + F[U.stat][1](s), 0));
  const tr = ST.trend(vals.slice(-5, -1)), ids = [...new Set(S.log.flatMap((s) => s.items.filter((i) => !i.warm).map((i) => i.ex)))];
  const rows = ids.map((id) => ({ id, se: ST.series(S.log, id, BY) })).filter((r) => r.se.length).sort((a, b) => b.se[b.se.length - 1].d - a.se[a.se.length - 1].d);
  const tot = (f) => S.log.reduce((a, s) => a + f(s), 0);
  return head('Fortschritt') + `
    <section class="tiles"><div><b>${S.log.length}</b>Einheiten</div><div><b>${Math.round(tot((s) => s.dur) / 3600 * 10) / 10}</b>Stunden</div><div><b>${tot((s) => s.kcal).toLocaleString('de-DE')}</b>kcal</div><div><b>${Math.round(tot(ST.volume) / 100) / 10}</b>Tonnen</div></section>
    <section class="card"><div class="seg sm">${Object.entries(F).map(([k, f]) => `<button data-a="stat" data-k="${k}" class="${U.stat === k ? 'on' : ''}">${f[0]}</button>`).join('')}</div>
    ${bars(vals, wk.map((w) => new Date(w).getDate() + '.' + (new Date(w).getMonth() + 1) + '.'))}
    <p class="hint">Je Woche, letzte 8 Wochen · Tendenz <span class="${ARROW[tr][1]}">${ARROW[tr][0]} ${ARROW[tr][2]}</span></p></section>
    ${muscleMap(Date.now() - (U.mapR || 7) * 864e5, 'Muskel-Karte', `<div class="seg sm">${[[7, '7 Tage'], [28, '4 Wochen'], [90, '3 Monate']].map(([d, n]) => `<button data-a="mapr" data-v="${d}" class="${(U.mapR || 7) === d ? 'on' : ''}">${n}</button>`).join('')}</div>`)}
    <section class="card"><h3>Körpergewicht</h3><div class="row wrow"><input type="number" inputmode="decimal" value="${S.profile.kg}" data-c="kg"><span>kg – heute eintragen</span></div>
    ${(S.weights || []).length > 1 ? chart(S.weights.map((w) => ({ d: w.d, v: w.kg, unit: 'kgw' })), (S.weights[S.weights.length - 1].kg - S.weights[0].kg >= 0 ? '+' : '') + kg(Math.round((S.weights[S.weights.length - 1].kg - S.weights[0].kg) * 10) / 10) + ' kg seit Beginn') : '<p class="hint">Trag dein Gewicht regelmäßig ein – ab dem zweiten Wert siehst du hier den Verlauf.</p>'}</section>
    <h3>Entwicklung je Übung</h3>
    ${rows.map((r) => { const t = ST.trend(r.se.map((x) => x.v)), l = r.se[r.se.length - 1]; return `<button class="ex" data-a="ex" data-id="${r.id}">${media(X(r.id))}<span><b>${esc(X(r.id).n)}</b><small>${val(l)}${l.unit === 'kg' ? ' geschätzte Maximalkraft' : ''} · ${r.se.length}×</small></span><i class="${ARROW[t][1]}">${ARROW[t][0]}</i></button>`; }).join('')}
    ${EAT.statsCard()}${ONB.levelHist(LVL)}${calendar()}${badgeGrid()}${easy() && !chals().length && !(S.partners || []).length ? '' : partners()}
    <div class="vhd"><h3>Verlauf</h3><button class="btn ghost" data-a="pastnew">＋ Nachtragen</button></div>
    ${[...S.log].reverse().map((s) => `<button class="opt" data-a="go" data-p="session" data-id="${s.id}"><span><b>${esc(s.name)}</b><small>${day(s.date)} · ${dur(s.dur)} · ${s.kcal} kcal · Anstrengung ${s.rpe}/10${s.past ? ' · nachgetragen' : ''}</small></span><i>›</i></button>`).join('')}`;
};
PAGES.session = () => {
  const s = S.log.find((x) => x.id === U.arg.id); if (!s) return PAGES.stats();
  return head(s.name, 'stats') + `<p class="hint">${day(s.date)}${s.plan ? ' · ' + esc(s.plan) : ''}${s.past ? ' · nachgetragen' : ''}</p>
    <section class="tiles"><div><b>${dur(s.dur).replace(' min', '')}</b>Minuten</div><div><b>${s.kcal}</b>kcal</div><div><b>${s.rpe}/10</b>Anstrengung</div><div><b>${ST.load(s)}</b>Belastung</div></section>
    ${s.items.map((it) => `<div class="item"><div class="ih" data-a="ex" data-id="${it.ex}">${media(X(it.ex))}<b>${esc(X(it.ex).n)}</b></div><div class="done">${it.sets.filter((x) => x.done).map((x) => chip(sdl(x) + (it.t ? fmt(x.v) : x.v + (x.w ? ' × ' + kg(x.w) + ' kg' : ' Wdh')))).join('') || chip('ausgelassen')}</div></div>`).join('')}
    ${s.note ? `<section class="card"><h3>Notiz</h3><p>${esc(s.note)}</p></section>` : ''}
    <button class="btn ghost danger" data-a="delsession">Einheit löschen</button>`;
};

// ---------- Training nachtragen (v2.17) ----------
// Entwurf liegt nur in U.past (nicht gespeichert); erst „Eintragen“ schreibt eine Einheit mit past: 1 in den Verlauf.
// Plan-Fortschritt (p.next), Gewichte im Plan und Steigerung bleiben unberührt.
const ymd = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const pastItem = (it) => ({ ex: it.ex, t: it.t ? 1 : 0, sets: mkSets(it.sets || 3, it.tgt || (it.t ? 30 : 10), it.t ? 0 : it.w || 0, isUni(X(it.ex))) });
function pastTpl(P, key) {
  const [pid, di] = (key || '').split(':'), p = plan(pid), d = p && p.days[+di];
  P.tpl = d ? key : ''; P.items = d ? d.items.map(pastItem) : []; P.name = d ? d.name : 'Training'; P.pname = d ? p.name : ''; P.min = d ? estMin(d) : 45;
}
function pastNew(date) {
  const p = active(), P = { date: date || ymd(Date.now() - 864e5), time: '18:00', rpe: 6, note: '' };
  pastTpl(P, p ? p.id + ':' + (p.next % p.days.length) : ''); return P;
}
PAGES.past = () => {
  const P = U.past = U.past || pastNew(), sv1 = (x) => x.v > 0;
  const n = P.items.reduce((a, it) => a + it.sets.filter(sv1).length, 0), same = S.log.filter((s) => ymd(s.date) === P.date);
  const opts = S.plans.flatMap((p) => p.days.map((d, i) => [p.id + ':' + i, (S.plans.length > 1 ? p.name + ' · ' : '') + d.name]));
  return head('Training nachtragen', 'stats') + `<p class="hint">Für Trainings, die du ohne App gemacht hast. Dein Plan springt dabei nicht zum nächsten Tag.</p>
    <section class="card"><div class="row prow"><label class="fld">Datum<input type="date" max="${ymd(Date.now())}" value="${P.date}" data-c="padate"></label><label class="fld">Uhrzeit<input type="time" value="${P.time}" data-c="patime"></label></div>
    ${same.length ? `<p class="hint l">An diesem Tag ist schon eingetragen: ${same.map((s) => esc(s.name)).join(', ')}</p>` : ''}
    <label class="fld">Vorlage<select data-c="patpl"><option value="">Leer – Übungen selbst wählen</option>${opts.map(([k, t]) => `<option value="${k}" ${P.tpl === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <label class="fld">Name<input value="${esc(P.name)}" data-c="panm" maxlength="40"></label></section>
    ${P.items.map((it, i) => `<div class="item past"><div class="ih"><span data-a="ex" data-id="${it.ex}">${media(X(it.ex))}<b>${esc(X(it.ex).n)}</b></span><button class="ic" data-a="paxdel" data-i="${i}" aria-label="Übung entfernen">✕</button></div>
      <div class="psets">${it.sets.map((x, k) => `<div class="pset${it.t ? ' t' : ''}"><small>${k + 1}${x.sd ? ' ' + x.sd.toUpperCase() : ''}</small><input type="number" inputmode="decimal" min="0" value="${x.v}" data-c="pav" data-i="${i}" data-k="${k}" data-f="v"><span>${it.t ? 'Sek' : 'Wdh'}</span>${it.t ? '' : `<input type="number" inputmode="decimal" min="0" step="0.5" value="${x.w || 0}" data-c="pav" data-i="${i}" data-k="${k}" data-f="w"><span>kg</span>`}<button class="ic" data-a="pasdel" data-i="${i}" data-k="${k}" aria-label="Satz entfernen">−</button></div>`).join('')}</div>
      <button class="btn ghost" data-a="pasadd" data-i="${i}">＋ Satz</button></div>`).join('')}
    <button class="btn ghost" data-a="paxadd">＋ Übung hinzufügen</button>
    <section class="card"><label class="fld">Dauer in Minuten<input type="number" inputmode="numeric" min="1" value="${P.min}" data-c="pamin"></label>
    <h3>Wie anstrengend war es? ${q('rpe')}</h3><div class="rpe">${[...Array(10)].map((_, i) => `<button data-a="parpe" data-v="${i + 1}" class="${P.rpe === i + 1 ? 'on' : ''}">${i + 1}</button>`).join('')}</div><p class="hint">${P.rpe} – ${RPE[P.rpe]}</p></section>
    <section class="card"><h3>Notiz</h3><textarea data-c="panote" placeholder="Wo, wie lief es, Besonderes …">${esc(P.note)}</textarea></section>
    <button class="btn big" data-a="pasave" ${n ? '' : 'disabled'}>Eintragen${n ? ` · ${n} ${n === 1 ? 'Satz' : 'Sätze'}` : ''}</button><button class="btn ghost danger" data-a="padrop">Verwerfen</button>`;
};
function pastSave() {
  const P = U.past, t = new Date(P.date + 'T' + (P.time || '18:00')).getTime();
  if (!(t > 0)) return toast('Bitte ein Datum wählen');
  if (t > Date.now()) return toast('Datum und Uhrzeit liegen in der Zukunft');
  const items = P.items.map((it) => ({ ex: it.ex, t: it.t, sets: it.sets.filter((x) => x.v > 0).map((x) => ({ v: x.v, w: it.t ? 0 : x.w || 0, done: 1, ...(x.sd ? { sd: x.sd } : {}) })) })).filter((it) => it.sets.length);
  if (!items.length) return toast('Bitte mindestens einen Satz eintragen');
  let id = 's' + t.toString(36); while (S.log.some((s) => s.id === id)) id += 'n';
  const s = { id, date: t, plan: P.pname || '', name: (P.name || '').trim() || 'Training', dur: Math.max(1, P.min || 1) * 60, rpe: P.rpe, note: (P.note || '').trim(), items, past: 1 };
  s.kcal = ST.kcal(s, bodyOf(), BY);
  chCheck(); const b0 = ST.badges(S.log, S.chs).filter((x) => x.got).map((x) => x.id);
  S.log.push(s); S.log.sort((a, b) => a.date - b.date); chCheck();
  const nb = ST.badges(S.log, S.chs).filter((x) => x.got && !b0.includes(x.id));
  U.past = null; save(); go('session', { id });
  toast(nb.length ? `${nb[0].i} Abzeichen: ${nb[0].n}` : `Nachgetragen · ${s.kcal} kcal`);
}

PAGES.gloss = () => head('Begriffe', 'profile') + `<p class="hint">Tippe einen Begriff an.</p>` + [['Training', ['satz', 'wdh', 'pause', 'steigerung', 'aufwaermen', 'rpe', 'belastung', 'muskelkater', 'ruhetag', 'tempo', 'supersatz', 'zirkel', 'deload']], ['Ernährung', ['kcal', 'bedarf', 'defizit', 'ueberschuss', 'makros', 'eiweiss', 'kh', 'fett', 'handmass']]].map(([n, ks]) => `<section class="card glc"><h3>${n}</h3>${ks.map((k) => `<details><summary>${GLOSS[k][0]}</summary><p>${GLOSS[k][1]}</p></details>`).join('')}</section>`).join('');
// ---------- Profil ----------
PAGES.profile = () => head('Profil') + ME.profileCard() + ONB.levelCard(LVL, day) + `
  <section class="card"><button class="btn ghost" data-a="go" data-p="nutset">🍽 Ernährungsziel${EAT.nutSet() ? ' ändern' : ' festlegen'}</button></section>
  <section class="card"><h3>Für Einsteiger</h3><label class="fld chk"><input type="checkbox" ${easy() ? 'checked' : ''} data-c="pset" data-k="easy"> Einsteiger-Modus</label><p class="hint l">Zeigt nur das Nötige. Tempo, Supersätze, Zirkel, Erholungswoche, Trainingspartner und Herausforderungen bleiben ausgeblendet, bis du ihn ausschaltest.</p>
  <button class="btn ghost" data-a="go" data-p="gloss">📖 Begriffe einfach erklärt</button><button class="btn ghost" data-a="gstart">🗓 Geführte erste Woche ${S.profile.guide ? 'neu ' : ''}starten</button></section>
  <section class="card"><h3>Training</h3><label class="fld">Körpergewicht in kg<input type="number" inputmode="decimal" value="${S.profile.kg}" data-c="kg"></label><p class="hint">Wird nur für die Kalorien-Schätzung gebraucht.</p>
  <label class="fld chk"><input type="checkbox" ${S.profile.sound ? 'checked' : ''} data-c="sound"> Signaltöne für Timer und Pausen</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.en ? 'checked' : ''} data-c="pset" data-k="en"> Übungsnamen auf Englisch</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.help ? 'checked' : ''} data-c="pset" data-k="help"> Erklär-Hinweise zeigen („Was heißt …?“, geführte erste Woche)</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.hold ? 'checked' : ''} data-c="pset" data-k="hold"> Bisherige Startseite statt Dashboard</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.wold ? 'checked' : ''} data-c="pset" data-k="wold"> Bisheriger Trainingsablauf (direkt in die Übung, Übersicht nur auf Wunsch)</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.lock === 0 ? '' : 'checked'} data-c="pset" data-k="lock"> In der Pause Übungen für dieselben Muskeln sperren (andere Körperregionen dürfen weiter)</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.strict ? 'checked' : ''} data-c="pset" data-k="strict"> Strenge Pause – Pause lässt sich nicht überspringen</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.voice ? 'checked' : ''} data-c="pset" data-k="voice"> Sprachansagen („Weiter mit …“, „Ziel erreicht“)</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.cd === 0 ? '' : 'checked'} data-c="pset" data-k="cd"> 3-Sekunden-Countdown vor Halteübungen</label>
  <label class="fld chk"><input type="checkbox" ${S.profile.prog === 0 ? '' : 'checked'} data-c="pset" data-k="prog"> Automatische Steigerung, wenn alle Sätze geschafft wurden</label>
</section>
  ${accCard()}
  ${figCard()}
  ${kastelCard()}
  <section class="card"><h3>Sicherung</h3><p class="hint">Alles liegt nur auf diesem Gerät. Mit dem Code kannst du deine Daten sichern oder auf ein anderes Gerät bringen.</p>
  <button class="btn" data-a="export">Sicherungs-Code kopieren</button><textarea id="code" placeholder="Code hier einfügen …"></textarea><button class="btn ghost" data-a="import">Code laden</button></section>
  <button class="btn ghost danger" data-a="reset">Alles zurücksetzen</button><p class="hint">Kastel Sports ${VERSION} · 3D-Figur: Quaternius (CC0) · three.js (MIT) · Barcode: ZXing (Apache 2.0) · Produktdaten: Open Food Facts (ODbL)</p>`;

// ---------- Übungs-Blatt ----------
// Blatt schließen: eine Kopie fährt nach unten weg, das echte Blatt ist sofort leer (Aktionen dürfen direkt weitermachen)
let shY = 0;
function closeSheet() {
  EAT.stopCam();
  if (sheet.className && sheet.firstElementChild) { const g = sheet.cloneNode(true); g.removeAttribute('id'); g.className = 'shgone'; g.querySelectorAll('[id], [data-a]').forEach((e) => { e.removeAttribute('id'); e.removeAttribute('data-a'); }); g.style.setProperty('--y', shY + 'px'); document.body.appendChild(g); setTimeout(() => g.remove(), 250); }
  shY = 0; sheet.className = ''; sheet.innerHTML = '';
}
function openSheet(html) { EAT.stopCam(); const was = sheet.className === 'on'; sheet.innerHTML = `<div class="sh${was ? ' swap' : ''}"><i class="grab"></i><button class="ic close" data-a="close">✕</button>${html}</div>`; sheet.className = 'on'; paintNow(); }
// Blatt mit dem Finger nach unten wegziehen
{ let d = null;
  sheet.addEventListener('touchstart', (ev) => { const sh = sheet.firstElementChild; d = sh && ev.touches.length === 1 && sh.scrollTop <= 0 && !ev.target.closest('input, select, textarea, canvas, #flist') ? { y: ev.touches[0].clientY, x: ev.touches[0].clientX, sh, on: 0, dy: 0 } : null; }, { passive: true });
  sheet.addEventListener('touchmove', (ev) => { if (!d) return; const dy = ev.touches[0].clientY - d.y, dx = ev.touches[0].clientX - d.x; if (!d.on) { if (dy < -6 || Math.abs(dx) > Math.abs(dy) + 6) { d = null; return; } if (dy < 10) return; d.on = 1; } d.dy = Math.max(0, dy); d.sh.style.animation = 'none'; d.sh.style.transition = 'none'; d.sh.style.transform = `translateY(${d.dy}px)`; sheet.style.background = `rgba(0, 0, 0, ${Math.max(0.15, 0.6 - d.dy / 700)})`; }, { passive: true });
  const end = () => { if (!d || !d.on) { d = null; return; } const { sh, dy } = d; d = null; sheet.style.background = ''; if (dy > 110) { shY = dy; return closeSheet(); } sh.style.transition = 'transform .22s cubic-bezier(.2, .9, .3, 1)'; sh.style.transform = ''; };
  sheet.addEventListener('touchend', end, { passive: true }); sheet.addEventListener('touchcancel', end, { passive: true }); }
function tipHtml(e) {
  if (e.own) return '';
  const t = tips(e);
  return `<h3>Darauf achten</h3><ul class="tip">${t.ok.map((x) => `<li>${x}</li>`).join('')}</ul><h3>Häufige Fehler</h3><ul class="tip bad">${t.err.map((x) => `<li>${x}</li>`).join('')}</ul><p class="hint"><b>Atmung:</b> ${t.br}</p>${t.w ? `<p class="hint"><b>Gewicht:</b> ${t.w}</p>` : ''}<p class="hint">Muskelbrennen und Anstrengung sind normal. Bei stechendem Schmerz im Gelenk sofort aufhören.</p>`;
}
/** v2.16: Fortschritt aus der alten Kastel-Sports-App (moriasnag.github.io/Kastel-Sports-/) dazunehmen. Als Home-Bildschirm-App hat sie
 *  ihren eigenen Speicher – darum über ihren Sicherungs-Code. Mischt dazu (mergeCode), ersetzt nichts; die alte App bleibt unverändert. */
const kastelCard = () => `<section class="card kmig" id="kmig"><h3>Fortschritt aus Kastel Sports übernehmen</h3>
  <p class="hint l">Holt Trainingsverlauf, Sätze und Gewichte, Pläne, Fitness-Checks und Skills aus der alten Kastel-Sports-App dazu. Hier wird nichts gelöscht, und die alte App bleibt, wie sie ist.</p>
  <ol class="ksteps"><li>Alte App öffnen → <b>Ich</b> → Zahnrad <b>Einstellungen</b></li><li>Unter „Sicherung“ auf <b>Sicherungs-Code kopieren</b> tippen</li><li>Hier einfügen und <b>Übernehmen</b> tippen</li></ol>
  <textarea id="kcode" placeholder="Sicherungs-Code der alten App hier einfügen …"></textarea><button class="btn" data-a="kmerge">Übernehmen</button>${S.profile.kmerged ? `<p class="hint l">Zuletzt übernommen: ${new Date(S.profile.kmerged).toLocaleDateString('de-DE')}</p>` : ''}</section>`;
function fitSheet() {
  const a = U.fit, full = FIT.every(([k]) => a[k] != null), l = full ? rate(a) : 0;
  openSheet(`<h2>Kurze Einstufung</h2><p class="hint">Schätze ehrlich – es geht nur darum, dass der Plan zu dir passt. Du musst nichts ausprobieren.</p>
    ${FIT.map(([k, n, o]) => `<p class="lead">${n}</p><div class="chips fitq">${o.map((x, i) => `<button class="chip ${a[k] === i ? 'on' : ''}" data-a="fitset" data-k="${k}" data-v="${i}">${x}</button>`).join('')}</div>`).join('')}
    ${full ? `<section class="card fitr"><small>Dein Stand</small><h2>${LVL[l]}</h2><p class="hint">${['', 'Wir starten mit einfachen Varianten und steigern Schritt für Schritt.', 'Die Grundlagen sitzen – der Plan nutzt die normalen Varianten.', 'Du bekommst auch schwere Varianten und Skills.'][l]}</p></section><button class="btn big" data-a="fitok">Übernehmen</button>` : `<p class="hint">Noch ${FIT.filter(([k]) => a[k] == null).length} Antworten offen.</p>`}`);
}
function eqHave() { const p = active(); return new Set(['none', ...((S.wiz && S.wiz.eq) || []), ...(p ? p.days.flatMap((d) => d.items.map((it) => X(it.ex).e)) : [])]); }
function exSheet(id) {
  gmark('tip');
  const e = X(id), se = ST.series(S.log, id, BY), pk = U.page === 'lib' && U.arg.pick;
  openSheet(`${media(e, 'anim')}<h2>${esc(e.n)}</h2>${e.d && !e.own ? `<p class="hint" style="text-align:left;margin-top:-4px">${S.profile.en ? 'Deutsch' : 'Englisch'}: ${esc(e.d)}</p>` : ''}<div class="chips">${tags(e)}${chip('Belastung ' + loadTxt(e))}</div><p>${esc(e.h || '')}</p>${tipHtml(e)}${musBlock(e)}
    ${se.length ? `<h3>Deine Entwicklung</h3>${chart(se)}` : ''}
    ${pk ? `<button class="btn big" data-a="pickex" data-id="${id}">${pk.add ? 'Zum heutigen Training hinzufügen' : pk.back ? 'Diese Übung einsetzen' : pk.past ? 'Zum Training hinzufügen' : 'Zum Plan hinzufügen'}</button>` : ''}
    ${varList(id, (v) => `data-a="ex" data-id="${v}"`)}
    ${CHECK.supported(e) ? `<button class="btn ghost" data-a="chk" data-id="${id}">📹 Technik-Check mit der Kamera</button>` : ''}
    ${BY[id] ? `<button class="btn ghost" data-a="editex" data-id="${id}">✎ Übung anpassen</button>
    <button class="btn ghost" data-a="edanim" data-id="${id}">✎ Animation im Baukasten einstellen</button>` : ''}
    ${e.mod ? `<button class="btn ghost" data-a="resetex" data-id="${id}">↺ Original wiederherstellen</button><p class="hint">Du hast diese Übung angepasst. Das Original geht dabei nicht verloren.</p>` : ''}
    ${e.own ? `<button class="btn ghost danger" data-a="delex" data-id="${id}">Eigene Übung löschen</button>` : ''}`);
}
/** Varianten einer Übung als Liste mit kleiner Figur; attr(id) liefert die Klick-Daten je Variante. */
function varList(id, attr, title = 'Varianten') {
  const l = variantsOf(id).filter((v) => BY[v]);
  if (!l.length) return '';
  return `${title ? `<h3>${title}</h3>` : ''}<p class="hint">Gleiche Bewegung – leichter, schwerer, einbeinig, ohne Gewicht oder mit anderem Gerät.</p><div class="vars">${l.map((v) => { const x = BY[v]; return `<button class="ex" ${attr(v)}>${media(x)}<span><b>${esc(x.n)}</b><small>${EQ[x.e]} · ${LVL[x.l]}</small></span><i>›</i></button>`; }).join('')}</div>`;
}
/** Variante wählen: im Plan die Übung an Stelle i austauschen (im Training: swapSheet). */
function varSheet(k, i) {
  const it = curDay().items[i], e = X(it.ex);
  openSheet(`<h2>Variante wählen</h2><p class="hint">Statt <b>${esc(e.n)}</b>. Sätze und Pause bleiben, wie du sie eingestellt hast.</p>
    ${varList(it.ex, (v) => `data-a="swap" data-k="${k}" data-i="${i}" data-id="${v}"`, '') || '<p class="empty">Für diese Übung gibt es keine Varianten.</p>'}
    <button class="btn ghost" data-a="close">Abbrechen</button>`);
}
/** Formular für eine neue eigene Übung oder zum Anpassen einer vorhandenen (eigene oder aus der Bibliothek). */
function newExSheet(src) {
  const e = src || null, sel = (id, o, v) => `<select id="${id}">${Object.entries(o).map(([k, n]) => `<option value="${k}" ${e && String(v) === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  openSheet(`<h2>${e ? 'Übung anpassen' : 'Eigene Übung'}</h2>${e && !e.own ? `<p class="hint">Deine Änderungen gelten überall in der App. Das Original kannst du jederzeit mit „Original wiederherstellen“ zurückholen.</p>` : ''}
    <label class="fld">Name<input id="nx_n" placeholder="z. B. Sandsack-Kniebeuge" value="${e ? esc(e.n) : ''}"></label>
    <div class="row"><label class="fld">Bereich${sel('nx_c', CAT, e && e.c)}</label><label class="fld">Art${sel('nx_t', { 0: 'Wiederholungen', 1: 'auf Zeit' }, e && e.t)}</label></div>
    <div class="row"><label class="fld">Gerät${sel('nx_e', EQ, e && e.e)}</label><label class="fld">Stufe${sel('nx_l', { 1: LVL[1], 2: LVL[2], 3: LVL[3] }, e && e.l)}</label></div>
    <label class="fld">Seiten${sel('nx_u', { 0: 'beidseitig', 1: 'links + rechts getrennt' }, e ? (isUni(e) ? 1 : 0) : 0)}</label>
    <h3>Muskeln</h3><div class="chips mus muleg"><span class="chip on">1× tippen = Hauptarbeit</span><span class="chip sub">2× = arbeitet mit</span><span class="chip">3× = aus</span></div><div id="nx_mu"></div>
    <label class="fld">${e ? 'Beschreibung' : 'Beschreibe die Bewegung'}<textarea id="nx_h" data-c="nxd" placeholder="z. B. Sandsack vor der Brust halten und tief in die Hocke gehen">${e ? esc(e.h || '') : ''}</textarea></label>
    <h3>Animation</h3><p class="hint" id="nx_hint">${e ? (e.anim ? 'Diese Übung hat eine selbst eingestellte Figur. Mit „Figur selbst einstellen“ kannst du sie ändern.' : 'So sieht die Bewegung gerade aus. Du kannst eine andere vorschlagen lassen oder die Figur selbst einstellen.') : 'Gib Name oder Beschreibung ein und tippe dann auf „Animation erstellen“.'}</p>
    <div class="row"><button class="btn ghost" data-a="nxmake" id="nx_make">${e ? '✦ Andere vorschlagen' : '✦ Animation erstellen'}</button><button class="btn ghost" data-a="nxedit" id="nx_edit">✎ Figur selbst einstellen</button></div>
    <div id="nx_prev"></div><div id="nx_ed"></div>
    <button class="btn big" data-a="saveex">Speichern</button>${e ? `<button class="btn ghost" data-a="ex" data-id="${e.id}">Abbrechen</button>` : ''}<p class="hint">Kastel Sports ${VERSION}</p>`);
  U.neu = e ? { id: '_neu', n: e.n, m: e.m, p: e.p, mv: moveKeyOf(e), mv0: e.mv, pick: 0, made: 0, anim: e.anim ? JSON.parse(JSON.stringify(e.anim)) : null, edit: e.id } : { id: '_neu', n: '', m: 'chest', p: 'custom', mv: null, pick: 0, made: 0 }; U.ned = null;
  U.neu.m0 = e ? e.m : null; nxMusFrom(e);
  if (e) { forget('_neu'); $('#nx_prev').innerHTML = media(U.neu, 'anim'); }
}
// Muskel-Auswahl im Formular, nach Körperregion sortiert
const REG = [['Brust & Schultern', ['brust', 'brust_o', 'schulter_v', 'schulter_s', 'schulter_h', 'rotatoren', 'serratus']], ['Rücken & Nacken', ['nacken', 'trapez', 'ruecken_m', 'lat', 'ruecken_u']],
  ['Arme', ['bizeps', 'trizeps', 'unterarm']], ['Rumpf', ['bauch', 'bauch_s', 'hueftb']], ['Beine & Gesäß', ['po', 'po_s', 'adduktoren', 'quad', 'beinb', 'waden', 'schienbein']]];
/** Muskel-Chips aus einer Übung übernehmen (neue Übung: leer). */
function nxMusFrom(e) { const mu = e ? musclesOf(e) : { p: [], s: [] }; U.neu.mu = Object.fromEntries([...mu.p.map((k) => [k, 1]), ...mu.s.map((k) => [k, 2])]); nxMus(); }
/** Muskel-Chips im Formular zeichnen (1 = Hauptarbeit, 2 = arbeitet mit) und die Figur-Vorschau mitfärben. */
function nxMus() {
  const mu = U.neu.mu, o = nxMuOut();
  $('#nx_mu').innerHTML = REG.map(([t, ks]) => `<p class="mureg">${t}</p><div class="chips mus">${ks.map((k) => `<button class="chip ${mu[k] === 1 ? 'on' : mu[k] === 2 ? 'sub' : ''}" data-a="nxmus" data-k="${k}">${esc(MUSF[k][0])}</button>`).join('')}</div>`).join('');
  U.neu.m = nxGroup(); delete U.neu.m1; delete U.neu.m2; Object.assign(U.neu, o);
}
/** Gewählte Muskeln als { m1, m2 } in der Reihenfolge der Auswahl – leer, solange kein Hauptmuskel gewählt ist. */
/** Muskel-Auswahl aus dem Vorschlag des Muskelmodells setzen (v = { p, s }) oder einen alten Stand zurückholen; gibt den vorherigen Stand zurück. */
function nxMusSet(v, prev) { if (!U.neu) return null; const old = { ...(U.neu.mu || {}) }; U.neu.mu = prev || Object.fromEntries([...v.p.map((k) => [k, 1]), ...v.s.map((k) => [k, 2])]); if ($('#nx_mu')) nxMus(); else { delete U.neu.m1; delete U.neu.m2; Object.assign(U.neu, nxMuOut()); } return old; }
const nxMuOut = () => { const mu = (U.neu && U.neu.mu) || {}, ks = Object.keys(mu).filter((k) => MUSF[k]), m1 = ks.filter((k) => mu[k] === 1), m2 = ks.filter((k) => mu[k] === 2); return m1.length ? { m1, m2 } : {}; };
/** Muskelgruppe (Filter, Pläne, Animation): die bisherige, solange sie zu einem Hauptmuskel passt (oder Ganzkörper ist), sonst die Gruppe des ersten Hauptmuskels. */
const nxGroup = () => { const o = nxMuOut(), m0 = U.neu && U.neu.m0; if (!o.m1) return m0 || 'ganz'; return m0 && (m0 === 'ganz' || o.m1.some((k) => MUSF[k][1] === m0)) ? m0 : MUSF[o.m1[0]][1]; };
const nxText = () => ($('#nx_n').value + ' ' + $('#nx_h').value).trim();
/** Bewegung beim Speichern: die gewählte, sonst die erkannte (falls Name oder Beschreibung etwas Passendes enthält). */
const nxMove = () => { const n = U.neu; if (n && n.made) return n.mv; if (n && n.edit) return n.mv0; const g = guess(nxText(), { m: nxGroup() }); return g[0].score >= 2 ? g[0].k : null; };
/** Vorschau der eigenen Übung: Text auswerten, Vorschläge zeigen. */
function nxUpdate(full) {
  const n = U.neu; if (!n || !$('#nx_n')) return;
  n.m = nxGroup(); if (!n.made) return; const g = guess(nxText(), n);
  if (!n.pick || !g.find((x) => x.k === n.mv)) { n.mv = g[0].k; n.pick = 0; }
  const chips = g.map((x) => `<button class="chip ${x.k === n.mv ? 'on' : ''}" data-a="nxpick" data-k="${x.k}">${moveName(x.k)}</button>`).join('');
  $('#nx_hint').textContent = g[0].score >= 2 ? `Erkannt: ${moveName(n.mv)}. Passt es nicht, tippe unten eine andere Bewegung an.` : 'Keine passende Bewegung erkannt. Beschreibe die Übung genauer (z. B. „Klimmzug“, „Kniebeuge“, „Plank“) oder wähle unten eine aus.';
  if (n.anim) { $('#nx_hint').textContent = 'Eigene Figur: Zieh die Punkte unten. Ein Vorschlag lädt ihn als Vorlage.'; }
  if (full || !$('#nx_chips')) $('#nx_prev').innerHTML = `${U.ned ? '' : media(n, 'anim')}<div class="chips" id="nx_chips">${chips}</div>`; else $('#nx_chips').innerHTML = chips;
}

// ---------- Training ----------
const cur = () => S.cur;
// Einseitige Übungen: jeder Satz besteht aus zwei Einträgen (sd 'l' = links, 'r' = rechts), erst links, dann rechts, Pause erst danach.
const SIDE = { l: 'Links', r: 'Rechts' };
const sdl = (x) => x.sd ? x.sd.toUpperCase() + ' ' : '';
const mkSets = (n, v, w, uni) => [...Array(n)].flatMap(() => uni ? [{ v, w, done: 0, sd: 'l' }, { v, w, done: 0, sd: 'r' }] : [{ v, w, done: 0 }]);
const isU = (it) => it.sets.some((x) => x.sd);
/** Anzahl Sätze und erledigte Sätze – bei einseitigen Übungen zählt ein Satz erst, wenn beide Seiten fertig sind. */
const nSets = (it) => isU(it) ? Math.ceil(it.sets.length / 2) : it.sets.length;
const nDone = (it) => { const d = it.sets.filter((x) => x.done).length; return isU(it) ? Math.floor(d / 2) : d; };
const resting = () => { const c = cur(); return !!(c && c.rest && c.rest > Date.now()); };
/** Gesperrt, solange die Pause läuft – außer die Übung beansprucht ganz andere Muskeln bzw. eine andere Körperregion als die,
 *  nach der die Pause läuft (overlap aus plans.js: 0 = weder gemeinsame Muskeln noch dieselbe Region).
 *  Seit v2.13 standardmäßig an (S.profile.lock, 0 = aus); „Strenge Pause“ (strict) verbietet zusätzlich das Überspringen. */
const lockOn = () => S.profile.lock !== 0 || !!S.profile.strict;
const busy = (it) => { const c = cur(); return resting() && (!c.restEx || overlap(X(it.ex), X(c.restEx)) > 0); };
const blocked = (it) => lockOn() && busy(it);
/** Belastung einer Übung als Text, z. B. „schwer · 3:00 Pause“ (Stufe des aktiven Plans bzw. des Profils). */
const loadTxt = (e) => { const p = plan(S.active), l = (p && p.lvl) || S.profile.lvl || 2, b = loadOf(e, l, 'acc', (p && p.goal) || 'muskel'); return LOAD[b][0] + ' · ' + fmt(restFor(e, l, 'acc', (p && p.goal) || 'muskel')) + ' Pause'; };
function lastSets(id, t) { for (let i = S.log.length - 1; i >= 0; i--) { const it = S.log[i].items.find((x) => x.ex === id && (t == null || x.t == null || !x.t === !t)); if (it && it.sets.some((x) => x.done)) return it.sets.filter((x) => x.done); } return null; }
/** Kurzes Aufwärmen passend zum Tag: Kreislauf + Beweglichkeit für Ober- oder Unterkörper. */
function warmup(d) {
  const leg = d.items.filter((it) => ['quad', 'po', 'beinb', 'waden'].includes(X(it.ex).m)).length, up = d.items.length - leg;
  const l = [['hampelmann', 45], ...(leg > up ? [['weltbeste', 40], ['tiefe_hocke', 30]] : [['armkreisen', 30], ['katze_kuh', 30]]), ...(leg && up && leg <= up ? [['tiefe_hocke', 30]] : [])];
  return l.filter(([id]) => BY[id] && !d.items.some((it) => it.ex === id)).map(([ex, tg]) => { const it = counted({ ex, t: 1, tgt: tg, rest: 10, w0: 0, up: '', warm: 1 }); it.sets = [{ v: it.tgt, w: 0, done: 0 }]; return it; });
}
const deload = () => (S.profile.del || 0) > Date.now();
// Tempo: Ablassen – Halten – Hoch in Sekunden. Der Takt beginnt immer in der Ausgangshaltung der Übung.
const TEMPI = { '': 'frei', '2-0-1': '2-0-1 · zügig', '2-1-1': '2-1-1 · mit Halt', '3-1-1': '3-1-1 · kontrolliert', '4-0-1': '4-0-1 · langsam ablassen', '5-0-1': '5-0-1 · Negativ', '3-3-1': '3-3-1 · lange halten', '3-0-3': '3-0-3 · Zeitlupe' };
const tempoOpts = (v, off) => Object.entries(TEMPI).filter(([k]) => k || off).map(([k, n]) => `<option value="${k}" ${(v || '') === k ? 'selected' : ''}>${k ? n : off}</option>`).join('');
// ---------- Vorgabe je Übung (v2.36): Takt bzw. Timer an/aus, zählen in Wiederholungen oder Sekunden ----------
// Felder an Plan- und Trainings-Einträgen: tempo (Takt an), man (Timer aus = Sekunden selbst eintragen), t (Zeit statt Wdh),
// alt (Ziel in der anderen Zählweise), tp (zuletzt gewählter Takt). S.count[id] = { t, man, tempo } merkt die Wahl je Übung.
const guided = (it) => it.t ? !it.man : !!it.tempo;
const canUnit = (it) => { const e = X(it.ex); return e.p !== 'cardio' && (!it.t !== !e.t || !it.t || !moveOf(e).hold); };
function convT(x) { const old = x.tgt, a = x.alt; x.alt = old; x.t = x.t ? 0 : 1; x.tgt = a || (x.t ? Math.max(15, Math.min(60, Math.round(old * 3 / 5) * 5)) : Math.max(5, Math.min(30, Math.round(old / 3)))); if (x.t) delete x.tempo; else delete x.man; }
function setGuide(x, g) { if (!x.t !== !g.t) return x; if (x.t) { if (g.man) x.man = 1; else delete x.man; } else if (g.tempo) x.tempo = g.tempo; else delete x.tempo; return x; }
/** Gemerkte Wahl auf einen neuen Eintrag anwenden. */
function counted(x) { const g = S.count && S.count[x.ex]; if (!g) return x; if (!x.t !== !g.t) convT(x); return setGuide(x, g); }
const noteGuide = (it) => { (S.count = S.count || {})[it.ex] = { t: it.t ? 1 : 0, man: it.t && it.man ? 1 : 0, tempo: it.t ? '' : it.tempo || '' }; };
/** Wahl merken und in alle Pläne übernehmen; unit = auch die Zählweise wurde umgestellt. */
function keepGuide(it, unit) { noteGuide(it); const g = S.count[it.ex]; S.plans.forEach((p) => p.days.forEach((d) => d.items.forEach((x) => { if (x.ex !== it.ex) return; if (unit && !x.t !== !g.t) convT(x); setGuide(x, g); }))); }
/** Schalter „Takt/Timer aus · ein“ im Training; big = im Anpassen-Menü mit Zählweise. */
function guideBox(i, big) {
  const it = cur().items[i], on = guided(it), seg = (a, k, l) => `<div class="seg sm">${l.map(([v, t]) => `<button data-a="${a}" data-i="${i}" data-v="${v}" class="${v === k ? 'on' : ''}" aria-pressed="${v === k}">${t}</button>`).join('')}</div>`, some = it.sets.some((x) => x.done);
  const u = canUnit(it);
  return `<div class="gd"><div class="gdr"><span>${it.t ? 'Timer' : 'Takt'}</span>${seg('wguide', on ? 1 : 0, [[0, 'Aus'], [1, 'Ein']])}${!it.t && on ? `<select data-c="wtempo" data-i="${i}" aria-label="Tempo">${tempoOpts(it.tempo)}</select>` : ''}</div>
    ${big ? `${u ? `<div class="gdr"><span>Zählen in</span>${seg('wunit', it.t ? 1 : 0, [[0, 'Wiederholungen'], [1, 'Sekunden']])}</div>` : ''}<p class="hint l">${it.t ? (on ? 'Der Timer läuft mit und trägt die Zeit ein.' : 'Du trägst die Zeit selbst ein.') : on ? 'Töne, Figur und Zähler geben das Tempo vor (Ablassen – Halten – Hoch in Sekunden).' : 'Du machst den Satz frei und trägst die Wiederholungen ein.'} Die App merkt sich das für diese Übung.${u && some ? ' Die Zählweise lässt sich erst wieder ändern, wenn kein Satz abgehakt ist.' : ''}</p>` : u && !some && (it.t || X(it.ex).t) ? `<button class="lnk gdu" data-a="wunit" data-i="${i}" data-v="${it.t ? 0 : 1}">Lieber ${it.t ? 'Wiederholungen' : 'Sekunden'} zählen</button>` : ''}</div>`;
}
function paceAt(it, el) {
  const [ec, pa, co] = it.tempo.split('-').map(Number), low = lowers(moveOf(X(it.ex)));
  const ph = low ? [['Ablassen', ec], ['Halten', pa], ['Hoch', co]] : [['Hoch', co], ['Halten', pa], ['Ablassen', ec]];
  const cyc = ec + pa + co, rep = Math.floor(el / cyc); let x = el - rep * cyc, i = 0;
  while (i < 2 && x >= ph[i][1]) { x -= ph[i][1]; i++; }
  const f = ph[i][1] ? Math.min(1, x / ph[i][1]) : 1, sm = f * f * (3 - 2 * f);
  return { rep, i, name: ph[i][0], f, left: Math.ceil(ph[i][1] - x), t: i === 0 ? sm : i === 1 ? 1 : 1 - sm };
}
setPace((e) => { const c = S.cur; if (!c || !c.pace || U.page !== 'workout') return null; const it = c.items[c.i]; if (!it || it.ex !== e.id || !it.tempo) return null; const el = (Date.now() - c.pace) / 1000; return el < 0 ? 0 : paceAt(it, el).t; });
/** Trainingsablauf: Standard wie Kastel Sports (Start in der Übersicht, nach jeder fertigen Übung zurück dorthin).
 *  S.profile.wold = 1 → bisheriger Ablauf (direkt in die Übung, Übersicht nur auf Wunsch). */
const ovMode = () => S.profile.ov || (S.profile.wold ? 'no' : 'ex');
/** Fortschritt des laufenden Trainings in Prozent: erledigte Sätze (Paare bei einseitigen Übungen) von allen nicht übersprungenen. */
const pctDone = (c) => { const L = c.items.filter((x) => !x.skip), all = L.reduce((a, x) => a + nSets(x), 0); return all ? Math.round(L.reduce((a, x) => a + Math.min(nDone(x), nSets(x)), 0) / all * 100) : 0; };
const progBar = (c) => { const p = pctDone(c); return `<div class="wprog" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i><span>${p} % erledigt</span></div>`; };
function startWorkout() {
  const p = active(), di = p.next % p.days.length, d = p.days[di], del = deload();
  S.cur = { plan: p.id, pname: p.name, di, name: d.name, start: Date.now(), i: 0, rest: 0, hold: 0, circ: d.circ ? 1 : 0, del: del ? 1 : 0,
    items: d.items.map((it, ix) => {
      const l = lastSets(it.ex, it.t); let w = l && !it.t ? l[l.length - 1].w || it.w : it.w, tg = it.tgt, up = '';
      // Steigerung: letztes Mal alle Sätze mit Ziel geschafft → heute etwas mehr
      if (!del && S.profile.prog !== 0 && l && l.length >= it.sets && !isMin(it) && l.every((x) => x.v >= it.tgt)) {
        if (it.t) { tg += 5; up = '+5 s'; } else if (w > 0 && it.tgt >= 12) { w += 2.5; tg = Math.max(6, it.tgt - 4); up = '+2,5 kg'; } else if (it.tgt < 20) { tg += 1; up = '+1 Wdh'; }
      }
      if (del) w = Math.round(w * 0.9 / 2.5) * 2.5;
      return { ex: it.ex, t: it.t, tgt: tg, rest: it.rest, w0: w, up, tempo: it.t ? '' : it.tempo || '', ...(it.t && it.man ? { man: 1 } : {}), ss: !d.circ && it.ss && ix < d.items.length - 1 ? 1 : 0, sets: mkSets(del ? Math.max(1, Math.ceil(it.sets * 0.6)) : it.sets, tg, w, isUni(X(it.ex))) };
    }) };
  if (S.profile.warm !== 0) S.cur.items.unshift(...warmup(d));
  seek(0); save(); beep([660]); go(!S.profile.wold || (S.profile.ov && S.profile.ov !== 'no') ? 'wover' : 'workout'); if (S.cur.items[0]) say('Los geht’s. Erste Übung: ' + X(S.cur.items[0].ex).n);
}
const setIdx = (it) => it.skip ? -1 : it.sets.findIndex((x) => !x.done);
function seek(i) { const c = cur(); c.i = i; c.hold = 0; c.pace = 0; const it = c.items[i], k = setIdx(it); c.in = k < 0 ? null : { v: it.sets[k].v, w: it.sets[k].w }; }
// Klammer (v2.19): aufeinanderfolgende Übungen mit it.ss (= verbunden mit der nächsten) bilden eine Gruppe.
// 2 Übungen = Supersatz, ab 3 = Zirkel. Reihum je ein Satz, Pause erst nach der Runde; die übrigen Übungen laufen weiter Satz für Satz.
function grp(items, i) { let a = i, b = i; while (a > 0 && items[a - 1].ss) a--; while (b < items.length - 1 && items[b].ss) b++; return [a, b]; }
const grpName = (n) => n === 2 ? 'Supersatz' : 'Zirkel';
// Buchstaben je Gruppe (A, B, …) für Plan, Training und Übersicht: { i: ['A', 1, n] }
function grpTags(items) { const t = {}; let L = 0; for (let i = 0; i < items.length;) { const [a, b] = grp(items, i); if (b > a) { for (let k = a; k <= b; k++) t[k] = ['ABCDEFGHIJKLMNOPQRSTUVWXYZ'[L % 26], k - a + 1, b - a + 1]; L++; } i = b + 1; } return t; }
// Nächste Übung der Gruppe mit offenen Sätzen (reihum); wrap = eine neue Runde beginnt
function grpNext(items, i) { const [a, b] = grp(items, i), n = b - a + 1; if (n < 2) return null; for (let k = 1; k <= n; k++) { const j = a + (i - a + k) % n; if (setIdx(items[j]) >= 0) return { j, wrap: j <= i }; } return null; }
function nextOpen(from) { const c = cur(), n = c.items.length; for (let k = 1; k <= n; k++) { const j = (from + k) % n; if (setIdx(c.items[j]) >= 0) return j; } return -1; }
function logSet(v) {
  const c = cur(), it = c.items[c.i], k = setIdx(it); if (k < 0) return;
  Object.assign(it.sets[k], { v, w: it.t ? 0 : c.in.w, done: 1 });
  it.sets.slice(k + 1).forEach((x) => { if (!it.t) x.w = c.in.w; });
  c.hold = 0; c.pace = 0;
  // Einseitig: nach links direkt rechts weiter, ohne Pause und ohne Umweg über die Übersicht.
  const nk = setIdx(it);
  if (it.sets[k].sd === 'l' && nk >= 0 && it.sets[nk].sd === 'r') { c.rest = 0; seek(c.i); save(); render(); return toast('Jetzt die rechte Seite'); }
  // Klammer (Supersatz/Zirkel): reihum zur nächsten Übung der Gruppe, ohne Pause; nach der Runde Pause und wieder von vorn
  const gn = c.circ ? null : grpNext(c.items, c.i);
  if (gn) {
    c.rest = gn.wrap && it.rest ? Date.now() + it.rest * 1000 : 0; if (c.rest) { c.restAll = it.rest; c.restEx = it.ex; c.beeped = 0; }
    seek(gn.j); save(); return ovMode() === 'set' ? go('wover') : render();
  }
  const more = nk >= 0 && !(c.circ && !it.warm), nx = more ? c.i : nextOpen(c.i);
  if (nx < 0) { c.rest = 0; save(); return go('finish'); }
  c.rest = it.rest ? Date.now() + it.rest * 1000 : 0; c.restAll = it.rest; c.restEx = it.ex; c.beeped = 0;
  seek(nx); save();
  // Zurück zur Übersicht: nach jedem Satz (Supersätze), nach jeder fertigen Übung oder nie.
  const ov = ovMode();
  if (ov === 'set' || (ov === 'ex' && !more)) go('wover'); else render();
}
PAGES.workout = () => {
  const c = cur(); if (!c) return PAGES.home();
  const it = c.items[c.i], e = X(it.ex), k = setIdx(it), l = lastSets(it.ex, it.t), n = c.items.length, done = it.sets.filter((x) => x.done), sd = k >= 0 && it.sets[k].sd;
  const gt = c.circ ? null : grpTags(c.items)[c.i], gq = gt && grpNext(c.items, c.i);
  // Solange die Pause läuft, lässt sich kein neuer Satz eintragen. Ist sie vorbei, baut tick() die Seite neu auf.
  const rs = blocked(it), lock = rs ? ' disabled' : '', wait = rs ? '<p class="wait">Erst die Pause ablaufen lassen – dann geht es weiter.</p>' : '';
  const stp = (key, v, step, unit) => `<div class="stp"><button data-a="stp" data-k="${key}" data-d="${-step}">−</button><label><input type="number" inputmode="decimal" value="${v}" data-c="win" data-k="${key}"><small>${unit}</small></label><button data-a="stp" data-k="${key}" data-d="${step}">＋</button></div>`;
  let body, act;
  const nxt = `<button class="btn big" data-a="wnext">${nextOpen(c.i) < 0 ? 'Training abschließen' : 'Nächste Übung'}</button>`;
  // Gewicht bei Körpergewicht-Übungen erst auf Wunsch zeigen
  const bw = ['none', 'bar', 'dip', 'ring'].includes(e.e), showW = !bw || (c.in && c.in.w > 0) || U.wW === c.i;
  if (it.skip) { body = `<p class="ok skp">Übersprungen</p><button class="btn" data-a="wsk" data-i="${c.i}">Doch machen</button>`; act = nxt; }
  else if (k < 0) { body = `<p class="ok">Alle Sätze erledigt ✓</p>`; act = nxt; }
  else if (it.t && it.man && !c.hold) { const m = isMin(it); body = `<div class="stps one">${stp('v', m ? Math.round(c.in.v / 6) / 10 : c.in.v, m ? 1 : 5, m ? 'Minuten' : 'Sekunden')}</div>${wait}`; act = `<button class="btn big" data-a="setdone"${lock}>${sd ? SIDE[sd] + ' fertig ✓' : 'Satz fertig ✓'}</button>`; }
  else if (it.t) { body = `<div class="clock ${c.hold ? 'run' : ''}"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><circle id="ring" cx="60" cy="60" r="54" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><b id="hold">${fmt(it.tgt)}</b><small id="holdmsg">Ziel ${tgt(it)}</small></div>
      ${c.hold ? '' : `${wait}<button class="btn ghost" data-a="hskip"${lock}>Ohne Timer abhaken (${tgt(it)})</button>`}`;
    act = c.hold ? `<button class="btn big stop" data-a="hstop" id="hbtn">Stopp &amp; eintragen</button>` : `<button class="btn big" data-a="hstart"${lock}>${IC.play} Timer starten${sd ? ' · ' + SIDE[sd] : ''}</button>`; }
  else if (c.pace) { body = `<div class="pace"><b id="prep">0</b><small>von ${c.in.v} Wdh · Tempo ${it.tempo}</small><strong id="pph">Bereit machen …</strong><div class="pbar"><i id="pbar"></i></div></div>`; act = `<button class="btn big stop" data-a="pstop" id="pbtn">Abbrechen</button>`; }
  else { body = `<div class="stps${showW ? '' : ' one'}">${stp('v', c.in.v, 1, 'Wiederholungen')}${showW ? stp('w', kg(c.in.w).replace(',', '.'), 2.5, bw ? 'kg Zusatzgewicht' : 'kg') : ''}</div>${showW ? '' : '<button class="lnk wadd" data-a="wshow">＋ Zusatzgewicht</button>'}${wait}${it.tempo ? `<button class="btn ghost" data-a="setdone"${lock}>Ohne Takt abhaken ✓</button>` : ''}`;
    act = it.tempo ? `<button class="btn big" data-a="pstart"${lock}>${IC.play} Im Takt · ${it.tempo}</button>` : `<button class="btn big" data-a="setdone"${lock}>${sd ? SIDE[sd] + ' fertig ✓' : 'Satz fertig ✓'}</button>`; }
  // Satzreihe: erledigt ✓, aktuell ●, offen ○
  const row = it.skip ? '' : `<div class="sets">${it.sets.map((x, i) => x.done ? `<button class="sc ok" data-a="undo" data-i="${done.indexOf(x)}" aria-label="Satz ${i + 1} zurücknehmen"><small>${i + 1}</small>✓ ${sdl(x)}${it.t ? fmt(x.v) : x.v}${x.w ? `<em>${kg(x.w)} kg</em>` : ''}</button>` : `<span class="sc${i === k ? ' cur' : ''}"><small>${i + 1}</small>${i === k ? '●' : '○'} ${it.t ? fmt(it.tgt) : it.tgt}</span>`).join('')}</div>`;
  return `<header class="hd w"><button class="ic" data-a="wquit" aria-label="Training minimieren">${IC.down}</button><h1>${esc(c.name)}</h1><button class="chip ovb" data-a="wov">${IC.grid} Übersicht</button><b id="wclock">${fmt((Date.now() - c.start) / 1000)}</b></header>${progBar(c)}
    <div class="dots">${c.items.map((x, i) => `<button data-a="wjump" data-i="${i}" class="${i === c.i ? 'on' : ''} ${x.skip ? 'sk' : setIdx(x) < 0 ? 'dd' : ''}">${i + 1}</button>`).join('')}</div>
    <div id="rest" class="rest"${resting() ? '' : ' style="display:none"'}><div><small>Pause</small><b id="restt">0:00</b></div><div class="rbar"><i id="restbar"></i></div><button data-a="rsub">−15 s</button><button data-a="radd">+15 s</button>${S.profile.strict ? '' : '<button data-a="rskip">Weiter</button>'}</div>
    <section class="wcard">${media(e, 'anim')}
      <small class="cnt">${it.warm ? 'Aufwärmen · ' : c.del ? 'Erholungswoche · ' : c.circ ? 'Zirkel · ' : ''}Übung ${c.i + 1} von ${n}${it.up ? ` <em class="upc">↑ Steigerung ${it.up}</em>` : ''}${gt ? ` <em class="upc ssc">⛓ ${grpName(gt[2])} ${gt[0]} · ${gt[1]}/${gt[2]}${gq && gq.j !== c.i ? ` · danach ${esc(X(c.items[gq.j].ex).n)}${gq.wrap ? ' (neue Runde)' : ''}` : ''}</em>` : ''}</small><div class="wtit"><h2 data-a="ex" data-id="${e.id}">${esc(e.n)}</h2>${k >= 0 && !it.skip ? `<button class="ic" data-a="wedit" data-i="${c.i}" aria-label="Übung anpassen" title="Anpassen">✎</button><button class="ic" data-a="wvars" data-i="${c.i}" aria-label="Übung tauschen" title="Tauschen">⇄</button>` : ''}</div><p class="cue">${esc(e.h || '')}</p>
      ${k >= 0 && !it.skip && !c.hold && !c.pace ? `<div class="ease"><button class="chip" data-a="wease" data-d="-1">Zu schwer</button><button class="chip" data-a="wease" data-d="1">Zu leicht</button><button class="chip" data-a="wtip">ⓘ Technik</button>${CHECK.supported(e) ? `<button class="chip chkc" data-a="chk" data-id="${e.id}">📹 Technik-Check</button>` : ''}</div>` : ''}
      <div class="setline"><b>${k < 0 ? '' : sd ? `${(c.circ && !it.warm) || gt ? 'Runde' : 'Satz'} ${Math.floor(k / 2) + 1} von ${nSets(it)} · <em class="side">${SIDE[sd]}</em>` : `${(c.circ && !it.warm) || gt ? 'Runde' : 'Satz'} ${k + 1} von ${it.sets.length}`}</b><span>Ziel ${tgt(it)}${l ? ' · zuletzt ' + (it.t ? fmt(Math.max(...l.map((x) => x.v))) : l.map((x) => sdl(x) + x.v).join('/') + (l[0].w ? ' @ ' + kg(l[0].w) + ' kg' : '')) : ''}</span></div>
      ${row}${k >= 0 && !it.skip && !c.hold && !c.pace ? guideBox(c.i) : ''}${body}
      <div class="done">${k >= 0 ? `<button class="chip" data-a="addset">＋ Satz</button>` : ''}<button class="chip" data-a="wedit" data-i="${c.i}">✎ Anpassen</button>${k >= 0 && !it.skip ? `<button class="chip" data-a="wvars" data-i="${c.i}">⇄ Tauschen</button>` : ''}<button class="chip" data-a="wend">Training beenden</button></div>
    </section>
    <footer class="wbar"><button class="ic" data-a="wprev" aria-label="Vorige Übung" ${c.i ? '' : 'disabled'}>${IC.left}</button>${act}<button class="ic" data-a="wskip" aria-label="Übung überspringen">${IC.right}</button></footer>`;
};
// ---------- Übersicht über das laufende Training: Übungen im Kreis ----------
const itState = (x, i, c) => x.skip ? 'sk' : setIdx(x) < 0 ? 'dd' : (i === c.i ? 'on' : '') + (free(x) ? ' inpz' : lockOn() && busy(x) ? ' inpb' : '');
/** Während der Pause gut startbar: offene Übung ohne gemeinsame Muskeln mit der Pausen-Übung (in der Übersicht dezent grün gestrichelt). */
const free = (x) => { const c = cur(); return resting() && !!c.restEx && !x.skip && setIdx(x) >= 0 && overlap(X(x.ex), X(c.restEx)) === 0; };
PAGES.wover = () => {
  const c = cur(); if (!c) return PAGES.home();
  const n = c.items.length, dn = c.items.filter((x) => !x.skip && setIdx(x) < 0).length, R = n > 10 ? 43 : 40, sz = n <= 6 ? 26 : n <= 9 ? 21 : n <= 12 ? 17 : 14;
  const sets = (x) => `${nDone(x)}/${nSets(x)}`;
  const left = (x) => { const d = nDone(x), o = nSets(x) - d; return `${d} von ${nSets(x)} Sätzen${isU(x) ? ' je Seite' : ''} · ${o ? o + ' übrig' : 'fertig ✓'}`; };
  const fresh = c.items.every((x) => !x.sets.some((s) => s.done)), rs = resting();
  // Mitte: während der Pause groß der Pausen-Timer, sonst Fortschritt und Weiter-Knopf.
  // Außen der Fortschritt in Prozent (Sätze), innen während der Pause der Pausen-Timer, sonst Prozent und Weiter-Knopf.
  const pc = pctDone(c), pg = `<svg class="pgr" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="48" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - pc}"${pc ? '' : ' opacity="0"'}/></svg>`;
  const mid = rs ? `<div class="rc rp">${pg}<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle id="restring" cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/></svg><span>Pause</span><b id="restc">${fmt((c.rest - Date.now()) / 1000)}</b><em class="pct">${pc} % erledigt</em><div><button data-a="rsub">−15</button><button data-a="radd">+15</button>${S.profile.strict ? '' : `<button class="rgo" data-a="wback" aria-label="Weiter mit Übung ${c.i + 1}">▶</button>`}</div></div>`
    : `<button class="rc pgc" data-a="wback">${pg}<b>${pc}<small>%</small></b><span>${dn} von ${n} Übungen</span><u>${fresh ? `Start mit ${c.i + 1} ▶` : setIdx(c.items[c.i]) >= 0 ? `Weiter mit ${c.i + 1} ▶` : 'Weiter ▶'}</u></button>`;
  const gts = c.circ ? {} : grpTags(c.items);
  const ov = ovMode(), ovb = (k, t) => `<button class="${ov === k ? 'on' : ''}" data-a="wovm" data-k="${k}">${t}</button>`;
  return `<header class="hd w"><button class="ic" data-a="wback">‹</button><h1>${esc(c.name)}</h1><b id="wclock">${fmt((Date.now() - c.start) / 1000)}</b></header>${progBar(c)}
    <div class="ring" style="--sz:${sz}%">${c.items.map((x, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return `<button class="rn ${itState(x, i, c)}" style="left:${50 + Math.cos(a) * R}%;top:${50 + Math.sin(a) * R}%" data-a="wo" data-i="${i}">${media(X(x.ex), '', 1)}<i>${i + 1}</i><em>${x.skip ? '–' : sets(x)}</em></button>`; }).join('')}
      ${mid}</div>
    <p class="hint">Tippe eine Übung an: Dort startest du sie, änderst Sätze, Wiederholungen, Gewicht, Pause und Takt, tauschst sie aus, überspringst oder ziehst vor. Übungen für eine andere Körperregion passen gut in eine Pause – sie sind grün gestrichelt umrandet. Übungen für dieselben Muskeln oder dieselbe Region (z. B. Beine nach Pistol Squats) sind gesperrt, bis die Pause vorbei ist.</p>
    <p class="ovl">Zurück zur Übersicht nach …</p><div class="seg sm">${ovb('set', 'jedem Satz')}${ovb('ex', 'jeder Übung')}${ovb('no', 'nie')}</div>
    <p class="hint">${ov === 'set' ? 'Für Supersätze: nach jedem Satz hierher und die nächste Übung frei wählen, z. B. abwechselnd 1 und 2.' : ov === 'ex' ? 'Ist eine Übung fertig, wählst du hier, womit es weitergeht.' : 'Das Training läuft der Reihe nach durch.'}</p>
    <ol class="olist">${c.items.map((x, i) => `<li class="${itState(x, i, c)}${gts[i] ? ' ing' : ''}"><div data-a="wo" data-i="${i}"><b>${i + 1}. ${esc(X(x.ex).n)}${gts[i] ? ` <em class="gtag">⛓ ${gts[i][0]}${gts[i][1]}</em>` : ''}</b><small>${x.skip ? 'übersprungen' : `${free(x) ? '<em class="frt">geht in der Pause</em> · ' : lockOn() && busy(x) ? '<em class="bkt">🔒 erst nach der Pause</em> · ' : ''}${left(x)} · ${tgt(x)}${x.w0 ? ' · ' + kg(x.w0) + ' kg' : ''}`}</small></div><button class="ic" data-a="wedit" data-i="${i}" aria-label="Übung anpassen">✎</button><button class="ic" data-a="wmv" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'}>↑</button><button class="ic" data-a="wmv" data-i="${i}" data-d="1" ${i < n - 1 ? '' : 'disabled'}>↓</button></li>`).join('')}</ol>
    <button class="btn ghost" data-a="wadd">＋ Übung hinzufügen</button>
    <footer class="wf"><button class="btn ghost" data-a="wend">Training beenden</button></footer>`;
};
function woSheet(i) {
  const c = cur(), it = c.items[i], e = X(it.ex), open = it.sets.filter((x) => !x.done).length, dn = it.sets.length - open, ns = nSets(it), own = ['none', 'bar', 'dip', 'ring'].includes(e.e);
  const row = (k, label, val, step) => `<div class="mrow"><span>${label}</span><div class="stp sm"><button data-a="wmod" data-i="${i}" data-k="${k}" data-d="${-step}">−</button><label><b>${val}</b></label><button data-a="wmod" data-i="${i}" data-k="${k}" data-d="${step}">＋</button></div></div>`;
  U.wo = i;
  openSheet(`${media(e, 'anim')}<h2>${esc(e.n)}</h2><div class="chips">${tags(e)}</div><p class="cue">${esc(e.h || '')}</p>
    ${it.skip || !open ? '' : blocked(it) ? `<button class="btn big" id="wgob" data-a="wgo" data-i="${i}" disabled>Start nach der Pause · <span id="restw">${fmt((c.rest - Date.now()) / 1000)}</span></button><p class="hint">Gleiche Muskeln bzw. Körperregion wie ${esc(X(c.restEx || it.ex).n)} – erst die Pause ablaufen lassen.</p>`
      : `<button class="btn big" data-a="wgo" data-i="${i}">Jetzt diese Übung ▶</button>${resting() ? '<p class="hint">Andere Muskeln als die letzte Übung – geht auch während der Pause.</p>' : ''}`}
    ${row('sets', `Sätze${isU(it) ? ' <small>je Seite</small>' : ''}${dn ? ` <small>(${isU(it) ? nDone(it) : dn} erledigt)</small>` : ''}`, ns, 1)}
    ${it.t ? row('tgt', 'Dauer je Satz', fmt(it.tgt), isMin(it) ? 60 : 5) : row('tgt', 'Wiederholungen', it.tgt, 1)}
    ${it.t ? '' : row('w', own ? 'Zusatzgewicht' : 'Gewicht', kg(it.w0 || 0) + ' kg', 2.5)}
    ${row('rest', `Pause danach <small>${LOAD[loadOf(e, (plan(S.active) || {}).lvl || S.profile.lvl || 2)][0]}</small>`, fmt(it.rest || 0), 15)}
    ${it.skip || !open ? '' : guideBox(i, 1)}
    ${it.chg && !c.del && pitOf(it) ? `<button class="btn ghost" data-a="wkeep" data-i="${i}">Änderungen auch im Plan speichern</button>` : ''}
    <div class="row">${i ? `<button class="btn ghost" data-a="wmv" data-i="${i}" data-d="-1">↑ Früher</button>` : ''}${i < c.items.length - 1 ? `<button class="btn ghost" data-a="wmv" data-i="${i}" data-d="1">↓ Später</button>` : ''}</div>
    ${open && !it.skip ? `<button class="btn ghost" data-a="wvars" data-i="${i}">⇄ Übung tauschen</button>` : ''}
    <button class="btn ghost" data-a="wsk" data-i="${i}">${it.skip ? 'Doch machen' : 'Heute überspringen'}</button>`);
}
// ---------- Übung im laufenden Training tauschen (v2.36) ----------
/** Eintrag im Plan-Tag, aus dem die Übung kommt (nicht beim Aufwärmen). */
const pitOf = (it) => { const c = cur(), p = plan(c.plan), d = p && p.days[c.di]; return it.warm || !d ? null : d.items.find((x) => x.ex === it.ex); };
/** Ähnliche Übungen mit vorhandenen Geräten: gleicher Hauptmuskel, bevorzugt gleiches Bewegungsmuster und gleiche Stufe. */
function similar(id) {
  const e = X(id), m = musclesOf(e).p, vs = variantsOf(id), have = new Set([...eqHave(), ...(S.profile.set ? eqOf(S.profile.set, S.profile.extra || []) : [])]), used = cur().items.map((x) => x.ex);
  return all().filter((x) => x.id !== id && !vs.includes(x.id) && !used.includes(x.id) && (x.p === 'physio') === (e.p === 'physio') && (x.p === 'mob') === (e.p === 'mob') && canDo(x, have))
    .map((x) => [musclesOf(x).p.filter((k) => m.includes(k)).length * 2, x]).filter(([n]) => n).map(([n, x]) => [n + (x.p === e.p ? 3 : 0) - Math.abs(x.l - e.l), x]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([, x]) => x);
}
function swapSheet(i) {
  const it = cur().items[i], e = X(it.ex), pit = pitOf(it), dn = nDone(it), l = similar(it.ex), at = (v) => `data-a="swap" data-k="wo" data-i="${i}" data-id="${v}"`;
  if (!pit) U.swp = 0;
  openSheet(`<h2>Übung tauschen</h2><p class="hint">Statt <b>${esc(e.n)}</b>.${dn ? ` ${dn === 1 ? 'Dein erledigter Satz bleibt' : `Deine ${dn} erledigten Sätze bleiben`} gespeichert, die neue Übung übernimmt den Rest.` : ' Die Zahl der Sätze bleibt.'}</p>
    ${pit ? `<div class="seg sm"><button data-a="swperm" data-i="${i}" data-v="0" class="${U.swp ? '' : 'on'}">Nur heute</button><button data-a="swperm" data-i="${i}" data-v="1" class="${U.swp ? 'on' : ''}">Auch im Plan</button></div>` : ''}
    <button class="btn ghost" data-a="wlib" data-i="${i}">Alle Übungen durchsuchen</button>
    ${varList(it.ex, at)}
    ${l.length ? `<h3>Ähnliche Übungen</h3><p class="hint">Gleicher Hauptmuskel, passend zu deinen Geräten.</p><div class="vars">${l.map((x) => `<button class="ex" ${at(x.id)}>${media(x)}<span><b>${esc(x.n)}</b><small>${EQ[x.e]} · ${LVL[x.l]}</small></span><i>›</i></button>`).join('')}</div>` : ''}
    <button class="btn ghost" data-a="close">Abbrechen</button>`);
}
/** Übung an Stelle i ersetzen. Erledigte Sätze bleiben als eigener Eintrag davor stehen. Rückgabe: neue Stelle oder -1. */
function swapWo(i, id) {
  const c = cur(), it = c.items[i], e = X(id), open = it.sets.filter((x) => !x.done), dn = it.sets.length - open.length;
  if (!open.length || it.ex === id) return -1;
  if (dn && open[0].sd === 'r') { toast('Erst die rechte Seite fertig machen'); return -1; }
  const pl = plan(c.plan), pit = U.swp ? pitOf(it) : null, snap = JSON.stringify([c.items, c.i]), psnap = pit && JSON.stringify(pit);
  const near = variantsOf(it.ex).includes(id), n = defItem(e, (pl && pl.lvl) || 2, 'acc', (pl && pl.goal) || 'muskel'), min = isMin(it) || isMin(n), keep = !n.t === !it.t && !min, ls = lastSets(id, 0);
  const x = { ex: id, t: n.t, tgt: keep ? it.tgt : n.tgt, rest: near ? it.rest : n.rest, w0: near && X(it.ex).e === e.e ? it.w0 : (ls && ls[ls.length - 1].w) || n.w || 0, up: '', tempo: near && !n.t ? it.tempo || '' : '', ss: it.ss || 0, ...(it.warm ? { warm: 1 } : {}), ...(dn || it.part ? { part: 1 } : {}) };
  counted(x); x.sets = mkSets(isU(it) ? open.length / 2 : open.length, x.tgt, x.w0, isUni(e));
  if (pit) { pit.ex = id; pit.t = x.t; pit.tgt = x.tgt; pit.w = x.w0; pit.rest = x.rest; delete pit.alt; delete pit.man; delete pit.tempo; if (x.alt) pit.alt = x.alt; setGuide(pit, x); }
  const me = c.items[c.i] === it ? x : c.items[c.i]; c.items[i] = x;
  if (dn) { const a = grp(c.items, i)[0]; it.sets = it.sets.filter((q) => q.done); it.ss = 0; c.items.splice(a, 0, it); }
  c.i = c.items.indexOf(me); if (me === x) seek(c.i);
  save(); toast(`Getauscht: ${e.n}${pit ? ' (auch im Plan)' : ''} · Rückgängig`, () => { if (S.cur !== c) return; [c.items, c.i] = JSON.parse(snap); if (pit) { Object.keys(pit).forEach((k) => delete pit[k]); Object.assign(pit, JSON.parse(psnap)); } seek(c.i); save(); closeSheet(); render(); });
  return c.items.indexOf(x);
}
const RPE = ['', 'sehr leicht', 'sehr leicht', 'leicht', 'leicht', 'mittel', 'mittel', 'anstrengend', 'hart', 'sehr hart', 'alles gegeben'];
PAGES.finish = () => {
  const c = cur(); if (!c) return PAGES.home();
  c.end = c.end || Date.now(); c.rpe = c.rpe || 6;
  const n = c.items.reduce((a, it) => a + it.sets.filter((x) => x.done).length, 0), ns = c.items.reduce((a, it) => a + nDone(it), 0);
  return head('Geschafft!') + `<div class="confetti">${[...Array(26)].map((_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.12}s;background:${[accent()[2], '#ffd166', '#3ddc97', '#6cc4ff', '#f3f5f9'][i % 5]};transform:rotate(${i * 47}deg)"></i>`).join('')}</div><section class="hero fin"><div class="logo">✓</div><h2>${esc(c.name)}</h2><p>${dur((c.end - c.start) / 1000)} · ${ns} Sätze</p></section>
    <section class="card"><h3>Wie anstrengend war es? ${q('rpe')}</h3><div class="rpe">${[...Array(10)].map((_, i) => `<button data-a="rpe" data-v="${i + 1}" class="${c.rpe === i + 1 ? 'on' : ''}">${i + 1}</button>`).join('')}</div><p class="hint" id="rpet">${c.rpe} – ${RPE[c.rpe]}</p></section>
    <section class="card"><h3>Notiz</h3><textarea data-c="note" placeholder="Wie lief es? Schlaf, Form, Schmerzen, Besonderes …">${esc(c.note || '')}</textarea></section>
    <button class="btn big" data-a="wsave" ${n ? '' : 'disabled'}>Einheit speichern</button><button class="btn ghost" data-a="resume">Zurück ins Training</button><button class="btn ghost danger" data-a="wdrop">Verwerfen</button>`;
};
function saveWorkout() {
  const c = cur(), s = { id: 's' + c.start.toString(36), date: c.start, plan: c.pname, name: c.name, dur: Math.round((c.end - c.start) / 1000), rpe: c.rpe, note: (c.note || '').trim(), items: c.items.map((it) => ({ ex: it.ex, t: it.t, ...(it.warm ? { warm: 1 } : {}), sets: it.sets.map((x) => ({ v: x.v, w: x.w, done: x.done, ...(x.sd ? { sd: x.sd } : {}) })) })) };
  s.kcal = ST.kcal(s, bodyOf(), BY);
  const prs = s.items.filter((it) => { if (it.warm) return false; const m = ST.metric(it, BY[it.ex]), old = ST.series(S.log, it.ex, BY); return m && old.length && old[0].unit === m.unit && m.v > Math.max(...old.map((x) => x.v)) * 1.001; }).map((it) => X(it.ex).n);
  chCheck(); const b0 = ST.badges(S.log, S.chs).filter((x) => x.got).map((x) => x.id);
  S.log.push(s); chCheck();
  const nb = ST.badges(S.log, S.chs).filter((x) => x.got && !b0.includes(x.id));
  const p = plan(c.plan);
  if (p) { p.next = (c.di + 1) % p.days.length; const d = p.days[c.di]; if (d && !c.del) c.items.forEach((it) => { const pi = it.warm ? null : d.items.find((x) => x.ex === it.ex), ds = it.sets.filter((x) => x.done); if (pi && !it.t && ds.length) pi.w = ds[ds.length - 1].w; if (pi && it.up && ds.length >= pi.sets && ds.every((x) => x.v >= it.tgt)) pi.tgt = it.tgt; }); }
  S.cur = null; save(); beep([523, 659, 784]);
  go('session', { id: s.id });
  toast(nb.length ? `${nb[0].i} Abzeichen: ${nb[0].n}` : prs.length ? '🏆 Neuer Bestwert: ' + prs.slice(0, 2).join(', ') : `Gespeichert · ${s.kcal} kcal`);
}

// Uhr, Pause und Halte-Timer laufen über Zeitstempel – so stimmen sie auch nach einem App-Wechsel.
function tick() {
  if (U.tt) ONB.ttTick();
  const c = cur(); if (!c || (U.page !== 'workout' && U.page !== 'wover')) return;
  const now = Date.now(), cl = $('#wclock'); if (cl) cl.textContent = fmt((now - c.start) / 1000);
  const r = $('#rest'), rc = $('#restc'), rw = $('#restw');
  if (c.rest && (rc || rw)) {
    const left = Math.max(0, (c.rest - now) / 1000);
    if (rc) { rc.textContent = fmt(Math.ceil(left)); $('#restring').style.strokeDashoffset = 100 - Math.max(0, Math.min(100, left / (c.restAll || 1) * 100)); }
    if (rw) rw.textContent = fmt(Math.ceil(left));
    if (!r) { const s = Math.ceil(left); if (left > 0 && s <= 3 && c.beeped !== s) { c.beeped = s; beep([440], 0.07); } }
  }
  // Übersicht: Pause vorbei → Mitte und offenes Menü neu aufbauen.
  if (!r && c.rest && c.rest <= now) { c.rest = 0; beep([880, 880]); save(); const sh = sheet.querySelector('[data-a=wgo], #wgob'); render(); if (sh && U.wo != null) woSheet(U.wo); }
  if (r) {
    const left = (c.rest - now) / 1000;
    if (c.rest && left > 0) {
      r.style.display = ''; $('#restt').textContent = fmt(Math.ceil(left)); $('#restbar').style.width = Math.max(0, Math.min(100, left / (c.restAll || 1) * 100)) + '%';
      const s = Math.ceil(left); if (s <= 3 && c.beeped !== s) { c.beeped = s; beep([440], 0.07); }
    } else { if (c.rest) { c.rest = 0; beep([880, 880]); buzz([60, 60, 60]); const it = c.items[c.i]; say('Weiter mit ' + X(it.ex).n + (setIdx(it) > 0 ? ', Satz ' + (setIdx(it) + 1) : '')); save(); if (lockOn() && U.page === 'workout') return render(); } r.style.display = 'none'; }
  }
  const pp = $('#pph');
  if (pp && c.pace) {
    const it = c.items[c.i], el = (now - c.pace) / 1000;
    if (el < 0) { const s = Math.ceil(-el); $('#prep').textContent = s; if (c.pb !== -s) { c.pb = -s; beep([440], 0.07); } return; }
    const q = paceAt(it, el), key = q.rep * 3 + q.i;
    if (q.rep >= c.in.v) { c.pace = 0; beep([784, 988]); buzz(40); return logSet(c.in.v); }
    if (c.pb !== key) {
      $('#pbtn').textContent = 'Stopp & eintragen';
      if (q.i === 0 && q.rep > 0) { buzz(15); if (c.in.v - q.rep === 2) say('Noch zwei'); }
      c.pb = key; beep([q.name === 'Hoch' ? 880 : q.name === 'Halten' ? 660 : 520], q.i === 0 ? 0.12 : 0.07);
      pp.className = 'p' + q.name[1];
    }
    $('#prep').textContent = q.rep; pp.textContent = q.name + (q.left > 1 || q.name !== 'Hoch' ? ' · ' + q.left : '');
    $('#pbar').style.width = q.f * 100 + '%';
    return;
  }
  const h = $('#hold');
  if (h && c.hold) {
    const it = c.items[c.i], el = (now - c.hold) / 1000, left = it.tgt - el;
    if (el < 0) { const s = Math.ceil(-el); h.textContent = s; $('#holdmsg').textContent = 'Bereit machen …'; $('#hbtn').textContent = 'Abbrechen'; if (c.hb !== -s) { c.hb = -s; beep([440], 0.07); } return; }
    if (!c.hgo) { c.hgo = 1; beep([880], 0.2); buzz(40); $('#holdmsg').textContent = 'Ziel ' + tgt(it); $('#hbtn').textContent = 'Stopp & eintragen'; }
    if (it.tgt >= 30 && !c.half && left <= it.tgt / 2) { c.half = 1; say('Halbzeit'); }
    h.textContent = left > 0 ? fmt(Math.ceil(left)) : '+' + fmt(-left);
    $('#ring').style.strokeDashoffset = Math.max(0, left / it.tgt * 100);
    const s = Math.ceil(left);
    if (left > 0 && s <= 3 && c.hb !== s) { c.hb = s; beep([440], 0.07); }
    if (left <= 0 && !c.hgoal) { c.hgoal = 1; beep([659, 784, 1047]); buzz([80, 50, 80]); say('Ziel erreicht'); $('#holdmsg').textContent = 'Ziel erreicht! Lang genug.'; h.parentNode.classList.add('goal'); }
  }
}

/** Änderungen aus dem Formular übernehmen: eigene Übung direkt, Bibliotheks-Übung als Abweichung in S.mods (nur geänderte Felder). */
function saveEdit(name) {
  const id = U.neu.edit, e = BY[id]; if (!e) return;
  const f = { n: name, c: $('#nx_c').value, t: +$('#nx_t').value, m: nxGroup(), e: $('#nx_e').value, l: +$('#nx_l').value, h: $('#nx_h').value.trim() }, u = +$('#nx_u').value, mv = nxMove(), anim = U.neu.anim, mu = nxMuOut();
  if (e.own) { Object.assign(e, f, { u }); delete e.m1; delete e.m2; Object.assign(e, mu); if (mv) e.mv = mv; else delete e.mv; if (anim) e.anim = anim; else delete e.anim; }
  else {
    const o = ORIG[id], d = {};
    for (const k in f) if (f[k] !== o[k]) d[k] = f[k];
    if (u !== (isUni(o) ? 1 : 0)) d.u = u;
    if (mv && mv !== moveKeyOf(o)) d.mv = mv;
    const om = musclesOf(o); const same = (a, b) => a.length === b.length && a.every((k) => b.includes(k)); if (mu.m1 && (!same(mu.m1, om.p) || !same(mu.m2, om.s))) Object.assign(d, mu);
    if (anim) d.anim = anim;
    if (Object.keys(d).length) S.mods[id] = d; else delete S.mods[id];
  }
  U.ned = null; reindex(); save(); forget(id); render(); exSheet(id); toast('Änderungen gespeichert');
}

// ---------- Aktionen ----------
const curDay = () => { const p = plan(U.arg.id); return p.days[Math.min(U.arg.day || 0, p.days.length - 1)]; };
/** Seite neu zeichnen und ein offenes Übungs-Menü mitziehen. */
const woDraw = (i) => { save(); const sh = sheet.className; render(); if (sh) woSheet(i); };
const A = {
  tab: (d) => go(d.p), go: (d) => go(d.p, d.id ? { id: d.id, day: +d.day || 0 } : U.page === 'lib' && d.p === 'plan' ? U.arg.pick : {}),
  close: closeSheet, ex: (d) => exSheet(d.id),
  gdo: (d) => { const k = d.k, g = guide(); if (k.startsWith('g_')) return A.gl({ k: k.slice(2) });
    if (k === 'plan') return S.plans.length ? go('plans') : A.wiz(); if (k === 'nut') return go('nutset'); if (k === 'food1' || k === 'food3') return go('food'); if (k === 'weight') return go('profile'); if (k === 'week') return go('week');
    if (k === 'tip') { const p = active(); if (!p || !p.days[0].items[0]) return toast('Erst einen Plan erstellen'); exSheet(p.days[0].items[0].ex); return render(); }
    if (k === 'water' || k === 'sleep') { const el = $('.hl'); return el ? el.scrollIntoView({ behavior: 'smooth', block: 'center' }) : toast('Erst einen Plan erstellen – dann unten bei Gesundheit'); }
    if (gDone(k, g)) return toast('Schon erledigt ✓'); const b = $('[data-a=start]'); b ? b.scrollIntoView({ behavior: 'smooth', block: 'center' }) : toast('Erst einen Plan erstellen'); },
  gend: () => { S.profile.guide.end = 1; save(); render(); toast('Erste Woche ausgeblendet – im Profil neu startbar'); },
  gstart: () => { S.profile.guide = { t0: day0(), done: {} }; save(); go('home'); },
  gl: (d) => { gmark('g_' + d.k); openSheet(`<small class="vt">Kurz erklärt</small><h2>${GLOSS[d.k][0]}</h2><p class="glt">${GLOSS[d.k][1]}</p><button class="btn ghost" data-a="go" data-p="gloss">Alle Begriffe</button>`); if (U.page === 'home') render(); },
  easyoff: () => { S.profile.easy = 0; S.profile.easyAsk = 1; save(); render(); toast('Alle Funktionen sind jetzt sichtbar'); },
  easylater: () => { S.profile.easyAsk = S.log.length + 10; save(); render(); },
  fit: () => { U.fit = { ...(S.profile.fit || {}) }; fitSheet(); },
  fitset: (d) => { U.fit[d.k] = +d.v; fitSheet(); },
  fitok: () => { S.profile.fit = U.fit; S.profile.lvl = rate(U.fit); if (S.wiz) S.wiz.lvl = rate(U.fit); save(); closeSheet(); render(); toast('Stand: ' + LVL[rate(U.fit)]); },
  wtip: () => { const e = X(cur().items[cur().i].ex); openSheet(`<h2>${esc(e.n)}</h2><p>${esc(e.h || '')}</p>${tipHtml(e) || '<p class="hint">Für eigene Übungen gibt es keine Hinweise.</p>'}`); },
  wease: (d) => {
    const c = cur(), it = c.items[c.i], dir = +d.d; if (setIdx(it) < 0) return;
    const snap = JSON.stringify(it), open = it.sets.filter((x) => !x.done), pl = plan(c.plan), pit = pl && pl.days[c.di] && pl.days[c.di].items.find((x) => x.ex === it.ex), old = it.ex;
    let msg;
    if (!it.t && c.in && c.in.w > 0) {
      let w = Math.max(0, Math.round(c.in.w * (dir < 0 ? 0.9 : 1.05) * 2) / 2); if (w === c.in.w) w = Math.max(0, w + dir * 0.5);
      open.forEach((x) => x.w = w); msg = `Gewicht ${dir < 0 ? 'gesenkt' : 'erhöht'}: ${kg(w)} kg`;
    } else {
      const v = it.warm || it.sets.some((x) => x.done) ? null : variant(it.ex, dir, eqHave(), BY);
      if (v && !c.items.some((x) => x.ex === v)) { it.ex = v; it.up = ''; if (pit) pit.ex = v; msg = `Jetzt: ${X(v).n}`; }
      else {
        const st = it.t ? Math.max(5, Math.round(it.tgt * 0.25 / 5) * 5) : 2, nt = Math.max(it.t ? 10 : 1, it.tgt + dir * st);
        if (nt === it.tgt) return toast('Leichter geht es hier nicht – lieber überspringen');
        it.tgt = nt; open.forEach((x) => x.v = nt); msg = `Ziel ${dir < 0 ? 'gesenkt' : 'erhöht'}: ${tgt(it)}`;
      }
    }
    seek(c.i); save(); render();
    toast(msg + ' · rückgängig', () => { c.items[c.i] = JSON.parse(snap); if (pit) pit.ex = old; seek(c.i); save(); render(); });
  },
  wiz: () => { S.wiz = S.profile.freq != null && S.profile.set ? { ...ONB.wizFromProfile(), goal: null } : S.wiz && S.wiz.extra ? { ...S.wiz, step: 0 } : { step: 0, goal: null, focus: null, lvl: S.profile.lvl || 1, days: S.profile.days || 3, set: 'heim', extra: [], eq: [] }; go('wizard'); },
  wstep: (d) => { S.wiz.step = +d.s; render(); main.scrollTop = 0; },
  wgoal: (d) => { const g = GOALS.find((x) => x.id === d.id); Object.assign(S.wiz, { goal: d.id, focus: g.focus.length === 1 ? g.focus[0].id : null, step: 1 }); if (g.focus.length === 1) S.wiz.step = ONB.wizNext(); render(); main.scrollTop = 0; },
  wfocus: (d) => { S.wiz.focus = d.id; S.wiz.step = ONB.wizNext(); render(); main.scrollTop = 0; },
  wrec: (d) => { const w = S.wiz; w[d.k] = d.k === 'rdays' ? +d.v : d.v || null; if (w.rdays >= w.days) w.rdays = 1; render(); },
  wset: (d) => { S.wiz[d.k] = +d.v; render(); },
  weq: (d) => { const w = S.wiz; w.set = d.id; w.eq = eqOf(w.set, w.extra); render(); },
  wtog: (d) => { const w = S.wiz, q = w.extra || (w.extra = []), i = q.indexOf(d.id); i < 0 ? q.push(d.id) : q.splice(i, 1); w.eq = eqOf(w.set, q); render(); },
  wtake: () => { U.draft.days.forEach((x) => x.items.forEach(counted)); S.plans.push(U.draft); S.active = U.draft.id; save(); go('home'); toast('Plan übernommen'); },
  newplan: () => { const p = { id: 'p' + Date.now().toString(36), name: 'Mein Plan', info: 'Eigener Plan', next: 0, days: [{ name: 'Tag 1', items: [] }] }; S.plans.push(p); if (!S.active) S.active = p.id; save(); go('plan', { id: p.id }); },
  pickday: (d) => { active().next = +d.i; save(); render(); },
  eday: (d) => { U.arg.day = +d.i; render(); },
  addday: () => { const p = plan(U.arg.id); p.days.push({ name: 'Tag ' + (p.days.length + 1), items: [] }); U.arg.day = p.days.length - 1; save(); render(); },
  delday: () => { const p = plan(U.arg.id); if (p.days.length < 2) return toast('Ein Plan braucht mindestens einen Tag'); if (!confirm('Diesen Tag löschen?')) return; p.days.splice(U.arg.day || 0, 1); p.next = 0; U.arg.day = 0; save(); render(); },
  prest: () => { const p = plan(U.arg.id), its = p.days.flatMap((d) => d.items), old = its.map((it) => it.rest); its.forEach((it) => { const e = X(it.ex); it.rest = restFor(e, p.lvl || 2, it.main ? 'main' : ['core', 'core_s'].includes(e.p) ? 'core' : 'acc', p.goal || 'muskel'); }); save(); render(); toast('Pausen aller Tage nach Belastung gesetzt – Rückgängig', () => { its.forEach((it, i) => { it.rest = old[i]; }); save(); render(); }); },
  mv: (d) => { const it = curDay().items, i = +d.i, j = i + +d.d; [it[i], it[j]] = [it[j], it[i]]; save(); render(); },
  rm: (d) => { const L = curDay().items, i = +d.i, x = L.splice(i, 1)[0]; save(); render(); if (x) toast(X(x.ex).n + ' entfernt · Rückgängig', () => { L.splice(Math.min(i, L.length), 0, x); save(); render(); }); },
  ss: (d) => { const it = curDay().items[+d.i]; it.ss = it.ss ? 0 : 1; save(); render(); },
  mode: (d) => { const it = curDay().items[+d.i]; it.t = it.t ? 0 : 1; it.tgt = it.t ? (isMin(it) ? 600 : 30) : 10; delete it.alt; noteGuide(it); save(); render(); },
  addex: () => go('lib', { pick: { id: U.arg.id, day: U.arg.day || 0 } }),
  pickex: (d) => { const pk = U.arg.pick;
    if (pk.back) {
      const c = cur(); if (!c) return go('home'); U.f = { ...U.f, q: '', m: '' };
      if (pk.add) { const n = counted(defItem(X(d.id), S.profile.lvl || 2, 'acc', S.profile.goal || 'muskel')), ls = lastSets(d.id, 0), w = (!n.t && ls && ls[ls.length - 1].w) || n.w || 0; c.items.push({ ex: n.ex, t: n.t, tgt: n.tgt, rest: n.rest, w0: w, up: '', tempo: n.tempo || '', ...(n.man ? { man: 1 } : {}), ...(n.alt ? { alt: n.alt } : {}), ss: 0, sets: mkSets(n.sets, n.tgt, w, isUni(X(d.id))) }); save(); go(pk.back); return toast('Für heute hinzugefügt'); }
      if (swapWo(pk.wo, d.id) >= 0) go(pk.back); return;
    } if (pk.past) { if (U.past) U.past.items.push(pastItem(defItem(X(d.id), S.profile.lvl || 2, 'acc', S.profile.goal || 'muskel'))); go('past'); main.scrollTop = main.scrollHeight; return toast('Hinzugefügt'); } const p = plan(pk.id); p.days[pk.day].items.push(counted(defItem(X(d.id), p.lvl || 2, 'acc', p.goal || 'muskel'))); save(); go('plan', pk); toast('Hinzugefügt'); },
  vshare: async () => {
    const c = ST.card(S.log, Date.now(), BY); c.ch = Object.fromEntries(chals().map((x) => [x.id, ST.chalVal(S.log, x, BY)]));
    const code = 'FWV.' + btoa(unescape(encodeURIComponent(JSON.stringify({ n: (S.profile.name || 'Partner').slice(0, 16), d: Date.now(), c }))));
    try { await navigator.clipboard.writeText(code); toast('Vergleichs-Code kopiert'); } catch (e) { prompt('Vergleichs-Code zum Kopieren:', code); }
  },
  vload: () => {
    try {
      const t = $('#vcode').value.trim();
      if (t.startsWith('FWC.')) {
        const c = JSON.parse(decodeURIComponent(escape(atob(t.slice(4))))); if (!CHK[c.k] || !(c.g > 0) || !(c.e > c.a) || (c.k === 'x' && (!BY[c.x] || BY[c.x].own))) throw 0;
        if (c.e < Date.now()) return toast('Diese Herausforderung ist schon vorbei');
        const n = { id: String(c.id).slice(0, 12), k: c.k, g: Math.round(c.g), a: +c.a, e: +c.e, by: String(c.by || '').slice(0, 16) }; if (c.k === 'x') n.x = c.x;
        S.chals = chals().filter((x) => x.id !== n.id).concat(n).slice(-4); save(); toast('Herausforderung angenommen 💪'); return render();
      }
      if (!t.startsWith('FWV.')) throw 0; const d = JSON.parse(decodeURIComponent(escape(atob(t.slice(4))))), c = d.c; if (!c || typeof c.w !== 'number' || typeof c.b !== 'object') throw 0;
      const b = {}; for (const [id, v] of Object.entries(c.b).slice(0, 300)) if (Array.isArray(v) && typeof v[0] === 'number') b[id] = [v[0], String(v[1])];
      const ch = {}; for (const [id, v] of Object.entries(c.ch || {}).slice(0, 8)) ch[id] = +v || 0;
      const p = { n: String(d.n || 'Partner').slice(0, 16), d: +d.d || Date.now(), c: { w: +c.w || 0, m: +c.m || 0, k: +c.k || 0, s: +c.s || 0, t: +c.t || 0, b, ch } };
      S.partners = (S.partners || []).filter((x) => x.n !== p.n).concat(p).slice(-5); save(); toast(p.n + ' geladen'); render();
    } catch (e) { toast('Das ist kein gültiger Code'); }
  },
  cnew: () => {
    const k = $('#chkind').value, g = Math.round(+$('#chg').value); if (!CHK[k] || !(g > 0)) return toast('Bitte ein Ziel eintragen');
    const a = new Date().setHours(0, 0, 0, 0), c = { id: Date.now().toString(36), k, g, a, e: a + 7 * 864e5, by: (S.profile.name || '').slice(0, 16) };
    if (k === 'x') { c.x = $('#chx').value; if (!BY[c.x]) return toast('Bitte eine Übung wählen'); }
    S.chals = chals().concat(c).slice(-4); save(); render(); copy(chCode(c), 'Gestartet – Code kopiert, jetzt verschicken', 'Herausforderungs-Code:');
  },
  cshare: (d) => copy(chCode(chals()[+d.i]), 'Herausforderungs-Code kopiert', 'Herausforderungs-Code:'),
  cdel: (d) => { const L = chals(), i = +d.i, x = L.splice(i, 1)[0]; save(); render(); if (x) toast('Herausforderung entfernt · Rückgängig', () => { L.splice(Math.min(i, L.length), 0, x); save(); render(); }); },
  vdel: (d) => { const L = S.partners, i = +d.i, x = L.splice(i, 1)[0]; save(); render(); if (x) toast('Partner entfernt · Rückgängig', () => { L.splice(Math.min(i, L.length), 0, x); save(); render(); }); },
  pshare: async () => {
    const p = plan(U.arg.id), ids = new Set(p.days.flatMap((d) => d.items.map((i) => i.ex))), code = 'FWP.' + btoa(unescape(encodeURIComponent(JSON.stringify({ p, x: S.custom.filter((e) => ids.has(e.id)) }))));
    try { await navigator.clipboard.writeText(code); toast('Plan-Code kopiert – einfach verschicken'); } catch (e) { prompt('Plan-Code zum Kopieren:', code); }
  },
  pload: () => {
    try {
      const t = $('#pcode').value.trim(); if (!t.startsWith('FWP.')) throw 0; const d = JSON.parse(decodeURIComponent(escape(atob(t.slice(4))))); if (!d.p || !Array.isArray(d.p.days)) throw 0;
      (d.x || []).forEach((e) => { if (!BY[e.id]) S.custom.push(e); }); reindex();
      d.p.days.forEach((x) => x.items = x.items.filter((i) => BY[i.ex]));
      const p = { ...d.p, id: 'p' + Date.now().toString(36), next: 0 }; S.plans.push(p); if (!S.active) S.active = p.id; save(); go('plan', { id: p.id }); toast('Plan geladen');
    } catch (e) { toast('Das ist kein gültiger Plan-Code'); }
  },
  setactive: () => { S.active = U.arg.id; save(); render(); toast('Aktiver Plan gewechselt'); },
  delplan: () => { if (!confirm('Diesen Plan wirklich löschen?')) return; S.plans = S.plans.filter((p) => p.id !== U.arg.id); if (S.active === U.arg.id) S.active = S.plans[0] ? S.plans[0].id : null; save(); go('plans'); },
  fcat: (d) => { U.f.c = d.v; render(); },
  skill: (d) => { S.skills[d.id] ? delete S.skills[d.id] : S.skills[d.id] = 1; save(); render(); },
  newex: () => newExSheet(), nxmus: (d) => { const mu = U.neu.mu, v = ((mu[d.k] || 0) + 1) % 3; delete mu[d.k]; if (v) mu[d.k] = v; nxMus(); forget('_neu'); paintNow(); }, nxpick: (d) => { U.neu.mv = d.k; U.neu.pick = 1; if (U.ned) U.ned.load(moveByKey(d.k)); nxUpdate(); },
  nxedit: () => {
    const n = U.neu; n.m = nxGroup();
    if (U.ned) { U.ned = null; n.anim = null; $('#nx_ed').innerHTML = ''; $('#nx_edit').textContent = '✎ Figur selbst einstellen'; if (!n.made) $('#nx_prev').innerHTML = n.edit ? media(n, 'anim') : ''; return nxUpdate(true); }
    const k = n.made || n.edit ? n.mv : nxMove(); n.anim = n.anim || fromMove(moveByKey(k || 'stand'));
    U.ned = mountEditor($('#nx_ed'), n.anim, (a) => { n.anim = a; }, media(n, 'anim'), { step: 0, capture: CHECK.capture, easy: easy(), mass: +S.profile.kg || 0, mus: nxMusSet });
    $('#nx_edit').textContent = '✕ Eigene Figur verwerfen'; if (n.made) nxUpdate(true); else { $('#nx_prev').innerHTML = ''; nxUpdate(); } $('#nx_ed').scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  edanim: (d) => {
    const e = X(d.id); U.ed = { id: '_ed', m: e.m, anim: fromMove(moveOf(e)) };
    openSheet(`<h2>Animation: ${esc(e.n)}</h2><div id="ed_host"></div><button class="btn big" data-a="edsave" data-id="${e.id}">Animation speichern</button><button class="btn ghost" data-a="ex" data-id="${e.id}">Abbrechen</button><p class="hint">Kastel Sports ${VERSION}</p>`);
    mountEditor($('#ed_host'), U.ed.anim, (a) => { U.ed.anim = a; }, media(U.ed, 'anim'), { capture: CHECK.capture, easy: easy(), mass: +S.profile.kg || 0 });
  },
  edsave: (d) => { const e = BY[d.id]; if (!e || !U.ed) return; if (e.own) { e.anim = U.ed.anim; delete e.mv; } else { const m = S.mods[e.id] = { ...(S.mods[e.id] || {}), anim: U.ed.anim }; delete m.mv; } U.ed = null; reindex(); save(); forget(e.id); render(); exSheet(e.id); toast('Animation gespeichert'); },
  nxmake: () => { if (!nxText()) return toast('Bitte erst Name oder Beschreibung eingeben'); const n = U.neu; n.made = 1; n.pick = 0; $('#nx_make').textContent = '↻ Neu erstellen'; nxUpdate(true); },
  saveex: () => { const n = $('#nx_n').value.trim(); if (!n) return toast('Bitte einen Namen eingeben'); if (!nxMuOut().m1) return toast('Bitte mindestens einen Muskel als Hauptarbeit wählen'); if (U.neu && U.neu.edit) return saveEdit(n); S.custom.push({ id: 'x' + Date.now().toString(36), n, own: 1, p: 'custom', c: $('#nx_c').value, t: +$('#nx_t').value, m: nxGroup(), e: $('#nx_e').value, l: +$('#nx_l').value, u: +$('#nx_u').value, h: $('#nx_h').value.trim(), mv: nxMove(), ...nxMuOut(), ...(U.neu && U.neu.anim ? { anim: U.neu.anim } : {}) }); U.ned = null; reindex(); save(); closeSheet(); render(); toast('Übung gespeichert'); },
  delex: (d) => { if (!confirm('Übung löschen? Sie verschwindet auch aus deinen Plänen.')) return; S.custom = S.custom.filter((e) => e.id !== d.id); S.plans.forEach((p) => p.days.forEach((x) => x.items = x.items.filter((i) => i.ex !== d.id))); reindex(); save(); closeSheet(); render(); },
  editex: (d) => newExSheet(X(d.id)),
  resetex: (d) => { if (!confirm('Original wiederherstellen? Deine Änderungen an dieser Übung gehen verloren.')) return; delete S.mods[d.id]; reindex(); save(); forget(d.id); render(); exSheet(d.id); toast('Original wiederhergestellt'); },
  vars: (d) => varSheet('plan', +d.i), wvars: (d) => { U.swp = 0; swapSheet(+d.i); }, swperm: (d) => { U.swp = +d.v; swapSheet(+d.i); },
  wlib: (d) => { const m = X(cur().items[+d.i].ex).m; U.f = { ...U.f, q: '', c: '', e: '', m: MUS[m] ? m : '' }; go('lib', { pick: { wo: +d.i, back: U.page } }); },
  wadd: () => { U.f = { ...U.f, q: '', c: '', e: '', m: '' }; go('lib', { pick: { add: 1, back: 'wover' } }); },
  wguide: (d) => { const c = cur(), i = +d.i, it = c.items[i], on = +d.v; if (guided(it) === !!on) return; if (it.t) { if (on) delete it.man; else it.man = 1; } else { if (it.tempo) it.tp = it.tempo; it.tempo = on ? it.tp || '2-1-1' : ''; } keepGuide(it); if (i === c.i) { c.hold = 0; c.pace = 0; } woDraw(i); },
  wunit: (d) => { const c = cur(), i = +d.i, it = c.items[i]; if (!it.t === !+d.v) return; if (it.sets.some((x) => x.done)) return toast('Erst möglich, wenn kein Satz abgehakt ist'); convT(it); it.up = ''; it.sets.forEach((x) => { x.v = it.tgt; x.w = it.t ? 0 : it.w0 || 0; }); keepGuide(it, 1); if (i === c.i) seek(i); woDraw(i); },
  wkeep: (d) => { const it = cur().items[+d.i], p = pitOf(it); if (!p) return; if (!it.part) p.sets = nSets(it); p.tgt = it.tgt; p.rest = it.rest; if (!it.t) p.w = it.w0 || 0; it.chg = 0; woDraw(+d.i); toast('Im Plan gespeichert'); },
  swap: (d) => {
    const i = +d.i, e = X(d.id);
    if (d.k === 'plan') { const p = plan(U.arg.id), it = curDay().items[i], old = X(it.ex), n = defItem(e, p.lvl || 2, 'acc', p.goal || 'muskel'); it.ex = e.id; if (n.t !== it.t) { it.t = n.t; it.tgt = n.tgt; } if (old.e !== e.e) it.w = n.w || 0; delete it.alt; delete it.man; counted(it); save(); closeSheet(); render(); }
    else { const j = swapWo(i, e.id); if (j >= 0) { render(); if (U.page === 'workout') closeSheet(); else woSheet(j); } return; }
    toast('Getauscht: ' + e.n);
  },
  stat: (d) => { U.stat = d.k; render(); }, calm: (d) => { const t = main.scrollTop; U.calM = Math.min(0, (U.calM || 0) + +d.d); render(); main.scrollTop = t; }, badge: (d) => toast(d.n + ': ' + d.d), mapr: (d) => { U.mapR = +d.v; render(); },
  pastnew: (d) => { U.past = pastNew(d.d); go('past'); }, padrop: () => { U.past = null; go('stats'); }, pasave: () => pastSave(),
  paxadd: () => go('lib', { pick: { past: 1 } }), paxdel: (d) => { U.past.items.splice(+d.i, 1); render(); },
  pasadd: (d) => { const it = U.past.items[+d.i], l = it.sets[it.sets.length - 1] || { v: it.t ? 30 : 10, w: 0 }; it.sets.push(...(l.sd ? [{ v: l.v, w: l.w, done: 0, sd: 'l' }, { v: l.v, w: l.w, done: 0, sd: 'r' }] : [{ v: l.v, w: l.w, done: 0 }])); render(); },
  pasdel: (d) => { const it = U.past.items[+d.i], k = +d.k, x = it.sets[k]; it.sets.splice(x.sd === 'r' ? k - 1 : k, x.sd ? 2 : 1); if (!it.sets.length) U.past.items.splice(+d.i, 1); render(); },
  parpe: (d) => { U.past.rpe = +d.v; render(); },
  delsession: () => { if (!confirm('Diese Einheit löschen?')) return; S.log = S.log.filter((s) => s.id !== U.arg.id); save(); go('stats'); },
  export: async () => { const t = exportCode(); $('#code').value = t; try { await navigator.clipboard.writeText(t); toast('Code kopiert'); } catch (e) { $('#code').select(); toast('Code markiert – jetzt kopieren'); } },
  import: () => { if (!$('#code').value.trim()) return toast('Erst einen Code einfügen'); if (!confirm('Alle Daten auf diesem Gerät durch den Code ersetzen?')) return; try { importCode($('#code').value.trim()); S.onb = 1; S.ob = null; U.imp = 0; save(); reindex(); applyAccent(); go('home'); toast('Daten geladen'); } catch (e) { toast('Das ist kein gültiger Code'); } },
  reset: () => { if (confirm('Wirklich alle Pläne und den ganzen Verlauf löschen?')) { reset(); reindex(); applyAccent(); go('onb'); } },
  // Training
  start: startWorkout, resume: () => { S.cur.end = 0; go('workout'); },
  stp: (d) => { const c = cur(), f = d.k === 'v' && isMin(c.items[c.i]) ? 60 : 1; c.in[d.k] = Math.max(0, Math.round((+c.in[d.k] + +d.d * f) * 100) / 100); save(); render(); },
  setdone: () => { if (blocked(cur().items[cur().i])) return; beep([784]); buzz(15); logSet(cur().in.v); },
  pstart: () => { if (blocked(cur().items[cur().i])) return; const c = cur(); c.pace = Date.now() + (S.profile.cd === 0 ? 0 : 3000); c.pb = -9; c.rest = 0; say('Tempo ' + c.items[c.i].tempo.split('-').join(' ')); save(); render(); },
  pstop: () => { const c = cur(), it = c.items[c.i], el = (Date.now() - c.pace) / 1000, n = el > 0 ? paceAt(it, el).rep : 0; c.pace = 0; if (n < 1) { save(); return render(); } logSet(n); },
  hstart: () => { if (blocked(cur().items[cur().i])) return; const c = cur(); c.hold = Date.now() + (S.profile.cd === 0 ? 0 : 3000); c.hgoal = 0; c.hb = 0; c.hgo = 0; c.half = 0; c.rest = 0; save(); render(); },
  hstop: () => { const c = cur(); if (Date.now() < c.hold) { c.hold = 0; save(); return render(); } logSet(Math.max(1, Math.round((Date.now() - c.hold) / 1000))); },
  hskip: () => { if (!blocked(cur().items[cur().i])) logSet(cur().items[cur().i].tgt); },
  radd: () => { const c = cur(); if (!c.rest) return; c.rest += 15000; c.restAll += 15; save(); tick(); }, rsub: () => { const c = cur(); if (!c.rest) return; c.rest -= 15000; save(); tick(); }, rskip: () => { if (S.profile.strict) return; cur().rest = 0; save(); if (lockOn()) render(); else tick(); },
  wjump: (d) => { seek(+d.i); save(); render(); },
  wov: () => go('wover'), wback: () => { const c = cur(); if (setIdx(c.items[c.i]) < 0) { const nx = nextOpen(c.i); if (nx >= 0) seek(nx); } go('workout'); },
  // Übung antippen (Kreis oder Liste): Menü mit Einstellungen und „Jetzt diese Übung“ – gesperrt während der Pause, außer andere Muskeln.
  wo: (d) => woSheet(+d.i), wedit: (d) => woSheet(+d.i), wovm: (d) => { S.profile.ov = d.k; save(); render(); }, wgo: (d) => { const it = cur().items[+d.i]; if (blocked(it)) return toast('Erst die Pause ablaufen lassen'); seek(+d.i); save(); go('workout'); },
  wsk: (d) => { const c = cur(), i = +d.i; c.items[i].skip = c.items[i].skip ? 0 : 1; if (i === c.i) seek(i); save(); const sh = sheet.className; render(); if (sh) woSheet(i); },
  wmv: (d) => { const c = cur(), l = c.items, i = +d.i, j = i + +d.d; if (j < 0 || j >= l.length) return; const me = l[c.i]; [l[i], l[j]] = [l[j], l[i]]; c.i = l.indexOf(me); save(); const sh = sheet.className; render(); if (sh) woSheet(j); },
  wmod: (d) => {
    const c = cur(), i = +d.i, it = c.items[i], dv = +d.d, open = it.sets.filter((x) => !x.done);
    if (d.k === 'sets') { const u = isU(it), m = u ? 2 : 1; if (dv > 0) it.sets.push(...mkSets(1, it.tgt, it.w0, u)); else if (open.length >= m && it.sets.length > m) open.slice(-m).forEach((x) => it.sets.splice(it.sets.indexOf(x), 1)); }
    if (d.k === 'tgt') { it.tgt = Math.max(it.t ? 5 : 1, it.tgt + dv); open.forEach((x) => x.v = it.tgt); }
    if (d.k === 'w') { it.w0 = Math.max(0, (it.w0 || 0) + dv); open.forEach((x) => x.w = it.w0); }
    if (d.k === 'rest') it.rest = Math.max(0, (it.rest || 0) + dv);
    it.chg = 1;
    if (i === c.i && !c.hold) seek(i); save(); render(); woSheet(i);
  },
  wprev: () => { seek(cur().i - 1); save(); render(); },
  wskip: () => { const c = cur(), nx = nextOpen(c.i); if (nx < 0 || nx === c.i) return go('finish'); seek(nx); save(); render(); },
  wnext: () => { const nx = nextOpen(cur().i); if (nx < 0) return go('finish'); seek(nx); save(); render(); },
  undo: (d) => { const c = cur(), it = c.items[c.i]; it.sets.filter((x) => x.done)[+d.i].done = 0; it.sets.sort((a, b) => b.done - a.done); seek(c.i); save(); render(); },
  addset: () => { const c = cur(), it = c.items[c.i]; it.sets.push(...mkSets(1, it.tgt, c.in ? c.in.w : it.w0, isU(it))); save(); render(); },
  wend: () => go('finish'), wquit: () => go('home'), wshow: () => { U.wW = cur().i; render(); }, dlt: () => { U.dl = !U.dl; if (!S.profile.hold) render(); },
  rpe: (d) => { cur().rpe = +d.v; save(); render(); },
  wsave: saveWorkout,
  kmerge: () => {
    const t = ($('#kcode') || {}).value; if (!t || !t.trim()) return toast('Erst den Code der alten App einfügen');
    let n; try { n = mergeCode(t.trim()); } catch (e) { return toast('Das ist kein gültiger Sicherungs-Code'); }
    S.profile.kmerged = Date.now(); save(); reindex(); render();
    const parts = [[n.log, 'Training', 'Trainings'], [n.plans, 'Plan', 'Pläne'], [n.checks, 'Fitness-Check', 'Fitness-Checks'], [n.skills, 'Skill-Stufe', 'Skill-Stufen'], [n.custom, 'eigene Übung', 'eigene Übungen']].filter(([x]) => x).map(([x, e, m]) => x + ' ' + (x === 1 ? e : m));
    toast(parts.length ? 'Übernommen: ' + parts.join(', ') : 'Alles war schon da – nichts Neues');
  },
  accent: (d) => { S.profile.accent = d.k; save(); applyAccent(); render(); },
  ftone: (d) => { S.profile.ftone = d.v; setLook(look()); save(); render(); },
  psex: (d) => { S.profile.sex = d.v; if (!S.profile.figSet) { S.profile.fig = d.v; setLook(look()); } save(); render(); },
  pact: (d) => { S.profile.act = +d.v; save(); render(); },
  wdrop: () => { if (confirm('Dieses Training verwerfen?')) { S.cur = null; save(); go('home'); } },
};
const C = {
  pname: (el) => { plan(U.arg.id).name = el.value.trim() || 'Plan'; }, dname: (el) => { curDay().name = el.value.trim() || 'Tag'; },
  padate: (el) => { if (el.value) U.past.date = el.value; }, patime: (el) => { U.past.time = el.value || '18:00'; return 1; },
  patpl: (el) => { pastTpl(U.past, el.value); }, panm: (el) => { U.past.name = el.value; return 1; }, panote: (el) => { U.past.note = el.value; return 1; },
  pamin: (el) => { U.past.min = Math.max(1, Math.min(600, Math.round(+el.value) || 45)); el.value = U.past.min; return 1; },
  pav: (el, d) => { const it = U.past.items[+d.i], x = it.sets[+d.k]; x[d.f] = Math.max(0, parseFloat(el.value.replace(',', '.')) || 0); if (d.f === 'v' && !it.t) x.v = Math.round(x.v); if (x.sd === 'l' && it.sets[+d.k + 1]) it.sets[+d.k + 1][d.f] = x[d.f]; const b = $('[data-a=pasave]'), n = U.past.items.reduce((a, j) => a + j.sets.filter((y) => y.v > 0).length, 0); if (b) { b.disabled = !n; b.textContent = n ? `Eintragen · ${n} ${n === 1 ? 'Satz' : 'Sätze'}` : 'Eintragen'; } return x.sd !== 'l'; },
  myname: (el) => { S.profile.name = el.value.trim().slice(0, 16); return 1; },
  tempo: (el, d) => { const it = curDay().items[+d.i]; if (el.value) it.tempo = el.value; else delete it.tempo; noteGuide(it); return 1; },
  pman: (el, d) => { const it = curDay().items[+d.i]; if (el.value) it.man = 1; else delete it.man; noteGuide(it); return 1; },
  wtempo: (el, d) => { const it = cur().items[+d.i]; it.tempo = it.tp = el.value; keepGuide(it); woDraw(+d.i); return 1; },
  item: (el, d) => { const it = curDay().items[+d.i]; let v = Math.max(0, parseFloat(el.value.replace(',', '.')) || 0); if (d.k === 'tgt' && isMin(it)) v *= 60; if (d.k === 'sets') v = Math.max(1, Math.min(20, Math.round(v))); it[d.k] = v; },
  filter: (el, d) => { U.f[d.k] = el.value; $('#liblist').innerHTML = libList(); return 1; },
  kg: (el) => { const v = parseFloat(el.value.replace(',', '.')); if (!(v > 0)) { el.value = S.profile.kg; return 1; } S.profile.kg = Math.max(30, Math.min(250, v)); const w = S.weights = S.weights || [], t = new Date().toDateString(); if (w.length && new Date(w[w.length - 1].d).toDateString() === t) w.pop(); w.push({ d: Date.now(), kg: S.profile.kg }); },
  dcirc: (el) => { curDay().circ = el.checked ? 1 : 0; }, del: (el) => { S.profile.del = el.checked ? ST.weekStart(Date.now()) + 7 * 864e5 : 0; },
  note: (el) => { if (cur()) cur().note = el.value; return 1; }, sound: (el) => { S.profile.sound = el.checked ? 1 : 0; }, fig: (el) => { S.profile.fig = el.value; S.profile.figSet = 1; delete S.profile.fhair; setLook(look()); save(); render(); return 1; }, figp: (el, d) => { S.profile[d.k] = el.type === 'checkbox' ? (el.checked ? 1 : 0) : el.value; setLook(look()); save(); render(); return 1; }, pset: (el, d) => { S.profile[d.k] = el.checked ? 1 : 0; if (d.k === 'voice' && el.checked) say('Sprachansagen sind an'); if (d.k === 'en') { reindex(); save(); render(); return 1; } if (d.k === 'easy') { save(); render(); toast(el.checked ? 'Einsteiger-Modus an' : 'Alle Funktionen sichtbar'); } return 1; },
  win: (el, d) => { const c = cur(), v = Math.max(0, parseFloat(el.value.replace(',', '.')) || 0); c.in[d.k] = d.k === 'v' && isMin(c.items[c.i]) ? Math.round(v * 60) : v; return 1; },
};
document.addEventListener('click', (ev) => {
  if (ev.target === sheet) return closeSheet();
  const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
  A[el.dataset.a](el.dataset, el);
});
document.addEventListener('change', (ev) => { const el = ev.target, k = el.dataset.c; if (el.id === 'chkind') { $('#chg').value = el.selectedOptions[0].dataset.g; $('#chx').hidden = el.value !== 'x'; return; } if (el.id === 'chx') return; if (el.id === 'nx_m') return nxUpdate(); if (!k || k === 'q' || k === 'nxd') return; const keep = C[k](el, el.dataset); save(); if (!keep && k !== 'pname' && k !== 'dname') render(); });
document.addEventListener('input', (ev) => { if (ev.target.id === 'nx_n' || ev.target.id === 'nx_h') nxUpdate(); if (ev.target.dataset.c === 'q') { U.f.q = ev.target.value; $('#liblist').innerHTML = libList(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (['workout', 'wover', 'finish'].includes(U.page)) wake(true); });
window.addEventListener('pagehide', save);

CHECK.install({ A, X, esc, toast, openSheet, closeSheet, render, save, beep, cur, logSet, setInfo: (it) => { const k = setIdx(it); return k < 0 ? '' : `Satz ${(isU(it) ? Math.floor(k / 2) : k) + 1} von ${nSets(it)} · Ziel ${tgt(it)}`; } });
ONB.install({ PAGES, A, C, esc, head, go, render, save, toast, openSheet, closeSheet, media, X, fmt, beep, U: () => U, GOALS, LVL, main, sheet });
ME.install({ PAGES, A, C, esc, head, go, render, save, toast, openSheet, closeSheet, GOALS, LVL });
EAT.install({ IC, boost: ME.boost, boostNote: ME.boostNote, GLOSS, glrow, easy, PAGES, A, C, esc, head, go, render, save, toast, openSheet, closeSheet, bars, buzz, beep, slide, copy, U: () => U });
load(); reindex(); applyAccent();
if (S.profile.easy == null) { S.profile.easy = S.log.length || S.plans.length ? 0 : 1; if (S.profile.easy) S.profile.guide = { t0: day0(), done: {} }; }
if (!S.onb) { if (S.plans.length || S.log.length) S.onb = 1; else U.page = S.ob && S.ob.mode === 'check' ? 'check' : 'onb'; }
if (S.cur) U.page = 'workout';
render(); setInterval(tick, 200); const finder = (id) => id === '_neu' ? U.neu : id === '_map' ? U.map : id === '_fig' ? U.fig : id === '_ed' ? U.ed : BY[id];
// Wischen im Training: links = nächste Übung, rechts = vorherige
let sw = null;
main.addEventListener('touchstart', (ev) => { sw = U.page === 'workout' && ev.touches.length === 1 && !ev.target.closest('canvas, input, .stp, .rest') ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null; }, { passive: true });
main.addEventListener('touchend', (ev) => {
  if (!sw || !cur() || cur().hold) return; const t = ev.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y; sw = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > 45) return; const c = cur(), j = c.i + (dx < 0 ? 1 : -1); if (j < 0 || j >= c.items.length) return;
  seek(j); save(); render(); const w = $('.wcard'); if (w) w.style.animation = `${dx < 0 ? 'fromR' : 'fromL'} .22s ease both`;
}, { passive: true });
figInit(finder); initBody(finder, look());
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then((r) => { r.update(); const had = !!navigator.serviceWorker.controller; let re = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (re || !had || S.cur) return; if (sheet.className === 'on' || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return toast('Neue Version – tippen zum Laden', () => location.reload()); re = true; location.reload(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
window.FW = { S: () => S, go, A, X, all, generate, tick, U: () => U };
