"""La voix du bébé : les vraies voix des leçons, montées en hauteur sans changer un mot ni la durée. python voix.py → voix/<langue>-<n>-<adulte|petit|mini>.mp3
petit : +4 demi-tons, mini : +7. Le timbre monte avec la note, comme une plus petite gorge."""
import json, subprocess, sys
from pathlib import Path
FF = __import__('imageio_ffmpeg').get_ffmpeg_exe(); ICI = Path(__file__).parent; R = ICI.parents[1]; S = ICI / 'voix'; S.mkdir(exist_ok=True)
P = json.loads((ICI / 'phrases.json').read_text(encoding='utf8'))
for langue, d in P.items():
    for n, x in d['dit'].items():
        for nom, dt, debit in [('adulte', 0, 1), ('petit', 4, .96), ('mini', 7, .93)]:
            k = 2 ** (dt / 12); f = f'aresample=44100,asetrate={round(44100 * k)},aresample=44100,atempo={debit / k:.4f},highpass=f={round(90 * k)},loudnorm=I=-17:TP=-1.5:LRA=11'
            subprocess.run([FF, '-y', '-loglevel', 'error', '-i', str(R / 'public' / x['url']), '-af', f, '-ar', '44100', '-ac', '1', '-b:a', '80k', str(S / f'{langue}-{n}-{nom}.mp3')], check=True)
print(len(list(S.glob('*.mp3'))), 'voix')
