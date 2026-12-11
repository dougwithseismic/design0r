import { useEffect, useRef, type PointerEvent } from "react";
import { limit, nav, type Nav, type Panel, type Prop, props } from "./content";

function NavIcon({ name }: { name: Nav }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {name === "resume" && <>
        <path d="M5 2h9l5.5 5.5V22H5Z" fill="#fff" />
        <path d="M14 2v6h5.5M8.5 12h7M8.5 16h5" />
      </>}
      {name === "spotify" && <>
        <circle cx="12" cy="12" r="11.5" fill="#21ce63" stroke="none"/>
        <path d="M5 9q7-2.5 14 1M6.3 12.5q6-1.9 11.6.9M7.4 16q5-1.5 9 .6" />
      </>}
      {name === "photos" && <>
        <path d="M2 7h4l2-3h8l2 3h4v13H2Z" fill="currentColor" />
        <circle cx="12" cy="13" r="4.25" stroke="#fff" />
        <circle cx="18.8" cy="9.5" r="1" stroke="none" fill="#fff" />
      </>}
    </svg>
  );
}

interface HeaderProps {
  sound: boolean;
  onSound: () => void;
  onLights: () => void;
  open: (panel: Panel) => void;
}

export function Header({ sound, onSound, onLights, open }: HeaderProps) {
  return (
    <header className="header">
      <button className="logo" onClick={onLights} aria-label="design0r — turn the lights off" title="Lights out">
        <img alt="" src="/favicon.svg" />
        <span>design0r<sup>®</sup></span>
      </button>
      <nav className="pills" aria-label="Designer portfolio">
        {(Object.keys(nav) as Nav[]).map(name => (
          <button key={name} className="pill" onClick={() => open(name)} aria-haspopup="dialog">
            <NavIcon name={name} />
            {nav[name]}
          </button>
        ))}
      </nav>
      <button className="sound" onClick={onSound} aria-label="Sound" aria-pressed={sound}>
        <span className="waveform" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></span>
        Sound {sound ? "on" : "off"}
      </button>
    </header>
  );
}

// Original Anton advances in the poster's 1000-unit SVG, split into eight keys.
const advances = [-4, 139.82, 259.48, 393.92, 458.75, 600.12, 745.4, 865.06, 1004];
const notes = ["C", "D", "E", "F", "G", "A", "B", "high C"];

export function Headline({ play, beat }: { play: (i: number) => void; beat?: number }) {
  const keys = useRef<HTMLDivElement>(null);
  const last = useRef(-1);
  useEffect(() => {
    if (!beat || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    keys.current?.querySelectorAll("svg").forEach((glyph, i) => {
      glyph.getAnimations().forEach(a => a.cancel());
      glyph.animate([
        { transform: "none" },
        { transform: `translateY(-9%) rotate(${(i-3.5)*1.6}deg)`, offset: .24 },
        { transform: "translateY(3%)", offset: .55 },
        { transform: "none" },
      ], {duration:430, delay:Math.abs(i-3.5)*48, easing:"ease-out"});
    });
  }, [beat]);

  function strike(i: number) {
    const key = keys.current!.children[i] as HTMLButtonElement;
    play(i);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    key.getAnimations().forEach(a => a.cancel());
    key.animate([
      { color: "var(--red)", transform: "translateY(5%)" },
      { transform: "translateY(-7%)", offset: .24 },
      { transform: "translateY(2%)", offset: .6 },
      { color: "inherit", transform: "none" }
    ], { duration:480, easing:"ease-out" });
  }
  function glide(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.x)*1000/rect.width;
    const i = advances.findIndex(pos => pos > x)-1;
    if (i >= 0 && i !== last.current) strike(i);
    last.current = i;
  }

  return (
    <div className="headline">
      <h1 className="sr-only">World’s Okayest Designer</h1>
      <span aria-hidden="true" className="qualifier">World’s Okayest
        <svg viewBox="0 0 260 17" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M4 13Q75-4 201 2L244 5Q248 6 246 7Q132 3 49 12Q197 4 258 10Q263 12 253 12Q131 10 5 17Q-1 17 4 13Z"/>
        </svg>
      </span>
      <div className="word" ref={keys} role="group" aria-label="Play the letters like a piano"
        onPointerDown={e => {
          if (e.button !== 0 || !e.isPrimary) return;
          last.current = -1;
          e.currentTarget.setPointerCapture(e.pointerId);
          glide(e);
        }} onPointerMove={glide}>
        {Array.from("DESIGNER", (ch, i) => {
          const w = advances[i+1] - advances[i];
          return (
            <button key={i} className="letter" aria-label={`${ch} — play ${notes[i]}`}
              onClick={e => { if (!e.detail) strike(i) }}
              style={{ left: advances[i]/10 + "%", width: w/10 + "%" }}>
              <svg viewBox={`0 0 ${w} 88`} preserveAspectRatio="none" aria-hidden="true">
                <text x="0" y="87" textLength={w} lengthAdjust="spacingAndGlyphs" fontSize="100">{ch}</text>
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Margins({ open }: { open: (scene: Panel) => void }) {
  return (
    <>
      <button className="sticker" onClick={() => open("hire")} aria-haspopup="dialog" aria-label="Hire me please">
        <img src="/clay/hire.webp" alt="" />
      </button>
      <button className="earnings" onClick={() => open("invoice")} aria-label="See the invoice" aria-haspopup="dialog">
        <svg className="loop pen" viewBox="0 0 162 106" aria-hidden="true">
          <path d="M156 3C99 3 49 29 62 52C73 73 107 41 82 35C51 28 8 56 18 98M4 85Q10 94 19 101L28 81" />
        </svg>
        Made my clients
        <strong>$100+</strong>
        <span>(combined)</span>
      </button>
      <svg className="rays pen" viewBox="0 0 66 66" aria-hidden="true">
        <path d="M59 34 49 6M42 44 12 20M35 58 3 53" />
      </svg>
      <svg className="stars pen" viewBox="0 0 90 90" aria-hidden="true">
        <path d="M30 7Q31 34 53 38Q32 41 27 68Q27 44 5 40Q26 34 30 7ZM70 49Q71 64 84 68Q70 70 68 84Q66 70 55 68Q68 65 70 49Z"/>
      </svg>
    </>
  );
}

export function PropImage({ item }: {item: Prop}) {
  return <span aria-hidden="true" className={`prop-image ${item}`} />;
}

type FeedbackProps = {
  toss: (item: Prop, button: HTMLButtonElement) => void;
  hits: number;
  locked: boolean;
  invoice: () => void;
};
export function Feedback({ toss, hits, locked, invoice }: FeedbackProps) {
  return (
    <div className="feedback" role="group" aria-label="Give feedback">
      <div className="feedback-label">
        {locked ? "Uh oh…" : hits % limit === limit-1 ? "One more?" : "Give feedback"}
        <svg className="pen" viewBox="0 0 65 67" aria-hidden="true">
          <path d="M4 5C35 4 55 27 43 60M28 42Q37 52 42 61Q48 56 59 47" />
        </svg>
      </div>
      <div className="tray">
        {props.map(item => (
          <button className="prop" key={item} onClick={e => toss(item, e.currentTarget)} aria-disabled={locked}
            aria-label={`Throw a ${item}`} title={`Throw a ${item}`}>
            <PropImage item={item} />
          </button>
        ))}
      </div>
      {hits > 0 && <button className="hits" onClick={invoice} aria-haspopup="dialog">
        {hits} {hits === 1 ? "revision" : "revisions"} · Invoice
      </button>}
    </div>
  );
}
