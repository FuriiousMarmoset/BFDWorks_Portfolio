// Case-film delivery: the films are self-hosted H.264 MP4s.
//
// MEDIA_BASE decides where the bytes come from:
//   Bunny CDN     pull zone bfdworks-media fronting the bfdworks-films storage zone. A custom
//                 media.bfdworks.com CNAME can alias it later; swap the constant then.
//   '/films'      same-origin fallback for offline dev: copy the films into public/films/
//                 (gitignored) and flip this constant locally.
// Posters are tiny and live in the repo (public/assets/films/), so pages paint real frames before any film
// bytes arrive.
export const MEDIA_BASE = 'https://bfdworks-media.b-cdn.net';
export const filmSrc = (name) => `${MEDIA_BASE}/${name}.mp4`;
export const filmPoster = (name) => `/assets/films/${name}_poster.webp`;

// Ambient loop videos: every gif-style loop also serves from Bunny (loops/ prefix in the same pull zone), so
// Vercel carries no video, except the hero (HERO_* + LION_*), which stays same-origin: it is the LCP-critical
// first paint, and a second connection handshake there costs more than the bandwidth saves.
// Posters/stills stay on Vercel with the deploy.
export const LOOP_BASE = `${MEDIA_BASE}/loops`;
