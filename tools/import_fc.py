"""Create small transparent FC decorations from the supplied素材 directory.
The game bundle only needs these trimmed PNGs, so the original archive is left untouched.
"""
from pathlib import Path
from PIL import Image, ImageFilter

base = Path(__file__).resolve().parents[1]
root = base / 'FC游戏素材_全量' / 'FC游戏素材'
out = base / 'art'
out.mkdir(exist_ok=True)


def find(folder_prefix, names):
    folder = next((p for p in root.iterdir() if p.name.startswith(folder_prefix)), None)
    if not folder:
        return None
    files = [p for p in folder.rglob('*') if p.suffix.lower() in {'.png', '.gif'}]
    for needle in names:
        for path in files:
            if needle in path.name:
                return path
    return files[0] if files else None


def import_png(source, name, max_size):
    if source is None:
        return
    image = Image.open(source).convert('RGBA')
    if image.getchannel('A').getextrema() == (255, 255):
        pixels = image.load()
        for y in range(image.height):
            for x in range(image.width):
                r, g, b, a = pixels[x, y]
                if r > 246 and g > 246 and b > 246:
                    pixels[x, y] = (r, g, b, 0)
    bbox = image.getchannel('A').getbbox()
    if bbox:
        image = image.crop(bbox)
    image.thumbnail(max_size, Image.Resampling.NEAREST)
    image.save(out / f'{name}.png', optimize=True)
    print(name, image.size)


import_png(find('01_', ['坦克']), 'fc_contra_tank', (96, 64))
import_png(find('02_', ['地雷']), 'fc_green_mine', (36, 20))
import_png(find('03_', ['']), 'fc_dk_sheet', (96, 82))
import_png(find('05_', ['']), 'fc_bomber_sheet', (70, 90))
import_png(find('10_', ['主角飞机']), 'fc_lifeforce_ship', (112, 44))
import_png(find('11_', ['吉普车']), 'fc_jackal_jeep', (72, 96))

# Use the supplied native-resolution action frames, anchored at the feet.
def rim(tile, color):
    # One visible pixel around silhouettes over the dark harbour.
    source = Image.new('RGBA', (tile.width + 2, tile.height + 2))
    source.alpha_composite(tile, (1, 1))
    result = Image.new('RGBA', source.size, color)
    result.putalpha(source.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    result.alpha_composite(source)
    return result


def action_frames():
    actors = next(root.glob('01_*')) / '原尺寸'
    for i, hero in enumerate(['比尔', '兰斯']):
        for action, filename, frames in [
            ('stand', '站立', [0]), ('low', '卧倒', [0]),
            ('run', '行走开枪', range(6)), ('roll', '跳跃', [16, 19, 22, 25])
        ]:
            with Image.open(next(actors.glob(f'{hero}_{filename}_朝右.*'))) as source:
                for j, frame in enumerate(frames):
                    source.seek(frame)
                    tile = source.convert('RGBA')
                    rim(tile.crop(tile.getbbox()), '#fff4bd' if i == 0 else '#87faff').save(out / f'raid{i}{action}{j}.png')
    with Image.open(actors / '敌人_士兵_朝右.gif') as source:
        for j in range(4):
            source.seek(j * 2)
            rim(source.convert('RGBA'), '#ff9262').save(out / f'patrol{j}.png')
    sheet = Image.open(next(root.glob('07_*/鸭子_图集.png'))).convert('RGBA')
    for j, (left, right) in enumerate([(6, 36), (38, 72), (72, 99)]):
        tile = sheet.crop((left, 1, right, 36))
        for y in range(tile.height):
            for x in range(tile.width):
                if tile.getpixel((x, y))[:3] == (163, 239, 165):
                    tile.putpixel((x, y), (0, 0, 0, 0))
        tile.crop(tile.getbbox()).save(out / f'marsh{j}.png')


action_frames()
