import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

function readPublicTurnstileSiteKey(mode: string): string {
  const env = loadEnv(mode, import.meta.dirname, '');
  const fromEnv = (
    process.env.VITE_TURNSTILE_SITE_KEY ||
    env.VITE_TURNSTILE_SITE_KEY ||
    ''
  ).trim();
  if (fromEnv) return fromEnv;
  try {
    const raw = fs.readFileSync(
      path.resolve(import.meta.dirname, 'wrangler.jsonc'),
      'utf8'
    );
    const parsed = JSON.parse(raw) as {
      vars?: {VITE_TURNSTILE_SITE_KEY?: string};
    };
    const key = parsed?.vars?.VITE_TURNSTILE_SITE_KEY;
    return typeof key === 'string' ? key.trim() : '';
  } catch {
    return '';
  }
}

export default defineConfig(({mode}) => {
  const turnstileSiteKey = readPublicTurnstileSiteKey(mode);
  return {
    define: turnstileSiteKey
      ? {
          'import.meta.env.VITE_TURNSTILE_SITE_KEY':
            JSON.stringify(turnstileSiteKey),
        }
      : {},
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(import.meta.dirname, 'index.html'),
          admin: path.resolve(import.meta.dirname, 'admin.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
      dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
