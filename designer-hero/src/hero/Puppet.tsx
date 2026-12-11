import { useEffect, useRef, type RefObject } from "react";
import { ElectricField } from "./Weather";
import { captions, props, poses, type Phase, type Sky, type Reaction } from "./content";

export type Take = { item: Reaction; id: number; line: string };

/* Two beads in the glasses. The cutout pupils and their sockets share the
 * 1254px coordinate space of the puppet so they stay aligned on resize. */
export function Eyes({ night = false }: { night?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const eyes = ref.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const reset = () => {
      eyes.style.removeProperty("--x");
      eyes.style.removeProperty("--y");
    };
    const follow = (event: PointerEvent) => {
      if (reduce.matches) return;
      const rect = eyes.getBoundingClientRect();
      const dx = event.clientX - rect.x - rect.width * .5;
      const dy = event.clientY - rect.y - rect.height * .305;
      const distance = Math.max(105, Math.hypot(dx, dy));
      eyes.style.setProperty("--x", dx * 22 / distance + "%");
      eyes.style.setProperty("--y", dy * 18 / distance + "%");
    };
    window.addEventListener("pointermove", follow);
    document.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("pointermove", follow);
      document.removeEventListener("pointerleave", reset);
    };
  }, []);
  return (
    <div ref={ref} className={night ? "eyes eyes--night" : "eyes"} aria-hidden="true">
      <span className="eye eye--left"><i /></span>
      <span className="eye eye--right"><i /></span>
    </div>
  );
}

interface PuppetProps {
  take: Take | null;
  stage: RefObject<HTMLDivElement | null>;
  poke: () => void;
  watching: boolean;
  sky: Sky;
  phase: Phase;
  pose: number;
  brace: boolean;
}

const frames = ["designer", ...props, "poke", "brace", "windup", "release", "soaked", "gullhit"];
const descriptions: Record<string, string> = {
  designer: "A clay designer in a black turtleneck with his fingers steepled.",
  gullhit: "The designer stares up at the seagull dropping in his hair.",
  soaked: "A miserable, dripping wet designer, drained of all color.",
  bones: "You can see his skeleton through his sweater. His glasses are still on.",
  fried: "His hair has exploded into a cloud of frizz.",
};

export function Puppet({ stage, take, poke, watching, brace, phase, sky, pose }: PuppetProps) {
  const zapping = sky === "zap";
  const frame = phase === "windup" ? "windup" : phase !== "idle" ? "release"
    : zapping ? poses[pose] : brace ? "brace" : take?.item ??
    (sky === "rain" ? "soaked" : sky === "sun" && pose === poses.length-1 ? "fried" : "designer");
  const xray = frame === "bones";
  const charged = zapping && frame !== "fried";
  return (
    <>
      <div className="stage" ref={stage} data-frame={frame}>
        <div className={charged ? "figure charged" : "figure"}>
          {(sky === "clear" ? frames : [...frames, ...poses]).map(item =>
            <img key={item} src={`/clay/${item}.webp`} hidden={frame !== item}
              fetchPriority={item === "designer" ? "high" : "low"}
              alt={descriptions[item] ?? ""} />)}
          {xray && <img className="xray" src="/clay/designer.webp" alt="" />}
          {charged && <ElectricField pose={pose} key={pose} />}
          {frame === "designer" && watching && <Eyes />}
          <button className="face" aria-label="Poke the designer" onClick={poke} disabled={zapping} />
        </div>
        {phase === "throw" && <span className="prop-image pie return-pie" aria-hidden="true" />}
      </div>
      <div role="status" aria-atomic="true">
        {take && (
          <div className="bubble" key={take.id}>
            <strong>{captions[take.item]}</strong> {take.line}
          </div>
        )}
        {phase === "windup" && <div className="bubble"><strong>My turn!</strong></div>}
      </div>
    </>
  );
}
