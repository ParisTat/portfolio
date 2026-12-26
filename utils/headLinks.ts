import favicon32 from '../assets/favicons/favicon-32x32.png';
import favicon16 from '../assets/favicons/favicon-16x16.png';
import appleTouch from '../assets/favicons/apple-touch-icon.png';

// The manifest lives in public/: an imported asset this small gets inlined as a data: URL, which the CSP blocks.
// Its icon paths are relative to the manifest, so they resolve under the /portfolio/ base.
const manifestUrl = `${import.meta.env.BASE_URL}site.webmanifest`;

/** Registers favicons and the manifest for Vite + GitHub Pages (shared by every HTML entry). */
export const registerHeadLinks = (head: HTMLHeadElement = document.head): void => {
  const links = [
    { rel: 'icon', type: 'image/png', sizes: '32x32', href: favicon32 },
    { rel: 'icon', type: 'image/png', sizes: '16x16', href: favicon16 },
    { rel: 'apple-touch-icon', sizes: '180x180', href: appleTouch },
    { rel: 'manifest', href: manifestUrl },
  ];
  for (const attrs of links) {
    const link = document.createElement('link');
    Object.entries(attrs).forEach(([k, v]) => link.setAttribute(k, String(v)));
    head.appendChild(link);
  }
};
