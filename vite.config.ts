import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { localServer } from './server/local'
import { checkPublicEnv } from './scripts/public-env'
export default defineConfig(({ command }) => ({
  resolve: {
    alias:
      command === 'build'
        ? {
            'tesseract.js-core/tesseract-core-lstm.wasm.js?url':
              'tesseract.js-core/tesseract-core-lstm.js?url',
          }
        : undefined,
  },
  plugins: [
    react(),
    tailwind(),
    {
      name: 'check-public-env',
      configResolved(config) {
        checkPublicEnv(config.env)
      },
    },
    {
      name: 'private-development',
      configureServer(server) {
        if (process.env.VITEST) return
        if (!server.config.env.VITE_SUPABASE_URL || process.env.VYRA_DB)
          server.middlewares.use('/api/local', localServer(server.httpServer))
      },
    },
  ],
  server: {
    hmr: process.env.VYRA_DB === 'memory://' ? false : undefined,
    allowedHosts: ['792d4917825881919ad9bb0447c103d8--3000--preview.chatgpt.site'],
    fs: {
      deny: [
        '.env',
        '.env.*',
        '**/.env*',
        '**/*.{crt,pem,sqlite,sqlite*}',
        '**/.git/**',
        '**/.agents/**',
        '**/.local/**',
        '**/server/**',
      ],
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        assetFileNames: (asset) =>
          asset.names[0]?.includes('traineddata')
            ? 'assets/ocr/[name][extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
}))
