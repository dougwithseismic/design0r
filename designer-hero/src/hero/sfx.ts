import bank from "./foley.json";
import type { Prop } from "./content";

type Sample = keyof typeof bank;
type Sound = Prop | "gullhit" | "squawk" | "poke" | "hire" | "resume" | "photos" | "switch" | "print" | "roll" | "lens" | "clean";
type Bus = { c: AudioContext; out: GainNode; voices: Set<AudioScheduledSourceNode> };

// Download once without starting an audio device. Unlock playback on a gesture.
const bytes = fetch("/foley.mp3").then(response => response.arrayBuffer()).catch(() => null);
let pending: Promise<AudioBuffer | null> | null = null;
let buffer: AudioBuffer | null = null;
let context: AudioContext | undefined;
let master: DynamicsCompressorNode | undefined;
let active: Bus | undefined;

function audio() {
  if (!window.AudioContext) return;
  if (!context) {
    const c = new AudioContext({ latencyHint: "interactive" });
    context = c;
    master = c.createDynamicsCompressor();
    master.threshold.value = -13;
    master.knee.value = 8;
    master.ratio.value = 5;
    master.attack.value = .004;
    master.release.value = .12;
    master.connect(c.destination);
    pending = bytes.then(data => data && c.decodeAudioData(data))
      .then(decoded => buffer = decoded)
      .catch(() => null);
  }
  if (context.state === "suspended") void context.resume();
  if (!active) {
    const out = context.createGain();
    out.gain.value = .78;
    out.connect(master!);
    active = { c: context, out, voices: new Set() };
  }
  return active;
}

function schedule(bus: Bus, source: AudioScheduledSourceNode) {
  bus.voices.add(source);
  source.onended = () => bus.voices.delete(source);
}

/** Cancel future notes too, so rapidly skipping tracks never piles up muted oscillators. */
export function silence() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if (!active) return;
  const { c, out, voices } = active;
  active = undefined;
  out.gain.setTargetAtTime(0, c.currentTime, .004);
  for (const voice of voices) voice.stop(c.currentTime + .025);
  window.setTimeout(() => out.disconnect(), 65);
}

function sample(bus: Bus, key: Sample, at = 0, level = 1, rate = 1, pan = 0, endPan = pan) {
  const { c, out } = bus;
  const start = c.currentTime + at;
  function play(clip: AudioBuffer | null) {
    if (!clip || bus !== active || start < c.currentTime - .22) return;
    const source = c.createBufferSource();
    source.buffer = clip;
    source.playbackRate.value = rate;
    const vol = c.createGain();
    vol.gain.value = level;
    const pos = c.createStereoPanner();
    const [offset, duration] = bank[key];
    pos.pan.setValueAtTime(pan, start);
    pos.pan.linearRampToValueAtTime(endPan, start + Math.min(.5, duration / rate));
    source.connect(vol).connect(pos).connect(out);
    schedule(bus, source);
    source.start(Math.max(start,c.currentTime), offset, duration);
  }
  if (buffer) play(buffer);
  else void pending?.then(play);
}

/** A voiced reed, filtered noise and a fluttering diaphragm for the cover letter. */
function toot(bus: Bus, at: number, hz: number, endHz: number, length: number, gain: number) {
  const { c, out } = bus;
  const t = c.currentTime + at;
  const end = t + length;
  const reed = c.createOscillator();
  reed.type = "sawtooth";
  reed.frequency.setValueAtTime(hz, t);
  reed.frequency.exponentialRampToValueAtTime(endHz, end);
  const lip = c.createOscillator();
  lip.type = "square";
  lip.frequency.setValueAtTime(27, t);
  lip.frequency.linearRampToValueAtTime(17, end);
  const depth = c.createGain();
  depth.gain.value = .38;
  const valve = c.createGain();
  valve.gain.value = .62;
  lip.connect(depth).connect(valve.gain);
  const noise = c.createBufferSource();
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i=0; i<data.length; i++) data[i] = Math.random() - .5;
  noise.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.frequency.setValueAtTime(450 + 2.4 * hz, t);
  filter.frequency.exponentialRampToValueAtTime(300 + 2 * endHz, end);
  filter.Q.value = 6;
  const env = c.createGain();
  env.gain.setValueAtTime(.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t+.014);
  env.gain.setValueAtTime(gain, end-.065);
  env.gain.exponentialRampToValueAtTime(.0001, end);
  reed.connect(filter);
  noise.connect(filter);
  filter.connect(valve).connect(env).connect(out);
  for (const node of [reed, lip, noise]) {
    schedule(bus, node);
    node.start(t);
    node.stop(end+.02);
  }
}

const tune = (steps: number) => 2 ** (steps/12);
const vary = (amount=.06) => 1 + (Math.random()*2 - 1)*amount;

export function whistle(pan: number, returning = false) {
  const bus = audio();
  if (!bus) return;
  sample(bus, "rush", 0, returning ? 1.16 : .57, returning ? 1.28 : .95, pan, 0);
  sample(bus, "whizz", .01, returning ? .78 : .53, returning ? 1.26 : vary(.04), pan, 0);
}

export function playKey(index: number) {
  const bus = audio();
  if (bus) sample(bus, "key", 0, .74, tune([0,2,4,5,7,9,11,12][index]), (index - 3.5)*.16);
}

export function scrub(pan: number, forward: boolean) {
  const bus = audio();
  if (bus) sample(bus, forward ? "wipe" : "rub", 0, .48, 1.48*vary(.14), pan);
}

export function playGag(gag: Sound, alternate = false) {
  const bus = audio();
  if (!bus) return;
  switch (gag) {
    case "resume":
      sample(bus,"print",0,.66,1.52);
      toot(bus,.32,103,54,.85,.66);
      toot(bus,1.22,74,60,.16,.44);
      break;
    case "photos":
      sample(bus,"camera",0,1.2,vary(.025));
      break;
    case "squawk":
      // A call with a sliding fundamental and a noisy, nasal second harmonic.
      for (const [offset, length] of [[0,.22],[.24,.15]]) {
        const {c, out} = bus;
        const t = c.currentTime + offset;
        const bird = c.createOscillator();
        bird.type = "triangle";
        bird.frequency.setValueAtTime(930,t);
        bird.frequency.exponentialRampToValueAtTime(1520,t+.041);
        bird.frequency.exponentialRampToValueAtTime(670,t+length);
        const env = c.createGain();
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(.085,t+.05);
        env.gain.exponentialRampToValueAtTime(.0001,t+length);
        bird.connect(env).connect(out);
        schedule(bus,bird);
        bird.start(t);
        bird.stop(t+length);
        sample(bus,"rub",offset,.17,2.4);
      }
      break;
    case "gullhit":
      sample(bus,"splat",0,.92,1.35);
      sample(bus,"key",.105,.45,1.68);
      break;
    case "tomato":
      sample(bus, alternate ? "splat" : "tomato", 0, 1.15, vary(.09));
      break;
    case "pie":
      sample(bus,"pie",0,1.2,vary());
      sample(bus,"tin",.215,.53,vary(),-.18,-.56);
      break;
    case "duck":
      sample(bus, alternate ? "quack" : "duck",0,.79,vary(.1));
      break;
    case "poke":
      sample(bus, alternate ? "boing" : "poke",0,.86,vary(.15));
      break;
    case "hire":
      [0,4,7,12,16].forEach((note,i) => sample(bus,"key",i*.078,.8,tune(note),i*.13-.25));
      sample(bus,"ding",.34,.66);
      break;
    case "lens":
      sample(bus, "lens", 0, 1.2);
      sample(bus, "tin", .49, .63, .85, .45, .68);
      break;
    case "switch": sample(bus,"click",0,.77,vary()); break;
    case "clean": sample(bus,"ding",0,.58,1.3); break;
    case "roll": sample(bus,"roll",0,.8); break;
    case "print": sample(bus,"print",0,.85); break;
  }
}
export function say(text: string, dark = false) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices().filter(v => v.lang.startsWith("en") && v.localService);
  const voice = voices.find(v => /Daniel|Fred|Alex/.test(v.name)) ?? voices[0];
  u.lang = "en-US";
  if (voice) u.voice = voice;
  u.pitch = dark ? .7 : .85;
  u.rate = dark ? .82 : .95;
  u.volume = dark ? .56 : .82;
  synth.speak(u);
}

export const tracks = [
  { title: "Figma_final_FINAL_2", lead: [0,2,4,5,7,4,2,-1], bass: [0,0,5,7], swing: .024 },
  { title: "Make the Logo Bigger", lead: [7,7,12,14,15,12,10,7], bass: [-5,-2,0,-2], swing: .008 },
  { title: "Exposure (Unpaid Mix)", lead: [0,7,12,16,14,11,9,5], bass: [-3,2,0,-5], swing: .061 },
];
export const trackSeconds = 9.6;

export function playTrack(index: number) {
  const bus = audio();
  if (!bus) return;
  const { lead, bass, swing } = tracks[index];
  // Six bars, a swung offbeat, and a different soloist on each record.
  for (let i=0; i<24; i++) {
    const t = i * trackSeconds / 24;
    const off = t + .2 + swing;
    const root = bass[Math.floor(i/2)%4];
    const note = lead[i%8] + (i >= 16 && i < 20 ? 5 : 0);
    sample(bus,i%2 ? "snare" : "kick",t,.87);
    sample(bus,"hat",off,.35,vary(),.33);
    if (i%2 === 0 || index === 1) sample(bus,"bass",t,.67,tune(root-9));
    if (i%4 === 3 && i < 23) sample(bus,"kick",off,.47);
    if (i === 23) {
      sample(bus,"ding", t, .45, .75);
      toot(bus,t,235,66,.39,.45);
    } else if (index === 0 && (i<4 || i%4===0)) {
      toot(bus,t,196*tune(note),i===3 ? 89 : 187*tune(note),i===3 ? .37 : .16,.37);
    } else if (index === 1 && i%4===2) {
      sample(bus,"duck",t,.5,tune((note-9)*.46));
    } else {
      sample(bus,"key",t,.72,tune(note),-.25);
    }
    if (i%2 === 0 || index === 2) sample(bus,"key",off,.37,tune(root+12),.34);
  }
}


// A separate bed survives a new throw or punchline. Two offset passes keep
// the shower continuous across a compressed file's loop boundary.
let weatherAssets: Promise<Array<AudioBuffer | null>> | undefined;
export function rainBed() {
  const bus = audio();
  if (!bus) return;
  const { c } = bus;
  const send = c.createGain();
  send.gain.value = 0;
  send.connect(master!);
  weatherAssets ??= Promise.all(["rain", "thunder"].map(name =>
    fetch("/"+name+".mp3").then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).catch(() => null)));
  let done = false;
  const playing: AudioBufferSourceNode[] = [];
  function play(clip: AudioBuffer, gain: number, when: number) {
    const source = c.createBufferSource();
    source.buffer = clip;
    const volume = c.createGain();
    volume.gain.value = gain;
    source.connect(volume).connect(send);
    source.loop = true;
    source.loopStart = .1;
    source.loopEnd = 8.9;
    source.start(when);
    playing.push(source);
  }
  weatherAssets.then(([rain]) => {
    if (done || !rain) return;
    const now = c.currentTime;
    send.gain.linearRampToValueAtTime(1,now+.44);
    play(rain,.39,now);
    play(rain,.21,now+2.7);
  });
  return () => {
    done = true;
    send.gain.cancelScheduledValues(c.currentTime);
    send.gain.setTargetAtTime(0,c.currentTime,.018);
    for (const source of playing) source.stop(c.currentTime+.12);
    window.setTimeout(() => send.disconnect(),180);
  };
}

export function strike(index: number) {
  const bus = audio();
  if (!bus) return;
  const {c, out} = bus;
  if (index === 0 || index === 3) {
    weatherAssets?.then(([,thunder]) => {
      if (!thunder || active !== bus) return;
      const source = c.createBufferSource();
      const vol = c.createGain();
      vol.gain.value = index ? .4 : .69;
      source.buffer = thunder;
      source.playbackRate.value = index ? 1.53 : 1;
      source.connect(vol).connect(out);
      schedule(bus,source);
      source.start(c.currentTime+.11);
    });
  }
  // An irregular pulse train through a sweeping filter, with foley accents on each pose.
  const source = c.createBufferSource();
  const length = index === 3 ? .86 : .435;
  const noise = c.createBuffer(1,Math.floor(c.sampleRate*length),c.sampleRate);
  const x = noise.getChannelData(0);
  const freq = [103, 65, 158, 87, 136, 49][index];
  // A second pitched, hard-edged buzz stays audible over the thunder.
  const tone = c.createOscillator();
  const level = c.createGain();
  const now = c.currentTime;
  tone.type = "sawtooth";
  tone.frequency.setValueAtTime(2.4*freq,now);
  tone.frequency.linearRampToValueAtTime(1.62*freq,now+.08);
  tone.frequency.exponentialRampToValueAtTime(freq*.83,now+length);
  level.gain.setValueAtTime(0,now);
  level.gain.linearRampToValueAtTime(.23,now+.027);
  for (let t=.04;t<length-.07;t+=.037) {
    level.gain.linearRampToValueAtTime(.069,now+t);
    level.gain.linearRampToValueAtTime(.21,now+t+.014);
  }
  level.gain.linearRampToValueAtTime(0,now+length);
  tone.connect(level).connect(out);
  schedule(bus,tone);
  tone.start(now);
  tone.stop(now+length);
  let phase = 0;
  for(let i=0; i<x.length; i++) {
    const t = i/c.sampleRate;
    // Ratcheting sawtooth buzz under a sharp crack, sagging as the arc dies.
    phase += freq*(1.32-.76*t+.16*Math.sin(88*t))/c.sampleRate;
    const pulse = phase%1;
    const crackle = Math.exp(-7*t)*(pulse < .52 ? .92 : .24)*(2*Math.random()-1);
    const hum = (pulse*2-1)*.52 + (pulse < .24 ? .27 : -.09);
    x[i] = crackle + hum*Math.min(1,(length-t)*8)*(.85+.15*Math.sin(t*107));
  }
  source.buffer = noise;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(4100,c.currentTime);
  filter.frequency.exponentialRampToValueAtTime(620,c.currentTime+.16);
  filter.frequency.exponentialRampToValueAtTime(1220,c.currentTime+length*.65);
  filter.frequency.exponentialRampToValueAtTime(240,c.currentTime+length);
  source.connect(filter).connect(out);
  schedule(bus,source);
  source.start();
  sample(bus, (["kick","poke","boing","tin","key","quack"] as const)[index],.042,.71,index===5?.78:1);
}

export function morning() {
  const bus = audio();
  if (!bus) return;
  [0,4,7,11,14,19].forEach((n,i) => sample(bus,"key",i*.078,.58,tune(n),i*.15-.36));
  sample(bus,"ding",.47,.38,1.35);
}
