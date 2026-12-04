import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|zustand|use-sync-external-store)[\\/]/,
              priority: 30,
              minSize: 0,
            },
            {
              name: 'clerk-auth',
              test: /[\\/]node_modules[\\/]@clerk[\\/]/,
              priority: 25,
              minSize: 0,
            },
            {
              name: 'gsap',
              test: /[\\/]node_modules[\\/]gsap[\\/]/,
              priority: 25,
              minSize: 0,
            },
            {
              name: 'three-core',
              test: /[\\/]node_modules[\\/]three[\\/]/,
              priority: 20,
              minSize: 0,
            },
            {
              name: 'r3f-ecosystem',
              test: /[\\/]node_modules[\\/](@react-three|postprocessing|three-stdlib)[\\/]/,
              priority: 15,
              minSize: 0,
            },
          ],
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
