// Technik-Check: Kamera + Körperpunkt-Erkennung (MediaPipe Pose, läuft nur auf dem Gerät) + Auswertung aus pose.js.
// Es wird kein Video gespeichert oder gesendet; nur ein Standbild der auffälligsten Wiederholung bleibt bis zum Schließen im Speicher.
import { Tracker, kindOf, kindInfo, TEXT } from './pose.js';
import { poseOf, derive } from './capture.js';

let X = null, R = null; // Kontext aus app.js, laufender Check
let PL = null;
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];

async function model() {
  if (PL) return PL;
  const V = await import('../lib/mp/vision_bundle.mjs'), fs = { wasmLoaderPath: 'lib/mp/vision_wasm_internal.js', wasmBinaryPath: 'lib/mp/vision_wasm_internal.wasm' };
  const mk = (delegate) => V.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'lib/mp/pose_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.35, minPosePresenceConfidence: 0.35, minTrackingConfidence: 0.35 });
  try { PL = await mk('GPU'); } catch (e) { PL = await mk('CPU'); }
  return PL;
}
function speak(t) { if (!window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = 1.1; speechSynthesis.speak(u); } catch (e) { /* keine Sprache */ } }
const $ = (s) => document.querySelector(s);

async function camera(face) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: face }, width: { ideal: 960 }, height: { ideal: 720 } } });
}
function stopCam() { if (R && R.stream) R.stream.getTracks().forEach((t) => t.stop()); if (R) R.stream = null; }
function close() { if (!R) return; cancelAnimationFrame(R.raf); stopCam(); R.el.remove(); R = null; try { speechSynthesis.cancel(); } catch (e) { /* egal */ } }

async function open(e) {
  const kind = kindOf(e); if (!kind) return X.toast('Für diese Übung gibt es den Technik-Check noch nicht');
  close(); X.closeSheet();
  const K = kindInfo(kind), el = document.createElement('div'); el.id = 'chk';
  // Mitten im Training gestartet: aktuellen Satz und Ziel einblenden, Ergebnis geht danach direkt in den Satz
  const cw = X.cur(), it = cw && cw.items[cw.i], live = it && it.ex === e.id ? X.setInfo(it) : '';
  el.innerHTML = `<canvas id="chkc"></canvas><video id="chkv" playsinline muted></video>
    <div class="chkt"><button class="ic" data-a="chkx" aria-label="Abbrechen">✕</button><b>${X.esc(e.n)}</b><button class="ic" data-a="chkflip" aria-label="Kamera wechseln">⟲</button></div>
    <div class="chkn"><b id="chkn">0</b><small>${K.hold ? 'Sek' : 'Wdh'}</small></div><p id="chkh" class="chkh">Lade Erkennung …</p>
    <div class="chkb">${live ? `<p class="chkset">${X.esc(live)}</p>` : ''}<p class="chks">${K.view}</p><button class="btn big" data-a="chkdone">${live ? 'Satz fertig – auswerten' : 'Fertig – auswerten'}</button></div>`;
  document.body.appendChild(el);
  R = { e, kind, el, T: new Tracker(kind), face: 'user', t0: performance.now(), shot: null, best: null, said: 0, was: false, last: -1 };
  const feed = window.__poseFeed;
  try {
    if (!feed) { R.stream = await camera(R.face); const v = $('#chkv'); v.srcObject = R.stream; try { await v.play(); } catch (err) { /* startet beim Tippen */ } }
  } catch (err) { close(); return X.toast('Kamera nicht verfügbar – bitte den Zugriff erlauben'); }
  try { if (!feed) await model(); } catch (err) { close(); return X.toast('Erkennung konnte nicht geladen werden'); }
  if (!R) return;
  $('#chkh').textContent = K.view; loop();
}

function loop() {
  if (!R) return; R.raf = requestAnimationFrame(loop);
  const v = $('#chkv'), cv = $('#chkc'), feed = window.__poseFeed, now = performance.now();
  const vw = feed ? 720 : v.videoWidth, vh = feed ? 960 : v.videoHeight; if (!vw) return;
  if (cv.width !== vw) { cv.width = vw; cv.height = vh; }
  const g = cv.getContext('2d'), mir = R.face === 'user' && !feed;
  g.save(); if (mir) { g.translate(vw, 0); g.scale(-1, 1); }
  if (feed) { g.fillStyle = '#1a1d26'; g.fillRect(0, 0, vw, vh); } else g.drawImage(v, 0, 0, vw, vh);
  let lm = null;
  if (feed) lm = feed((now - R.t0) / 1000);
  else if (PL && v.currentTime !== R.last) { R.last = v.currentTime; try { const r = PL.detectForVideo(v, now); lm = r.landmarks && r.landmarks[0]; R.lm = lm; R.wl = (r.worldLandmarks && r.worldLandmarks[0]) || null; } catch (err) { /* Bild auslassen */ } } else lm = R.lm;
  const st = R.T.push(lm, (now - R.t0) / 1000, vw / vh, feed ? null : R.wl);
  if (lm) {
    const ok = (i) => (lm[i].visibility == null ? 1 : lm[i].visibility) > 0.45;
    g.lineWidth = Math.max(4, vw / 110); g.lineCap = 'round'; g.strokeStyle = st.ready ? (st.bottom ? '#ffb347' : '#3ddc97') : 'rgba(255,255,255,.55)';
    for (const [a, b] of BONES) if (ok(a) && ok(b)) { g.beginPath(); g.moveTo(lm[a].x * vw, lm[a].y * vh); g.lineTo(lm[b].x * vw, lm[b].y * vh); g.stroke(); }
    g.fillStyle = '#fff'; for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) if (ok(i)) { g.beginPath(); g.arc(lm[i].x * vw, lm[i].y * vh, g.lineWidth * 0.8, 0, 7); g.fill(); }
  }
  g.restore();
  // Standbild am bisher tiefsten Punkt der laufenden Wiederholung merken
  if (st.bottom && (R.low == null || st.sig < R.low)) { R.low = st.sig; const s = R.shot || (R.shot = document.createElement('canvas')); s.width = 420; s.height = Math.round(420 * vh / vw); s.getContext('2d').drawImage(cv, 0, 0, s.width, s.height); }
  if (st.ready && !R.was) { R.was = true; if (!R.said) { R.said = 1; speak('Erkannt. Los geht’s.'); } }
  if (st.secs) {
    // Halteübung: Sekunden laufen mit, Hinweis sofort (höchstens alle 4 s angesagt)
    const f = st.state === 'sag' || st.state === 'pike' ? st.state : ''; $('#chkn').textContent = st.reps;
    R.cue = st.hint || (f ? TEXT[f][2] : st.state ? 'Gute Linie' : '');
    if (f && now - (R.tSay || 0) > 4000) { R.tSay = now; X.beep([520]); speak(TEXT[f][2]); if (R.shot && !R.best) R.best = { f: 1, n: 0, url: R.shot.toDataURL('image/jpeg', 0.8) }; }
  }
  $('#chkh').textContent = st.ready ? (st.reps ? R.cue || '' : 'Erkannt – leg los') : st.hint;
  $('#chkh').className = 'chkh' + (st.ready ? ' ok' : '');
  if (st.rep) {
    const r = st.rep, f = r.faults[0]; $('#chkn').textContent = st.reps; $('#chkn').classList.remove('pop'); void $('#chkn').offsetWidth; $('#chkn').classList.add('pop');
    R.cue = f ? TEXT[f][2] : 'Sauber'; X.beep(f ? [520] : [784]); speak(f ? TEXT[f][2] : String(st.reps));
    if (R.shot && (!R.best || r.faults.length > R.best.f)) R.best = { f: r.faults.length, n: r.n, url: R.shot.toDataURL('image/jpeg', 0.8) };
    R.low = null;
  }
}

function done() {
  if (!R) return; const s = R.T.summary(), e = R.e, best = R.best, cur = X.cur(); close();
  if (!s.reps) return X.openSheet(`<h2>Technik-Check</h2><p class="empty">${s.secs ? 'Ich konnte die Halteposition nicht erkennen.' : 'Ich konnte keine Wiederholung erkennen.'} ${X.esc(kindInfo(s.kind).view)} Achte auch auf genug Licht.</p><button class="btn big" data-a="chk" data-id="${e.id}">Nochmal versuchen</button>`);
  const it = cur && cur.items[cur.i], take = it && it.ex === e.id && !!s.secs === !!it.t;
  X.openSheet(`<h2>Technik-Check</h2><p class="lead" style="margin-top:-6px">${X.esc(e.n)} · ${s.secs ? s.reps + ' Sekunden gehalten' : s.reps + ' Wdh erkannt'}</p>
    <div class="chkscore"><b>${s.score}<small>%</small></b><span>${s.score === 100 ? 'Sauber – so weitermachen.' : s.score >= 75 ? 'Gut, ein Punkt zum Verbessern.' : 'Ein paar Punkte zum Verbessern.'}</span></div>
    <ul class="chkl">${s.crit.map((c) => `<li class="${c.ok ? 'ok1' : 'no1'}"><i>${c.ok ? '✓' : '!'}</i>${c.label}${c.bad ? `<small>${c.bad} von ${s.reps} ${s.secs ? 'Sek' : 'Wdh'}</small>` : ''}</li>`).join('')}</ul>
    ${s.tips.length ? `<h3>Darauf achten</h3>${s.tips.map((t) => `<p class="tip bad">${t.text}</p>`).join('')}` : ''}
    ${best && best.f ? `<h3>${s.secs ? 'So sah es aus' : `Wiederholung ${best.n} am ${s.kind === 'pull' ? 'höchsten' : 'tiefsten'} Punkt`}</h3><img class="chkimg" src="${best.url}" alt="Standbild">` : ''}
    ${take ? `<button class="btn big" data-a="chktake" data-n="${s.reps}"${s.secs ? ' data-s="1"' : ''}>${s.secs ? `${s.reps} Sek als Satz eintragen` : `${s.reps} Wdh als Satz eintragen`}</button>` : ''}
    <button class="btn ${take ? 'ghost' : 'big'}" data-a="chk" data-id="${e.id}">Nochmal prüfen</button>
    ${s.rough ? `<p class="hint">${s.rough > 1 ? 'Knie und Füße' : 'Die Füße'} waren nicht durchgehend im Bild – die Tiefe ist deshalb nur geschätzt.</p>` : ''}
    ${s.note ? `<p class="hint">${s.note}</p>` : ''}
    <p class="hint">Die Auswertung misst nur Winkel aus dem Kamerabild und ersetzt keinen Trainer. Das Video wurde nicht gespeichert.</p>`);
  R = null; last = s;
}
let last = null;

// ---------- Aufnahme für den Baukasten: Bewegung vormachen, daraus entstehen Start- und Endhaltung ----------
let C = null;
function capClose() { if (!C) return; cancelAnimationFrame(C.raf); clearTimeout(C.tm); if (C.stream) C.stream.getTracks().forEach((t) => t.stop()); C.el.remove(); C = null; }
/** Öffnet die Kamera; cb bekommt { A, B, hold, dur, reps } (siehe capture.js derive). Es wird kein Video gespeichert. */
export async function capture(cb) {
  close(); capClose();
  const el = document.createElement('div'); el.id = 'chk'; el.className = 'cap';
  el.innerHTML = `<canvas id="chkc"></canvas><video id="chkv" playsinline muted></video>
    <div class="chkt"><button class="ic" data-a="capx" aria-label="Abbrechen">✕</button><b>Übung aufnehmen</b><button class="ic" data-a="capflip" aria-label="Kamera wechseln">⟲</button></div>
    <div class="chkn" hidden><b id="chkn">3</b><small id="capu">gleich</small></div><p id="chkh" class="chkh">Lade Erkennung …</p>
    <div class="chkb"><p class="chks" id="caps">Stell das Handy so auf, dass dein ganzer Körper im Bild ist – am besten von der Seite. Geh in die Starthaltung.</p><button class="btn big" data-a="capgo" id="capb" disabled>Aufnahme starten</button></div>`;
  document.body.appendChild(el);
  C = { el, cb, face: 'user', t0: performance.now(), frames: [], rec: 0, last: -1 };
  const feed = window.__poseFeed;
  try { if (!feed) { C.stream = await camera(C.face); const v = $('#chkv'); v.srcObject = C.stream; try { await v.play(); } catch (err) { /* startet beim Tippen */ } } } catch (err) { capClose(); return X.toast('Kamera nicht verfügbar – bitte den Zugriff erlauben'); }
  try { if (!feed) await model(); } catch (err) { capClose(); return X.toast('Erkennung konnte nicht geladen werden'); }
  if (!C) return;
  capLoop();
}
function capLoop() {
  if (!C) return; C.raf = requestAnimationFrame(capLoop);
  const v = $('#chkv'), cv = $('#chkc'), feed = window.__poseFeed, now = performance.now();
  const vw = feed ? 720 : v.videoWidth, vh = feed ? 960 : v.videoHeight; if (!vw) return;
  if (cv.width !== vw) { cv.width = vw; cv.height = vh; }
  const g = cv.getContext('2d'), mir = C.face === 'user' && !feed;
  g.save(); if (mir) { g.translate(vw, 0); g.scale(-1, 1); }
  if (feed) { g.fillStyle = '#1a1d26'; g.fillRect(0, 0, vw, vh); } else g.drawImage(v, 0, 0, vw, vh);
  let lm = null, fresh = !!feed;
  if (feed) lm = feed((now - C.t0) / 1000);
  else if (PL && v.currentTime !== C.last) { C.last = v.currentTime; fresh = true; try { const r = PL.detectForVideo(v, now); lm = r.landmarks && r.landmarks[0]; C.lm = lm; C.wl = (r.worldLandmarks && r.worldLandmarks[0]) || null; } catch (err) { /* Bild auslassen */ } } else lm = C.lm;
  const J = lm ? poseOf(lm, feed ? null : C.wl, vw / vh) : null;
  if (lm) {
    const ok = (i) => (lm[i].visibility == null ? 1 : lm[i].visibility) > 0.45;
    g.lineWidth = Math.max(4, vw / 110); g.lineCap = 'round'; g.strokeStyle = J ? (C.rec === 2 ? '#ffb347' : '#3ddc97') : 'rgba(255,255,255,.55)';
    for (const [a, b] of BONES) if (ok(a) && ok(b)) { g.beginPath(); g.moveTo(lm[a].x * vw, lm[a].y * vh); g.lineTo(lm[b].x * vw, lm[b].y * vh); g.stroke(); }
  }
  g.restore();
  const h = $('#chkh'), btn = $('#capb');
  if (C.rec === 0) { h.textContent = J ? 'Erkannt – geh in die Starthaltung und tippe auf Start' : 'Ich sehe dich noch nicht ganz – Schultern, Hüfte, Arme und Beine müssen im Bild sein'; h.className = 'chkh' + (J ? ' ok' : ''); btn.disabled = !J; }
  else if (C.rec === 1) { const left = 3 - (now - C.tr) / 1000; $('#chkn').textContent = Math.max(1, Math.ceil(left)); if (left <= 0) { C.rec = 2; C.tr = now; X.beep([784]); speak('Los'); $('#capu').textContent = 'Sek'; h.textContent = 'Aufnahme läuft – mach 2 bis 3 saubere Wiederholungen'; h.className = 'chkh ok'; btn.textContent = 'Fertig'; btn.disabled = false; $('#caps').textContent = 'Bei einer Halteübung: Haltung einnehmen und kurz halten.'; } }
  else if (C.rec === 2) { const t = (now - C.tr) / 1000; $('#chkn').textContent = Math.floor(t); if (fresh && J) C.frames.push({ t, J }); if (t >= 15) capDone(); }
}
function capDone() {
  if (!C || C.rec !== 2) return; const r = derive(C.frames), cb = C.cb; capClose();
  if (!r.ok) return X.toast(r.why);
  X.beep([784, 988]); cb(r);
}

export const supported = (e) => !!kindOf(e);
export function install(ctx) {
  X = ctx;
  Object.assign(ctx.A, {
    capx: () => capClose(), capdone: () => capDone(),
    capgo: () => { if (!C) return; if (C.rec === 2) return capDone(); if (C.rec) return; C.rec = 1; C.tr = performance.now(); $('.cap .chkn').hidden = false; $('#capb').disabled = true; $('#chkh').textContent = 'Gleich geht es los – bleib in der Starthaltung'; X.beep([520]); },
    capflip: async () => { if (!C || window.__poseFeed) return; if (C.stream) C.stream.getTracks().forEach((t) => t.stop()); C.face = C.face === 'user' ? 'environment' : 'user'; try { C.stream = await camera(C.face); const v = $('#chkv'); v.srcObject = C.stream; await v.play(); } catch (e) { capClose(); ctx.toast('Kamera nicht verfügbar'); } },
    chk: (d) => open(ctx.X(d.id)), chkx: () => close(), chkdone: () => done(),
    chkflip: async () => { if (!R || window.__poseFeed) return; stopCam(); R.face = R.face === 'user' ? 'environment' : 'user'; try { R.stream = await camera(R.face); const v = $('#chkv'); v.srcObject = R.stream; await v.play(); } catch (e) { close(); ctx.toast('Kamera nicht verfügbar'); } },
    chktake: (d) => { const c = ctx.cur(); ctx.closeSheet(); if (!c) return; if (!d.s) c.in.v = +d.n; ctx.logSet(+d.n); ctx.toast((d.s ? d.n + ' Sek' : d.n + ' Wdh') + ' eingetragen'); },
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { close(); capClose(); } });
}
export const _test = { last: () => last, running: () => !!R };
