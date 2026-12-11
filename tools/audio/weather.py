"""Render one loop of synthetic close-miked rain and a distant roll of thunder."""
from pathlib import Path
import numpy as np
from scipy import signal
import subprocess

out = Path(__file__).resolve().parents[2] / "designer-hero/public"
r = 32000
rng = np.random.default_rng(4137)
def noise(t,lo,hi):
    y = signal.sosfilt(signal.butter(2,(lo,hi),btype='band',fs=r,output="sos"),rng.normal(size=t.shape))
    return y / np.std(y)
def write(name, stereo, level):
    data = np.array(stereo).T
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(r),'-ac','2','-i','pipe:0',
                    '-codec:a','libmp3lame','-b:a','112k',str(out/(name+'.mp3'))],
                   input=(data*level/np.max(abs(data))).astype('<f').tobytes(),check=True)

def rain():
    t = np.arange(r*9)/r
    y = (noise(t,230,1100)*.39 + noise(t,850,5900)*.33 + noise(t,3800,12500)*.16)
    y *= (.9+.065*np.sin(1.7*t)+.06*np.cos(4.4*t))
    x = np.arange(int(.068*r))/r
    for _ in range(1700):
        pos = rng.integers(len(t)-len(x))
        hz = rng.uniform(460,3800)
        # Each drop is a noisy contact followed by a resonant rising bubble.
        f = hz*(.65 + .84*(1-np.exp(-66*x)))
        drop = np.sin(np.cumsum(2*np.pi*f/r))*np.exp(-x*105)
        y[pos:pos+len(x)] += (drop + rng.normal(size=x.shape)*np.exp(-x*291))*rng.uniform(.4,2.4)
    return y
def thunder():
    t = np.arange(int(4.2*r))/r
    env = np.interp(t,[0,.02,.08,.19,.28,.35,.52,.9,1,1.3,1.8,2.4,2.81,3.8,4.2],
                    [0,1,.4,.7,.5,1,.35,.1,.39,.2,.26,.07,.155,.03,0])
    y = noise(t,36,137)*env + noise(t,150,392)*env**1.5*.55
    return np.tanh(.78*(y+noise(t,350,4900)*np.exp(-t*14)*.66))
write("rain",[rain(),rain()],.9)
roll = thunder()
write("thunder",[roll,roll*.58+.42*thunder()],.81)
