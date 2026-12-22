import type { Plugin } from 'vite';
import { MOODS } from './src/journey/moods';
import { ROUTES } from './src/journey/stations';

const SITE = 'https://monsoon-window.farshaikh17.workers.dev';
/** Everything that can be sent as a link: the calm views, and the journeys. */
export const RIDES = [
  ...MOODS.map((m) => ({ id: m.id, name: m.name, say: `${m.say}. A window seat on a train, free, with nothing to install.`, to: `mood=${m.id}` })),
  ...ROUTES.map((r) => ({ id: `line-${r.id}`, name: r.name, say: `${r.tagline}. A window seat on a train, free, with nothing to install.`, to: `a=${r.first}` })),
];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const shell = (title: string, head: string, body: string) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${esc(title)}</title>${head}
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;box-sizing:border-box;background:#16384a;color:#eef4ee;font:18px/1.4 system-ui,sans-serif;text-align:center}h1{margin:0;font-size:32px}p{margin:0;max-width:42ch}a{padding:12px 24px;background:#ffc61c;color:#17130d;font-weight:700;text-decoration:none;border-radius:3px}</style></head>
<body>${body}</body></html>
`;
/** Messaging apps read the picture and words from these small pages; people pass straight through to the train. */
export const ridePage = (r: (typeof RIDES)[number]) => shell(`${r.name} · Monsoon Window`, `
<meta name="description" content="${esc(r.say)}" /><link rel="canonical" href="${SITE}/ride/${r.id}/" /><link rel="icon" href="/icon.svg" type="image/svg+xml" />
<meta property="og:site_name" content="Monsoon Window" /><meta property="og:type" content="website" /><meta property="og:url" content="${SITE}/ride/${r.id}/" /><meta property="og:title" content="${esc(r.name)}" /><meta property="og:description" content="${esc(r.say)}" />
<meta property="og:image" content="${SITE}/share/${r.id}.jpg" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="${esc(`${r.name}, seen from a train window`)}" /><meta name="twitter:card" content="summary_large_image" />
<script src="/go.js" data-to="${r.to}"></script>`, `<h1>${esc(r.name)}</h1><p>${esc(r.say)}</p><a href="/#${r.to}">Take the window seat</a>`);
export const lostPage = shell('Not on this line · Monsoon Window', '<meta name="robots" content="noindex" />', '<h1>This station is not on the line</h1><p>The link may have been cut short. The train is still running.</p><a href="/">Go to the train</a>');

export function sharePages(preview = false): Plugin {
  return { name: 'share-pages', apply: 'build', generateBundle() {
    if (preview) return; const out = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source });
    for (const r of RIDES) out(`ride/${r.id}/index.html`, ridePage(r)); out('404.html', lostPage);
    out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
    out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...RIDES.map((r) => `ride/${r.id}/`)].map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('\n')}\n</urlset>\n`);
  } };
}
