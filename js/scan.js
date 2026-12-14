// Barcode-Scanner (Kamera) und Produktsuche bei Open Food Facts (freie Datenbank, ODbL).
// Der Barcode bzw. Suchbegriff geht an world.openfoodfacts.org – sonst verlässt nichts das Gerät.
import { eanOk, fromOFF } from './food.js';

const OFF = 'https://world.openfoodfacts.org', FIELDS = 'code,product_name,product_name_de,brands,nutriments,serving_quantity';
const get = async (url) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(url, { signal: c.signal }); if (!r.ok && r.status !== 404) throw new Error('net'); return await r.json(); } finally { clearTimeout(t); } };

/** Produkt zum Barcode. Ergebnis: Lebensmittel, null (unbekannt oder ohne Nährwerte); wirft bei Netzfehler. */
export async function lookup(code) { const d = await get(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`); return d && d.status === 1 ? fromOFF(d.product, code) : null; }
/** Online-Suche nach Namen (höchstens 20 Treffer mit Nährwerten). */
export async function search(q) {
  const d = await get(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&lc=de&fields=${FIELDS}`);
  return ((d && d.products) || []).map((p) => fromOFF(p)).filter(Boolean).slice(0, 20);
}

let zx = null;
const loadZX = () => zx || (zx = new Promise((ok, no) => { if (window.ZXing) return ok(window.ZXing); const s = document.createElement('script'); s.src = 'lib/zxing.min.js'; s.onload = () => ok(window.ZXing); s.onerror = () => { zx = null; no(new Error('zxing')); }; document.head.appendChild(s); }));
let reader = null;
/** Liest einen EAN/UPC-Barcode aus einem Canvas (ZXing). Ergebnis: Ziffern oder ''. */
export async function decodeCanvas(cv) {
  const Z = await loadZX();
  if (!reader) { const h = new Map(); h.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]); h.set(Z.DecodeHintType.TRY_HARDER, true); reader = new Z.MultiFormatReader(); reader.setHints(h); }
  try { return reader.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(cv)))).getText(); } catch (e) { return ''; } finally { reader.reset(); }
}

/** Startet die Rückkamera im <video> und meldet den ersten gültigen Barcode an onCode. Gibt stop() zurück; wirft, wenn die Kamera nicht geht. */
export async function startScan(video, onCode) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
  video.setAttribute('playsinline', ''); video.muted = true; video.srcObject = stream; try { await video.play(); } catch (e) { /* startet beim nächsten Tippen */ }
  let live = true, busy = false, last = '', hits = 0;
  const native = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }) : null;
  const cv = document.createElement('canvas'), stop = () => { live = false; clearInterval(iv); stream.getTracks().forEach((t) => t.stop()); video.srcObject = null; };
  if (!native) loadZX().catch(() => {});
  const iv = setInterval(async () => {
    if (!live || busy || video.readyState < 2 || !video.videoWidth) return; busy = true;
    try {
      let code = '';
      if (native) { const r = await native.detect(video); code = r.length ? r[0].rawValue : ''; }
      else { // mittlerer Streifen des Bildes reicht und ist schneller
        const w = video.videoWidth, h = video.videoHeight, sw = Math.round(w * 0.8), sh = Math.round(h * 0.4), k = Math.min(1, 800 / sw);
        cv.width = Math.round(sw * k); cv.height = Math.round(sh * k); cv.getContext('2d', { willReadFrequently: true }).drawImage(video, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
        code = await decodeCanvas(cv);
      }
      if (code.length === 12 && eanOk(code)) code = '0' + code; // UPC-A als EAN-13
      if (live && eanOk(code)) { hits = code === last ? hits + 1 : 1; last = code; if (hits >= (native ? 1 : 2) || code.length === 13) { stop(); onCode(code); } }
    } catch (e) { /* nächstes Bild */ } finally { busy = false; }
  }, 160);
  return stop;
}
