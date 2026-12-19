// Web Worker für das Muskelmodell: rechnet die Zeitpunkte einer Wiederholung neben der Oberfläche, damit nichts ruckelt.
import { verlauf } from './muskel.js';
self.onmessage = (e) => { const t0 = performance.now(), out = verlauf(e.data.frames); out.ms = performance.now() - t0; self.postMessage({ id: e.data.id, out }); };
