"""Build the single-file edition and the static PWA from the same sources."""
import base64
import hashlib
import io
import json
from pathlib import Path
import shutil
from zipfile import ZipFile, ZIP_DEFLATED
from guests import include_guests

ROOT = Path(__file__).resolve().parents[1]
MUSIC = ROOT / 'assets' / 'music'
PWA = ROOT / 'pwa'
SCRIPTS = ('chars', 'game', 'arcade', 'ground', 'flightwing', 'maze', 'fights',
           'mix', 'voices', 'music', 'sound', 'render', 'scenes', 'fightart',
           'mixart', 'interface', 'pwa', 'main')
STATIC = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
          'icons/maskable-512.png', 'icons/apple-touch-icon.png']


def read(name):
    return (ROOT / 'src' / name).read_text(encoding='utf-8-sig')


def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def compact_sprite(data):
    """Keep an indexed PNG only when every pixel survives and it is smaller."""
    try:
        from PIL import Image
    except ImportError:
        return data
    original = base64.b64decode(data)
    image = Image.open(io.BytesIO(original)).convert('RGBA')
    colors = image.getcolors(256)
    if colors is None:
        return data
    palette = [c for _, c in sorted(colors, reverse=True)]
    lookup = {c: i for i, c in enumerate(palette)}
    indexed = Image.new('P', image.size)
    indexed.putpalette([v for c in palette for v in c[:3]])
    indexed.info['transparency'] = bytes(c[3] for c in palette).rstrip(b'\xff')
    pixels = image.get_flattened_data() if hasattr(image, 'get_flattened_data') else image.getdata()
    indexed.putdata([lookup[c] for c in pixels])
    out = io.BytesIO()
    indexed.save(out, format='PNG', optimize=True)
    if len(out.getvalue()) >= len(original):
        return data
    out.seek(0)
    if Image.open(out).convert('RGBA').tobytes() != image.tobytes():
        return data
    return base64.b64encode(out.getvalue()).decode('ascii')


def versioned(name, payload):
    return name + '?v=' + hashlib.sha256(payload).hexdigest()[:16]


def worker(folder, files, music=()):
    code = (read('worker.js').replace('PRECACHE_FILES', json.dumps(files))
            .replace('TRACK_URLS', json.dumps(music)))
    digest = hashlib.sha256(code.encode())
    for name in files:
        digest.update((folder / name.split('?')[0]).read_bytes())
    (folder / 'sw.js').write_bytes(code.replace('BUILD_ID', digest.hexdigest()[:16]).encode())


def build():
    art = {f.stem: encode(f) for f in sorted((ROOT / 'art').glob('*.png'))}
    guests = include_guests(art)
    template = (read('template.html').replace('ICON_BASE64', art['pilot0'])
                .replace('GUEST_NAMES', json.dumps(guests, ensure_ascii=False))
                .replace('JS_SOURCE', '\n'.join(read(f+'.js') for f in SCRIPTS)))
    files = ['index.html', *STATIC]
    for name in STATIC:
        (PWA / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / name, PWA / name)
    (PWA / 'music').mkdir(exist_ok=True)
    tracks = json.loads((MUSIC / 'loops.json').read_text(encoding='utf8'))
    inline, external = {}, {}
    for key, loop in tracks.items():
        clip = MUSIC / (key+'.mp3')
        url = 'music/'+clip.name
        inline[key] = dict(loop, data=encode(clip))
        external[key] = dict(loop, url='./'+versioned(url, clip.read_bytes()), size=clip.stat().st_size)
        shutil.copyfile(clip, PWA / url)
        files.append(url)

    # A file:// page or the plain HTTP QR link must not request any siblings.
    links = [s for s in template.splitlines() if s.startswith(('<link rel="manifest"', '<link rel="apple-touch-icon"'))]
    single = template.replace('\n'.join(links), '<script>if(location.protocol.startsWith("http")&&isSecureContext)'
                              'document.head.insertAdjacentHTML("beforeend",'+json.dumps(''.join(links))+')</script>')
    single = single.replace('ASSET_FILES', json.dumps(art))
    (ROOT / 'index.html').write_bytes(single.replace('MUSIC_FILES', json.dumps(inline)).encode())
    worker(ROOT, ['index.html', *STATIC])
    # The small HTML paints first. A content-versioned script lets the worker
    # reuse the initial HTTP response instead of downloading the game again.
    head, script = template.split('<script>\nconst FILES = ', 1)
    script, tail = script.split('</script>', 1)
    sprites = {key: compact_sprite(value) for key, value in art.items()}
    game = ('const FILES = '+script).replace('ASSET_FILES', json.dumps(sprites))
    payload = game.replace('MUSIC_FILES', json.dumps(external)).encode()
    url = versioned('game.js', payload)
    (PWA / 'game.js').write_bytes(payload)
    page = head.replace('</head>', f'<script defer src="./{url}"></script>\n</head>') + tail
    (PWA / 'index.html').write_bytes(page.encode())
    print('PWA game.js', len(payload), 'bytes')
    worker(PWA, ['index.html', *STATIC, url], [track['url'] for track in external.values()])
    files.append('game.js')
    with ZipFile(ROOT / '马里奥大战FC-PWA.zip', 'w', ZIP_DEFLATED) as package:
        for name in [*files, 'sw.js']:
            package.write(PWA / name, name)
    for folder in (ROOT, PWA):
        print(folder.name, (folder / 'index.html').stat().st_size, 'bytes', len(art), 'images', len(tracks), 'tracks')


if __name__ == '__main__':
    build()
