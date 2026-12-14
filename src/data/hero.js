// ── HERO SWITCHES ────────────────────────────────────────────────────────
// Three independent one-line switches:
//
//   HERO_FILM        what the desktop hero's reveal window plays:
//                    'denman-hype' (the music video) | 'classic' (the HERO_ loop).
//   PHONE_HERO_FILM  what phones play in THE CARD's film box (the black card that
//                    rides up under the lion cover): 'denman-hype' (720p phone copy,
//                    with the Unmute pill) | 'classic' (the HERO_ background loop).
//   FACE_HOME        where the hero's emoji face (click = heart + chase, click again
//                    = the emoji-death egg) lives: 'doordash' (in the sky of the
//                    DoorDash hero photo) | 'hero' (dead centre of the hero window).
//
// Phones never see the face in either FACE_HOME setting.

// ── THE HERO SWITCH ─────────────────────────────────────────────────────
// Decides what the desktop hero's reveal window plays when the lion curtains part:
//
//   'denman-hype'  the 2:00 music video "Denman Hype" (1920x1080, 24fps, with sound).
//                  Plays muted with the site's Unmute pill and film HUD, loops like
//                  every case film, restarts from 0:00 the first time the reveal
//                  opens, and the reveal's last beat keeps the whole 16:9 frame
//                  instead of snapping to full width (which would crop it).
//   'classic'      the HERO_ reveal loop with HERO_poster.webp.
//
// This line is DESKTOP ONLY: the desktop hero is display:none on phones and its
// film and poster are never fetched there. Phones use PHONE_HERO_FILM, next.
export const HERO_FILM = 'denman-hype';

// ── THE PHONE SWITCH ────────────────────────────────────────────────────
// Decides what phones play in THE CARD's film box. Phones never see the desktop
// hero; they open on the lion cover, and THE CARD (black, the fourteen lines, the
// plunger) rides up under it with a 16:9 film box between the lines. That box is
// the phone's hero film:
//
//   'denman-hype'  the music video, WHOLE (16:9 in the 16:9 box, contain, never
//                  cropped), from its 720p phone copy (DENMAN_HYPE.phone below).
//                  Muted autoplay + playsinline + loop, the site's Unmute pill (one
//                  tap = sound, one film at a time) and the phone film bar (play /
//                  mute / fullscreen; no scrubber, so a swipe on the pinned card
//                  can never be caught by it). Poster from the start; the film's
//                  bytes start only when the card begins to rise (the first scroll
//                  off the lion), it pauses when the card is off screen or the next
//                  section has covered it, and sound goes back off then (FAR MUTE's
//                  rule).
//   'classic'      THE CARD with the HERO_ loop, silent, no pill, no bar.
//
// Desktop never changes with this line (THE CARD is display:none there).
export const PHONE_HERO_FILM = 'denman-hype';

// ── THE FACE SWITCH ─────────────────────────────────────────────────────
// Decides where the hero's emoji face lives:
//
//   'doordash'  the face sits in the DoorDash hero photo (the beach billboard at the
//               top of the DoorDash section) at FACE_SPOT below, sized to the frame
//               (4.95% of the frame's height, the share of the hero window it has
//               there: 4.95vh in a window that opens to the full screen; 20px floor,
//               51.3px cap). Same element, same main.js code: first click = heart +
//               it chases the cursor while the cursor is inside the photo, second
//               click = the emoji-death egg, the corpse buried on the PHOTO's floor
//               (it scrolls with the photo), ESCAPE revives, ?tv=dev kills on the
//               first click anywhere. The hero window shows the film (or the classic
//               loop) with nothing over it. The About section's emoji crowd copies
//               this face's size (the top smiley and the bottom mob match), so it
//               follows it here.
//   'hero'      the face dead centre in the hero window, over whichever HERO_FILM is
//               showing.
export const FACE_HOME = 'doordash';

// Where the face sits in the DoorDash photo frame ('doordash' only), as left/top of
// the frame: 23% across, halfway down, i.e. open sky left of the billboard, level
// with the board's middle. The frame is always the photo's 16:7 crop at
// object-position 50% 47%, so this is the same spot of the photo on every desktop
// window. { left: '50%', top: '50%' } = the frame's own centre (on the billboard's
// DELIVERED line).
export const FACE_SPOT = { left: '23%', top: '50%' };

// The film the 'denman-hype' setting plays: Bunny storage zone
// bfdworks-films/<name>.mp4, served through MEDIA_BASE (src/data/media.js);
// the poster is public/assets/films/<name>_poster.webp. New bytes = new
// name, never a same-name re-upload (the CDN serves mixed objects).
export const DENMAN_HYPE = {
  name: 'denman_hype_v2_21', // the second "Done." hits with DONE_II
  // the phones' copy (PHONE_HERO_FILM): same cut, 1280x720 H.264 ~1.85 Mbps
  // + AAC 160k, faststart, 30.3 MB, same Bunny zone; same poster as above
  phone: 'denman_hype_v2_21_720',
  label: 'Denman Hype, a music video by Bryan Denman',
};
