"""Cut a 5:4 reel from a browser recording without stretching the page or the sound."""
from bisect import bisect_right
from pathlib import Path
import json
import os
import subprocess
import sys
import tempfile

root, output = map(Path,sys.argv[1:3])
take = json.loads((root/'timeline.json').read_text())
c = take['chapters']
frames = take['frames']
times = [f['t'] for f in frames]
w,h = take['width'], take['height']
assert w*4 == h*5
fps = 30
edits = []
def cut(start, end):
    assert end > start
    edits.append((start,round((end-start)*fps)))
def beat(name, lead, hold):
    cut(c[name]-lead,c[name]+hold)

# Give each physical punchline breathing room, jump past pointer travel.
cut(max(times[0]+.1,c['gull']-1.6),c['gull']+2.9)
beat('rain',.38,1.96)
cut(c['zap']-.33,c['sun']+1.55)
beat('.face',.21,1.34)
cut(c['letters']-.12,c['letters-end']+.29)
beat('.prop:nth-child(1)',.22,1.72)
beat('.prop:nth-child(2)',.22,2.1)
cut(c['.prop:nth-child(3)']-.27,c['splat']+.57)
cut(c['scrub']-.12,c['clean']+.18)
beat('.earnings',.1,1.27)
beat('.pill:nth-child(1)',.14,3.27)
beat('.pill:nth-child(2)',.14,2.45)
beat('.pill:nth-child(3)',.12,1.03)
beat("[aria-label='Next photo']",.08,1.24)
beat('.logo',.16,3.84)
beat('.sticker',.19,.95)
cut(c['.offer .action']-.12,c['outro']-.24)
cut(c['outro'],min(c['outro']+1.15,times[-1]))

# These are cuts between camera sizes. Use the same photographic frames
# and audio clock as the wide shots, including through the X-ray reveal.
closeups = [
    ('gull',1.14,2.95,1.36,.74),
    ('rain',1.04,2,1.38,.8),
    ('zap',1.12,1.81,1.60,.91),
    ('zap',2.08,2.86,1.37,.93),
    ('zap',3.58,4.32,1.60,.86),
    ('.face',.02,1.6,1.30,.71),
    ('.prop:nth-child(1)',.51,2,1.29,.74),
    ('.prop:nth-child(2)',.53,2.22,1.28,.72),
    ('.prop:nth-child(3)',.53,2.18,1.3,.73),
    ('splat',-1.47,-.53,1.45,.76),
    ('.earnings',0,1.35,1.62,.50),
    ('.pill:nth-child(1)',.32,3.37,1.42,.5),
    ('.pill:nth-child(2)',.3,2.55,1.45,.5),
    ('.pill:nth-child(3)',.34,1.15,1.37,.5),
    ("[aria-label='Next photo']",0,1.4,1.37,.5),
    ('.offer .action',.27,3.8,1.52,.5)
]
def run(*args):
    subprocess.run(args,check=True)
with tempfile.TemporaryDirectory(dir=root) as temp:
    tmp = Path(temp)
    count = 0
    zoom, align = '1','.5'
    segments = []
    audio = []
    voices = []
    for i,(start,n) in enumerate(edits):
        print(f'{count/fps:6.2f}s: {start-take["t0"]:6.2f} + {n/fps:.2f}', flush=True)
        for label,a,b,level,offset in closeups:
            first = count+max(0,round((c[label]+a-start)*fps))
            last = count+min(n,round((c[label]+b-start)*fps))-1
            if last >= first:
                test = f'between(in,{first},{last})'
                zoom = f'if({test},{level},{zoom})'
                align = f'if({test},{offset},{align})'
        for j in range(n):
            pos = max(0,bisect_right(times,start+j/fps)-1)
            os.link(root/'frames'/frames[pos]['file'],tmp/f'{count+j:05}.jpg')
        # A short ramp either side of every cut avoids clicks at a hard edit.
        delay = round((count/fps + max(0,take['audioStart']-start))*1000)
        t = max(0,start-take['audioStart'])
        dur = n/fps - max(0,take['audioStart']-start)
        audio.append(f'[1:a]atrim=start={t}:duration={dur},asetpts=PTS-STARTPTS,afade=in:d=0.012,afade=out:st={dur-.045}:d=0.042,adelay={delay}:all=1[a{i}]')
        segments.append(f'[a{i}]')
        for line in take['speech']:
            if 'text' not in line or not start<=line['t']<start+n/fps: continue
            if start+n/fps-line['t'] < .68: continue
            voices.append((count/fps+line['t']-start,line))
        count += n
    inputs = ['-framerate',str(fps),'-i',str(tmp/'%05d.jpg'),'-i',str(root/'sfx.webm')]
    for k,(time,line) in enumerate(voices,2):
        voice = str(tmp/f'line{k}.aiff')
        night = line['pitch'] < .8
        run('say','-v','Daniel','-r','157' if night else '185','-o',voice,line['text'])
        inputs += ['-i',voice]
        audio.append(f'[{k}:a]aresample=48000,volume=1.12,adelay={round(time*1000)}:all=1[v{k}]')
        segments.append(f'[v{k}]')
    audio.append(f'{"".join(segments)}amix=inputs={len(segments)}:normalize=0:duration=longest,alimiter=limit=0.93,apad,atrim=0:{count/fps}[a]')
    video = f"zoompan=z='{zoom}':x='(iw-iw/zoom)*.5':y='(ih-ih/zoom)*({align})':d=1:s={w}x{h}:fps={fps},setsar=1,format=yuv420p"
    run('ffmpeg','-hide_banner','-loglevel','error','-y','-threads','3',*inputs,
        '-filter_complex',';'.join(audio),'-map','0:v','-map','[a]','-vf',video,
        '-c:v','libx264','-threads','5','-preset','veryfast','-crf','16','-movflags','+faststart',
        '-metadata','title=design0r® — World’s Okayest Designer','-c:a','aac','-b:a','224k',str(output))
    print('Duration',count/fps)
