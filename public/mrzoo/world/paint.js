// paint.js: the world's pixel toolkit. One palette (palette.js, Vice Orbit), one dither (4x4 Bayer), colours picked
// in OKLab so canvas-drawn layers match the pre-rendered layers that were snapped to the same palette.
import { COLORS, RAMPS } from './palette.js';

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function oklab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}

export const PAL = COLORS.map(hex);
export const PAL_LAB = PAL.map(oklab);
export const RAMP = Object.fromEntries(Object.entries(RAMPS).map(([k, v]) => [k, v.map(hex)]));

/** index of the palette colour nearest an rgb (OKLab, lightness weighted as the palette snapping does) */
export function nearest(rgb) {
  const [L, A, B] = oklab(rgb);
  let best = 0, bd = Infinity;
  for (let i = 0; i < PAL_LAB.length; i++) {
    const p = PAL_LAB[i], d = 1.6 * (p[0] - L) ** 2 + (p[1] - A) ** 2 + (p[2] - B) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** for each palette colour, the one a shading step darker (same family by hue, lower lightness) */
export const DARKER = PAL_LAB.map((p, i) => {
  let best = i, bd = Infinity;
  for (let j = 0; j < PAL_LAB.length; j++) {
    const q = PAL_LAB[j], dl = p[0] - q[0];
    if (dl < 0.06 || dl > 0.30) continue;
    const d = (dl - 0.13) ** 2 * 0.6 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2;
    if (d < bd) { bd = d; best = j; }
  }
  return best;
});

/** a ramp of rgb stops → a function t (0..1) + pixel (x, y) → rgb, two-colour ordered dither between neighbours */
export function dithered(stops) {
  const n = stops.length - 1;
  return (t, x, y) => {
    const f = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(f), n - 1), k = f - i;
    return k > bayer(x, y) ? stops[i + 1] : stops[i];
  };
}

/** an ImageData-backed art-resolution canvas */
export function pixelCanvas(w, h, read = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', read ? { willReadFrequently: true } : undefined);
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

/** load an image, resolve with its pixels (same origin) */
export function loadPixels(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const { c, ctx } = pixelCanvas(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, 0, 0);
      res({ img, w: img.naturalWidth, h: img.naturalHeight, data: ctx.getImageData(0, 0, c.width, c.height).data });
    };
    img.onerror = rej;
    img.src = src;
  });
}

export const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// A muted film loop (base + .webm/.mp4) that costs nothing until the world wants it. Built paused at preload
// 'metadata' with its sources held back (WebKit fetches whatever a <video> has, whatever its preload says);
// setActive(true) hands them over at preload 'auto' and plays (never under Reduce Motion), setActive(false) pauses.
// world.js drives it from each layer's warm check and the tab's visibility.
export function loopVideo(base, extra) {
  const vid = document.createElement('video');
  Object.assign(vid, { muted: true, loop: true, playsInline: true, preload: 'metadata' }, extra);
  vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
  let held = true;
  function setActive(on) {
    if (!on) { vid.pause(); return; }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (vid.preload !== 'auto') vid.preload = 'auto';
    if (held) {
      held = false;
      for (const [ext, type] of [['webm', 'video/webm'], ['mp4', 'video/mp4']]) { const so = document.createElement('source'); so.src = `${base}.${ext}`; so.type = type; vid.appendChild(so); }
    }
    vid.play().catch(() => {});
  }
  return { vid, setActive };
}

/** a tiny seeded PRNG so procedural layers look the same on every visit */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** OKLab → sRGB [r, g, b] 0-255 */
export function fromOklab([L, A, B]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  return lin.map((v) => { v = Math.min(1, Math.max(0, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); });
}

/** the understated version of a colour (after asciigen.art's blue planet): less chroma, a little darker */
export function mute(rgb, chroma = 0.5, light = 0.86) {
  const [L, A, B] = oklab(rgb);
  return fromOklab([L * light, A * chroma, B * chroma]);
}

export const GLYPHS = ' .:-=+*#%@';
