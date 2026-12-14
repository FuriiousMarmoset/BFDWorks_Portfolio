// billboards.js: our own ads in the street's billboards. Each screen is drawn on the art grid every
// tick and laid over the street film exactly where its own billboard was (world.js `street` overlays of kind 'screen').
//   holo    the hologram woman (holo.mp4), in pink and cyan on a violet screen, scanlines, glitches
//   denman  the name script (its artwork, made tiny), vertical, writing itself on in neon, holding with a glow,
//           flickering off, again
//   bfd     B / F / D stacked in a small vertical neon sign, lighting letter by letter, holding, buzzing
import { RAMP, PAL, hex, bayer, rng, pixelCanvas, loadImage, nearest, loopVideo } from './paint.js';

const mix = (a, b, k) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k));

// the pixel filter: every pixel snapped to the world's palette with its 4x4 ordered dither, so the screens keep
// their detail but speak the world's language. Nearest colours are cached on a coarse rgb key, so it's cheap at 12 fps
const qcache = new Map();
function pixelFilter(ctx, w, h, amp = 22) {
  const im = ctx.getImageData(0, 0, w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = (y * w + x) * 4; if (!d[j + 3]) continue;
    if (d[j + 3] < 255) { if (d[j + 3] / 255 <= bayer(x, y)) { d[j + 3] = 0; continue; } }   // see-through, in the checker
    const o = (bayer(x, y) - 0.5) * amp;
    const r = Math.max(0, Math.min(255, d[j] + o)) >> 3, g = Math.max(0, Math.min(255, d[j + 1] + o)) >> 3, b = Math.max(0, Math.min(255, d[j + 2] + o)) >> 3;
    const key = (r << 10) | (g << 5) | b;
    let p = qcache.get(key); if (p === undefined) { p = PAL[nearest([r * 8 + 4, g * 8 + 4, b * 8 + 4])]; qcache.set(key, p); }
    d[j] = p[0]; d[j + 1] = p[1]; d[j + 2] = p[2]; d[j + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
}

function frame(o, W, H, outer, inner) {
  // a 1-px dark outline and a 1-px coloured rim, like the street's own billboards
  const put = (x, y, c) => { const j = (y * W + x) * 4; o[j] = c[0]; o[j + 1] = c[1]; o[j + 2] = c[2]; o[j + 3] = 255; };
  for (let x = 0; x < W; x++) { put(x, 0, outer); put(x, H - 1, outer); put(x, 1, inner); put(x, H - 2, inner); }
  for (let y = 0; y < H; y++) { put(0, y, outer); put(W - 1, y, outer); if (y > 0 && y < H - 1) { put(1, y, inner); put(W - 2, y, inner); } }
}

export async function makeScreen(o) {
  const W = o.w, H = o.h, { c, ctx } = pixelCanvas(W, H, true), img = ctx.createImageData(W, H), px = img.data;
  const put = (x, y, col, a = 255) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const j = (y * W + x) * 4; px[j] = col[0]; px[j + 1] = col[1]; px[j + 2] = col[2]; px[j + 3] = a; };
  const r = rng(o.seed ?? 5);
  let t = 0;

  if (o.kind === 'holo') {
    // it starts as a regular billboard of her, then re-renders itself as a hologram 30% larger, rising out
    // of the billboard's bottom edge, holds, collapses back, and the billboard rebuilds. Drawn at K x the art grid, then the pixel filter.
    const K = o.scale ?? 1, G = o.grow ?? 1.3;
    const bw = W * K, bh = H * K, SW = Math.round(W * G) * K, SH = Math.round(H * G) * K;
    const bx = Math.round((SW - bw) / 2), by = SH - bh;                 // the billboard inside the bigger canvas
    c.width = SW; c.height = SH;
    const img2 = ctx.createImageData(SW, SH), q = img2.data;
    // no fetch, no play at build; the street wakes it near the screen (setActive). Until the film has
    // a frame, src() draws her key still, so the board is never a black box
    const { vid, setActive } = loopVideo(o.video);
    const key = await loadImage(o.key);
    const B = 2 * K, iw = bw - 2 * B, ih = bh - 2 * B;
    const flatS = pixelCanvas(iw, ih, true), holoS = pixelCanvas(SW, SH, true);
    flatS.ctx.imageSmoothingEnabled = true; holoS.ctx.imageSmoothingEnabled = true;
    const ramp = (stops) => (l) => { const f = Math.min(0.999, Math.max(0, l)) * (stops.length - 1), i = Math.floor(f), k = f - i; return mix(stops[i], stops[i + 1], k); };
    const skin = ramp([hex('#2A1240'), hex('#8E35A3'), hex('#D6338A'), hex('#FF6FD2'), hex('#FFB3EA'), hex('#FFF4DA')]);
    const hair = ramp([hex('#0C1029'), hex('#0A3E8C'), hex('#1967F1'), hex('#00B8E8'), hex('#9DF6FF'), hex('#E9FDFF')]);
    const tone = (R, G2, Bl, l) => { const ll = Math.pow(l, 0.85) * 1.08, hb = Math.min(1, Math.max(0, (Bl / Math.max(1, R) - 1.05) / 0.35)); return mix(skin(ll), hair(ll), hb); };
    const bgA = hex('#1A0B2E'), bgB = hex('#2E1446'), off = hex('#0C0A1E'), rimO = hex('#3A0F1A'), rimI = hex('#E94B64'), emit = hex('#9DF6FF');
    const setq = (x, y, col, al = 255) => { if (x < 0 || y < 0 || x >= SW || y >= SH) return; const j = (y * SW + x) * 4; q[j] = col[0]; q[j + 1] = col[1]; q[j + 2] = col[2]; q[j + 3] = al; };
    const P = { flat: o.flat ?? 7, out: 0.6, build: 1.5, holo: o.holo ?? 7, collapse: 0.8, back: 0.6 };
    const order = ['flat', 'out', 'build', 'holo', 'collapse', 'back'];
    let phase = 0, pt = 0, glitch = 0, nextG = 2;
    const src = () => (vid.readyState >= 2 ? vid : key);
    function rim(screen) {
      for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) {
        const e = Math.min(x - bx, y - by, bx + bw - 1 - x, by + bh - 1 - y);
        if (e < K) setq(x, y, rimO); else if (e < 2 * K) setq(x, y, rimI); else if (screen) setq(x, y, screen);
      }
    }
    function flat(rowsOn, slipAmp) {
      const sv = src(), sw = sv.videoWidth || sv.width, sh = sv.videoHeight || sv.height;
      const cw = sw * 0.78, ch = Math.min(sh, cw * ih / iw);
      flatS.ctx.drawImage(sv, sw * 0.11, sh * 0.03, cw, ch, 0, 0, iw, ih);
      let d; try { d = flatS.ctx.getImageData(0, 0, iw, ih).data; } catch { return; }
      for (let y = 0; y < bh; y++) { const bg = mix(bgA, bgB, y / bh); for (let x = 0; x < bw; x++) setq(bx + x, by + y, bg); }
      for (let y = 0; y < ih; y++) {
        if (!rowsOn(y / ih)) continue;
        const slip = slipAmp && r() < 0.3 ? Math.round((r() - 0.5) * slipAmp) : 0, scan = (y & 1) ? 0.8 : 1;
        for (let x = 0; x < iw; x++) {
          const sx = Math.min(iw - 1, Math.max(0, x + slip)), i = (y * iw + sx) * 4, l = (0.3 * d[i] + 0.55 * d[i + 1] + 0.15 * d[i + 2]) / 255;
          if (l < 0.05) continue;
          const col = tone(d[i], d[i + 1], d[i + 2], l), k = Math.min(1, (l - 0.05) / 0.12) * scan, j = ((by + B + y) * SW + (bx + B + x)) * 4;
          q[j] += (col[0] - q[j]) * k; q[j + 1] += (col[1] - q[j + 1]) * k; q[j + 2] += (col[2] - q[j + 2]) * k;
        }
      }
      rim(null);
    }
    function holo(rowsOn, alpha, slipAmp, bob) {
      // the whole bigger canvas: her figure only (the film's black drops out), see-through, scanlined, glowing
      const sv = src(), sw = sv.videoWidth || sv.width, sh = sv.videoHeight || sv.height;
      const cw = sw * 0.9, ch = Math.min(sh, cw * SH / SW);
      holoS.ctx.clearRect(0, 0, SW, SH); holoS.ctx.drawImage(sv, sw * 0.05, 0, cw, ch, 0, bob, SW, SH);
      let d; try { d = holoS.ctx.getImageData(0, 0, SW, SH).data; } catch { return; }
      for (let y = 0; y < SH; y++) {
        if (!rowsOn(y / SH)) continue;
        const slip = slipAmp && r() < 0.2 ? Math.round((r() - 0.5) * slipAmp) : 0;
        const scan = (y & 1) ? 0.5 : 1, feet = y > SH - bh * 0.25 ? Math.max(0, (SH - y) / (bh * 0.25)) : 1;   // her shoulders dissolve into the emitter
        // where she pops out past the billboard's edge, that stretch of its red rim goes (painted the dead
        // screen's dark, under her): her span on this row, if the row crosses the rim and she's solid here
        if (y >= by && y < by + bh && feet > 0.35) {
          let s0 = -1, s1 = -1;
          for (let x = 0; x < SW; x++) { const i = (y * SW + x) * 4; if (0.3 * d[i] + 0.55 * d[i + 1] + 0.15 * d[i + 2] >= 36) { if (s0 < 0) s0 = x; s1 = x; } }
          if (s0 >= 0) for (let x = Math.max(bx, s0 - K); x <= Math.min(bx + bw - 1, s1 + K); x++) {
            if (Math.min(x - bx, y - by, bx + bw - 1 - x, by + bh - 1 - y) < 2 * K) setq(x, y, off);
          }
        }
        for (let x = 0; x < SW; x++) {
          const sx = Math.min(SW - 1, Math.max(0, x + slip)), i = (y * SW + sx) * 4, l = (0.3 * d[i] + 0.55 * d[i + 1] + 0.15 * d[i + 2]) / 255;
          if (l < 0.08) continue;
          const col = tone(d[i], d[i + 1], d[i + 2], l), a = Math.min(1, (l - 0.08) / 0.25) * scan * feet * alpha;
          const j = (y * SW + x) * 4, a0 = q[j + 3] / 255, A = a + a0 * (1 - a);
          if (A <= 0) continue;
          q[j] = (col[0] * a + q[j] * a0 * (1 - a)) / A; q[j + 1] = (col[1] * a + q[j + 1] * a0 * (1 - a)) / A; q[j + 2] = (col[2] * a + q[j + 2] * a0 * (1 - a)) / A; q[j + 3] = 255 * A;
        }
      }
    }
    function emitter(k) { for (let x = bx + 2 * K; x < bx + bw - 2 * K; x++) if (r() < 0.85 * k) setq(x, by + bh - 3 * K, emit, 230); }
    return { canvas: c, hires: true, box: { x: -(SW - bw) / 2 / K, y: -(SH - bh) / K, w: SW / K, h: SH / K }, setActive, tick(dt) {
      t += dt; pt += dt;
      if (pt > P[order[phase]]) { pt = 0; phase = (phase + 1) % order.length; }
      const name = order[phase], k = Math.min(1, pt / P[name]);
      if (t > nextG) { glitch = 0.2 + r() * 0.25; nextG = t + 3 + r() * 5; } glitch = Math.max(0, glitch - dt);
      q.fill(0);
      if (name === 'flat') flat(() => true, glitch > 0 ? 10 : 0);
      else if (name === 'out') { flat((v) => r() > k, 24 * k); }
      else if (name === 'back') { rim(off); emitter(1 - k); flat((v) => v < k * 1.1, 8 * (1 - k)); }
      else {
        rim(off); emitter(1);
        const bob = Math.round(Math.sin(t * 1.3) * K);
        if (name === 'build') holo((v) => v > 1 - k * 1.15 ? true : v > 1 - k * 1.15 - 0.04 ? r() < 0.6 : false, 0.9, 18 * (1 - k), bob);
        else if (name === 'holo') holo(() => true, r() < 0.03 ? 0.55 : 0.88, glitch > 0 ? 16 : 0, bob);
        else holo((v) => r() > k * 1.1 && v > k * 0.6, 0.88 * (1 - k * 0.6), 26 * k, bob);
      }
      ctx.putImageData(img2, 0, 0);
      if (o.pixel) pixelFilter(ctx, SW, SH);
    } };
  }

  if (o.kind === 'denman') {
    // hi-res: the script drawn from its full-size artwork at K x the art grid, written on with a real neon glow.
    // The WORD is tilted inside its upright billboard (`tilt` deg off vertical, reading bottom left to top
    // right; the billboard itself stays square to the street). After its hold the script MULTIPLIES: copies peel
    // off one by one and step out into parallel columns over the street, a little wall of alternating pink and cyan.
    // Each column steps 29% of the script forward, so its D clears its neighbour's D (measured on the art's ink, a
    // 3 px gap at its 252 px length), and the columns close to 15.5% apart. Then (`after`):
    //   'snug'  the wall holds and the copies fly back home into the billboard
    //   'laser' every copy, the billboard's own with it, turns clockwise about its own centre until it is level
    //           (the wall's own step, ~18 art px down a row, clears every D), sliding into one column over the
    //           billboard: a bigger rectangle over the box. Then a laser head traces one giant D's outline over it
    //           (laser-show style, jumping between strokes), each copy burning away from its "n" end into a beam
    //           that feeds the head; the outline closes, the D fills with neon, holds, and resolves back into the
    //           billboard, which lights again
    //   'pixels' the same level stack, then each copy dissolves from its "n" end toward its D, its pixels peeling
    //           off and flying curved paths to their places in the giant D, which builds up from its bottom-left
    //           swash as they land; it settles into its neon, holds, and resolves back into the billboard
    const K = o.scale ?? 1, SW = W * K, SH = H * K, TH = ((o.tilt ?? 14) * Math.PI) / 180, AFTER = o.after ?? 'pixels';
    const src0 = await loadImage(o.art);
    const fit = Math.min((SH * (o.fill ?? 0.7)) / src0.height, (SW * 0.8) / src0.width);
    let aw = src0.width * fit, ah = src0.height * fit;
    // the tilted word still fits inside the rim
    const fs = Math.min(1, (SW - 4 * K) / (ah * Math.sin(TH) + aw * Math.cos(TH)), (SH - 4 * K) / (ah * Math.cos(TH) + aw * Math.sin(TH)));
    aw = Math.max(1, Math.round(aw * fs)); ah = Math.max(1, Math.round(ah * fs));
    const art = pixelCanvas(aw, ah).c; { const ac = art.getContext('2d'); ac.imageSmoothingEnabled = true; ac.drawImage(src0, 0, 0, aw, ah); }
    const tint = (src, col) => { const t2 = pixelCanvas(src.width, src.height); t2.ctx.drawImage(src, 0, 0); t2.ctx.globalCompositeOperation = 'source-in'; t2.ctx.fillStyle = col; t2.ctx.fillRect(0, 0, src.width, src.height); return t2.c; };
    // each colour's neon baked once (outer glow, hot halo, core), so every copy costs one drawImage per tick
    const P = 5 * K, NW = aw + 2 * P, NH = ah + 2 * P;
    const neon = (src, glow, hot, core, ga = 0.9, bl = 1) => {
      const n = pixelCanvas(src.width + 2 * P, src.height + 2 * P), g = n.ctx; g.imageSmoothingEnabled = true;
      g.globalAlpha = ga; g.filter = `blur(${2.2 * K * bl}px)`; g.drawImage(tint(src, glow), P, P);
      g.globalAlpha = 1; g.filter = `blur(${0.8 * K * bl}px)`; g.drawImage(tint(src, hot), P, P);
      g.filter = 'none'; g.drawImage(tint(src, core), P, P);
      return n.c;
    };
    const PK = ['#FF6FD2', '#FFB3EA', '#FFF4DA'], CY = ['#00C8F0', '#8CF4FF', '#F2FEFF'];
    const PINK = neon(art, ...PK);
    // a "21" top left and bottom right while the script is in the box: 3x5 pixel numerals, one art px a cell,
    // in the script's own neon
    const DIG = { 2: ['111', '001', '111', '100', '111'], 1: ['010', '110', '010', '010', '111'] };
    const n21 = pixelCanvas(7 * K, 5 * K);
    ['2', '1'].forEach((ch, i) => DIG[ch].forEach((row, y) => [...row].forEach((v, x) => { if (v === '1') { n21.ctx.fillStyle = '#fff'; n21.ctx.fillRect((i * 4 + x) * K, y * K, K, K); } })));
    const N21 = neon(n21.c, ...PK, 0.75, 0.6), N21W = n21.c.width + 2 * P, N21H = n21.c.height + 2 * P;
    // the copies in the open air glow less than the one in its box, so the city still reads through them
    const COPY = [neon(art, ...PK, 0.5), neon(art, ...CY, 0.5)];
    // the lattice, in the word's own (tilted) frame: v across the columns (right +), u along the script (down +)
    const [k0, k1] = o.copies ?? [-3, 2];
    const PITCH = ah * (o.pitch ?? 0.155), BACK = ah * (o.back ?? 0.29);
    const slots = []; for (let k = k0; k <= k1; k++) if (k) slots.push(k);
    slots.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);           // out from the middle: -1, 1, -2, 2, -3
    const rows = []; for (let k = k0; k <= k1; k++) rows.push(k);       // the whole wall, top to bottom once flat
    const kbar = rows.reduce((a, b) => a + b, 0) / rows.length;
    const R = (th, x, y) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)];
    const clamp01 = (u) => Math.min(1, Math.max(0, u)), outC = (u) => 1 - Math.pow(1 - u, 3), inC = (u) => u * u * u;
    const inOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    // the level stack: each row keeps the wall's own step down (so no D touches the next), slid to the billboard's
    // centre line
    const STEP = R(TH, PITCH, BACK), RP = STEP[1];
    // the giant D (art/denman_D_hi.png: the D's own stroke, cut from the script artwork), its mask solid, and the
    // laser's path: its outline pixels chained nearest-first from the bottom-left swash (a jump = the beam blanking
    // between strokes, as a laser show does)
    const gImg = await loadImage(o.dArt);
    const GDH = Math.round((o.giant ?? 86) * K), GDW = Math.round(GDH * gImg.width / gImg.height);
    const GC = (o.giantAt ?? [-24, -8]).map((v) => v * K);
    const gm = pixelCanvas(GDW, GDH); gm.ctx.imageSmoothingEnabled = true; gm.ctx.drawImage(gImg, 0, 0, GDW, GDH);
    const gmD = gm.ctx.getImageData(0, 0, GDW, GDH);
    for (let j = 3; j < gmD.data.length; j += 4) gmD.data[j] = gmD.data[j] > 110 ? 255 : 0;
    gm.ctx.putImageData(gmD, 0, 0);
    const GIANT = neon(gm.c, ...PK, 0.85, 1.3), GW2 = GDW + 2 * P, GH2 = GDH + 2 * P;
    const PATH = [];
    { const on = (x, y) => x >= 0 && y >= 0 && x < GDW && y < GDH && gmD.data[(y * GDW + x) * 4 + 3] > 0;
      const edge = new Uint8Array(GDW * GDH); let left = 0;
      for (let y = 0; y < GDH; y++) for (let x = 0; x < GDW; x++) if (on(x, y) && (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1))) { edge[y * GDW + x] = 1; left++; }
      let cx = 0, cy = GDH - 1, best = Infinity;
      for (let y = 0; y < GDH; y++) for (let x = 0; x < GDW; x++) if (edge[y * GDW + x]) { const d = x - y; if (d < best) { best = d; cx = x; cy = y; } }
      while (left > 0) {
        edge[cy * GDW + cx] = 0; left--; PATH.push([cx, cy]);
        let nx = -1, ny = -1;
        for (let r = 1; r <= 3 && nx < 0; r++) { let bd = Infinity;
          for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = cx + dx, y = cy + dy;
            if (x >= 0 && y >= 0 && x < GDW && y < GDH && edge[y * GDW + x]) { const d = dx * dx + dy * dy; if (d < bd) { bd = d; nx = x; ny = y; } } } }
        if (nx < 0) { let bd = Infinity; for (let y = 0; y < GDH; y++) for (let x = 0; x < GDW; x++) if (edge[y * GDW + x]) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; nx = x; ny = y; } } }
        if (nx < 0) break; cx = nx; cy = ny;
      } }
    const trace = pixelCanvas(GW2, GH2); let traced = 0, pcv = null;
    const dot = pixelCanvas(12 * K, 12 * K); { const g = dot.ctx.createRadialGradient(6 * K, 6 * K, 0, 6 * K, 6 * K, 6 * K);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(200,250,255,0.95)'); g.addColorStop(0.6, 'rgba(0,200,240,0.45)'); g.addColorStop(1, 'rgba(0,200,240,0)');
      dot.ctx.fillStyle = g; dot.ctx.fillRect(0, 0, 12 * K, 12 * K); }
    // the clock
    const WRITE = 2.4, HOLD = 4, GAP = 0.22, FLY = 0.55, OUT = GAP * (slots.length - 1) + FLY, FLICK = 0.7, DARK = 1.0;
    const T1 = WRITE + HOLD, T2 = T1 + OUT;
    const LZ = AFTER === 'laser', PX = AFTER === 'pixels', G = LZ || PX;
    const BACKS = 0.14, BACKT = BACKS * (slots.length - 1) + 0.5;                       // 'snug'
    const TURN = 1.3, RECT = 0.5, TRACE = 3.2, FILL = 0.45, DHOLD = 2.2, RESOLVE = 0.8; // 'laser'
    const BURN = 0.9, RSTAG2 = 0.12, PFLY = 1.1, XF = 0.35;                              // 'pixels'
    const DISS = RSTAG2 * (rows.length - 1) + BURN + PFLY;
    const T3 = T2 + (G ? 1.0 : 3.4), T4 = T3 + TURN, T5 = T4 + RECT, T6 = T5 + (LZ ? TRACE : DISS), T7 = T6 + (LZ ? FILL : XF), T8 = T7 + DHOLD,
      T9 = T8 + RESOLVE;
    // when the D crashes back into the billboard, the board turns into white LED dots with the Mr. Zoo
    // "Xx" switched off in them (the mark reversed), the Xx populates up and down until it takes up the board, the
    // dots sweep off, and the sequence begins again with the script writing on (the 'pixels' and 'laser' endings)
    const XIMP = 0.35, XHOLD = 0.7, XSTEP = 0.28, XFULL = 1.3, XCLEAR = 0.4, XCOPIES = [0, -1, 1, -2, 2];
    const XPOP = XSTEP * (XCOPIES.length - 1) + 0.15, XTOTAL = XIMP + XHOLD + XPOP + XFULL + XCLEAR;
    const HOME = G ? T9 : T3 + BACKT, END = G ? HOME : HOME + 2.4, CYCLE = G ? HOME + XTOTAL : END + FLICK + DARK;
    // the dot board: half-art-px dots on a 1 art px pitch inside the rim, the finest the 2x grid
    // holds
    const DP = K, DSZ = Math.max(1, K / 2), DCOLS = Math.floor((SW - 4 * K) / DP), DROWS = Math.floor((SH - 4 * K) / DP);
    const DX0 = -SW / 2 + 2 * K + (SW - 4 * K - DCOLS * DP) / 2 + (DP - DSZ) / 2, DY0 = -SH / 2 + 2 * K + (SH - 4 * K - DROWS * DP) / 2 + (DP - DSZ) / 2;
    // the Xx is kept small and tight so it has padding left and right: drawn on the dots themselves, a
    // 10-dot X, 2 dots, a 7-dot x centred on it, strokes 2 dots thick (~20 of the board's 30 dots, ~5 either side),
    // its copies 14 rows apart
    const XB = 10, XS = 7, XGAP = 2, XW = XB + XGAP + XS + 1, XPITCH = XB + 4;
    const XC0 = Math.max(0, Math.floor((DCOLS - XW) / 2)), XR0 = Math.floor((DROWS - XB) / 2);
    const xShape = (x, y, n) => x >= 0 && y >= 0 && x <= n && y <= n && ((x - y === 0 || x - y === 1) || (x + y === n - 1 || x + y === n));
    const inMark = (c, rr, copies) => { for (const q of copies) { const x = c - XC0, y = rr - (XR0 + q * XPITCH);
      if (xShape(x, y, XB - 1) || xShape(x - XB - XGAP, y - Math.floor((XB - XS) / 2), XS - 1)) return true; } return false; };
    const DSEED = []; for (let i = 0; i < DCOLS * DROWS; i++) DSEED.push(r());
    function dots(k) {
      const u = k - HOME, cx = (DCOLS - 1) / 2, cy = (DROWS - 1) / 2, rmax = Math.hypot(cx, cy) + 1;
      const shown = XCOPIES.filter((q, i) => i === 0 || u >= XIMP + XHOLD + (i - 1) * XSTEP);
      const clearAt = XIMP + XHOLD + XPOP + XFULL;
      // the LED board's own flat black behind the dots (the panel's blue showed through as cyan after the filter)
      ctx.globalAlpha = 1; ctx.fillStyle = '#0B0A18'; ctx.fillRect(-SW / 2 + 2 * K, -SH / 2 + 2 * K, SW - 4 * K, SH - 4 * K);
      for (let rr = 0; rr < DROWS; rr++) for (let c = 0; c < DCOLS; c++) {
        const sd = DSEED[rr * DCOLS + c];
        let on = Math.hypot(c - cx, rr - cy) <= (u / XIMP) * rmax;              // lighting outward from the impact
        if (on && inMark(c, rr, shown)) {
          // a newly placed Xx switches its dots off with a flicker
          const qi = XCOPIES.findIndex((q) => inMark(c, rr, [q])), born = qi <= 0 ? 0 : XIMP + XHOLD + (qi - 1) * XSTEP;
          on = qi > 0 && u - born < 0.12 * sd ? Math.random() < 0.5 : false;
        }
        if (u >= clearAt) {                                                     // the sweep off, on the script's diagonal
          const d2 = (c / DCOLS) * Math.cos(TH) + (1 - rr / DROWS) * Math.sin(TH) * 1.4;
          if (d2 < ((u - clearAt) / XCLEAR) * 1.6) on = false;
        }
        const x0 = Math.floor(DX0 + c * DP), y0 = Math.floor(DY0 + rr * DP);   // whole px: a half-px dot smears grey
        ctx.fillStyle = on ? '#FFFFFF' : '#221F36';
        ctx.fillRect(x0, y0, DSZ, DSZ);
      }
      ctx.globalAlpha = 1;
    }
    // 'pixels': every art px of the giant D is a particle; its source is an art px of a level copy (cycled, since the
    // D has more ink than the six words), leaving when the dissolve front passes it; sources in leaving order are
    // paired with targets in building order (from the D's bottom-left swash), so the D builds up as they land
    const PART = [];
    if (PX) {
      const am = art.getContext('2d').getImageData(0, 0, aw, ah).data, src = [];
      rows.forEach((s, ri) => {
        for (let by = 0; by + K <= ah; by += K) for (let bx = 0; bx + K <= aw; bx += K) {
          if (am[((by + (K >> 1)) * aw + bx + (K >> 1)) * 4 + 3] < 110) continue;
          const lx = bx + K / 2 - aw / 2, ly = by + K / 2 - ah / 2, w = (ly + ah / 2) / ah;   // w: 0 at the "n" end
          src.push({ x: -ly, y: s * RP + lx, ts: T5 + ri * RSTAG2 + BURN * w, c: Math.abs(s) % 2 });
        }
      });
      src.sort((a, b) => a.ts - b.ts);
      const tgt = [];
      for (let by = 0; by + K <= GDH; by += K) for (let bx = 0; bx + K <= GDW; bx += K) {
        if (gmD.data[((by + (K >> 1)) * GDW + bx + (K >> 1)) * 4 + 3] === 0) continue;
        tgt.push({ x: GC[0] - GDW / 2 + bx + K / 2, y: GC[1] - GDH / 2 + by + K / 2, o: bx / GDW - by / GDH });
      }
      tgt.sort((a, b) => a.o - b.o);
      const pr = rng(11);
      tgt.forEach((tg, i) => {
        const sp = src[Math.min(src.length - 1, Math.floor((i / tgt.length) * src.length))];
        const dx = tg.x - sp.x, dy = tg.y - sp.y, d = Math.hypot(dx, dy) || 1, bend = (pr() - 0.5) * 0.7 * d;
        PART.push({ sx: sp.x + (pr() - 0.5) * K, sy: sp.y + (pr() - 0.5) * K, tx: tg.x, ty: tg.y,
          cx: (sp.x + tg.x) / 2 - (dy / d) * bend, cy: (sp.y + tg.y) / 2 + (dx / d) * bend - d * 0.15,
          ts: sp.ts + pr() * 0.12, c: sp.c });
      });
    }
    const PCOL = ['#FFD9F1', '#C9F9FF'];
    let pbox = null;
    if (PART.length) { pbox = [Infinity, Infinity, -Infinity, -Infinity];
      for (const q of PART) for (const [x, y] of [[q.sx, q.sy], [q.tx, q.ty], [q.cx, q.cy]]) { pbox[0] = Math.min(pbox[0], x); pbox[1] = Math.min(pbox[1], y); pbox[2] = Math.max(pbox[2], x); pbox[3] = Math.max(pbox[3], y); } }
    // everything the frame draws outside the box at time k: {img, w, h, x, y, rot, sc, a, keepD} (keepD: the part of a
    // word still standing, from its D end; giant: the laser's D, n = path pixels traced), the beams into the laser
    // head, plus the box's own word and its flash
    function layout(k) {
      const ops = [], beams = [];
      let head = null, parts = 0;
      let box = k < T3 || (!G && k >= HOME), flash = 0;
      const word = (s, f) => { const img = s ? COPY[Math.abs(s) % 2] : PINK; return { img, w: NW, h: NH }; };
      if (k >= T1 && k < T3) {                                          // out: the copies peel off into the wall
        slots.forEach((s, i) => {
          const f = k < T2 ? outC(clamp01((k - T1 - i * GAP) / FLY)) : 1; if (f <= 0) return;
          const [x, y] = R(TH, s * PITCH * f, s * BACK * f);
          if (f < 1) for (const [g, a] of [[0.82, 0.22], [0.64, 0.1]]) { const [gx, gy] = R(TH, s * PITCH * f * g, s * BACK * f * g); ops.push({ ...word(s), x: gx, y: gy, rot: TH, sc: 1, a, far: Math.abs(s) }); }
          ops.push({ ...word(s), x, y, rot: TH, sc: 1, a: (0.55 + 0.45 * Math.min(1, f * 1.6)) * (0.9 + 0.1 * Math.sin(k * 5 + s * 1.7)), far: Math.abs(s) });
        });
      } else if (!G && k >= T3 && k < HOME) {                           // 'snug': back home, the farthest first
        slots.forEach((s, i) => {
          const land = T3 + (slots.length - 1 - i) * BACKS + 0.5, f = 1 - inC(clamp01((k - land + 0.5) / 0.5)); if (f <= 0) return;
          for (const [g, a] of [[0.82, 0.22], [0.64, 0.1]]) { const [gx, gy] = R(TH, s * PITCH * f * g, s * BACK * f * g); ops.push({ ...word(s), x: gx, y: gy, rot: TH, sc: 1, a, far: Math.abs(s) }); }
          const [x, y] = R(TH, s * PITCH * f, s * BACK * f); ops.push({ ...word(s), x, y, rot: TH, sc: 1, a: 1, far: Math.abs(s) });
        });
      } else if (G && k >= T3 && k < HOME) {                            // level, the rectangle, the laser's D, home
        const e = inOut(clamp01((k - T3) / TURN)), rot = TH + e * (Math.PI / 2 - TH);
        const u = clamp01((k - T5) / TRACE), n = Math.floor(u * PATH.length);
        if (LZ && k >= T5 && k < T6 && n < PATH.length) head = [GC[0] - GDW / 2 + PATH[n][0], GC[1] - GDH / 2 + PATH[n][1]];
        rows.forEach((s, ri) => {
          const x = s * STEP[0] * (1 - e), y = s * RP, img = word(s).img;
          // burning from the "n" end into the laser, row after row, gone by the time the outline closes
          const keep = k < T5 ? 1 : LZ ? 1 - clamp01((u - ri * 0.06) / 0.62) : 1 - clamp01((k - T5 - ri * RSTAG2) / BURN);
          if (keep <= 0) return;
          ops.push({ img, w: NW, h: NH, x, y, rot, sc: 1, a: k < T5 || PX ? 1 : 0.75 + 0.25 * Math.sin(k * 31 + ri * 2), keepD: keep, far: Math.abs(s) });
          if (head && keep < 1) beams.push({ x: x + ah / 2 - ah * (1 - keep), y, s });
        });
        if (k >= T5) {
          let gx = GC[0], gy = GC[1], sc = 1, a = 1;
          if (k >= T8) { const m = inC(clamp01((k - T8) / RESOLVE)); gx *= 1 - m; gy *= 1 - m; sc = 1 - 0.82 * m; a = 1 - 0.7 * m * m; }
          const fill = k < T6 ? 0 : outC(clamp01((k - T6) / FILL)) * (k >= T7 ? 0.9 + 0.1 * Math.sin((k - T7) * 5) : 1);
          if (LZ || k >= T6) ops.push({ giant: true, w: GW2, h: GH2, x: gx, y: gy, rot: 0, sc, a, n: LZ ? (k >= T6 ? PATH.length : n) : 0, fill, far: -1 });
          if (PX && k < T7) parts = 1 - (k >= T6 ? clamp01((k - T6) / XF) : 0);
          if (k >= T6 && k < T6 + 0.2) flash = Math.max(flash, 0);
        }
      }
      if (!G && k >= T3 && k < HOME + 0.3) slots.forEach((s, i) => { const land = T3 + (slots.length - 1 - i) * BACKS + 0.5; if (k >= land - 0.02 && k < land + 0.12) flash = Math.max(flash, 1 - (k - land + 0.02) / 0.14); });
      if (G && k >= HOME) flash = Math.max(flash, 1 - (k - HOME) / 0.25);
      ops.sort((a, b) => b.far - a.far);                                // the farthest copies under the nearer ones
      if (parts > 0 && pbox) ops.push({ bounds: true, w: pbox[2] - pbox[0] + 2 * K, h: pbox[3] - pbox[1] + 2 * K, x: (pbox[0] + pbox[2]) / 2, y: (pbox[1] + pbox[3]) / 2, rot: 0, sc: 1, a: 0, far: -2 });
      return { box, flash: Math.max(0, flash), ops, beams, head, parts };
    }
    // the canvas: the billboard plus everything the cycle ever draws, in whole art px (the hi-res grid on the art grid)
    let x0 = -SW / 2, x1 = SW / 2, y0 = -SH / 2, y1 = SH / 2;
    for (let k = 0; k < CYCLE; k += 1 / 30) for (const op of layout(k).ops) {
      for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const [px2, py2] = R(op.rot, cx * op.w * op.sc / 2, cy * op.h * op.sc / 2);
        x0 = Math.min(x0, op.x + px2); x1 = Math.max(x1, op.x + px2); y0 = Math.min(y0, op.y + py2); y1 = Math.max(y1, op.y + py2);
      }
    }
    const bx0 = Math.floor((x0 + SW / 2) / K), by0 = Math.floor((y0 + SH / 2) / K);
    const bx1 = Math.ceil((x1 + SW / 2) / K), by1 = Math.ceil((y1 + SH / 2) / K);
    const CW = (bx1 - bx0) * K, CH = (by1 - by0) * K, hx = -bx0 * K + SW / 2, hy = -by0 * K + SH / 2;   // home centre
    c.width = CW; c.height = CH;
    const bgTop = '#03104F', bgBot = '#0A3E8C';
    const panel = () => {
      const g = ctx.createLinearGradient(0, -SH / 2, 0, SH / 2); g.addColorStop(0, bgTop); g.addColorStop(1, bgBot);
      ctx.fillStyle = g; ctx.fillRect(-SW / 2, -SH / 2, SW, SH);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < SH; y += 3) ctx.fillRect(-SW / 2, -SH / 2 + y, SW, 1);
    };
    const rim = () => {
      const L = -SW / 2, T = -SH / 2;
      ctx.globalAlpha = 1; ctx.fillStyle = '#00055A'; ctx.fillRect(L, T, SW, K); ctx.fillRect(L, T + SH - K, SW, K); ctx.fillRect(L, T, K, SH); ctx.fillRect(L + SW - K, T, K, SH);
      ctx.fillStyle = '#9DF6FF'; ctx.fillRect(L + K, T + K, SW - 2 * K, K); ctx.fillRect(L + K, T + SH - 2 * K, SW - 2 * K, K); ctx.fillRect(L + K, T + K, K, SH - 2 * K); ctx.fillRect(L + SW - 2 * K, T + K, K, SH - 2 * K);
    };
    return { canvas: c, hires: true, box: { x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0 }, tick(dt) {
      t += dt; const k = t % CYCLE;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
      ctx.clearRect(0, 0, CW, CH);
      ctx.imageSmoothingEnabled = true;
      let reveal = 1, lit = 1;
      if (k < WRITE) reveal = k / WRITE;
      else if (k < END) lit = 0.88 + 0.12 * Math.sin((k - WRITE) * 3);
      else if (k < END + FLICK) lit = r() < 0.5 ? 1 : 0.12;
      else lit = 0;
      const L = layout(k);
      ctx.translate(hx, hy);
      panel();
      if (G && k >= HOME) dots(k);
      if (lit > 0 && L.box) {
        ctx.save(); ctx.beginPath(); ctx.rect(-SW / 2 + 2 * K, -SH / 2 + 2 * K, SW - 4 * K, SH - 4 * K); ctx.clip();
        // the word, tilted, written on bottom → top along its own length (the way it reads)
        ctx.rotate(TH);
        const cut = -ah / 2 + ah * (1 - reveal);
        ctx.save(); ctx.beginPath(); ctx.rect(-NW, cut, 2 * NW, NH); ctx.clip();
        ctx.globalAlpha = Math.min(1, lit * (1 + L.flash * 0.4)); ctx.drawImage(PINK, -NW / 2, -NH / 2);
        ctx.restore();
        if (reveal < 1) { ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,230,250,0.95)'; ctx.filter = `blur(${1.2 * K}px)`; ctx.fillRect(-aw / 2, cut - K, aw, 2 * K); ctx.filter = 'none'; }
        ctx.restore();
        // the 21s: top left flickers on as the writing starts, bottom right as it finishes, then they breathe with the word
        const on21 = (t0) => (k < t0 ? 0 : k < t0 + 0.3 ? (r() < 0.55 ? 1 : 0.15) : 1);
        const a21 = [on21(0.15), on21(WRITE - 0.2)];
        [[-SW / 2 + 4 * K - P, -SH / 2 + 4 * K - P], [SW / 2 - 4 * K - 7 * K - P, SH / 2 - 4 * K - 5 * K - P]].forEach(([x21, y21], i) => {
          if (!a21[i]) return;
          ctx.globalAlpha = Math.min(1, lit * a21[i] * (1 + L.flash * 0.4)); ctx.drawImage(N21, Math.round(x21), Math.round(y21));
        });
        ctx.globalAlpha = 1;
      }
      // (not over the LED board: its dots lighting outward are the impact, and a pink wash there filtered to teal)
      if (L.flash > 0 && !(G && k >= HOME)) { ctx.globalAlpha = L.flash * 0.35; ctx.fillStyle = '#FFE6FA'; ctx.fillRect(-SW / 2 + 2 * K, -SH / 2 + 2 * K, SW - 4 * K, SH - 4 * K); }
      rim();
      // the script copies (and their Ds) in the air over the street
      for (const op of L.ops) {
        ctx.save(); ctx.translate(op.x, op.y); ctx.rotate(op.rot); if (op.sc !== 1) ctx.scale(op.sc, op.sc);
        ctx.globalAlpha = Math.max(0, Math.min(1, op.a * lit));
        if (op.bounds) { ctx.restore(); continue; }
        if (op.giant) {
          // the laser's outline: drawn on as the head passes (kept between ticks, wiped when a new cycle starts)
          if (op.n < traced) { trace.ctx.clearRect(0, 0, GW2, GH2); traced = 0; }
          trace.ctx.fillStyle = '#BFF8FF';
          for (; traced < op.n; traced++) trace.ctx.fillRect(P + PATH[traced][0] - K / 2, P + PATH[traced][1] - K / 2, K, K);
          if (op.fill > 0) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * op.fill; ctx.drawImage(GIANT, -GW2 / 2, -GH2 / 2); ctx.globalAlpha = a0; }
          if (LZ) { ctx.filter = `blur(${1.6 * K}px)`; ctx.drawImage(trace.c, -GW2 / 2, -GH2 / 2);
            ctx.filter = 'none'; ctx.drawImage(trace.c, -GW2 / 2, -GH2 / 2); }
          ctx.restore(); continue;
        }
        if (op.keepD !== undefined && op.keepD < 1) { const sy = Math.round(P + ah * (1 - op.keepD)); ctx.drawImage(op.img, 0, sy, op.w, op.h - sy, -op.w / 2, -op.h / 2 + sy, op.w, op.h - sy); }
        else ctx.drawImage(op.img, -op.w / 2, -op.h / 2);
        ctx.restore();
      }
      // 'pixels': the particles, drawn on their own layer then laid on with a soft glow
      if (L.parts > 0) {
        if (!pcv) pcv = pixelCanvas(CW, CH);
        const pc = pcv.ctx; pc.clearRect(0, 0, CW, CH);
        for (let ci = 0; ci < 2; ci++) {
          pc.fillStyle = PCOL[ci];
          for (const q of PART) {
            if (q.c !== ci || k < q.ts) continue;
            const u = clamp01((k - q.ts) / PFLY), e = inOut(u), m = 1 - e;
            const x = m * m * q.sx + 2 * m * e * q.cx + e * e * q.tx, y = m * m * q.sy + 2 * m * e * q.cy + e * e * q.ty;
            pc.fillRect(Math.round(hx + x - K / 2), Math.round(hy + y - K / 2), K, K);
          }
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 0.7 * L.parts * lit; ctx.filter = `blur(${1.4 * K}px)`; ctx.drawImage(pcv.c, 0, 0);
        ctx.filter = 'none'; ctx.globalAlpha = L.parts * lit; ctx.drawImage(pcv.c, 0, 0);
        ctx.translate(hx, hy);
      }
      // the beams: every burning copy's edge into the laser head, in its own colour, and the head
      if (L.head) {
        ctx.lineCap = 'round';
        for (const b of L.beams) {
          const col = Math.abs(b.s) % 2 ? '0,200,240' : '255,111,210';
          ctx.globalAlpha = 0.3 * lit; ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = 3 * K;
          ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(L.head[0], L.head[1]); ctx.stroke();
          ctx.globalAlpha = 0.85 * lit; ctx.strokeStyle = '#F2FEFF'; ctx.lineWidth = 0.8 * K;
          ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(L.head[0], L.head[1]); ctx.stroke();
          ctx.globalAlpha = lit; ctx.drawImage(dot.c, b.x - 3 * K, b.y - 3 * K, 6 * K, 6 * K);
        }
        ctx.globalAlpha = lit; ctx.drawImage(dot.c, L.head[0] - 6 * K, L.head[1] - 6 * K);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
      if (o.pixel) pixelFilter(ctx, CW, CH);
    } };
  }

  if (o.kind === 'bfd') {
    // 5 x 7 pixel letters
    const G = {
      B: ['1111 ', '1   1', '1   1', '1111 ', '1   1', '1   1', '1111 '],
      F: ['11111', '1    ', '1    ', '1111 ', '1    ', '1    ', '1    '],
      D: ['1111 ', '1   1', '1   1', '1   1', '1   1', '1   1', '1111 '],
    };
    const letters = ['B', 'F', 'D'], gap = 2, lh = 7, total = letters.length * lh + (letters.length - 1) * gap;
    const ox = Math.floor((W - 5) / 2), oy = Math.floor((H - total) / 2);
    const bg = hex('#631C1D'), rimO = hex('#3A0F1A'), rimI = hex('#E94B64'), neon = hex('#FA7D4D'), core = hex('#FFF4DA'), glow = hex('#CB3B18');
    const STEP = 0.45, HOLD = 4.2, CYCLE = STEP * 3 + 0.6 + HOLD + 0.8;
    return { canvas: c, tick(dt) {
      t += dt; const k = t % CYCLE;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, bg);
      letters.forEach((ch, li) => {
        let on = k > li * STEP ? 1 : 0;
        if (k > STEP * 3 && k < STEP * 3 + 0.6) on = ((k * 10) | 0) % 2 ? 1 : 0.3;       // the flash once all three are lit
        if (k > CYCLE - 0.8) on = 0;                                                     // off, then again
        if (on && r() < 0.015) on = 0.3;                                                 // a buzz now and then
        const y0 = oy + li * (lh + gap);
        if (!on) { G[ch].forEach((row, y) => [...row].forEach((v, x) => { if (v === '1') put(ox + x, y0 + y, glow); })); return; }   // the tubes, unlit
        G[ch].forEach((row, y) => [...row].forEach((v, x) => {
          if (v !== '1') return;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && bayer(ox + x + dx, y0 + y + dy) < 0.5 * on) put(ox + x + dx, y0 + y + dy, glow);
        }));
        G[ch].forEach((row, y) => [...row].forEach((v, x) => { if (v === '1') put(ox + x, y0 + y, on > 0.5 ? core : neon); }));
      });
      frame(px, W, H, rimO, rimI);
      ctx.putImageData(img, 0, 0);
    } };
  }
  throw new Error('unknown screen ' + o.kind);
}
