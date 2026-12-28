"""Adapt only the supplied FC PNGs to the existing sprite slots."""
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps

BASE = Path(__file__).resolve().parent.parent
SOURCE = BASE/'assets'/'fc'
ART = BASE/'art'
EDGE = '#10173e'
WHITE = '#fffdec'


def pixels(n, size=None, flip=False):
    matches = list(SOURCE.glob(f'{n:02d}_*.png'))
    assert len(matches) == 1, f'Check FC asset {n}'
    image = Image.open(matches[0]).convert('RGBA')
    image = image.crop(image.getbbox())
    if size:
        if isinstance(size, int):
            size = (size, round(image.height * size / image.width))
        image = image.resize(size, Image.Resampling.NEAREST)
    return ImageOps.mirror(image) if flip else image


def outline(image, radius=1, color=EDGE):
    alpha = ImageOps.expand(image.getchannel('A'),radius)
    fg = Image.new('RGBA',alpha.size,color)
    fg.putalpha(alpha.filter(ImageFilter.MaxFilter(radius*2+1)))
    fg.alpha_composite(image,(radius,radius))
    return fg


def at(dest,img,x,y):
    dest.alpha_composite(img,(x-img.width//2,y-img.height//2))


def emit(name,img):
    img.save(ART/(name+'.png'),optimize=True)


def build_sprites():
    ART.mkdir(exist_ok=True)
    from brothers import build_brothers
    build_brothers()
    # Body centers and the collision point stay fixed even when the body grows.
    for name,n,w in [
        ('peach',6,16),('toad',7,16),
        ('foe0',9,22),('foe1',12,16),('foe2',15,18),('foe3',25,14),
        ('redWing',13,16),('redFish',20,20),('greyFish',21,20),
        ('spiny',16,22),('beetle',14,22),('bill',24,22),('podoboo',23,18),
        ('flame',27,24),('egg',17,14)
    ]:
        emit(name,outline(pixels(n,w)))

    # Each group occupies the same 128 x 90 cell as the original boss.
    for stage,n,w in [(0,18,48),(1,22,48),(2,8,80)]:
        boss=Image.new('RGBA',(128,90))
        if stage==0:
            for side in [-1,1]:
                at(boss,outline(pixels(17,22),2),64+side*39,61)
        elif stage==1:
            for side in [-1,1]:
                at(boss,outline(pixels(20 if side<0 else 21,26,side>0),2),64+side*42,51)
        else:
            for side in [-1,1]:
                at(boss,outline(pixels(23,18),2),64+side*48,58)
            at(boss,outline(pixels(27,24),1),15,28)
        at(boss,outline(pixels(n,w),2),64,43 if stage!=2 else 45)
        emit('boss'+str(stage),boss)


if __name__=='__main__':
    build_sprites()
