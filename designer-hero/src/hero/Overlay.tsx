import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { total, type Round, type Panel } from "./content";
import { burst } from "./effects";
import { Eyes } from "./Puppet";
import { playTrack, silence, tracks, trackSeconds } from "./sfx";
import "./overlay.css";

type OverlayProps = {
  round: Round;
  replay: () => void;
  scene: Panel | "dark";
  sound: boolean;
  toggleSound: () => void;
  close: () => void;
  cue: (name: "photos" | "hire", delay: number) => void;
};

function Resume() {
  return (
    <article className="resume">
      <div className="eyebrow"><img alt="" src="/favicon.svg" /> Curriculum vitae</div>
      <h2 id="panel-title">design0r</h2>
      <p className="position">Senior Junior Designer</p>
      <div className="experience">
        <h3>Experience</h3>
        <p><b>Freelance designer</b> <span>2019 – now</span></p>
        <p>Made my clients $100+ combined. Still waiting on my share.</p>
        <p><b>Art director, family group chat</b> <span>2014 – now</span></p>
        <p>Personally approved every birthday GIF.</p>
        <h3>Special skills</h3>
        <p>Moving things 1px to the left. Moving them back. Shipping in code.*</p>
        <p className="footnote">*I describe it to Claude in the Notes app.</p>
      </div>
      <button className="action" onClick={() => window.print()}>Print this masterpiece</button>
    </article>
  );
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ rotate: back ? "180deg" : undefined }}>
      <path d="M3 12h18m-8-8 8 8-8 8"/>
    </svg>
  );
}

const photos = [
  ["designer", "Professional headshot"],
  ["tomato", "After client feedback"],
  ["pie", "My soft launch"],
  ["duck", "With my creative director"],
  ["poke", "Taking criticism well"],
  ["gullhit", "A little bird told me"],
  ["soaked", "Working from home"],
  ["springs", "Can you make it pop?"],
  ["bones", "My skeleton crew"],
  ["fried", "After the rebrand"],
  ["intern", "Me as an intern"],
];

function Photos({ cue }: Pick<OverlayProps, "cue">) {
  const [index, setIndex] = useState(0);
  const [name, caption] = photos[index];
  const src = `/clay/${name}.webp`;
  const step = (direction: number) => {
    setIndex(i => (i + direction + photos.length) % photos.length);
    cue("photos", 810);
  };
  return (
    <article className="photos">
      <h2 id="panel-title" className="sr-only">Photos</h2>
      <div className="photo" key={name}>
        <img src={src} alt={caption} />
        <p aria-live="polite">{caption}</p>
      </div>
      <div className="controls">
        <button aria-label="Previous photo" onClick={() => step(-1)}><Arrow back /></button>
        <span>{index + 1} / {photos.length}</span>
        <button aria-label="Next photo" onClick={() => step(1)}><Arrow /></button>
        <a download={`design0r-${name}.webp`} href={src}>Save photo</a>
      </div>
    </article>
  );
}

function Player({ sound, toggleSound }: Pick<OverlayProps, "sound" | "toggleSound">) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(sound);
  const [restart, setRestart] = useState(0);
  const stop = () => {
    silence();
    setPlaying(false);
  };
  const play = (step: number) => {
    const next = (index + step + tracks.length) % tracks.length;
    if (!sound) toggleSound();
    silence();
    playTrack(next);
    setPlaying(true);
    setIndex(next);
    setRestart(previous => previous + 1);
  };
  useEffect(() => {
    if (!playing) return;
    const end = window.setTimeout(() => setPlaying(false), trackSeconds * 1000);
    const hide = () => { if (document.hidden) stop() };
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearTimeout(end);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [playing, restart]);
  return (
    <article className={playing ? "player playing" : "player"}>
      <h2 id="panel-title" className="eyebrow">Spotifi • Original recordings</h2>
      <div className="album">
        <div className="vinyl" />
        <img alt="" src={`/clay/${photos[index + 1][0]}.webp`} />
        <span>Greatest<br/>Hits!</span>
      </div>
      <p className="track" aria-live="polite">{tracks[index].title}</p>
      <p className="artist">design0r <span>feat. Office Chair</span></p>
      <div className="scrub" key={restart}>
        {playing && <div style={{ animationDuration: trackSeconds + "s" }} />}
      </div>
      <div className="controls">
        <button onClick={() => play(-1)} aria-label="Previous track"><Arrow back /></button>
        <button className="action" aria-label={playing ? "Stop" : "Play"} onClick={playing ? stop : () => play(0)}>
          {playing ? "■ Stop" : "▶ Play"}
        </button>
        <button onClick={() => play(1)} aria-label="Next track"><Arrow /></button>
      </div>
      {!sound && <p className="muted">Playing a track will turn sound on.</p>}
    </article>
  );
}

function Offer({ cue, close }: Pick<OverlayProps, "cue" | "close">) {
  const [hired, setHired] = useState(false);
  const article = useRef<HTMLElement>(null);

  useEffect(() => {
    if (hired) return burst("hire", article.current!.closest("dialog")!);
  }, [hired]);

  return (
    <article className="offer" ref={article}>
      <div className="eyebrow">Department of very serious business</div>
      <h2 id="panel-title">{hired ? "Hired!" : "Job offer"}</h2>
      {hired ? (
        <div className="staff">
          <img alt="" src="/clay/duck.webp" />
          <p>Employee of the month</p>
          <div className="barcode" />
        </div>
      ) : (
        <>
          <p>I hereby hire <b>design0r</b> to make the logo bigger. And then a little smaller.</p>
          <dl><dt>Salary</dt><dd>One compliment</dd><dt>Start date</dt><dd>Yesterday</dd></dl>
        </>
      )}
      <button className="action" onClick={hired ? close : () => { setHired(true); cue("hire", 800); }}>
        {hired ? "Back to work" : "You’re hired!"}
      </button>
      <p className="footnote">{hired ? "I need next week off." : "Legally binding in my imagination."}</p>
    </article>
  );
}

function Invoice({ round, replay }: Pick<OverlayProps, "round" | "replay">) {
  return (
    <article className="invoice">
      <div className="eyebrow"><img alt="" src="/favicon.svg" /> design0r ®</div>
      <h2 id="panel-title">Invoice #{String(total(round)).padStart(4, "0")}</h2>
      <dl>
        <dt>{round.tomato} × Redesign</dt><dd>${round.tomato * 25}</dd>
        <dt>{round.pie} × White space</dt><dd>${round.pie * 40}</dd>
        <dt>{round.duck} × Consulting</dt><dd>${round.duck * 90}</dd>
        <dt>Exposure</dt><dd>−${round.tomato * 25 + round.pie * 40 + round.duck * 90}</dd>
        <dt>Total due</dt><dd>$0.00</dd>
      </dl>
      <p>Paid in exposure</p>
      <button className="action" onClick={replay}>Throw a pie back at me</button>
    </article>
  );
}

export function Overlay({ round, replay, scene, close, sound, toggleSound, cue }: OverlayProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  const night = scene === "dark";
  return (
    <dialog ref={dialog} className={night ? "overlay night" : "overlay"} aria-labelledby="panel-title"
      onClick={e => { if (e.target === e.currentTarget) close() }}
      onCancel={e => { e.preventDefault(); close() }}>
      {night ? (
        <button className="poster lights" onClick={close}>
          <div className="stage">
            <img className="laptop" alt="" src="/clay/designer.webp" />
            <Eyes night />
          </div>
          <span id="panel-title">Tap to turn the lights on</span>
        </button>
      ) : (
        <div className={`sheet sheet--${scene}`}>
          <button className="close" aria-label="Close" onClick={close}>
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M4 4 20 20M20 4 4 20"/>
            </svg>
          </button>
          {scene === "invoice" && <Invoice round={round} replay={replay} />}
          {scene === "resume" && <Resume />}
          {scene === "photos" && <Photos cue={cue} />}
          {scene === "spotify" && <Player sound={sound} toggleSound={toggleSound} />}
          {scene === "hire" && <Offer close={close} cue={cue} />}
        </div>
      )}
    </dialog>
  );
}
