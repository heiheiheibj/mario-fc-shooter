"""Draw the scenery and UI and import the supplied FC sprites. Run from the project root."""
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
import random, math
from pathlib import Path
root=Path('art')
root.mkdir(exist_ok=True)
N='#10173e'; D='#222668'; B='#3151a2'; L='#689bea'; W='#fffdeb';Y='#ffdc38'; O='#ff8e15'; R='#f33231'; M='#9c2344'; A='#66edfe'
def new(w,h):
    global im,d
    im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im)
def save(name):
    im.save(root/(name+'.png'),optimize=True)
def paste(source,x,y):
    im.alpha_composite(source,(int(x),int(y)))
def box(c,x,y,r,b):
    if r>=x and b>=y:d.rectangle((x,y,r,b),c)
def oval(c,x,y,rx,ry=None):
    if ry is None:ry=rx
    d.ellipse((x-rx,y-ry,x+rx,y+ry),c)
def path(pts):
    return [tuple(map(int,i.split(','))) for i in pts.split()] if isinstance(pts,str) else pts
def poly(c,pts):
    d.polygon(path(pts),fill=c)
def line(c,pts,width=1):
    d.line(path(pts),fill=c,width=width,joint='curve')
def outline(s,c=N,w=1):
    a=s.getchannel('A').filter(ImageFilter.MaxFilter(w*2+1))
    result=Image.new('RGBA',s.size,c);result.putalpha(a);result.alpha_composite(s)
    return result
def ink(w=1,c=N):
    global im,d
    im=outline(im,c,w);d=ImageDraw.Draw(im)
def layer(fn,*args):
    global im,d
    old=im
    new(*im.size);fn(*args);fg=im
    im=old;d=ImageDraw.Draw(old);paste(fg,0,0)
def star(x,y,r,fill=Y):
    pts=[(x+round(math.sin(i*math.pi/5)*r*(.5 if i%2 else 1)),y-round(math.cos(i*math.pi/5)*r*(.5 if i%2 else 1))) for i in range(10)]
    poly(fill,pts)
def font(size):
    return ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',size)
def maskstr(s,size,weight=0,wide=0):
    f=font(size)
    img=Image.new('L',(len(s)*(size+wide)+12,size*2))
    pen=ImageDraw.Draw(img)
    for i,ch in enumerate(s):
        pen.text((4+i*(size+wide),0),ch,font=f,stroke_width=weight,fill=255)
    img=img.point(lambda p: 255 if p>=110 else 0)
    return img.crop(img.getbbox())
def colorMask(m,c):
    t=Image.new('RGBA',m.size,c);t.putalpha(m);return t
def logo():
    new(246,94)
    # The black keyline and stepped extrusion stay aligned to the pixel grid.
    text=Image.new('L',im.size)
    for i,ch in enumerate('马里奥大战'):
        m=maskstr(ch,50,1 if ch in '马大' else 0)
        m=m.resize((41,45),0)
        x=11+i*44;y=12-i*2
        m=m.transform((49,45),Image.Transform.AFFINE,(1,.15,-7,0,1,0),0)
        a=Image.new('L',im.size);a.paste(m,(x,y))
        text=ImageChops.lighter(a,text)
    def band(m,c,x=0,y=0):
        paste(colorMask(m,c),x,y)
    outer=text.filter(ImageFilter.MaxFilter(7))
    for i in range(10,-1,-1):band(outer,N,-i//4,i)
    for i in range(6,-1,-1):band(text,M if i>3 else '#ed4118',-i//4,i)
    for i in range(2,-1,-1):band(text,'#ff9819',0,i)
    band(text,'#fffde4')
    face=ImageChops.multiply(text,ImageChops.offset(text,1,2))
    for off,col in [(0,'#fff779'),(18,'#ffe52d'),(33,'#ffcd18'),(47,'#ffa712')]:
        mask=Image.new('L',im.size);p=ImageDraw.Draw(mask);p.polygon([(0,off+4),(245,off-4),(245,94),(0,94)],255)
        band(ImageChops.multiply(face,mask),col)
    # white winglets and red scroll
    def wings():
        for side in range(2):
            for y,w in [(0,42),(7,34),(14,26)]:
                x=64-w
                def mirrored(pts):return [(a if side==0 else 245-a,b) for a,b in pts]
                poly('#75c5ff',mirrored([(x,65+y),(70,65+y),(70,69+y),(x+6,69+y)]))
                poly(W,mirrored([(x,65+y),(69,65+y),(69,67+y),(x+4,67+y)]))
        poly(M,'55,59 190,59 181,89 64,89')
        poly('#ee302c','55,59 190,59 182,85 63,85')
        line('#ff8742','56,60 189,60',1)
        star(78,72,7,Y);star(167,72,7,Y)
        ink(2)
    layer(wings)
    glyphs={'F':[255,255,224,254,224,224,224],'C':[126,255,224,224,224,255,126]}
    for col,dy in [(M,3),(W,0)]:
        for i,ch in enumerate('FC'):
            for j,k in enumerate(glyphs[ch]):
                for z in range(8):
                    if k&(128>>z):
                        x=95+i*28+z*3+(6-j)//2
                        box(col,x,62+j*3+dy,x+2,64+j*3+dy)
    save('title')
logo()
if __name__=='__main__':
    import sys
    if '--title-only' in sys.argv:
        raise SystemExit
def cloud(w,h,n):
    new(w,h);rng=random.Random(n);arr=[]
    for i in range(18):
        r=rng.randrange(8,21)*h//55;x=rng.randint(r,w-r);y=h-rng.randint(10,14)*h//55
        arr.append((x,y,r))
    arr += [(w*.47,h*.61,h*.39),(w*.63,h*.65,h*.31),(w*.28,h*.67,h*.28)]
    for shift,col in [(0,'#7acbff'),(4,'#b9e8ff'),(11,'#fefef4')]:
        for x,y,r in arr:
            oval(col,int(x),max(int(r),int(y)-int(shift*h/55)),int(r*1.16),int(r))
        box(col,w//9,int(h*.74-shift*h/55),w-w//9,h)
    # uniform shelf at the bottom for free floating cumulus
    if n%2:
        for j in range(h-1,int(h*.72),-1):
            box((0,0,0,0),0,j,w-1,j)
        box('#c4f0ff',int(w*.14),int(h*.72),int(w*.86),int(h*.72)+1)
    save('cloud'+str(n))
for i in range(4):cloud([135,98,180,76][i],[69,39,79,33][i],i)
def plant(x,y,s,kind):
    box('#5b3860',x-1,y-6,x+1,y+2)
    box('#c77645',x,y-4,x,y+1)
    y-=s+3
    for j in range(3):
        r=s if j==0 else s*2//3
        px=x+(0 if not j else (-s*2//3 if j==1 else s*2//3))
        py=y+(s//2 if j else -s//3)
        oval('#104658',px,py,r+1,r+1)
        oval('#107666',px,py,r)
        oval('#27b747' if kind else '#01a689',px-1,py-1,r-1)
        oval('#83db29' if kind else '#29ce91',px-1,py-r//3-1,max(1,r-2),max(1,r*2//3))
        box('#c4f433',px-2,py-r+1,px,py-r+1)
def island(w,h,name,seed,mode):
    rng=random.Random(seed);new(w,h)
    pos=w//2;sy=h*5//9
    def chunk():
        for i in range(9):
            x=int(w*(i+1)/10)
            depth=rng.randint(7,h//4)+int((h//5)*(1-abs(i-4)/4))
            end=min(h-4,sy+depth)
            r=w//15
            poly('#402552',[(x-r,sy),(x+r,sy),(x+r,end-6),(x+r//3,end),(x-2,end),(x-r,end-7)])
            poly('#843950',[(x-r,sy),(x+1,sy),(x+1,end-7),(x-r//2,end-3),(x-r,end-8)])
            box('#b4543c',x-r,sy,x-r+max(1,r//2),end-9)
            for k in range(5):
                cx=x+rng.randint(-r,r-2);cy=rng.randint(sy,max(sy,end-9))
                box(rng.choice(['#633050','#e38141','#763348']),cx,cy,cx+2,cy+2)
        oval('#126065',pos,sy,w//2-3,w//13)
        oval('#32ad42',pos,sy-2,w//2-3,w//13)
        oval('#9add27',pos,sy-4,w//2-3,w//13)
        oval('#d5ef4c',pos,sy-5,w//2-6,w//16)
        for i in range(w//2):
            x=rng.randrange(5,w-6);y=sy+int(w/14*math.sqrt(1-((x-pos)/pos)**2))
            box(rng.choice(['#128451','#37b236','#96de29']),x,y-4,x+1,y+rng.randrange(4))
        ink(1,'#204371')
    layer(chunk)
    if mode=='mill':
        x=pos;y=sy-5
        for ix in [14,25,36,w-14,w-23,w-37]:
            plant(ix,y-rng.randrange(4),rng.randint(5,8),rng.randrange(2))
        def tower():
            poly('#da8964',[(x-10,y),(x-6,y-26),(x+7,y-26),(x+11,y)])
            poly('#fff1b4',[(x-9,y),(x-6,y-26),(x+2,y-26),(x+5,y)])
            box('#67415b',x-3,y-7,x+1,y);oval('#67415b',x-1,y-7,2)
            box('#3a6992',x+3,y-16,x+5,y-13)
            poly('#9a1941',[(x-11,y-23),(x-4,y-34),(x,y-37),(x+11,y-23)])
            poly(R,[(x-10,y-24),(x-4,y-34),(x,y-37),(x+4,y-24)])
            ink(1)
        layer(tower)
        for i in range(w//3):
            ix=rng.randint(7,w-7);iy=rng.randint(y+1,y+5)
            box(rng.choice(['#e94527',W,Y,'#58ac2e']),ix,iy,ix+1,iy+1)
    elif mode=='castle':
        for i in [0,-1,1]:
            x=pos+i*17;y=sy-5-abs(i)*2;ht=29-abs(i)*12
            box(D,x-8,y-ht,x+8,y)
            box(B,x-6,y-ht,x+4,y-1)
            box(L,x-4,y-ht,x-3,y-1)
            poly('#c53551',[(x-10,y-ht),(x,y-ht-13),(x+10,y-ht)])
            box(Y,x,y-ht+3,x+2,y-ht+6)
    else:
        for i in range(w//19):
            plant(rng.randrange(8,w-8),sy-3,rng.randrange(3,6),i%2)
    save(name)
island(116,113,'mill',8,'mill')
island(82,93,'castle',16,'castle')
island(53,48,'islet',29,'')
island(98,71,'grove',12,'')
def hill():
    new(256,106)
    rng=random.Random(11)
    for i in range(28):
        x=rng.randrange(256);h=rng.randint(16,82);r=rng.randrange(6,21)
        for dx in [-256,0,256]:
            px=x+dx
            oval('#55bfe2',px,106-h+r,r,r)
            box('#55bfe2',px-r,106-h+r,px+r,106)
            oval('#83e6e8',px-r//4,106-h+r,3,r-2)
            box('#83e6e8',px-r//4-3,106-h+r,px-r//4+3,106)
    save('hill')
hill()
def badge():
    for j,col in enumerate([Y,'#33efff','#ff647d']):
        new(23,23);star(11,11,10,[O,'#1a66bf','#c51f62'][j]);star(11,10,9,col)
        line(W,'5,9 9,8 11,4',1)
        box(N,9,10,9,12);box(N,13,10,13,12)
        ink(1)
        save('star'+str(j))
badge()
def supply():
    new(40,28)
    for col,dy in [('#5787d5',1),('#a6ebff',-1),(W,-4)]:
        for x,y,r in [(11,17,8),(20,13,9),(28,16,8)]:
            oval(col,x,y+dy,r)
        box(col,11,13+dy,29,23+dy)
    for x in [13,26]:box(D,x,12,x+1,15)
    box('#ff9c80',9,17,13,18);box('#ff9c80',26,17,30,18)
    star(20,14,5,O);star(20,13,4,Y)
    ink(1,B)
    save('supply')
supply()
from portraits import build_portraits
build_portraits()
# Rasterize the limited Chinese UI vocabulary to ensure consistent pixel edges.
labels=['单人出击','双人合作','玩法说明','继续游戏','返回标题','再玩一次','重试本关','操作说明','游戏暂停','全员坠落','全关制霸','过关奖励','风车群岛','落日海港','星夜要塞','拉基图','大乌贼','库巴','马里奥','路易吉','碧琪公主','奇诺比奥','关卡通过','火力提升','护盾开启','生命恢复','火力全开','单人模式也可使用两套按键','移动','连射','投弹','火力','护盾','生命','炸弹命中准星处的地面炮台','返回','选择','确认','暂停','出击','开始游戏','最高分','得分','按住连射','对地投弹','双人共用一台键盘','切换声音','全屏','下一关','闪避雷击','按任意方向键移动','本关重试会重置本关得分','已击破','舰队全灭','通关得分','小心首领','分数','准备出击','再按一次返回标题']
labels.extend(['单人按住拖动','双人需键盘','单人按住拖动，自动连射和投弹'])
labels.extend(['懂五','火星马','皮衣黄','小扎','雷布斯','击中补给云掉落头像，再射击切换奖励',
               '送你军火','星舰','显卡','满血复活'])
import json
import re
from guests import guest_slots
labels.extend(guest_slots)
for file in Path('src').glob('*.js'):
    if file.stem!='chars':
        labels.extend(re.findall(r'[\u4e00-\u9fff，。！？、·]',file.read_text(encoding='utf8')))
chars=''.join(sorted(set(''.join(labels))))
new(18*16,18*math.ceil(len(chars)/16))
for i,ch in enumerate(chars):
    m=maskstr(ch,16)
    paste(colorMask(m,'white'),i%16*18+(18-m.width)//2,i//16*18+(18-m.height)//2)
save('glyphs')
Path('src/chars.js').write_text("const HAN = "+json.dumps(chars,ensure_ascii=False)+";\n",encoding='utf8')

from sprites import build_sprites
from retro import build as build_retro
build_sprites()
build_retro()
