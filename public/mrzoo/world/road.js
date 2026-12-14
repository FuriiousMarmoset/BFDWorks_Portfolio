// road.js: the strip. A 90s arcade road drawn the way those games drew it: a looping track of short
// segments projected toward a horizon, filled row by row in whole pixels (light/dark alternating segments, rumble
// strips, lane dashes), palms and lamp posts scaled by depth, the striped sunset sun sitting on the horizon, the sea
// along the left, and the lion's car at the bottom, swaying into the curves. It loops forever: the track is a ring.
import { RAMP, PAL, nearest, hex, bayer, rng, loadImage, pixelCanvas } from './paint.js';

const C = (h) => `rgb(${hex(h).join(',')})`;

export async function makeRoad(opt) {
  const W = opt.w ?? 384, H = opt.h ?? 176, HY = opt.horizon ?? 66;        // art px; HY = horizon row
  const { c, ctx } = pixelCanvas(W, H);
  const car = await loadImage(opt.car);
  const palms = await Promise.all((opt.palms ?? []).map(loadImage));

  // the track: N segments in a ring, gentle Miami curves, palms on both sides
  const N = 480, SEG = 1, DRAW = 140, ZNEAR = 1.6, HALF = opt.roadHalf ?? 150;  // HALF = road half-width at the bottom row
  const r = rng(opt.seed ?? 7);
  const segs = [];
  const curveAt = (i) => {
    const t = i / N * Math.PI * 2;
    return 0.0011 * Math.sin(t * 2) + 0.0008 * Math.sin(t * 5 + 1.3);       // world-x per segment², sums to a loop
  };
  for (let i = 0; i < N; i++) {
    const s = { i, curve: curveAt(i), sprites: [] };
    if (i % 6 === 0) s.sprites.push({ img: palms.length ? palms[(i / 6) % palms.length] : null, off: -1.55 - r() * 0.5, h: 120 });
    if (i % 6 === 3) s.sprites.push({ img: palms.length ? palms[((i + 3) / 6 + 1) % palms.length] : null, off: 1.6 + r() * 0.5, h: 120 });
    if (i % 12 === 9) s.sprites.push({ lamp: true, off: 1.25, h: 70 });
    segs.push(s);
  }

  const col = {
    roadA: C('#3B3540'), roadB: C('#34303B'),
    rumbleA: C('#FF00FF'), rumbleB: C('#FFF4DA'),
    lane: C('#FFF4DA'),
    sandA: C('#E94B64'), sandB: C('#D6338A'),
    walkA: C('#45195E'), walkB: C('#2A1240'),
    seaA: C('#0A3E8C'), seaB: C('#151B45'), glint: C('#FDD864'),
    lamp: C('#3A0F1A'), lampLit: C('#FFB3EA'),
  };
  const sunStops = ['#FDD864', '#FDAD30', '#FA7D4D', '#E94B64', '#D6338A'].map(C);
  const city = (() => {           // a distant skyline sliver on the right of the horizon, drawn once
    const out = []; let x = W * 0.58;
    while (x < W) { const w = 4 + (r() * 9 | 0), h = 6 + (r() * 22 | 0); out.push([x | 0, w, h, r()]); x += w + (r() * 2 | 0); }
    return out;
  })();

  let pos = 0, frame = 0, sway = 0;
  const speed = opt.speed ?? 26;   // segments per second

  function sun() {
    const R = opt.sunR ?? 44, cx = W / 2, cy = HY - 2;
    for (let y = cy - R; y < HY; y++) {
      const dy = y - cy, half = Math.sqrt(Math.max(0, R * R - dy * dy)) | 0;
      const t = (y - (cy - R)) / R;                    // 0 at the top, ~1 at the horizon
      if (t > 0.45) { const band = (y - (cy - R * 0.55)) ; const per = 6, gap = 1 + (t - 0.45) * 6; if ((band % per) < gap) continue; }
      const k = Math.min(sunStops.length - 1, Math.floor(t * sunStops.length));
      ctx.fillStyle = sunStops[k]; ctx.fillRect(cx - half, y, half * 2, 1);
    }
  }

  function horizon() {
    // the far city on the right, dark violet with a few lit windows
    for (const [x, w, h, s] of city) {
      ctx.fillStyle = C('#2A1240'); ctx.fillRect(x, HY - h, w, h);
      if (s > 0.5) { ctx.fillStyle = C(s > 0.8 ? '#00E8FF' : '#FF6FD2'); ctx.fillRect(x + 1, HY - h + 2, 1, 1); ctx.fillRect(x + w - 2, HY - h + 5, 1, 1); }
    }
  }

  function draw(dt) {
    frame++;
    ctx.clearRect(0, 0, W, H);
    sun(); horizon();
    const base = Math.floor(pos) % N, pct = pos - Math.floor(pos);
    let x = 0, dx = -segs[base].curve * pct;
    let maxy = H;
    const proj = [];
    for (let n = 0; n < DRAW; n++) {
      const s = segs[(base + n) % N];
      const z1 = n - pct + ZNEAR, z2 = z1 + SEG;
      const k1 = ZNEAR / z1, k2 = ZNEAR / z2;
      const x1 = x, x2 = x + dx; x += dx; dx += s.curve * 60;
      const y1 = Math.round(HY + (H - HY) * k1), y2 = Math.round(HY + (H - HY) * k2);
      proj.push({ s, k: k1, x: x1, y: y1 });
      if (y2 >= maxy) continue;
      const light = ((s.i >> 1) & 1) === 0;
      for (let y = Math.min(y1, maxy) - 1; y >= y2; y--) {
        const t = y1 === y2 ? 0 : (y1 - y) / (y1 - y2);
        const k = k1 + (k2 - k1) * t, cx = W / 2 + (x1 + (x2 - x1) * t) * HALF * k * 2.2 - (opt.camX ?? 0) * HALF * k;
        const w = HALF * k, ry = y;
        // the sides: sand on the left, the sidewalk on the right, the sea near the horizon on the left
        const far = k < 0.16;
        ctx.fillStyle = far ? ((bayer(0, ry) < k * 6) ? col.sandB : col.seaA) : (light ? col.sandA : col.sandB);
        ctx.fillRect(0, ry, Math.max(0, Math.round(cx - w * 1.18)), 1);
        if (far && ((ry + frame) % 7 === 0)) { ctx.fillStyle = col.glint; ctx.fillRect(Math.round(W / 2 - 30 + Math.sin(ry * 3 + frame * 0.2) * 20), ry, 3, 1); }
        ctx.fillStyle = light ? col.walkA : col.walkB;
        ctx.fillRect(Math.round(cx + w * 1.18), ry, W, 1);
        ctx.fillStyle = light ? col.rumbleA : col.rumbleB;
        ctx.fillRect(Math.round(cx - w * 1.18), ry, Math.round(w * 2.36), 1);
        ctx.fillStyle = light ? col.roadA : col.roadB;
        ctx.fillRect(Math.round(cx - w), ry, Math.round(w * 2), 1);
        if (light) { ctx.fillStyle = col.lane; const lw = Math.max(1, Math.round(w * 0.035)); ctx.fillRect(Math.round(cx - w * 0.36 - lw / 2), ry, lw, 1); ctx.fillRect(Math.round(cx + w * 0.36 - lw / 2), ry, lw, 1); }
      }
      maxy = Math.min(maxy, y2);
    }
    // roadside sprites, far to near
    for (let n = proj.length - 1; n >= 0; n--) {
      const p = proj[n]; if (p.k > 1.05) continue;
      for (const sp of p.s.sprites) {
        const cx = W / 2 + p.x * HALF * p.k * 2.2 - (opt.camX ?? 0) * HALF * p.k + sp.off * HALF * p.k;
        const h = Math.round(sp.h * p.k * 1.15);
        if (h < 2) continue;
        if (sp.lamp) {
          ctx.fillStyle = col.lamp; ctx.fillRect(Math.round(cx), p.y - h, Math.max(1, Math.round(h / 24)), h);
          ctx.fillStyle = col.lampLit; ctx.fillRect(Math.round(cx) - Math.max(1, h / 14 | 0), p.y - h, Math.max(2, h / 7 | 0), Math.max(1, h / 20 | 0));
        } else if (sp.img) {
          const w = Math.round(sp.img.width * h / sp.img.height);
          ctx.drawImage(sp.img, Math.round(cx - w / 2), p.y - h, w, h);
        }
      }
    }
    // the lion's car: drifts against the curve, bounces a pixel on every few frames
    const curve = segs[(base + 6) % N].curve;
    sway += ((-curve * 9000) - sway) * Math.min(1, dt * 3);
    const bob = (frame >> 2) & 1;
    const cw = car.width, chh = car.height;
    ctx.drawImage(car, Math.round(W / 2 - cw / 2 + sway), H - chh - 3 + bob);
    pos = (pos + speed * dt) % N;
  }
  draw(0);
  return { canvas: c, w: W, h: H, tick: draw };
}
