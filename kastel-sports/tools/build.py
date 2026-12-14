#!/usr/bin/env python3
"""Baut js/exercises.js und img/ex/ aus tools/uebungen.txt.
Aufruf: python3 tools/build.py <exercises.json der free-exercise-db> [--bilder]"""
import json, sys, os, io, urllib.request
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
db = {x['name']: x for x in json.load(open(sys.argv[1]))}
RAW = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'
out, ids, miss = [], set(), []
# Muskeln je Übung (primär|sekundär) aus tools/muskeln.txt → Felder m1/m2
MU = {}
for ln in open(os.path.join(here, 'muskeln.txt'), encoding='utf8'):
    ln = ln.strip()
    if not ln or ln[0] == '#': continue
    i, p1, p2 = ln.split('|'); assert i not in MU and p1.split(), ln
    MU[i] = (p1.split(), p2.split())
for ln in open(os.path.join(here, 'uebungen.txt'), encoding='utf8'):
    ln = ln.strip()
    if not ln or ln[0] == '#': continue
    f = ln.split('|'); assert len(f) in (10, 11), ln
    i, de, en, pat, mus, eq, mode, lvl, cat, hint = f[:10]
    assert i not in ids, i; ids.add(i)
    assert mode in 'rt' and cat in 'kcamp'
    n, _, de = de.partition(';')  # englischer Name; deutscher Name als Suchbegriff
    e = dict(id=i, n=n, p=pat, m=mus, e=eq, t=1 if mode == 't' else 0, l=int(lvl), c=cat, h=hint)
    if de: e['d'] = de
    if len(f) == 11: e['z'] = f[10]  # Körperpartie (Physio)
    assert i in MU, 'Muskeln fehlen in muskeln.txt: ' + i
    e['m1'] = MU[i][0]
    if MU[i][1]: e['m2'] = MU[i][1]
    swap = en.endswith('~'); en = en.rstrip('~')
    if en != '-':
        if en not in db: miss.append(en); continue
        e['img'] = min(2, len(db[en]['images']))
        if '--bilder' in sys.argv:
            for k, im in enumerate(db[en]['images'][:2][::-1] if swap else db[en]['images'][:2]):
                dst = os.path.join(root, 'img', 'ex', f'{i}_{k}.jpg')
                if os.path.exists(dst): continue
                data = urllib.request.urlopen(RAW + urllib.request.quote(im), timeout=40).read()
                pic = Image.open(io.BytesIO(data)).convert('RGB'); pic.thumbnail((440, 440))
                pic.save(dst, quality=66, optimize=True)
    out.append(e)
assert not miss, miss
assert not set(MU) - ids, set(MU) - ids
open(os.path.join(root, 'js', 'exercises.js'), 'w', encoding='utf8').write(
    '// Erzeugt von tools/build.py – nicht von Hand ändern, Quelle ist tools/uebungen.txt\nexport const EXERCISES = [\n'
    + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in out) + '\n];\n')
if os.path.isdir(os.path.join(root, 'img', 'ex')):
    json.dump([f for f in sorted(os.listdir(os.path.join(root, 'img', 'ex')))], open(os.path.join(root, 'img', 'list.json'), 'w'))
print(len(out), 'Übungen,', sum(1 for e in out if e.get('img')), 'mit Bild')
