"""Build the chapter contact sheet from the offline replay with no network."""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

preview = Path(__file__).resolve().parents[1] / 'preview'
sheet = Image.new('RGB', (1616, 1180), '#080e23')
pen = ImageDraw.Draw(sheet)
font = ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc', 21)
small = ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc', 16)
frames = [455, 237, 195, 63, 185, 255, 117, 240, 137, 127, 42, 135, 155, 660, 208, 80]

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width': 586, 'height': 330}, offline=True)
    for i, tick in enumerate(frames):
        count = 2 if i in (5, 6, 8, 10, 12, 14, 15) else 1
        page.goto(f'{preview.joinpath("replay.html").as_uri()}?{count},{i},{tick},chapter')
        page.wait_for_function("document.title.includes(' / ')", timeout=5000)
        assert page.title().startswith('马里奥大战FC · play'), page.title()
        title, mode, x, y = page.evaluate('[LEVELS[game.stage][0], MODES[game.mode][0], playX, playY]')
        im = Image.open(BytesIO(page.screenshot()))
        if i in (4, 5, 8):
            page.set_viewport_size({'width': 1280, 'height': 720})
            page.evaluate('relayout();render()')
            page.screenshot(path=str(preview / (['street', 'belt', 'duel'][[4, 5, 8].index(i)] + '.png')))
            page.set_viewport_size({'width': 586, 'height': 330})
        if i:
            im = im.crop((x, y, x + 384, y + 240))
        else:
            im = im.crop((142, 48, 444, 319))
            im.thumbnail((384, 240), Image.Resampling.NEAREST)
        left, top = 16 + 400 * (i % 4), 14 + 290 * (i // 4)
        color = '#ffcf49' if i in [4, 5, 8] else '#78e9ff'
        pen.rectangle((left, top, left + 383, top + 36), fill='#192749')
        pen.text((left + 9, top + 2), f'{i+1:02d}', fill=color, font=font)
        pen.text((left + 52, top + 2), title, fill='#fffde9', font=font)
        pen.text((left + 372, top + 18), mode, anchor='rm', fill=color, font=small)
        sheet.paste(im, (left + (384 - im.width) // 2, top + 37))
    browser.close()

sheet.save(preview / 'gallery.png', optimize=True)
