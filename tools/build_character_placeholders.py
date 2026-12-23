"""Build two small, replaceable GLB fallbacks for the character drop.

The three Hunyuan outputs are the production candidates. These two intentionally
stay low-poly so the slice remains runnable if the remote export is unavailable.
"""
from __future__ import annotations

import json, math, struct, sys
from pathlib import Path

OUT = Path(__file__).parents[1] / "public/assets/generated/characters/glb"
OUT.mkdir(parents=True, exist_ok=True)


def build(name: str, skin: tuple[float, float, float], coat: tuple[float, float, float], accent: tuple[float, float, float]):
    if len(sys.argv) > 1 and name not in sys.argv[1:]:
        return
    positions: list[float] = []
    normals: list[float] = []
    indices: list[int] = []
    mats: list[int] = []

    def box(cx, cy, cz, sx, sy, sz, material):
        base = len(positions) // 3
        corners = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        for x, y, z in corners:
            positions.extend([cx + x * sx / 2, cy + y * sy / 2, cz + z * sz / 2])
            normals.extend([x, y, z])
            mats.append(material)
        faces = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
        for a,b,c,d in faces:
            indices.extend([base+a, base+b, base+c, base+a, base+c, base+d])

    def cyl(cx, cy, cz, r, h, material, segments=10):
        base = len(positions) // 3
        for j in range(2):
            y = cy + (-h/2 if j == 0 else h/2)
            for i in range(segments):
                a = 2 * math.pi * i / segments
                positions.extend([cx + r*math.cos(a), y, cz + r*math.sin(a)])
                normals.extend([math.cos(a), 0, math.sin(a)])
                mats.append(material)
        for i in range(segments):
            n = (i + 1) % segments
            indices.extend([base+i, base+n, base+segments+n, base+i, base+segments+n, base+segments+i])

    # boots, legs, torso, head, pack and a readable accent scarf/medical sash
    box(-0.18, .10, 0, .22, .20, .34, 2); box(.18, .10, 0, .22, .20, .34, 2)
    box(-.16, .48, 0, .22, .65, .22, 1); box(.16, .48, 0, .22, .65, .22, 1)
    box(0, 1.02, 0, .72, .78, .38, 1)
    cyl(0, 1.68, 0, .24, .38, 0, 12)
    box(0, 1.25, -.24, .34, .18, .05, 2)
    box(0, 1.32, .24, .14, .32, .05, 2)

    # glTF buffers
    if name == 'protagonist-v1':
        # Padded sleeves, scarf and wool cap, readable from the fixed street camera.
        for x in (-.43, .43):
            box(x, 1.02, 0, .18, .66, .33, 1)
        box(0, 1.41, 0, .8, .16, .46, 2)
        cyl(0, 1.86, 0, .27, .13, 2, 12)
        cyl(0, 1.96, 0, .21, .10, 1, 12)
    pos_bytes = struct.pack('<' + 'f'*len(positions), *positions)
    norm_bytes = struct.pack('<' + 'f'*len(normals), *normals)
    idx_bytes = struct.pack('<' + 'I'*len(indices), *indices)
    def pad(b: bytes): return b + b'\0' * ((4 - len(b) % 4) % 4)
    chunks = [pad(pos_bytes), pad(norm_bytes), pad(idx_bytes)]
    blob = b''.join(chunks)
    views = []
    offset = 0
    for b in chunks:
        views.append({"buffer":0,"byteOffset":offset,"byteLength":len(b)})
        offset += len(b)
    def accessor(view, count, typ, comp, mn=None, mx=None):
        d={"bufferView":view,"componentType":comp,"count":count,"type":typ}
        if mn is not None: d["min"]=mn; d["max"]=mx
        return d
    gltf = {"asset":{"version":"2.0","generator":"last-light character drop"},
      "scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0,"name":name}],
      "meshes":[{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1},"indices":2,"material":0}]}],
      "materials":[{"pbrMetallicRoughness":{"baseColorFactor":[*coat,1],"roughnessFactor":.9}},
                    {"pbrMetallicRoughness":{"baseColorFactor":[*skin,1],"roughnessFactor":.95}},
                    {"pbrMetallicRoughness":{"baseColorFactor":[*accent,1],"roughnessFactor":.8}}],
      "buffers":[{"byteLength":len(blob)}],"bufferViews":views,
      "accessors":[accessor(0,len(positions)//3,"VEC3",5126),accessor(1,len(normals)//3,"VEC3",5126),accessor(2,len(indices),"SCALAR",5125)]}
    if name == 'protagonist-v1':
        palette = (skin, coat, accent)
        colors = bytes(round(value * 255) for m in mats for value in (*palette[m], 1))
        gltf['meshes'][0]['primitives'][0]['attributes']['COLOR_0'] = 3
        gltf['materials'] = [{'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .9}}]
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(colors)})
        blob += colors
        gltf['buffers'][0]['byteLength'] = len(blob)
        gltf['accessors'][0].update(min=[min(positions[i::3]) for i in range(3)], max=[max(positions[i::3]) for i in range(3)])
        gltf['accessors'].append({**accessor(3, len(mats), 'VEC4', 5121), 'normalized': True})
    raw = json.dumps(gltf,separators=(',',':')).encode(); raw += b' ' * ((4-len(raw)%4)%4)
    glb = struct.pack('<4sII',b'glTF',2,12+8+len(raw)+8+len(blob))
    glb += struct.pack('<II',len(raw),0x4e4f534a)+raw
    glb += struct.pack('<II',len(blob),0x004e4942)+blob
    (OUT / f'{name}.glb').write_bytes(glb)

build('wounded-survivor-male-fallback',(0.64,.42,.32),(.28,.34,.36),(.62,.42,.20))
build('wounded-survivor-female-fallback',(.70,.48,.38),(.34,.16,.20),(.78,.70,.52))
build('sera-v1',(0.72,.50,.42),(.10,.22,.25),(.92,.72,.30))
build('protagonist-v1',(0.68,.46,.36),(.11,.22,.27),(.94,.38,.065))
