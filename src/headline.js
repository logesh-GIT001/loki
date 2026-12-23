/*
 * Hero headline. "night side." is filled with city lights, like the dark half
 * of the Earth beside it, and the first line brightens with the video's sunrise.
 */

function cityLights(width, height, { towns, scatter, seed }) {
  let state = seed;
  const rand = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const light = (x, y, r, alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
    g.addColorStop(0, `rgba(255, 252, 240, ${alpha})`);
    g.addColorStop(0.3, `rgba(255, 236, 196, ${alpha * 0.7})`);
    g.addColorStop(1, "rgba(255, 214, 150, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  };
  const centres = Array.from({ length: towns }, (_, i) => [((i + rand()) / towns) * width, rand() * height]);
  // Roads between neighbouring towns, then lights thickening toward each centre.
  ctx.strokeStyle = "rgba(255, 240, 205, 0.4)";
  ctx.lineWidth = 0.7;
  centres.forEach(([x, y], i) => {
    for (const [nx, ny] of centres.slice(i + 1, i + 3)) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x + nx) / 2 + (rand() - 0.5) * 30, (y + ny) / 2 + (rand() - 0.5) * 30, nx, ny);
      ctx.stroke();
    }
    for (let n = 0; n < 26; n += 1) {
      const d = rand() ** 2 * 34;
      const a = rand() * Math.PI * 2;
      light(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.6 + rand() * 1.1, 0.5 + rand() * 0.5);
    }
  });
  for (let n = 0; n < scatter; n += 1) light(rand() * width, rand() * height, 0.4 + rand() * 0.8, 0.3 + rand() * 0.6);
  return `url(${canvas.toDataURL()})`;
}

export function initHeadline() {
  const title = document.querySelector(".sky-title");
  const night = title?.querySelector(".sky-night");
  if (!night) return null;

  night.style.setProperty("--lights-a", cityLights(760, 170, { towns: 24, scatter: 240, seed: 77 }));
  night.style.setProperty("--lights-b", cityLights(760, 170, { towns: 12, scatter: 200, seed: 431 }));

  const video = document.querySelector("[data-earth]");
  video?.addEventListener("timeupdate", () => {
    // The clip runs from first light to full day, then fades back over its last second.
    const day = Math.min(1, video.currentTime / 9);
    const dusk = Math.min(1, Math.max(0, (video.duration || 14) - video.currentTime) / 1.2);
    title.style.setProperty("--sun", (day * dusk).toFixed(3));
  });

  return { light: () => title.classList.add("is-lit") };
}
