// Oberfläche für Ernährung und Gesundheit: Tagebuch, Ziel, Tagesplan, Scanner, Wasser/Schlaf.
// Hängt sich über install(ctx) in PAGES/A/C von app.js ein.
import { S } from './store.js';
import { suggest, nbadges, shopList, buyAmount, weekReview, recipe, handMeasures, EXCL, FOODS, SLOTS, NGOALS, ACTS, needs, sum, val, dayKey, dayPlan, amount, eanOk } from './food.js';
import { lookup, search, startScan } from './scan.js';
import { dayMicro, FIBER } from './micro.js';

let X = null;            // Helfer aus app.js
let L = [];              // aktuell gezeigte Trefferliste
let P = null;            // Lebensmittel-Blatt: { food, m, edit }
let stopFn = null, scanM = 0;
let multi = false, scanN = 0; // Mehrfach-Scan: nach dem Eintragen geht der Scanner wieder auf
const $ = (q) => document.querySelector(q);
const nf = (x) => Math.round(x).toLocaleString('de-DE');
const n1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
const DAY = 864e5;

export const nutSet = () => !!(S.nut && S.nut.goal);
const simple = () => { const n = S.nut || {}; return n.simple != null ? !!n.simple : !!(X && X.easy()); };
const nut = () => S.nut || (S.nut = { goal: '', sex: S.profile.fig === 'f' ? 'f' : 'm', age: 28, cm: 178, act: 1.45, seed: 0 });
export const target = () => needs(nut(), S.profile.kg);
const diary = (k) => (S.food = S.food || {})[k] || [];
const diaryW = (k) => ((S.food = S.food || {})[k] = S.food[k] || []);
const dayOf = () => X.U().fd || dayKey();
const health = (k = dayKey()) => ((S.health = S.health || {})[k] = S.health[k] || { w: 0, sl: 0 });
export const waterGoal = () => Math.round(S.profile.kg * 35 / 250) * 250;
const burned = (k) => S.log.filter((s) => dayKey(s.date) === k).reduce((a, s) => a + (s.kcal || 0), 0);
const dayName = (k) => { const d = new Date(k + 'T12:00'), t = dayKey(); return k === t ? 'Heute' : k === dayKey(Date.now() - DAY) ? 'Gestern' : k === dayKey(Date.now() + DAY) ? 'Morgen' : d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' }); };
const shift = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return dayKey(d.getTime()); };
const ring = (pc, mid, sub, cls = '') => `<div class="rg ${cls}" data-k="${sub.startsWith('kcal') ? 'kcal' : sub.split(' ')[0]}" data-pc="${Math.max(0, Math.min(1, pc)) || 0}"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27"/><circle class="p" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - Math.max(0, Math.min(1, pc)) * 100}"/></svg><b>${mid}</b><small>${sub}</small></div>`;
const mbar = (n, v, g, cls) => `<div class="mb ${cls}"><span>${n}</span><div><i data-k="${cls}" data-w="${Math.min(100, g ? v / g * 100 : 0)}" style="width:${Math.min(100, g ? v / g * 100 : 0)}%"></i></div><b>${nf(v)}<small> / ${nf(g)} g</small></b></div>`;
const remember = (f) => { const r = S.recent = (S.recent || []).filter((x) => x.id !== f.id); r.unshift({ id: f.id, n: f.n, k: f.k, p: f.p, c: f.c, f: f.f, por: f.por, u: f.u, rz: f.rz }); r.length = Math.min(r.length, 30); };

// ---------- Startseite: Tagesübersicht + Gesundheit ----------
export function homeCard(weekDone, weekGoal) {
  const k = dayKey(), e = sum(diary(k)), h = health(k), wg = waterGoal(), I = X.IC || {};
  const quick = `<div class="quick"><button data-a="water" data-v="250">＋ 250 ml</button><button data-a="qkg">${I.scale || ''}${String(S.profile.kg).replace('.', ',')} kg</button><button data-a="qsl">${I.moon || ''}${h.sl ? String(h.sl).replace('.', ',') + ' h' : 'Schlaf'}</button></div>`;
  const wr = ring(h.w / wg, n1(h.w / 1000) + ' l', 'Wasser · ' + n1(wg / 1000) + ' l', 'wa');
  if (!nutSet()) return `<section class="card day"><div class="dh"><b>Heute</b></div><div class="rgs">${ring(weekGoal ? weekDone / weekGoal : 0, `${weekDone}/${weekGoal || '–'}`, 'Training', 'tr')}${wr}</div>${quick}
    <button class="btn ghost" data-a="go" data-p="nutset">Ernährungsziel festlegen</button></section>`;
  const t = target(), left = t.kcal - e.k;
  return `<section class="card day"><button class="dh" data-a="go" data-p="food"><b>Heute</b><small>${NGOALS[S.nut.goal].n} · Essen ›</small></button><div class="rgs" data-a="go" data-p="food">${ring(e.k / t.kcal, nf(Math.abs(left)), left >= 0 ? 'kcal übrig' : 'kcal drüber', left < 0 ? 'ov' : '')}${ring(e.p / t.p, nf(e.p) + ' g', 'Eiweiß · ' + nf(t.p) + ' g', 'pr')}${wr}</div>${quick}</section>`;
}
/** v2.14 Startseite als Dashboard (wie Kastel Sports, plus Ernährung): Trainingsziel heute + Ringe für kcal, Eiweiß, Ballaststoffe, Wasser, Mikronährstoffe.
 *  o = { today: heute trainiert, weekDone, weekGoal, plan: es gibt einen Plan } */
export function dashCard(o) {
  const k = dayKey(), list = diary(k), e = sum(list), h = health(k), wg = waterGoal(), I = X.IC || {}, set = nutSet(), mi = dayMicro(list, nut().sex), t = set ? target() : null;
  const tg = o.today ? ['on', '✓', 'Trainingsziel heute erreicht', 'Stark – Einheit ist eingetragen.'] : o.plan && o.weekGoal && o.weekDone >= o.weekGoal ? ['on', '✓', 'Wochenziel erreicht', 'Heute ist Erholung völlig okay.'] : o.plan ? ['', '○', 'Training heute offen', 'Starte unten dein Workout.'] : ['', '○', 'Noch kein Trainingsplan', 'Wähle ein Ziel, dann planen wir dein Training.'];
  const left = t ? t.kcal - e.k : 0;
  const rings = [
    t ? ring(e.k / t.kcal, nf(Math.abs(left)), left >= 0 ? 'kcal übrig' : 'kcal drüber', left < 0 ? 'ov' : '') : ring(0, nf(e.k), 'kcal gegessen'),
    ring(t ? e.p / t.p : 0, nf(e.p) + ' g', 'Eiweiß' + (t ? ' / ' + nf(t.p) : ''), 'pr'),
    ring(mi.fb / FIBER, nf(mi.fb) + ' g', 'Ballaststoffe', 'fb'),
    ring(h.w / wg, n1(h.w / 1000) + ' l', 'Wasser / ' + n1(wg / 1000), 'wa'),
    `<button class="rgb" data-a="micro">${ring(mi.score, Math.round(mi.score * 100) + ' %', 'Mikros', 'mi')}</button>`];
  const quick = `<div class="quick"><button data-a="water" data-v="250">＋ 250 ml</button><button data-a="qkg">${I.scale || ''}${String(S.profile.kg).replace('.', ',')} kg</button><button data-a="qsl">${I.moon || ''}${h.sl ? String(h.sl).replace('.', ',') + ' h' : 'Schlaf'}</button></div>`;
  return `<section class="card dash"><div class="tgoal ${tg[0]}"><i>${tg[1]}</i><span><b>${tg[2]}</b><small>${tg[3]}${o.plan && o.weekGoal ? ` · ${o.weekDone} von ${o.weekGoal} diese Woche` : ''}</small></span></div>
    <button class="dh" data-a="go" data-p="food"><b>Ernährung heute</b><small>${set ? NGOALS[S.nut.goal].n + ' · ' : ''}Essen ›</small></button>
    <div class="rgs r5">${rings.join('')}</div>${quick}
    ${set ? '' : '<button class="btn ghost" data-a="go" data-p="nutset">Ernährungsziel festlegen</button>'}</section>`;
}
/** Blatt: Mikronährstoffe und Ballaststoffe des Tages im Einzelnen. */
function microSheet() {
  const list = diary(dayKey()), mi = dayMicro(list, nut().sex);
  const bar = (n, v, ref, u) => `<div class="mb mi"><span>${n}</span><div><i data-k="mi${n}" data-w="${Math.min(100, v / ref * 100)}" style="width:${Math.min(100, v / ref * 100)}%"></i></div><b>${String(v).replace('.', ',')}<small> / ${ref} ${u}</small></b></div>`;
  X.openSheet(`<h2>Mikronährstoffe heute</h2><p class="hint l">Geschätzt aus deinem Tagebuch, verglichen mit dem Tagesbedarf für Erwachsene (DGE).</p>
    ${bar('Ballaststoffe', mi.fb, FIBER, 'g')}${mi.micros.map((m) => bar(m.n, m.v, m.ref, m.u)).join('')}
    <p class="hint l">${list.length ? (mi.known < 0.999 ? `Für ${Math.round(mi.known * 100)} % der Menge gibt es Werte – gescannte Produkte und eigene Rezepte zählen hier noch nicht mit. ` : '') + 'Richtwerte, keine Laboranalyse.' : 'Noch nichts eingetragen. Trag dein Essen unter „Essen“ ein, dann füllen sich die Balken.'}</p>
    <button class="btn ghost" data-a="go" data-p="food">Zum Ernährungstagebuch</button>`);
}
export function healthCard() {
  const h = health(), wg = waterGoal(), n = Math.round(wg / 250), got = Math.round(h.w / 250);
  return `<section class="card hl"><h3>Gesundheit heute</h3>
    <div class="wt"><div><b>💧 ${n1(h.w / 1000)} <small>/ ${n1(wg / 1000)} l Wasser</small></b><div class="drops">${[...Array(n)].map((_, i) => `<i class="${i < got ? 'on' : ''}"></i>`).join('')}</div></div><button class="ic" data-a="water" data-v="-250">−</button><button class="ic add" data-a="water" data-v="250">＋</button></div>
    <div class="hrow"><label>😴 Schlaf letzte Nacht<input type="number" inputmode="decimal" step="0.5" min="0" max="16" value="${h.sl || ''}" placeholder="Std." data-c="sleep"></label><label>⚖️ Gewicht in kg<input type="number" inputmode="decimal" value="${S.profile.kg}" data-c="kg"></label></div></section>`;
}
/** Abschnitt für die Fortschritt-Seite: Kalorien der letzten 7 Tage, Schnitt Wasser/Schlaf. */
const monday = (off = 0) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + off * 7); return dayKey(d.getTime()); };
const review = (off) => weekReview({ food: S.food, health: S.health, weights: S.weights, log: S.log, need: nutSet() ? target() : null, goal: nutSet() ? S.nut.goal : '' }, monday(off));
/** Kleine Karte für die Startseite: sonntags der Blick auf diese, montags auf die letzte Woche. */
export function weekTeaser() { const wd = new Date().getDay(); if (wd > 1) return ''; const off = wd === 1 ? -1 : 0, r = review(off); if (!r.nEat && !r.train) return ''; return `<section class="card wkt" data-a="wkgo" data-o="${off}"><b>📅 Dein Wochenrückblick</b><small>${r.train} × Training${r.nEat ? ` · Ø ${nf(r.kAvg)} kcal` : ''}${r.dkg != null ? ` · ${r.dkg > 0 ? '+' : ''}${n1(r.dkg)} kg` : ''}</small><i>›</i></section>`; }
export function statsCard() {
  const ks = [...Array(7)].map((_, i) => dayKey(Date.now() - (6 - i) * DAY)), eat = ks.map((k) => Math.round(sum((S.food || {})[k]).k));
  const hs = ks.map((k) => (S.health || {})[k]).filter(Boolean), avg = (f) => { const v = hs.map(f).filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
  if (!eat.some(Boolean) && !hs.length) return '<button class="btn ghost" data-a="wkgo" data-o="0">📅 Wochenrückblick</button>';
  const days = eat.filter(Boolean), t = nutSet() ? target() : null;
  return `<section class="card"><h3>Ernährung &amp; Gesundheit · 7 Tage</h3>${eat.some(Boolean) ? X.bars(eat, ks.map((k) => new Date(k + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short' }))) + `<p class="hint">Gegessen: Ø ${nf(days.reduce((a, b) => a + b, 0) / days.length)} kcal an ${days.length} ${days.length === 1 ? 'Tag' : 'Tagen'}${t ? ` · Ziel ${nf(t.kcal)}` : ''}</p>` : ''}
    <div class="tiles t2"><div><b>${avg((h) => h.w) ? n1(avg((h) => h.w) / 1000) + ' l' : '–'}</b>Wasser Ø</div><div><b>${avg((h) => h.sl) ? n1(avg((h) => h.sl)) + ' h' : '–'}</b>Schlaf Ø</div></div><button class="btn ghost" data-a="wkgo" data-o="0">📅 Wochenrückblick</button></section>`;
}

// ---------- Blätter ----------
const row = (f, i) => `<button class="ex fr" data-a="fpick" data-i="${i}"><span><b>${X.esc(f.n)}</b><small>${f.k} kcal · ${n1(f.p)} g Eiweiß je 100 g</small></span><i>＋</i></button>`;
function listHtml(q) {
  const own = [...(S.myfood || []), ...(S.recent || [])], seen = new Set(), all = [...own, ...FOODS].filter((f) => !seen.has(f.id) && seen.add(f.id));
  const t = q.trim().toLowerCase(); L = (t ? all.filter((f) => f.n.toLowerCase().includes(t)) : [...own.filter((f, i, a) => a.findIndex((x) => x.id === f.id) === i).slice(0, 8), ...FOODS.slice(0, 12)]).slice(0, 40);
  return (t || !own.length ? '' : '<small class="vt">Zuletzt &amp; eigene</small>') + (L.length ? L.map(row).join('') : '<p class="hint">Nichts gefunden – probier die Online-Suche oder leg es selbst an.</p>');
}
const favHtml = () => (S.favs || []).length ? '<small class="vt">Lieblingsmahlzeiten</small>' + S.favs.map((f, i) => `<div class="fav"><button class="ex fr" data-a="favadd" data-i="${i}"><span><b>★ ${X.esc(f.n)}</b><small>${nf(sum(f.items).k)} kcal · ${nf(sum(f.items).p)} g Eiweiß · ${f.items.length} Teile</small></span><i>＋</i></button><button class="ic" data-a="favdel" data-i="${i}" title="Entfernen">✕</button></div>`).join('') : '';
function addSheet(m) {
  scanM = m;
  X.openSheet(`<h2>Hinzufügen</h2><div class="seg sm">${SLOTS.map((s, i) => `<button data-a="fslot" data-m="${i}" class="${i === m ? 'on' : ''}">${s}</button>`).join('')}</div>
    <div class="row"><input id="fq" placeholder="Lebensmittel suchen …" autocomplete="off"><button class="ic cam" data-a="fscan" title="Barcode scannen">📷</button></div>
    <div id="favs">${favHtml()}</div><div id="flist">${listHtml('')}</div>
    <button class="btn ghost" data-a="fonline">🌐 Online suchen</button><button class="btn ghost" data-a="fown">＋ Eigenes Lebensmittel anlegen</button>
    <p class="hint">Online-Suche und Barcodes nutzen die freie Datenbank Open Food Facts.</p>`);
}
function foodSheet(food, m, edit = null, g = null) {
  P = { food, m, edit }; g = g || food.por || 100;
  const qs = [...new Set([food.por || 100, 50, 100, 150, 200, 300])].sort((a, b) => a - b);
  X.openSheet(`<h2>${X.esc(food.n)}</h2><p class="hint l">je 100 g: ${food.k} kcal · ${n1(food.p)} g Eiweiß · ${n1(food.c)} g Kohlenhydrate · ${n1(food.f)} g Fett</p>
    <div class="seg sm">${SLOTS.map((s, i) => `<button data-a="fslot2" data-m="${i}" class="${i === m ? 'on' : ''}">${s}</button>`).join('')}</div>
    <label class="fld big">Wie viel hast du gegessen? (Gramm / ml)<input id="fg" type="number" inputmode="decimal" min="1" value="${g}"></label>
    <div class="chips">${qs.map((q) => `<button class="chip" data-a="fq" data-g="${q}">${q} g</button>`).join('')}${food.u ? (food.rz ? [0.5, 1, 1.5, 2] : [1, 2, 3]).map((n) => `<button class="chip" data-a="fq" data-g="${Math.round(n * food.u)}">${String(n).replace('.', ',')} ${food.rz ? (n === 1 ? 'Portion' : 'Portionen') : 'Stück'}</button>`).join('') : ''}</div>
    ${handMeasures(food).length ? `<div class="hm"><small>Ohne Waage schätzen <button class="q" data-a="hmq" aria-label="Erklärung">?</button></small><div class="chips">${handMeasures(food).map(([i, n, q]) => `<button class="chip" data-a="fq" data-g="${q}">${i} ${n} <b>≈ ${q} g</b></button>`).join('')}</div></div>` : ''}
    <div id="fsum" class="fsum"></div>
    <button class="btn big" data-a="fsave">${edit === null ? 'Eintragen' : 'Speichern'}</button>${edit === null ? '' : '<button class="btn ghost danger" data-a="fdel">Eintrag löschen</button>'}`);
  fsum();
}
function fsum() { const el = $('#fsum'); if (!el || !P) return; const g = Math.max(0, parseFloat(($('#fg').value || '0').replace(',', '.')) || 0), v = val({ ...P.food, g }); el.innerHTML = `<div><b>${nf(v.k)}</b>kcal</div><div><b>${n1(v.p)}</b>g Eiweiß</div>${simple() ? '' : `<div><b>${n1(v.c)}</b>g KH</div><div><b>${n1(v.f)}</b>g Fett</div>`}`; }
function ownSheet(code = '', name = '') {
  X.openSheet(`<h2>Eigenes Lebensmittel</h2><p class="hint l">Die Werte stehen auf der Packung unter „Nährwerte je 100 g“.</p>
    <label class="fld">Name<input id="on" value="${X.esc(name)}" maxlength="50" placeholder="z. B. Omas Linsensuppe"></label>
    <div class="hrow"><label>kcal je 100 g<input id="ok" type="number" inputmode="decimal"></label><label>Eiweiß g<input id="op" type="number" inputmode="decimal"></label></div>
    <div class="hrow"><label>Kohlenhydrate g<input id="oc" type="number" inputmode="decimal"></label><label>Fett g<input id="of" type="number" inputmode="decimal"></label></div>
    <input id="ocode" type="hidden" value="${X.esc(code)}"><button class="btn big" data-a="fownsave">Weiter</button>`);
}
// ---------- Bewegung: Ringe, Balken und Zahlen laufen vom alten zum neuen Wert ----------
const PREV = {}, PREVN = {}, PREVW = {}; let prevDay = '';
function count(b, k) {
  const m = /^([\d.]+)( g)?$/.exec(b.textContent); if (!m) return; const to = +m[1].replace(/\./g, ''), from = PREVN[k] === undefined ? 0 : PREVN[k]; PREVN[k] = to; if (from === to) return;
  const t0 = performance.now(), suf = m[2] || ''; const step = (t) => { if (!b.isConnected) return; const p = Math.min(1, (t - t0) / 600), e = 1 - (1 - p) ** 3; b.textContent = nf(from + (to - from) * e) + suf; if (p < 1) requestAnimationFrame(step); }; b.textContent = nf(from) + suf; requestAnimationFrame(step);
}
/** Abzeichen für Ernährung; neue werden einmal gemeldet und in S.nb gemerkt. */
export const badges = () => nbadges({ food: S.food, health: S.health, need: nutSet() ? target() : null, wgoal: waterGoal(), scans: (S.nstat || {}).sc || 0, recipes: (S.myfood || []).filter((f) => f.rz).length }).map((b) => ({ ...b, got: b.got || (S.nb || []).includes(b.id) })); // einmal verdient bleibt verdient, auch wenn sich das Ziel ändert
function badgeCheck() { const have = S.nb = S.nb || [], neu = badges().filter((b) => b.got && !have.includes(b.id)); if (!neu.length) return; neu.forEach((b) => have.push(b.id)); X.save(); const b = neu[neu.length - 1]; setTimeout(() => { X.toast(`${b.i} Abzeichen: ${b.n}`); X.beep && X.beep([660, 880, 1320], 0.08); }, 900); }
const adjCard = () => { if (!nutSet()) return ''; const s = suggest({ weights: S.weights, food: S.food, goal: S.nut.goal, adjT: S.nut.adjT }); return s ? `<section class="card adj"><b>⚖️ Kalorienziel anpassen?</b><p>${s.t}</p><div class="row"><button class="btn ghost" data-a="adjno">Nicht jetzt</button><button class="btn" data-a="adjok" data-d="${s.delta}">Übernehmen</button></div></section>` : ''; };
export function animate() {
  if (!X) return; if (['food', 'home', 'week'].includes(X.U().page)) badgeCheck(); const day = dayOf() + X.U().page, same = day === prevDay; prevDay = day;
  document.querySelectorAll('#main .rg').forEach((el) => {
    const k = el.dataset.k, pc = +el.dataset.pc, old = PREV[k], from = old === undefined ? 0 : old, c = el.querySelector('circle.p'); PREV[k] = pc; count(el.querySelector('b'), k);
    if (from !== pc) { c.style.transition = 'none'; c.style.strokeDashoffset = 100 - from * 100; void c.getBoundingClientRect(); c.style.transition = ''; c.style.strokeDashoffset = 100 - pc * 100; }
    if (same && old !== undefined && old < 1 && pc >= 1 && (k === 'Eiweiß' || k === 'Training')) { el.classList.add('hit'); X.buzz && X.buzz([30, 50, 30]); X.beep && X.beep([660, 880, 1320], 0.08); X.toast(k === 'Eiweiß' ? 'Eiweißziel geschafft 💪' : 'Wochenziel geschafft 🏆'); }
  });
  document.querySelectorAll('#main .mb i').forEach((el) => { const k = el.dataset.k, w = +el.dataset.w, from = PREVW[k] === undefined ? 0 : PREVW[k]; PREVW[k] = w; if (from === w) return; if (k === 'pr' && same && from < 100 && w >= 100) { el.closest('.mb').classList.add('hit'); X.buzz && X.buzz([30, 50, 30]); X.beep && X.beep([660, 880, 1320], 0.08); X.toast('Eiweißziel geschafft 💪'); } el.style.transition = 'none'; el.style.width = from + '%'; void el.getBoundingClientRect(); el.style.transition = ''; el.style.width = w + '%'; });
}
export function stopCam() { if (stopFn) { try { stopFn(); } catch (e) { /* schon aus */ } stopFn = null; } }
async function found(code) {
  const st = $('#scst'); if (st) st.textContent = 'Barcode ' + code + ' – suche Produkt …';
  const fr = $('.scan .frame'); if (fr) { fr.classList.add('ok'); X.buzz && X.buzz(40); X.beep && X.beep([988, 1480], 0.07); await new Promise((r) => setTimeout(r, 380)); }
  const hit = [...(S.myfood || []), ...(S.recent || [])].find((f) => f.code === code || f.id === 'ean' + code);
  try {
    const f = hit || await lookup(code);
    if (f) { foodSheet(f, scanM); P.scan = true; return; }
    X.toast('Produkt nicht in der Datenbank'); ownSheet(code);
  } catch (e) { X.toast('Keine Verbindung zur Datenbank'); ownSheet(code); }
}
async function scanSheet() {
  X.openSheet(`<h2>Barcode scannen</h2><div class="scan"><video id="scv" playsinline muted></video><div class="frame"><i></i></div></div>
    <p class="hint" id="scst">Kamera startet …</p>
    <div class="row mrow"><button class="chip tg ${multi ? 'on' : ''}" data-a="fmulti">${scanN ? 'Mehrere' : 'Mehrere nacheinander'}</button>${scanN ? `<b class="scn">${scanN} eingetragen</b><button class="btn sm" data-a="close">Fertig</button>` : ''}</div>
    <div class="row"><input id="fcode" inputmode="numeric" placeholder="oder Nummer unter dem Strichcode eintippen"><button class="btn sm" data-a="fcode">Suchen</button></div>`);
  try { stopFn = await startScan($('#scv'), (code) => { stopFn = null; found(code); }); if (!$('#scv')) return stopCam(); $('#scst').textContent = 'Halte den Strichcode ruhig in den Rahmen.'; }
  catch (e) { const st = $('#scst'); if (st) st.textContent = e && e.name === 'NotAllowedError' ? 'Kein Zugriff auf die Kamera – bitte in den iPhone-Einstellungen erlauben oder die Nummer eintippen.' : 'Kamera nicht verfügbar – tippe die Nummer unter dem Strichcode ein.'; }
}

// ---------- Seiten, Aktionen, Eingaben ----------
export function install(ctx) {
  X = ctx; const { PAGES, A, C, esc, head, go, render, save, toast } = ctx;
  A.hmq = () => toast('Grobe Richtwerte mit deiner Hand – mehr unter Profil → Begriffe');
  A.micro = () => microSheet();

  PAGES.food = () => {
    const k = dayOf(), list = diary(k), e = sum(list), set = nutSet(), t = set ? target() : null, left = set ? t.kcal - e.k : 0, b = burned(k);
    const nav = `<div class="dnav"><button class="ic" data-a="fday" data-d="-1">‹</button><b>${dayName(k)}</b><button class="ic" data-a="fday" data-d="1" ${k >= dayKey() ? 'disabled' : ''}>›</button></div>`;
    const top = set ? `<section class="card fsumc"><div class="rgs one">${ring(e.k / t.kcal, nf(Math.abs(left)), left >= 0 ? 'kcal übrig' : 'kcal drüber', 'xl ' + (left < 0 ? 'ov' : ''))}<div class="mbs">${mbar('Eiweiß', e.p, t.p, 'pr')}${simple() ? `<p class="hint l smp">Einfache Ansicht: Kalorien und Eiweiß reichen für den Anfang.</p>` : mbar('Kohlenhydrate', e.c, t.c, 'kh') + mbar('Fett', e.f, t.f, 'ft')}</div></div>
        <p class="hint">Ziel ${nf(t.kcal)} kcal · gegessen ${nf(e.k)}${b ? ` · im Training verbrannt ${nf(b)}` : ''}</p>${ctx.easy() ? ctx.glrow(simple() ? ['kcal', 'bedarf', 'eiweiss'] : ['kcal', 'bedarf', 'eiweiss', 'kh', 'fett']) : ''}</section>`
      : `<section class="card"><h2>Dein Ernährungsziel</h2><p class="hint l">Abnehmen, halten, Lean Bulk oder Bulk – die App rechnet daraus deine Kalorien und Makros aus und schlägt dir passende Tage vor.</p><button class="btn big" data-a="go" data-p="nutset">Ziel festlegen</button>${list.length ? `<p class="hint">Heute bisher ${nf(e.k)} kcal · ${nf(e.p)} g Eiweiß</p>` : ''}</section>`;
    const prev = diary(shift(k, -1));
    const meals = SLOTS.map((s, m) => { const its = list.map((x, i) => [x, i]).filter(([x]) => (x.m || 0) === m), ms = sum(its.map(([x]) => x));
      const yk = sum(prev.filter((x) => (x.m || 0) === m)).k;
      return `<section class="card meal"><div class="mh"><b>${s}</b><small>${its.length ? nf(ms.k) + ' kcal' : ''}</small>${its.length ? `<button class="ic" data-a="ffav" data-m="${m}" title="Als Lieblingsmahlzeit merken">☆</button>` : ''}<button class="ic add" data-a="fadd" data-m="${m}">＋</button></div>
        ${!its.length && yk ? `<button class="rep" data-a="frep" data-m="${m}">↺ Wie ${k === dayKey() ? 'gestern' : 'am Vortag'} · ${nf(yk)} kcal</button>` : ''}
        ${its.map(([x, i]) => `<button class="fe" data-a="fedit" data-i="${i}"><span>${esc(x.n)}<small>${x.g} g · ${n1(x.p * x.g / 100)} g Eiweiß</small></span><b>${nf(x.k * x.g / 100)}</b></button>`).join('')}</section>`; }).join('');
    return head('Ernährung', '', `<button class="ic" data-a="go" data-p="nutset">⚙</button>`) + nav + top + adjCard() +
      `<div class="qa"><button data-a="fscanq"><i>📷</i>Scannen</button><button data-a="fadd" data-m="${new Date().getHours() < 10 ? 0 : new Date().getHours() < 15 ? 1 : new Date().getHours() < 21 ? 2 : 3}"><i>🔍</i>Suchen</button><button data-a="go" data-p="mealplan"><i>📋</i>Tagesplan</button></div>` + meals + (list.length ? '<p class="hint">Eintrag nach links wischen = löschen · seitlich wischen = anderer Tag</p>' : '');
  };

  PAGES.nutset = () => {
    const n = nut(), t = target(), g = NGOALS[n.goal], floor = n.goal === 'cut' && t.kcal <= (n.sex === 'f' ? 1200 : 1500);
    const num = (k, v, lab) => `<label>${lab}<input type="number" inputmode="decimal" value="${v}" data-c="nut" data-k="${k}"></label>`;
    return head('Ernährungsziel', 'food') + `
      <div class="ngs">${Object.entries(NGOALS).map(([id, x]) => `<button class="ng ${n.goal === id ? 'on' : ''}" data-a="ngoal" data-id="${id}"><i>${x.i}</i><b>${x.n}</b><small>${x.t}</small></button>`).join('')}</div>
      <section class="card"><h3>Über dich</h3>
        <div class="hrow"><label>Geschlecht<select data-c="nut" data-k="sex"><option value="m" ${n.sex === 'f' ? '' : 'selected'}>Mann</option><option value="f" ${n.sex === 'f' ? 'selected' : ''}>Frau</option></select></label>${num('age', n.age, 'Alter')}</div>
        <div class="hrow">${num('cm', n.cm, 'Größe in cm')}<label>Gewicht in kg<input type="number" inputmode="decimal" value="${S.profile.kg}" data-c="kg"></label></div>
        <label class="fld">Alltag und Sport<select data-c="nut" data-k="act">${ACTS.map(([v, l]) => `<option value="${v}" ${+n.act === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></section>
      <section class="card"><h3>Das esse ich nicht</h3><div class="chips">${Object.entries(EXCL).map(([k, x]) => `<button class="chip tg ${(n.ex || []).includes(k) ? 'on' : ''}" data-a="nex" data-k="${k}">${x[0]}</button>`).join('')}</div><p class="hint l">Gilt für den Tagesplan – kein Fleisch und kein Fisch ergibt vegetarisch, dazu ohne Milch und Eier vegan.</p></section>
      ${g ? `<section class="card res"><small class="vt">${g.i} ${g.n} – dein Tagesziel</small><b class="kc">${nf(t.kcal)} <small>kcal</small></b>
        <div class="tiles t3"><div><b>${t.p} g</b>Eiweiß</div><div><b>${t.c} g</b>Kohlenhydrate</div><div><b>${t.f} g</b>Fett</div></div>${ctx.glrow(['bedarf', n.goal === 'cut' ? 'defizit' : 'ueberschuss', 'eiweiss', 'kh', 'fett'])}
        ${n.adj ? `<p class="hint warn">Angepasst um ${n.adj > 0 ? '+' : '−'}${Math.abs(n.adj)} kcal nach deinem Gewichtsverlauf · <button class="lnk in" data-a="adjreset">zurücksetzen</button></p>` : ''}
        <p class="hint">Grundumsatz ${nf(t.bmr)} · Gesamtumsatz ${nf(t.tdee)} kcal${t.wk ? ` · etwa ${t.wk > 0 ? '+' : '−'}${n1(Math.abs(t.wk))} kg pro Woche` : ''}</p>
        ${floor ? '<p class="hint warn">Untergrenze erreicht – weniger wäre auf Dauer nicht gesund.</p>' : ''}${n.goal === 'bulk' ? '<p class="hint warn">Großer Überschuss: Du wirst schnell schwerer, baust aber auch mehr Fett auf als beim Lean Bulk.</p>' : ''}
        <label class="fld chk smc"><input type="checkbox" ${simple() ? 'checked' : ''} data-c="nsimple"> Einfache Ansicht: im Tagebuch nur Kalorien und Eiweiß zeigen</label>
        <button class="btn big" data-a="go" data-p="food">Fertig</button><button class="btn ghost" data-a="go" data-p="mealplan">📋 Passenden Tagesplan ansehen</button></section>
        <p class="hint">Alle Zahlen sind Schätzwerte nach der Mifflin-St-Jeor-Formel und ersetzen keine ärztliche Beratung.</p>` : '<p class="hint">Wähle oben dein Ziel – die Zahlen kannst du jederzeit ändern.</p>'}`;
  };

  const popt = (di) => ({ ex: nut().ex || [], sw: (nut().sw || {})[di] || [], boost: ctx.boost() });
  PAGES.mealplan = () => {
    if (!nutSet()) return head('Tagesplan', 'food') + `<p class="empty">Lege zuerst dein Ernährungsziel fest – daraus entsteht dein Plan.</p><button class="btn big" data-a="go" data-p="nutset">Ziel festlegen</button>`;
    const U = ctx.U(), n = nut(), t = target(), td = (new Date().getDay() + 6) % 7, di = U.mp == null ? td : U.mp, pl = dayPlan(t, n.goal, di + (n.seed || 0) * 7, popt(di)), exn = (n.ex || []).map((k) => EXCL[k][0]);
    return head('Tagesplan', 'food', `<button class="ic" data-a="mpnew" title="Andere Gerichte">↻</button>`) + `
      <div class="daysel wk">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d, i) => `<button data-a="mpday" data-i="${i}" class="${i === di ? 'on' : ''}">${d}</button>`).join('')}</div>
      <section class="card res"><small class="vt">${NGOALS[n.goal].i} ${NGOALS[n.goal].n} · Ziel ${nf(t.kcal)} kcal · ${t.p} g Eiweiß</small>
        <div class="tiles"><div><b>${nf(pl.tot.k)}</b>kcal</div><div><b>${nf(pl.tot.p)} g</b>Eiweiß</div><div><b>${nf(pl.tot.c)} g</b>KH</div><div><b>${nf(pl.tot.f)} g</b>Fett</div></div>
        <button class="lnk" data-a="go" data-p="nutset">${exn.length ? esc(exn.join(' · ')) + ' – ändern' : 'Etwas weglassen? (vegetarisch, ohne Milch …)'}</button>${ctx.boostNote()}</section>
      ${pl.meals.map((m, s) => { const ms = sum(m.items); return `<section class="card meal"><div class="mh"><b>${SLOTS[s]}</b><small>${nf(ms.k)} kcal · ${nf(ms.p)} g Eiweiß</small><button class="ic" data-a="mpswap" data-s="${s}" title="Anderes Gericht">⇄</button><button class="ic add" data-a="mpadd" data-s="${s}" title="Ins Tagebuch">＋</button></div><p class="mn">${esc(m.n)}</p>
        ${m.items.map((it) => `<div class="fe st"><span>${esc(it.n)}<small>${amount(it)}</small></span><b>${nf(it.k * it.g / 100)}</b></div>`).join('')}</section>`; }).join('')}
      <button class="btn ghost" data-a="go" data-p="shop">🛒 Einkaufsliste für die Woche</button>
      <button class="btn big" data-a="mpall">Ganzen Tag ins Tagebuch übernehmen</button><button class="btn ghost" data-a="mpnew">↻ Andere Gerichte vorschlagen</button>
      <p class="hint">Die Portionen sind auf dein Kalorien- und Eiweißziel gerechnet. ⇄ tauscht ein Gericht, ＋ trägt es für heute ein.</p>`;
  };

  // ---------- Einkaufsliste ----------
  const shopData = () => { const n = nut(); return shopList(target(), n.goal, (n.seed || 0) * 7, { ex: n.ex, sw: n.sw, boost: ctx.boost() }); };
  const shopDone = () => (S.shop = S.shop || { done: [] }).done; // Haken bleiben, auch wenn sich der Plan ändert – gezählt wird nur, was noch auf der Liste steht
  PAGES.shop = () => {
    if (!nutSet()) return head('Einkaufsliste', 'food') + `<p class="empty">Lege zuerst dein Ernährungsziel fest.</p><button class="btn big" data-a="go" data-p="nutset">Ziel festlegen</button>`;
    const L = shopData(), ids = new Set(L.flatMap((c) => c.items.map((it) => it.id))), done = shopDone().filter((id) => ids.has(id)), all = ids.size;
    return head('Einkaufsliste', 'mealplan', `<button class="ic" data-a="shcopy" title="Teilen">⇪</button>`) + `
      <section class="card shp"><b>${done.length} von ${all} im Korb</b><div class="pbar2"><i style="width:${all ? done.length / all * 100 : 0}%"></i></div><small>Alles für deinen Wochenplan Mo–So. Reis, Nudeln, Kartoffeln und Hülsenfrüchte sind gekocht gewogen – trocken brauchst du etwa ein Drittel.</small></section>
      ${L.map((c) => `<section class="card meal"><div class="mh"><b>${c.cat}</b><small>${c.items.filter((it) => done.includes(it.id)).length}/${c.items.length}</small></div>${c.items.map((it) => `<button class="fe bi ${done.includes(it.id) ? 'got' : ''}" data-a="shtog" data-id="${it.id}"><i class="cb"></i><span>${esc(it.n)}</span><b>${buyAmount(it)}</b></button>`).join('')}</section>`).join('')}
      ${done.length ? '<button class="btn ghost" data-a="shclr">Alle Haken entfernen</button>' : ''}<p class="hint">Die Liste folgt deinem Tagesplan – tauschst du dort Gerichte, ändert sie sich mit.</p>`;
  };
  // ---------- Wochenrückblick ----------
  PAGES.week = () => {
    const off = ctx.U().wk || 0, r = review(off), t = nutSet() ? target() : null, d0 = new Date(r.keys[0] + 'T12:00'), d1 = new Date(r.keys[6] + 'T12:00'), fmt = (d) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
    const nav = `<div class="dnav"><button class="ic" data-a="wknav" data-d="-1">‹</button><b>${off === 0 ? 'Diese Woche' : off === -1 ? 'Letzte Woche' : fmt(d0) + ' – ' + fmt(d1)}</b><button class="ic" data-a="wknav" data-d="1" ${off >= 0 ? 'disabled' : ''}>›</button></div>`;
    const v = r.verdict, tile = (b, l) => `<div><b>${b}</b>${l}</div>`;
    return head('Wochenrückblick', 'stats') + nav + adjCard() + (v ? `<section class="card vd ${v.ok ? 'vgood' : v.ok === false ? 'vwarn' : ''}"><i>${v.ok ? '✓' : v.ok === false ? '↗' : '…'}</i><p>${v.t}</p></section>` : `<section class="card"><p class="hint l">Mit einem Ernährungsziel bekommst du hier eine Einschätzung, ob du auf Kurs bist.</p><button class="btn ghost" data-a="go" data-p="nutset">Ziel festlegen</button></section>`) + `
      <div class="tiles t3">${tile(r.train, 'Trainings')}${tile(r.burn ? nf(r.burn) : '–', 'kcal verbrannt')}${tile(r.dkg != null ? (r.dkg > 0 ? '+' : '') + n1(r.dkg) + ' kg' : r.kg1 != null ? n1(r.kg1) + ' kg' : '–', 'Gewicht')}</div>
      <section class="card"><h3>Kalorien je Tag${t ? ` · Ziel ${nf(t.kcal)}` : ''}</h3>${r.nEat ? X.bars(r.eat, r.keys.map((k) => new Date(k + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short' }))) : '<p class="hint">Nichts eingetragen.</p>'}
        <div class="tiles t2">${tile(r.nEat ? nf(r.kAvg) : '–', 'kcal Ø an ' + r.nEat + (r.nEat === 1 ? ' Tag' : ' Tagen'))}${tile(r.nEat ? r.pAvg + ' g' : '–', 'Eiweiß Ø' + (t ? ' · Ziel ' + t.p + ' g' : ''))}${tile(r.wAvg ? n1(r.wAvg / 1000) + ' l' : '–', 'Wasser Ø')}${tile(r.slAvg ? n1(r.slAvg) + ' h' : '–', 'Schlaf Ø')}</div></section>
      <p class="hint">Eine Woche schwankt immer – wichtig ist die Richtung über mehrere Wochen.</p>`;
  };

  const plan = () => { const U = ctx.U(), td = (new Date().getDay() + 6) % 7, n = nut(); const di = U.mp == null ? td : U.mp; return dayPlan(target(), n.goal, di + (n.seed || 0) * 7, popt(di)); };
  const putMeal = (m) => m.items.forEach((it) => diaryW(dayKey()).push({ id: it.id, n: it.n, g: it.g, k: it.k, p: it.p, c: it.c, f: it.f, m: m.slot }));
  // Löschen mit Rückgängig: die Meldung antippen holt den Eintrag zurück
  const del = (i) => { const k = dayOf(), list = diary(k), x = list.splice(i, 1)[0]; if (!x) return; save(); render(); toast('Eintrag gelöscht · Rückgängig', () => { diaryW(k).splice(Math.min(i, diaryW(k).length), 0, x); save(); render(); }); };
  Object.assign(A, {
    fday: (d) => { const k = shift(dayOf(), +d.d); if (k > dayKey()) return; ctx.U().fd = k; render(); ctx.slide(+d.d > 0 ? 'sl' : 'sr'); },
    fadd: (d) => addSheet(+d.m), fslot: (d) => { scanM = +d.m; document.querySelectorAll('[data-a=fslot]').forEach((b) => b.classList.toggle('on', +b.dataset.m === scanM)); },
    fslot2: (d) => { P.m = +d.m; document.querySelectorAll('[data-a=fslot2]').forEach((b) => b.classList.toggle('on', +b.dataset.m === P.m)); },
    fpick: (d) => foodSheet(L[+d.i], scanM),
    fq: (d) => { $('#fg').value = d.g; fsum(); },
    fedit: (d) => { const x = diary(dayOf())[+d.i]; foodSheet(x, x.m || 0, +d.i, x.g); },
    fsave: () => {
      const g = Math.round(parseFloat(($('#fg').value || '0').replace(',', '.')) * 10) / 10; if (!(g > 0)) return toast('Bitte eine Menge eintragen');
      const f = P.food, list = diaryW(dayOf()), en = { id: f.id, n: f.n, g, k: f.k, p: f.p, c: f.c, f: f.f, m: P.m };
      if (P.edit === null) { list.push(en); remember(f); } else list[P.edit] = en;
      const again = P.scan && multi && P.edit === null; if (P.scan && P.edit === null) { S.nstat = S.nstat || {}; S.nstat.sc = (S.nstat.sc || 0) + 1; }
      save(); toast(`${nf(f.k * g / 100)} kcal eingetragen`); ctx.closeSheet(); if (ctx.U().page !== 'food') go('food'); else render();
      if (again) { scanN++; scanSheet(); }
    },
    fdel: () => { ctx.closeSheet(); del(P.edit); },
    frep: (d) => { const k = dayOf(), src = diary(shift(k, -1)).filter((x) => (x.m || 0) === +d.m); if (!src.length) return; diaryW(k).push(...src.map((x) => ({ ...x }))); save(); render(); toast(`${SLOTS[+d.m]} übernommen · ${nf(sum(src).k)} kcal`); },
    ffav: (d) => { const its = diary(dayOf()).filter((x) => (x.m || 0) === +d.m); if (!its.length) return; ctx.openSheet(`<h2>Lieblingsmahlzeit</h2><p class="hint l">${its.length} ${its.length === 1 ? 'Teil' : 'Teile'} · ${nf(sum(its).k)} kcal. Du findest sie danach unter ＋ ganz oben und trägst sie mit einem Tipp ein.</p><label class="fld">Name<input id="favn" maxlength="40" value="${esc(its.length === 1 ? its[0].n : its[0].n.split(' (')[0] + ' & mehr')}"></label><input id="favm" type="hidden" value="${+d.m}"><button class="btn big" data-a="favsave">Merken</button>
      <h3>Oder als Rezept</h3><p class="hint l">Für Gekochtes, das du auf mehrere Portionen aufteilst: die App rechnet die Nährwerte je Portion aus (zusammen ${nf(its.reduce((a, x) => a + x.g, 0))} g). Das Rezept findest du danach in der Suche.</p><div class="hrow"><label>Ergibt Portionen<input id="rzn" type="number" inputmode="numeric" min="1" max="40" value="2"></label><button class="btn ghost rzb" data-a="rzsave">Rezept speichern</button></div>`); },
    rzsave: () => { const m = +$('#favm').value, its = diary(dayOf()).filter((x) => (x.m || 0) === m), n = ($('#favn').value.trim() || 'Rezept').slice(0, 40), por = Math.max(1, Math.min(40, Math.round(+$('#rzn').value) || 1)), f = recipe(n, its, por); if (!f) return toast('Rezept ist leer');
      (S.myfood = S.myfood || []).unshift(f); S.myfood.length = Math.min(S.myfood.length, 200); save(); ctx.closeSheet(); toast(`Rezept gespeichert · ${nf(f.k * f.u / 100)} kcal je Portion`); },
    favsave: () => { const m = +$('#favm').value, its = diary(dayOf()).filter((x) => (x.m || 0) === m).map(({ id, n, g, k, p, c, f }) => ({ id, n, g, k, p, c, f })), n = $('#favn').value.trim() || SLOTS[m]; const fv = S.favs = S.favs || []; fv.unshift({ n: n.slice(0, 40), items: its }); fv.length = Math.min(fv.length, 15); save(); ctx.closeSheet(); toast('★ ' + n + ' gemerkt'); },
    favadd: (d) => { const f = (S.favs || [])[+d.i]; if (!f) return; diaryW(dayOf()).push(...f.items.map((x) => ({ ...x, m: scanM }))); save(); ctx.closeSheet(); toast(`${f.n} eingetragen · ${nf(sum(f.items).k)} kcal`); if (ctx.U().page !== 'food') go('food'); else render(); },
    favdel: (d) => { S.favs.splice(+d.i, 1); save(); $('#favs').innerHTML = favHtml(); },
    shtog: (d, el) => { const dn = shopDone(), i = dn.indexOf(d.id); if (i < 0) dn.push(d.id); else dn.splice(i, 1); save(); ctx.buzz && ctx.buzz(10); const y = document.querySelector('#main').scrollTop; render(); document.querySelector('#main').scrollTop = y; },
    shclr: () => { shopDone().length = 0; save(); render(); },
    shcopy: async () => { const txt = 'Einkaufsliste (Kastel Sports)\n' + shopData().map((c) => '\n' + c.cat + '\n' + c.items.map((it) => '☐ ' + it.n + ' – ' + buyAmount(it)).join('\n')).join('\n'); if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } ctx.copy(txt, 'Einkaufsliste kopiert', 'Einkaufsliste:'); },
    wkgo: (d) => { ctx.U().wk = +d.o || 0; go('week'); }, wknav: (d) => { const U = ctx.U(), o = (U.wk || 0) + +d.d; if (o > 0) return; U.wk = o; render(); ctx.slide(+d.d > 0 ? 'sl' : 'sr'); },
    fmulti: (d, el) => { multi = !multi; el.classList.toggle('on', multi); },
    fscan: () => { scanN = 0; scanSheet(); }, fscanq: () => { scanN = 0; const h = new Date().getHours(); scanM = h < 10 ? 0 : h < 15 ? 1 : h < 21 ? 2 : 3; scanSheet(); },
    fcode: () => { const c = ($('#fcode').value || '').replace(/\D/g, ''); if (!eanOk(c)) return toast('Das ist keine gültige Barcode-Nummer'); stopCam(); found(c.length === 12 ? '0' + c : c); },
    fonline: async () => {
      const q = ($('#fq').value || '').trim(), el = $('#flist'); if (q.length < 2) return toast('Erst einen Suchbegriff eintippen');
      el.innerHTML = '<p class="hint">Suche online …</p>';
      try { const r = await search(q); if (!$('#flist')) return; L = r; $('#flist').innerHTML = r.length ? r.map(row).join('') : '<p class="hint">Online nichts gefunden.</p>'; }
      catch (e) { if ($('#flist')) $('#flist').innerHTML = '<p class="hint">Keine Verbindung – später noch einmal versuchen.</p>'; }
    },
    fown: () => ownSheet('', ($('#fq') || {}).value || ''),
    fownsave: () => {
      const v = (id) => Math.max(0, parseFloat(($(id).value || '0').replace(',', '.')) || 0), n = $('#on').value.trim(), code = $('#ocode').value;
      if (!n || !(v('#ok') > 0)) return toast('Name und Kalorien werden gebraucht');
      const f = { id: 'my' + Date.now().toString(36), n: n.slice(0, 50), k: Math.round(v('#ok')), p: v('#op'), c: v('#oc'), f: v('#of'), por: 100 }; if (code) f.code = code;
      (S.myfood = S.myfood || []).unshift(f); S.myfood.length = Math.min(S.myfood.length, 200); save(); foodSheet(f, scanM);
    },
    ngoal: (d) => { const n = nut(); if (n.goal !== d.id) { n.adj = 0; n.adjT = 0; } n.goal = d.id; save(); render(); },
    adjok: (d) => { const n = nut(); n.adj = Math.max(-400, Math.min(400, (n.adj || 0) + +d.d)); n.adjT = Date.now(); save(); render(); toast(`Neues Ziel: ${nf(target().kcal)} kcal`); },
    adjno: () => { nut().adjT = Date.now(); save(); render(); toast('Ich frage in zwei Wochen wieder'); },
    adjreset: () => { const n = nut(); n.adj = 0; n.adjT = 0; save(); render(); },
    mpday: (d) => { ctx.U().mp = +d.i; render(); }, mpnew: () => { nut().seed = (nut().seed || 0) + 1; nut().sw = {}; save(); render(); },
    mpswap: (d) => { const U = ctx.U(), di = U.mp == null ? (new Date().getDay() + 6) % 7 : U.mp, sw = nut().sw = nut().sw || {}, a = sw[di] = sw[di] || []; a[+d.s] = (a[+d.s] || 0) + 1; save(); render(); const c = document.querySelectorAll('.pg-mealplan .meal')[+d.s]; if (c) c.style.animation = 'fromR .24s ease both'; },
    nex: (d) => { const n = nut(), ex = n.ex = n.ex || [], i = ex.indexOf(d.k); if (i < 0) ex.push(d.k); else ex.splice(i, 1); n.sw = {}; save(); render(); },
    mpadd: (d) => { putMeal(plan().meals[+d.s]); save(); toast(SLOTS[+d.s] + ' eingetragen'); },
    mpall: () => { plan().meals.forEach(putMeal); save(); ctx.U().fd = dayKey(); toast('Tag übernommen'); go('food'); },
    qkg: () => { ctx.openSheet(`<h2>Gewicht heute</h2><p class="hint l">Am besten morgens vor dem Frühstück. Der Verlauf steht unter Fortschritt.</p><label class="fld">Gewicht in kg<input id="qkgv" type="number" inputmode="decimal" step="0.1" value="${S.profile.kg}"></label><button class="btn big" data-a="qkgok">Speichern</button>`); },
    qkgok: () => { const v = parseFloat(String($('#qkgv').value).replace(',', '.')); if (!(v >= 30 && v <= 250)) return toast('Bitte ein Gewicht zwischen 30 und 250 kg'); const w = S.weights = S.weights || [], prev = w.length ? w[w.length - 1].kg : null, t = new Date().toDateString(); if (w.length && new Date(w[w.length - 1].d).toDateString() === t) w.pop(); const ref = w.length ? w[w.length - 1].kg : prev; S.profile.kg = Math.round(v * 10) / 10; w.push({ d: Date.now(), kg: S.profile.kg }); save(); ctx.closeSheet(); render(); toast('Gespeichert' + (ref != null && ref !== S.profile.kg ? ` · ${S.profile.kg > ref ? '+' : '−'}${n1(Math.abs(S.profile.kg - ref))} kg` : '')); },
    qsl: () => { const h = health(); ctx.openSheet(`<h2>Schlaf letzte Nacht</h2><div class="slp">${[5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((v) => `<button class="chip${h.sl === v ? ' on' : ''}" data-a="qslv" data-v="${v}">${String(v).replace('.', ',')} h</button>`).join('')}</div><label class="fld">Oder genau, in Stunden<input id="qslv" type="number" inputmode="decimal" step="0.25" value="${h.sl || ''}"></label><button class="btn big" data-a="qslv">Speichern</button>`); },
    qslv: (d) => { const v = d.v != null ? +d.v : parseFloat(String($('#qslv').value).replace(',', '.')); if (!(v >= 0 && v <= 16)) return toast('Bitte zwischen 0 und 16 Stunden'); health().sl = v; save(); ctx.closeSheet(); render(); toast('Schlaf gespeichert · ' + String(v).replace('.', ',') + ' h'); },
    water: (d) => { const h = health(), was = h.w, wg = waterGoal(); h.w = Math.max(0, Math.min(8000, h.w + +d.v)); save(); render(); ctx.buzz && ctx.buzz(12); const dr = document.querySelectorAll('.drops i.on'); if (+d.v > 0 && dr.length) dr[dr.length - 1].classList.add('new'); if (was < wg && h.w >= wg) { toast('Wasserziel geschafft 💧'); ctx.beep && ctx.beep([660, 880, 1320], 0.08); ctx.buzz && ctx.buzz([30, 50, 30]); } },
  });
  Object.assign(C, {
    nsimple: (el) => { nut().simple = el.checked ? 1 : 0; },
    nut: (el, d) => { const n = nut(), v = parseFloat(String(el.value).replace(',', '.')); n[d.k] = d.k === 'sex' ? el.value : d.k === 'age' ? Math.max(14, Math.min(90, v || 28)) : d.k === 'cm' ? Math.max(130, Math.min(220, v || 178)) : v || 1.45; },
    sleep: (el) => { health().sl = Math.max(0, Math.min(16, parseFloat(String(el.value).replace(',', '.')) || 0)); return 1; },
  });
  // Wischen im Tagebuch: Eintrag nach links = löschen, sonst Tag wechseln
  let sw = null, swallow = 0;
  document.addEventListener('touchstart', (ev) => { if (ctx.U().page !== 'food' || ev.touches.length !== 1 || $('#sheet.on') || ev.target.closest('#tabs')) { sw = null; return; } const t = ev.touches[0]; sw = { x: t.clientX, y: t.clientY, el: ev.target.closest('.fe[data-a=fedit]'), on: 0 }; }, { passive: true });
  document.addEventListener('touchmove', (ev) => { if (!sw) return; const dx = ev.touches[0].clientX - sw.x, dy = ev.touches[0].clientY - sw.y; if (!sw.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 14) return; sw.on = 1; } if (sw.el) { const x = Math.min(0, dx); sw.el.style.transition = 'none'; sw.el.style.transform = `translateX(${x}px)`; sw.el.classList.toggle('del', x < -90); } }, { passive: true });
  document.addEventListener('touchend', (ev) => {
    if (!sw || !sw.on) { sw = null; return; } const dx = ev.changedTouches[0].clientX - sw.x, el = sw.el; sw = null; swallow = Date.now();
    if (!el) { if (Math.abs(dx) > 70) A.fday({ d: dx > 0 ? -1 : 1 }); return; }
    if (dx < -90) { el.style.transition = 'transform .18s ease, opacity .18s ease'; el.style.transform = 'translateX(-110%)'; el.style.opacity = 0; ctx.buzz && ctx.buzz(20); setTimeout(() => del(+el.dataset.i), 180); }
    else { el.style.transition = 'transform .2s ease'; el.style.transform = ''; el.classList.remove('del'); }
  }, { passive: true });
  document.addEventListener('click', (ev) => { if (Date.now() - swallow < 400) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  document.addEventListener('input', (ev) => { const id = ev.target.id; if (id === 'fg') fsum(); else if (id === 'fq') $('#flist').innerHTML = listHtml(ev.target.value); });
}
