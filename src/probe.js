/*
 * Cursor: a small probe with a satellite in orbit.
 * - idle: precise core, tilted orbit, amber satellite
 * - moving: the orbit banks into the turn and sheds a fading trail
 * - over a link or button: the orbit opens into brackets that lock on to it
 * - click: a radar ping and a scatter of hex digits
 */

const TARGETS = "a, button, [data-cursor], label.project-link";
const FIELDS = "input, textarea, [contenteditable]";
const GLYPHS = "0123456789ABCDEF";
const TRAIL_MS = 420;

const lerp = (a, b, t) => a + (b - a) * t;
const glyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

export function initProbe() {
  const canvas = document.createElement("canvas");
  canvas.className = "probe";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  document.documentElement.classList.add("has-probe");

  const ctx = canvas.getContext("2d");
  const pointer = { x: -100, y: -100, seen: false, inside: false, down: false };
  const body = { x: -100, y: -100, tilt: -0.42, energy: 0 };
  const box = { x: 0, y: 0, w: 0, h: 0 };
  const trail = [];
  const pings = [];
  const shards = [];
  let target = null;
  let field = false;
  let lock = 0;
  let label = "";
  let labelStart = 0;
  let last = performance.now();
  let width = 0;
  let height = 0;

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const inspect = (el) => {
    field = Boolean(el?.closest?.(FIELDS));
    const next = field ? null : el?.closest?.(TARGETS) || null;
    if (next === target) return;
    target = next;
    label = next?.getAttribute("data-cursor") || "";
    labelStart = performance.now();
  };

  window.addEventListener("resize", resize);
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      if (!pointer.seen) {
        body.x = event.clientX;
        body.y = event.clientY;
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.seen = true;
      pointer.inside = true;
      inspect(event.target);
    },
    { passive: true },
  );
  window.addEventListener(
    "scroll",
    () => {
      if (pointer.inside) inspect(document.elementFromPoint(pointer.x, pointer.y));
    },
    { passive: true },
  );
  window.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") return;
    pointer.down = true;
    const now = performance.now();
    pings.push({ x: event.clientX, y: event.clientY, t: now });
    for (let i = 0; i < 9; i += 1) {
      const angle = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 60 + Math.random() * 90;
      shards.push({
        x: event.clientX,
        y: event.clientY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        char: glyph(),
        t: now,
      });
    }
  });
  window.addEventListener("pointerup", () => (pointer.down = false));
  window.addEventListener("pointercancel", () => (pointer.down = false));
  document.documentElement.addEventListener("pointerleave", () => (pointer.inside = false));

  const orbitArc = (rx, ry, from, to, alpha) => {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, from, to);
    ctx.strokeStyle = `rgba(158, 202, 255, ${alpha})`;
    ctx.stroke();
  };

  const drawTrail = (now) => {
    while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift();
    for (let i = 1; i < trail.length; i += 1) {
      const age = 1 - (now - trail[i].t) / TRAIL_MS;
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.lineWidth = age * 2.2;
      ctx.strokeStyle = `rgba(125, 184, 255, ${age * 0.5})`;
      ctx.stroke();
    }
  };

  const drawLock = (now) => {
    if (lock < 0.02) return;
    const { x, y, w, h } = box;
    const arm = Math.min(12, w / 3, h / 3);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = `rgba(255, 180, 94, ${lock})`;
    ctx.beginPath();
    for (const [cx, cy, sx, sy] of [
      [x, y, 1, 1],
      [x + w, y, -1, 1],
      [x + w, y + h, -1, -1],
      [x, y + h, 1, -1],
    ]) {
      ctx.moveTo(cx + arm * sx, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + arm * sy);
    }
    ctx.stroke();

    if (!label) return;
    const solved = Math.floor((now - labelStart) / 38);
    const text = [...label].map((c, i) => (i < solved || c === " " ? c : glyph())).join("");
    ctx.font = '500 11px "Martian Mono", monospace';
    const textWidth = ctx.measureText(text).width;
    const tx = Math.max(8, Math.min(width - textWidth - 20, x));
    const above = y - 26 > 4;
    const ty = above ? y - 26 : y + h + 6;
    ctx.globalAlpha = lock;
    ctx.fillStyle = "#ffb45e";
    ctx.fillRect(tx, ty, textWidth + 12, 19);
    ctx.fillStyle = "#070b13";
    ctx.textBaseline = "middle";
    ctx.fillText(text, tx + 6, ty + 10);
    ctx.globalAlpha = 1;
  };

  const drawClicks = (now, dt) => {
    for (let i = pings.length - 1; i >= 0; i -= 1) {
      const p = (now - pings[i].t) / 650;
      if (p >= 1) {
        pings.splice(i, 1);
        continue;
      }
      const ease = 1 - (1 - p) ** 3;
      ctx.beginPath();
      ctx.arc(pings[i].x, pings[i].y, 6 + ease * 48, 0, Math.PI * 2);
      ctx.lineWidth = 1.5 * (1 - p);
      ctx.strokeStyle = `rgba(158, 202, 255, ${1 - p})`;
      ctx.stroke();
    }
    ctx.font = '400 10px "Martian Mono", monospace';
    ctx.textBaseline = "middle";
    for (let i = shards.length - 1; i >= 0; i -= 1) {
      const s = shards[i];
      const p = (now - s.t) / 620;
      if (p >= 1) {
        shards.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt * (1 - p);
      s.y += s.vy * dt * (1 - p);
      ctx.fillStyle = `rgba(255, 180, 94, ${1 - p})`;
      ctx.fillText(s.char, s.x - 3, s.y);
    }
  };

  const drawProbe = (now) => {
    ctx.save();
    ctx.translate(pointer.x, pointer.y);

    if (field) {
      ctx.fillStyle = "#070b13";
      ctx.fillRect(-2, -11, 4, 22);
      ctx.fillStyle = "#ffb45e";
      ctx.fillRect(-1, -10, 2, 20);
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.arc(0, 0, pointer.down ? 2.2 : 3, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(5, 7, 12, 0.75)";
    ctx.stroke();
    ctx.fill();
    ctx.restore();

    // The orbit trails the core slightly, which gives the probe some weight.
    const size = (1 - lock * 0.45) * (pointer.down ? 0.75 : 1) * (1 + body.energy * 0.25);
    const rx = 19 * size;
    const ry = 7 * size;
    const angle = now * 0.0034;
    ctx.save();
    ctx.translate(body.x, body.y);
    ctx.rotate(body.tilt);
    ctx.lineWidth = 1.2;
    orbitArc(rx, ry, Math.PI, Math.PI * 2, 0.35);
    orbitArc(rx, ry, 0, Math.PI, 0.95);
    const near = Math.sin(angle) > 0;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * rx, Math.sin(angle) * ry, near ? 2.6 : 1.7, 0, Math.PI * 2);
    ctx.fillStyle = near ? "#ffb45e" : "rgba(255, 180, 94, 0.55)";
    ctx.fill();
    ctx.restore();
  };

  const frame = (now) => {
    window.requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, width, height);
    if (!pointer.seen) return;

    const follow = 1 - Math.exp(-dt * 26);
    const px = body.x;
    const py = body.y;
    body.x = lerp(body.x, pointer.x, follow);
    body.y = lerp(body.y, pointer.y, follow);
    const vx = (body.x - px) / Math.max(dt, 0.001);
    const vy = (body.y - py) / Math.max(dt, 0.001);
    const speed = Math.hypot(vx, vy);
    body.energy = lerp(body.energy, Math.min(1, speed / 1600), 0.15);
    const bank = -0.42 + Math.max(-0.7, Math.min(0.7, (vx + vy) / 2200));
    body.tilt = lerp(body.tilt, bank, 1 - Math.exp(-dt * 9));
    if (speed > 40) trail.push({ x: body.x, y: body.y, t: now });

    let goal = { x: pointer.x - 14, y: pointer.y - 14, w: 28, h: 28 };
    let locked = false;
    if (target?.isConnected && pointer.inside) {
      const r = target.getBoundingClientRect();
      locked = r.width > 0;
      // Very large targets keep the brackets near the pointer.
      if (r.width < 560 && r.height < 220) {
        goal = { x: r.left - 7, y: r.top - 7, w: r.width + 14, h: r.height + 14 };
      } else {
        goal = { x: pointer.x - 32, y: pointer.y - 32, w: 64, h: 64 };
      }
    }
    lock = lerp(lock, locked ? 1 : 0, 1 - Math.exp(-dt * 13));
    const snap = lock < 0.03 ? 1 : 1 - Math.exp(-dt * 17);
    for (const key of ["x", "y", "w", "h"]) box[key] = lerp(box[key], goal[key], snap);

    drawClicks(now, dt);
    if (!pointer.inside) return;
    drawTrail(now);
    drawLock(now);
    drawProbe(now);
  };

  resize();
  window.requestAnimationFrame(frame);
}
