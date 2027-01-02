import { readFileSync } from 'node:fs';
import { build, defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { HOME, notFound, PAGES, renderPage, shareTags, sitemap } from './src/site/pages';
// @ts-ignore
import { handleApiRequest } from './server/api.js';

function leaderboardApiPlugin(): Plugin {
  return {
    name: 'skilltype-leaderboard-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const handled = await handleApiRequest(req, res);
          if (!handled) {
            next();
          }
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

/** Puts the loading animation in the HTML of both pages, so a slow connection never shows an empty screen. */
function loaderPlugin(): Plugin {
  return {
    name: 'skilltype-loader',
    transformIndexHtml: html => html
      .replace('</head>', () => readFileSync('src/loader.html', 'utf8') + '</head>')
      .replace('<div id="root"></div>', '<div id="root"><div class="st-load" role="status"><div class="st-keys" aria-hidden="true"><i style="--i:0">S</i><i style="--i:1">K</i><i style="--i:2">I</i><i style="--i:3">L</i><i style="--i:4">L</i><i style="--i:5">E</i><i style="--i:6">N</i><i style="--i:7">C</i><i style="--i:8">E</i></div><p>Loading…</p><small aria-hidden="true">Slow network. Still working…</small></div></div>'),
  };
}

/** Writes the reading pages (src/site/pages.ts), the sitemap and the page for wrong addresses, and fills the head of the home page. */
function sitePlugin(): Plugin {
  const css = () => (readFileSync('src/site/header.css', 'utf8') + readFileSync('src/site/site.css', 'utf8')).replace(/\s*\n\s*/g, '');
  return {
    name: 'skilltype-site',
    transformIndexHtml: (html, ctx) => ctx.path !== '/index.html' ? html : html
      .replace('<!--site-head-->', () => `<title>${HOME.title}</title>\n<meta name="description" content="${HOME.description}">\n${shareTags('/', HOME.title, HOME.description)}\n${HOME.data}`)
      .replace('<!--site-plain-->', () => HOME.plain),
    async generateBundle(_, bundle) {
      // The header as one small piece of code for the HTML itself.
      const built = await build({ configFile: false, logLevel: 'silent', publicDir: false, build: { write: false, lib: { entry: 'src/site/header.ts', formats: ['iife'], name: 'skHeader' } } });
      const inline = (Array.isArray(built) ? built[0] : built as any).output[0].code.trim().replace(/<\/script/g, '<\\/script');
      const needs = (fileName: string, seen = new Set<string>()): string[] => {
        const f = bundle[fileName]; if (seen.has(fileName) || f?.type !== 'chunk') return []; seen.add(fileName);
        return [`/${fileName}`, ...f.imports.flatMap(x => needs(x, seen))];
      };
      const files = (name?: string) => name ? needs(Object.values(bundle).find(f => f.type === 'chunk' && f.isEntry && f.name === name)!.fileName) : [];
      for (const p of PAGES) this.emitFile({ type: 'asset', fileName: `${p.path.slice(1)}index.html`, source: renderPage(p, css(), files(p.script), inline) });
      this.emitFile({ type: 'asset', fileName: '404.html', source: notFound(css()) });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0], page = PAGES.find(p => p.path === path || p.path === `${path}/`);
        if (!page && path !== '/sitemap.xml') return next();
        res.setHeader('Content-Type', page ? 'text/html; charset=utf-8' : 'application/xml');
        res.end(page ? renderPage(page, css(), [`/src/site/${page.script ?? 'header'}.ts`]) : sitemap());
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), sitePlugin(), loaderPlugin(), leaderboardApiPlugin()],
  // Three apps: the site with Cosmic Keys, Typing Fighter at /fighter/, and Word Express at /express/. The others are the scripts of the reading pages.
  build: { rollupOptions: { input: { main: 'index.html', fighter: 'fighter/index.html', express: 'express/index.html', speedTest: 'src/site/speedTest.ts', lessonPage: 'src/site/lessonPage.ts', progressPage: 'src/site/progressPage.ts' } } },
  server: {
    port: 5173,
    host: true,
  },
});
