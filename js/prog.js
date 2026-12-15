// Fortschritt (v2.21): neue Seite mit vier Fragen und einem Satz in Klartext oben.
// Die bisherige Seite bleibt über S.profile.sold (Profil → „Bisherige Fortschrittsseite“) erreichbar.
// Abzeichen, Detail-Statistik, Kalender/Verlauf und Trainingspartner liegen eine Ebene tiefer.
import { S } from './store.js';
import { SKILLS } from './plans.js';
import * as T from './trend.js';
import * as EAT from './eat.js';
import { putDoc, getDoc, delDoc } from './docs.js';

let X = null;
const DAY = 864e5;
const nf = (x) => Math.round(x).toLocaleString('de-DE');
const n1 = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const sg = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + n1(Math.abs(x));
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const short = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });

/** Kleine Linie ohne Achsen für eine Übung. */
function spark(se) {
  if (se.length < 2) return '<svg class="fxsp" viewBox="0 0 70 26"></svg>';
  const v = se.map((x) => x.v), lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
  const p = v.map((y, i) => [3 + i * 64 / (v.length - 1), 23 - (y - lo) / sp * 20]);
  return `<svg class="fxsp" viewBox="0 0 70 26"><polyline points="${p.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ')}"/><circle cx="${p[p.length - 1][0].toFixed(1)}" cy="${p[p.length - 1][1].toFixed(1)}" r="2.6"/></svg>`;
}
// Die vier Bereiche sind eigene Seiten hinter dem Dashboard; area() liefert dort nur die Unterzeile.
const area = (n, q, sub) => `<p class="hint l fxsub">${sub}</p>`;
const TABS2 = [['tr', 'Training'], ['kr', 'Kraft'], ['kp', 'Körper'], ['nu', 'Ernährung']];
const AREAS = [['sdran', 'Bleibe ich dran?'], ['skraft', 'Werde ich stärker?'], ['skoerper', 'Wie verändert sich mein Körper?'], ['snut', 'Ernähre ich mich wie geplant?']];
const pctTag = (p) => p === null ? '<em class="fxp">neu</em>' : `<em class="fxp ${p > 0 ? 'up' : p < 0 ? 'dn' : ''}">${p > 0 ? '+' : p < 0 ? '−' : '±'}${Math.abs(p)} %</em>`;

function habitArea(h) {
  const now = Date.now(), logOf = (t) => S.log.filter((s) => new Date(s.date).toDateString() === new Date(t).toDateString()).pop();
  const strip = h.days.map((t, i) => { const s = logOf(t), td = i === h.today ? ' td' : '';
    if (s) return `<button class="on${td}" data-a="go" data-p="session" data-id="${s.id}"><small>${WD[i]}</small>✓</button>`;
    return t <= now ? `<button class="${td}" data-a="pastnew" data-d="${X.ymd(t)}" aria-label="${WD[i]} nachtragen"><small>${WD[i]}</small>·</button>` : `<i><small>${WD[i]}</small></i>`; }).join('');
  const lbl = h.weeks.map((w, i) => i === 7 ? 'jetzt' : new Date(w).getDate() + '.' + (new Date(w).getMonth() + 1) + '.');
  return area(1, 'Bleibe ich dran?', 'Trainings und Wochenziel') + `<section class="card fxc">
    <div class="fxk"><div><b>${h.done}${h.goal ? `<small>/${h.goal}</small>` : ''}</b><span>Trainings diese Woche</span></div><div><b>${h.streak}</b><span>${h.streak === 1 ? 'Woche' : 'Wochen'} in Folge</span></div>${h.goal ? `<div><b>${h.hit}<small>/7</small></b><span>Wochen mit Ziel erreicht</span></div>` : ''}</div>
    <div class="fxwk">${strip}</div>
    <p class="hint">${h.goal ? (h.done >= h.goal ? 'Wochenziel erreicht – alles darüber ist Bonus.' : `Noch ${h.goal - h.done} ${h.goal - h.done === 1 ? 'Training' : 'Trainings'} bis zum Wochenziel aus deinem Plan.`) : 'Ohne Plan gibt es kein Wochenziel – leg unter „Training“ einen an.'} Leeren Tag antippen zum Nachtragen.</p>
    <small class="vt">Trainings je Woche · letzte 8 Wochen</small>${X.bars(h.per, lbl)}
    <div class="vhd fxl"><button class="lnk2" data-a="go" data-p="hist">Kalender &amp; alle Trainings ›</button><button class="btn ghost" data-a="pastnew">＋ Nachtragen</button></div></section>`;
}

function strengthArea(ls, rec, sk) {
  const row = (l) => { const e = X.X(l.id), n = l.se.length;
    return `<button class="ex fxlift" data-a="ex" data-id="${l.id}">${X.media(e)}<span><b>${X.esc(e.n)}</b><small>${n > 1 ? `Bestwert ${X.val({ v: l.best, unit: l.last.unit })}${l.last.unit === 'kg' ? ' (geschätzt)' : ''} · ${l.four ? 'seit 4 Wochen' : `seit ${l.since} ${l.since === 1 ? 'Woche' : 'Wochen'}`}` : 'Erst ein Wert – beim nächsten Mal siehst du die Entwicklung'}</small></span>${spark(l.se)}${pctTag(n > 1 ? l.pct : null)}</button>`; };
  const recs = rec.length ? `<small class="vt">Letzte Bestleistungen</small><ul class="fxrec">${rec.map((r) => `<li data-a="ex" data-id="${r.id}"><i>🏆</i><span><b>${X.esc(X.X(r.id).n)}</b> ${X.val(r)}<small>${short(r.d)} · vorher ${X.val({ v: r.prev, unit: r.unit })}</small></span></li>`).join('')}</ul>` : '';
  const skills = sk.length ? `<small class="vt">Skill-Pfade</small>${sk.map((p) => `<button class="fxsk" data-a="go" data-p="skills"><span><b>${X.esc(p.n)}</b><small>Stufe ${p.done} von ${p.all}${p.next ? ' · als Nächstes: ' + X.esc(X.X(p.next).n) : ' · geschafft!'}</small></span><div class="bar"><i style="width:${p.done / p.all * 100}%"></i></div></button>`).join('')}` : `<button class="lnk2" data-a="go" data-p="skills">Skill-Pfade ansehen (z. B. Muscle-up, Handstand) ›</button>`;
  return area(2, 'Werde ich stärker?', 'Deine Hauptübungen, Bestleistungen und Skills') + `<section class="card fxc">
    ${ls.length ? `<p class="hint l">Verglichen wird dein letzter Wert mit dem vor 4 Wochen. Bei Übungen mit Gewicht ist das die geschätzte Maximalkraft, sonst Wiederholungen oder Sekunden.</p>${ls.map(row).join('')}` : '<p class="hint l">Nach deinem ersten Training siehst du hier, wie du bei deinen wichtigsten Übungen stärker wirst.</p>'}
    ${recs}${skills}</section>`;
}

function bodyArea(w, ms) {
  const ph = (S.photos || []).slice().sort((a, b) => a.d - b.d), show = ph.length > 4 ? [ph[0], ...ph.slice(-3)] : ph;
  const lab = S.lab ? Object.keys(S.lab.v || {}).length : 0;
  return area(3, 'Wie verändert sich mein Körper?', 'Gewicht, Maße, Fotos und Muskel-Belastung') + `<section class="card fxc">
    <div class="fxk"><div><b>${w ? n1(w.kg) : n1(S.profile.kg)}<small> kg</small></b><span>Gewicht${w ? ' · ' + short(w.d) : ''}</span></div>${w && w.delta !== null ? `<div><b class="${w.delta ? '' : 'eq'}">${sg(w.delta)}<small> kg</small></b><span>${w.four ? 'in 4 Wochen' : 'seit Beginn'}</span></div>` : ''}</div>
    <div class="row wrow"><input type="number" inputmode="decimal" value="${S.profile.kg}" data-c="kg"><span>kg – heute eintragen</span></div>
    ${(S.weights || []).length > 1 ? X.chart(S.weights.slice(-30).map((x) => ({ d: x.d, v: x.kg, unit: 'kgw' })), 'Gewicht') : '<p class="hint">Ab dem zweiten Eintrag siehst du hier deine Gewichtskurve.</p>'}
    <small class="vt">Maße</small>${ms.length ? `<div class="fxms">${ms.map((m) => `<div><span>${m.n}</span><b>${n1(m.v)} cm</b><small>${m.delta !== null ? sg(m.delta) + ' cm seit ' + short(m.since) : short(m.d)}</small></div>`).join('')}</div>` : '<p class="hint l">Taille, Hüfte, Brust, Arm und Oberschenkel mit dem Maßband – zeigt oft mehr als die Waage.</p>'}
    <button class="btn ghost" data-a="bmeas">${ms.length ? 'Maße neu eintragen' : 'Maße eintragen'}</button>
    <small class="vt">Fotos</small>${show.length ? `<div class="fxph">${show.map((p, i) => `<button data-a="phview" data-id="${p.id}"><img data-ph="${p.id}" alt=""><small>${ph.length > 1 && i === 0 ? 'Start · ' : ''}${short(p.d)}</small></button>`).join('')}</div>` : ''}
    <label class="btn ghost fxadd">＋ Foto hinzufügen<input type="file" accept="image/*" data-c="photo" hidden></label>
    <p class="hint">Fotos bleiben nur auf diesem Gerät und sind nicht im Sicherungs-Code.</p>
    <button class="opt sm fxlab" data-a="go" data-p="blood"><span><b>🩸 Blutwerte</b><small>${lab ? `${lab} Werte vom ${short(S.lab.d || Date.now())}` : 'Noch keine eingetragen – Befund als Foto/PDF oder von Hand'}</small></span><i>›</i></button></section>`;
}

function nutArea(nw, lm, bal) {
  const any = nw.logged || EAT.nutSet();
  if (!any) return area(4, 'Ernähre ich mich wie geplant?', 'Trends statt einzelner Tage') + `<section class="card fxc"><p class="hint l">Sobald du ein paar Tage dein Essen einträgst, siehst du hier, an wie vielen Tagen du deine Ziele triffst, welche Nährstoffe knapp sind und ob dein Gewicht zum Ziel passt.</p><button class="btn ghost" data-a="go" data-p="nutset">Ernährungsziel festlegen</button><button class="btn ghost" data-a="go" data-p="food">Zum Essen-Tagebuch</button></section>`;
  const t = nw.need, dots = (g) => `<span class="fxd">${g.dots.map((d, i) => `<i class="${d === true ? 'on' : d === false ? 'no' : ''}" title="${WD[(new Date(nw.keys[i] + 'T12:00').getDay() + 6) % 7]}"></i>`).join('')}</span>`;
  const mx = Math.max(250, ...bal.map((b) => Math.abs(b.bal || 0)));
  const brow = (b, i) => `<div class="fxb"><span>${i === bal.length - 1 ? 'Diese W.' : short(b.a)}</span><div class="fxbar">${b.bal === null ? '<s></s>' : `<i class="${b.bal < 0 ? 'neg' : 'pos'}" style="width:${Math.abs(b.bal) / mx * 50}%"></i>`}</div><b>${b.bal === null ? '–' : sg(b.bal).replace(',0', '') + ' kcal'}</b><b class="${b.dkg === null ? '' : 'w'}">${b.dkg === null ? '–' : sg(b.dkg) + ' kg'}</b></div>`;
  const g = S.nut && S.nut.goal, hint = !t ? 'Leg ein Ernährungsziel fest, dann siehst du hier deine Bilanz.' : g === 'cut' ? 'Zum Abnehmen: Balken links (weniger gegessen als dein Bedarf) und das Gewicht sinkt – dann greift das Ziel.' : g === 'bulk' || g === 'lean' ? 'Zum Aufbauen: leicht über dem Bedarf (Balken rechts) und das Gewicht steigt langsam.' : 'Zum Halten: Balken nahe der Mitte und das Gewicht bleibt stabil.';
  return area(4, 'Ernähre ich mich wie geplant?', 'Letzte 7 Tage als Trend, nicht einzelne Tage') + `<section class="card fxc">
    <small class="vt">Ziel getroffen · letzte 7 Tage</small>${nw.goals.map((x) => `<div class="fxg"><span>${x.name}</span>${dots(x)}<b>${x.hit}<small>/${x.n || 0}</small></b></div>`).join('')}
    <p class="hint">Gezählt werden Tage mit Einträgen (${nw.logged} von 7). Grau = nichts eingetragen.</p>
    ${nw.logged ? `<div class="fxk"><div><b>${nf(nw.kAvg)}</b><span>kcal Ø${t ? ' · Ziel ' + nf(t.kcal) : ''}</span></div><div><b>${nf(nw.pAvg)}<small> g</small></b><span>Eiweiß Ø${t ? ' · Ziel ' + nf(t.p) : ''}</span></div><div><b>${nf(nw.fbAvg)}<small> g</small></b><span>Ballaststoffe Ø · Ziel 30</span></div></div>` : ''}</section>
    <section class="card fxc"><h3>Dauerhaft knapp</h3>${lm.ok ? (lm.list.length ? `<p class="hint l">An den meisten der letzten ${lm.n} eingetragenen Tage unter 70 % des Tagesbedarfs:</p>${lm.list.map((m) => `<div class="mb mi"><span>${m.n}</span><div><i data-k="lm${m.k}" data-w="${Math.round(m.pc * 100)}" style="width:${Math.round(m.pc * 100)}%"></i></div><b>${Math.round(m.pc * 100)} %<small> Ø</small></b></div>`).join('')}<button class="lnk2" data-a="micro">Heute im Einzelnen ›</button>` : `<p class="hint l">Keine dauerhafte Lücke in den letzten ${lm.n} eingetragenen Tagen. 👍</p>`) : `<p class="hint l">Ab 3 eingetragenen Tagen (letzte 2 Wochen) siehst du hier, welche Vitamine und Mineralstoffe dauerhaft zu kurz kommen. Bisher: ${lm.n}.</p>`}</section>
    <section class="card fxc"><h3>Gewicht und Kalorienbilanz</h3><p class="hint l">Je Woche: Ø gegessen minus dein Ziel, daneben wie sich dein Gewicht verändert hat.</p>
    <div class="fxb fxbh"><span></span><div></div><b>Bilanz</b><b>Gewicht</b></div>${bal.map(brow).join('')}
    <p class="hint l">${hint}</p><button class="lnk2" data-a="wkgo" data-o="0">Wochenrückblick ›</button></section>`;
}

/** Dashboard ganz oben: Gesamt-Ring + je Ziel ein Ring in Prozent (diese Woche), darunter der Satz in Klartext. */
const RC = { tr: 'tr', k: '', p: 'pr', fb: 'fb', w: 'wa' };
const ring = (pc, mid, sub, cls, k) => `<div class="rg ${cls}" data-k="fx${k}" data-pc="${Math.max(0, Math.min(1, pc)) || 0}"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27"/><circle class="p" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - Math.max(0, Math.min(1, pc)) * 100}"/></svg><b>${mid}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
function dash(wd, sum, h, ls, w) {
  const pc = (x) => Math.round(x * 100) + '<small>%</small>', l = ls.filter((x) => x.se.length > 1 && x.pct !== null), avg = l.length ? Math.round(l.reduce((a, x) => a + x.pct, 0) / l.length) : null;
  const chips = [[`${h.streak}`, h.streak === 1 ? 'Woche in Folge' : 'Wochen in Folge'], ...(avg !== null ? [[(avg > 0 ? '+' : avg < 0 ? '−' : '±') + Math.abs(avg) + ' %', 'Kraft seit 4 Wo.']] : []), ...(w && w.delta !== null ? [[sg(w.delta) + ' kg', w.four ? 'Gewicht 4 Wo.' : 'Gewicht']] : [])];
  return `<section class="card fxdash"><div class="fxtop">${ring(wd.total, pc(wd.total), '', 'xl', 'all')}<div><small class="lbl">Diese Woche · ${WD[0]}–${WD[wd.days - 1]}</small><b>Wochenziele zu ${Math.round(wd.total * 100)} % erreicht</b><p>${sum.map((s) => X.esc(s)).join('. ')}.</p></div></div>
    <div class="rgs fxr" style="grid-template-columns:repeat(${wd.rings.length},1fr)">${wd.rings.map((r) => `<button class="fxrb" data-a="ftab" data-ring="1" data-v="${r.k === 'tr' ? 'tr' : 'nu'}">${ring(r.pc, pc(r.pc), `${r.n}<br>${r.txt}${r.k === 'tr' ? '' : ' Tage'}`, RC[r.k], r.k)}</button>`).join('')}</div>
    <div class="fxch">${chips.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>
    <p class="hint">Training: Einheiten gegen dein Wochenziel. Ernährung: an wie vielen Tagen seit Montag du das Ziel getroffen hast. Ring antippen für Details.</p></section>`;
}

function morePart() {
  const b = X.badgeCount(), vs = !(X.easy() && !X.chals().length && !(S.partners || []).length);
  return `<small class="vt fxmore">Mehr</small>
    <button class="opt" data-a="go" data-p="stbadge"><i>🏅</i><span><b>Abzeichen</b><small>${b[0]} von ${b[1]} verdient</small></span><i>›</i></button>
    <button class="opt" data-a="go" data-p="stdetail"><i>📊</i><span><b>Statistik im Detail</b><small>Belastung, kcal, Minuten, alle Übungen, Fitness-Level</small></span><i>›</i></button>
    <button class="opt" data-a="go" data-p="hist"><i>🗓</i><span><b>Kalender &amp; alle Trainings</b><small>${S.log.length} ${S.log.length === 1 ? 'Einheit' : 'Einheiten'} · nachtragen</small></span><i>›</i></button>
    ${vs ? `<button class="opt" data-a="go" data-p="stvs"><i>🤝</i><span><b>Trainingspartner &amp; Herausforderungen</b><small>Per Code vergleichen</small></span><i>›</i></button>` : ''}`;
}

/** Fotos: Vorschaubilder nach jedem Aufbau aus IndexedDB füllen (Adressen werden gemerkt). */
const URLS = new Map();
export function paint() {
  document.querySelectorAll('img[data-ph]').forEach(async (im) => {
    const id = im.dataset.ph; if (im.src) return;
    if (!URLS.has(id)) { try { const b = await getDoc('ph' + id); if (!b) return; URLS.set(id, URL.createObjectURL(b)); } catch (e) { return; } }
    im.src = URLS.get(id);
  });
}
/** Foto auf höchstens 1280 px verkleinern (JPEG), damit der Speicher auf dem iPhone nicht voll läuft. */
function shrink(file) {
  return new Promise((ok) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const s = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob((b) => ok(b || file), 'image/jpeg', 0.82); };
    im.onerror = () => { URL.revokeObjectURL(u); ok(file); }; im.src = u;
  });
}

export function install(ctx) {
  X = ctx; const { PAGES, A, C, esc, head, render, save, toast, openSheet, closeSheet } = ctx;
  PAGES.stats = () => {
    if (S.profile.sold) return ctx.statsOld();
    const now = Date.now(), p = ctx.active(), goal = p ? Math.min(7, p.days.length) : 0, need = EAT.nutSet() ? EAT.target() : null, sex = (S.nut && S.nut.sex) || 'm';
    const h = T.habit(S.log, now, goal), ls = T.lifts(S.log, ctx.BY(), now), w = T.weightTrend(S.weights, now);
    const nw = T.nutWeek({ food: S.food, health: S.health, need, wgoal: EAT.waterGoal(), sex }, now);
    const sum = T.summary({ habit: h, lifts: ls, nut: nw, weight: w, name: (id) => ctx.X(id).n });
    const wd = T.weekDash({ log: S.log, goal, food: S.food, health: S.health, need, wgoal: EAT.waterGoal(), sex }, now);
    const lv = ls.filter((x) => x.se.length > 1 && x.pct !== null), avg = lv.length ? Math.round(lv.reduce((q, x) => q + x.pct, 0) / lv.length) : null, rec = T.records(S.log, ctx.BY(), 4);
    const pg = nw.goals.find((g) => g.key === 'p'), info = [
      h.goal ? `${h.done}/${h.goal}` : String(h.done),
      avg !== null ? `${avg > 0 ? '+' : avg < 0 ? '−' : '±'}${Math.abs(avg)} %` : '–',
      `${n1(w ? w.kg : S.profile.kg)} kg`,
      pg && pg.n ? `${pg.hit}/${pg.n} Eiweiß` : nw.logged ? `${nw.logged}/7 Tage` : '–'];
    // Umschalter unter dem Dashboard (Nutzer-Wunsch statt Frage-Kacheln): Inhalt erscheint direkt darunter
    const tab = TABS2.some((t) => t[0] === X.U().ftab) ? X.U().ftab : 'tr', mm = () => X.muscleMap(now - (X.U().mapR || 7) * DAY, 'Welche Muskeln hast du belastet?', `<div class="seg sm">${[[7, 'Diese Woche'], [28, '4 Wochen'], [90, '3 Monate']].map(([d, n]) => `<button data-a="mapr" data-v="${d}" class="${(X.U().mapR || 7) === d ? 'on' : ''}">${n}</button>`).join('')}</div>`);
    const body = tab === 'tr' ? habitArea(h) + mm() : tab === 'kr' ? strengthArea(ls, rec, T.skillPaths(S.skills || {}, SKILLS)) : tab === 'kp' ? bodyArea(w, T.measureTrend(S.body)) : nutArea(nw, T.lowMicros(S.food, sex, now), T.balance({ food: S.food, weights: S.weights, need }, now));
    return head('Fortschritt') + dash(wd, sum, h, ls, w)
      + `<div class="seg fxtabs" id="fxtabs">${TABS2.map(([k, n], i) => `<button data-a="ftab" data-v="${k}" class="${tab === k ? 'on' : ''}"><b>${n}</b><small>${X.esc(info[i])}</small></button>`).join('')}</div>`
      + body + morePart();
  };
  // Die vier Bereiche eine Ebene tiefer
  const base = () => { const now = Date.now(), p = ctx.active(), goal = p ? Math.min(7, p.days.length) : 0, need = EAT.nutSet() ? EAT.target() : null, sex = (S.nut && S.nut.sex) || 'm'; return { now, goal, need, sex }; };
  PAGES.sdran = () => { const b = base(); return head(AREAS[0][1], 'stats') + habitArea(T.habit(S.log, b.now, b.goal)); };
  PAGES.skraft = () => { const b = base(); return head(AREAS[1][1], 'stats') + strengthArea(T.lifts(S.log, ctx.BY(), b.now), T.records(S.log, ctx.BY(), 4), T.skillPaths(S.skills || {}, SKILLS)); };
  PAGES.skoerper = () => { const b = base(); return head(AREAS[2][1], 'stats') + bodyArea(T.weightTrend(S.weights, b.now), T.measureTrend(S.body)); };
  PAGES.snut = () => { const b = base(); return head(AREAS[3][1], 'stats') + nutArea(T.nutWeek({ food: S.food, health: S.health, need: b.need, wgoal: EAT.waterGoal(), sex: b.sex }, b.now), T.lowMicros(S.food, b.sex, b.now), T.balance({ food: S.food, weights: S.weights, need: b.need }, b.now)); };
  PAGES.hist = () => head('Kalender & Trainings', 'stats') + ctx.calendar() + `<div class="vhd"><h3>Verlauf</h3><button class="btn ghost" data-a="pastnew">＋ Nachtragen</button></div>`
    + (S.log.length ? [...S.log].reverse().map((s) => `<button class="opt" data-a="go" data-p="session" data-id="${s.id}"><span><b>${esc(s.name)}</b><small>${ctx.day(s.date)} · ${ctx.dur(s.dur)} · ${s.kcal} kcal · Anstrengung ${s.rpe}/10${s.past ? ' · nachgetragen' : ''}</small></span><i>›</i></button>`).join('') : '<p class="empty">Noch keine Einheit gespeichert.</p>');
  PAGES.stbadge = () => head('Abzeichen', 'stats') + ctx.badgeGrid();
  PAGES.stdetail = () => head('Statistik im Detail', 'stats') + ctx.statDetail();
  PAGES.stvs = () => head('Partner & Herausforderungen', 'stats') + ctx.partners();

  A.bmeas = () => { const last = (S.body || []).slice(-1)[0], v = last ? last.v : {};
    openSheet(`<h2>Maße eintragen</h2><p class="hint l">Mit dem Maßband, am besten morgens und immer an derselben Stelle. Leer lassen, was du nicht misst.</p>
      <div class="fxin">${T.MEASURES.map(([k, n]) => `<label class="fld">${n} (cm)<input id="bm_${k}" type="number" inputmode="decimal" min="0" step="0.5" value="${v[k] || ''}"></label>`).join('')}</div>
      <button class="btn big" data-a="bmsave">Speichern</button>`); };
  A.bmsave = () => { const v = {}; for (const [k] of T.MEASURES) { const x = parseFloat((document.getElementById('bm_' + k).value || '').replace(',', '.')); if (x > 0 && x < 300) v[k] = Math.round(x * 10) / 10; }
    if (!Object.keys(v).length) return toast('Bitte mindestens ein Maß eintragen');
    const L = S.body = S.body || [], t = new Date().toDateString(); if (L.length && new Date(L[L.length - 1].d).toDateString() === t) L.pop(); L.push({ d: Date.now(), v }); save(); closeSheet(); render(); toast('Maße gespeichert'); };
  C.photo = (el) => { const f = el.files && el.files[0]; if (!f) return 1;
    shrink(f).then((b) => { const id = Date.now().toString(36); return putDoc('ph' + id, b).then(() => { (S.photos = S.photos || []).push({ id, d: Date.now() }); save(); render(); toast('Foto gespeichert'); }); }).catch(() => toast('Foto konnte nicht gespeichert werden'));
    return 1; };
  A.phview = (d) => { const p = (S.photos || []).find((x) => x.id === d.id); if (!p) return;
    openSheet(`<h2>Foto vom ${ctx.day(p.d)}</h2><div class="fxbig"><img data-ph="${p.id}" alt="Fortschrittsfoto"></div><button class="btn ghost danger" data-a="phdel" data-id="${p.id}">Foto löschen</button>`); paint(); };
  A.phdel = (d) => { const L = S.photos || [], i = L.findIndex((x) => x.id === d.id); if (i < 0) return; const [p] = L.splice(i, 1); save(); closeSheet(); render();
    let back = false; toast('Foto gelöscht · rückgängig', () => { back = true; L.splice(i, 0, p); save(); render(); });
    setTimeout(() => { if (!back) { delDoc('ph' + p.id).catch(() => {}); URLS.delete(p.id); } }, 5000); };
  A.ftab = (d) => { X.U().ftab = d.v; const m = document.querySelector('#main'), y = m.scrollTop; render(); m.scrollTop = y; const t = document.getElementById('fxtabs'); if (d.ring && t) m.scrollTop += t.getBoundingClientRect().top - m.getBoundingClientRect().top - 8; };
  A.sold = (d) => { S.profile.sold = +d.v; save(); render(); };
}
