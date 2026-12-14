// The Mr. Zoo main page's content, shared by the desktop page (pages/mrzoo/d.astro) and the phone page,
// pages/mrzoo/m.astro, so one copy of the words, the FAQ, the films and the loops serves both.
// Hype film: the 4:5 LinkedIn film (720x900) on Bunny mrzoo/hype/, a new name per cut; its poster is the lion on the
// Be Brave sign (5 s in).
export const HYPE: { src: string; srcPhone: string; poster: string } | null = {
  // Two web cuts of the same film (same frames and audio), each sized to its screen: src = the desktop page's
  // (1296x1620: a 14" laptop's film box at 2x), srcPhone = the phone page's (1080x1350: an iPhone's at 3x)
  src: 'https://bfdworks-media.b-cdn.net/mrzoo/hype/mrzoo_hype_v84_web_desktop_1296.mp4',
  srcPhone: 'https://bfdworks-media.b-cdn.net/mrzoo/hype/mrzoo_hype_v84_web_phone_1080.mp4',
  // the film's opening title card (0.8 s: the pink Xx over Mr. Zoo, its glow 37-63% down the frame)
  poster: 'https://bfdworks-media.b-cdn.net/mrzoo/hype/mrzoo_hype_v84_1440_poster.webp',
};
// Site loop 1 (HEVC .mov + VP9 .webm, 1600x1230 with alpha, 2x for an 800-px slot), on Bunny mrzoo/loops/ (a new
// name per version); the hype film sits below it in .film-end, centred, after the stage
export const LOOP = {
  // (re-rendered at 1920x1476, sharp enough for the 1200 px column; app at 88%; one keyframe per loop; the poster
  // frame 0 shows the app window's header tagline)
  hevc: 'https://bfdworks-media.b-cdn.net/mrzoo/loops/loop1_download_v3_lite_t39_hevc.mov',
  webm: 'https://bfdworks-media.b-cdn.net/mrzoo/loops/loop1_download_v3_lite_t39.webm',
  poster: 'https://bfdworks-media.b-cdn.net/mrzoo/loops/loop1_download_v3_t39_poster.webp',
};
// Site loop 2: the lion carried onto a YouTube video, the take made into a GIF and pasted into Slides (1600x1230
// with alpha), on Bunny mrzoo/loops/ beside loop 1. The copy is placeholder text drafted from what the app does.
export const LOOP2 = {
  // (.mov encoded PREMULTIPLIED: Safari composites HEVC alpha that way, and straight colour at low alpha showed as a
  // bright magenta streak past the YouTube window's edge; the .webm is unaffected)
  hevc: 'https://bfdworks-media.b-cdn.net/mrzoo/loops/loop2_gif_v2_lite_t39_pm_hevc.mov',
  webm: 'https://bfdworks-media.b-cdn.net/mrzoo/loops/loop2_gif_v2_lite_t39.webm',
  poster: 'https://bfdworks-media.b-cdn.net/mrzoo/loops/loop2_gif_v2_t39_poster.webp',
};
