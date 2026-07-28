/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        // 12 design tokens — all 12 present
        'blueprint-ink':   '#0E2238',
        'blueprint-paper': '#F4F2EC',
        'chalk-line':      '#C9D6E3',
        'brass':           '#A67C3D',
        'signal-amber':    '#D99A3C',
        'graphite-text':   '#1A2530',
        'graphite-muted':  '#6C7785',
        'polished-brass':  '#C99A52',
        'signal-cyan':     '#4CB8C4',
        'oxide-red':       '#B55239',
        'olive-success':   '#6E8B5C',
        'steel-border':    '#30465C',
      },
      fontFamily: {
        display: ['Space Grotesk Variable', 'Space Grotesk', 'system-ui', 'sans-serif'],
        body:    ['Inter Variable', 'Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
