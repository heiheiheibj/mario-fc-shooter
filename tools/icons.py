"""Create the launcher icons from the project's existing pixel art."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'icons'


def icon(filename, size, maskable=False):
    sky = Image.new('RGB', (128, 128))
    draw = ImageDraw.Draw(sky)
    for i, color in enumerate(['#1244bd', '#1554d7', '#1764e6', '#1a75f0',
                               '#178afb', '#1a9fff', '#27b7ff', '#42cbff']):
        draw.rectangle((0, i*16, 127, i*16+15), color)

    def place(name, x, y, width):
        image = Image.open(ROOT / 'art' / (name+'.png')).convert('RGBA')
        image = image.crop(image.getbbox())
        h = round(width*image.height/image.width)
        image = image.resize((width, h), Image.Resampling.NEAREST)
        sky.paste(image, (x-width//2, y-h//2), image)

    place('cloud0', 19, 125, 101)
    place('cloud0', 113, 123, 90)
    place('star0', 25, 29, 23)
    for x,y in [(112,86), (64,12), (15,62), (94,111)]:
        draw.rectangle((x-1,y-4,x+1,y+4), '#fffdec')
        draw.rectangle((x-4,y-1,x+4,y+1), '#fffdec')
    for n, color in [(9,'#ff5526'), (6,'#ffdc38'), (3,'#fffdeb')]:
        for i in range(48):
            r = round(n*(1-i/48))
            y = 82+round(.59*i)
            draw.line((46-i, y-r, 46-i, y+r), color)
    place('pilot0', 66, 62, 72 if maskable else 96)
    sky.resize((size, size), Image.Resampling.NEAREST).save(OUT / filename, optimize=True)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    icon('icon-192.png', 192)
    icon('icon-512.png', 512)
    icon('maskable-512.png', 512, True)
    icon('apple-touch-icon.png', 180)
