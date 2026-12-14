// Controls which sections appear on the page, in what order, below the
// hero. To hide a section without deleting its content, set visible:
// false. To reorder, change `order` (or just reorder this array — order
// is applied via a stable sort, so array position is the tiebreaker).
//
// `component` is one of: 'caseStudy' | 'broadway' | 'whale' | 'info'. Sections
// with genuinely custom behavior (like the hero) aren't part of this
// list at all — they're rendered directly in index.astro.
import { caseStudies } from './caseStudies.js';

// navLabel/navTarget: entries WITH these appear as pills in the hamburger
// site nav (SiteNav.astro); navTarget is the DOM id the pill scrolls to.
// Entries without navLabel stay out of the menu. These
// fields are inert if the nav is disabled (SHOW_SITE_NAV in index.astro).
export const sections = [
  { id: 'doordash', component: 'caseStudy', order: 3, visible: true, props: caseStudies.doordash, navLabel: 'DoorDash', navTarget: 'section-doordash' },
  // On-Demand Brand Design (pill 'Brand Design') -> /brand-design, /brandsites, and the old /brand-sites kept via linkAliases.
  { id: 'brandsites', component: 'caseStudy', order: 3.5, visible: true, props: caseStudies.brandsites, navLabel: 'Brand Design', navTarget: 'section-brandsites', linkAliases: ['brand-sites'] },
  { id: 'infinity', component: 'caseStudy', order: 4, visible: true, props: caseStudies.infinity, navLabel: 'Infiniti', navTarget: 'section-infinity' },
  { id: 'broadway', component: 'broadway', order: 5, visible: true, navLabel: 'Broadway', navTarget: 'section-broadway' },
  { id: 'microsoft', component: 'caseStudy', order: 6, visible: true, props: caseStudies.microsoft, navLabel: 'Microsoft', navTarget: 'section-microsoft' },
  { id: 'pge', component: 'caseStudy', order: 7, visible: true, props: caseStudies.pge, navLabel: 'PG&E', navTarget: 'section-pge' },
  // Ai Native (Almost). Hidden; its slot goes to Mr. Zoo.
  { id: 'doritos', component: 'caseStudy', order: 7.5, visible: false, props: caseStudies.doritos, navLabel: 'Doritos', navTarget: 'section-doritos' },
  // Proficient in Artificial Intelligence — Mr. Zoo, in Doritos's slot. id 'zoo', NOT 'mrzoo': every
  // pill's id is also a short link (bfdworks.com/<id>, [SECTION LINKS] below), and /mrzoo is the app's
  // own page. Links: /mr-zoo and /zoo.
  { id: 'zoo', component: 'caseStudy', order: 7.5, visible: true, props: caseStudies.zoo, navLabel: 'Mr. Zoo', navTarget: 'section-zoo' },
  { id: 'amazon', component: 'caseStudy', order: 8, visible: true, props: caseStudies.amazon, navLabel: 'Amazon', navTarget: 'section-amazon' },
  { id: 'seamless', component: 'caseStudy', order: 9, visible: true, props: caseStudies.seamless, navLabel: 'Seamless', navTarget: 'section-seamless' },
  { id: 'jello', component: 'caseStudy', order: 10, visible: true, props: caseStudies.jello, navLabel: 'Jell-O', navTarget: 'section-jello' },
  { id: 'goodyear', component: 'caseStudy', order: 11, visible: true, props: caseStudies.goodyear, navLabel: 'Goodyear', navTarget: 'section-goodyear' },
  // Trump Machine — between Goodyear and the MetLife closer.
  { id: 'trump', component: 'caseStudy', order: 11.3, visible: true, props: caseStudies.trump, navLabel: 'Trump Machine', navTarget: 'section-trump' },
  // Book Club mini-section; nav pill "Broadcast".
  { id: 'bookclub', component: 'caseStudy', order: 11.35, visible: true, props: caseStudies.bookclub, navLabel: 'Broadcast', navTarget: 'section-bookclub' },
  // MetLife is the CLOSER: last section, after the Goodyear blimp. Goodyear's top cloud breaks into
  // Jell-O again, as originally composed.
  { id: 'metlife', component: 'caseStudy', order: 11.5, visible: true, props: caseStudies.metlife, navLabel: 'MetLife', navTarget: 'section-metlife' },
  // The Deep: scroll-depth marker after the MetLife closer — whale vs squid, off the left edge.
  // No navLabel: you EARN the whale by scrolling.
  { id: 'whale', component: 'whale', order: 12, visible: true },
  { id: 'info', component: 'info', order: 99, visible: true, navLabel: 'Info', navTarget: 'section-info' },
];

// A section's display name: the headline as the page sets it, one line.
// Broadway is the one section whose title lives in its own component, and
// some sections carry their headline as a FEATURE title rather than an intro
// one (Broadcast), so fall through before resorting to the pill.
export const sectionName = (s) => (s.component === 'broadway'
  ? 'This is Broadway'
  : String(s.props?.intro?.title ?? s.props?.feature?.title ?? s.navLabel ?? s.id)
      .replace(/\s*\n\s*/g, ' '));

// [SECTION LINKS]: every section with a nav pill gets a short link, bfdworks.com/<name>, named
// after its pill — PG&E → /pge, Trump Machine → /trump-machine, Jell-O → /jello — plus its registry
// id where that differs (/infinity, /trump, /bookclub). src/pages/[link].astro renders each as a
// tiny page carrying the section's own link-preview title, which forwards to /#section-<id>;
// [DEEP LINK] in main.js lands it the way a menu pill does. The same names work as hashes on the
// homepage itself (bfdworks.com/#pge). linkAliases keeps a renamed pill's old short link alive
// (Brand Sites -> Brand Design kept /brand-sites).
export const linkSlug = (label) => label.toLowerCase()
  .replace(/[^a-z0-9 ]+/g, '').trim().replace(/\s+/g, '-');
export const sectionLinks = sections
  .filter((s) => s.visible && s.navLabel && s.navTarget)
  .flatMap((s) => [...new Set([linkSlug(s.navLabel), s.id, ...(s.linkAliases ?? [])])]
    .map((slug) => ({ slug, target: s.navTarget, name: sectionName(s) })));
