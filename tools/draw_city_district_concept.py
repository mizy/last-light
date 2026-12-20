from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import random

random.seed(12)
W, H = 640, 360
img = Image.new('RGB', (W, H), '#152b32')
d = ImageDraw.Draw(img)

# Palette
snow = '#b9d1cf'
snow_hi = '#e3eee2'
snow_shadow = '#78999a'
road_dark = '#13252c'
road = '#314b50'
road_mark = '#69847f'
wall = '#455c5e'
wall_dark = '#263b40'
roof = '#91a8a0'
window = '#e3b568'
orange = '#d98d5e'
red = '#bd6556'
blue = '#739da2'
green = '#91b79b'
black = '#132228'

# Ground tiles
for y in range(0, H, 16):
    for x in range(0, W, 16):
        shade = '#183239' if (x//16 + y//16) % 3 else '#1b3740'
        d.rectangle((x, y, x+15, y+15), fill=shade)
        if random.random() < .23:
            d.rectangle((x+random.randint(2,12), y+random.randint(2,12), x+random.randint(2,12)+1, y+random.randint(2,12)+1), fill='#315158')

# Snow drifts and planted strips
for _ in range(30):
    x = random.randint(10, W-20); y = random.choice([random.randint(10,70), random.randint(280,350)])
    d.rectangle((x,y,x+random.randint(5,18),y+2), fill=snow_shadow)
    d.rectangle((x+2,y-1,x+random.randint(5,16),y), fill=snow_hi)

# Roads as thick polygons with edge and snow shoulders
def road_poly(points):
    d.line(points, fill=black, width=52, joint='curve')
    d.line(points, fill=road, width=44, joint='curve')
    d.line(points, fill=road_mark, width=2, joint='curve')
    # dashed center marks along straight segments
    for (x1,y1),(x2,y2) in zip(points, points[1:]):
        dx,dy=x2-x1,y2-y1; length=max(1,(dx*dx+dy*dy)**.5)
        for t in range(15, int(length)-4, 25):
            a=t/length; b=min(1,(t+10)/length)
            d.line((x1+dx*a,y1+dy*a,x1+dx*b,y1+dy*b), fill='#9ab0a7', width=2)

road_poly([(0,230),(170,220),(315,190),(640,165)])
road_poly([(300,190),(285,60)])
road_poly([(315,190),(420,360)])
road_poly([(450,180),(570,280),(640,300)])

# courtyard
cx,cy=300,190
d.rectangle((cx-38,cy-32,cx+38,cy+32), fill='#263f44', outline='#70918d', width=2)
d.rectangle((cx-31,cy-25,cx+31,cy+25), fill='#345358')
d.rectangle((cx-26,cy-2,cx+26,cy+2), fill='#567771')
d.rectangle((cx-2,cy-27,cx+2,cy+27), fill='#567771')
d.rectangle((cx-6,cy-6,cx+6,cy+6), fill='#c58254')
d.rectangle((cx-2,cy-11,cx+2,cy-7), fill='#e7ba70')

# Building helper
def building(x,y,w,h,body,sign,accent=window,detail='shop'):
    # shadow / snow footprint
    d.rectangle((x-3,y+4,x+w+4,y+h+7), fill='#0d1d23')
    d.rectangle((x,y,x+w,y+h), fill=body, outline='#9eb8af', width=2)
    d.rectangle((x-3,y-5,x+w+3,y+2), fill=roof)
    d.rectangle((x+4,y-8,x+w-8,y-5), fill=snow_hi)
    # windows and door
    for px in [x+8, x+w-20]:
        d.rectangle((px,y+13,px+10,y+23), fill=accent, outline='#1b3035')
        d.rectangle((px+2,y+15,px+8,y+21), fill='#f2c77c')
    d.rectangle((x+w//2-5,y+h-17,x+w//2+5,y+h), fill='#182a30')
    d.rectangle((x+w//2-3,y+h-15,x+w//2+3,y+h-5), fill=accent)
    # sign plate
    d.rectangle((x-2,y+h+5,x+w+2,y+h+15), fill='#102027')
    d.text((x+3,y+h+6), sign, fill='#d9e7d8', font=font_small)
    if detail == 'clinic':
        d.rectangle((x+w-16,y+3,x+w-3,y+9), fill='#d9e7d8'); d.rectangle((x+w-11,y+3,x+w-8,y+9), fill='#ba5c58'); d.rectangle((x+w-14,y+5,x+w-5,y+7), fill='#ba5c58')
    if detail == 'garage':
        d.rectangle((x+8,y+8,x+w-8,y+12), fill='#172a30')
        for gx in range(x+12,x+w-8,12): d.rectangle((gx,y+12,gx+3,y+h-5), fill='#20383d')

font_small = ImageFont.load_default()
# distant high-rise silhouettes
for x,h in [(20,116),(118,95),(505,110),(570,88)]:
    y=34
    d.rectangle((x,y,x+54,y+h), fill='#293f43', outline='#6d8a86')
    d.rectangle((x+5,y-4,x+49,y+1), fill=snow_hi)
    for wy in range(y+12,y+h-10,13):
        for wx in range(x+8,x+48,12):
            d.rectangle((wx,wy,wx+5,wy+5), fill='#66817f' if random.random()<.65 else window)

# key local buildings
building(65,118,92,58,'#704b42','地堡', '#d69a59','garage')
building(210,54,66,50,wall,'咖啡厅',window,'shop')
building(430,85,72,54,wall,'社区诊所',window,'clinic')
building(485,230,76,52,wall,'维修厂', '#c88f5b','garage')
building(20,270,74,49,wall,'物业中心',green,'shop')

# bunker barricades and warm lights
for x in [53,167]:
    d.rectangle((x,178,x+20,186), fill='#d8a15f')
    d.line((x,178,x+20,186), fill='#3b4a4d', width=3)
# warm lamps
for x,y in [(75,110),(176,119),(432,76),(486,222)]:
    d.rectangle((x,y,x+4,y+8), fill='#e5b768'); d.rectangle((x-2,y+8,x+6,y+10), fill='#c88c4e')

# parked vehicles
def car(x,y,color,flip=False):
    d.rectangle((x,y,x+30,y+16), fill='#15262d', outline='#91a9a4')
    d.rectangle((x+4,y-3,x+25,y+5), fill=color)
    d.rectangle((x+8,y+1,x+14,y+5), fill='#9bb8b4'); d.rectangle((x+18,y+1,x+24,y+5), fill='#9bb8b4')
    d.rectangle((x+3,y+14,x+8,y+19), fill='#101a20'); d.rectangle((x+22,y+14,x+27,y+19), fill='#101a20')
car(570,222,'#59666b'); car(104,190,'#7a5551'); car(390,306,'#54686c')

# fence, playground and utility props
d.line((15,72,175,72), fill='#91aaa2', width=2)
for x in range(20,175,14): d.rectangle((x,66,x+2,80), fill='#375356')
d.rectangle((535,45,600,48), fill='#526b6c'); d.line((550,46,560,74), fill='#758987', width=2); d.line((590,46,580,74), fill='#758987', width=2)
d.rectangle((553,72,583,75), fill='#bd6657')
# snow-covered utility boxes
d.rectangle((180,255,206,278), fill='#263d42', outline='#88a69e'); d.rectangle((178,252,208,256), fill=snow_hi); d.rectangle((187,262,194,269), fill='#d3a15b')

# footprints
for x,y in [(260,280),(267,270),(274,260),(281,250),(288,240),(295,230)]:
    d.rectangle((x,y,x+3,y+2), fill='#759b9b')

# characters
def character(x,y,coat,hair,backpack=False):
    d.rectangle((x-5,y+14,x+5,y+18), fill='#0e1b22')
    d.rectangle((x-8,y+5,x+8,y+15), fill=coat, outline='#17252c')
    d.rectangle((x-5,y-4,x+5,y+5), fill='#d29a73')
    d.rectangle((x-7,y-7,x+7,y-3), fill=hair)
    d.rectangle((x-7,y+8,x-10,y+14), fill=coat); d.rectangle((x+7,y+8,x+10,y+14), fill=coat)
    d.rectangle((x-5,y+15,x-1,y+21), fill='#17252b'); d.rectangle((x+1,y+15,x+5,y+21), fill='#17252b')
    d.rectangle((x-4,y+2,x+4,y+4), fill='#e1d4ac')
    if backpack: d.rectangle((x+8,y+5,x+12,y+15), fill='#7d6b54')
character(275,210,orange,'#302735',True)
character(320,205,red,'#2a333a',False)
character(548,150,blue,'#333039',True)

# fire barrel, supplies, scattered story props
d.rectangle((115,286,128,305), fill='#613f35', outline='#c28458'); d.rectangle((117,278,126,286), fill='#f1bc62'); d.rectangle((120,278,123,270), fill='#ffe09a')
for x,y,c in [(145,290,'#6b8d82'),(154,294,'#b17b4c'),(164,288,'#728a89'),(376,313,'#ab6d51'),(386,314,'#d1a15c')]:
    d.rectangle((x,y,x+7,y+8), fill=c, outline='#1a2d32')
# snowflakes
for _ in range(70):
    x=random.randrange(W); y=random.randrange(H); s=random.choice([1,1,2])
    d.rectangle((x,y,x+s,y+s), fill='#dfeee8')

# pixel UI framing hint, still no actual HUD
d.rectangle((0,0,W-1,H-1), outline='#0c1c22', width=4)
d.rectangle((12,12,190,28), fill='#10242b', outline='#6b8e88')
d.text((20,17),'城市住宅小区 · 地堡区', fill='#d6e5d6', font=font_small)

# upscale crisp pixel art
img.resize((W*2,H*2), Image.Resampling.NEAREST).save('docs/assets/city-district-topdown-concept.png')
