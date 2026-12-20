from pathlib import Path

W,H=1280,720
svg=[]
add=svg.append
add(f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" shape-rendering="crispEdges">
<defs>
 <pattern id="ground" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#173139"/><path d="M0 31H32M31 0V32" stroke="#21434a" stroke-width="2" opacity=".45"/><rect x="7" y="18" width="3" height="3" fill="#345b61" opacity=".65"/></pattern>
 <filter id="glow"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<rect width="1280" height="720" fill="url(#ground)"/>
''')
# distant towers
for x,h in [(28,240),(170,200),(1030,220),(1150,170)]:
    y=70
    add(f'<g><rect x="{x}" y="{y}" width="110" height="{h}" fill="#2b4448" stroke="#6c8f8c" stroke-width="4"/><rect x="{x+8}" y="{y-8}" width="94" height="10" fill="#d8e8dc"/>')
    for wy in range(y+28,y+h-20,27):
        for wx in range(x+14,x+100,25):
            col='#d9ad66' if (wx+wy)%3==0 else '#718d8a'
            add(f'<rect x="{wx}" y="{wy}" width="12" height="10" fill="{col}"/>')
    add('</g>')
# roads
def road(points):
    pts=' '.join(f'{x},{y}' for x,y in points)
    add(f'<polyline points="{pts}" fill="none" stroke="#0d2027" stroke-width="112" stroke-linecap="square" stroke-linejoin="round"/>')
    add(f'<polyline points="{pts}" fill="none" stroke="#334e52" stroke-width="94" stroke-linecap="square" stroke-linejoin="round"/>')
    add(f'<polyline points="{pts}" fill="none" stroke="#75938c" stroke-width="4" stroke-dasharray="34 28"/>')
road([(0,460),(340,440),(630,380),(1280,330)])
road([(630,380),(570,0)])
road([(630,380),(850,720)])
road([(800,360),(1030,560),(1280,600)])
# courtyard
add('<rect x="510" y="322" width="240" height="116" fill="#213e43" stroke="#77958f" stroke-width="4"/><rect x="532" y="344" width="196" height="72" fill="#315358"/><path d="M545 380h170M630 350v60" stroke="#537873" stroke-width="5"/><rect x="615" y="370" width="30" height="20" fill="#c47e50"/><rect x="625" y="355" width="10" height="12" fill="#efbd71"/>')
# building
def building(x,y,w,h,label,body='#455d5f',accent='#e0b56c',kind='shop'):
    add(f'<g><rect x="{x-8}" y="{y+12}" width="{w+16}" height="{h+18}" fill="#0c1c22"/><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{body}" stroke="#a5bbb2" stroke-width="4"/><rect x="{x-7}" y="{y-10}" width="{w+14}" height="12" fill="#91aaa1"/><rect x="{x+8}" y="{y-16}" width="{w-16}" height="6" fill="#dceae0"/>')
    for wx in (x+16,x+w-30): add(f'<rect x="{wx}" y="{y+22}" width="18" height="16" fill="{accent}" stroke="#20343a" stroke-width="4"/>')
    add(f'<rect x="{x+w//2-10}" y="{y+h-26}" width="20" height="26" fill="#15272d"/><rect x="{x+w//2-6}" y="{y+h-22}" width="12" height="18" fill="{accent}"/>')
    if kind=='clinic': add(f'<rect x="{x+w-32}" y="{y+6}" width="24" height="12" fill="#dcebe0"/><path d="M{x+w-22} {y+7}v10M{x+w-27} {y+12}h10" stroke="#bb5b58" stroke-width="4"/>')
    if kind=='garage':
        add(f'<rect x="{x+16}" y="{y+14}" width="{w-32}" height="8" fill="#15272d"/>')
        for gx in range(x+24,x+w-15,24): add(f'<rect x="{gx}" y="{y+22}" width="6" height="{h-35}" fill="#20393e"/>')
    add(f'<rect x="{x-4}" y="{y+h+10}" width="{w+8}" height="24" fill="#10242b"/><text x="{x+8}" y="{y+h+27}" fill="#dce9da" font-size="16" font-family="monospace">{label}</text></g>')
# local buildings
building(80,350,190,110,'地堡 / 地下车库','#754c40','#d99a59','garage')
building(420,125,145,100,'咖啡厅')
building(860,150,155,105,'社区诊所',kind='clinic')
building(960,520,175,105,'维修厂',accent='#c78d57',kind='garage')
building(30,560,150,95,'物业中心',accent='#91b79b')
# signs and lamps
add('<rect x="42" y="300" width="280" height="36" fill="#10242b" stroke="#72918b" stroke-width="2"/><text x="58" y="324" fill="#d8e8dc" font-size="18" font-family="monospace">← 地下车库与地堡</text>')
add('<rect x="1010" y="280" width="220" height="34" fill="#10242b"/><text x="1026" y="303" fill="#d8e8dc" font-size="17" font-family="monospace">城市环线出口 →</text>')
for x,y in [(65,330),(310,350),(840,130),(940,500)]:
    add(f'<rect x="{x}" y="{y}" width="8" height="25" fill="#d99b5a"/><rect x="{x-8}" y="{y+23}" width="24" height="7" fill="#9d6c45"/>')
# cars
def car(x,y,color):
    add(f'<g><rect x="{x}" y="{y}" width="70" height="34" fill="#13252b" stroke="#8da7a1" stroke-width="3"/><rect x="{x+10}" y="{y-7}" width="50" height="18" fill="{color}"/><rect x="{x+18}" y="{y-3}" width="14" height="8" fill="#9dbab4"/><rect x="{x+39}" y="{y-3}" width="14" height="8" fill="#9dbab4"/><rect x="{x+8}" y="{y+30}" width="12" height="12" fill="#0c171d"/><rect x="{x+50}" y="{y+30}" width="12" height="12" fill="#0c171d"/></g>')
car(1110,470,'#647276'); car(320,470,'#82574f'); car(765,610,'#536c70')
# barricades
for x,y in [(315,485),(1080,430),(900,485)]:
    add(f'<g><rect x="{x}" y="{y}" width="76" height="24" fill="#d49a5c" stroke="#39484c" stroke-width="4"/><path d="M{x+8} {y+20}l16-20M{x+38} {y+20}l16-20M{x+68} {y+20}l8-10" stroke="#39484c" stroke-width="7"/></g>')
# characters
def person(x,y,coat,hair,pack=False):
    add(f'<g><ellipse cx="{x}" cy="{y+32}" rx="24" ry="8" fill="#0b1a20" opacity=".6"/><rect x="{x-16}" y="{y+5}" width="32" height="32" fill="{coat}" stroke="#12232a" stroke-width="4"/><rect x="{x-10}" y="{y-13}" width="20" height="18" fill="#d49b75"/><rect x="{x-14}" y="{y-18}" width="28" height="7" fill="{hair}"/><rect x="{x-11}" y="{y+37}" width="9" height="15" fill="#18282f"/><rect x="{x+2}" y="{y+37}" width="9" height="15" fill="#18282f"/><rect x="{x-18}" y="{y+12}" width="5" height="18" fill="#d9c38f"/><rect x="{x+13}" y="{y+12}" width="5" height="18" fill="#d9c38f"/>')
    if pack: add(f'<rect x="{x+16}" y="{y+8}" width="10" height="25" fill="#76664f"/>')
    add('</g>')
person(365,420,'#d58c5c','#352b38',True); person(435,415,'#bd6258','#29343b'); person(955,285,'#739ca3','#38323b',True)
# fire barrel and supplies
add('<rect x="180" y="590" width="25" height="38" fill="#6d4035" stroke="#ce8757" stroke-width="3"/><rect x="184" y="576" width="17" height="14" fill="#f0bd61"/><rect x="190" y="564" width="5" height="15" fill="#ffe29a"/>')
for x,y,c in [(235,600,'#769b88'),(255,605,'#b87550'),(276,596,'#788f91'),(805,610,'#b56e51'),(826,615,'#d0a35f')]: add(f'<rect x="{x}" y="{y}" width="18" height="20" fill="{c}" stroke="#172a30" stroke-width="3"/>')
# snow particles
for i in range(80):
    x=(i*97)%W; y=(i*53)%H
    add(f'<rect x="{x}" y="{y}" width="{3 if i%5==0 else 2}" height="{2 if i%5 else 1}" fill="#e3eee2" opacity=".75"/>')
add('<rect x="0" y="0" width="1279" height="719" fill="none" stroke="#09191f" stroke-width="8"/>')
add('<rect x="20" y="20" width="310" height="34" fill="#10242b" stroke="#718f89" stroke-width="2"/><text x="36" y="44" fill="#dce9da" font-size="18" font-family="monospace">城市住宅小区 · 地堡区</text>')
add('</svg>')
Path('docs/assets/city-district-topdown-concept.svg').write_text('\n'.join(svg), encoding='utf-8')
