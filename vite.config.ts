import { readFileSync } from 'node:fs';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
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

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), loaderPlugin(), leaderboardApiPlugin()],
  // Three pages: the site with Cosmic Keys, Typing Fighter at /fighter/, and Word Express at /express/.
  build: { rollupOptions: { input: { main: 'index.html', fighter: 'fighter/index.html', express: 'express/index.html' } } },
  server: {
    port: 5173,
    host: true,
  },
});
