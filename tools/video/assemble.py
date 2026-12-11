import json, statistics, subprocess, sys, os
from PIL import Image
out = sys.argv[1]; dst = sys.argv[2]
t = json.load(open(f'{out}/timeline.json')); fr = t['frames']
# start on the first painted frame (skip the blank page load)
T0 = next(f['t'] for f in fr if statistics.mean(Image.open(f"{out}/frames/{f['file']}").convert('L').resize((32, 24)).getdata()) < 250) - 0.1
fr = [f for f in fr if f['t'] >= T0 - 0.2]
with open(f'{out}/list.txt', 'w') as L:
    for a, b in zip(fr, fr[1:] + [None]):
        d = (b['t'] - a['t']) if b else 0.8
        L.write(f"file 'frames/{a['file']}'\nduration {max(d, 0.001):.4f}\n")
    L.write(f"file 'frames/{fr[-1]['file']}'\n")
total = fr[-1]['t'] - T0 + 0.8
# his lines, via macOS speech
inputs = ['-f', 'concat', '-safe', '0', '-i', f'{out}/list.txt', '-i', f'{out}/sfx.webm']
filt = [f"[1:a]adelay={int((t['audioStart'] - T0) * 1000)}:all=1[s0]"]
mix = ['[s0]']
k = 2
for s in t['speech']:
    if 'text' not in s: continue
    dark = 'me time' in s['text'] or 'laptop' in s['text'] or 'pixel' in s['text']
    f = f"{out}/say{k}.aiff"
    subprocess.run(['say', '-v', 'Daniel', '-r', '128' if dark else '158', '-o', f, s['text']], check=True)
    inputs += ['-i', f]
    filt.append(f"[{k}:a]aresample=48000,volume={0.7 if dark else 1.0},adelay={int((s['t'] - T0) * 1000)}:all=1[v{k}]")
    mix.append(f'[v{k}]'); k += 1
filt.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=longest,alimiter=limit=0.95,atrim=0:{total:.2f}[a]")
cmd = ['ffmpeg', '-y', '-v', 'error', *inputs, '-filter_complex', ';'.join(filt), '-map', '0:v', '-map', '[a]',
       '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
       '-c:a', 'aac', '-b:a', '192k', '-t', f'{total:.2f}', '-movflags', '+faststart', dst]
subprocess.run(cmd, check=True)
print('ok', round(total, 2))
