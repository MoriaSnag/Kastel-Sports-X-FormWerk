// Technik-Check: Kamera + Körperpunkt-Erkennung (MediaPipe Pose, läuft nur auf dem Gerät) + Auswertung aus pose.js.
// Es wird kein Video gespeichert oder gesendet; nur ein Standbild der auffälligsten Wiederholung bleibt bis zum Schließen im Speicher.
import { Tracker, kindOf, kindInfo, TEXT } from './pose.js';
import { poseOf, derive, recorder } from './capture.js';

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
    <div class="chkb"><p class="chks" id="caps">Stell das Handy auf und geh so weit zurück, dass dein ganzer Körper im Bild ist. Die Aufnahme startet und endet von selbst.</p><div class="capm" id="capm">${capModes()}</div><button class="btn big" data-a="capgo" id="capb" disabled>Jetzt starten</button></div>`;
  document.body.appendChild(el);
  C = { el, cb, face: 'user', t0: performance.now(), rec: 0, last: -1, R: recorder(capOpt()) };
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
  // Ablauf (capture.js recorder): Körper sicher im Bild → Ansage + Countdown → Aufnahme → endet von selbst
  const h = $('#chkh'), btn = $('#capb'), R = C.R, ev = fresh ? R.push((now - C.t0) / 1000, lm, J) : '', auto = !R.manual;
  if (ev === 'seen') { $('.cap .chkn').hidden = false; $('#capm').hidden = true; btn.disabled = true; X.beep([520]); if (auto) speak('Ich sehe dich. Geh in die Starthaltung. Aufnahme startet in 3, 2, 1'); }
  if (ev === 'lost') { $('.cap .chkn').hidden = true; $('#capm').hidden = false; speak('Ich sehe dich nicht mehr ganz'); }
  if (ev === 'go') { X.beep([784]); if (!auto) speak('Los'); $('#capu').textContent = R_HOLD() ? 'Sek' : 'Wdh'; btn.textContent = 'Fertig'; btn.disabled = false; $('#caps').textContent = R_HOLD() ? 'Haltung einnehmen und halten – die Aufnahme endet von selbst.' : `Mach ${capOpt().reps} saubere Wiederholungen – danach endet die Aufnahme von selbst.`; }
  if (ev === 'done') return capDone();
  if (R.st === 'wait') { h.textContent = J ? 'Fast – geh noch etwas zurück, bis auch Hände und Füße im Bild sind' : 'Ich sehe dich noch nicht ganz – der ganze Körper muss im Bild sein'; h.className = 'chkh'; btn.disabled = !J; }
  else if (R.st === 'count') { $('#chkn').textContent = R.lead ? '👀' : Math.max(1, Math.ceil(R.left)); h.textContent = 'Ich sehe dich – geh in die Starthaltung'; h.className = 'chkh ok'; }
  else if (R.st === 'rec') { $('#chkn').textContent = R_HOLD() ? Math.floor(R.t) : R.reps; h.textContent = 'Aufnahme läuft'; h.className = 'chkh ok'; }
  C.rec = R.st === 'rec' ? 2 : R.st === 'count' ? 1 : 0;
}
const MODES = [['1', '1 ×'], ['3', '3 ×'], ['5', '5 ×'], ['h5', 'Halten 5 s'], ['h10', 'Halten 10 s']];
let capMode = '3';
const capOpt = () => (capMode[0] === 'h' ? { hold: +capMode.slice(1), lead: 3.2 } : { reps: +capMode, lead: 3.2 }), R_HOLD = () => capMode[0] === 'h';
const capModes = () => MODES.map(([v, t]) => `<button class="chip${v === capMode ? ' on' : ''}" data-a="capn" data-v="${v}">${t}</button>`).join('');
function capDone() {
  if (!C || C.R.st !== 'done') return; const R = C.R, r = R.frames.length ? derive(R.frames) : { ok: false, why: 'Du warst zu kurz im Bild. Bleib bis zum Ende der Bewegung ganz im Bild.' }, cb = C.cb; capClose();
  if (!r.ok) return X.toast(r.why);
  if (R_HOLD()) { r.hold = true; r.B = r.A; r.reps = 0; r.dur = 0; }
  X.beep([784, 988]); speak('Fertig, danke'); cb(r);
}

export const supported = (e) => !!kindOf(e);
export function install(ctx) {
  X = ctx;
  Object.assign(ctx.A, {
    capx: () => capClose(),
    capgo: () => { if (!C) return; const R = C.R; if (R.st === 'rec') { R.stop(); return capDone(); } if (R.st !== 'wait') return; R.start((performance.now() - C.t0) / 1000); $('.cap .chkn').hidden = false; $('#capm').hidden = true; $('#capb').disabled = true; X.beep([520]); },
    capn: (d) => { if (!C || C.R.st !== 'wait') return; capMode = d.v; C.R = recorder(capOpt()); $('#capm').innerHTML = capModes(); },
    capflip: async () => { if (!C || window.__poseFeed) return; if (C.stream) C.stream.getTracks().forEach((t) => t.stop()); C.face = C.face === 'user' ? 'environment' : 'user'; try { C.stream = await camera(C.face); const v = $('#chkv'); v.srcObject = C.stream; await v.play(); } catch (e) { capClose(); ctx.toast('Kamera nicht verfügbar'); } },
    chk: (d) => open(ctx.X(d.id)), chkx: () => close(), chkdone: () => done(),
    chkflip: async () => { if (!R || window.__poseFeed) return; stopCam(); R.face = R.face === 'user' ? 'environment' : 'user'; try { R.stream = await camera(R.face); const v = $('#chkv'); v.srcObject = R.stream; await v.play(); } catch (e) { close(); ctx.toast('Kamera nicht verfügbar'); } },
    chktake: (d) => { const c = ctx.cur(); ctx.closeSheet(); if (!c) return; if (!d.s) c.in.v = +d.n; ctx.logSet(+d.n); ctx.toast((d.s ? d.n + ' Sek' : d.n + ' Wdh') + ' eingetragen'); },
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { close(); capClose(); } });
}
export const _test = { last: () => last, running: () => !!R };
