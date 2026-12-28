"""Cut the local MP3 collection into self-contained cues for tools/build.py."""
from pathlib import Path
import json
import re
import subprocess
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'assets' / 'music'
RATE = 32000
# Each source is folder number + file number. Loop markers are in seconds,
# measured from repeated sections of the supplied recordings, before any cue.
# Output       source  loop in  period   optional one-shot + trim length
CUTS = {
    '01':      ('0102',  0.80, 86.27),
    '01-boss': ('0103',  0.80, 21.30),
    '02':      ('0201',  7.20, 53.21),
    '03':      ('0305',  0.80, 17.04, '0302', 3.49),
    '04':      ('0401',  2.65, 86.26),
    '05':      ('0503',  1.00, 76.34),
    '06':      ('0606',  5.30, 33.55),
    '06-boss': ('0604',  0.80, 29.82),
    '07':      ('0703',  2.40, 49.52),
    '07-boss': ('0706',  0.80, 34.94),
    '08':      ('0709',  1.70, 21.57, '0801', 5.18),
    '09':      ('0905',  7.20, 43.13),
    '10':      ('1004',  0.48,  2.66),
    '11':      ('1101',  0.80, 51.14),
    '12':      ('0705',  7.00, 44.73),
    '13':      ('1303',  0.80, 14.91),
    '14':      ('1402', 10.20, 25.56),
    '14-boss': ('1403',  0.80, 35.14),
    '15':      ('1101',  0.80, 51.14, '1502', 5.48),
    '16':      ('1613',  0.80, 39.90),
    '17':      ('1718',  0.80, 74.55),
    '17-boss': ('1721',  7.00, 12.78),
    'bonus':   ('0402',  0.80, 12.58),
}


def source(key):
    (path,) = (ROOT / 'music').glob(f'{key[:2]} */{key[2:]}*.mp3')
    return path


def cut(key, seconds):
    # Remove the large DC offsets present in several rips before measuring
    # headroom. Apply one fixed gain per excerpt, leaving dynamics intact.
    result = subprocess.run([
        'ffmpeg', '-nostdin', '-nostats', '-hide_banner', '-t', str(seconds),
        '-i', str(source(key)), '-map', '0:a:0', '-af',
        f'aformat=sample_rates={RATE}:channel_layouts=mono,highpass=f=32,ebur128=peak=true:framelog=verbose',
        '-f', 'f32le', '-'
    ], capture_output=True, check=True)
    info = result.stderr.decode('utf8', 'replace')
    loudness = float(re.findall(r'I:\s+([-\d.]+) LUFS', info)[-1])
    peak = float(re.findall(r'Peak:\s+([-\d.]+) dBFS', info)[-1])
    gain = min(-18 - loudness, -2.5 - peak)
    samples = np.frombuffer(result.stdout, dtype='<f4') * 10 ** (gain / 20)
    if len(samples) < round(seconds * RATE) - RATE // 100:
        raise ValueError(f'{source(key)} too short for {seconds} s')
    fade = round(.005 * RATE)
    samples[:fade] *= np.linspace(0, 1, fade)
    return samples


def export(name, key, start, period, intro=None, duration=0):
    # Crossfade into the repeated passage just before the jump. Keep a short
    # handle past the end so decoder padding never becomes part of the loop.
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
        '-b:a', '80k', '-write_xing', '1', str(DEST / f'{name}.mp3')
    ], input=music.astype('<f4', copy=False).tobytes(), check=True)
    print(name, key, round(a/RATE, 3), round(b/RATE, 3))
    return dict(start=a/RATE, end=b/RATE)


if __name__ == '__main__':
    DEST.mkdir(parents=True, exist_ok=True)
    for values in CUTS.values():
        source(values[0])
        if len(values) > 3:
            source(values[3])
    loops = {name: export(name, *values) for name, values in CUTS.items()}
    (DEST / 'loops.json').write_text(json.dumps(loops, indent=2) + '\n', encoding='utf8')
