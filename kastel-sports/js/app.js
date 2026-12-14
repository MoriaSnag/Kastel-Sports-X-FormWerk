// Formwerk – Oberfläche. Seiten werden als HTML-Text gebaut, Klicks laufen über data-a.
import { EXERCISES } from './exercises.js';
import { MUS, MUSF, EQ, CAT, ZONE, RLOAD, RMODE, zoneLoad, LVL, EQ_SETS, EQ_EXTRA, eqOf, placeOf, canDo, GOALS, SKILLS, generate, defItem, variantsOf, isUni, musclesOf, inGroup, overlap } from './plans.js';
import * as ST from './stats.js';
import * as LV from './level.js';
import { S, load, save, exportCode, importCode, reset } from './store.js';
import { figure, figInit, guess, moveName, moveOf, moveByKey, moveKeyOf } from './anim.js';
import { initBody, setSex, setLook, SKINS, bodyState, forget, dims, realPose, paintNow } from './body.js';
import { mountEditor, fromMove, setBody } from './editor.js';
setBody({ dims, realPose });

const VERSION = '0.22.0';
/** Aussehen der 3D-Figur aus dem Profil (später: eigene Farben für Haut, Haare, Kleidung unter my). */
const lookFor = (v, sk) => (v === 'puppe' ? { style: 'puppe' } : { style: 'mensch', look: v || 'studio', my: v === 'sport' ? { skin: (SKINS[sk ?? 2] || SKINS[2])[0] } : {} });
const $ = (q) => document.querySelector(q);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const main = $('#main'), sheet = $('#sheet'), tabs = $('#tabs');
let U = { page: 'home', arg: {}, f: { q: '', c: '', m: '', e: '' }, stat: 'load' };
let BY = {};
/** Bibliothek + eigene Übungen. Angepasste Vorlagen (S.mods[id]) überdecken nur die geänderten Felder, das Original bleibt unverändert. */
const all = () => EXERCISES.map((e) => S.mods && S.mods[e.id] ? { ...e, ...S.mods[e.id], mod: 1 } : e).concat(S.custom);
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
const val = (m) => m.unit === 's' ? fmt(m.v) : m.unit === 'kg' ? kg(Math.round(m.v * 2) / 2) + ' kg' : Math.round(m.v) + ' Wdh';
const plan = (id) => S.plans.find((p) => p.id === id);
const active = () => plan(S.active) || S.plans[0] || null;
function toast(t) { const el = $('#toast'); el.textContent = t; el.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => el.className = '', 2600); }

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
let lock = null;
async function wake(on) { try { if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } else if (!on && lock) { lock.release(); lock = null; } } catch (e) { /* nicht verfügbar */ } }

// ---------- Navigation ----------
// Vier Tabs nach Absicht: heute trainieren, Training planen (Pläne, Übungen, Skills), Fortschritt, Ich (Profil, Level, Einstellungen).
// Später kommt „Ernährung“ als fünfter Tab dazu, ohne dass sich die anderen ändern.
const TABS = [['home', 'Heute', '◉'], ['plans', 'Training', '▤'], ['stats', 'Fortschritt', '◢'], ['profile', 'Ich', '●']];
function go(page, arg = {}) { U.page = page; U.arg = arg; closeSheet(); render(); main.scrollTop = 0; }
function render() {
  const full = ['workout', 'finish'].includes(U.page);
  tabs.style.display = full || U.page === 'onb' || U.page === 'check' ? 'none' : '';
  const root = { home: 'home', plans: 'plans', plan: 'plans', wizard: 'plans', lib: 'plans', skills: 'plans', stats: 'stats', session: 'stats', profile: 'profile', settings: 'profile' }[U.page];
  tabs.innerHTML = TABS.map(([p, n, i]) => `<button data-a="tab" data-p="${p}" class="${root === p ? 'on' : ''}"><i>${i}</i>${n}</button>`).join('');
  // Gleiche Seite neu aufgebaut (z. B. nach ＋/−): ohne Einblende-Animation, sonst blitzt der dunkle Hintergrund kurz durch.
  const same = render.last === U.page; render.last = U.page;
  main.className = 'pg-' + U.page + (same ? ' still' : '');
  main.innerHTML = PAGES[U.page]();
  // Figuren und Pausen-/Timer-Anzeige sofort füllen, nicht erst im nächsten Bild bzw. Takt.
  tick(); paintNow();
  wake(full);
}
const head = (t, back, right = '') => `<header class="hd">${back ? `<button class="ic" data-a="go" data-p="${back}">‹</button>` : ''}<h1>${esc(t)}</h1>${right}</header>`;

const PAGES = {};

// ---------- Heute ----------
// Eine Hauptaktion: Training starten. Tag wechseln, Übungen ansehen und Anpassen sind kleine Links; die Woche ist eine Leiste; höchstens ein Hinweis.
const lastCheck = () => S.checks[S.checks.length - 1] || null;
const checkDue = () => { const c = lastCheck(); return !c || Date.now() - c.date > LV.RETEST_DAYS * 864e5; };
/** Grobe Dauer eines Trainingstags in Minuten (Wiederholung ≈ 3,5 s, plus Pausen), auf 5 gerundet. */
const estMin = (d) => Math.max(5, Math.round(d.items.reduce((a, it) => a + it.sets * ((it.t ? it.tgt : it.tgt * 3.5) * (isUni(X(it.ex)) ? 2 : 1) + (it.rest || 0)), 0) / 300) * 5);
const avatar = (big) => { const n = (S.profile.name || '').trim(); return `<button class="av ${big ? 'big' : ''}" data-a="go" data-p="profile" aria-label="Profil">${n ? esc(n[0].toUpperCase()) : '👤'}</button>`; };
function weekCard(p) {
  const P = S.profile, w0 = ST.weekStart(Date.now()), wk = S.log.filter((s) => s.date >= w0), sum = (f) => wk.reduce((a, s) => a + f(s), 0);
  const goal = P.days || (p ? p.days.length : 3), today = new Date().toDateString();
  const days = [...Array(7)].map((_, i) => { const d = new Date(w0); d.setDate(d.getDate() + i); const ds = d.toDateString(), n = S.log.filter((s) => new Date(s.date).toDateString() === ds).length;
    return `<div><i class="${n ? 'done' : ds === today ? 'today' : ''}">${n ? '✓' : ''}</i>${d.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2)}</div>`; }).join('');
  return `<section class="card wk"><div class="wkh"><b>Diese Woche</b><small>${wk.length} von ${goal} Einheiten</small></div><div class="week">${days}</div>
    <div class="mini"><span><b>${Math.round(sum((s) => s.dur) / 60)}</b> min</span><span><b>${sum((s) => s.kcal).toLocaleString('de-DE')}</b> kcal</span>${P.lvl ? `<span>Level <b>${P.lvl}</b> · ${LVL[P.lvl]}</span>` : ''}</div></section>`;
}
/** Genau ein Hinweis, nach Wichtigkeit: Profil unvollständig, dann Fitness-Check fällig. (Ein laufendes Training steht immer oben.) */
function homeHint() {
  if (!S.profile.cm || !S.profile.age) return `<button class="tip" data-a="go" data-p="profile">👤<span><b>Profil vervollständigen</b>Größe und Alter machen die kcal genauer.</span><i>›</i></button>`;
  if (checkDue()) return `<button class="tip" data-a="chk">🎯<span><b>${lastCheck() ? 'Fitness-Check fällig' : 'Fitness-Check machen'}</b>${lastCheck() ? 'In 5 Minuten sehen, ob dein Level steigt.' : 'Vier Übungen, dann kennst du dein Level.'}</span><i>›</i></button>`;
  return '';
}
PAGES.home = () => {
  const p = active(), P = S.profile;
  const hello = `<header class="hd hello"><div><small>${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>${P.name ? 'Hallo ' + esc(P.name) : 'Heute'}</h1></div>${avatar()}</header>`;
  const resume = S.cur ? `<button class="banner" data-a="resume">▶ Laufendes Training fortsetzen<small>${esc(S.cur.name)}</small></button>` : '';
  if (!p) return hello + resume + `
    <section class="hero"><div class="logo">KS</div><h2>Dein Training, dein Plan.</h2>
    <p>Wähle ein Ziel, bekomme einen passenden Trainingsplan und lass dich Satz für Satz durchs Training führen.</p>
    <button class="btn big" data-a="wiz">Plan vorschlagen lassen</button>
    <button class="btn ghost" data-a="go" data-p="lib">Übungen ansehen</button></section>` + homeHint();
  const d = p.days[p.next % p.days.length], n = d.items.length;
  return hello + resume + `
    <section class="card next">
      <small>Heute · ${esc(p.name)}</small><h2>${esc(d.name)}</h2><p class="meta">${n} ${n === 1 ? 'Übung' : 'Übungen'} · ca. ${estMin(d)} min</p>
      <div class="strip">${d.items.slice(0, 5).map((it) => `<button data-a="ex" data-id="${it.ex}" aria-label="${esc(X(it.ex).n)}">${media(X(it.ex))}</button>`).join('')}${n > 5 ? `<button data-a="dayex" class="more">+${n - 5}</button>` : ''}</div>
      <button class="btn big" data-a="start" ${n ? '' : 'disabled'}>Training starten</button>
      <div class="lnks">${p.days.length > 1 ? `<button data-a="days">Anderer Tag</button>` : ''}<button data-a="dayex">Übungen ansehen</button><button data-a="go" data-p="plan" data-id="${p.id}">Anpassen</button></div>
    </section>` + weekCard(p) + homeHint();
};

// ---------- Onboarding & Fitness-Check ----------
// Erstes Öffnen: Willkommen → Über dich → Ziel → Training bisher → Fitness-Check (überspringbar) → Level + Plan.
// Den Check gibt es auch einzeln (PAGES.check, aus „Ich“ oder dem Hinweis auf „Heute“).
const defTests = () => { const l = lastCheck(); return Object.fromEntries(LV.AREAS.map((a) => { const o = l && l.tests && l.tests[a.id]; return [a.id, { ex: o ? o.ex : a.id === 'pull' && S.profile.set && !eqOf(S.profile.set, S.profile.extra).includes('bar') ? 'australian' : a.v[0].ex, v: 0, kg: o ? o.kg || 0 : 0 }]; })); };
const ob = () => S.ob || (S.ob = { step: 0, tests: defTests(), mode: 'onb' });
const obDots = (n) => `<div class="obdots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div><p class="obstep">Schritt ${n} von 5${n === 4 ? ' · kann übersprungen werden' : ''}</p>`;
const obHead = (t, st) => `<header class="hd">${st > 0 ? `<button class="ic" data-a="obstep" data-s="${st - 1}" aria-label="Zurück">‹</button>` : ''}<h1>${t}</h1></header>`;
const seg = (k, l, v, base = 0) => `<div class="seg">${l.map((t, i) => `<button data-a="oset" data-k="${k}" data-v="${i + base}" class="${v === i + base ? 'on' : ''}">${t}</button>`).join('')}</div>`;
// Ort (Grundausstattung) + optionale Zusatzgeräte. act = Aktion für den Ort, tog = Aktion für ein Zusatzgerät.
const PLACE_IC = { heim: '🏠', park: '🌳', studio: '🏋️' };
function eqPick(set, extra, act, tog, title = 'Wo trainierst du?') {
  const pl = placeOf(set), base = pl ? pl.eq : [], x = EQ_EXTRA.filter((k) => !base.includes(k));
  return `<p class="lead">${title}</p><div class="grid3">${EQ_SETS.map((s) => `<button class="opt sm place ${pl && pl.id === s.id ? 'on' : ''}" data-a="${act}" data-k="set" data-v="${s.id}" data-id="${s.id}"><i>${PLACE_IC[s.id]}</i><span><b>${s.n}</b><small>${s.d}</small></span></button>`).join('')}</div>
  ${pl ? `<p class="lead">Zusätzliche Geräte <span class="opt-l">optional</span></p><p class="hint left">${pl.id === 'studio' ? 'Im Studio rechnen wir mit allen gängigen Geräten. Hast du noch etwas anderes?' : 'Was hast du ' + (pl.id === 'park' ? 'außer Stange und Dip-Stangen dabei' : 'zu Hause') + '? Alles, was du antippst, kommt in deine Pläne.'}</p>
  <div class="chips">${x.map((k) => `<button class="chip ${(extra || []).includes(k) ? 'on' : ''}" data-a="${tog}" data-id="${k}">${EQ[k]}</button>`).join('')}</div>` : ''}`;
}
const routineBlock = (P) => `
  <p class="lead">Wie oft trainierst du gerade?</p>${seg('freq', LV.FREQ, P.freq)}
  <p class="lead">Seit wann trainierst du regelmäßig?</p>${seg('exp', LV.EXP, P.exp)}
  ${eqPick(P.set, P.extra, 'oset', 'oxtra')}
  <p class="lead">Wie viele Tage pro Woche willst du trainieren?</p>${seg('days', ['2', '3', '4', '5', '6'], P.days, 2)}
  <p class="lead">Beschwerden oder Verletzung?</p><div class="chips">${[['', 'Keine'], ...Object.entries(ZONE)].map(([k, n]) => `<button class="chip ${(P.rz || '') === k ? 'on' : ''}" data-a="orz" data-v="${k}">${n}</button>`).join('')}</div>
  <p class="hint left">Der Fitness-Check lässt dann Tests weg, die diesen Bereich belasten, und neue Pläne bauen Recovery dafür ein.</p>`;
const bodyBlock = (P) => `
  <label class="fld">Wie heißt du?<input value="${esc(P.name || '')}" placeholder="Dein Vorname" data-c="oname" autocomplete="given-name"></label>
  <div class="seg">${[['m', 'Mann'], ['f', 'Frau']].map(([v, t]) => `<button data-a="psex" data-v="${v}" class="${P.sex === v ? 'on' : ''}">${t}</button>`).join('')}</div>
  <div class="row">${[['age', 'Alter'], ['cm', 'Größe in cm'], ['kg', 'Gewicht in kg']].map(([k, l]) => `<label class="fld">${l}<input type="number" inputmode="decimal" value="${P[k] || ''}" placeholder="–" data-c="pnum" data-k="${k}"></label>`).join('')}</div>`;
/** Eine Test-Zeile: Figur, Variante, Eingabe (± und Zahl), bei kg zusätzlich das Gewicht. */
/** Bei Beschwerden (Profil rz): nur Test-Varianten, die den Bereich gar nicht belasten. */
const okv = (ex) => !ZONE[S.profile.rz] || zoneLoad(X(ex), S.profile.rz) === 0;
const testVars = (a) => a.v.filter((x) => okv(x.ex) && (!x.gym || S.profile.set === 'studio'));
/** Bereiche, die wegen der Beschwerden ausgelassen werden. */
const spared = () => LV.AREAS.filter((a) => !testVars(a).length);
function testRow(a) {
  const t = ob().tests[a.id], all = testVars(a);
  if (!all.length) return `<div class="test spared"><div class="th"><i>🌿</i><span><b>${a.n}</b><small>Fällt weg, um ${esc(ZONE[S.profile.rz])} zu schonen</small></span></div></div>`;
  if (!okv(t.ex)) { t.ex = all[0].ex; t.v = 0; }
  const vt = LV.variant(a.id, t.ex), e = X(vt.ex), have = eqOf(S.profile.set, S.profile.extra);
  const vs = a.v.filter((x) => okv(x.ex) && (!x.gym || canDo(X(x.ex), have) || x.ex === t.ex));
  const inp = (k, v, step, lbl) => `<div class="stp"><button data-a="otstep" data-k="${a.id}" data-f="${k}" data-d="-${step}">−</button><input type="number" inputmode="decimal" value="${v || ''}" placeholder="0" data-c="otv" data-k="${a.id}" data-f="${k}" aria-label="${lbl}"><button data-a="otstep" data-k="${a.id}" data-f="${k}" data-d="${step}">＋</button></div>`;
  return `<div class="test ${t.v ? 'set' : ''}"><div class="th"><button data-a="otest" data-k="${a.id}">${media(e)}</button><span><b>${esc(e.n)}</b><small>${a.n} · ${LV.UNIT[vt.u]}</small></span>${vt.u === 'kg' ? '' : inp('v', t.v, vt.u === 's' ? 5 : 1, 'Ergebnis')}</div>
    ${vt.u === 'kg' ? `<div class="row kgrow"><label>kg</label>${inp('kg', t.kg, 2.5, 'Gewicht')}<label>Wdh</label>${inp('v', t.v, 1, 'Wiederholungen')}</div>` : ''}
    <div class="chips">${vs.length > 1 ? vs.map((x) => `<button class="chip ${x.ex === vt.ex ? 'on' : ''}" data-a="otvar" data-k="${a.id}" data-id="${x.ex}">${x.n}</button>`).join('') : ''}<button class="chip go" data-a="otest" data-k="${a.id}">${vt.u === 's' || vt.u === 'wdh60' ? '⏱ Jetzt testen' : 'So geht’s'}</button></div></div>`;
}
function checkBody() {
  const sp = spared();
  return `<p class="hint left">So viele saubere Wiederholungen wie möglich, am Stück. Schätzen ist okay – leer gelassene Bereiche zählen nicht.</p>` +
    (ZONE[S.profile.rz] ? `<p class="hint left">🌿 Recovery ${esc(ZONE[S.profile.rz])}: ${sp.length ? sp.map((a) => a.n).join(' und ') + (sp.length > 1 ? ' fallen' : ' fällt') + ' weg, dein Level kommt aus den übrigen Bereichen.' : 'nur Varianten, die den Bereich nicht belasten.'}</p>` : '') + LV.AREAS.map(testRow).join('');
}
/** Nur Tests, die bei Beschwerden erlaubt sind, zählen. */
const okTests = () => { const o = ob(); return o.skip ? {} : Object.fromEntries(Object.entries(o.tests).filter(([k, t]) => t && okv(t.ex) && testVars(LV.AREAS.find((a) => a.id === k)).length)); };
const result = () => LV.evaluate(okTests(), S.profile);
function resultBody() {
  const r = result(), P = S.profile, pct = r.tested ? r.score : r.lvl / 3 * 100, sk = Object.keys(LV.skillsFrom(okTests()));
  const bars = r.tested ? `<section class="card lvbars">${LV.AREAS.filter((a) => r.areas[a.id] != null).map((a) => `<div><span>${a.n}</span><s><i style="width:${r.areas[a.id]}%"></i></s><em>${LV.label(r.areas[a.id])}</em></div>`).join('')}</section>` : '';
  const sp = r.tested ? spared() : [];
  const txt = [sp.length ? `${sp.map((a) => a.n).join(' und ')} ${sp.length > 1 ? 'haben' : 'hat'} wegen deiner Recovery (${esc(ZONE[P.rz])}) nicht gezählt. Mach den Check nach der Reha nochmal, dann stimmt das Level genauer.` : '', r.tested ? '' : 'Ohne Test schätzen wir dein Level aus deinen Angaben. Den Fitness-Check kannst du jederzeit unter „Ich“ nachholen.',
    r.weak ? `Dein Plan bekommt etwas mehr Übungen für <b>${LV.AREAS.find((a) => a.id === r.weak).n}</b>.` : '',
    sk.length ? `Skill-Pfade: ${sk.map((id) => esc(X(id).n)).join(', ')} gelten als geschafft.` : '',
    r.tested && (P.exp ?? 2) <= 1 && LV.lvlOf(r.score) > r.lvl ? 'Deine Werte sind stark – weil du noch nicht lange trainierst, starten wir trotzdem eine Stufe tiefer, damit Sehnen und Technik mitkommen.' : '',
    r.tested ? `Nächster Check in ${LV.RETEST_DAYS / 7} Wochen.` : ''].filter(Boolean).map((t) => `<p class="hint left">${t}</p>`).join('');
  return `<div class="lvlring" style="--p:${pct}%"><div><b>${r.lvl}</b><small>von 3</small></div></div>
    <p class="center"><span class="badge">${LVL[r.lvl]}${r.tested ? ` · ${r.score} Punkte` : ' · aus deinen Angaben'}</span></p>${bars}${txt}`;
}
PAGES.onb = () => {
  const o = ob(), P = S.profile, st = o.step;
  if (st === 0) return `<section class="hero onb0"><div class="logo">KS</div><h2>Willkommen bei Kastel Sports</h2>
    <p>In 2 Minuten zu deinem Plan: Wir lernen dich kurz kennen, testen deine Fitness und schlagen dir das passende Training vor.</p>
    <button class="btn big" data-a="obstep" data-s="1">Los geht’s</button><button class="lnk" data-a="obimp">Ich habe schon einen Sicherungs-Code</button>
    ${U.imp ? `<textarea id="code" placeholder="Code hier einfügen …"></textarea><button class="btn ghost" data-a="import">Code laden</button>` : ''}</section>`;
  if (st === 1) return obHead('Über dich', st) + obDots(1) + `<p class="hint left">Für passende Pläne und genauere Kalorien.</p>` + bodyBlock(P) +
    `<button class="btn big" data-a="obstep" data-s="2">Weiter</button><button class="lnk" data-a="obstep" data-s="2">Später ausfüllen</button>`;
  if (st === 2) return obHead('Dein Ziel', st) + obDots(2) + `<p class="hint left">Du kannst es jederzeit ändern.</p>` +
    GOALS.map((g) => `<button class="opt ${P.goal === g.id ? 'on' : ''}" data-a="ogoal" data-id="${g.id}"><i>${g.icon}</i><span><b>${g.n}</b><small>${g.d}</small></span></button>`).join('');
  if (st === 3) return obHead('Dein Training bisher', st) + obDots(3) + routineBlock(P) +
    `<button class="btn big" data-a="obstep" data-s="4" ${P.freq != null && P.exp != null && P.set ? '' : 'disabled'}>Weiter</button>`;
  if (st === 4) return obHead('Fitness-Check', st) + obDots(4) + checkBody() +
    `<button class="btn big" data-a="obcalc">Level berechnen</button><button class="lnk" data-a="obskip">Überspringen – Level nur aus meinen Angaben</button>`;
  return obHead('Dein Level', st) + obDots(5) + resultBody() +
    `<button class="btn big" data-a="obdone" data-plan="1">Plan vorschlagen</button><button class="lnk" data-a="obdone">Erst mal umsehen</button>`;
};
PAGES.check = () => {
  const o = ob();
  if (o.step < 5) return head('Fitness-Check', 'profile') + checkBody() + `<button class="btn big" data-a="obcalc">Level berechnen</button>`;
  return head('Dein Level', '') + resultBody() + `<button class="btn big" data-a="obdone">Speichern</button><button class="btn ghost" data-a="obdone" data-plan="1">Speichern und neuen Plan vorschlagen</button>`;
};
/** Test-Blatt: Figur in Bewegung, Anleitung; bei Halten/60 s ein Timer, der das Ergebnis einträgt. */
const HOW = { wdh: 'So viele saubere Wiederholungen wie möglich am Stück. Hör auf, sobald die Technik nachlässt.', wdh60: 'Starte den Timer und zähl, wie viele saubere Wiederholungen du in 60 Sekunden schaffst.', s: 'Starte den Timer, wenn du in Position bist. Tippe auf Stopp, sobald der Körper keine gerade Linie mehr bildet.', kg: 'Nimm ein Gewicht, das du sauber 3–10 Mal schaffst, und trag Gewicht und Wiederholungen ein. Daraus schätzt die App dein Maximalgewicht.' };
function testSheet(k) {
  const t = ob().tests[k], vt = LV.variant(k, t.ex), e = X(vt.ex), tt = U.tt && U.tt.k === k ? U.tt : null;
  const timer = vt.u === 's' || vt.u === 'wdh60' ? `<div class="ttimer"><b id="ttc">${vt.u === 's' ? fmt(tt ? (Date.now() - tt.start) / 1000 : 0) : fmt(tt ? Math.max(0, 60 - (Date.now() - tt.start) / 1000) : 60)}</b>
    ${tt && !tt.end ? `<button class="btn stop" data-a="ttstop">Stopp</button>` : `<button class="btn big" data-a="ttgo" data-k="${k}">${tt ? 'Nochmal' : 'Timer starten'}</button>`}
    ${vt.u === 'wdh60' && tt && tt.end ? `<label class="fld">Geschafft in 60 s<input type="number" inputmode="numeric" value="${t.v || ''}" data-c="otv" data-k="${k}" data-f="v"></label><button class="btn" data-a="close">Übernehmen</button>` : ''}</div>` : '';
  openSheet(`${media(e, 'anim')}<h2>${esc(e.n)}</h2><p class="hint left"><b>${LV.UNIT[vt.u]}.</b> ${HOW[vt.u]}</p><p>${esc(e.h || '')}</p>${timer}${timer ? '' : `<button class="btn" data-a="close">Verstanden</button>`}`);
}
function ttTick() {
  const tt = U.tt, el = $('#ttc'); if (!tt || tt.end) return;
  const vt = LV.variant(tt.k, ob().tests[tt.k].ex), sec = (Date.now() - tt.start) / 1000;
  if (vt.u === 'wdh60') { const left = 60 - sec; if (el) el.textContent = fmt(Math.max(0, left)); const s = Math.ceil(left); if (left > 0 && s <= 3 && tt.b !== s) { tt.b = s; beep([440], 0.07); } if (left <= 0) { tt.end = 1; beep([880, 880]); if (sheet.className) testSheet(tt.k); } }
  else if (el) el.textContent = fmt(sec);
}
/** Ergebnis übernehmen: Level ins Profil, Check in den Verlauf, Skill-Stufen abhaken; danach Plan vorschlagen oder zurück. */
function obCommit(plan) {
  const o = ob(), r = result(), P = S.profile, mode = o.mode;
  P.lvl = r.lvl;
  if (r.tested) { S.checks.push({ date: Date.now(), tests: JSON.parse(JSON.stringify(o.tests)), score: r.score, lvl: r.lvl, areas: r.areas, weak: r.weak }); Object.assign(S.skills, LV.skillsFrom(okTests())); }
  S.onb = 1; S.ob = null; U.tt = null; save();
  if (plan) { S.wiz = wizFromProfile(); if (S.wiz.goal) { const g = GOALS.find((x) => x.id === S.wiz.goal); const fz = g.id === 'recovery' && S.wiz.rz; S.wiz.focus = g.focus.length === 1 ? g.focus[0].id : fz || null; S.wiz.step = g.focus.length === 1 || fz ? wizNext() : 1; } return go('wizard'); }
  go(mode === 'check' ? 'profile' : 'home'); if (r.tested) toast('Level gespeichert: ' + LVL[r.lvl]);
}
/** Nach Ziel/Schwerpunkt: Recovery-Schritt (außer beim Ziel Recovery selbst), dann Rahmen oder – aus dem Profil – gleich der Plan. */
function wizNext() { const w = S.wiz; Object.assign(w, { rmode: w.rmode || 'tage', rload: w.rload || 'schonen', rdays: w.rdays || 1 }); return w.goal !== 'recovery' ? 4 : w.pre ? 3 : 2; }
/** Plan-Assistent mit Werten aus dem Profil: Level, Tage, Ausstattung, Beschwerden und schwächster Bereich sind schon gesetzt. */
function wizFromProfile() {
  const P = S.profile, set = placeOf(P.set), c = lastCheck(), extra = [...(P.extra || [])];
  return { step: 0, goal: P.goal || null, focus: null, lvl: P.lvl || LV.levelFromRoutine(P.freq || 0, P.exp || 0), days: P.days || 3, set: set ? set.id : 'heim', extra, eq: eqOf(set ? set.id : 'heim', extra), pre: P.freq != null, weak: c && c.weak || null, rz: ZONE[P.rz] ? P.rz : null };
}

// ---------- Ziel-Auswahl ----------
PAGES.wizard = () => {
  const w = S.wiz, G = GOALS.find((g) => g.id === w.goal), F = G && G.focus.find((f) => f.id === w.focus), rec = !G || G.id !== 'recovery';
  const crumbs = `<div class="crumbs"><button data-a="wstep" data-s="0" class="${w.step === 0 ? 'on' : ''}">${G ? G.icon + ' ' + G.n : '1 Ziel'}</button><button data-a="wstep" data-s="1" ${G ? '' : 'disabled'} class="${w.step === 1 ? 'on' : ''}">${F ? esc(F.n.replace('Skill: ', '')) : '2 Schwerpunkt'}</button>${rec ? `<button data-a="wstep" data-s="4" ${F ? '' : 'disabled'} class="${w.step === 4 ? 'on' : ''}">${w.rz ? '🌿 ' + ZONE[w.rz] : '3 Recovery'}</button>` : ''}<button data-a="wstep" data-s="2" ${F ? '' : 'disabled'} class="${w.step === 2 ? 'on' : ''}">${rec ? 4 : 3} Rahmen</button><button data-a="wstep" data-s="3" ${F ? '' : 'disabled'} class="${w.step === 3 ? 'on' : ''}">${rec ? 5 : 4} Plan</button></div>`;
  let b = '';
  if (w.step === 0) b = `<p class="lead">Was willst du erreichen?</p>` + GOALS.map((g) => `<button class="opt ${g.star ? 'star' : ''}" data-a="wgoal" data-id="${g.id}"><i>${g.icon}</i><span><b>${g.n}${g.star ? ' <em>Schwerpunkt</em>' : ''}</b><small>${g.d}</small></span></button>`).join('');
  else if (w.step === 1) b = `<p class="lead">${G.n}: Worauf liegt der Schwerpunkt?</p>` + G.focus.map((f) => `<button class="opt" data-a="wfocus" data-id="${f.id}"><span><b>${f.n}</b><small>${f.d}</small></span></button>`).join('');
  else if (w.step === 4) {
    // Recovery für einen Bereich zum normalen Ziel dazunehmen
    const sg = (k, list) => `<div class="seg">${list.map(([v, n]) => `<button data-a="wrec" data-k="${k}" data-v="${v}" class="${w[k] === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    b = `<p class="lead">Recovery für einen Bereich?</p><p class="hint left">Zum Beispiel nach einer Verletzung oder bei Beschwerden: Der Bereich bekommt Physio-Übungen, alles andere trainierst du nach deinem Ziel weiter.</p>
    <div class="chips"><button class="chip ${w.rz ? '' : 'on'}" data-a="wrec" data-k="rz" data-v="">Nein</button>${Object.entries(ZONE).map(([k, n]) => `<button class="chip ${w.rz === k ? 'on' : ''}" data-a="wrec" data-k="rz" data-v="${k}">${n}</button>`).join('')}</div>`;
    if (w.rz) {
      b += `<p class="lead">Wie einbauen?</p>${sg('rmode', Object.entries(RMODE).map(([k, v]) => [k, v[0]]))}<p class="hint left">${RMODE[w.rmode][1]}</p>`;
      if (w.rmode === 'tage') b += `<p class="lead">Reha-Tage pro Woche <small>von ${w.days} Trainingstagen</small></p>${sg('rdays', [1, 2, 3].filter((n) => n < w.days).map((n) => [n, n]))}`;
      if (w.rmode !== 'nur') b += `<p class="lead">${ZONE[w.rz]} im übrigen Training</p>${sg('rload', Object.entries(RLOAD).map(([k, v]) => [k, v[0]]))}<p class="hint left">${RLOAD[w.rload][1]}</p>`;
    }
    b += `<button class="btn big" data-a="wstep" data-s="${w.pre ? 3 : 2}">Weiter</button>`;
  }
  else if (w.step === 2) b = `
    ${w.pre ? `<p class="hint left">Aus deinem Profil übernommen – ändere hier nur, was für diesen Plan anders sein soll.</p>` : ''}
    <p class="lead">Dein Stand</p><div class="seg">${[1, 2, 3].map((l) => `<button data-a="wset" data-k="lvl" data-v="${l}" class="${w.lvl === l ? 'on' : ''}">${LVL[l]}</button>`).join('')}</div>
    <p class="lead">Trainingstage pro Woche</p><div class="seg">${[2, 3, 4, 5, 6].map((l) => `<button data-a="wset" data-k="days" data-v="${l}" class="${w.days === l ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${eqPick(w.set, w.extra, 'weq', 'wtog')}
    <button class="btn big" data-a="wstep" data-s="3">Plan vorschlagen</button>`;
  else {
    const p = generate({ ...w, done: S.skills }, all()); U.draft = p;
    b = `<section class="card"><small>Vorschlag</small><h2>${esc(p.name)}</h2><p class="hint">${p.info}</p>
      ${p.days.map((d) => `<h3 class="${d.reha ? 'reha' : ''}">${d.reha ? '🌿 ' : ''}${esc(d.name)}</h3><ol class="prev">${d.items.map((it) => `<li data-a="ex" data-id="${it.ex}">${media(X(it.ex))}<span><b>${esc(X(it.ex).n)}${it.reha && !d.reha ? ' <em class="tg">Reha</em>' : ''}</b><small>${line(it)}${it.statt ? ` · <i class="statt">statt ${esc(X(it.statt).n)}</i>` : ''}${it.lt ? ' · leichter' : ''}</small></span></li>`).join('')}</ol>`).join('')}
      </section>${w.pre ? `<button class="btn ghost" data-a="wstep" data-s="2">Level, Tage oder Geräte ändern</button>` : ''}<button class="btn big" data-a="wtake">Plan übernehmen</button><p class="hint">Danach kannst du jede Übung, Sätze, Wiederholungen, Zeiten und Gewichte frei anpassen.</p>`;
  }
  return head('Neuer Plan', 'plans') + crumbs + b;
};

// ---------- Pläne ----------
const tseg = (on) => `<div class="seg">${[['plans', 'Pläne'], ['lib', 'Übungen'], ['skills', 'Skills']].map(([p, n]) => `<button ${p === on ? 'class="on"' : `data-a="go" data-p="${p}"`}>${n}</button>`).join('')}</div>`;
PAGES.plans = () => head('Training') + tseg('plans') + (S.plans.length ? S.plans.map((p) => `<button class="opt ${p.id === S.active ? 'on' : ''}" data-a="go" data-p="plan" data-id="${p.id}"><span><b>${esc(p.name)}${p.id === S.active ? ' <em>aktiv</em>' : ''}</b><small>${esc(p.info || '')} · ${p.days.length} ${p.days.length === 1 ? 'Tag' : 'Tage'}</small></span><i>›</i></button>`).join('') : `<p class="empty">Noch kein Plan. Lass dir einen vorschlagen oder bau dir einen eigenen.</p>`) + `
  <button class="btn big" data-a="wiz">＋ Plan vorschlagen lassen</button><button class="btn ghost" data-a="newplan">＋ Leerer Plan</button>
  ${S.profile.freq != null ? `<p class="hint">Level, Tage und Geräte kommen aus deinem Profil – du wählst nur noch das Ziel.</p>` : ''}`;

PAGES.plan = () => {
  const p = plan(U.arg.id); if (!p) return PAGES.plans();
  const di = Math.min(U.arg.day || 0, p.days.length - 1), d = p.days[di];
  const num = (k, i, v, step = 1) => `<input type="number" inputmode="decimal" step="${step}" min="0" value="${v}" data-c="item" data-k="${k}" data-i="${i}">`;
  return head('Plan anpassen', 'plans') + `
    <input class="title" value="${esc(p.name)}" data-c="pname" placeholder="Name des Plans">
    <div class="daysel">${p.days.map((x, i) => `<button data-a="eday" data-i="${i}" class="${i === di ? 'on' : ''}">${esc(x.name)}</button>`).join('')}<button data-a="addday">＋ Tag</button></div>
    ${d ? `<div class="row"><input class="sub" value="${esc(d.name)}" data-c="dname" placeholder="Name des Tages"><button class="ic danger" data-a="delday" title="Tag löschen">🗑</button></div>
    ${d.items.map((it, i) => { const e = X(it.ex); return `<div class="item">
      <div class="ih" >${media(e)}<b data-a="ex" data-id="${e.id}">${esc(e.n)}</b>${variantsOf(e.id).length ? `<button class="ic" data-a="vars" data-i="${i}" title="Variante wählen">⇄</button>` : ''}<button class="ic" data-a="mv" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'}>↑</button><button class="ic" data-a="mv" data-i="${i}" data-d="1" ${i < d.items.length - 1 ? '' : 'disabled'}>↓</button><button class="ic danger" data-a="rm" data-i="${i}">✕</button></div>
      <div class="ir"><label>Sätze${num('sets', i, it.sets)}</label>
      <label><button class="mode" data-a="mode" data-i="${i}">${it.t ? (isMin(it) ? 'Minuten' : 'Sekunden') : 'Wdh'} ⇄</button>${num('tgt', i, isMin(it) ? Math.round(it.tgt / 60) : it.tgt)}</label>
      <label>kg${num('w', i, it.w, 0.5)}</label><label>Pause s${num('rest', i, it.rest, 5)}</label></div></div>`; }).join('')}
    <button class="btn ghost" data-a="addex">＋ Übung hinzufügen</button>` : ''}
    <div class="sp"></div>
    ${p.id === S.active ? '' : `<button class="btn" data-a="setactive">Als aktiven Plan setzen</button>`}
    <button class="btn ghost danger" data-a="delplan">Plan löschen</button>`;
};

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
  const nf = (f.m ? 1 : 0) + (f.e ? 1 : 0);
  return head(pk ? 'Übung wählen' : 'Training', pk ? 'plan' : '', pk ? '' : `<button class="ic" data-a="newex" aria-label="Eigene Übung">＋</button>`) + `
    ${pk ? '' : tseg('lib')}
    <input class="search" type="search" placeholder="Suchen …" value="${esc(f.q)}" data-c="q" autocapitalize="off">
    <div class="chips scroll">${[['', 'Alle'], ...Object.entries(CAT)].map(([v, n]) => `<button class="chip ${f.c === v ? 'on' : ''}" data-a="fcat" data-v="${v}">${n}</button>`).join('')}<button class="chip ${nf ? 'on' : ''}" data-a="fopen">Filter${nf ? ' · ' + nf : ''} ${U.fo ? '▴' : '▾'}</button></div>
    ${U.fo || nf ? `<div class="row">${sel('m', MUS, 'Alle Muskeln')}${sel('e', EQ, 'Alle Geräte')}</div>` : ''}
    <div id="liblist">${libList()}</div>`;
};
PAGES.skills = () => head('Training') + tseg('skills') + `
  <p class="hint">Stufe für Stufe zum Ziel. Hake ab, was du sauber kannst – neue Calisthenics-Pläne setzen dann an der richtigen Stelle an.</p>` +
  Object.entries(SKILLS).map(([k, s]) => { const n = s.chain.filter((id) => S.skills[id]).length; return `<section class="card"><h2>${s.n}</h2><div class="bar"><i style="width:${n / s.chain.length * 100}%"></i></div>
    ${s.chain.map((id, i) => `<div class="step ${S.skills[id] ? 'done' : ''}"><button class="tick" data-a="skill" data-id="${id}">${S.skills[id] ? '✓' : i + 1}</button><span data-a="ex" data-id="${id}"><b>${esc(X(id).n)}</b><small>${LVL[X(id).l]}${X(id).t ? ' · auf Zeit' : ''}</small></span></div>`).join('')}</section>`; }).join('');

// ---------- Fortschritt ----------
function bars(vals, labels) {
  const mx = Math.max(1, ...vals);
  return `<div class="bars">${vals.map((v, i) => `<div><span>${v || ''}</span><i style="height:${Math.round(v / mx * 100)}%"></i><small>${labels[i]}</small></div>`).join('')}</div>`;
}
function chart(pts) {
  if (pts.length < 2) return `<p class="hint">Nach der zweiten Einheit siehst du hier deine Kurve.</p>`;
  const W = 320, H = 130, v = pts.map((p) => p.v), lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
  const xy = pts.map((p, i) => [12 + i * (W - 24) / (pts.length - 1), H - 18 - (p.v - lo) / sp * (H - 40)]);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}"><polyline points="${xy.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')}"/>${xy.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === xy.length - 1 ? 5 : 3}"/>`).join('')}<text x="12" y="${H - 2}">${day(pts[0].d)}</text><text x="${W - 12}" y="${H - 2}" text-anchor="end">${day(pts[pts.length - 1].d)}</text><text x="${W - 12}" y="12" text-anchor="end">Bestwert ${val({ v: hi, unit: pts[0].unit })}</text></svg>`;
}
const ARROW = { 1: ['▲', 'up', 'besser'], 0: ['●', 'eq', 'gleich'], '-1': ['▼', 'dn', 'schwächer'] };
PAGES.stats = () => {
  if (!S.log.length) return head('Fortschritt') + levelHist() + `<p class="empty">Noch keine Einheit gespeichert. Nach deinem ersten Training findest du hier Verlauf, Kalorien, Belastung und deine Entwicklung je Übung.</p>`;
  const now = ST.weekStart(Date.now()), W = 7 * 864e5, wk = [...Array(8)].map((_, i) => now - (7 - i) * W);
  const F = { load: ['Belastung', ST.load], kcal: ['kcal', (s) => s.kcal], min: ['Minuten', (s) => Math.round(s.dur / 60)], vol: ['Gewicht (kg)', ST.volume] };
  const vals = wk.map((w) => S.log.filter((s) => s.date >= w - 36e5 && s.date < w + W - 36e5).reduce((a, s) => a + F[U.stat][1](s), 0));
  const tr = ST.trend(vals.slice(-4)), ids = [...new Set(S.log.flatMap((s) => s.items.map((i) => i.ex)))];
  const rows = ids.map((id) => ({ id, se: ST.series(S.log, id, BY) })).filter((r) => r.se.length).sort((a, b) => b.se[b.se.length - 1].d - a.se[a.se.length - 1].d);
  const tot = (f) => S.log.reduce((a, s) => a + f(s), 0);
  return head('Fortschritt') + levelHist() + `
    <section class="tiles"><div><b>${S.log.length}</b>Einheiten</div><div><b>${Math.round(tot((s) => s.dur) / 3600 * 10) / 10}</b>Stunden</div><div><b>${tot((s) => s.kcal).toLocaleString('de-DE')}</b>kcal</div><div><b>${Math.round(tot(ST.volume) / 100) / 10}</b>Tonnen</div></section>
    <section class="card"><div class="seg sm">${Object.entries(F).map(([k, f]) => `<button data-a="stat" data-k="${k}" class="${U.stat === k ? 'on' : ''}">${f[0]}</button>`).join('')}</div>
    ${bars(vals, wk.map((w) => new Date(w).getDate() + '.' + (new Date(w).getMonth() + 1) + '.'))}
    <p class="hint">Je Woche, letzte 8 Wochen · Tendenz <span class="${ARROW[tr][1]}">${ARROW[tr][0]} ${ARROW[tr][2]}</span></p></section>
    <h3>Entwicklung je Übung</h3>
    ${rows.map((r) => { const t = ST.trend(r.se.map((x) => x.v)), l = r.se[r.se.length - 1]; return `<button class="ex" data-a="ex" data-id="${r.id}">${media(X(r.id))}<span><b>${esc(X(r.id).n)}</b><small>${val(l)}${l.unit === 'kg' ? ' geschätzte Maximalkraft' : ''} · ${r.se.length}×</small></span><i class="${ARROW[t][1]}">${ARROW[t][0]}</i></button>`; }).join('')}
    <h3>Verlauf</h3>
    ${[...S.log].reverse().map((s) => `<button class="opt" data-a="go" data-p="session" data-id="${s.id}"><span><b>${esc(s.name)}</b><small>${day(s.date)} · ${dur(s.dur)} · ${s.kcal} kcal · Anstrengung ${s.rpe}/10</small></span><i>›</i></button>`).join('')}`;
};
/** Level-Verlauf aus den Fitness-Checks (neueste oben). */
const levelHist = () => !S.checks.length ? '' : `<section class="card"><h3 style="margin-top:0">Fitness-Level</h3><div class="lvbars">${S.checks.slice(-6).reverse().map((c) => `<div><span>${new Date(c.date).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}</span><s><i style="width:${c.score}%"></i></s><em>${LVL[c.lvl]}</em></div>`).join('')}</div>
  <button class="btn ghost" data-a="chk">Fitness-Check ${checkDue() ? 'machen' : 'wiederholen'}</button></section>`;
PAGES.session = () => {
  const s = S.log.find((x) => x.id === U.arg.id); if (!s) return PAGES.stats();
  return head(s.name, 'stats') + `<p class="hint">${day(s.date)} · ${esc(s.plan || '')}</p>
    <section class="tiles"><div><b>${dur(s.dur).replace(' min', '')}</b>Minuten</div><div><b>${s.kcal}</b>kcal</div><div><b>${s.rpe}/10</b>Anstrengung</div><div><b>${ST.load(s)}</b>Belastung</div></section>
    ${s.items.map((it) => `<div class="item"><div class="ih" data-a="ex" data-id="${it.ex}">${media(X(it.ex))}<b>${esc(X(it.ex).n)}</b></div><div class="done">${it.sets.filter((x) => x.done).map((x) => chip(sdl(x) + (it.t ? fmt(x.v) : x.v + (x.w ? ' × ' + kg(x.w) + ' kg' : ' Wdh')))).join('') || chip('ausgelassen')}</div></div>`).join('')}
    <button class="btn ghost danger" data-a="delsession">Einheit löschen</button>`;
};

// ---------- Ich (Profil, Level) und Einstellungen ----------
PAGES.profile = () => {
  const P = S.profile, ok = P.cm && P.age && P.sex, act = P.act || 2, c = lastCheck();
  const facts = [P.age && P.age + ' J.', P.cm && P.cm + ' cm', P.kg && kg(P.kg) + ' kg'].filter(Boolean).join(' · ');
  return `<header class="hd me">${avatar(1)}<div><h1>${esc(P.name || 'Ich')}</h1><small>${facts || 'Noch keine Körperdaten'}</small></div><button class="ic" data-a="go" data-p="settings" aria-label="Einstellungen">⚙︎</button></header>
  <section class="card"><div class="wkh"><b>Fitness-Level</b>${P.lvl ? `<span class="badge sm">${P.lvl} · ${LVL[P.lvl]}</span>` : ''}</div>
  ${c ? `<div class="lvbars">${LV.AREAS.filter((a) => c.areas[a.id] != null).map((a) => `<div><span>${a.n}</span><s><i style="width:${c.areas[a.id]}%"></i></s><em>${LV.label(c.areas[a.id])}</em></div>`).join('')}</div><p class="hint">Letzter Check: ${day(c.date)} · ${c.score} Punkte</p>`
    : `<p class="hint left">${P.lvl ? 'Geschätzt aus deinen Angaben.' : ''} Mit dem Fitness-Check (4 Grundübungen, ca. 5 Minuten) wird dein Level genauer und dein Plan passt besser.</p>`}
  <button class="btn ${c ? 'ghost' : 'big'}" data-a="chk">Fitness-Check ${c ? 'wiederholen' : 'machen'}</button></section>
  <section class="card"><h3>Über dich</h3>${bodyBlock(P)}</section>
  <section class="card"><h3>Dein Training</h3>
  <label class="fld">Ziel<select data-c="ogoalsel"><option value="">–</option>${GOALS.map((g) => `<option value="${g.id}" ${P.goal === g.id ? 'selected' : ''}>${g.n}</option>`).join('')}</select></label>
  ${routineBlock(P)}<p class="hint">Neue Pläne übernehmen diese Angaben automatisch.</p></section>
  <section class="card"><h3>Dein Energiebedarf</h3>
  <p class="lead" style="margin-top:4px">Wie aktiv bist du im Alltag?</p>
  <div class="seg">${[1, 2, 3, 4, 5].map((l) => `<button data-a="pact" data-v="${l}" class="${act === l ? 'on' : ''}">${l}</button>`).join('')}</div>
  <p class="hint">${ST.ACT[act - 1]}</p>
  <div class="tiles two"><div><b>${ST.bmr(P).toLocaleString('de-DE')}</b>kcal Grundumsatz</div><div><b>${ST.tdee(P).toLocaleString('de-DE')}</b>kcal pro Tag</div></div>
  <p class="hint">${ok ? 'Grundumsatz = was dein Körper in Ruhe verbraucht. Pro Tag = mit deinem Alltag und Sport zusammen.' : 'Trag Geschlecht, Alter und Größe ein, dann werden die Werte genauer.'}
  Beim Training zählt die App nur die kcal, die du <b>zusätzlich</b> verbrennst. Alles bleibt eine Schätzung (etwa ±20 %).</p></section>`;
};
PAGES.settings = () => {
  const P = S.profile;
  return head('Einstellungen', 'profile') + `
  <section class="card"><h3>Training & Figur</h3>
  <label class="fld chk"><input type="checkbox" ${P.sound ? 'checked' : ''} data-c="sound"> Signaltöne für Timer und Pausen</label>
  <label class="fld">Figur in den Animationen<select data-c="fig"><option value="m" ${P.fig === 'f' ? '' : 'selected'}>Mann</option><option value="f" ${P.fig === 'f' ? 'selected' : ''}>Frau</option></select></label>
  <label class="fld">Aussehen der Figur<select data-c="look">${[['studio', 'Studio (einfarbig)'], ['sport', 'Sportlich (mit Hautton)'], ['puppe', 'Gliederpuppe']].map(([v, t]) => `<option value="${v}" ${(P.look || 'studio') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  ${P.look === 'sport' ? `<div class="fld">Hautton<div class="skins">${SKINS.map(([c, t], i) => `<button class="skin ${(P.skin ?? 2) === i ? 'on' : ''}" data-a="pskin" data-v="${i}" style="background:${c}" title="${t}" aria-label="${t}"></button>`).join('')}</div></div>` : ''}</section>
  <section class="card"><h3>Sicherung</h3><p class="hint">Alles liegt nur auf diesem Gerät. Mit dem Code kannst du deine Daten sichern oder auf ein anderes Gerät bringen.</p>
  <button class="btn" data-a="export">Sicherungs-Code kopieren</button><textarea id="code" placeholder="Code hier einfügen …"></textarea><button class="btn ghost" data-a="import">Code laden</button></section>
  <button class="btn ghost danger" data-a="reset">Alles zurücksetzen</button><p class="hint">Kastel Sports ${VERSION} · 3D-Figur: Quaternius (CC0) · three.js (MIT)</p>`;
};

// ---------- Übungs-Blatt ----------
function closeSheet() { sheet.className = ''; sheet.innerHTML = ''; }
function openSheet(html) { const was = sheet.className; sheet.innerHTML = `<div class="sh"><button class="ic close" data-a="close">✕</button>${html}</div>`; sheet.className = was ? 'on still' : 'on'; paintNow(); }
function exSheet(id) {
  const e = X(id), se = ST.series(S.log, id, BY), pk = U.page === 'lib' && U.arg.pick;
  openSheet(`${media(e, 'anim')}<h2>${esc(e.n)}</h2>${e.d && !e.own ? `<p class="hint" style="text-align:left;margin-top:-4px">Deutsch: ${esc(e.d)}</p>` : ''}<div class="chips">${tags(e)}</div><p>${esc(e.h || '')}</p>${musBlock(e)}
    ${se.length ? `<h3>Deine Entwicklung</h3>${chart(se)}` : ''}
    ${pk ? `<button class="btn big" data-a="pickex" data-id="${id}">Zum Plan hinzufügen</button>` : ''}
    ${varList(id, (v) => `data-a="ex" data-id="${v}"`)}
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
/** Variante wählen: im Plan (k = 'plan') oder im laufenden Training (k = 'wo') die Übung an Stelle i austauschen. */
function varSheet(k, i) {
  const it = k === 'plan' ? curDay().items[i] : cur().items[i], e = X(it.ex);
  openSheet(`<h2>Variante wählen</h2><p class="hint">Statt <b>${esc(e.n)}</b>. Sätze und Pause bleiben, wie du sie eingestellt hast.</p>
    ${varList(it.ex, (v) => `data-a="swap" data-k="${k}" data-i="${i}" data-id="${v}"`, '') || '<p class="empty">Für diese Übung gibt es keine Varianten.</p>'}
    <button class="btn ghost" data-a="${k === 'plan' ? 'close' : 'wo'}" data-i="${i}">Abbrechen</button>`);
}
/** Formular für eine neue eigene Übung oder zum Anpassen einer vorhandenen (eigene oder aus der Bibliothek). */
function newExSheet(src) {
  const e = src || null, sel = (id, o, v) => `<select id="${id}">${Object.entries(o).map(([k, n]) => `<option value="${k}" ${e && String(v) === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  openSheet(`<h2>${e ? 'Übung anpassen' : 'Eigene Übung'}</h2>${e && !e.own ? `<p class="hint">Deine Änderungen gelten überall in der App. Das Original kannst du jederzeit mit „Original wiederherstellen“ zurückholen.</p>` : ''}
    <label class="fld">Name<input id="nx_n" placeholder="z. B. Sandsack-Kniebeuge" value="${e ? esc(e.n) : ''}"></label>
    <div class="row"><label class="fld">Bereich${sel('nx_c', CAT, e && e.c)}</label><label class="fld">Art${sel('nx_t', { 0: 'Wiederholungen', 1: 'auf Zeit' }, e && e.t)}</label></div>
    <div class="row"><label class="fld">Gerät${sel('nx_e', EQ, e && e.e)}</label><label class="fld">Stufe${sel('nx_l', { 1: LVL[1], 2: LVL[2], 3: LVL[3] }, e && e.l)}</label></div>
    <label class="fld">Seiten${sel('nx_u', { 0: 'beidseitig', 1: 'links + rechts getrennt' }, e ? (isUni(e) ? 1 : 0) : 0)}</label>
    <h3>Muskeln</h3><p class="hint" style="text-align:left">Wähle so viele Muskeln, wie die Übung beansprucht. Tippen wechselt: <span class="chip on">Hauptarbeit</span> → <span class="chip sub">arbeitet mit</span> → aus.</p><div id="nx_mu"></div>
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
/** Gesperrt, solange die Pause läuft – außer die Übung beansprucht ganz andere Muskeln als die, nach der die Pause läuft
 *  (overlap aus plans.js: 0 = weder Haupt- noch mitarbeitende Muskeln gemeinsam). */
const blocked = (it) => { const c = cur(); return resting() && (!c.restEx || overlap(X(it.ex), X(c.restEx)) > 0); };
function lastSets(id) { for (let i = S.log.length - 1; i >= 0; i--) { const it = S.log[i].items.find((x) => x.ex === id); if (it && it.sets.some((x) => x.done)) return it.sets.filter((x) => x.done); } return null; }
function startWorkout() {
  const p = active(), di = p.next % p.days.length, d = p.days[di];
  S.cur = { plan: p.id, pname: p.name, di, name: d.name, start: Date.now(), i: 0, rest: 0, hold: 0,
    items: d.items.map((it) => { const l = lastSets(it.ex), w = l && !it.t ? l[l.length - 1].w || it.w : it.w; return { ex: it.ex, t: it.t, tgt: it.tgt, rest: it.rest, w0: w, sets: mkSets(it.sets, it.tgt, w, isUni(X(it.ex))) }; }) };
  // Zuerst die Übersicht: dort sieht man den ganzen Ablauf und startet mit der Übung, die man möchte.
  seek(0); save(); beep([660]); go('wover');
}
const setIdx = (it) => it.skip ? -1 : it.sets.findIndex((x) => !x.done);
function seek(i) { const c = cur(); c.i = i; c.hold = 0; const it = c.items[i], k = setIdx(it); c.in = k < 0 ? null : { v: it.sets[k].v, w: it.sets[k].w }; }
function nextOpen(from) { const c = cur(), n = c.items.length; for (let k = 1; k <= n; k++) { const j = (from + k) % n; if (setIdx(c.items[j]) >= 0) return j; } return -1; }
function logSet(v) {
  const c = cur(), it = c.items[c.i], k = setIdx(it); if (k < 0) return;
  Object.assign(it.sets[k], { v, w: it.t ? 0 : c.in.w, done: 1 });
  it.sets.slice(k + 1).forEach((x) => { if (!it.t) x.w = c.in.w; });
  c.hold = 0;
  // Einseitig: nach links direkt rechts weiter, ohne Pause und ohne Umweg über die Übersicht.
  const nk = setIdx(it);
  if (it.sets[k].sd === 'l' && nk >= 0 && it.sets[nk].sd === 'r') { c.rest = 0; seek(c.i); save(); render(); return toast('Jetzt die rechte Seite'); }
  const more = nk >= 0, nx = more ? c.i : nextOpen(c.i);
  if (nx < 0) { c.rest = 0; save(); return go('finish'); }
  c.rest = it.rest ? Date.now() + it.rest * 1000 : 0; c.restAll = it.rest; c.restEx = it.ex; c.beeped = 0;
  seek(nx); save();
  // Zurück zur Übersicht: nach jedem Satz (Supersätze), nach jeder fertigen Übung oder nie.
  const ov = S.profile.ov || 'ex';
  if (ov === 'set' || (ov === 'ex' && !more)) go('wover'); else render();
}
PAGES.workout = () => {
  const c = cur(); if (!c) return PAGES.home();
  const it = c.items[c.i], e = X(it.ex), k = setIdx(it), l = lastSets(it.ex), n = c.items.length, done = it.sets.filter((x) => x.done), sd = k >= 0 && it.sets[k].sd;
  // Solange die Pause läuft, lässt sich kein neuer Satz eintragen. Ist sie vorbei, baut tick() die Seite neu auf.
  const rs = blocked(it), lock = rs ? ' disabled' : '', wait = rs ? '<p class="wait">Erst die Pause ablaufen lassen – dann geht es weiter.</p>' : '';
  const stp = (key, v, step, unit) => `<div class="stp"><button data-a="stp" data-k="${key}" data-d="${-step}">−</button><label><input type="number" inputmode="decimal" value="${v}" data-c="win" data-k="${key}"><small>${unit}</small></label><button data-a="stp" data-k="${key}" data-d="${step}">＋</button></div>`;
  let body;
  if (it.skip) body = `<p class="ok skp">Übersprungen</p><button class="btn" data-a="wsk" data-i="${c.i}">Doch machen</button><button class="btn big" data-a="wnext">${nextOpen(c.i) < 0 ? 'Training abschließen' : 'Nächste Übung'}</button>`;
  else if (k < 0) body = `<p class="ok">Alle Sätze erledigt ✓</p><button class="btn big" data-a="wnext">${nextOpen(c.i) < 0 ? 'Training abschließen' : 'Nächste Übung'}</button>`;
  else if (it.t) body = `<div class="clock ${c.hold ? 'run' : ''}"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><circle id="ring" cx="60" cy="60" r="54" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><b id="hold">${fmt(it.tgt)}</b><small id="holdmsg">Ziel ${tgt(it)}</small></div>
      ${c.hold ? `<button class="btn big stop" data-a="hstop">Stopp &amp; eintragen</button>` : `${wait}<button class="btn big" data-a="hstart"${lock}>▶ Timer starten${sd ? ' · ' + SIDE[sd] : ''}</button><button class="btn ghost" data-a="hskip"${lock}>Ohne Timer abhaken (${tgt(it)})</button>`}`;
  else body = `<div class="stps">${stp('v', c.in.v, 1, 'Wiederholungen')}${stp('w', kg(c.in.w).replace(',', '.'), 2.5, ['none', 'bar', 'dip', 'ring'].includes(e.e) ? 'kg Zusatzgewicht' : 'kg')}</div>${wait}<button class="btn big" data-a="setdone"${lock}>${sd ? SIDE[sd] + ' fertig ✓' : 'Satz fertig ✓'}</button>`;
  return `<header class="hd w"><button class="ic" data-a="wquit">✕</button><h1>${esc(c.name)}</h1><button class="chip ovb" data-a="wov">◎ Übersicht</button><b id="wclock">${fmt((Date.now() - c.start) / 1000)}</b></header>
    <div class="dots">${c.items.map((x, i) => `<button data-a="wjump" data-i="${i}" class="${i === c.i ? 'on' : ''} ${x.skip ? 'sk' : setIdx(x) < 0 ? 'dd' : ''}">${i + 1}</button>`).join('')}</div>
    <div id="rest" class="rest" style="display:none"><div><small>Pause</small><b id="restt">0:00</b></div><div class="rbar"><i id="restbar"></i></div><button data-a="rsub">−15 s</button><button data-a="radd">+15 s</button></div>
    <section class="wcard">${media(e, 'anim')}
      <small class="cnt">Übung ${c.i + 1} von ${n}</small><h2 data-a="ex" data-id="${e.id}">${esc(e.n)}</h2><p class="cue">${esc(e.h || '')}</p>
      <div class="setline"><b>${k < 0 ? '' : sd ? `Satz ${Math.floor(k / 2) + 1} von ${nSets(it)} · <em class="side">${SIDE[sd]}</em>` : `Satz ${k + 1} von ${it.sets.length}`}</b><span>Ziel ${tgt(it)}${l ? ' · zuletzt ' + (it.t ? fmt(Math.max(...l.map((x) => x.v))) : l.map((x) => sdl(x) + x.v).join('/') + (l[0].w ? ' @ ' + kg(l[0].w) + ' kg' : '')) : ''}</span></div>
      ${body}
      <div class="done">${done.map((x, i) => `<button class="chip on" data-a="undo" data-i="${i}">${sdl(x)}${it.t ? fmt(x.v) : x.v + (x.w ? ' × ' + kg(x.w) : '')} ✓</button>`).join('')}${k >= 0 ? `<button class="chip" data-a="addset">＋ Satz</button>` : ''}<button class="chip" data-a="wedit" data-i="${c.i}">✎ Anpassen</button></div>
    </section>
    <footer class="wf"><button class="btn ghost" data-a="wprev" ${c.i ? '' : 'disabled'}>‹ Zurück</button><button class="btn ghost" data-a="wend">Beenden</button><button class="btn ghost" data-a="wskip">Überspringen ›</button></footer>`;
};
// ---------- Übersicht über das laufende Training: Übungen im Kreis ----------
const itState = (x, i, c) => x.skip ? 'sk' : setIdx(x) < 0 ? 'dd' : (i === c.i ? 'on' : '') + (free(x) ? ' fr' : '');
/** Während der Pause startbar: offene Übung ohne gemeinsame Muskeln mit der Pausen-Übung (in der Übersicht dezent hervorgehoben). */
const free = (x) => resting() && !x.skip && setIdx(x) >= 0 && !blocked(x);
PAGES.wover = () => {
  const c = cur(); if (!c) return PAGES.home();
  const n = c.items.length, dn = c.items.filter((x) => !x.skip && setIdx(x) < 0).length, R = n > 10 ? 43 : 40, sz = n <= 6 ? 26 : n <= 9 ? 21 : n <= 12 ? 17 : 14;
  const sets = (x) => `${nDone(x)}/${nSets(x)}`;
  const left = (x) => { const d = nDone(x), o = nSets(x) - d; return `${d} von ${nSets(x)} Sätzen${isU(x) ? ' je Seite' : ''} · ${o ? o + ' übrig' : 'fertig ✓'}`; };
  const fresh = c.items.every((x) => !x.sets.some((s) => s.done)), rs = resting();
  // Mitte: während der Pause groß der Pausen-Timer, sonst Fortschritt und Weiter-Knopf.
  const mid = rs ? `<div class="rc rp"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle id="restring" cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/></svg><span>Pause</span><b id="restc">${fmt((c.rest - Date.now()) / 1000)}</b><div><button data-a="rsub">−15</button><button data-a="radd">+15</button></div></div>`
    : `<button class="rc" data-a="wback"><b>${dn}<small>/${n}</small></b><span>Übungen fertig</span><u>${fresh ? `Start mit ${c.i + 1} ▶` : setIdx(c.items[c.i]) >= 0 ? `Weiter mit ${c.i + 1} ▶` : 'Weiter ▶'}</u></button>`;
  const ov = S.profile.ov || 'ex', ovb = (k, t) => `<button class="${ov === k ? 'on' : ''}" data-a="wovm" data-k="${k}">${t}</button>`;
  return `<header class="hd w"><button class="ic" data-a="wback">‹</button><h1>${esc(c.name)}</h1><b id="wclock">${fmt((Date.now() - c.start) / 1000)}</b></header>
    <div class="ring" style="--sz:${sz}%">${c.items.map((x, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return `<button class="rn ${itState(x, i, c)}" style="left:${50 + Math.cos(a) * R}%;top:${50 + Math.sin(a) * R}%" data-a="wo" data-i="${i}">${media(X(x.ex), '', 1)}<i>${i + 1}</i><em>${x.skip ? '–' : sets(x)}</em></button>`; }).join('')}
      ${mid}</div>
    <p class="hint">Tippe eine Übung an: Dort startest du sie, änderst Sätze, Wiederholungen, Gewicht und Pause, überspringst oder ziehst vor. Während einer Pause lassen sich nur Übungen für andere Muskeln starten – sie sind grün gestrichelt umrandet.</p>
    <p class="ovl">Zurück zur Übersicht nach …</p><div class="seg sm">${ovb('set', 'jedem Satz')}${ovb('ex', 'jeder Übung')}${ovb('no', 'nie')}</div>
    <p class="hint">${ov === 'set' ? 'Für Supersätze: nach jedem Satz hierher und die nächste Übung frei wählen, z. B. abwechselnd 1 und 2.' : ov === 'ex' ? 'Ist eine Übung fertig, wählst du hier, womit es weitergeht.' : 'Das Training läuft der Reihe nach durch.'}</p>
    <ol class="olist">${c.items.map((x, i) => `<li class="${itState(x, i, c)}"><div data-a="wo" data-i="${i}"><b>${i + 1}. ${esc(X(x.ex).n)}</b><small>${x.skip ? 'übersprungen' : `${free(x) ? '<em class="frt">geht in der Pause</em> · ' : ''}${left(x)} · ${tgt(x)}${x.w0 ? ' · ' + kg(x.w0) + ' kg' : ''}`}</small></div><button class="ic" data-a="wedit" data-i="${i}" aria-label="Übung anpassen">✎</button><button class="ic" data-a="wmv" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'}>↑</button><button class="ic" data-a="wmv" data-i="${i}" data-d="1" ${i < n - 1 ? '' : 'disabled'}>↓</button></li>`).join('')}</ol>
    <footer class="wf"><button class="btn ghost" data-a="wend">Training beenden</button></footer>`;
};
function woSheet(i) {
  const c = cur(), it = c.items[i], e = X(it.ex), open = it.sets.filter((x) => !x.done).length, dn = it.sets.length - open, ns = nSets(it), own = ['none', 'bar', 'dip', 'ring'].includes(e.e);
  const row = (k, label, val, step) => `<div class="mrow"><span>${label}</span><div class="stp sm"><button data-a="wmod" data-i="${i}" data-k="${k}" data-d="${-step}">−</button><label><b>${val}</b></label><button data-a="wmod" data-i="${i}" data-k="${k}" data-d="${step}">＋</button></div></div>`;
  U.wo = i;
  openSheet(`${media(e, 'anim')}<h2>${esc(e.n)}</h2><div class="chips">${tags(e)}</div><p class="cue">${esc(e.h || '')}</p>
    ${it.skip || !open ? '' : blocked(it) ? `<button class="btn big" id="wgob" data-a="wgo" data-i="${i}" disabled>Start nach der Pause · <span id="restw">${fmt((c.rest - Date.now()) / 1000)}</span></button><p class="hint">Gleiche Muskeln wie die letzte Übung – erst die Pause ablaufen lassen.</p>`
      : `<button class="btn big" data-a="wgo" data-i="${i}">Jetzt diese Übung ▶</button>${resting() ? '<p class="hint">Andere Muskeln als die letzte Übung – geht auch während der Pause.</p>' : ''}`}
    ${row('sets', `Sätze${isU(it) ? ' <small>je Seite</small>' : ''}${dn ? ` <small>(${isU(it) ? nDone(it) : dn} erledigt)</small>` : ''}`, ns, 1)}
    ${it.t ? row('tgt', 'Dauer je Satz', fmt(it.tgt), isMin(it) ? 60 : 5) : row('tgt', 'Wiederholungen', it.tgt, 1)}
    ${it.t ? '' : row('w', own ? 'Zusatzgewicht' : 'Gewicht', kg(it.w0 || 0) + ' kg', 2.5)}
    ${row('rest', 'Pause danach', fmt(it.rest || 0), 15)}
    <div class="row">${i ? `<button class="btn ghost" data-a="wmv" data-i="${i}" data-d="-1">↑ Früher</button>` : ''}${i < c.items.length - 1 ? `<button class="btn ghost" data-a="wmv" data-i="${i}" data-d="1">↓ Später</button>` : ''}</div>
    ${!dn && variantsOf(it.ex).length ? `<button class="btn ghost" data-a="wvars" data-i="${i}">⇄ Variante wählen</button>` : ''}
    <button class="btn ghost" data-a="wsk" data-i="${i}">${it.skip ? 'Doch machen' : 'Heute überspringen'}</button>`);
}
const RPE = ['', 'sehr leicht', 'sehr leicht', 'leicht', 'leicht', 'mittel', 'mittel', 'anstrengend', 'hart', 'sehr hart', 'alles gegeben'];
PAGES.finish = () => {
  const c = cur(); if (!c) return PAGES.home();
  c.end = c.end || Date.now(); c.rpe = c.rpe || 6;
  const n = c.items.reduce((a, it) => a + it.sets.filter((x) => x.done).length, 0), ns = c.items.reduce((a, it) => a + nDone(it), 0);
  return head('Geschafft!') + `<section class="hero fin"><div class="logo">✓</div><h2>${esc(c.name)}</h2><p>${dur((c.end - c.start) / 1000)} · ${ns} Sätze</p></section>
    <section class="card"><h3>Wie anstrengend war es?</h3><div class="rpe">${[...Array(10)].map((_, i) => `<button data-a="rpe" data-v="${i + 1}" class="${c.rpe === i + 1 ? 'on' : ''}">${i + 1}</button>`).join('')}</div><p class="hint" id="rpet">${c.rpe} – ${RPE[c.rpe]}</p></section>
    <button class="btn big" data-a="wsave" ${n ? '' : 'disabled'}>Einheit speichern</button><button class="btn ghost" data-a="resume">Zurück ins Training</button><button class="btn ghost danger" data-a="wdrop">Verwerfen</button>`;
};
function saveWorkout() {
  const c = cur(), s = { id: 's' + c.start.toString(36), date: c.start, plan: c.pname, name: c.name, dur: Math.round((c.end - c.start) / 1000), rpe: c.rpe, items: c.items.map((it) => ({ ex: it.ex, t: it.t, sets: it.sets.map((x) => ({ v: x.v, w: x.w, done: x.done, ...(x.sd ? { sd: x.sd } : {}) })) })) };
  s.kcal = ST.kcal(s, S.profile, BY);
  const prs = s.items.filter((it) => { const m = ST.metric(it, BY[it.ex]), old = ST.series(S.log, it.ex, BY); return m && old.length && old[0].unit === m.unit && m.v > Math.max(...old.map((x) => x.v)) * 1.001; }).map((it) => X(it.ex).n);
  S.log.push(s);
  const p = plan(c.plan);
  if (p) { p.next = (c.di + 1) % p.days.length; const d = p.days[c.di]; if (d) c.items.forEach((it) => { const pi = d.items.find((x) => x.ex === it.ex), ds = it.sets.filter((x) => x.done); if (pi && !it.t && ds.length) pi.w = ds[ds.length - 1].w; }); }
  S.cur = null; save(); beep([523, 659, 784]);
  go('session', { id: s.id });
  toast(prs.length ? '🏆 Neuer Bestwert: ' + prs.slice(0, 2).join(', ') : `Gespeichert · ${s.kcal} kcal`);
}

// Uhr, Pause und Halte-Timer laufen über Zeitstempel – so stimmen sie auch nach einem App-Wechsel.
function tick() {
  if (U.tt) ttTick();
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
    } else { if (c.rest) { c.rest = 0; beep([880, 880]); save(); if (U.page === 'workout') return render(); } r.style.display = 'none'; }
  }
  const h = $('#hold');
  if (h && c.hold) {
    const it = c.items[c.i], el = (now - c.hold) / 1000, left = it.tgt - el;
    h.textContent = left > 0 ? fmt(Math.ceil(left)) : '+' + fmt(-left);
    $('#ring').style.strokeDashoffset = Math.max(0, left / it.tgt * 100);
    const s = Math.ceil(left);
    if (left > 0 && s <= 3 && c.hb !== s) { c.hb = s; beep([440], 0.07); }
    if (left <= 0 && !c.hgoal) { c.hgoal = 1; beep([659, 784, 1047]); $('#holdmsg').textContent = 'Ziel erreicht! Lang genug.'; h.parentNode.classList.add('goal'); }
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
const A = {
  tab: (d) => go(d.p), go: (d) => go(d.p, d.id ? { id: d.id } : U.page === 'lib' && d.p === 'plan' ? U.arg.pick : {}),
  close: closeSheet, ex: (d) => exSheet(d.id),
  wiz: () => { S.wiz = S.profile.freq != null ? { ...wizFromProfile(), goal: null } : S.wiz && S.wiz.extra ? { ...S.wiz, step: 0 } : { step: 0, goal: null, focus: null, lvl: 1, days: 3, set: 'heim', extra: [], eq: [] }; go('wizard'); },
  // Onboarding & Fitness-Check
  obstep: (d) => { ob().step = +d.s; save(); render(); main.scrollTop = 0; },
  obimp: () => { U.imp = !U.imp; render(); },
  ogoal: (d) => { S.profile.goal = d.id; ob().step = 3; save(); render(); main.scrollTop = 0; },
  oxtra: (d) => { const P = S.profile, q = P.extra || (P.extra = []), i = q.indexOf(d.id); i < 0 ? q.push(d.id) : q.splice(i, 1); save(); render(); },
  oset: (d) => { const P = S.profile; if (d.k === 'set') { P.set = d.v; const t = S.ob && S.ob.tests; if (t && !eqOf(d.v, P.extra).includes('bar') && t.pull.ex === 'klimmzug') t.pull.ex = 'australian'; } else P[d.k] = +d.v; if (d.k === 'freq') P.act = Math.min(5, +d.v + 1); save(); render(); },
  orz: (d) => { S.profile.rz = d.v || null; save(); render(); },
  otvar: (d) => { const t = ob().tests[d.k]; t.ex = d.id; t.v = 0; save(); render(); },
  otstep: (d) => { const t = ob().tests[d.k], f = d.f || 'v'; t[f] = Math.max(0, Math.round(((+t[f] || 0) + +d.d) * 10) / 10); save(); render(); },
  otest: (d) => { if (!U.tt || U.tt.k !== d.k) U.tt = null; testSheet(d.k); },
  ttgo: (d) => { U.tt = { k: d.k, start: Date.now() }; beep([660]); testSheet(d.k); },
  ttstop: () => { const tt = U.tt; if (!tt) return; const t = ob().tests[tt.k], vt = LV.variant(tt.k, t.ex); tt.end = 1; beep([784]); if (vt.u === 's') { t.v = Math.round((Date.now() - tt.start) / 1000); U.tt = null; save(); closeSheet(); render(); } else testSheet(tt.k); },
  obcalc: () => { const o = ob(); o.skip = 0; o.step = 5; save(); render(); main.scrollTop = 0; },
  obskip: () => { const o = ob(); o.skip = 1; o.step = 5; save(); render(); main.scrollTop = 0; },
  obdone: (d) => obCommit(+d.plan),
  chk: () => { S.ob = { step: 4, tests: defTests(), mode: 'check' }; save(); go('check'); },
  // Heute
  days: () => { const p = active(); openSheet(`<h2>Welcher Tag?</h2>${p.days.map((x, i) => `<button class="opt ${i === p.next % p.days.length ? 'on' : ''}" data-a="pickday" data-i="${i}"><span><b>${esc(x.name)}</b><small>${x.items.length} Übungen · ca. ${estMin(x)} min</small></span></button>`).join('')}`); },
  dayex: () => { const p = active(), d = p.days[p.next % p.days.length]; openSheet(`<h2>${esc(d.name)}</h2><ol class="prev">${d.items.map((it) => `<li data-a="ex" data-id="${it.ex}">${media(X(it.ex))}<span><b>${esc(X(it.ex).n)}</b><small>${line(it)}</small></span></li>`).join('')}</ol>`); },
  fopen: () => { U.fo = !U.fo; render(); },
  wstep: (d) => { S.wiz.step = +d.s; render(); main.scrollTop = 0; },
  wgoal: (d) => { const g = GOALS.find((x) => x.id === d.id); Object.assign(S.wiz, { goal: d.id, focus: g.focus.length === 1 ? g.focus[0].id : null, step: g.focus.length === 1 ? wizNext() : 1 }); render(); main.scrollTop = 0; },
  wfocus: (d) => { Object.assign(S.wiz, { focus: d.id, step: wizNext() }); render(); main.scrollTop = 0; },
  wrec: (d) => { const w = S.wiz; w[d.k] = d.k === 'rdays' ? +d.v : d.v || null; if (w.rdays >= w.days) w.rdays = 1; render(); },
  wset: (d) => { S.wiz[d.k] = +d.v; render(); },
  weq: (d) => { const w = S.wiz; w.set = d.id; w.eq = eqOf(w.set, w.extra); render(); },
  wtog: (d) => { const w = S.wiz, q = w.extra || (w.extra = []), i = q.indexOf(d.id); i < 0 ? q.push(d.id) : q.splice(i, 1); w.eq = eqOf(w.set, q); render(); },
  wtake: () => { S.plans.push(U.draft); S.active = U.draft.id; if (S.wiz && S.wiz.goal) S.profile.goal = S.profile.goal || S.wiz.goal; save(); go('home'); toast('Plan übernommen'); },
  newplan: () => { const p = { id: 'p' + Date.now().toString(36), name: 'Mein Plan', info: 'Eigener Plan', next: 0, days: [{ name: 'Tag 1', items: [] }] }; S.plans.push(p); if (!S.active) S.active = p.id; save(); go('plan', { id: p.id }); },
  pickday: (d) => { active().next = +d.i; save(); closeSheet(); render(); },
  eday: (d) => { U.arg.day = +d.i; render(); },
  addday: () => { const p = plan(U.arg.id); p.days.push({ name: 'Tag ' + (p.days.length + 1), items: [] }); U.arg.day = p.days.length - 1; save(); render(); },
  delday: () => { const p = plan(U.arg.id); if (p.days.length < 2) return toast('Ein Plan braucht mindestens einen Tag'); if (!confirm('Diesen Tag löschen?')) return; p.days.splice(U.arg.day || 0, 1); p.next = 0; U.arg.day = 0; save(); render(); },
  mv: (d) => { const it = curDay().items, i = +d.i, j = i + +d.d; [it[i], it[j]] = [it[j], it[i]]; save(); render(); },
  rm: (d) => { curDay().items.splice(+d.i, 1); save(); render(); },
  mode: (d) => { const it = curDay().items[+d.i]; it.t = it.t ? 0 : 1; it.tgt = it.t ? (isMin(it) ? 600 : 30) : 10; save(); render(); },
  addex: () => go('lib', { pick: { id: U.arg.id, day: U.arg.day || 0 } }),
  pickex: (d) => { const pk = U.arg.pick, p = plan(pk.id); p.days[pk.day].items.push(defItem(X(d.id), p.lvl || 2, 'acc', p.goal || 'muskel')); save(); go('plan', pk); toast('Hinzugefügt'); },
  setactive: () => { S.active = U.arg.id; save(); render(); toast('Aktiver Plan gewechselt'); },
  delplan: () => { if (!confirm('Diesen Plan wirklich löschen?')) return; S.plans = S.plans.filter((p) => p.id !== U.arg.id); if (S.active === U.arg.id) S.active = S.plans[0] ? S.plans[0].id : null; save(); go('plans'); },
  fcat: (d) => { U.f.c = d.v; render(); },
  skill: (d) => { S.skills[d.id] ? delete S.skills[d.id] : S.skills[d.id] = 1; save(); render(); },
  newex: () => newExSheet(), nxmus: (d) => { const mu = U.neu.mu, v = ((mu[d.k] || 0) + 1) % 3; delete mu[d.k]; if (v) mu[d.k] = v; nxMus(); forget('_neu'); paintNow(); }, nxpick: (d) => { U.neu.mv = d.k; U.neu.pick = 1; if (U.ned) U.ned.load(moveByKey(d.k)); nxUpdate(); },
  nxedit: () => {
    const n = U.neu; n.m = nxGroup();
    if (U.ned) { U.ned = null; n.anim = null; $('#nx_ed').innerHTML = ''; $('#nx_edit').textContent = '✎ Figur selbst einstellen'; if (!n.made) $('#nx_prev').innerHTML = n.edit ? media(n, 'anim') : ''; return nxUpdate(true); }
    const k = n.made || n.edit ? n.mv : nxMove(); n.anim = n.anim || fromMove(moveByKey(k || 'stand'));
    U.ned = mountEditor($('#nx_ed'), n.anim, (a) => { n.anim = a; }, media(n, 'anim'));
    $('#nx_edit').textContent = '✕ Eigene Figur verwerfen'; if (n.made) nxUpdate(true); else { $('#nx_prev').innerHTML = ''; nxUpdate(); } $('#nx_ed').scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  edanim: (d) => {
    const e = X(d.id); U.ed = { id: '_ed', m: e.m, anim: fromMove(moveOf(e)) };
    openSheet(`<h2>Animation: ${esc(e.n)}</h2><div id="ed_host"></div><button class="btn big" data-a="edsave" data-id="${e.id}">Animation speichern</button><button class="btn ghost" data-a="ex" data-id="${e.id}">Abbrechen</button><p class="hint">Kastel Sports ${VERSION}</p>`);
    mountEditor($('#ed_host'), U.ed.anim, (a) => { U.ed.anim = a; }, media(U.ed, 'anim'));
  },
  edsave: (d) => { const e = BY[d.id]; if (!e || !U.ed) return; if (e.own) { e.anim = U.ed.anim; delete e.mv; } else { const m = S.mods[e.id] = { ...(S.mods[e.id] || {}), anim: U.ed.anim }; delete m.mv; } U.ed = null; reindex(); save(); forget(e.id); render(); exSheet(e.id); toast('Animation gespeichert'); },
  nxmake: () => { if (!nxText()) return toast('Bitte erst Name oder Beschreibung eingeben'); const n = U.neu; n.made = 1; n.pick = 0; $('#nx_make').textContent = '↻ Neu erstellen'; nxUpdate(true); },
  saveex: () => { const n = $('#nx_n').value.trim(); if (!n) return toast('Bitte einen Namen eingeben'); if (!nxMuOut().m1) return toast('Bitte mindestens einen Muskel als Hauptarbeit wählen'); if (U.neu && U.neu.edit) return saveEdit(n); S.custom.push({ id: 'x' + Date.now().toString(36), n, own: 1, p: 'custom', c: $('#nx_c').value, t: +$('#nx_t').value, m: nxGroup(), e: $('#nx_e').value, l: +$('#nx_l').value, u: +$('#nx_u').value, h: $('#nx_h').value.trim(), mv: nxMove(), ...nxMuOut(), ...(U.neu && U.neu.anim ? { anim: U.neu.anim } : {}) }); U.ned = null; reindex(); save(); closeSheet(); render(); toast('Übung gespeichert'); },
  delex: (d) => { if (!confirm('Übung löschen? Sie verschwindet auch aus deinen Plänen.')) return; S.custom = S.custom.filter((e) => e.id !== d.id); S.plans.forEach((p) => p.days.forEach((x) => x.items = x.items.filter((i) => i.ex !== d.id))); reindex(); save(); closeSheet(); render(); },
  editex: (d) => newExSheet(X(d.id)),
  resetex: (d) => { if (!confirm('Original wiederherstellen? Deine Änderungen an dieser Übung gehen verloren.')) return; delete S.mods[d.id]; reindex(); save(); forget(d.id); render(); exSheet(d.id); toast('Original wiederhergestellt'); },
  vars: (d) => varSheet('plan', +d.i), wvars: (d) => varSheet('wo', +d.i),
  swap: (d) => {
    const i = +d.i, e = X(d.id);
    if (d.k === 'plan') { const p = plan(U.arg.id), it = curDay().items[i], old = X(it.ex), n = defItem(e, p.lvl || 2, 'acc', p.goal || 'muskel'); it.ex = e.id; if (n.t !== it.t) { it.t = n.t; it.tgt = n.tgt; } if (old.e !== e.e) it.w = n.w || 0; save(); closeSheet(); render(); }
    else { const c = cur(), it = c.items[i], old = X(it.ex), n = defItem(e, 2, 'acc'), open = it.sets.filter((x) => !x.done); it.ex = e.id; if (n.t !== it.t) { it.t = n.t; it.tgt = n.tgt; } if (old.e !== e.e) it.w0 = n.w || 0; open.forEach((x) => { x.v = it.tgt; x.w = it.w0; }); if (isUni(e) !== isU(it) && open.length === it.sets.length) it.sets = mkSets(nSets(it), it.tgt, it.w0, isUni(e)); if (i === c.i) seek(i); save(); render(); woSheet(i); }
    toast('Getauscht: ' + e.n);
  },
  stat: (d) => { U.stat = d.k; render(); },
  delsession: () => { if (!confirm('Diese Einheit löschen?')) return; S.log = S.log.filter((s) => s.id !== U.arg.id); save(); go('stats'); },
  export: async () => { const t = exportCode(); $('#code').value = t; try { await navigator.clipboard.writeText(t); toast('Code kopiert'); } catch (e) { $('#code').select(); toast('Code markiert – jetzt kopieren'); } },
  import: () => { try { importCode($('#code').value.trim()); if (!S.onb) S.onb = 1; S.ob = null; U.imp = 0; save(); reindex(); go('home'); toast('Daten geladen'); } catch (e) { toast('Das ist kein gültiger Code'); } },
  reset: () => { if (confirm('Wirklich alle Pläne und den ganzen Verlauf löschen?')) { reset(); reindex(); go('onb'); } },
  // Training
  start: startWorkout, resume: () => { S.cur.end = 0; go('workout'); },
  stp: (d) => { const c = cur(); c.in[d.k] = Math.max(0, Math.round((+c.in[d.k] + +d.d) * 100) / 100); save(); render(); },
  setdone: () => { if (blocked(cur().items[cur().i])) return; beep([784]); logSet(cur().in.v); },
  hstart: () => { if (blocked(cur().items[cur().i])) return; const c = cur(); c.hold = Date.now(); c.hgoal = 0; c.hb = 0; save(); beep([660]); render(); },
  hstop: () => { const c = cur(); logSet(Math.max(1, Math.round((Date.now() - c.hold) / 1000))); },
  hskip: () => { if (!blocked(cur().items[cur().i])) logSet(cur().items[cur().i].tgt); },
  // Pause: verlängern oder verkürzen, aber nicht einfach überspringen.
  radd: () => { const c = cur(); if (!c.rest) return; c.rest += 15000; c.restAll += 15; save(); tick(); }, rsub: () => { const c = cur(); if (!c.rest) return; c.rest -= 15000; save(); tick(); },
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
    if (i === c.i && !c.hold) seek(i); save(); render(); woSheet(i);
  },
  wprev: () => { seek(cur().i - 1); save(); render(); },
  wskip: () => { const c = cur(), nx = nextOpen(c.i); if (nx < 0 || nx === c.i) return go('finish'); seek(nx); save(); render(); },
  wnext: () => { const nx = nextOpen(cur().i); if (nx < 0) return go('finish'); seek(nx); save(); render(); },
  undo: (d) => { const c = cur(), it = c.items[c.i]; it.sets.filter((x) => x.done)[+d.i].done = 0; it.sets.sort((a, b) => b.done - a.done); seek(c.i); save(); render(); },
  addset: () => { const c = cur(), it = c.items[c.i]; it.sets.push(...mkSets(1, it.tgt, c.in ? c.in.w : it.w0, isU(it))); save(); render(); },
  wend: () => go('finish'), wquit: () => go('home'),
  rpe: (d) => { cur().rpe = +d.v; save(); render(); },
  wsave: saveWorkout,
  pskin: (d) => { S.profile.skin = +d.v; setLook(lookFor(S.profile.look, S.profile.skin)); save(); render(); },
  psex: (d) => { S.profile.sex = d.v; if (!S.profile.figSet) { S.profile.fig = d.v; setSex(d.v); } save(); render(); },
  pact: (d) => { S.profile.act = +d.v; save(); render(); },
  wdrop: () => { if (confirm('Dieses Training verwerfen?')) { S.cur = null; save(); go('home'); } },
};
const C = {
  pname: (el) => { plan(U.arg.id).name = el.value.trim() || 'Plan'; }, dname: (el) => { curDay().name = el.value.trim() || 'Tag'; },
  item: (el, d) => { const it = curDay().items[+d.i]; let v = Math.max(0, parseFloat(el.value.replace(',', '.')) || 0); if (d.k === 'tgt' && isMin(it)) v *= 60; if (d.k === 'sets') v = Math.max(1, Math.min(20, Math.round(v))); it[d.k] = v; },
  filter: (el, d) => { U.f[d.k] = el.value; $('#liblist').innerHTML = libList(); return 1; },
  pnum: (el, d) => { const [lo, hi, def] = { kg: [30, 250, 75], cm: [120, 230, 0], age: [12, 100, 0] }[d.k], v = parseFloat(el.value.replace(',', '.')); S.profile[d.k] = v ? Math.round(Math.max(lo, Math.min(hi, v)) * (d.k === 'kg' ? 10 : 1)) / (d.k === 'kg' ? 10 : 1) : def; }, sound: (el) => { S.profile.sound = el.checked ? 1 : 0; }, fig: (el) => { S.profile.fig = el.value; S.profile.figSet = 1; setSex(el.value); },
  oname: (el) => { S.profile.name = el.value.trim().slice(0, 30); },
  ogoalsel: (el) => { S.profile.goal = el.value; },
  otv: (el, d) => { const t = ob().tests[d.k]; t[d.f || 'v'] = Math.max(0, parseFloat(el.value.replace(',', '.')) || 0); },
  look: (el) => { S.profile.look = el.value; setLook(lookFor(el.value, S.profile.skin)); },
  win: (el, d) => { cur().in[d.k] = Math.max(0, parseFloat(el.value.replace(',', '.')) || 0); return 1; },
};
document.addEventListener('click', (ev) => {
  if (ev.target === sheet) return closeSheet();
  const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
  A[el.dataset.a](el.dataset, el);
});
document.addEventListener('change', (ev) => { const el = ev.target, k = el.dataset.c; if (!k || k === 'q' || k === 'nxd') return; const keep = C[k](el, el.dataset); save(); if (!keep && k !== 'pname' && k !== 'dname' && !(k === 'otv' && sheet.className) && !(U.page === 'onb' && (k === 'pnum' || k === 'oname'))) render(); });
document.addEventListener('input', (ev) => { if (ev.target.id === 'nx_n' || ev.target.id === 'nx_h') nxUpdate(); if (ev.target.dataset.c === 'q') { U.f.q = ev.target.value; $('#liblist').innerHTML = libList(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (['workout', 'wover', 'finish'].includes(U.page)) wake(true); });
window.addEventListener('pagehide', save);

load(); reindex();
if (S.cur) U.page = 'workout';
else if (!S.onb) U.page = S.ob && S.ob.mode === 'check' ? 'check' : 'onb';
render(); setInterval(tick, 200); const finder = (id) => id === '_neu' ? U.neu : id === '_ed' ? U.ed : BY[id];
figInit(finder); setLook(lookFor(S.profile.look, S.profile.skin)); initBody(finder, S.profile.fig || 'm');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then((r) => { r.update(); let re = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!re && !S.cur) { re = true; location.reload(); } }); }).catch(() => {});
window.FW = { S: () => S, go, A, X, all, generate, tick, U: () => U, LV };
