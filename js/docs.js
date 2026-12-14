// Dokumente (Befunde als PDF oder Foto) – liegen nur auf diesem Gerät in IndexedDB, nicht im Sicherungs-Code.
const open = () => new Promise((ok, no) => { const r = indexedDB.open('formwerk-docs', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); };
export const putDoc = (id, blob) => tx('readwrite', (s) => s.put(blob, id));
export const getDoc = (id) => tx('readonly', (s) => s.get(id));
export const delDoc = (id) => tx('readwrite', (s) => s.delete(id));

/** Text aus einem PDF, Zeile für Zeile (pdf.js wird erst beim ersten Gebrauch geladen). Leerer Text = eingescanntes Bild. */
let lib = null;
export async function pdfText(blob) {
  if (!lib) {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/pdf.min.js'; s.onload = ok; s.onerror = () => no(new Error('pdf.js fehlt')); document.head.appendChild(s); });
    lib = window.pdfjsLib || window['pdfjs-dist/build/pdf']; lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
  }
  const pdf = await lib.getDocument({ data: await blob.arrayBuffer() }).promise, out = [];
  for (let p = 1; p <= Math.min(pdf.numPages, 12); p++) {
    const items = (await (await pdf.getPage(p)).getTextContent()).items.filter((i) => i.str && i.str.trim()), rows = new Map();
    for (const i of items) { const y = Math.round(i.transform[5] / 4); (rows.get(y) || rows.set(y, []).get(y)).push(i); }
    [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, r]) => out.push(r.sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str).join(' ')));
  }
  return out.join('\n');
}
