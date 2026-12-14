// Profil (Körper, Training, Ziel) und Blutwerte/Dokumente. Hängt sich über install(ctx) in PAGES/A/C von app.js ein.
import { S } from './store.js';
import { ACTS, NGOALS, FBY, needs } from './food.js';
import { MARKERS, MBY, status, range, parseLab, advice, boostIds, bmi } from './health.js';
import { putDoc, getDoc, delDoc, pdfText } from './docs.js';

const nut = () => S.nut || (S.nut = { goal: '', sex: S.profile.fig === 'f' ? 'f' : 'm', age: 28, cm: 178, act: 1.45, seed: 0 });
const lab = () => S.lab || (S.lab = { d: 0, v: {}, use: 1 });
const nf = (x) => Math.round(x).toLocaleString('de-DE'), n1 = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
let found = null;

/** Lebensmittel, die der Tagesplan wegen der Blutwerte bevorzugt. */
export const boost = () => S.lab && S.lab.use !== 0 ? boostIds(S.lab.v, nut().sex) : [];
export const boostNote = () => { const a = S.lab && S.lab.use !== 0 ? advice(S.lab.v, nut().sex).filter((x) => x.foods.length) : []; return a.length ? `<p class="hint l bno">🩸 Berücksichtigt deine Blutwerte: ${a.map((x) => x.t).join(', ')}</p>` : ''; };
export const profileCard = () => { const a = S.lab ? advice(S.lab.v, nut().sex).length : 0, n = S.lab ? Object.keys(S.lab.v).length : 0;
  return `<section class="card"><h3>Du</h3><button class="btn ghost" data-a="go" data-p="me">👤 Mein Profil: Körper, Training, Ziel</button><button class="btn ghost" data-a="go" data-p="blood">🩸 Blutwerte &amp; Dokumente${n ? ` <small class="cnt2">${n} Werte${a ? ` · ${a} auffällig` : ''}</small>` : ''}</button></section>`; };

export function install(ctx) {
  const { PAGES, A, C, esc, head, go, render, save, toast, openSheet, closeSheet, GOALS, LVL } = ctx;
  const P = S.profile;

  PAGES.me = () => {
    const n = nut(), P = S.profile, b = bmi(P.kg, n.cm), nd = n.goal ? needs(n, P.kg) : null, G = GOALS.find((g) => g.id === P.goal);
    const num = (k, v, lab) => `<label>${lab}<input type="number" inputmode="decimal" value="${v}" data-c="nut" data-k="${k}"></label>`;
    const days = P.days || 3;
    return head('Mein Profil', 'profile') + `
      <section class="card"><h3>Über dich</h3><label class="fld">Name<input value="${esc(P.name || '')}" placeholder="z. B. Alex" maxlength="16" data-c="myname"></label>
        <div class="hrow"><label>Geschlecht<select data-c="nut" data-k="sex"><option value="m" ${n.sex === 'f' ? '' : 'selected'}>Mann</option><option value="f" ${n.sex === 'f' ? 'selected' : ''}>Frau</option></select></label>${num('age', n.age, 'Alter')}</div>
        <div class="hrow">${num('cm', n.cm, 'Größe in cm')}<label>Gewicht in kg<input type="number" inputmode="decimal" value="${P.kg}" data-c="kg"></label></div>
        <label class="fld">Alltag und Sport<select data-c="nut" data-k="act">${ACTS.map(([v, l]) => `<option value="${v}" ${+n.act === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></section>
      <section class="card"><h3>Training</h3>
        <label class="fld">Trainingsziel<select data-c="pgoal"><option value="">– bitte wählen –</option>${GOALS.map((g) => `<option value="${g.id}" ${P.goal === g.id ? 'selected' : ''}>${g.icon} ${g.n}</option>`).join('')}</select></label>
        <p class="lead">Wie oft willst du pro Woche trainieren?</p><div class="seg">${[2, 3, 4, 5, 6].map((d) => `<button data-a="pdays" data-v="${d}" class="${days === d ? 'on' : ''}">${d}×</button>`).join('')}</div>
        <p class="lead">Dein Stand</p><div class="seg">${[1, 2, 3].map((l) => `<button data-a="plvl" data-v="${l}" class="${(P.lvl || 1) === l ? 'on' : ''}">${LVL[l]}</button>`).join('')}</div>
        <button class="btn" data-a="mplan">${G ? `Plan für „${G.n}“ vorschlagen` : 'Trainingsplan vorschlagen'}</button></section>
      <section class="card"><h3>Ernährung</h3><div class="ngs sm2">${Object.entries(NGOALS).map(([id, x]) => `<button class="ng ${n.goal === id ? 'on' : ''}" data-a="ngoal" data-id="${id}"><i>${x.i}</i><b>${x.n}</b></button>`).join('')}</div></section>
      <section class="card res"><small class="vt">Das ergibt sich daraus</small>
        <div class="tiles">${nd ? `<div><b>${nf(nd.kcal)}</b>kcal am Tag</div><div><b>${nd.p} g</b>Eiweiß</div>` : ''}<div><b>${n1(Math.round(P.kg * 35 / 100) / 10)} l</b>Wasser</div><div><b>${String(b.v).replace('.', ',')}</b>BMI</div></div>
        <p class="hint l">BMI ${b.t}. Bei viel Muskelmasse sagt er wenig aus – er unterscheidet nicht zwischen Muskeln und Fett.${days >= 5 && (P.lvl || 1) === 1 ? ' Als Einsteiger reichen drei Einheiten pro Woche; mehr bringt am Anfang nicht mehr, kostet aber Erholung.' : ''}${nd ? '' : ' Wähle oben ein Ernährungsziel, dann rechnet die App Kalorien und Eiweiß aus.'}</p></section>
      <button class="btn ghost" data-a="go" data-p="blood">🩸 Blutwerte &amp; Dokumente</button>`;
  };

  const pill = (st) => st == null ? '' : `<em class="bpl ${st ? 'bad' : 'fine'}">${st < 0 ? 'niedrig' : st > 0 ? 'hoch' : 'im Rahmen'}</em>`;
  PAGES.blood = () => {
    const L = lab(), sex = nut().sex, adv = advice(L.v, sex), docs = S.docs || [], dd = L.d ? new Date(L.d).toISOString().slice(0, 10) : '';
    return head('Blutwerte', 'profile') + `
      <p class="hint">🔒 Alles bleibt auf diesem Gerät. Nichts wird hochgeladen oder an jemanden gesendet.</p>
      <section class="card"><h3>Befund hinzufügen</h3><label class="btn big upl">📄 PDF oder Foto auswählen<input type="file" accept="application/pdf,image/*" data-c="labfile" hidden></label>
        <p class="hint l">Aus einem PDF mit Text liest die App die Werte selbst heraus – du prüfst sie nur noch. Fotos und eingescannte Befunde werden gespeichert, die Werte trägst du unten ein.</p>
        ${docs.map((d) => `<div class="doc"><button data-a="docopen" data-id="${d.id}"><b>${d.type === 'application/pdf' ? '📄' : '🖼'} ${esc(d.name)}</b><small>${new Date(d.d).toLocaleDateString('de-DE')} · ${nf(d.size / 1024)} KB</small></button><button class="ic danger" data-a="docdel" data-id="${d.id}">✕</button></div>`).join('')}</section>
      ${adv.length ? `<section class="card"><h3>Was auffällt</h3>${adv.map((a) => `<div class="adv"><b>${a.t}</b> <em class="bpl bad">${n1(L.v[a.key])} ${MBY[a.key].unit}</em>${a.eat ? `<p><i>Essen:</i> ${a.eat}</p>` : ''}${a.foods.length ? `<div class="chips fch">${a.foods.map((id) => `<span class="chip">${esc(FBY[id].n.replace(/ \(.*/, ''))}</span>`).join('')}</div>` : ''}<p><i>Training:</i> ${a.train}</p></div>`).join('')}
        <label class="fld chk"><input type="checkbox" ${L.use !== 0 ? 'checked' : ''} data-c="labuse"> Im Tagesplan und in der Einkaufsliste berücksichtigen</label></section>` : Object.keys(L.v).length ? `<section class="card"><p class="ok">Alle eingetragenen Werte liegen im Richtbereich ✓</p></section>` : ''}
      <section class="card"><h3>Deine Werte</h3><label class="fld">Datum der Blutabnahme<input type="date" value="${dd}" data-c="labdate"></label>
        ${MARKERS.map((m) => `<div class="bv"><label for="bv_${m.key}"><b>${m.n}</b><small>${range(m.key, sex)} ${m.unit}</small></label>${pill(status(m.key, L.v[m.key], sex))}<input id="bv_${m.key}" type="number" inputmode="decimal" step="any" value="${L.v[m.key] ?? ''}" placeholder="–" data-c="lab" data-k="${m.key}"></div>`).join('')}
        <p class="hint l">Nur eintragen, was auf deinem Befund steht. Achte auf die Einheit – bei einem PDF rechnet die App gängige Einheiten selbst um.</p></section>
      <p class="hint">Die Bereiche sind übliche Richtwerte für Erwachsene; maßgeblich ist der Bereich auf deinem Befund. Die Hinweise ersetzen keine ärztliche Beratung und sind keine Diagnose. Auffällige Werte und Präparate bitte immer mit Ärztin oder Arzt besprechen.</p>`;
  };

  const foundSheet = () => { const sex = nut().sex, ks = Object.keys(found);
    openSheet(`<h2>${ks.length} Werte erkannt</h2><p class="hint l">Bitte mit dem Befund vergleichen – Abweichungen kannst du danach direkt korrigieren.</p>
      ${ks.map((k) => `<div class="bv ro"><label><b>${MBY[k].n}</b><small>${range(k, sex)} ${MBY[k].unit}</small></label>${pill(status(k, found[k], sex))}<strong>${n1(found[k])}</strong></div>`).join('')}
      <button class="btn big" data-a="labtake">Übernehmen</button><button class="btn ghost" data-a="close">Verwerfen</button>`); };

  Object.assign(A, {
    pdays: (d) => { S.profile.days = +d.v; save(); render(); },
    plvl: (d) => { S.profile.lvl = +d.v; save(); render(); },
    mplan: () => { const P = S.profile, w = S.wiz && S.wiz.eq ? S.wiz : { set: 'nix', eq: [] }; S.wiz = { ...w, step: P.goal ? 1 : 0, goal: P.goal || null, focus: null, lvl: P.lvl || 1, days: P.days || 3 }; save(); go('wizard'); },
    labtake: () => { const L = lab(); Object.assign(L.v, found); if (!L.d) L.d = Date.now(); found = null; save(); closeSheet(); render(); toast('Werte übernommen'); },
    docopen: async (d) => { const m = (S.docs || []).find((x) => x.id === d.id), b = await getDoc(d.id).catch(() => null); if (!b) return toast('Die Datei liegt nicht auf diesem Gerät');
      const url = URL.createObjectURL(b); openSheet(`<h2>${esc(m.name)}</h2>${m.type.startsWith('image/') ? `<img class="dimg" src="${url}" alt="">` : `<a class="btn big" href="${url}" target="_blank" rel="noopener">PDF öffnen</a>`}`); },
    docdel: async (d) => { if (!confirm('Dokument löschen? Die eingetragenen Werte bleiben erhalten.')) return; await delDoc(d.id).catch(() => {}); S.docs = (S.docs || []).filter((x) => x.id !== d.id); save(); render(); },
  });
  Object.assign(C, {
    pgoal: (el) => { S.profile.goal = el.value; },
    lab: (el, d) => { const L = lab(), v = parseFloat(String(el.value).replace(',', '.')); if (isNaN(v)) delete L.v[d.k]; else { L.v[d.k] = v; if (!L.d) L.d = Date.now(); } },
    labdate: (el) => { lab().d = el.value ? new Date(el.value + 'T12:00').getTime() : 0; },
    labuse: (el) => { lab().use = el.checked ? 1 : 0; },
    labfile: (el) => { const f = el.files && el.files[0]; el.value = ''; if (!f) return 1;
      if (f.size > 15e6) { toast('Datei ist zu groß (höchstens 15 MB)'); return 1; }
      (async () => {
        const id = 'd' + Date.now().toString(36);
        try { await putDoc(id, f); (S.docs = S.docs || []).unshift({ id, name: f.name.slice(0, 60), type: f.type || 'application/octet-stream', size: f.size, d: Date.now() }); save(); } catch (e) { return toast('Speichern nicht möglich – Speicher voll?'); }
        render();
        if (f.type !== 'application/pdf') return toast('Foto gespeichert – Werte bitte unten eintragen');
        toast('PDF wird gelesen …');
        try { found = parseLab(await pdfText(f)); } catch (e) { found = {}; }
        Object.keys(found).length ? foundSheet() : toast('Keine Werte erkannt (Scan?) – bitte unten eintragen');
      })(); return 1; },
  });
}
