const GLYPHS = "0123456789ABCDEF<>/#";

/* Resolve a label from noise to its real text, once. */
export function decrypt(el, step = 34) {
  const text = el.textContent;
  let tick = 0;
  const timer = window.setInterval(() => {
    tick += 1;
    const solved = tick / 2;
    el.textContent = [...text]
      .map((c, i) => (i < solved || c === " " ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
      .join("");
    if (solved >= text.length) {
      window.clearInterval(timer);
      el.textContent = text;
    }
  }, step);
}

/* Occasional meteors. Quiet for several seconds, then one falls, sometimes with
   a companion close behind. */
class Meteors {
  constructor(quiet = [5, 13]) {
    this.quiet = quiet;
    this.active = [];
    this.next = performance.now() + 3500;
  }

  spawn(width, height, now, delay = 0) {
    const angle = Math.PI * (0.8 + Math.random() * 0.09);
    const length = 220 + Math.random() * 260;
    this.active.push({
      x: width * (0.35 + Math.random() * 0.75),
      y: height * (-0.08 + Math.random() * 0.4),
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      length,
      travel: 380 + Math.random() * 420,
      start: now + delay,
      life: 1000 + Math.random() * 700,
      warm: Math.random() < 0.3,
      size: 1.5 + Math.random() * 1.1,
    });
  }

  draw(ctx, width, height, now) {
    if (now > this.next) {
      // After a hidden tab or a long pause, start one meteor rather than a backlog.
      this.spawn(width, height, now);
      if (Math.random() < 0.3) this.spawn(width, height, now, 260 + Math.random() * 400);
      const [from, to] = this.quiet;
      this.next = now + (from + Math.random() * (to - from)) * 1000;
    }
    this.active = this.active.filter((m) => now < m.start + m.life);
    ctx.lineCap = "round";
    for (const m of this.active) {
      const k = (now - m.start) / m.life;
      if (k < 0) continue;
      const fade = Math.min(1, k * 6) * (1 - k) ** 0.7;
      const hx = m.x + m.dx * m.travel * k;
      const hy = m.y + m.dy * m.travel * k;
      const tail = m.length * Math.min(1, k * 4);
      const rgb = m.warm ? "255, 206, 150" : "206, 226, 255";
      const g = ctx.createLinearGradient(hx, hy, hx - m.dx * tail, hy - m.dy * tail);
      g.addColorStop(0, `rgba(${rgb}, ${0.9 * fade})`);
      g.addColorStop(0.25, `rgba(${rgb}, ${0.5 * fade})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.strokeStyle = g;
      ctx.lineWidth = m.size;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx - m.dx * tail, hy - m.dy * tail);
      ctx.stroke();
      const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, 14);
      halo.addColorStop(0, `rgba(255, 255, 255, ${0.85 * fade})`);
      halo.addColorStop(0.2, `rgba(${rgb}, ${0.4 * fade})`);
      halo.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(hx - 14, hy - 14, 28, 28);
    }
  }
}

/* The hero video covers the starfield, so the hero has its own meteor layer. */
export function initSkyMeteors({ reduced }) {
  const canvas = document.querySelector("[data-sky-meteors]");
  const ctx = canvas?.getContext("2d");
  if (!ctx || reduced) return;
  const meteors = new Meteors([6, 14]);
  let visible = true;
  let blank = true;
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas);
  const frame = (now) => {
    window.requestAnimationFrame(frame);
    if (!visible) return;
    if (!blank) ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    meteors.draw(ctx, canvas.clientWidth, canvas.clientHeight, now);
    blank = !meteors.active.length;
  };
  window.requestAnimationFrame(frame);
}

/* Fixed starfield behind the page. Scrolling moves it by depth and stretches
   the stars into streaks in proportion to scroll speed. */
export function initStarfield({ reduced }) {
  const canvas = document.querySelector("[data-starfield]");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let stars = [];
  let scroll = window.scrollY;
  let velocity = 0;
  const meteors = new Meteors();

  const build = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(260, Math.round((width * height) / 5600));
    stars = Array.from({ length: count }, () => {
      const depth = Math.random() ** 2.4;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        depth: 0.04 + depth * 0.22,
        size: 0.5 + depth * 1.1,
        alpha: 0.2 + depth * 0.6,
        phase: Math.random() * 6.28,
        warm: Math.random() < 0.07,
      };
    });
  };

  const draw = (now) => {
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
      const span = height + 40;
      const y = ((((star.y - scroll * star.depth) % span) + span) % span) - 20;
      const twinkle = reduced ? 1 : 0.8 + 0.2 * Math.sin(now * 0.0012 + star.phase);
      const streak = Math.min(90, Math.abs(velocity) * star.depth * 2.4);
      ctx.fillStyle = star.warm ? "#ffc98a" : "#cfe2ff";
      ctx.globalAlpha = star.alpha * twinkle;
      ctx.fillRect(star.x, y - streak / 2, star.size, star.size + streak);
    }
    ctx.globalAlpha = 1;
    if (!reduced) meteors.draw(ctx, width, height, now);
  };

  const frame = (now) => {
    const next = window.scrollY;
    velocity += (next - scroll - velocity) * 0.2;
    scroll = next;
    draw(now);
    window.requestAnimationFrame(frame);
  };

  build();
  window.addEventListener("resize", () => {
    if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 120) return;
    build();
    if (reduced) draw(0);
  });
  if (reduced) draw(0);
  else window.requestAnimationFrame(frame);
}

/* Hero video. Loads only when motion and data use are welcome, and pauses
   while it is off screen. */
export function initEarth({ reduced }) {
  const video = document.querySelector("[data-earth]");
  if (!video) return null;

  if (reduced || navigator.connection?.saveData) {
    video.poster = `${import.meta.env.BASE_URL}media/earth-still.jpg`;
    return null;
  }

  let started = false;
  let visible = true;
  const sync = () => {
    if (!started) return;
    if (visible && !document.hidden) video.play().catch(() => {});
    else video.pause();
  };

  video.preload = "auto";
  video.load();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(video);
  document.addEventListener("visibilitychange", sync);

  return {
    play() {
      started = true;
      sync();
    },
  };
}
