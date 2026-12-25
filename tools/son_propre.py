"""Lire et écrire un son sans l'abîmer : même volume perçu pour tous, un fondu de 8 ms aux bords.
Plus aigu : seulement en lisant un peu plus vite, comme une bande (`monte`). Jamais ralentir ensuite pour garder la durée : ce recollage (atempo) faisait la voix robotique refusée par Glady."""
import subprocess
import numpy as np
FF = __import__('imageio_ffmpeg').get_ffmpeg_exe(); HZ = 44100
def lis(f): return np.frombuffer(subprocess.run([FF, '-loglevel', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', str(HZ), '-'], capture_output=True, check=True).stdout, dtype=np.float32).copy()
def egal(x, vise=.12, crete=.89):
    bloc = np.sqrt(np.array([(x[i:i + 882] ** 2).mean() for i in range(0, len(x) - 881, 882)])); parle = np.flatnonzero(bloc > bloc.max() * .04)
    x = x[max(0, parle[0] * 882 - 1764):min(len(x), (parle[-1] + 1) * 882 + 5292)]; fort = np.sqrt((bloc[bloc > bloc.max() * .1] ** 2).mean())
    x = x * min(vise / fort, crete / np.abs(x).max()); b = np.linspace(0, 1, 353); x[:353] *= b; x[-353:] *= b[::-1]; return x
def ecris(x, f): subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-b:a', '128k', str(f)], input=x.astype(np.float32).tobytes(), check=True)
def monte(x, demi):
    if not demi: return x
    return np.frombuffer(subprocess.run([FF, '-loglevel', 'error', '-f', 'f32le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-af', f'asetrate={round(HZ * 2 ** (demi / 12))},aresample={HZ}:filter_size=128:cutoff=0.97', '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, dtype=np.float32).copy()
