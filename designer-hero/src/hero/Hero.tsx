import { useEffect, useRef, useState } from "react";
import { Feedback, Header, Headline, Margins } from "./Poster";
import { Puppet, type Take } from "./Puppet";
import { Overlay } from "./Overlay";
import { Gull } from "./Gull";
import { Weather } from "./Weather";
import { Cream } from "./Cream";
import { lines, limit, total, poses, type Sky, type Phase, type Reaction, type Round, type Prop, type Panel } from "./content";
import { launch, burst } from "./effects";
import { playGag, playKey, playTrack, silence, say, whistle, morning, rainBed, strike } from "./sfx";
import "./hero.css";
import "./revenge.css";
import "./weather.css";

type Scene = Panel | "dark";
type Cue = keyof typeof lines;

export function Hero() {
  const [sound, setSound] = useState(true);
  const [take, setTake] = useState<Take | null>(null);
  const [panel, setPanel] = useState<Scene | null>(null);
  const [round, setRound] = useState<Round>({tomato:0, pie:0, duck:0});
  const [phase, setPhase] = useState<Phase>("idle");
  const [flying, setFlying] = useState(0);
  const [sky, setSky] = useState<Sky>("clear");
  const [pose, setPose] = useState(0);
  const wet = sky === "rain" || sky === "zap";
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const speech = useRef(0);
  const flights = useRef(new Set<() => void>());
  const enabled = useRef(true);
  const sequence = useRef(0);
  const counts = useRef<Partial<Record<Cue, number>>>({});
  const revision = useRef(0);

  function clearSound() {
    window.clearTimeout(speech.current);
    silence();
  }

  function toggleSound() {
    clearSound();
    enabled.current = !enabled.current;
    setSound(enabled.current);
    if (enabled.current) playGag("switch");
  }

  function perform(cue: Cue, delay: number, override?: string) {
    const n = counts.current[cue] ?? 0;
    counts.current[cue] = n + 1;
    const line = override ?? lines[cue][n % lines[cue].length];
    clearSound();
    if (enabled.current && (cue !== "gullhit" || navigator.userActivation?.hasBeenActive)) {
      playGag(cue === "dark" ? "switch" : cue, n % 2 === 1);
      speech.current = window.setTimeout(() => say(line, cue === "dark"), delay);
    }
    return line;
  }

  function after(ms: number, run: () => void) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(run, ms);
  }

  function clearStage() {
    flights.current.forEach(dispose => dispose());
    flights.current.clear();
    window.clearTimeout(timer.current);
    setTake(null);
    setPhase("idle");
    setSky("clear");
    setFlying(0);
    clearSound();
  }

  function changeWeather() {
    if (locked) return;
    clearStage();
    if (sky === "rain") {
      setSky("zap");
      const zap = (i: number) => {
        if (i === poses.length) {
          setSky("sun");
          if (enabled.current) morning();
          return;
        }
        setPose(i);
        if (enabled.current) strike(i);
        after([610, 520, 670, 1060, 620, 920][i], () => zap(i+1));
      };
      zap(0);
    } else {
      setSky("rain");
      if (enabled.current) playGag("switch");
    }
  }

  useEffect(() => {
    if (wet && sound) return rainBed();
  }, [wet, sound]);

  useEffect(() => {
    if (sky !== "sun") return;
    const recover = window.setTimeout(() => setPose(0), 2100);
    const reset = window.setTimeout(() => setSky("clear"), 9600);
    return () => {
      clearTimeout(recover);
      clearTimeout(reset);
    };
  }, [sky]);

  useEffect(() => {
    if (sky === "clear") return;
    const reset = (e: KeyboardEvent) => {
      if (e.key === "Escape") clearStage();
    };
    window.addEventListener("keydown", reset);
    return () => window.removeEventListener("keydown", reset);
  }, [sky]);

  function revenge() {
    clearStage();
    setPanel(null);
    setPhase("windup");
    if (enabled.current) playGag("roll");
    after(1230, () => {
      setPhase("throw");
      if (enabled.current) whistle(-.44, true);
      after(358, () => {
        setPhase("wipe");
        if (enabled.current) playGag("lens");
      });
    });
  }

  function clean() {
    clearStage();
    if (enabled.current) playGag("clean");
  }

  function impact(item: Reaction) {
    const target = stage.current!;
    const poke = item === "poke";
    const prop = !poke && item !== "gullhit";
    const final = prop && ++revision.current % limit === 0;
    const line = perform(item, poke ? 240 : 570, final ? "Oh, really?" : undefined);
    setTake({ item, line, id: ++sequence.current });
    if (prop) {
      setRound(previous => ({...previous, [item]: previous[item]+1}));
      setFlying(previous => Math.max(0, previous-1));
    }
    if (final) after(1780, revenge);
    else after(poke ? 2050 : 3000, () => setTake(null));

    const dispose = burst(item, target);
    if (dispose) {
      const fx = flights.current;
      fx.add(dispose);
      window.setTimeout(() => fx.delete(dispose), 1400);
      target.getAnimations().forEach(a => a.cancel());
      const angle = item === "duck" ? 7 : poke ? -5 : -9;
      // Lower the torso by half its width times sin(angle) to keep both corners offscreen.
      target.animate([0, 1, -.62, .33, -.18, .05, 0].map(step => ({
        transform: `translateY(${Math.abs(step * angle) * .9}%) rotate(${step * angle}deg)`,
        transformOrigin: "50% 95%",
        easing: "ease-out",
      })), { duration: 610 });
    }
  }

  const hits = total(round);
  const locked = sky === "zap" || phase !== "idle" || (!!take && take.item !== "poke" && take.item !== "gullhit" && hits % limit === 0);
  function toss(item: Prop, button: HTMLButtonElement) {
    if (locked || (revision.current % limit) + flying >= limit) return;
    if (enabled.current) {
      clearSound();
      const bounds = button.getBoundingClientRect();
      whistle((bounds.left + bounds.width/2) / window.innerWidth * 1.5 - .75);
    }
    const fx = flights.current;
    setFlying(n => n+1);
    let cancel: (() => void) | undefined;
    cancel = launch(item, button, stage.current!, () => {
      if (cancel) fx.delete(cancel);
      impact(item);
    });
    if (cancel) fx.add(cancel);
  }

  function open(scene: Scene) {
    clearStage();
    setPanel(scene);
    if (scene === "spotify") {
      if (enabled.current) playTrack(0);
    } else if (scene === "hire" || scene === "invoice") {
      if (enabled.current) playGag(scene === "hire" ? "switch" : "print");
    } else {
      perform(scene, scene === "resume" ? 1480 : scene === "dark" ? 2100 : 870);
    }
  }

  function close() {
    clearSound();
    if (enabled.current) playGag("switch");
    setPanel(null);
  }

  useEffect(() => {
    const home = document.title;
    const fx = flights.current;
    const visibility = () => {
      document.title = document.hidden ? "pls come back (I have $100+)" : home;
      if (document.hidden) clearStage();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.clearTimeout(timer.current);
      clearSound();
      fx.forEach(dispose => dispose());
      document.title = home;
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return (
    <section className="hero" aria-label="Interactive designer portfolio">
      <div className="poster" data-phase={phase} data-weather={sky}>
        <Header onLights={() => open("dark")} sound={sound} onSound={toggleSound} open={open} />
        <Weather sky={sky} pose={pose} change={changeWeather} locked={locked} />
        {sky === "clear" && !panel && phase === "idle" && !flying && (!take || take.item === "gullhit") &&
          <Gull sound={sound} onHit={() => impact("gullhit")} />}
        <Headline play={note => { if (enabled.current) playKey(note) }} beat={take?.id} />
        <Puppet stage={stage} take={take} phase={phase} sky={sky} pose={pose} brace={flying > 0}
          poke={() => { if (!locked && !flying) impact("poke") }} watching={!panel} />
        <Margins open={open} />
        <Feedback toss={toss} hits={hits} locked={locked} invoice={() => open("invoice")} />
      </div>
      {phase === "wipe" && <Cream clean={clean} sound={sound} toggleSound={toggleSound} />}
      {panel && <Overlay scene={panel} sound={sound} toggleSound={toggleSound} close={close}
        cue={perform} round={round} replay={revenge} />}
    </section>
  );
}
