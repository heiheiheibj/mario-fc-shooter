"""Import optional single-frame, transparent PNGs supplied in assets/guests.

Render to exactly the slot's original canvas so drawings never change hitboxes.
Do not modify the source images or the bundled fallback art.
"""
import base64
import io
from pathlib import Path

base = Path(__file__).resolve().parents[1]
guest_slots = {'大金刚': 'bear', '炸弹人': 'fuse', '洛克人': 'sentry',
               '大力水手': 'sailor', '笑狗': 'pup', '卡比': 'vacuum'}


def include_guests(data):
    names = {}
    for name, slot in guest_slots.items():
        src = base / 'assets' / 'guests' / (name + '.png')
        if not src.is_file():
            continue
        from PIL import Image, ImageOps
        with Image.open(src) as raw:
            img = raw.convert('RGBA')
        if not img.getbbox() or img.getchannel('A').getextrema()[0] == 255:
            print('Skipped guest without transparency:', src.name)
            continue
        with Image.open(base / 'art' / (slot + '.png')) as fallback:
            size = fallback.size
        cell = Image.new('RGBA', size)
        art = ImageOps.contain(img.crop(img.getbbox()), size, Image.Resampling.NEAREST)
        cell.alpha_composite(art, ((cell.width-art.width)//2, cell.height-art.height))
        buf = io.BytesIO()
        cell.save(buf, format='PNG', optimize=True)
        data[slot] = base64.b64encode(buf.getvalue()).decode('ascii')
        names[slot] = name
    return names
