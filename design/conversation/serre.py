"""Un film trop lourd (l'eau du caneton bouge sans cesse), resserré sans qu'on le voie : python serre.py <look>-<film>   (mêmes images clés : la page saute d'un morceau à l'autre)
L'original est gardé à côté, en .grand.mp4 (hors git)."""
import re, subprocess, sys
from pathlib import Path
F = __import__('imageio_ffmpeg').get_ffmpeg_exe(); f = Path(__file__).parent / 'film' / f'{sys.argv[1]}.mp4'; g = f.with_suffix('.grand.mp4'); t = f.with_suffix('.neuf.mp4')
if not g.exists(): f.replace(g)
subprocess.run([F, '-y', '-loglevel', 'error', '-i', str(g), '-c:v', 'libx264', '-preset', 'slow', '-threads', '4', '-crf', '34', '-force_key_frames', 'source', '-x264-params', 'aq-mode=3:aq-strength=0.8:keyint=600:scenecut=0:ipratio=1.0:mbtree=0', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', str(t)], check=True); t.replace(f)
cles = lambda x: re.findall(r'pts_time:([\d.]+)', subprocess.run([F, '-skip_frame', 'nokey', '-i', str(x), '-vf', 'showinfo', '-fps_mode', 'passthrough', '-f', 'null', '-'], capture_output=True, text=True).stderr)
assert (a := cles(g)) == (b := cles(f)), (a, b); print(f.name, g.stat().st_size // 1024, '->', f.stat().st_size // 1024, 'Ko,', len(b), 'images clés')
