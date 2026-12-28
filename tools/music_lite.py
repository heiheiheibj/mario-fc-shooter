"""Generate the lightweight 48 kbps music set from the original MP3 library."""
from pathlib import Path
import json
import subprocess

import numpy as np

from music import CUTS, RATE, cut, source

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'assets' / 'music-lite'
BITRATE = '48k'


def export(name, key, start, period, intro=None, duration=0):
    """Export one cue using the same loop points as the standard edition."""
    music = cut(key, start + period + .16)
    a = round(start * RATE)
    b = a + round(period * RATE)
    n = round(.045 * RATE)
    mix = np.linspace(0, 1, n)
    music[b-n:b] = music[b-n:b] * (1-mix) + music[a-n:a] * mix
    music[b:] = music[a:a+len(music)-b]
    if intro:
        cue = cut(intro, duration)
        cue[-n:] *= 1-mix
        gap = np.zeros(round(.055 * RATE), dtype='<f4')
        music = np.concatenate([cue, gap, music])
        a += len(cue) + len(gap)
        b += len(cue) + len(gap)
    subprocess.run([
        'ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE),
        '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame',
        '-b:a', BITRATE, '-write_xing', '1', str(DEST / f'{name}.mp3')
    ], input=music.astype('<f4', copy=False).tobytes(), check=True)
    print(name, key, round(a/RATE, 3), round(b/RATE, 3))
    return dict(start=a/RATE, end=b/RATE)


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    for values in CUTS.values():
        source(values[0])
        if len(values) > 3:
            source(values[3])
    loops = {name: export(name, *values) for name, values in CUTS.items()}
    (DEST / 'loops.json').write_text(json.dumps(loops, indent=2) + '\n', encoding='utf8')
    readme = (ROOT / 'assets' / 'music' / 'README.md').read_text(encoding='utf8')
    readme = readme.replace('32 kHz 单声道 80 kbps MP3', '32 kHz 单声道 48 kbps MP3')
    readme += '\n\n本目录由 `tools/music_lite.py` 从原始 `music/` 曲库生成，用于轻量 PWA 发布包。标准版仍使用 `assets/music/`。\n'
    (DEST / 'README.md').write_text(readme, encoding='utf8')


if __name__ == '__main__':
    main()
