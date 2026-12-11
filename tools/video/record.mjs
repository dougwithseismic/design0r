// Records the hero at 1600x1280 (5:4): screencast frames, the page's own Web Audio
// output, and the times/texts of every line he speaks (rendered later with `say`).
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const URL = process.argv[2];
const OUT = process.argv[3];
const W = 1600;
const H = 1280;
fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
  args: ["--autoplay-policy=no-user-gesture-required", "--hide-scrollbars"],
});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });

await page.addInitScript(() => {
  const rec = (window.__rec = { chunks: [], start: 0, speech: [] });
  const Orig = window.AudioContext;
  let tap = null;
  window.AudioContext = class extends Orig {
    constructor(...a) {
      super(...a);
      tap = this.createMediaStreamDestination();
      const mr = new MediaRecorder(tap.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 256000 });
      mr.ondataavailable = (e) => rec.chunks.push(e.data);
      mr.onstart = () => (rec.start = Date.now() / 1000);
      mr.start(200);
      rec.mr = mr;
    }
  };
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...rest) {
    const r = connect.call(this, target, ...rest);
    if (tap && target instanceof AudioDestinationNode) connect.call(this, tap);
    return r;
  };
  window.speechSynthesis.speak = (u) =>
    rec.speech.push({ t: Date.now() / 1000, text: u.text, pitch: u.pitch, rate: u.rate });
  window.speechSynthesis.cancel = () => rec.speech.push({ t: Date.now() / 1000, cancel: true });

  // a visible pointer for the video
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.id = "__cursor";
    Object.assign(c.style, {
      position: "fixed", left: "0", top: "0", width: "26px", height: "26px", margin: "-13px 0 0 -13px",
      borderRadius: "50%", border: "3px solid #fff", background: "rgba(3,3,3,.82)", zIndex: 99999,
      pointerEvents: "none", boxShadow: "0 0 0 1.5px #030303", transition: "transform 120ms", transform: "translate(720px, 760px)",
    });
    document.body.appendChild(c);
    // Native dialogs paint in the top layer, above any ordinary cursor overlay.
    new MutationObserver(() => {
      const scene = document.querySelector("dialog[open]") || document.body;
      if (c.parentElement !== scene) scene.appendChild(c);
    }).observe(document.body, { childList: true, subtree: true });
    let x = 720, y = 760;
    addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; c.style.transform = `translate(${x}px, ${y}px)`; }, true);
    addEventListener("pointerdown", () => { c.style.transform = `translate(${x}px, ${y}px) scale(.7)`; }, true);
    addEventListener("pointerup", () => { c.style.transform = `translate(${x}px, ${y}px)`; }, true);
  });
});

const cdp = await page.context().newCDPSession(page);
const frames = [];
let n = 0;
cdp.on("Page.screencastFrame", async (f) => {
  const file = `f${String(n++).padStart(5, "0")}.jpg`;
  fs.writeFileSync(path.join(OUT, "frames", file), Buffer.from(f.data, "base64"));
  frames.push({ file, t: f.metadata.timestamp });
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});

const wait = (ms) => page.waitForTimeout(ms);
const center = async (sel) => {
  const b = await page.locator(sel).first().boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const glide = async (to, steps = 15) => page.mouse.move(to.x, to.y, { steps });
const tap = async (to) => { await glide(to); await wait(120); await page.mouse.down(); await wait(70); await page.mouse.up(); };

await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
const t0 = Date.now() / 1000;
await page.goto(URL, { waitUntil: "load" });
await page.mouse.move(720, 760);
await wait(1400);

const chapters = {};
const mark = name => { chapters[name] = Date.now()/1000 };
const choose = async (target, ms, label = target) => {
  await tap(await center(target));
  mark(label);
  await wait(ms);
};
const dismiss = async () => {
  await page.keyboard.press("Escape");
  await wait(240);
};
// Tap the passing gull, then play through both stages of the personal storm.
await glide(await center(".seagull"), 9);
const bird = await center(".seagull");
await page.mouse.click(bird.x, bird.y);
if (await page.locator(".gull").getAttribute("data-action") === "fly") await page.locator(".seagull").press("Enter");
mark("gull");
await page.locator('[data-frame="gullhit"]').waitFor({timeout:10000});
await wait(2030);
await choose(".weather-control", 2540, "rain");
await choose(".weather-control", 330, "zap");
await glide({x: 988, y: 680},16);
await page.locator('[data-weather="sun"]').waitFor({timeout:8000});
mark("sun");
await wait(2860);
await dismiss();
await choose(".face", 1680);
const first = await center(".letter");
await glide(first);
await page.mouse.down();
mark("letters");
await page.mouse.move(W*.93,first.y,{steps:49});
mark("letters-end");
await page.mouse.up();
await wait(470);
await choose(".prop:nth-child(1)", 2340);
await choose(".prop:nth-child(2)", 2660);
await choose(".prop:nth-child(3)", 2400);
await page.locator(".cleanup").waitFor({timeout:12000});
mark("splat");
await wait(980);
await glide({x:275,y:258},15);
mark("scrub");
await page.mouse.down();
for (let i=0; i<5 && await page.locator(".cleanup").count(); i++) {
  await page.mouse.move(i%2 ? 210 : 1390,295+180*i,{steps:17});
}
await page.mouse.up();
if (await page.locator(".cleanup").count()) await dismiss();
mark("clean");
await wait(530);
await choose(".earnings", 1640);
await dismiss();
await choose(".pill:nth-child(1)", 3220);
await dismiss();
await choose(".pill:nth-child(2)", 3390);
await dismiss();
await choose(".pill:nth-child(3)", 2000);
await choose("[aria-label='Next photo']", 1880);
await dismiss();
await choose(".logo", 940);
for (const [x, y] of [[1150, 330], [280, 760], [690, 125], [1080, 860]]) {
  await glide({ x, y }, 26);
  await wait(330);
}
await tap({x: 770, y: 1020});
await wait(380);
await choose(".sticker", 1200);
await choose(".offer .action", 3700);
await dismiss();
mark("outro");
await glide({x: 1120,y: 775});
await wait(1200);

await cdp.send("Page.stopScreencast");
const rec = await page.evaluate(async () => {
  const r = window.__rec;
  if (r.mr && r.mr.state !== "inactive") {
    await new Promise((res) => { r.mr.onstop = res; r.mr.stop(); });
  }
  const blob = new Blob(r.chunks, { type: "audio/webm" });
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { start: r.start, speech: r.speech, audio: btoa(s) };
});
const tEnd = Date.now() / 1000;
fs.writeFileSync(path.join(OUT, "sfx.webm"), Buffer.from(rec.audio, "base64"));
fs.writeFileSync(
  path.join(OUT, "timeline.json"),
  JSON.stringify({ t0, tEnd, chapters, width: W, height: H, frames, audioStart: rec.start, speech: rec.speech }, null, 1),
);
await browser.close();
console.log(`frames=${frames.length} speech=${rec.speech.filter((s) => s.text).map((s) => s.text).join(" | ")}`);
