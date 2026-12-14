// @ts-check
import { defineConfig } from 'astro/config';
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';

// public/ is copied raw, so the /mrzoo scripts would ship unminified. Minify every dist/mrzoo/**/*.js after the
// build (all ES modules); one that won't transform fails the build rather than shipping. HTML and everything
// outside dist/mrzoo are left alone.
const minifyMrzoo = {
  name: 'minify-mrzoo',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = join(fileURLToPath(dir), 'mrzoo');
      if (!existsSync(root)) return;
      const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.js')).sort();
      let before = 0, after = 0;
      const failed = [];
      for (const f of files) {
        const path = join(root, f);
        const src = await readFile(path, 'utf8');
        try {
          const { code } = await transform(src, { loader: 'js', format: 'esm', minify: true, target: 'esnext', legalComments: 'none' });
          await writeFile(path, code);
          before += Buffer.byteLength(src); after += Buffer.byteLength(code);
        } catch (e) { failed.push(`${f}: ${e instanceof Error ? e.message : e}`); }
      }
      if (failed.length) throw new Error(`minify-mrzoo: ${failed.length} file(s) failed\n${failed.join('\n')}`);
      logger.info(`minified ${files.length} files in dist/mrzoo: ${before} → ${after} bytes`);
    },
  },
};

// https://astro.build/config
export default defineConfig({
  // Canonical origin, used by Astro for canonical/sitemap URL generation.
  // Preview builds still work; their canonical points at the main domain.
  site: 'https://bfdworks.com',
  build: {
    // Ship all CSS inline in the HTML: removes the render-blocking
    // stylesheet round-trip (~150ms mobile FCP).
    inlineStylesheets: 'always',
  },
  integrations: [minifyMrzoo],
});
