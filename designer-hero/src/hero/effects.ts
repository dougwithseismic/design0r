import type { Prop, Reaction } from "./content";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Project the arc through the foreground. The prop grows as it approaches the camera. */
export function launch(item: Prop, button: HTMLElement, target: HTMLElement, land: () => void) {
  if (reduced()) {
    land();
    return;
  }
  const start = button.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const size = start.width * .71;
  const x = start.left + (start.width - size) / 2;
  const y = start.top + (start.height - size) / 2;
  const dx = end.left + end.width / 2 - size / 2 - x;
  const dy = end.top + end.height * ({ tomato: .13, pie: .36, duck: .085 })[item] - size / 2 - y;
  const lift = Math.min(end.height * .49, end.top * .66 + 42);
  const twist = { duck: -360, tomato: -480, pie: -34 }[item];
  const projectile = document.createElement("span");
  projectile.className = `projectile prop-image ${item}`;
  projectile.style.width = size + "px";
  projectile.setAttribute("aria-hidden", "true");
  document.body.append(projectile);
  const flight = projectile.animate(Array.from({ length: 31 }, (_, i) => {
    const t = i / 30;
    const arc = 4 * t * (1 - t);
    const scale = 1 + (end.width * .18 / size - 1) * t + arc * 1.65;
    return {
      transform: `translate3d(${x + t * dx}px, ${y + dy * t - arc * lift}px, 0) rotate(${t * twist}deg) scale(${scale})`,
    };
  }), { duration: 470, easing: "cubic-bezier(.25,.32,.6,.82)", fill: "both" });
  flight.onfinish = () => {
    projectile.remove();
    land();
  };
  return () => {
    flight.cancel();
    projectile.remove();
  };
}

const palette = {
  gullhit: ["#fffaf3", "#eee6dd", "#fff"],
  tomato: ["#e83412", "#ff5425", "#ac2304", "#ffa92e"],
  pie: ["#fffaf3", "#f7e6cc", "#fffbf6", "#fcfbef"],
  duck: ["#ffda10", "#ff8b22", "#fff032"],
  poke: ["#ffe539", "#fe4226", "#fff"],
  hire: ["#ff402b", "#ffde16", "#58db86", "#697fff", "#ff87d8"],
};

/** Only paint during a burst. Draw in CSS pixels and integrate gravity in seconds. */
export function burst(kind: Reaction | "hire", target: HTMLElement) {
  if (reduced()) return;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  canvas.className = "particles";
  canvas.setAttribute("aria-hidden", "true");
  const win = document.documentElement;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = win.clientWidth;
  const height = win.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  const party = kind === "hire";
  const stars = kind === "duck" || kind === "poke";
  const rect = target.getBoundingClientRect();
  const scale = party ? Math.min(width, height) : rect.width;
  // Confetti belongs to the modal's top layer. The other bursts are anchored to the viewport.
  (party ? target : document.body).append(canvas);
  const count = party ? 125 : kind === "gullhit" ? 23 : stars ? 16 : 54;
  const gravity = scale * (party ? 1.8 : 2.45);
  const cx = rect.left + rect.width * .5;
  const cy = rect.top + rect.height * (kind === "gullhit" ? .07 : kind === "tomato" || kind === "duck" ? .13 : .34);
  const colors = palette[kind];
  const bits = Array.from({ length: count }, (_, i) => {
    const theta = (i + Math.random()) / count * 2 * Math.PI;
    const v = scale * (.36 + Math.random() * .78);
    return {
      x: party ? width * Math.random() : cx,
      y: party ? -Math.random() * height * .48 : cy,
      vx: party ? v * (.35 - Math.random() * .7) : Math.cos(theta) * v,
      vy: party ? Math.random() * scale * .6 : Math.sin(theta) * v - .5 * scale,
      r: scale * (.006 + Math.random() * .014) * (stars ? 1.45 : 1),
      color: colors[i % colors.length],
      spin: (Math.random() - .5) * 21,
    };
  });
  const start = performance.now();
  const duration = party ? 2 : 1.28;
  let frame = 0;
  function paint(now: number) {
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);
    for (const p of bits) {
      const px = p.x + p.vx * t;
      const py = p.y + p.vy * t + gravity * t * t / 2;
      if (py > height + p.r || py < -p.r) continue;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * p.spin);
      const r = p.r * Math.max(0, 1 - (t / duration) ** 2);
      ctx.fillStyle = p.color;
      if (party) {
        ctx.fillRect(-r / 2, -r, r * Math.cos(t * 11), 2 * r);
      } else if (stars) {
        ctx.beginPath();
        for (let j = 0; j < 10; j++) {
          const a = j * Math.PI / 5;
          const radius = r * (j % 2 ? .46 : 1.24);
          ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        }
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.stroke();
      } else {
        const color = ctx.createRadialGradient(-r * .35, -r * .42, 0, 0, 0, r);
        color.addColorStop(0, "#fff");
        color.addColorStop(.24, p.color);
        color.addColorStop(.74, p.color);
        color.addColorStop(1, kind === "pie" || kind === "gullhit" ? "#d9bfa5" : "#b02804");
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * .78, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (t < duration) frame = requestAnimationFrame(paint);
    else canvas.remove();
  }
  frame = requestAnimationFrame(paint);
  return () => {
    cancelAnimationFrame(frame);
    canvas.remove();
  };
}
