/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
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
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
        body:    ['Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'display-xl': ['clamp(2.5rem, 7vw, 5rem)', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
        'display-lg': ['clamp(2rem, 5vw, 3.5rem)',  { lineHeight: '1.1',  letterSpacing: '-0.015em' }],
        'display-md': ['clamp(1.5rem, 3vw, 2.25rem)',{ lineHeight: '1.15', letterSpacing: '-0.01em' }],
        'label-mono': ['0.6875rem', { lineHeight: '1.4', letterSpacing: '0.18em' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
      },
      borderRadius: {
        DEFAULT: '2px',
        sm: '2px',
        md: '4px',
      },
      transitionTimingFunction: {
        'expo-out':  'cubic-bezier(0.16, 1, 0.3, 1)',
        'power2-out':'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      },
      transitionDuration: {
        '200': '200ms',
        '300': '300ms',
        '400': '400ms',
        '600': '600ms',
        '900': '900ms',
      },
      backdropBlur: {
        sm: '4px',
      },
      keyframes: {
        'fade-in': {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-left': {
          '0%':   { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-right': {
          '0%':   { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'draw-line': {
          '0%':   { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        'count-up': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '0%':   { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        pulse: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.4' },
        },
      },
      animation: {
        'fade-in':        'fade-in 0.6s cubic-bezier(0.16,1,0.3,1) both',
        'slide-in-left':  'slide-in-left 0.6s cubic-bezier(0.16,1,0.3,1) both',
        'slide-in-right': 'slide-in-right 0.6s cubic-bezier(0.16,1,0.3,1) both',
        'draw-line':      'draw-line 0.6s cubic-bezier(0.25,0.46,0.45,0.94) both',
        shimmer:          'shimmer 1.5s infinite',
        pulse:            'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
      },
    },
  },
  plugins: [],
}
