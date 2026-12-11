"""Rebuild the mono foley bank. See SOURCES.md for the CC0 input recordings."""
import json
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy import signal
import soundfile as sf

SOURCE = Path(sys.argv[1])
APP = Path(__file__).resolve().parents[2] / "designer-hero"
RATE = 44100
rng = np.random.default_rng(726)
clips = {}


def time(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def unit(x):
    return x / max(1e-8, max(abs(x)))


def phase(f):
    return np.cumsum(2 * np.pi * f / RATE)


def band(x, lo=40, hi=15000):
    return signal.sosfilt(signal.butter(2, (lo, hi), btype="band", fs=RATE, output="sos"), x)


def rustle(t, lo, hi):
    return unit(band(rng.normal(size=len(t)), lo, hi))


def mix(*layers):
    y = np.zeros(max(round(at * RATE) + len(x) for at, x in layers))
    for at, x in layers:
        i = round(at * RATE)
        y[i:i + len(x)] += x
    return y


def source(file, speed=1):
    x, rate = sf.read(SOURCE / file, always_2d=True)
    x = x.mean(axis=1)
    first, last = np.where(abs(unit(x)) > .062)[0][[0, -1]]
    x = x[max(0, first - 440):last + 3750]
    return unit(signal.resample(x, round(len(x) / speed * RATE / rate)))


def splat(n, speed):
    return source(f"impsplat/impactsplat{n:02}.mp3.flac", speed)


def rubber(n, speed):
    return source(f"toy/squeak toy - squeak{n}.wav", speed)


def punch(root, strength=1):
    t = time(.24)
    p = phase(root * (1 + 3.3 * np.exp(-87*t)))
    body = (np.sin(p) + .36 * np.sin(2.07 * p)) * np.exp(-25*t)
    skin = rustle(t, 180, 1600) * np.exp(-48*t)
    return strength * (1-np.exp(-1700*t)) * (body + skin)


def ping(root, duration, metal=False):
    t = time(duration)
    partials = (1, 1.46, 2.92, 3.88, 5.03, 6.7) if metal else (1, 3.87, 8.22)
    y = sum(np.sin(t*2*np.pi*root*f) * np.exp(-t*(4 + f*.83)/duration)
            / f**.66 for f in partials)
    return (1-np.exp(-1450*t)) * y


def spring(pitch, decay, depth):
    t = time(decay)
    freq = pitch * (1 - depth * np.cos(2*np.pi*t*13) * np.exp(-5*t))
    x = phase(freq * (1 - .25*t))
    return (.8*np.sin(x) + .19*np.sin(x*2) + .1*np.sin(x*3.1)) * np.exp(-4.2*t/decay)


def save(name, y, gain=1, room=.075):
    # A short early reflection and a filtered diffuse tail glue the layers together.
    t = time(.34)
    ir = rustle(t, 160, 6700) * np.exp(-20*t) * (t > .016)
    ir /= np.linalg.norm(ir)
    z = signal.fftconvolve(y, ir)
    z *= room
    z[:len(y)] += y
    z = np.tanh(1.7 * unit(band(z)))
    z *= np.minimum(1, np.arange(len(z))[::-1] / 2500)
    end = np.where(abs(z) > .001)[0][-1] + 880
    clips[name] = unit(z)[:end] * gain * .87


save("tomato", mix((0, punch(83)), (.009, splat(1, 1.24)*1.5),
                   (.045, source("squish_01.mp3", 1.3)*.65), (.21, splat(7, 1.54)*.28)))
save("splat", mix((0, punch(74, .88)), (0, source("squishsplat_impact.mp3", .83)),
                  (.016, splat(3, 1.27)), (.097, splat(1, 1.53)*.5)))
save("pie", mix((0, punch(61, .85)), (.012, splat(3, .92)), (.003, source("squishpop.mp3", .85)),
                (.13, splat(8, 1.37)*.53)))
save("tin", mix((0, ping(572, .45, True)), (.12, ping(583, .3, True)*.72),
                (.201, ping(562, .32, True)*.36)), .68, .18)
save("lens", mix((0, punch(52, 1.2)), (.01, splat(1, .84)), (.026, splat(5, 1.08)),
                 (.17, splat(3, .82)), (.39, splat(7, 1.42)*.65)), 1, .15)
save("duck", mix((0, punch(120, .73)), (.03, rubber(1, .66)*.8), (.012, spring(235,.46,.51)*.54)), .83)
save("quack", mix((0, punch(127, .67)), (.024, rubber(3, .8)*.72)), .8)
save("wipe", rubber(2, .53), .57)
save("rub", rubber(5, .59), .58)
save("poke", mix((0, source("squishpop.mp3", 1.3)), (.045, spring(430,.7,.7)*.53)), .84)
save("boing", mix((0, punch(150,.5)), (.02, spring(281,.55,.72)), (.08, rubber(2, 1.18)*.4)), .84)

# Slide whistle and air rushing past the listener.
t = time(.48)
a = np.sin(np.pi*t/.48)
f = np.interp(t, [0,.08,.19,.33,.48], [320, 835, 1200, 670, 174]) * (1+.024*np.sin(71*t))
save("whizz", (.3*np.sin(phase(f)) + rustle(t, 420, 5400))*a**1.5, .68)
save("rush", (rustle(t, 140, 1800) + rustle(t, 1500, 7300)*.44)*a**2, .9)
save("key", mix((0, ping(261.63, .63)), (0, punch(239,.28)), (.018, ping(524.1,.38)*.17)), .78)
save("click", mix((0, ping(638,.062)),(.035, punch(190,.95)),(.039, ping(890,.04)*.55)), .69)
save("ding", mix((0, ping(1046.5,1.08,True)),(.011, ping(1049,1)*.5)), .63, .23)
# The mechanical shutter, film advance and little motor whine.
t = time(.46)
motor = np.sin(phase(350 + 184*np.sin(np.pi*t/.46))) * .2 + rustle(t, 720, 3400)
save("camera", mix((0, punch(288,.9)), (0, ping(1300,.1,True)*.64), (.058, punch(200)),
                   (.066, ping(819,.08,True)),(.179, motor*.42*np.sin(t*np.pi/.46)),
                   (.612, punch(263,.5))), .85)
# Print head chatter, perforations tearing and a final clunk.
t = time(.75)
teeth = (.5+.5*np.cos(phase(2*np.pi*12 + 10*np.sin(34*t))))**4
paper = rustle(t, 260, 8500)*(.36+teeth)
whine = np.sin(phase(317+np.abs(np.sin(17*t))*199))*teeth
save("print", mix((0, (.5*whine+paper)*np.minimum(1, t*35)), (.754, punch(153,.63)),
                 (.755, splat(8,1.75)*.6)), .62)

# Upright bass, brushed snare, muted kick and a bright mallet. Transpose at runtime.
t = time(.67)
p = phase(130.81+4*np.exp(-56*t))
save("bass", np.exp(-7*t)*(np.sin(p) + .38*np.sin(2*p) + .34*np.sin(3*p) + .09*np.sin(5.1*p)), .9)
save("kick", punch(57), .92)
t = time(.265)
save("snare", mix((0,punch(193,.41)),(0, rustle(t, 900, 9200)*np.exp(-22*t)),
                  (.015,rustle(t, 740, 6700)*np.exp(-29*t)*.46)), .87)
save("hat", rustle(t, 5600, 14300)*np.exp(-44*t), .75)
save("roll", mix(*[(i*.055, clips["snare"]*(.32+.065*i)) for i in range(13)],
                 (.717, punch(74)), (.718, ping(290,.38,True)*.62)), .77)
# The sprite uses guard intervals so resampling never catches a neighbouring clip.
parts = [time(.06)*0]
index = {}
for name, x in clips.items():
    index[name] = [round(sum(map(len,parts))/RATE, 6), round(len(x)/RATE, 6)]
    parts.extend([x, time(.086)*0])
(APP/"src/hero/foley.json").write_text(json.dumps(index, indent=2)+"\n")
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(RATE),"-ac","1","-i","pipe:0",
                "-codec:a","libmp3lame","-q:a","2", str(APP/"public/foley.mp3")],
               input=np.concatenate(parts).astype("<f").tobytes(),check=True)
