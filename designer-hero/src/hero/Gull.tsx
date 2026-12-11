import { useEffect, useEffectEvent, useRef, useState } from "react";
import { playGag, whistle } from "./sfx";
import "./gull.css";

interface Props {
  sound: boolean;
  onHit: () => void;
}

export function Gull({sound, onHit}: Props) {
  const lane = useRef<HTMLDivElement>(null);
  const skipped = useRef(false);
  const [action, setAction] = useState<"fly" | "aim" | "drop" | "leave">("fly");
  const release = useEffectEvent(() => {
    if (sound && navigator.userActivation?.hasBeenActive) whistle(0);
    setAction("drop");
  });
  const land = useEffectEvent(() => {
    setAction("leave");
    onHit();
  });

  useEffect(() => {
    if (action === "fly") return;
    const timer = action === "aim" ? setTimeout(release, 570)
      : action === "drop" ? setTimeout(land, 460)
      : setTimeout(() => setAction("fly"), 3800);
    return () => clearTimeout(timer);
  }, [action]);

  function aim(automatic: boolean) {
    if (action !== "fly" || document.hidden) return;
    const rect = lane.current!.getBoundingClientRect();
    lane.current!.style.setProperty("--from", rect.left / rect.width * 100 + "%");
    if (sound && (!automatic || navigator.userActivation?.hasBeenActive)) playGag("squawk");
    setAction("aim");
  }

  return (
    <div className="gull" data-action={action}>
      <div className="flight" ref={lane} onAnimationIteration={event => {
        if (event.animationName !== "cruise") return;
        // A chance on each return trip, with at most one clean pass in a row.
        if (skipped.current || Math.random() < .44) {
          skipped.current = false;
          aim(true);
        } else skipped.current = true;
      }}>
        <button className="seagull" aria-label="Send in the seagull" title="Incoming!"
          onClick={() => aim(false)} disabled={action !== "fly"}>
          <span aria-hidden="true" />
        </button>
      </div>
      {action === "drop" && <span className="guano" aria-hidden="true" />}
    </div>
  );
}
