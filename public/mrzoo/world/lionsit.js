// lionsit.js: the lion on the Be Brave sign. He sits on the crest of the "B" of Brave, legs dangling over its
// front, smoking, bored, watching the night pass. His loop plays only now and then: between plays he holds still
// on its first frame (the loop's first frame is its last, so it never hitches) for a random 3 to 10 s. A thin
// wisp of white pixel smoke rises off the cigarette's tip in spells, drifting and curling, a little thicker just
// after a play (the drag). The lion is graded into the night's shadow (lionsit_sheet.webp) with the sign's pink
// light added over him (lionsit_light.webp) as bright as the sign is right then (sign.js signLight).
// Reduce Motion: he sits still.
import { loadImage } from './paint.js';
import { signLight } from './sign.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const rand = (a, b) => a + Math.random() * (b - a);

export async function makeLionSit(d) {
  const meta = await (await fetch(d.meta)).json();
  const [sheet, light, day, hot] = await Promise.all([d.sheet, d.light, d.day, d.hot].map((u) => (u ? loadImage(u) : null)));
  const res = meta.res ?? 2, FW = meta.w, FH = meta.h, N = meta.frames, fps = meta.fps, tips = meta.tips;
  const SIDE = 16, UP = 40;                                   // sheet px of room for the smoke: each side, above
  const W = FW + 2 * SIDE, H = FH + UP;
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.setAttribute('aria-hidden', 'true');
  c.style.imageRendering = 'pixelated';
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  let t = 0, playing = false, pt = 0, wait = rand(2, 5), puff = 0, frame = 0, smoking = true, spell = rand(2.5, 6), glow = 0.9;
  const wisps = [];
  function tick(dt) {
    t += dt;
    if (!reduce.matches) {
      if (playing) { pt += dt; frame = Math.floor(pt * fps); if (frame >= N) { playing = false; frame = 0; wait = rand(3, 10); puff = 1.6; } }
      else if ((wait -= dt) <= 0) { playing = true; pt = 0; }
      // the smoke: one fleck now and then off the tip (more just after a drag), rising, swaying, thinning out
      // the smoke comes in spells: a few seconds rising, a few seconds not (a drag always starts one)
      if ((spell -= dt) <= 0) { smoking = !smoking; spell = smoking ? rand(2.5, 6) : rand(1.5, 5); }
      if (puff > 0 && !smoking) { smoking = true; spell = rand(2.5, 5); }
      const tip = tips[frame] || tips[0], rate = smoking ? 12 + (puff > 0 ? 24 : 0) : 0;
      puff = Math.max(0, puff - dt);
      if (Math.random() < rate * dt) wisps.push({ x: SIDE + tip[0] - 1, y: UP + tip[1] - 1, vx: rand(-1.5, 1.5), vy: rand(-9, -6), age: 0, life: rand(2.2, 3.6), ph: rand(0, 6.3) });
    }
    x.clearRect(0, 0, W, H);
    x.drawImage(sheet, frame * FW, 0, FW, FH, SIDE, UP, FW, FH);
    // the sign's light on him, as bright as the sign is now (eased a touch, so its flicker reads as light)
    glow += (Math.min(1.4, signLight.v) - glow) * Math.min(1, dt * 10);
    const src = (im) => [im, frame * FW, 0, FW, FH, SIDE, UP, FW, FH];
    if (day && hot) {
      // As the sign comes on he goes from the night's shadow to his own colours (lionsit_day), and where he's nearest
      // it, his legs on the letters, the light blows him out (lionsit_hot, added, plus a little pixel bloom past his
      // edge); the bling flares it. Sign off: back in the dark. K scales all of it.
      const K = 0.5, lit = Math.min(1, Math.max(0, (glow - 0.08) / 0.55)), flare = Math.max(0, glow - 0.95);
      if (lit > 0.01) {
        x.globalAlpha = lit * K; x.drawImage(...src(day));
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = Math.min(1, (lit * 0.9 + flare * 0.9) * K); x.drawImage(...src(hot));
        x.filter = 'blur(1.5px)'; x.globalAlpha = Math.min(1, (lit * 0.55 + flare) * K); x.drawImage(...src(hot)); x.filter = 'none';
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      }
    } else if (glow > 0.02) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, glow); x.drawImage(...src(light)); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    // the smoke over him (it rises past his mane), then the ember
    for (let i = wisps.length - 1; i >= 0; i--) {
      const w = wisps[i]; w.age += dt; if (w.age > w.life) { wisps.splice(i, 1); continue; }
      w.x += (w.vx + Math.sin(w.age * 1.7 + w.ph) * 2.2) * dt; w.y += w.vy * dt; w.vy *= 1 - 0.25 * dt;
      const u = w.age / w.life, sz = u < 0.4 ? 1 : 2;           // fine flecks: a wisp, not a cloud
      x.globalAlpha = 0.7 * Math.pow(1 - u, 0.8); x.fillStyle = u < 0.3 ? '#FFFFFF' : '#E6E6EE';
      x.fillRect(Math.round(w.x), Math.round(w.y), sz, sz);
    }
    x.globalAlpha = 1;
    const tp = tips[frame] || tips[0];                       // the tip's ember, flickering
    x.fillStyle = Math.sin(t * 9) > -0.3 ? '#FF7A2E' : '#FFB25A'; x.fillRect(SIDE + tp[0], UP + tp[1], 1, 1);
  }
  tick(0);
  return { canvas: c, w: W / res, h: H / res, ox: SIDE / res, oy: UP / res, tick };
}
