import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

function inlinePublicAssets(): Plugin {
  const assetUrls = new Map<string, string>();
  const mimeTypes: Record<string, string> = {
    '.avif': 'image/avif',
    '.gif': 'image/gif',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.wav': 'audio/wav',
  };

  const inlineAssets = (code: string): string => {
    let result = code;
    for (const [url, dataUri] of assetUrls) {
      if (result.includes(url)) {
        result = result.split(url).join(dataUri);
      }
    }
    return result;
  };

  return {
    name: 'inline-public-assets',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      const publicDir = path.resolve(import.meta.dirname, 'public');
      const addFiles = (directory: string): void => {
        for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
          const filePath = path.join(directory, entry.name);
          if (entry.isDirectory()) {
            addFiles(filePath);
            continue;
          }

          const extension = path.extname(entry.name).toLowerCase();
          const mimeType = mimeTypes[extension];
          if (!mimeType) {
            continue;
          }

          const relativePath = path.relative(publicDir, filePath).split(path.sep).join('/');
          const data = fs.readFileSync(filePath).toString('base64');
          assetUrls.set(`/${relativePath}`, `data:${mimeType};base64,${data}`);
        }
      };

      if (fs.existsSync(publicDir)) {
        addFiles(publicDir);
      }
    },
    transform(code) {
      const result = inlineAssets(code);
      return result === code ? null : {code: result, map: null};
    },
    transformIndexHtml(html) {
      return inlineAssets(html);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      inlinePublicAssets(),
      viteSingleFile(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      copyPublicDir: false,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    },
  };
});
