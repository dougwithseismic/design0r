import { useLayoutEffect, useRef, type PointerEvent } from "react";
import { scrub } from "./sfx";

interface Props {
  clean: () => void;
  sound: boolean;
  toggleSound: () => void;
}

/** Erase the coating at full resolution. A much smaller mask measures how
 * much actual cream has come off, independent of device scale or orientation. */
export function Cream({ clean, sound, toggleSound }: Props) {
  const box = useRef<HTMLDialogElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const sponge = useRef<HTMLImageElement>(null);
  const brush = useRef<{ x:number; y:number } | null>(null);
  const last = useRef(0);
  const coating = useRef<Uint8ClampedArray | null>(null);
  const meter = useRef<CanvasRenderingContext2D | null>(null);
  useLayoutEffect(() => {
    const dialog = box.current!;
    dialog.showModal();
    const canvas = surface.current!;
    const test = document.createElement("canvas");
    test.width = test.height = 48;
    meter.current = test.getContext("2d", {willReadFrequently:true});
    const img = new Image();
    img.onload = () => {
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      const ctx = meter.current;
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 48, 48);
      coating.current = ctx.getImageData(0,0,48,48).data;
    };
    img.src = "/clay/splat.webp";
    return () => {
      img.onload = null;
      dialog.close();
    };
  }, []);

  function wipe(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX-rect.x)/rect.width*canvas.width;
    const y = (e.clientY-rect.y)/rect.height*canvas.height;
    const prev = brush.current ?? {x,y};
    if (sponge.current) {
      sponge.current.style.left = e.clientX + "px";
      sponge.current.style.top = e.clientY + "px";
      sponge.current.style.rotate = x < prev.x ? "-21deg" : "17deg";
    }
    if (!coating.current || !canvas.hasPointerCapture(e.pointerId)) return;
    brush.current = {x,y};
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 210;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(prev.x,prev.y);
    ctx.lineTo(x+.1,y);
    ctx.stroke();
    if (e.type !== "pointerup" && performance.now()-last.current < 95) return;
    last.current = performance.now();
    const meterCtx = meter.current;
    if (meterCtx) {
      meterCtx.clearRect(0,0,48,48);
      meterCtx.drawImage(canvas,0,0,48,48);
      const data = meterCtx.getImageData(0,0,48,48).data;
      // The oversized splat can extend far beyond the edges of a phone.
      // Score only cream inside the visible portion, even after rotation.
      let original = 0, remaining = 0;
      for (let i=0; i<48*48; i++) {
        const px = rect.left + (i%48+.5)*rect.width/48;
        const py = rect.top + (Math.floor(i/48)+.5)*rect.height/48;
        if (px<0 || px>innerWidth || py<0 || py>innerHeight) continue;
        original += coating.current[4*i+3];
        remaining += data[4*i+3];
      }
      if (original && remaining < original*.47) clean();
    }
  }

  const squeak = useRef(0);
  function stroke(e: PointerEvent<HTMLCanvasElement>) {
    if (sound && e.currentTarget.hasPointerCapture(e.pointerId) && performance.now()-squeak.current>300) {
      squeak.current = performance.now();
      scrub(e.clientX/innerWidth-.5, e.movementX>0);
    }
    wipe(e);
  }

  return (
    <dialog ref={box} className="cleanup" onCancel={clean} aria-label="You got pied! Wipe the cream off the screen.">
      <canvas ref={surface} width={1254} height={1254}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); stroke(e) }}
        onPointerMove={stroke} onPointerUp={wipe} onLostPointerCapture={() => { brush.current=null; last.current=0 }} />
      <img ref={sponge} className="sponge" src="/clay/sponge.webp" alt="" />
      <div className="directions">
        <p>Wipe it off!</p>
        <button className="action" onClick={clean}>Clean up</button>
      </div>
      <button className="wipe-sound" aria-pressed={sound} aria-label="Sound" onClick={toggleSound}>
        Sound {sound ? "on" : "off"}
      </button>
    </dialog>
  );
}
