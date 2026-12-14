# python3 tools/figur_pack.py <Superhero_Male_FullBody.gltf> models/mensch_m.glb [Haut-Textur.png]
# Quelle: Quaternius „Universal Base Characters“ (CC0). Erzeugt ein glb mit 1024-px-JPEG-Texturen ohne unnötige Attribute.
# gltf+bin+png -> glb, Texturen verkleinert (JPEG), unnötige Attribute entfernt
import json, struct, sys, io, os
from PIL import Image
src, out, skin = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None
d = os.path.dirname(src); j = json.load(open(src)); binb = open(os.path.join(d, j['buffers'][0]['uri']), 'rb').read()
keep = {'POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'}
for m in j['meshes']:
    for p in m['primitives']: p['attributes'] = {k: v for k, v in p['attributes'].items() if k in keep}
used = set()
for m in j['meshes']:
    for p in m['primitives']:
        used |= set(p['attributes'].values()); used.add(p['indices'])
for s in j['skins']: used.add(s['inverseBindMatrices'])
for a in j.get('animations', []):
    for sm in a['samplers']: used |= {sm['input'], sm['output']}
j.pop('animations', None)
amap, acc = {}, []
for i, a in enumerate(j['accessors']):
    if i in used: amap[i] = len(acc); acc.append(a)
out_b, views = bytearray(), []
def addview(data, target=None):
    while len(out_b) % 4: out_b.append(0)
    v = {'buffer': 0, 'byteOffset': len(out_b), 'byteLength': len(data)}
    if target: v['target'] = target
    out_b.extend(data); views.append(v); return len(views) - 1
for a in acc:
    bv = j['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    cs = {5126: 4, 5125: 4, 5123: 2, 5121: 1}[a['componentType']]; nc = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    a['bufferView'] = addview(binb[o:o + cs * nc * a['count']], bv.get('target')); a.pop('byteOffset', None)
for m in j['meshes']:
    for p in m['primitives']:
        p['attributes'] = {k: amap[v] for k, v in p['attributes'].items()}; p['indices'] = amap[p['indices']]
for s in j['skins']: s['inverseBindMatrices'] = amap[s['inverseBindMatrices']]
j['accessors'] = acc
for im in j['images']:
    uri = im.pop('uri'); name = uri
    if skin and 'Superhero' in uri and ('Dark' in uri): name = skin
    img = Image.open(os.path.join(d, name)); big = img.size[0] > 512
    if big: img = img.convert('RGB').resize((1024, 1024), Image.LANCZOS)
    bio = io.BytesIO()
    if big: img.save(bio, 'JPEG', quality=82); im['mimeType'] = 'image/jpeg'
    else: img.save(bio, 'PNG'); im['mimeType'] = 'image/png'
    im['bufferView'] = addview(bio.getvalue())
while len(out_b) % 4: out_b.append(0)
j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(out_b)}]
js = json.dumps(j, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
with open(out, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out_b)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
    f.write(struct.pack('<II', len(out_b), 0x004E4942)); f.write(out_b)
print(out, os.path.getsize(out))
