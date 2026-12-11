import { useEffect, useRef } from "react";
import type { Sky } from "./content";

const labels = {
  clear: "Make it rain",
  rain: "Bring the thunder",
  zap: "Lightning in progress",
  sun: "Make it rain again",
};

// Each drop falls along a parabola, flattens against the hair, then breaks
// into two little beads. Render on twos for the stop-motion cadence.
function Shower() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const drops = Array.from({length: 32}, (_, i) => ({
      x: (i * .618 % 1 - .5) * 370,
      size: 5 + i * 7 % 6,
      start: (i * .367 % 1) * 560,
      period: 555 + (i*37)%175,
    }));
    const bead = ctx.createRadialGradient(-.36,-.45,.14,0,.03,1.05);
    bead.addColorStop(0, "#e5faff");
    bead.addColorStop(.35, "#81d8ff");
    bead.addColorStop(.85, "#317dde");
    bead.addColorStop(1, "#194288");
    function draw(g: CanvasRenderingContext2D, time: number) {
      const h = canvas.height;
      g.clearRect(0,0,600,h);
      function splash(x:number,y:number,r:number,stretch:number) {
        g.save();
        g.translate(x, y);
        g.rotate(.1);
        g.scale(r,r*stretch);
        g.fillStyle = bead;
        g.beginPath();
        g.moveTo(0,-1.7);
        g.bezierCurveTo(.12,-1.34,1,-.54,1,.05);
        g.bezierCurveTo(1,1.3,-1,1.3,-1,.05);
        g.bezierCurveTo(-1,-.54,-.22,-1.17,0,-1.7);
        g.fill();
        g.restore();
      }
      for (const {x,size,start,period} of drops) {
        if (time < start) continue;
        const t = (time-start)%period/period;
        const end = h - 128 + .0021*x*x;
        if (t < .72) {
          const u = t/.72;
          splash(300+x+18*(1-u),end*u*(.3+.7*u),size,1.3+u*.88);
        } else {
          const u = (t-.72)/.28;
          for (const dir of [-1,1]) {
            splash(300+x+dir*(18+47*u),end-186*u*(1-u),size*(1-u)*.84,.85);
          }
        }
      }
    }
    const start = performance.now();
    let interval = 0;
    const resize = () => {
      canvas.height = Math.max(140, Math.round(600*canvas.offsetHeight/canvas.offsetWidth));
      window.clearInterval(interval);
      draw(ctx, 2000);
      if (!reduced.matches) interval = window.setInterval(() => draw(ctx, performance.now()-start), 80);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    reduced.addEventListener("change",resize);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change",resize);
      window.clearInterval(interval);
    };
  }, []);
  return <canvas aria-hidden="true" ref={ref} width="600" className="shower" />;
}

// Alternating hand-drawn forks share a white-hot core, yellow tube and halo.
const bolts = [
  "M51 -2 39 40 56 33 46 72 51 62 50 104 M43 27 30 55 33 56 22 74 M54 41 67 52 64 59 81 83",
  "M46 -2 64 42 46 37 59 68 51 65 50 105 M55 18 70 27 68 37 80 46 M50 48 32 61 39 65 26 87",
  "M55 -2 46 29 60 26 37 64 51 57 49 103 M41 55 30 58 34 61 25 81 M55 37 72 60 65 63 77 84",
];

function Lightning({ pose }: { pose: number }) {
  return (
    <svg className="bolt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={bolts[pose%3]} pathLength="1" />
      <path d={bolts[pose%3]} pathLength="1" />
    </svg>
  );
}

export function ElectricField({pose}: {pose: number}) {
  const spread = [0,13,1,6,0][pose];
  return (
    <svg className="electric" aria-hidden="true" viewBox="0 0 600 600">
      {[0,1].map(side => (
        <g key={side} transform={side ? "translate(600 0) scale(-1 1)" : undefined}>
          <path d="M253 26 234 -10 213 28 161 6 172 55 111 27 139 99 104 89 146 154" />
          <path transform={`translate(${spread*5} ${side ? 12 : -6})`}
            d="M120 189 68 147 90 207 34 172 48 216 -12 183 8 247 -35 229 -6 327 -29 321 22 421 13 383 75 440" />
          <path d="M71 539 109 469 111 503 164 423 150 474 224 414" />
          <path d="M95 117 44 74 64 121 32 116 90 155 63 110Z M49 341 96 360 73 324 155 375" />
        </g>
      ))}
    </svg>
  );
}

type Props = { sky: Sky; pose: number; locked: boolean; change: () => void };
export function Weather({sky, pose, locked, change}: Props) {
  const wet = sky === "rain" || sky === "zap";
  return (
    <>
      <div className="sky" aria-hidden="true">
        <img className="wisp wisp-left" src="/clay/puff.webp" alt="" />
        <img className="wisp wisp-right" src="/clay/puff.webp" alt="" />
      </div>
      <button className="weather-control" aria-label={labels[sky]} onClick={change} aria-disabled={locked}>
        <span className="puffs" aria-hidden="true">
          <img src="/clay/puff.webp" alt="" />
          <img src="/clay/puff.webp" alt="" />
        </span>
        <img className="angry" src="/clay/cloud.webp" alt="" hidden={!wet} />
        <img className="sun" src="/clay/sun.webp" alt="" hidden={sky !== "sun"} />
        {sky !== "zap" && (
          <span className="weather-hint" aria-hidden="true">
            {sky === "clear" ? "Make it rain" : sky === "rain" ? "Again!" : "Replay?"}
            <svg viewBox="0 0 64 34" className="pen">
              <path d="M3 9Q22 34 58 12M39 7 59 10 51 30"/>
            </svg>
          </span>
        )}
      </button>
      {wet && <Shower />}
      {sky === "zap" && pose !== 5 && <Lightning key={pose} pose={pose} />}
      <div className="sr-only" role="status">
        {sky === "rain" && "One very sad, very wet designer. Click the angry cloud to bring the thunder."}
        {sky === "zap" && "Bzzzt! Six shocks, one very visible skeleton."}
        {sky === "sun" && "The sun is out. His hair may never recover."}
      </div>
    </>
  );
}
