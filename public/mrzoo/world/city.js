// city.js: the city drawn in code. Every far plane is generated here on the art grid, so heights vary, nothing is
// posterized, and the farther a plane is the darker it gets, sinking into the night sky. Between the planes, haze
// and smoke drift at different speeds; tiny flying craft cross at several depths; a train runs on an elevated track.
//   skyline  a row of buildings: random widths and heights, occasional towers, setbacks, spires, antennas with
//            blinking red beacons, window grids (a few flicker), neon strips, water tanks, rim light
//   haze     a band of dithered fog that drifts sideways
//   smoke    plumes rising from rooftops and drifting off
//   craft    the little rectangles with a nose light and a dotted light trail, sized by depth
//   train    an elevated track with pillars and a lit train that crosses now and then
import { hex, bayer, rng, pixelCanvas } from './paint.js';

const mixc = (a, b, k) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k));
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function makeSkyline(d, W) {
  const H = d.h, feet = d.feet ?? H;
  const { c, ctx } = pixelCanvas(W, H);
  const base = pixelCanvas(W, H), b = base.ctx;
  const img = b.createImageData(W, H), px = img.data;
  const r = rng(d.seed ?? 1);
  const body = hex(d.body), sky = hex(d.sky ?? '#07061A');
  const wins = (d.windows ?? ['#FDAD30', '#FFB3EA', '#9DF6FF']).map(hex).map((w) => mixc(body, w, d.winBright ?? 0.6));
  const neons = (d.neons ?? ['#FF6FD2', '#00E8FF', '#FDD864']).map(hex).map((n) => mixc(body, n, d.neonBright ?? 0.8));
  const rim = d.rim ? mixc(body, hex(d.rim), d.rimK ?? 0.35) : null;
  const put = (x, y, col, a = 255) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = a; };
  const rect = (x0, y0, w, h, col) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, col); };
  const beacons = [], flick = [];
  const [hmin, hmax] = d.heights, [wmin, wmax] = d.widths;
  const [sx, sy, ww, wh] = d.win ?? [2, 3, 1, 1];

  let x = -Math.round(r() * wmax);
  while (x < W) {
    const w = Math.round(wmin + r() * (wmax - wmin));
    let h = Math.round(hmin + (hmax - hmin) * Math.pow(r(), d.skew ?? 1.5));
    if (r() < (d.tall ?? 0.14)) h = Math.round(h + (d.tallExtra ?? 50) * (0.5 + 0.5 * r()));
    const top = feet - h;
    const col = mixc(body, r() < 0.5 ? sky : mixc(body, [255, 255, 255], 0.06), r() * 0.35);
    rect(x, top, w, h, col);
    // the roof: setback, spire, slant, or flat with antennas and tanks
    const roof = r(), cx = x + Math.floor(w / 2);
    if (roof < 0.28 && w > 6) {
      const w2 = Math.max(3, Math.round(w * (0.4 + r() * 0.3))), h2 = 3 + Math.round(r() * (d.setback ?? 10));
      rect(cx - Math.floor(w2 / 2), top - h2, w2, h2, col);
      if (r() < 0.5) { const s = 4 + Math.round(r() * 14); rect(cx, top - h2 - s, 1, s, col); beacons.push([cx, top - h2 - s]); }
    } else if (roof < 0.42) {
      const s = 6 + Math.round(r() * (d.spire ?? 22)); rect(cx, top - s, 1, s, col);
      if (w > 4) rect(cx - 1, top - Math.round(s * 0.35), 3, 2, col);
      beacons.push([cx, top - s]);
    } else if (roof < 0.54 && w > 5) {
      for (let i = 1; i <= Math.floor(w / 2); i++) rect(x + i, top - i, Math.max(1, w - 2 * i), 1, col);
    } else {
      if (r() < 0.6) { const s = 3 + Math.round(r() * 8), ax = x + 1 + Math.round(r() * (w - 3)); rect(ax, top - s, 1, s, col); if (r() < 0.6) beacons.push([ax, top - s]); }
      if (d.tanks && r() < d.tanks && w > 6) { const tx = x + 1 + Math.round(r() * (w - 5)); rect(tx, top - 4, 4, 3, col); rect(tx + 1, top - 1, 1, 1, col); rect(tx + 3, top - 1, 1, 1, col); }
    }
    if (rim && r() < (d.rimP ?? 0.5)) rect(x + w - 1, top, 1, h, rim);
    // windows: floors lit together more often than not, a few that flicker
    const litB = (d.lit ?? 0.2) * (0.4 + r() * 1.2);
    for (let wy = top + 2; wy < feet - 1; wy += sy) {
      const floorLit = r() < 0.55 ? litB * 1.8 : litB * 0.3;
      const wc = wins[(r() * wins.length) | 0];
      for (let wx = x + 1; wx < x + w - ww; wx += sx) {
        if (r() < floorLit) { rect(wx, wy, ww, wh, wc); if (r() < (d.flicker ?? 0.03)) flick.push([wx, wy, ww, wh, wc, col]); }
        else if (d.unlit) rect(wx, wy, ww, wh, mixc(col, [255, 255, 255], d.unlit));
      }
    }
    // a neon strip, with a dithered glow
    if (r() < (d.neon ?? 0)) {
      const nc = neons[(r() * neons.length) | 0], nh = 6 + Math.round(r() * 14), nw = r() < 0.5 ? 1 : 2;
      const nx = r() < 0.5 ? x + 1 : x + w - 1 - nw, ny = top + 3 + Math.round(r() * Math.max(1, h - nh - 6));
      for (let yy = ny - 2; yy < ny + nh + 2; yy++) for (let xx = nx - 2; xx < nx + nw + 2; xx++) if (bayer(xx, yy) < 0.35) put(xx, yy, mixc(col, nc, 0.45));
      rect(nx, ny, nw, nh, nc);
    }
    x += w + (r() < (d.gap ?? 0.25) ? Math.round(1 + r() * (d.gapW ?? 6)) : 0);
  }
  b.putImageData(img, 0, 0);
  const red = hex(d.beacon ?? '#FF4646'), ph = beacons.map(() => r() * 4), rate = beacons.map(() => 0.3 + r() * 0.35);
  const fstate = flick.map(() => true);
  let t = 0;
  function draw(dt) {
    t += dt;
    ctx.clearRect(0, 0, W, H); ctx.drawImage(base.c, 0, 0);
    beacons.forEach(([bx, by], i) => {
      const k = (t * rate[i] + ph[i]) % 1; if (k > 0.25) return;
      ctx.fillStyle = css(red, (d.beaconA ?? 1) * (k < 0.12 ? 1 : (0.25 - k) / 0.13)); ctx.fillRect(bx, by, 1, 1);
    });
    flick.forEach((f, i) => {
      if (Math.random() < 0.02) fstate[i] = !fstate[i];
      if (!fstate[i]) { ctx.fillStyle = css(f[5]); ctx.fillRect(f[0], f[1], f[2], f[3]); }
    });
  }
  draw(0);
  return { canvas: c, h: H, tick: draw };
}

export function makeHaze(d, W) {
  const H = d.h, { c, ctx } = pixelCanvas(W, H), img = ctx.createImageData(W, H), px = img.data;
  const col = hex(d.color ?? '#2A1A5C'), dens = d.density ?? 0.4, v = d.speed ?? 2, f = d.scale ?? 1;
  let t = (d.seed ?? 0) * 13;
  function draw(dt) {
    t += dt; px.fill(0);
    const off = t * v;
    for (let y = 0; y < H; y++) {
      const yy = y / H, prof = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, yy))), d.soft ?? 1.2);
      for (let x = 0; x < W; x++) {
        const n = 0.55 + 0.25 * Math.sin((x + off) * 0.045 * f + y * 0.21) + 0.2 * Math.sin((x * 0.62 - off * 1.4) * 0.028 * f + y * 0.09 + 1.7);
        if (bayer(x, y) < prof * n * dens) { const o = (y * W + x) * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = d.alpha ?? 200; }
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  draw(0);
  return { canvas: c, h: H, tick: draw };
}

export function makeSmoke(d, W) {
  const H = d.h, { c, ctx } = pixelCanvas(W, H), img = ctx.createImageData(W, H), px = img.data;
  const col = hex(d.color ?? '#4A3A7A'), r = rng(d.seed ?? 9);
  const src = d.sources ?? [[60, H - 10], [210, H - 20], [330, H - 6]];
  const puffs = [], next = src.map(() => r() * 2);
  let t = 0;
  function draw(dt) {
    t += dt; px.fill(0);
    src.forEach(([sx, sy], i) => { if (t > next[i]) { next[i] = t + 0.5 + r() * 0.8; puffs.push({ x: sx + r() * 2, y: sy, rad: 1.5, vy: -(2.5 + r() * 2.5), vx: (d.wind ?? 1.5) * (0.6 + r() * 0.8), age: 0, life: 7 + r() * 5 }); } });
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.age += dt; if (p.age > p.life) { puffs.splice(i, 1); continue; }
      p.y += p.vy * dt; p.x += p.vx * dt; p.rad += 0.9 * dt;
      const a = (1 - p.age / p.life) * (d.density ?? 0.55);
      const R = p.rad;
      for (let y = Math.floor(p.y - R); y <= p.y + R; y++) for (let x = Math.floor(p.x - R); x <= p.x + R; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const dd = ((x - p.x) ** 2 + (y - p.y) ** 2) / (R * R); if (dd > 1) continue;
        if (bayer(x, y) < a * (1 - dd * 0.7)) { const o = (y * W + x) * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 220; }
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  draw(0);
  return { canvas: c, h: H, tick: draw };
}

// the little rectangle with dots, sized by depth
const SIZES = { far: { w: 4, h: 1, trail: 5 }, mid: { w: 7, h: 2, trail: 9 }, near: { w: 10, h: 3, trail: 15 } };
export function makeCraft(d, W) {
  const H = d.h, { c, ctx } = pixelCanvas(W, H), r = rng(d.seed ?? 23), S = SIZES[d.size ?? 'mid'];
  const hull = hex(d.hull ?? '#151B45'), lights = (d.lights ?? ['#FF6FD2', '#00E8FF', '#FDD864']).map(hex);
  const dim = d.dim ?? 1, [v0, v1] = d.speed ?? [12, 40];
  const spawn = (k, first) => {
    k.dir = r() < 0.5 ? 1 : -1; k.v = (v0 + r() * (v1 - v0)) * k.dir; k.y = Math.round(r() * (H - 3));
    k.x = first ? r() * W : (k.dir > 0 ? -S.w - S.trail - r() * 80 : W + S.trail + r() * 80); k.c = lights[(r() * lights.length) | 0];
  };
  const ks = Array.from({ length: d.count ?? 6 }, () => { const k = {}; spawn(k, true); return k; });
  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    for (const k of ks) {
      k.x += k.v * dt;
      if ((k.dir > 0 && k.x > W + S.w + S.trail) || (k.dir < 0 && k.x < -S.w - S.trail)) spawn(k, false);
      const x = Math.round(k.x), y = k.y, dir = k.dir;
      ctx.fillStyle = css(hull, dim); ctx.fillRect(x, y, S.w, S.h);
      if (S.h > 2) { ctx.fillStyle = css(mixc(hull, k.c, 0.5), dim); for (let i = 2; i < S.w - 2; i += 2) ctx.fillRect(x + i, y + 1, 1, 1); }   // window dots
      ctx.fillStyle = css(k.c, dim); ctx.fillRect(dir > 0 ? x + S.w : x - 1, y, 1, Math.max(1, S.h - 1));
      for (let j = 1; j <= S.trail; j++) if (bayer(j, y) < 1 - j / (S.trail + 1)) ctx.fillRect(dir > 0 ? x - j : x + S.w - 1 + j, y + S.h - 1, 1, 1);
    }
  }
  draw(0);
  return { canvas: c, h: H, tick: draw };
}

export function makeTrain(d, W) {
  const H = d.h, { c, ctx } = pixelCanvas(W, H), base = pixelCanvas(W, H), b = base.ctx, r = rng(d.seed ?? 4);
  const ty = d.track ?? Math.round(H * 0.35), beam = hex(d.beam ?? '#1C1748'), hi = hex(d.beamHi ?? '#3A2C78');
  b.fillStyle = css(beam); b.fillRect(0, ty, W, 2); b.fillStyle = css(hi); b.fillRect(0, ty, W, 1);
  for (let x = (r() * 20) | 0; x < W; x += d.pillars ?? 38) { b.fillStyle = css(beam); b.fillRect(x, ty + 2, 2, H - ty - 2); b.fillRect(x - 1, ty + 2, 4, 1); }
  const n = d.cars ?? 4, cw = d.carW ?? 15, ch = d.carH ?? 4, gap = 1, len = n * (cw + gap);
  const bodyC = hex(d.body ?? '#2E2A64'), topC = hex(d.top ?? '#4A4290'), win = (d.windows ?? ['#9DF6FF', '#FDD864']).map(hex), head = hex('#FFF4DA');
  let x = -len - 10, dir = 1, wait = d.first ?? (1.5 + r() * 3), t = 0;
  const v = d.speed ?? 24;
  function draw(dt) {
    t += dt; ctx.clearRect(0, 0, W, H);
    if (wait > 0) { wait -= dt; } else {
      x += v * dir * dt;
      if ((dir > 0 && x > W + 10) || (dir < 0 && x < -len - 10)) { const [w0, w1] = d.wait ?? [6, 16]; dir = -dir; wait = w0 + r() * (w1 - w0); x = dir > 0 ? -len - 10 : W + 10; }
    }
    // the train rides on top of the beam
    if (wait <= 0) {
      const X = Math.round(x);
      for (let i = 0; i < n; i++) {
        const cx = X + i * (cw + gap), y0 = ty - ch;
        ctx.fillStyle = css(bodyC); ctx.fillRect(cx, y0, cw, ch);
        ctx.fillStyle = css(topC); ctx.fillRect(cx, y0, cw, 1);
        for (let wx = cx + 2; wx < cx + cw - 1; wx += 2) { ctx.fillStyle = css(win[(((i + wx) % win.length) + win.length) % win.length]); ctx.fillRect(wx, y0 + 1, 1, ch - 2); }
      }
      // the nose: a headlight and a short dithered beam ahead of it
      const nx = dir > 0 ? X + len - gap : X - 1;
      ctx.fillStyle = css(head); ctx.fillRect(nx, ty - 2, 1, 1);
      for (let j = 1; j < 10; j++) if (bayer(j, ty - 2) < 1 - j / 10) { ctx.fillStyle = css(head, 0.5); ctx.fillRect(nx + dir * j, ty - 2, 1, 1); }
    }
    ctx.drawImage(base.c, 0, 0);
  }
  draw(0);
  return { canvas: c, h: H, tick: draw };
}
