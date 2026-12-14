// bfd-icon.js: the BFD hero icon: BFD in Orbitron Black as a solid block, drawn in glowing cyan
// ASCII, its axis tilted toward you a little, turning very slowly all the way round. One element:
//   <script type="module" src="/mrzoo/bfd-icon.js"></script>
//   <bfd-icon turn="40" tilt="14"></bfd-icon>        turn = seconds per full turn; tilt = degrees the axis leans
// Each character cell casts a ray through the extruded letters (a mild perspective), so the faces, side walls and the
// white-hot rim come from the shape itself. It draws only while on screen; Reduce Motion holds it still.
const FONT = '900 330px Orbitron';
const GLYPHS = ' .:-=+*#%@';
const CYAN = [0, 232, 255], ICE = [157, 246, 255], WHITE = [255, 255, 255];
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// (with the build, build.js) a cell's place in the build, the same every draw
const cellRank = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
const NOISE = '%#@:+=*<>/\\';

let maskP = null;
function mask() {
  if (maskP) return maskP;                                        // one font + one mask, however many icons
  maskP = (async () => {
    // Orbitron 900 is self-hosted (/mrzoo/fonts, latin subset, OFL), no Google Fonts call; the wait
    // below stays the readiness check, and a failed load still draws, in the fallback face, after it gives up
    try {
      const face = new FontFace('Orbitron', "url(/mrzoo/fonts/orbitron-900-latin.woff2) format('woff2')", { weight: '900', display: 'block' });
      document.fonts.add(face); await face.load();
    } catch (e) { /* the wait below gives up after 4 s */ }
    for (let i = 0; i < 40 && !(await document.fonts.load(FONT, 'BFD')).length; i++) await new Promise((r) => setTimeout(r, 100));
    const MW = 1000, MH = 330, c = document.createElement('canvas'); c.width = MW; c.height = MH;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('BFD', MW / 2, MH / 2 + 12);
    const a = x.getImageData(0, 0, MW, MH).data, m = new Uint8Array(MW * MH);
    let x0 = MW, x1 = 0, y0 = MH, y1 = 0;
    for (let i = 0; i < MW * MH; i++) if (a[i * 4 + 3] > 127) { m[i] = 1; const px = i % MW, py = (i / MW) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
    // distance to the nearest edge (chamfer, capped), for the rim and the wall normals
    const dist = new Uint8Array(MW * MH).fill(255);
    for (let i = 0; i < MW * MH; i++) if (m[i]) { const px = i % MW, py = (i / MW) | 0; if (!m[i - 1] || !m[i + 1] || !m[i - MW] || !m[i + MW] || px === 0 || py === 0) dist[i] = 0; }
    for (let pass = 0; pass < 6; pass++) for (let i = MW + 1; i < MW * MH - MW - 1; i++) if (m[i]) dist[i] = Math.min(dist[i], dist[i - 1] + 1, dist[i + 1] + 1, dist[i - MW] + 1, dist[i + MW] + 1);
    return { MW, MH, m, dist, cx: (x0 + x1 + 1) / 2, cy: (y0 + y1 + 1) / 2, w: x1 + 1 - x0, h: y1 + 1 - y0, box: [x0, x1 + 1, y0, y1 + 1] };
  })();
  return maskP;
}

class BfdIcon extends HTMLElement {
  connectedCallback() {
    if (this._c) return;
    this.style.display = this.style.display || 'block';
    this._c = document.createElement('canvas');
    this._c.style.cssText = 'display:block;width:100%;height:100%';
    this._c.setAttribute('aria-hidden', 'true');
    this.appendChild(this._c);
    this.setAttribute('role', 'img'); if (!this.getAttribute('aria-label')) this.setAttribute('aria-label', 'BFD');
    this._g = document.createElement('canvas');
    this._t0 = performance.now();
    this._reduce = matchMedia('(prefers-reduced-motion: reduce)');
    // with the build (html.build-on) the sign starts empty and waits for buildIn() (build.js's 5th step); 45 s on it
    // shows anyway
    this._build = document.documentElement.classList.contains('build-on') ? 0 : 1;
    if (this._build < 1) {
      const show = () => { if (this._build === 0 && !this._building) { this._build = 1; if (this._mk) this._draw(this._angle ?? 0.35); } };
      setTimeout(() => { if (!document.documentElement.classList.contains('bz-run')) show(); }, 4000);   // (build.js isn't running)
      setTimeout(show, 45000);
    }
    new ResizeObserver(() => this._fit()).observe(this);
    this._readyP = mask().then((mk) => { this._mk = mk; this._fit(); this._loop(); });
  }
  /** (build.js): the sign builds itself, its cells landing in a scattered order, each flickering through noise
   *  characters first; resolves when it's whole */
  async buildIn(ms = 1400) {
    await this._readyP;
    this._building = true;
    const t0 = performance.now();
    await new Promise((res) => {
      const step = (now) => {
        this._build = Math.min(1, (now - t0) / ms) * 1.15;
        this._draw(this._angle ?? 0.35);
        if (this._build < 1.15) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    this._build = 1; this._building = false; this._draw(this._angle ?? 0.35);
  }
  _fit() {
    const r = this.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    this._dpr = dpr;
    this._c.width = Math.max(1, Math.round(r.width * dpr)); this._c.height = Math.max(1, Math.round(r.height * dpr));
    this._g.width = this._c.width; this._g.height = this._c.height;
    if (this._mk) this._draw(this._angle ?? 0);
  }
  _loop() {
    // (it holds still while the page is being scrolled, and picks up a moment after; at a turn every 40 s nobody sees
    // the pause, and drawing it takes the main thread long enough to hitch a scroll)
    let lastScroll = -1e9;
    addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
    // (its own clock, running only while it turns, so it picks up where it paused instead of jumping ahead)
    let clock = 0, prev = 0, raf = 0;
    const step = (now) => {
      const dt = Math.max(0, Math.min(100, now - prev)); prev = now;
      if (!document.hidden && (now - lastScroll > 220 || this._angle == null)) {
        clock += dt;
        const turn = parseFloat(this.getAttribute('turn') || '40');
        const th = this._reduce.matches ? 0.35 : (clock / 1000 / turn) * Math.PI * 2 + 0.35;
        // (Reduce Motion: the still is drawn once, not again 30 times a second; a resize redraws it in _fit)
        if (this._building) this._angle = th;                      // (buildIn draws while it builds)
        else if (th !== this._angle && now - (this._last || 0) > 1000 / 30) { this._draw(th); this._last = now; }
      }
      raf = requestAnimationFrame(step);
    };
    // no frames at all while it's off screen (otherwise it asks for every one and skips the drawing);
    // the observer stops the loop and starts it again, the clock's `prev` reset so the pause doesn't count as turn
    new IntersectionObserver((es) => {
      const on = es[es.length - 1].isIntersecting;
      if (on && !raf) { prev = performance.now(); raf = requestAnimationFrame(step); }
      else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: '50px' }).observe(this);
  }
  _draw(th) {
    this._angle = th;
    const mk = this._mk, c = this._c, ctx = c.getContext('2d'), g = this._g, gx = g.getContext('2d');
    const W = c.width, H = c.height, dpr = this._dpr;
    // the block, in mask px: the letters' box plus their depth, fitted into the element with room to turn
    const D = 46, ext = Math.hypot(mk.w / 2, D) + 10;
    const S = Math.min(W / (2 * ext), H / (mk.h * 1.55));        // device px per mask px
    // one character cell ~ 1/95 of the element's width (~90 columns across), or cell="px"
    const cell = Math.max(4, parseFloat(this.getAttribute('cell') || '0') || W / dpr / 95) * dpr, cw = cell, ch = Math.round(cell * 1.72);
    const tilt = (parseFloat(this.getAttribute('tilt') || '14') * Math.PI) / 180;
    const cy = Math.cos(th), sy = Math.sin(th), cx = Math.cos(tilt), sx = Math.sin(tilt);
    // camera → object: undo the tilt (about x), then the turn (about y)
    const toObj = (v) => { const y1 = v[1] * cx + v[2] * sx, z1 = -v[1] * sx + v[2] * cx; return [v[0] * cy - z1 * sy, y1, v[0] * sy + z1 * cy]; };
    const toCam = (v) => { const x1 = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy; return [x1, v[1] * cx - z1 * sx, v[1] * sx + z1 * cx]; };
    const F = 9000;                                               // camera distance, mask px: barely any perspective
    const L = (() => { const l = [-0.35, -0.55, -0.76], n = Math.hypot(...l); return l.map((v) => v / n); })();
    gx.clearRect(0, 0, W, H);
    gx.font = `700 ${Math.round(ch * 0.95)}px ui-monospace, "SF Mono", Menlo, monospace`; gx.textBaseline = 'top';
    const { MW, MH, m, dist } = mk;
    const inside = (x, y) => { const xi = x | 0, yi = y | 0; return xi >= 0 && yi >= 0 && xi < MW && yi < MH && m[yi * MW + xi]; };
    const build = this._build ?? 1;
    for (let py = 0; py < H; py += ch) for (let px = 0; px < W; px += cw) {
      // (building: a cell not reached yet is skipped; one just reached shows noise in the rim's white-cyan)
      const rank = build < 1.15 ? cellRank(px / cw, py / ch) : 0;
      if (rank > build) continue;
      const fresh = build < 1.15 && rank > build - 0.15;
      const X = (px + cw / 2 - W / 2) / S, Y = (py + ch / 2 - H / 2) / S;
      const o = toObj([0, 0, -F]), d0 = toObj([X, Y, F]); const n = Math.hypot(...d0); const d = d0.map((v) => v / n);
      // the slab |z| <= D
      if (Math.abs(d[2]) < 1e-6) continue;
      let t0 = (-D - o[2]) / d[2], t1 = (D - o[2]) / d[2]; if (t0 > t1) [t0, t1] = [t1, t0];
      // (only the stretch of the ray over the letters' box is marched. Edge-on, the slab alone is miles long
      // and a draw would take up to ~90k steps a cell: a long freeze every 20 s. `a` is where the march starts: t0, the
      // slab face, unless the box cuts in later, in which case it can't be a face hit)
      let a = t0, z = t1;
      const clip = (p0, dv, lo, hi) => { if (Math.abs(dv) < 1e-9) return p0 >= lo && p0 <= hi; let u = (lo - p0) / dv, v = (hi - p0) / dv; if (u > v) [u, v] = [v, u]; if (u > a) a = u; if (v < z) z = v; return a <= z; };
      if (!clip(o[0] + mk.cx, d[0], mk.box[0], mk.box[1]) || !clip(o[1] + mk.cy, d[1], mk.box[2], mk.box[3])) continue;
      const steps = Math.ceil(Math.hypot(d[0], d[1]) * (z - a)) + 1;
      const dt = (z - a) / Math.max(1, steps);
      let hit = -1, hx = 0, hy = 0;
      for (let i = 0; i <= steps; i++) {
        const t = a + i * dt, x = o[0] + d[0] * t + mk.cx, y = o[1] + d[1] * t + mk.cy;
        if (inside(x, y)) { hit = i; hx = x; hy = y; break; }
      }
      if (hit < 0) continue;
      let nObj, rim = false;
      const face = hit === 0 && a === t0;
      if (face) {                                                 // a face: the plane it came in through
        const zin = o[2] + d[2] * t0; nObj = [0, 0, zin < 0 ? -1 : 1];
        rim = dist[(hy | 0) * MW + (hx | 0)] < Math.max(3, 0.75 * cw / S);   // the edge band, one cell thick
      } else {                                                    // a side wall: the mask's edge normal
        const gxv = (inside(hx + 2, hy) ? 1 : 0) - (inside(hx - 2, hy) ? 1 : 0), gyv = (inside(hx, hy + 2) ? 1 : 0) - (inside(hx, hy - 2) ? 1 : 0);
        const ln = Math.hypot(gxv, gyv) || 1; nObj = [-gxv / ln, -gyv / ln, 0];
        if (!gxv && !gyv) nObj = [-Math.sign(d[0]) || 1, 0, 0];
      }
      const nc = toCam(nObj);
      const diff = clamp(nc[0] * L[0] + nc[1] * L[1] + nc[2] * L[2]);
      const facing = -nc[2];                                      // toward the camera
      let b = face ? 0.3 + 0.7 * diff : 0.18 + 0.5 * diff * clamp(facing + 0.4);
      const col = rim ? mix(ICE, WHITE, 0.75) : b > 0.7 ? mix(CYAN, ICE, ((b - 0.7) / 0.3) * 0.6) : mix(CYAN.map((v) => v * 0.32), CYAN, b / 0.7);
      gx.fillStyle = fresh ? `rgb(${ICE[0]},${ICE[1]},${ICE[2]})` : `rgb(${col[0]},${col[1]},${col[2]})`;
      // one character per surface: % on the faces, @ on the lit rim, : down the walls
      gx.fillText(fresh ? NOISE[(Math.random() * NOISE.length) | 0] : face ? (rim ? '@' : '%') : (b > 0.32 ? ':' : '.'), px, py);
    }
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = `blur(${Math.round(22 * dpr)}px)`; ctx.globalAlpha = 0.85; ctx.drawImage(g, 0, 0);
    ctx.filter = `blur(${Math.round(6 * dpr)}px)`; ctx.globalAlpha = 0.9; ctx.drawImage(g, 0, 0);
    ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(g, 0, 0);
  }
}
customElements.define('bfd-icon', BfdIcon);
