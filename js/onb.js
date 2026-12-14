// Einstieg (5 Schritte), Fitness-Check mit Level und Auswahl von Trainingsort + Zusatzgeräten.
// Übernommen aus Kastel Sports v0.20–0.22, an Formwerk angepasst. Hängt sich über install(ctx) in PAGES/A/C von app.js ein.
// Körperdaten liegen wie überall in S.nut (sex, age, cm) und S.profile.kg; Training in S.profile (freq, exp, set, extra, days, rz, goal, lvl).
import { S } from './store.js';
import * as LV from './level.js';
import { EQ, ZONE, EQ_SETS, EQ_EXTRA, eqOf, placeOf, canDo, zoneLoad } from './plans.js';

let cx = null;
const nutv = () => S.nut || (S.nut = { goal: '', sex: S.profile.fig === 'f' ? 'f' : 'm', age: 28, cm: 178, act: 1.45, seed: 0 });
const prof = () => ({ sex: S.nut ? S.nut.sex : S.profile.sex, kg: S.profile.kg, freq: S.profile.freq, exp: S.profile.exp });
export const lastCheck = () => (S.checks || [])[(S.checks || []).length - 1] || null;
export const checkDue = () => { const c = lastCheck(); return !!c && Date.now() - c.date > LV.RETEST_DAYS * 864e5; };
const defTests = () => { const l = lastCheck(); return Object.fromEntries(LV.AREAS.map((a) => { const o = l && l.tests && l.tests[a.id]; return [a.id, { ex: o ? o.ex : a.id === 'pull' && S.profile.set && !eqOf(S.profile.set, S.profile.extra).includes('bar') ? 'australian' : a.v[0].ex, v: 0, kg: o ? o.kg || 0 : 0 }]; })); };
const ob = () => S.ob || (S.ob = { step: 0, tests: defTests(), mode: 'onb' });

/** Nach Ziel/Schwerpunkt: Recovery-Schritt (außer beim Ziel Recovery selbst), dann Rahmen oder – aus dem Profil – gleich der Plan. */
export function wizNext() { const w = S.wiz; Object.assign(w, { rmode: w.rmode || 'tage', rload: w.rload || 'schonen', rdays: w.rdays || 1 }); return w.goal !== 'recovery' ? 4 : w.pre ? 3 : 2; }
/** Plan-Assistent mit Werten aus dem Profil: Level, Tage, Ausstattung, Beschwerden und schwächster Bereich sind schon gesetzt. */
export function wizFromProfile() {
  const P = S.profile, set = placeOf(P.set), c = lastCheck(), extra = [...(P.extra || [])];
  return { step: 0, goal: P.goal || null, focus: null, lvl: P.lvl || LV.levelFromRoutine(P.freq || 0, P.exp || 0), days: P.days || 3, set: set ? set.id : 'heim', extra, eq: eqOf(set ? set.id : 'heim', extra), pre: P.freq != null && !!set, weak: (c && c.weak) || null, rz: ZONE[P.rz] ? P.rz : null };
}

// Ort (Grundausstattung) + optionale Zusatzgeräte. act = Aktion für den Ort, tog = Aktion für ein Zusatzgerät.
const PLACE_IC = { heim: '🏠', park: '🌳', studio: '🏋️' };
export function eqPick(set, extra, act, tog, title = 'Wo trainierst du?') {
  const pl = placeOf(set), base = pl ? pl.eq : [], x = EQ_EXTRA.filter((k) => !base.includes(k));
  return `<p class="lead">${title}</p><div class="grid3">${EQ_SETS.map((s) => `<button class="opt sm place ${pl && pl.id === s.id ? 'on' : ''}" data-a="${act}" data-k="set" data-v="${s.id}" data-id="${s.id}"><i>${PLACE_IC[s.id]}</i><span><b>${s.n}</b><small>${s.d}</small></span></button>`).join('')}</div>
  ${pl ? `<p class="lead">Zusätzliche Geräte <span class="optl">optional</span></p><p class="hint l">${pl.id === 'studio' ? 'Im Studio rechnen wir mit allen gängigen Geräten. Hast du noch etwas anderes?' : 'Was hast du ' + (pl.id === 'park' ? 'außer Stange und Barren dabei' : 'zu Hause') + '? Alles, was du antippst, kommt in deine Pläne.'}</p>
  <div class="chips">${x.map((k) => `<button class="chip tg ${(extra || []).includes(k) ? 'on' : ''}" data-a="${tog}" data-id="${k}">${EQ[k]}</button>`).join('')}</div>` : ''}`;
}

export function install(ctx) {
  cx = ctx;
  const { PAGES, A, C, esc, head, go, render, save, toast, openSheet, closeSheet, media, X, fmt, beep, U, GOALS, LVL, main, sheet } = ctx;
  const top = () => { main.scrollTop = 0; };
  const obDots = (n) => `<div class="obdots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div><p class="obstep">Schritt ${n} von 5${n === 4 ? ' · kann übersprungen werden' : ''}</p>`;
  const obHead = (t, st) => `<header class="hd">${st > 0 ? `<button class="ic" data-a="obstep" data-s="${st - 1}" aria-label="Zurück">‹</button>` : ''}<h1>${t}</h1></header>`;
  const seg = (k, l, v, base = 0) => `<div class="seg">${l.map((t, i) => `<button data-a="oset" data-k="${k}" data-v="${i + base}" class="${v === i + base ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const routineBlock = (P) => `
    <p class="lead">Wie oft trainierst du gerade pro Woche?</p>${seg('freq', LV.FREQ, P.freq)}
    <p class="lead">Seit wann trainierst du regelmäßig?</p>${seg('exp', LV.EXP, P.exp)}
    ${eqPick(P.set, P.extra, 'oset', 'oxtra')}
    <p class="lead">Wie viele Tage pro Woche willst du trainieren?</p>${seg('days', ['2', '3', '4', '5', '6'], P.days || 3, 2)}
    <p class="lead">Beschwerden oder Verletzung?</p><div class="chips">${[['', 'Keine'], ...Object.entries(ZONE)].map(([k, n]) => `<button class="chip tg ${(P.rz || '') === k ? 'on' : ''}" data-a="orz" data-v="${k}">${n}</button>`).join('')}</div>
    <p class="hint l">Der Fitness-Check lässt dann Tests weg, die diesen Bereich belasten, und neue Pläne bauen Recovery dafür ein.</p>`;
  const bodyBlock = (P) => { const n = S.nut || {}; return `
    <label class="fld">Wie heißt du?<input value="${esc(P.name || '')}" placeholder="Dein Vorname" maxlength="16" data-c="myname" autocomplete="given-name"></label>
    <div class="seg">${[['m', 'Mann'], ['f', 'Frau']].map(([v, t]) => `<button data-a="osex" data-v="${v}" class="${S.nut && n.sex === v ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="row obnum"><label class="fld">Alter<input type="number" inputmode="numeric" value="${S.nut && o_set('age') ? n.age : ''}" placeholder="–" data-c="onum" data-k="age"></label><label class="fld">Größe in cm<input type="number" inputmode="decimal" value="${S.nut && o_set('cm') ? n.cm : ''}" placeholder="–" data-c="onum" data-k="cm"></label><label class="fld">Gewicht in kg<input type="number" inputmode="decimal" value="${o_set('kg') ? P.kg : ''}" placeholder="–" data-c="onum" data-k="kg"></label></div>`; };
  // Im Einstieg bleiben Felder leer, bis der Nutzer selbst etwas eingetragen hat (sonst stünden dort Standardwerte).
  const o_set = (k) => !S.ob || S.ob.mode !== 'onb' || (S.ob.in || {})[k];

  /** Bei Beschwerden (Profil rz): nur Test-Varianten, die den Bereich gar nicht belasten. */
  const okv = (ex) => !ZONE[S.profile.rz] || zoneLoad(X(ex), S.profile.rz) === 0;
  const testVars = (a) => a.v.filter((x) => okv(x.ex) && (!x.gym || S.profile.set === 'studio'));
  const spared = () => LV.AREAS.filter((a) => !testVars(a).length);
  function testRow(a) {
    const t = ob().tests[a.id], all = testVars(a);
    if (!all.length) return `<div class="otest spared"><div class="th"><i>🌿</i><span><b>${a.n}</b><small>Fällt weg, um ${esc(ZONE[S.profile.rz])} zu schonen</small></span></div></div>`;
    if (!okv(t.ex)) { t.ex = all[0].ex; t.v = 0; }
    const vt = LV.variant(a.id, t.ex), e = X(vt.ex), have = eqOf(S.profile.set, S.profile.extra);
    const vs = a.v.filter((x) => okv(x.ex) && (!x.gym || canDo(X(x.ex), have) || x.ex === t.ex));
    const inp = (k, v, step, lbl) => `<div class="stp sm"><button data-a="otstep" data-k="${a.id}" data-f="${k}" data-d="-${step}">−</button><label><input type="number" inputmode="decimal" value="${v || ''}" placeholder="0" data-c="otv" data-k="${a.id}" data-f="${k}" aria-label="${lbl}"></label><button data-a="otstep" data-k="${a.id}" data-f="${k}" data-d="${step}">＋</button></div>`;
    return `<div class="otest ${t.v ? 'set' : ''}"><div class="th"><button class="tm" data-a="otest" data-k="${a.id}">${media(e)}</button><span><b>${esc(e.n)}</b><small>${a.n} · ${LV.UNIT[vt.u]}</small></span>${vt.u === 'kg' ? '' : inp('v', t.v, vt.u === 's' ? 5 : 1, 'Ergebnis')}</div>
      ${vt.u === 'kg' ? `<div class="kgrow"><label>kg</label>${inp('kg', t.kg, 2.5, 'Gewicht')}<label>Wdh</label>${inp('v', t.v, 1, 'Wiederholungen')}</div>` : ''}
      <div class="chips">${vs.length > 1 ? vs.map((x) => `<button class="chip ${x.ex === vt.ex ? 'on' : ''}" data-a="otvar" data-k="${a.id}" data-id="${x.ex}">${x.n}</button>`).join('') : ''}<button class="chip go" data-a="otest" data-k="${a.id}">${vt.u === 's' || vt.u === 'wdh60' ? '⏱ Jetzt testen' : 'So geht’s'}</button></div></div>`;
  }
  function checkBody() {
    const sp = spared();
    return `<p class="hint l">So viele saubere Wiederholungen wie möglich, am Stück. Schätzen ist okay – leer gelassene Bereiche zählen nicht.</p>` +
      (ZONE[S.profile.rz] ? `<p class="hint l">🌿 Recovery ${esc(ZONE[S.profile.rz])}: ${sp.length ? sp.map((a) => a.n).join(' und ') + (sp.length > 1 ? ' fallen' : ' fällt') + ' weg, dein Level kommt aus den übrigen Bereichen.' : 'nur Varianten, die den Bereich nicht belasten.'}</p>` : '') + LV.AREAS.map(testRow).join('');
  }
  const okTests = () => { const o = ob(); return o.skip ? {} : Object.fromEntries(Object.entries(o.tests).filter(([k, t]) => t && okv(t.ex) && testVars(LV.AREAS.find((a) => a.id === k)).length)); };
  const result = () => LV.evaluate(okTests(), prof());
  const lvBars = (areas) => `<div class="lvbars">${LV.AREAS.filter((a) => areas[a.id] != null).map((a) => `<div><span>${a.n}</span><s><i style="width:${areas[a.id]}%"></i></s><em>${LV.label(areas[a.id])}</em></div>`).join('')}</div>`;
  function resultBody() {
    const r = result(), P = S.profile, pct = r.tested ? r.score : r.lvl / 3 * 100, sk = Object.keys(LV.skillsFrom(okTests()));
    const sp = r.tested ? spared() : [];
    const txt = [sp.length ? `${sp.map((a) => a.n).join(' und ')} ${sp.length > 1 ? 'haben' : 'hat'} wegen deiner Recovery (${esc(ZONE[P.rz])}) nicht gezählt. Mach den Check nach der Reha nochmal, dann stimmt das Level genauer.` : '', r.tested ? '' : 'Ohne Test schätzen wir dein Level aus deinen Angaben. Den Fitness-Check kannst du jederzeit im Profil nachholen.',
      r.weak ? `Dein Plan bekommt etwas mehr Übungen für <b>${LV.AREAS.find((a) => a.id === r.weak).n}</b>.` : '',
      sk.length ? `Skill-Pfade: ${sk.map((id) => esc(X(id).n)).join(', ')} gelten als geschafft.` : '',
      r.tested && (P.exp ?? 2) <= 1 && LV.lvlOf(r.score) > r.lvl ? 'Deine Werte sind stark – weil du noch nicht lange trainierst, starten wir trotzdem eine Stufe tiefer, damit Sehnen und Technik mitkommen.' : '',
      r.tested ? `Nächster Check in ${LV.RETEST_DAYS / 7} Wochen.` : ''].filter(Boolean).map((t) => `<p class="hint l">${t}</p>`).join('');
    return `<div class="lvlring" style="--p:${pct}%"><div><b>${r.lvl}</b><small>von 3</small></div></div>
      <p class="lvc"><span class="lvbadge">${LVL[r.lvl]}${r.tested ? ` · ${r.score} Punkte` : ' · aus deinen Angaben'}</span></p>${r.tested ? `<section class="card">${lvBars(r.areas)}</section>` : ''}${txt}`;
  }

  PAGES.onb = () => {
    const o = ob(), P = S.profile, st = o.step;
    if (st === 0) return `<section class="hero onb0"><div class="logo">K</div><h2>Willkommen bei Kastel Sports</h2>
      <p>In 2 Minuten zu deinem Plan: Wir lernen dich kurz kennen, testen deine Fitness und schlagen dir das passende Training vor.</p>
      <button class="btn big" data-a="obstep" data-s="1">Los geht’s</button><button class="lnk" data-a="obimp">Ich habe schon einen Sicherungs-Code</button>
      ${U().imp ? `<textarea id="code" placeholder="Code hier einfügen …"></textarea><button class="btn ghost" data-a="import">Code laden</button>` : ''}</section>`;
    if (st === 1) return obHead('Über dich', st) + obDots(1) + `<p class="hint l">Für passende Pläne und genauere Kalorien.</p>` + bodyBlock(P) +
      `<button class="btn big" data-a="obstep" data-s="2">Weiter</button><button class="lnk" data-a="obstep" data-s="2">Später ausfüllen</button>`;
    if (st === 2) return obHead('Dein Ziel', st) + obDots(2) + `<p class="hint l">Du kannst es jederzeit ändern.</p>` +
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
  PAGES.setup = () => head('Training & Ort', 'profile') + `<p class="hint l">Neue Pläne übernehmen diese Angaben automatisch.</p>` + routineBlock(S.profile) + `<button class="btn big" data-a="go" data-p="profile">Fertig</button>`;

  /** Test-Blatt: Figur in Bewegung, Anleitung; bei Halten/60 s ein Timer, der das Ergebnis einträgt. */
  const HOW = { wdh: 'So viele saubere Wiederholungen wie möglich am Stück. Hör auf, sobald die Technik nachlässt.', wdh60: 'Starte den Timer und zähl, wie viele saubere Wiederholungen du in 60 Sekunden schaffst.', s: 'Starte den Timer, wenn du in Position bist. Tippe auf Stopp, sobald der Körper keine gerade Linie mehr bildet.', kg: 'Nimm ein Gewicht, das du sauber 3–10 Mal schaffst, und trag Gewicht und Wiederholungen ein. Daraus schätzt die App dein Maximalgewicht.' };
  function testSheet(k) {
    const t = ob().tests[k], vt = LV.variant(k, t.ex), e = X(vt.ex), u = U(), tt = u.tt && u.tt.k === k ? u.tt : null;
    const timer = vt.u === 's' || vt.u === 'wdh60' ? `<div class="ttimer"><b id="ttc">${vt.u === 's' ? fmt(tt ? (Date.now() - tt.start) / 1000 : 0) : fmt(tt ? Math.max(0, 60 - (Date.now() - tt.start) / 1000) : 60)}</b>
      ${tt && !tt.end ? `<button class="btn stop" data-a="ttstop">Stopp</button>` : `<button class="btn big" data-a="ttgo" data-k="${k}">${tt ? 'Nochmal' : 'Timer starten'}</button>`}
      ${vt.u === 'wdh60' && tt && tt.end ? `<label class="fld">Geschafft in 60 s<input type="number" inputmode="numeric" value="${t.v || ''}" data-c="otv" data-k="${k}" data-f="v"></label><button class="btn" data-a="close">Übernehmen</button>` : ''}</div>` : '';
    openSheet(`${media(e, 'anim')}<h2>${esc(e.n)}</h2><p class="hint l"><b>${LV.UNIT[vt.u]}.</b> ${HOW[vt.u]}</p><p>${esc(e.h || '')}</p>${timer}${timer ? '' : `<button class="btn" data-a="close">Verstanden</button>`}`);
  }
  cx.ttTick = () => {
    const u = U(), tt = u.tt, el = document.getElementById('ttc'); if (!tt || tt.end) return;
    const vt = LV.variant(tt.k, ob().tests[tt.k].ex), sec = (Date.now() - tt.start) / 1000;
    if (vt.u === 'wdh60') { const left = 60 - sec; if (el) el.textContent = fmt(Math.max(0, left)); const s = Math.ceil(left); if (left > 0 && s <= 3 && tt.b !== s) { tt.b = s; beep([440], 0.07); } if (left <= 0) { tt.end = 1; beep([880, 880]); if (sheet.className) testSheet(tt.k); } }
    else if (el) el.textContent = fmt(sec);
  };
  /** Ergebnis übernehmen: Level ins Profil, Check in den Verlauf, Skill-Stufen abhaken; danach Plan vorschlagen oder zurück. */
  function obCommit(plan) {
    const o = ob(), r = result(), P = S.profile, mode = o.mode;
    P.lvl = r.lvl; if (mode === 'onb') { P.easy = r.lvl === 1 ? 1 : 0; if (r.lvl > 1) delete P.guide; }
    if (r.tested) { (S.checks || (S.checks = [])).push({ date: Date.now(), tests: JSON.parse(JSON.stringify(o.tests)), score: r.score, lvl: r.lvl, areas: r.areas, weak: r.weak }); Object.assign(S.skills, LV.skillsFrom(okTests())); }
    S.onb = 1; S.ob = null; U().tt = null; save();
    if (plan) { S.wiz = wizFromProfile(); if (S.wiz.goal) { const g = GOALS.find((x) => x.id === S.wiz.goal); const fz = g.id === 'recovery' && S.wiz.rz; S.wiz.focus = g.focus.length === 1 ? g.focus[0].id : fz || null; S.wiz.step = g.focus.length === 1 || fz ? wizNext() : 1; } return go('wizard'); }
    go(mode === 'check' ? 'profile' : 'home'); if (r.tested) toast('Level gespeichert: ' + LVL[r.lvl]);
  }

  Object.assign(A, {
    obstep: (d) => { ob().step = +d.s; save(); render(); top(); },
    obimp: () => { U().imp = !U().imp; render(); },
    ogoal: (d) => { S.profile.goal = d.id; ob().step = 3; save(); render(); top(); },
    oxtra: (d) => { const P = S.profile, q = P.extra || (P.extra = []), i = q.indexOf(d.id); i < 0 ? q.push(d.id) : q.splice(i, 1); save(); render(); },
    oset: (d) => { const P = S.profile; if (d.k === 'set') { P.set = d.v; const t = S.ob && S.ob.tests; if (t && !eqOf(d.v, P.extra).includes('bar') && t.pull.ex === 'klimmzug') t.pull.ex = 'australian'; } else P[d.k] = +d.v; save(); render(); },
    osex: (d) => { nutv().sex = d.v; A.psex(d); },
    orz: (d) => { S.profile.rz = d.v || null; save(); render(); },
    otvar: (d) => { const t = ob().tests[d.k]; t.ex = d.id; t.v = 0; save(); render(); },
    otstep: (d) => { const t = ob().tests[d.k], f = d.f || 'v'; t[f] = Math.max(0, Math.round(((+t[f] || 0) + +d.d) * 10) / 10); save(); render(); },
    otest: (d) => { const u = U(); if (!u.tt || u.tt.k !== d.k) u.tt = null; testSheet(d.k); },
    ttgo: (d) => { U().tt = { k: d.k, start: Date.now() }; beep([660]); testSheet(d.k); },
    ttstop: () => { const u = U(), tt = u.tt; if (!tt) return; const t = ob().tests[tt.k], vt = LV.variant(tt.k, t.ex); tt.end = 1; beep([784]); if (vt.u === 's') { t.v = Math.round((Date.now() - tt.start) / 1000); u.tt = null; save(); closeSheet(); render(); } else testSheet(tt.k); },
    obcalc: () => { const o = ob(); o.skip = 0; o.step = 5; save(); render(); top(); },
    obskip: () => { const o = ob(); o.skip = 1; o.step = 5; save(); render(); top(); },
    obdone: (d) => obCommit(+d.plan),
    // Name „fchk“: „chk“ gehört dem Technik-Check (check.js) – sonst überschreibt einer den anderen
    fchk: () => { S.ob = { step: 4, tests: defTests(), mode: 'check' }; save(); go('check'); },
  });
  Object.assign(C, {
    // Zahl im Einstieg: Alter/Größe nach S.nut, Gewicht nach S.profile.kg (ohne Eintrag in die Gewichtskurve); 1 = nicht neu zeichnen
    onum: (el, d) => { const v = parseFloat(String(el.value).replace(',', '.')); if (!(v > 0)) return 1; const o = S.ob; if (o) (o.in || (o.in = {}))[d.k] = 1;
      if (d.k === 'kg') S.profile.kg = Math.round(Math.max(30, Math.min(250, v)) * 10) / 10; else nutv()[d.k] = d.k === 'age' ? Math.round(Math.max(14, Math.min(90, v))) : Math.round(Math.max(130, Math.min(220, v))); return 1; },
    otv: (el, d) => { const t = ob().tests[d.k]; t[d.f || 'v'] = Math.max(0, parseFloat(String(el.value).replace(',', '.')) || 0); return sheet.className ? 1 : 0; },
  });
}

/** Karte „Fitness-Level“ fürs Profil. */
export function levelCard(LVL, day) {
  const P = S.profile, c = lastCheck(), pl = placeOf(P.set);
  return `<section class="card lvcard"><div class="dh"><h3>Fitness-Level</h3>${P.lvl ? `<span class="lvbadge sm">${P.lvl} · ${LVL[P.lvl]}</span>` : ''}</div>
  ${c ? `<div class="lvbars">${LV.AREAS.filter((a) => c.areas[a.id] != null).map((a) => `<div><span>${a.n}</span><s><i style="width:${c.areas[a.id]}%"></i></s><em>${LV.label(c.areas[a.id])}</em></div>`).join('')}</div><p class="hint l">Letzter Check: ${day(c.date)} · ${c.score} Punkte${checkDue() ? ' · neuer Check fällig' : ''}</p>`
    : `<p class="hint l">Mit dem Fitness-Check (4 Grundübungen, ca. 5 Minuten) wird dein Level genauer und dein Plan passt besser.</p>`}
  <button class="btn ${c && !checkDue() ? 'ghost' : ''}" data-a="fchk">Fitness-Check ${c ? 'wiederholen' : 'machen'}</button>
  <button class="btn ghost" data-a="go" data-p="setup">${pl ? PLACE_IC[pl.id] + ' ' + pl.n + ((P.extra || []).length ? ' + ' + P.extra.length + ' Geräte' : '') + ' · ändern' : '📍 Trainingsort und Geräte festlegen'}</button></section>`;
}
/** Verlauf der Checks für die Fortschritt-Seite. */
export const levelHist = (LVL) => !(S.checks || []).length ? '' : `<section class="card"><h3>Fitness-Level</h3><div class="lvbars">${S.checks.slice(-6).reverse().map((c) => `<div><span>${new Date(c.date).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })}</span><s><i style="width:${c.score}%"></i></s><em>${LVL[c.lvl]}</em></div>`).join('')}</div></section>`;
export const ttTick = () => cx && cx.ttTick && cx.ttTick();
