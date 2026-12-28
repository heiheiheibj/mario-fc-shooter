"""Build the 48 kbps PWA without touching the standard edition."""
from pathlib import Path
import hashlib
import json
import re
import shutil
from zipfile import ZipFile, ZIP_DEFLATED

from build import STATIC, versioned, worker

ROOT = Path(__file__).resolve().parents[1]
SOURCE_PWA = ROOT / 'pwa'
MUSIC = ROOT / 'assets' / 'music-lite'
PWA = ROOT / 'pwa-lite'
PACKAGE = ROOT / '马里奥大战FC-PWA-轻量版.zip'


def make_game():
    """Reuse the tested game code and replace only the external music table."""
    source = (SOURCE_PWA / 'game.js').read_text(encoding='utf8')
    loops = json.loads((MUSIC / 'loops.json').read_text(encoding='utf8'))
    external = {}
    for key, loop in loops.items():
        clip = MUSIC / f'{key}.mp3'
        external[key] = dict(
            loop,
            url='./' + versioned(f'music/{clip.name}', clip.read_bytes()),
            size=clip.stat().st_size,
        )
    replacement = 'const MUSIC = ' + json.dumps(external, ensure_ascii=False, separators=(',', ':')) + ';\nconst HAN'
    payload = re.sub(r'const MUSIC = .*?;\nconst HAN', replacement, source, count=1, flags=re.S)
    if payload == source:
        raise RuntimeError('could not find MUSIC table in the standard game.js')
    return payload.encode('utf8'), external


def main():
    if not MUSIC.exists():
        raise FileNotFoundError(MUSIC)
    if PWA.exists():
        shutil.rmtree(PWA)
    PWA.mkdir(parents=True)

    for name in ['index.html', *STATIC]:
        target = PWA / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(SOURCE_PWA / name, target)

    game_payload, external = make_game()
    game_url = versioned('game.js', game_payload)
    (PWA / 'game.js').write_bytes(game_payload)

    page = (PWA / 'index.html').read_text(encoding='utf8')
    page, count = re.subn(r'\.\/game\.js\?v=[0-9a-f]+', './' + game_url.split('?', 1)[1].join(['game.js?', '']), page, count=1)
    # The replacement above keeps the exact ./game.js?v=... spelling while
    # avoiding a second source of version strings.
    if count != 1:
        raise RuntimeError('could not update game.js URL in lite index.html')
    (PWA / 'index.html').write_text(page, encoding='utf8')

    music_dir = PWA / 'music'
    music_dir.mkdir()
    for clip in sorted(MUSIC.glob('*.mp3')):
        shutil.copyfile(clip, music_dir / clip.name)

    files = ['index.html', *STATIC, game_url]
    worker(PWA, files, [track['url'] for track in external.values()])

    with ZipFile(PACKAGE, 'w', ZIP_DEFLATED) as package:
        for name in ['index.html', *STATIC, 'game.js', 'sw.js']:
            package.write(PWA / name, name)
        for clip in sorted(music_dir.glob('*.mp3')):
            package.write(clip, f'music/{clip.name}')

    print(f'PWA lite game.js {len(game_payload)} bytes')
    print(f'PWA lite music {sum(p.stat().st_size for p in music_dir.glob("*.mp3"))} bytes')
    print(f'package {PACKAGE.name} {PACKAGE.stat().st_size} bytes')


if __name__ == '__main__':
    main()
