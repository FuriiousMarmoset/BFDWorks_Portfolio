// sign.js: the "Be Brave" rooftop sign's lighting. Built each frame from pre-rendered art (all at 2x the art grid):
//   dark   the sign switched off (sign_bebrave_off.png)
//   trace  a pen of light runs along the neon line inside the letters, left to right, letter by letter
//          (sign_bebrave_order.png: the step that lights each pixel), each letter's face flickering on just behind it
//   bling  a flash, a glint sweeping across the letters, the star bursting with rays
//   lit    the sign breathing (sign_bebrave.png + its bloom, sign_bebrave_glow.png, screen-blended)
//   then a flicker, dark, and again. Reduce Motion: lit and still.
// The sign is gold, and sparkles twinkle on its letters: four-point pixel stars that open and close on lit pixels,
// a few behind the pen as it traces, more while it holds, a shower at the bling.
import { loadImage, bayer } from './paint.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
// how much light the sign is throwing right now (0 dark .. ~1.3 at the bling), for whatever it lights (lionsit.js)
export const signLight = { v: 0.9 };
const clamp01 = (u) => Math.min(1, Math.max(0, u));
const inOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

export async function makeSign(d) {
  const [lit, off, ord, glow] = await Promise.all([d.src, d.off, d.order, d.glow].map(loadImage));
  const meta = await (await fetch(d.meta)).json();
  const W = lit.width, H = lit.height, res = d.res ?? 2, N = meta.steps, [SX, SY] = meta.star;
  const read = (im) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, W, H).data; };
  const L = read(lit), O = read(off), Q = read(ord);
  // every neon pixel: its index, the step that lights it, whether it's on the tube; and where the pen is at each step
  const litJ = [], stepX = new Float32Array(N + 1), stepY = new Float32Array(N + 1);
  for (let j = 0; j < W * H; j++) {
    const o = Q[j * 4] * 256 + Q[j * 4 + 1]; if (!o) continue;
    const isTube = Q[j * 4 + 2] > 0; litJ.push(j, o, isTube ? 1 : 0);
    if (isTube) { stepX[o] = j % W; stepY[o] = (j / W) | 0; }
  }
  for (let o = 1; o <= N; o++) if (!stepX[o] && !stepY[o]) { stepX[o] = stepX[o - 1]; stepY[o] = stepY[o - 1]; }

  const wrap = document.createElement('div');
  wrap.setAttribute('aria-hidden', 'true'); wrap.style.isolation = 'isolate';
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  base.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
  const gcv = document.createElement('canvas'); gcv.width = W; gcv.height = H;
  gcv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:auto;mix-blend-mode:screen';
  wrap.append(base, gcv);
  const bx = base.getContext('2d'), gx = gcv.getContext('2d'), img = bx.createImageData(W, H), out = img.data;

  // the clock (seconds)
  const DARK = 1.4, TRACE = 3.4, BLING = 1.1, HOLD = 6.5, FLICK = 0.7;
  const T1 = DARK, T2 = T1 + TRACE, T3 = T2 + BLING, T4 = T3 + HOLD, CYCLE = T4 + FLICK;
  const FACE_LAG = 30, FADE = 70;     // steps: a face lights just behind the pen, over a short flicker
  let t = reduce.matches ? T3 + 1 : 0, flickOn = true;
  const sparks = [];
  const plot = (x, y, r, g, b) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const q = (y * W + x) * 4; out[q] = r; out[q + 1] = g; out[q + 2] = b; out[q + 3] = 255; };

  function draw(dt = 0) {
    const k = reduce.matches ? T3 + 1 : t % CYCLE;
    const n = k < T1 ? 0 : k < T2 ? Math.round(inOut((k - T1) / TRACE) * N) : N;
    let on = k >= T1;
    if (k >= T4) { if (Math.random() < 0.35) flickOn = !flickOn; on = flickOn && k < T4 + FLICK * 0.8; }
    const bling = k >= T2 && k < T3 ? (k - T2) / BLING : -1;
    const flash = bling >= 0 ? Math.max(0, 1 - bling / 0.3) : 0;
    const glint = bling >= 0 ? -30 + bling * (W + 90) : -1e9;
    out.set(O);
    signLight.v = !on ? 0.06 : k < T2 ? 0.1 + 0.85 * (n / N) : bling >= 0 ? 0.95 + flash * 0.45 : 0.82 + 0.13 * Math.sin((k - T3) * 1.4);
    if (on) {
      const faceN = k >= T2 ? N : n - FACE_LAG;
      for (let i = 0; i < litJ.length; i += 3) {
        const j = litJ[i], o = litJ[i + 1], tb = litJ[i + 2], x = j % W, y = (j / W) | 0;
        let show = o <= faceN;
        if (show && k < T2 && o > faceN - FADE) show = bayer(x, y) < (faceN - o) / FADE && Math.random() > 0.08;   // flickering on
        if (!show && tb && o <= n) show = true;                                   // the tube itself, as the pen passes
        if (!show) continue;
        const q = j * 4;
        let r = L[q], g = L[q + 1], b = L[q + 2];
        if (tb && k < T2 && o > n - 26) { r = 255; g = 250; b = 228; }          // the pen's hot trail
        let wv = flash * 0.55;
        const gd = Math.abs(x + y * 0.55 - glint); if (gd < 7) wv = Math.max(wv, 0.85 * (1 - gd / 7));
        if (wv > 0) { r += (255 - r) * wv; g += (255 - g) * wv; b += (255 - b) * wv; }
        out[q] = r; out[q + 1] = g; out[q + 2] = b; out[q + 3] = 255;
      }
    }
    // the sparkles: spawned on lit pixels (behind the pen while it traces), each a four-point star opening and closing
    if (on && dt > 0) {
      const rate = k < T2 ? 4 : bling >= 0 ? 40 : 7;
      for (let m = 0; m < 3; m++) if (Math.random() < (rate * dt) / 3) {
        const i = ((Math.random() * (litJ.length / 3)) | 0) * 3;
        if (k < T2 && litJ[i + 1] > n - FACE_LAG) continue;
        const j = litJ[i]; sparks.push({ x: j % W, y: (j / W) | 0, age: 0, life: 0.45 + Math.random() * 0.5, size: 2 + (Math.random() * 3.5) | 0 });
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i]; sp.age += dt; if (sp.age > sp.life || !on) { sparks.splice(i, 1); continue; }
      const u = sp.age / sp.life, arm = Math.round(sp.size * Math.sin(Math.PI * u));
      plot(sp.x, sp.y, 255, 255, 255);
      for (let d = 1; d <= arm; d++) {
        const c = d < arm ? [255, 248, 220] : [255, 214, 110];
        plot(sp.x + d, sp.y, ...c); plot(sp.x - d, sp.y, ...c); plot(sp.x, sp.y + d, ...c); plot(sp.x, sp.y - d, ...c);
      }
      if (arm >= 3) { plot(sp.x + 1, sp.y + 1, 255, 240, 190); plot(sp.x - 1, sp.y - 1, 255, 240, 190); plot(sp.x + 1, sp.y - 1, 255, 240, 190); plot(sp.x - 1, sp.y + 1, 255, 240, 190); }
    }
    bx.putImageData(img, 0, 0);
    // the bloom: only where the sign is lit, then breathing; the pen's head and the star's burst on top
    gx.clearRect(0, 0, W, H);
    if (!on) return;
    let ga = 0.95;
    if (k >= T3 && k < T4) ga = 0.8 + 0.15 * Math.sin((k - T3) * 1.4);
    if (bling >= 0) ga = Math.min(1, 0.9 + flash * 0.3);
    gx.save();
    if (k < T2) { gx.beginPath(); gx.rect(0, 0, stepX[Math.max(1, n)] + 14, H); gx.clip(); }
    gx.globalAlpha = ga; gx.drawImage(glow, 0, 0, W, H); gx.restore();
    if (k >= T1 && k < T2 && n > 0) {
      const px = stepX[n], py = stepY[n], rg = gx.createRadialGradient(px, py, 0, px, py, 10);
      rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,214,120,0.85)'); rg.addColorStop(1, 'rgba(255,170,60,0)');
      gx.globalAlpha = 1; gx.fillStyle = rg; gx.fillRect(px - 10, py - 10, 20, 20);
    }
    for (const sp of sparks) {                                                  // each sparkle's little bloom
      const u = sp.age / sp.life, a = Math.sin(Math.PI * u) * 0.7, rad = 3 + sp.size * 1.6;
      const rg = gx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, rad); rg.addColorStop(0, `rgba(255,236,170,${a})`); rg.addColorStop(1, 'rgba(255,190,70,0)');
      gx.globalAlpha = 1; gx.fillStyle = rg; gx.fillRect(sp.x - rad, sp.y - rad, rad * 2, rad * 2);
    }
    if (bling >= 0) {                                                           // the star bursts
      const u = bling, len = 8 + 34 * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2), a = Math.max(0, 1 - u * 1.1);
      gx.save(); gx.translate(SX, SY); gx.globalAlpha = a; gx.strokeStyle = '#FFF8E6'; gx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4, L2 = i % 2 ? len * 0.55 : len;
        gx.lineWidth = i % 2 ? 1 : 2; gx.beginPath(); gx.moveTo(Math.cos(ang) * 3, Math.sin(ang) * 3); gx.lineTo(Math.cos(ang) * L2, Math.sin(ang) * L2); gx.stroke();
      }
      const rg = gx.createRadialGradient(0, 0, 0, 0, 0, 16 + 10 * u); rg.addColorStop(0, 'rgba(255,255,255,0.95)'); rg.addColorStop(1, 'rgba(255,180,60,0)');
      gx.fillStyle = rg; gx.fillRect(-30, -30, 60, 60); gx.restore();
    }
  }
  draw();
  return { canvas: wrap, w: W / res, h: H / res, tick(dt) { if (reduce.matches) return; t += dt; draw(dt); } };
}
