import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/')
          if (normalized.includes('/node_modules/three/')) {
            return 'three-core'
          }
          if (
            normalized.includes('/node_modules/@react-three/') ||
            normalized.includes('/node_modules/postprocessing/') ||
            normalized.includes('/node_modules/three-stdlib/')
          ) {
            return 'r3f-ecosystem'
          }
          if (normalized.includes('/node_modules/gsap/')) {
            return 'gsap'
          }
          if (normalized.includes('/node_modules/@clerk/')) {
            return 'clerk-auth'
          }
        },
      },
    },
  },
  // @ts-expect-error vitest configuration is read by Vitest runner
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/test/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules/**', 'e2e/**'],
  },
})
