#!/usr/bin/env python3
"""Baut die 3D-Figuren aus dem CC0-Paket „Universal Base Characters“ von Quaternius (Standard-Version).
Aufruf: python3 tools/figur.py <Ordner mit „Base Characters“ und „Hairstyles/Rigged“>
Schreibt models/mann.gltf, frau.gltf, haar_*.gltf samt .bin und Texturen (Rauheits- und Haar-Normalkarten entfallen)."""
import json, shutil, sys
from pathlib import Path

src = Path(sys.argv[1]); out = Path(__file__).resolve().parent.parent / 'models'; out.mkdir(exist_ok=True)
TEX = {'T_Superhero_Male_Dark.png': 'haut_m.png', 'T_Superhero_Male_Normal.png': 'haut_m_n.png', 'T_Superhero_Female_Dark_BaseColor.png': 'haut_f.png',
       'T_Superhero_Female_Normal.png': 'haut_f_n.png', 'T_Eye_Brown.png': 'auge.png', 'T_Hair_1_BaseColor.png': 'haar1.png', 'T_Hair_2_BaseColor.png': 'haar2.png'}

def build(path, name):
    g = json.loads(path.read_text()); d = path.parent
    for m in g['materials']:
        skin = 'Superhero' in m['name']; p = m['pbrMetallicRoughness']
        p.pop('metallicRoughnessTexture', None); p['roughnessFactor'] = 0.62 if skin else p.get('roughnessFactor', 0.8)
        if not skin: m.pop('normalTexture', None)
    used = sorted({t['index'] for m in g['materials'] for t in [m.get('normalTexture'), m['pbrMetallicRoughness'].get('baseColorTexture')] if t})
    imgs = [g['images'][g['textures'][i]['source']]['uri'] for i in used]
    g['images'] = [{'uri': TEX[u]} for u in imgs]; g['textures'] = [{'sampler': 0, 'source': i} for i in range(len(imgs))]
    for m in g['materials']:
        for t in [m.get('normalTexture'), m['pbrMetallicRoughness'].get('baseColorTexture')]:
            if t: t['index'] = used.index(t['index'])
    for u in imgs: shutil.copyfile(d / u, out / TEX[u])
    shutil.copyfile(d / g['buffers'][0]['uri'], out / (name + '.bin')); g['buffers'][0]['uri'] = name + '.bin'
    (out / (name + '.gltf')).write_text(json.dumps(g, separators=(',', ':')))

build(src / 'Base Characters/Superhero_Male_FullBody.gltf', 'mann')
build(src / 'Base Characters/Superhero_Female_FullBody.gltf', 'frau')
for a, b in [('SimpleParted', 'kurz'), ('Buzzed', 'buzz'), ('BuzzedFemale', 'buzz_f'), ('Buns', 'dutt'), ('Long', 'lang'), ('Beard', 'bart')]: build(src / f'Hairstyles/Rigged/Hair_{a}.gltf', 'haar_' + b)
print('ok', sorted(p.name for p in out.iterdir()))
