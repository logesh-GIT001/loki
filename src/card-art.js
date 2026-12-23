/*
 * Animated card backgrounds. Every card gets its own scene, chosen with
 * data-art in the markup. Coordinates are in CSS pixels; scenes lean right
 * and low so the copy on the left stays readable.
 */

const TAU = Math.PI * 2;
const ICE = "158, 202, 255";
const AMBER = "255, 180, 94";
const MINT = "120, 232, 208";
const VIOLET = "178, 156, 255";
const ROSE = "255, 142, 158";

/* Seeded, so each scene keeps its composition between visits and resizes. */
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const dot = (ctx, x, y, r, rgb, alpha) => {
  ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};

const glow = (ctx, x, y, r, rgb, alpha) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

/* Smart-SOC: a network drawn as a constellation, with one node out of line. */
function constellation(w, h) {
  const rand = seeded(41);
  const count = Math.max(26, Math.min(64, Math.round((w * h) / 11000)));
  const nodes = Array.from({ length: count }, () => ({
    x: rand() * w,
    y: rand() * h,
    r: 0.8 + rand() * 1.6,
    p: rand() * TAU,
  }));
  // The odd node sits in the clear space between the copy and the panel.
  const odd = nodes[0];
  odd.x = w * (h > w ? 0.82 : 0.43);
  odd.y = h * (h > w ? 0.1 : 0.88);
  const reach = Math.max(110, Math.min(170, w * 0.14));
  return (ctx, t) => {
    glow(ctx, w * 0.72, h * 0.9, w * 0.5, "63, 141, 255", 0.2);
    const pts = nodes.map((n) => ({
      ...n,
      n,
      x: n.x + Math.sin(t * 0.25 + n.p) * 9,
      y: n.y + Math.cos(t * 0.21 + n.p) * 9,
    }));
    ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i += 1) {
      for (let j = i + 1; j < pts.length; j += 1) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d > reach) continue;
        const hot = pts[i].n === odd || pts[j].n === odd;
        ctx.strokeStyle = `rgba(${hot ? AMBER : ICE}, ${(1 - d / reach) * (hot ? 0.8 : 0.36)})`;
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
      }
    }
    for (const p of pts) {
      if (p.n !== odd) {
        dot(ctx, p.x, p.y, p.r, ICE, 0.75);
        continue;
      }
      glow(ctx, p.x, p.y, 60, AMBER, 0.35);
      dot(ctx, p.x, p.y, 3.5, AMBER, 1);
      for (const shift of [0, 0.5]) {
        const k = (t * 0.35 + shift) % 1;
        ctx.strokeStyle = `rgba(${AMBER}, ${(1 - k) * 0.7})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6 + k * 44, 0, TAU);
        ctx.stroke();
      }
    }
  };
}

/* ScriptSnoop: a field of hex, read by a passing beam. */
function hexfield(w, h) {
  const rand = seeded(97);
  const cell = 24;
  const cells = [];
  for (let y = cell / 2; y < h; y += cell) {
    for (let x = cell / 2; x < w; x += cell) {
      cells.push({
        x,
        y,
        c: "0123456789ABCDEF"[(rand() * 16) | 0] + "0123456789ABCDEF"[(rand() * 16) | 0],
        flag: rand() < 0.028,
      });
    }
  }
  const setType = (c) => {
    c.font = '400 9px "Martian Mono", monospace';
    c.textAlign = "center";
    c.textBaseline = "middle";
  };
  const base = document.createElement("canvas");
  base.width = Math.round(w * 1.5);
  base.height = Math.round(h * 1.5);
  const still = base.getContext("2d");
  still.scale(1.5, 1.5);
  setType(still);
  still.fillStyle = `rgba(${MINT}, 0.13)`;
  for (const c of cells) still.fillText(c.c, c.x, c.y);

  return (ctx, t) => {
    ctx.drawImage(base, 0, 0, w, h);
    const span = w + h * 0.5 + 420;
    const beam = ((t * 90 + span * 0.66) % span) - 120;
    setType(ctx);
    for (const c of cells) {
      const behind = beam - (c.x + c.y * 0.5);
      const lit = behind < 0 ? Math.max(0, 1 + behind / 40) : Math.max(0, 1 - behind / 320);
      if (lit < 0.04) continue;
      const rgb = c.flag && behind > 0 ? ROSE : MINT;
      ctx.fillStyle = `rgba(${rgb}, ${lit * (c.flag ? 1 : 0.6)})`;
      ctx.fillText(c.c, c.x, c.y);
    }
  };
}

/* Signal-Flare: plasma loops thrown up from a point below the card. */
function flare(w, h) {
  const rand = seeded(23);
  const size = Math.min(w, h * 1.5);
  const loops = Array.from({ length: 34 }, () => ({
    lean: (rand() - 0.5) * 2.3,
    reach: 0.35 + rand() * 0.85,
    width: 0.05 + rand() * 0.24,
    p: rand() * TAU,
    a: 0.12 + rand() * 0.4,
  }));
  const embers = Array.from({ length: 60 }, () => ({ a: rand(), s: 0.05 + rand() * 0.1, p: rand(), r: 0.5 + rand() * 1.4 }));
  return (ctx, t) => {
    const ox = w * (h > w ? 0.86 : 0.6);
    const oy = h * (h > w ? 0.36 : 1.03);
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, ox, oy, size * 0.85, "255, 110, 40", 0.34);
    glow(ctx, ox, oy, size * 0.3, "255, 210, 140", 0.55);
    for (const l of loops) {
      const breathe = 1 + Math.sin(t * 0.5 + l.p) * 0.09;
      const angle = -Math.PI / 2 + l.lean + Math.sin(t * 0.23 + l.p) * 0.05;
      const len = size * 0.8 * l.reach * breathe;
      const a1 = angle - l.width * 2.4;
      const a2 = angle + l.width * 2.4;
      ctx.strokeStyle = `rgba(255, ${120 + l.reach * 70}, ${50 + l.reach * 50}, ${l.a})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.bezierCurveTo(
        ox + Math.cos(a1) * len,
        oy + Math.sin(a1) * len,
        ox + Math.cos(a2) * len,
        oy + Math.sin(a2) * len,
        ox + l.lean * size * 0.12,
        oy,
      );
      ctx.stroke();
    }
    for (const e of embers) {
      const k = (e.p + t * e.s) % 1;
      const angle = -Math.PI * (0.08 + e.a * 0.84);
      const d = k * size * 0.95;
      dot(ctx, ox + Math.cos(angle) * d, oy + Math.sin(angle) * d, e.r, AMBER, (1 - k) * 0.8);
    }
    ctx.globalCompositeOperation = "source-over";
  };
}

/* Hanodale: a system of tilted orbits, each with its own satellite. */
function orbits(w, h) {
  const base = Math.min(w * 0.62, h * 1.25);
  const rings = [0.2, 0.36, 0.54, 0.74, 0.97, 1.22];
  return (ctx, t) => {
    const cx = w * (h > w ? 0.8 : 0.47);
    const cy = h * (h > w ? 0.16 : 0.88);
    glow(ctx, cx, cy, base * 0.75, "110, 90, 255", 0.4);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.3);
    rings.forEach((k, i) => {
      const rx = base * k;
      const ry = rx * 0.34;
      ctx.lineWidth = 1;
      ctx.setLineDash(i % 2 ? [2, 7] : []);
      ctx.strokeStyle = `rgba(${VIOLET}, ${0.85 - i * 0.08})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      const a = t * (0.42 / (i + 1.2)) + i * 1.9;
      for (let s = 0; s < 16; s += 1) {
        const b = a - s * 0.022;
        dot(ctx, Math.cos(b) * rx, Math.sin(b) * ry, 3.4 - s * 0.17, i === 2 ? AMBER : VIOLET, 0.9 * (1 - s / 16));
      }
    });
    dot(ctx, 0, 0, 7, "236, 230, 255", 0.95);
    glow(ctx, 0, 0, 60, VIOLET, 0.6);
    ctx.restore();
  };
}

/* Aarvion: monitoring traffic as pulsar ridgelines. */
function pulsar(w, h) {
  const rand = seeded(71);
  const lines = Math.max(16, Math.round(h / 19));
  const rows = Array.from({ length: lines }, () => ({
    c: 0.62 + (rand() - 0.5) * 0.16,
    s: 0.07 + rand() * 0.06,
    a: 0.45 + rand() * 0.8,
    p: rand() * TAU,
  }));
  return (ctx, t) => {
    const top = h * 0.24;
    const gap = (h * 0.8) / lines;
    ctx.lineWidth = 1.1;
    rows.forEach((row, i) => {
      const y0 = top + i * gap;
      const alert = i === Math.round(lines * 0.68);
      ctx.beginPath();
      for (let x = 0; x <= w + 6; x += 6) {
        const u = x / w;
        const env = Math.exp(-(((u - row.c) / (row.s * 2)) ** 2));
        const wave =
          Math.abs(Math.sin(u * 34 + row.p + t * 0.7)) * 0.55 +
          Math.abs(Math.sin(u * 71 - t * 0.9 + row.p * 2)) * 0.35;
        const y = y0 - env * wave * row.a * h * 0.19 - Math.sin(u * 60 + row.p + t) * 0.8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = alert ? `rgba(${AMBER}, 0.9)` : `rgba(${ICE}, ${0.16 + (i / lines) * 0.34})`;
      ctx.stroke();
    });
  };
}

/* Independent: a meteor shower, bright finds against a quiet sky. */
function meteors(w, h) {
  const rand = seeded(59);
  const stars = Array.from({ length: 90 }, () => ({ x: rand() * w, y: rand() * h, r: 0.4 + rand() * 0.9, p: rand() * TAU }));
  const falls = Array.from({ length: 11 }, (_, i) => ({
    lane: (i + rand() * 0.8) / 11,
    speed: 0.045 + rand() * 0.06,
    p: rand(),
    len: 130 + rand() * 230,
    warm: i % 3 === 0,
  }));
  const dx = -0.83;
  const dy = 0.56;
  return (ctx, t) => {
    glow(ctx, w * 0.95, h * 0.05, w * 0.55, "255, 142, 90", 0.17);
    for (const s of stars) dot(ctx, s.x, s.y, s.r, ICE, 0.3 + 0.25 * Math.sin(t + s.p));
    ctx.lineCap = "round";
    for (const m of falls) {
      const k = (m.p + t * m.speed) % 1;
      const travel = (w + h) * 1.15;
      const x = w * (0.35 + m.lane * 1.15) + dx * k * travel;
      const y = -h * 0.25 + m.lane * h * 0.35 + dy * k * travel;
      const rgb = m.warm ? AMBER : "214, 230, 255";
      const g = ctx.createLinearGradient(x, y, x - dx * m.len, y - dy * m.len);
      g.addColorStop(0, `rgba(${rgb}, 0.85)`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.strokeStyle = g;
      ctx.lineWidth = m.warm ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - dx * m.len, y - dy * m.len);
      ctx.stroke();
      if (m.warm) glow(ctx, x, y, 22, AMBER, 0.6);
    }
  };
}

/* TryHackMe: a spiral galaxy, slowly turning. */
function galaxy(w, h) {
  const rand = seeded(83);
  const size = Math.min(w * 0.72, h * 1.35);
  const stars = Array.from({ length: 1500 }, () => {
    const d = rand() ** 0.75;
    const spread = (rand() + rand() + rand() - 1.5) * (0.28 + (1 - d) * 0.5);
    return {
      d,
      a: Math.floor(rand() * 2) * Math.PI + d * 5.2 + spread,
      r: 0.9 + rand() * 1.4,
      rgb: rand() < 0.16 ? ROSE : rand() < 0.4 ? VIOLET : MINT,
      o: 0.55 + rand() * 0.45,
    };
  });
  return (ctx, t) => {
    ctx.save();
    ctx.translate(w * (h > w ? 0.74 : 0.5), h * (h > w ? 0.17 : 0.86));
    ctx.rotate(-0.38);
    ctx.scale(1, 0.46);
    glow(ctx, 0, 0, size * 0.8, "120, 90, 220", 0.42);
    glow(ctx, 0, 0, size * 0.2, "255, 226, 214", 0.85);
    for (const s of stars) {
      const a = s.a + t * 0.05;
      const d = s.d * size;
      ctx.fillStyle = `rgba(${s.rgb}, ${s.o * (1 - s.d * 0.55)})`;
      ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, s.r, s.r * 2);
    }
    ctx.restore();
  };
}

const SCENES = { constellation, hexfield, flare, orbits, pulsar, meteors, galaxy };

export function initCardArt({ reduced }) {
  const items = [...document.querySelectorAll("[data-art]")].map((card) => {
    const canvas = document.createElement("canvas");
    canvas.className = "card-art";
    canvas.setAttribute("aria-hidden", "true");
    card.prepend(canvas);
    return { card, canvas, ctx: canvas.getContext("2d"), scene: null, w: 0, h: 0, visible: false };
  });
  if (!items.length) return;

  const paint = (item, t) => {
    if (!item.scene) return;
    item.ctx.clearRect(0, 0, item.w, item.h);
    item.scene(item.ctx, t);
  };

  const resizer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const item = items.find((i) => i.canvas === target);
      const w = target.clientWidth;
      const h = target.clientHeight;
      if (!w || !h || (w === item.w && h === item.h)) continue;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      item.w = w;
      item.h = h;
      target.width = Math.round(w * dpr);
      target.height = Math.round(h * dpr);
      item.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      item.scene = SCENES[item.card.dataset.art](w, h);
      paint(item, 4);
    }
  });
  items.forEach((item) => resizer.observe(item.canvas));
  if (reduced) return;

  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      items.find((i) => i.card === entry.target).visible = entry.isIntersecting;
    }
  });
  items.forEach((item) => watcher.observe(item.card));

  let last = 0;
  const frame = (now) => {
    window.requestAnimationFrame(frame);
    if (now - last < 32) return;
    last = now;
    for (const item of items) {
      // Stacked experience cards overlap, so only the front one is drawn.
      const stacked = item.card.closest(".is-vault") && !item.card.classList.contains("is-active");
      if (item.visible && !stacked) paint(item, 4 + now / 1000);
    }
  };
  window.requestAnimationFrame(frame);
}
