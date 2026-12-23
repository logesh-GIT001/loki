/*
 * A white dove, drawn from a small 3D rig on a 2D canvas.
 * Each wing has an inner arm and a hand that lags behind it, folds on the
 * upstroke, and carries rows of individually shaded feathers.
 * Model space: x forward, y up, z out to the bird's side. Units: body length = 1.2.
 */

const { sin, cos, max, min, PI } = Math;
const rad = (deg) => (deg * PI) / 180;
const mix = (a, b, t) => a + (b - a) * t;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const LIGHT = unit([0.35, 0.85, 0.45]);

/* Body profile, tail to face: [x, y, radius] */
const SPINE = [
  [-0.56, 0.0, 0.035],
  [-0.42, -0.005, 0.085],
  [-0.24, -0.015, 0.145],
  [-0.04, -0.02, 0.185],
  [0.14, -0.005, 0.19],
  [0.28, 0.035, 0.155],
  [0.38, 0.085, 0.112],
  [0.46, 0.13, 0.098],
  [0.53, 0.148, 0.094],
  [0.59, 0.14, 0.072],
];

function camera(pitch, yaw, tilt) {
  const cp = cos(pitch), sp = sin(pitch), cy = cos(yaw), sy = sin(yaw), ct = cos(tilt), st = sin(tilt);
  const turn = ([x, y, z]) => {
    const x1 = x * cp - y * sp;
    const y1 = x * sp + y * cp;
    const x2 = x1 * cy - z * sy;
    const z2 = x1 * sy + z * cy;
    return [x2, y1 * ct - z2 * st, y1 * st + z2 * ct];
  };
  // The bird faces left on screen.
  return { turn, at: (p) => { const q = turn(p); return [-q[0], -q[1]]; } };
}

function tone(light, warmth = 0) {
  const l = max(0, min(1, light));
  const r = mix(118, 255, l) + warmth * 6;
  const g = mix(136, 254, l);
  const b = mix(168, 252, l) - warmth * 10;
  return `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
}

function feather(ctx, cam, base, dir, normal, length, width, light) {
  const side = unit(cross(normal, dir));
  const tip = add(base, dir, length);
  const p = (along, across) => cam.at(add(add(base, dir, length * along), side, width * across));
  const b = cam.at(base);
  const t = cam.at(tip);
  const l1 = p(0.35, 1), l2 = p(0.92, 0.95), r1 = p(0.35, -1), r2 = p(0.95, -0.7);

  const g = ctx.createLinearGradient(b[0], b[1], t[0], t[1]);
  g.addColorStop(0, tone(light - 0.16));
  g.addColorStop(0.35, tone(light));
  g.addColorStop(1, tone(light + 0.05, 0.6));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(b[0], b[1]);
  ctx.bezierCurveTo(l1[0], l1[1], l2[0], l2[1], t[0], t[1]);
  ctx.bezierCurveTo(r2[0], r2[1], r1[0], r1[1], b[0], b[1]);
  ctx.fill();
  ctx.strokeStyle = "rgba(74, 94, 130, 0.3)";
  ctx.lineWidth = 0.0045;
  ctx.stroke();
  const s = p(0.88, 0);
  ctx.strokeStyle = "rgba(74, 94, 130, 0.2)";
  ctx.lineWidth = 0.004;
  ctx.beginPath();
  ctx.moveTo(b[0], b[1]);
  ctx.lineTo(s[0], s[1]);
  ctx.stroke();
}

function wing(ctx, cam, side, beat, spread) {
  const raise = rad(12) + rad(50) * spread * cos(beat);
  const lag = raise + rad(26) * spread * sin(beat);
  const fold = rad(12) + rad(42) * spread * max(0, -sin(beat));

  // Directions along the arm and the hand, seen from the shoulder outward.
  const out = (lift, sweep) => [-sin(sweep), cos(sweep) * sin(lift), cos(sweep) * cos(lift) * side];
  const armDir = out(raise, rad(-14));
  const handDir = out(lag, fold);
  const back = unit([-1, -0.1, 0.12 * side]);

  const shoulder = [0.17, 0.09, 0.1 * side];
  const wrist = add(shoulder, armDir, 0.42);
  const hand = add(wrist, handDir, 0.27);

  const face = (along) => {
    let n = unit(cross(along, back));
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    return n;
  };
  const armN = face(armDir);
  const handN = face(handDir);
  // Which face of the wing the viewer sees decides how bright it is.
  const lightOf = (n) => {
    const top = cam.turn(n)[2] > 0;
    const d = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    return top ? 0.62 + 0.42 * max(0, d) : 0.42 + 0.3 * (1 - max(0, d));
  };
  const la = lightOf(armN);
  const lh = lightOf(handN);

  // Primaries, from the wingtip in. They fan from the hand's line to the trailing edge.
  const PRIMARIES = 10;
  for (let i = 0; i < PRIMARIES; i += 1) {
    const k = i / (PRIMARIES - 1);
    const base = add(wrist, handDir, 0.27 * (1 - k * 0.95));
    const dir = unit(add([handDir[0] * (1 - k), handDir[1] * (1 - k), handDir[2] * (1 - k)], back, 0.2 + k * 0.95));
    feather(ctx, cam, base, dir, handN, mix(0.55, 0.4, k) * (i === 0 ? 0.93 : 1), 0.05, lh - 0.05 + (i % 2) * 0.025);
  }
  // Secondaries, wrist to body.
  const SECONDARIES = 11;
  for (let i = 0; i < SECONDARIES; i += 1) {
    const k = i / (SECONDARIES - 1);
    const base = add(wrist, armDir, -0.42 * k * 0.98);
    const dir = unit(add(back, armDir, 0.2 * (1 - k) - 0.06));
    feather(ctx, cam, base, dir, armN, mix(0.4, 0.33, k), 0.046, la - 0.04 + (i % 2) * 0.025);
  }
  // Coverts: two shorter rows that overlap the flight feathers.
  for (const [len, wide, lift, count] of [[0.24, 0.042, 0.04, 13], [0.14, 0.036, 0.1, 14]]) {
    for (let i = 0; i < count; i += 1) {
      const k = i / (count - 1);
      const onHand = k < 0.4;
      const base = onHand
        ? add(wrist, handDir, 0.25 * (1 - k / 0.4))
        : add(wrist, armDir, -0.42 * ((k - 0.4) / 0.6));
      const fan = onHand ? (1 - k / 0.4) * 0.75 : 0;
      const dir = unit(add(back, handDir, fan));
      feather(ctx, cam, base, dir, onHand ? handN : armN, len, wide, (onHand ? lh : la) + lift);
    }
  }
  // Leading edge: a soft, solid line of small feathers over the bones.
  const pts = [shoulder, wrist, hand].map(cam.at);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, l] of [[0.052, la + 0.02], [0.026, la + 0.12]]) {
    ctx.strokeStyle = tone(l);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    ctx.quadraticCurveTo(...pts[1], ...pts[2]);
    ctx.stroke();
  }
}

function tail(ctx, cam, fan) {
  const base = [-0.47, 0.0, 0];
  const COUNT = 11;
  const order = Array.from({ length: COUNT }, (_, i) => i).sort(
    (a, b) => Math.abs(b - (COUNT - 1) / 2) - Math.abs(a - (COUNT - 1) / 2),
  );
  for (const i of order) {
    const k = (i / (COUNT - 1)) * 2 - 1;
    const a = k * rad(mix(13, 40, fan));
    const dir = unit([-cos(a), -0.1 - Math.abs(k) * 0.05, sin(a)]);
    feather(ctx, cam, add(base, [0, 0, k * 0.035]), dir, [0, 1, 0], 0.5 - Math.abs(k) * 0.05, 0.05, 0.74 - Math.abs(k) * 0.14);
  }
}

function torso(ctx, cam) {
  const shape = new Path2D();
  const steps = 60;
  for (let i = 0; i <= steps; i += 1) {
    const f = (i / steps) * (SPINE.length - 1);
    const a = min(SPINE.length - 2, Math.floor(f));
    const at = (n) => SPINE[max(0, min(SPINE.length - 1, n))];
    const t = f - a;
    const spline = (j) => {
      const [p0, p1, p2, p3] = [at(a - 1)[j], at(a)[j], at(a + 1)[j], at(a + 2)[j]];
      return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3);
    };
    const [x, y] = cam.at([spline(0), spline(1), 0]);
    const r = spline(2);
    shape.moveTo(x + r, y);
    shape.arc(x, y, r, 0, PI * 2);
  }
  const mid = cam.at([0.05, 0, 0]);
  const g = ctx.createLinearGradient(mid[0] - 0.08, mid[1] - 0.24, mid[0] + 0.05, mid[1] + 0.24);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.45, "#f3f6fb");
  g.addColorStop(0.8, "#cfdae8");
  g.addColorStop(1, "#a9b8cf");
  ctx.fillStyle = g;
  ctx.fill(shape);

  // Breast and neck plumage: faint overlapping scallops, clipped to the body.
  ctx.save();
  ctx.clip(shape);
  ctx.lineWidth = 0.005;
  for (let row = 0; row < 9; row += 1) {
    for (let i = 0; i < 19; i += 1) {
      const x = 0.42 - i * 0.05 - (row % 2) * 0.025;
      const [px, py] = cam.at([x, 0.14 - row * 0.042 + max(0, x - 0.2) * 0.45, 0.1]);
      ctx.strokeStyle = `rgba(80, 102, 140, ${0.06 + row * 0.014})`;
      ctx.beginPath();
      ctx.arc(px, py, 0.028, -0.5, 1.9);
      ctx.stroke();
    }
  }
  const [hx, hy] = cam.at([0.5, 0.15, 0.05]);
  const h = ctx.createRadialGradient(hx - 0.02, hy - 0.05, 0.01, hx, hy, 0.16);
  h.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  h.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = h;
  ctx.fillRect(hx - 0.2, hy - 0.2, 0.4, 0.4);
  ctx.restore();
}

function face(ctx, cam) {
  const root = cam.at([0.638, 0.137, 0.02]);
  const top = cam.at([0.635, 0.168, 0.02]);
  const low = cam.at([0.632, 0.108, 0.02]);
  const tip = cam.at([0.752, 0.1, 0.02]);
  const arch = cam.at([0.715, 0.152, 0.02]);
  ctx.fillStyle = "#6d5f69";
  ctx.beginPath();
  ctx.moveTo(...top);
  ctx.quadraticCurveTo(...arch, ...tip);
  ctx.quadraticCurveTo(...cam.at([0.69, 0.106, 0.02]), ...low);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(30, 24, 34, 0.6)";
  ctx.lineWidth = 0.005;
  ctx.beginPath();
  ctx.moveTo(...root);
  ctx.lineTo(...tip);
  ctx.stroke();
  // Cere: the pale swelling above a dove's beak.
  const cere = cam.at([0.652, 0.163, 0.03]);
  ctx.fillStyle = "#e9dfe2";
  ctx.beginPath();
  ctx.ellipse(cere[0], cere[1], 0.02, 0.012, 0.3, 0, PI * 2);
  ctx.fill();

  const [ex, ey] = cam.at([0.565, 0.172, 0.07]);
  for (const [r, c] of [[0.0235, "#d9b9b4"], [0.0185, "#b5452c"], [0.0125, "#160d10"]]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(ex - 0.005, ey - 0.006, 0.0042, 0, PI * 2);
  ctx.fill();
}

function legs(ctx, cam, reach, letter, swing) {
  const grip = cam.at([0.0, -0.3 - reach * 0.05, 0]);
  ctx.lineCap = "round";
  for (const z of [-0.045, 0.045]) {
    const hip = cam.at([-0.07, -0.15, z]);
    const toe = reach > 0.05 ? [mix(hip[0], grip[0], reach), mix(hip[1], grip[1], reach)] : hip;
    ctx.strokeStyle = z > 0 ? "#c9736b" : "#9d5550";
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(...hip);
    ctx.lineTo(...toe);
    ctx.stroke();
    ctx.lineWidth = 0.013;
    for (const a of [-0.7, 0, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(...toe);
      ctx.quadraticCurveTo(toe[0] + sin(a) * 0.04, toe[1] + 0.012, toe[0] + sin(a) * 0.035, toe[1] + 0.034);
      ctx.stroke();
    }
  }
  if (!letter) return;

  // The sealed letter, hanging by its ribbon.
  ctx.save();
  ctx.translate(grip[0], grip[1] + 0.02);
  ctx.rotate(swing);
  const w = 0.5, h = 0.32, y = 0.13;
  ctx.strokeStyle = "#ffb45e";
  ctx.lineWidth = 0.011;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, y);
  ctx.lineTo(0, 0);
  ctx.lineTo(w * 0.3, y);
  ctx.stroke();
  const paper = ctx.createLinearGradient(-w / 2, y, w / 2, y + h);
  paper.addColorStop(0, "#f6f9fd");
  paper.addColorStop(1, "#c3d1e2");
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(-w / 2, y, w, h, 0.012);
  ctx.fill();
  ctx.strokeStyle = "rgba(40, 60, 95, 0.32)";
  ctx.lineWidth = 0.006;
  ctx.beginPath();
  ctx.moveTo(-w / 2, y + 0.004);
  ctx.lineTo(0, y + h * 0.56);
  ctx.lineTo(w / 2, y + 0.004);
  ctx.moveTo(-w / 2, y + h);
  ctx.lineTo(-w * 0.12, y + h * 0.47);
  ctx.moveTo(w / 2, y + h);
  ctx.lineTo(w * 0.12, y + h * 0.47);
  ctx.stroke();
  const wax = ctx.createRadialGradient(-0.015, y + h * 0.5, 0.005, 0, y + h * 0.54, 0.055);
  wax.addColorStop(0, "#f0a04b");
  wax.addColorStop(1, "#a9560c");
  ctx.fillStyle = wax;
  ctx.beginPath();
  ctx.arc(0, y + h * 0.54, 0.05, 0, PI * 2);
  ctx.fill();
  ctx.restore();
}

/* Short feathers that blend the body into the tail. */
function rump(ctx, cam) {
  for (const [x, len] of [[-0.5, 0.2], [-0.43, 0.19]]) {
    for (let i = 0; i < 7; i += 1) {
      const k = i / 3 - 1;
      const dir = unit([-1, -0.04, k * 0.34]);
      feather(ctx, cam, [x, 0.035 - Math.abs(k) * 0.05, k * 0.06], dir, [0, 1, 0], len, 0.05, 0.9 - Math.abs(k) * 0.08);
    }
  }
}

/* pose: { beat, spread, pitch, reach, letter, swing } */
export function drawDove(ctx, x, y, size, pose) {
  const cam = camera(pose.pitch, rad(-34), rad(13));
  ctx.save();
  ctx.translate(x, y + sin(pose.beat) * size * 0.045);
  ctx.scale(size, size);
  wing(ctx, cam, -1, pose.beat, pose.spread);
  tail(ctx, cam, pose.fan ?? 0);
  legs(ctx, cam, pose.reach, pose.letter, pose.swing);
  torso(ctx, cam);
  rump(ctx, cam);
  face(ctx, cam);
  wing(ctx, cam, 1, pose.beat, pose.spread);
  ctx.restore();
}
