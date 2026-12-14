// holo.js: the giant hologram: an original character leaning in to look at the site, a loop played forward then
// back so it loops (holo.mp4/webm, same origin so its pixels can be read). Each frame is redrawn as a hologram on
// the world's grid: skin through the magenta ramp, hair through the cyan ramp, the house dither, black dropped out,
// every other row thinned for scanlines, a flicker, and now and then a small glitch.
// She stands in the bay. Her shoulders sink below a waterline (the layer's `wl`, the row
// where she meets the water, which world.js puts on the skyline's waterline), a rippled, darker reflection hangs under
// her, and she runs a cycle: on for a while, then she glitches out (rows slip and drop, bars flash, she thins to
// scanlines and fades into the city), is gone a moment, and a scan line sweeps down and rebuilds her row by row.
// mode 'ascii' draws her in SF Mono type instead (no reflection).
import { RAMP, bayer, rng, pixelCanvas, loadImage, loopVideo } from './paint.js';

export async function makeHolo(opt) {
  const S = opt.size ?? 170;                       // the film's art px square
  const WL = Math.round(S * (opt.waterline ?? 0.86));   // the row where she meets the water
  const R = Math.round(S * (opt.reflection ?? 0.3));   // the reflection's depth below it
  const H = WL + R;
  const { c, ctx } = pixelCanvas(S, H);
  const src = pixelCanvas(S, S, true);             // the film frame, at art size
  const out = ctx.createImageData(S, H);
  const key = await loadImage(opt.key);
  // No fetch and no play at build; world.js wakes it near the screen (setActive), the key stands in until then
  const { vid, setActive } = loopVideo(opt.video, { crossOrigin: 'anonymous' });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const pink = [RAMP.violet[1], RAMP.violet[2], RAMP.magenta[1], RAMP.magenta[3], RAMP.magenta[4]];
  const cyan = [RAMP.cyan[0], RAMP.cyan[1], RAMP.cyan[2], RAMP.cyan[3], RAMP.cyan[4]];
  const r = rng(77);
  const rand = (a, b) => a + r() * (b - a);
  let mode = opt.mode ?? 'holo', t = 0, glitch = 0, nextGlitch = 3 + r() * 4, flick = 1;

  // the cycle: on → out (glitching away) → gone → in (rebuilt by a scan line) → on …
  const OUT = 1.4, IN = 1.9;
  let phase = 'on', phaseT = 0, phaseLen = rand(7, 11);
  function advance(dt) {
    if (reduce) return;
    phaseT += dt;
    if (phaseT < phaseLen) return;
    phaseT = 0;
    if (phase === 'on') { phase = 'out'; phaseLen = OUT; }
    else if (phase === 'out') { phase = 'gone'; phaseLen = rand(1.4, 3.2); }
    else if (phase === 'gone') { phase = 'in'; phaseLen = IN; }
    else { phase = 'on'; phaseLen = rand(9, 16); }
  }

  // per-row state for this frame: present?, sideways slip, alpha, and whether it's the bright build line
  const rowOn = new Uint8Array(WL), rowSlip = new Int16Array(WL), rowA = new Float32Array(WL), rowBuild = new Uint8Array(WL);
  function rows() {
    const p = Math.min(1, phaseT / phaseLen);
    for (let y = 0; y < WL; y++) {
      let on = 1, slip = 0, a = 1, build = 0;
      if (phase === 'on') {
        slip = glitch > 0 && ((y * 7 + (t * 40 | 0)) % 23) < 3 ? ((r() * 9 | 0) - 4) : 0;
      } else if (phase === 'out') {
        on = r() > Math.pow(p, 1.3) ? 1 : 0;                       // rows drop out, more and more, reshuffled every frame
        if (p > 0.65 && y % 3) on = 0;                             // the last of her thins to scanlines
        slip = r() < 0.25 + 0.5 * p ? Math.round((r() - 0.5) * (6 + 34 * p)) : 0;
        a = 1 - 0.75 * p;
      } else if (phase === 'gone') {
        on = 0;
      } else {
        const head = p * WL * 1.2;                                 // the scan line, sweeping down
        if (y > head) on = 0;
        else if (head - y < 5) { build = 1; on = r() < 0.7 ? 1 : 0; }
        else on = r() < Math.min(1, 0.45 + ((head - y) / WL) * 2.2) ? 1 : 0;
        slip = r() < 0.3 * (1 - p) ? Math.round((r() - 0.5) * 14 * (1 - p)) : 0;
        a = 0.55 + 0.45 * p;
      }
      rowOn[y] = on; rowSlip[y] = slip; rowA[y] = a; rowBuild[y] = build;
    }
  }

  // the ASCII mode draws at 4x so the glyphs can be read
  const asc = pixelCanvas(S * 4, WL * 4); asc.ctx.font = '700 9px ui-monospace, "SF Mono", Menlo, monospace'; asc.ctx.textBaseline = 'top';
  const GLYPHS = ' .:-=+*#%@';

  function draw(dt) {
    t += dt;
    advance(dt);
    src.ctx.clearRect(0, 0, S, S);
    src.ctx.drawImage(vid.readyState >= 2 ? vid : key, 0, 0, S, S);
    let px;
    try { px = src.ctx.getImageData(0, 0, S, S).data; } catch { return; }
    if (t > nextGlitch) { glitch = 0.18 + r() * 0.3; nextGlitch = t + 4 + r() * 7; }
    glitch = Math.max(0, glitch - dt);
    flick = r() < 0.04 ? 0.55 : 1;
    rows();
    if (mode === 'ascii') return drawAscii(px);
    const o = out.data; o.fill(0);
    // her, down to the waterline
    for (let y = 0; y < WL; y++) {
      if (!rowOn[y]) continue;
      const slip = rowSlip[y], thin = (y & 1) && bayer(3, y) < 0.7;
      const sink = WL - y < 7 ? (WL - y) / 7 : 1;                  // dissolving into the water at the line
      for (let x = 0; x < S; x++) {
        if (sink < 1 && bayer(x, y) >= sink) continue;
        // the film crops her hair at its left edge: dissolve both sides so no straight cut shows in the city
        const ex = Math.min(x, S - 1 - x); if (ex < 18 && bayer(x, y) >= ex / 18) continue;
        const sx = Math.min(S - 1, Math.max(0, x + slip)), i = (y * S + sx) * 4;
        const R0 = px[i], G = px[i + 1], B = px[i + 2];
        const l = (0.3 * R0 + 0.55 * G + 0.15 * B) / 255;
        if (l < 0.07) continue;
        let p;
        if (rowBuild[y]) p = r() < 0.5 ? cyan[4] : cyan[3];         // the build line runs bright
        else {
          const ramp = B > R0 * 1.08 ? cyan : pink;
          let k = Math.min(4, Math.floor(l * 5.2 + (bayer(x, y) - 0.5) * 0.9));
          if (thin) k -= 1;
          if (k < 0) continue;
          p = ramp[k];
        }
        const j = (y * S + x) * 4;
        o[j] = p[0]; o[j + 1] = p[1]; o[j + 2] = p[2]; o[j + 3] = 255 * flick * rowA[y];
      }
    }
    // a dark ring around her, so she reads over the lit city (a projection's own shadow, dithered)
    const halo = RAMP.space[0];
    for (let y = 2; y < WL - 2; y++) for (let x = 2; x < S - 2; x++) {
      const j = (y * S + x) * 4;
      if (o[j + 3]) continue;
      let near = 0;
      for (let d = 1; d <= 3 && !near; d++) near = o[j + 3 + d * 4] || o[j + 3 - d * 4] || o[j + 3 + d * S * 4] || o[j + 3 - d * S * 4];
      if (near && bayer(x, y) < 0.75) { o[j] = halo[0]; o[j + 1] = halo[1]; o[j + 2] = halo[2]; o[j + 3] = 120; }
    }
    // the light where she meets the water: a broken cyan line under her
    for (let x = 0; x < S; x++) {
      const k = ((WL - 2) * S + x) * 4;
      if (o[k + 3] > 200 && r() < 0.5) { const j = (WL * S + x) * 4, p = cyan[3]; o[j] = p[0]; o[j + 1] = p[1]; o[j + 2] = p[2]; o[j + 3] = 170 * rowA[WL - 2]; }
    }
    // her reflection in the bay: mirrored, darker, rippling, every other row a water line, fading with depth
    for (let ry = 1; ry < R; ry++) {
      if (ry & 1) continue;
      const sy = WL - 1 - Math.floor(ry * 1.2); if (sy < 0) break;
      const wob = Math.round(Math.sin(ry * 0.45 + t * 2.6) * (1 + ry * 0.07));
      const fade = 0.55 * (1 - ry / R);
      for (let x = 0; x < S; x++) {
        const sx = x + wob; if (sx < 0 || sx >= S) continue;
        const i = (sy * S + sx) * 4; if (o[i + 3] < 200) continue;
        if (bayer(x, ry) >= fade) continue;
        const j = ((WL + ry) * S + x) * 4;
        o[j] = o[i] * 0.55; o[j + 1] = o[i + 1] * 0.55; o[j + 2] = o[i + 2] * 0.62; o[j + 3] = 230;
      }
    }
    // bars: a small one now and then while she's on; a few, bright, while she glitches away or comes back
    const bars = phase === 'out' ? 1 + Math.round(4 * Math.min(1, phaseT / phaseLen)) : phase === 'in' ? 1 : glitch > 0 ? 1 : (phase === 'gone' && r() < 0.06 ? 1 : 0);
    for (let n = 0; n < bars; n++) {
      const by = (r() * WL) | 0, bw = 10 + (r() * S * 0.5 | 0), bx = (r() * (S - bw)) | 0, p = r() < 0.5 ? RAMP.magenta[2] : cyan[3];
      for (let y = by; y < Math.min(WL, by + 2); y++) for (let x = bx; x < bx + bw; x++) { const j = (y * S + x) * 4; o[j] = p[0]; o[j + 1] = p[1]; o[j + 2] = p[2]; o[j + 3] = phase === 'gone' ? 90 : 200; }
    }
    ctx.putImageData(out, 0, 0);
  }

  function drawAscii(px) {
    const a = asc.ctx, cell = 6, cols = (S * 4 / cell) | 0, rowsN = (WL * 4 / cell) | 0;
    a.clearRect(0, 0, S * 4, WL * 4);
    a.fillStyle = 'rgba(7,6,26,0.62)';
    for (let cy = 0; cy < rowsN; cy++) for (let cx = 0; cx < cols; cx++) {
      const sy = Math.min(WL - 1, (cy * cell / 4) | 0); if (!rowOn[sy]) continue;
      const i = (sy * S + Math.min(S - 1, (cx * cell / 4) | 0)) * 4;
      if ((0.3 * px[i] + 0.55 * px[i + 1] + 0.15 * px[i + 2]) / 255 >= 0.08) a.fillRect(cx * cell - 1, cy * cell - 1, cell + 2, cell + 2);
    }
    for (let cy = 0; cy < rowsN; cy++) for (let cx = 0; cx < cols; cx++) {
      const sy = Math.min(WL - 1, (cy * cell / 4) | 0); if (!rowOn[sy]) continue;
      const sx = Math.min(S - 1, Math.max(0, ((cx * cell / 4) | 0) + rowSlip[sy])), i = (sy * S + sx) * 4;
      const R0 = px[i], G = px[i + 1], B = px[i + 2], l = (0.3 * R0 + 0.55 * G + 0.15 * B) / 255;
      if (l < 0.08) continue;
      const g = GLYPHS[Math.min(GLYPHS.length - 1, (l * GLYPHS.length) | 0)];
      const p = (B > R0 * 1.08 ? cyan : pink)[Math.min(4, (l * 5) | 0)];
      a.fillStyle = `rgba(${p[0]},${p[1]},${p[2]},${flick * rowA[sy]})`;
      a.fillText(g, cx * cell, cy * cell);
    }
    if (glitch > 0 || phase === 'out') { a.fillStyle = 'rgba(255,0,255,0.7)'; a.fillRect(0, (r() * WL * 4) | 0, S * 4 * (0.3 + r() * 0.5), 6); }
  }

  // two canvases in one layer: the pixel hologram (scaled up crisp) and the ASCII one (drawn at 4x, shown smooth)
  const wrap = document.createElement('div');
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
  asc.c.style.cssText = `position:absolute;left:0;top:0;width:100%;height:${(WL / H) * 100}%;image-rendering:auto`;
  wrap.append(c, asc.c);
  const show = () => { c.style.display = mode === 'ascii' ? 'none' : ''; asc.c.style.display = mode === 'ascii' ? '' : 'none'; };
  show();
  draw(0);
  return {
    canvas: wrap, w: S, h: H, wl: WL, tick: draw, setActive,
    setMode(m) { mode = m; show(); },
  };
}
