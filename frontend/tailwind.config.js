/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        'blueprint-ink':   'rgb(var(--blueprint-ink-rgb, 14 34 56) / <alpha-value>)',
        'blueprint-paper': 'rgb(var(--blueprint-paper-rgb, 244 242 236) / <alpha-value>)',
        'chalk-line':      'rgb(var(--chalk-line-rgb, 201 214 227) / <alpha-value>)',
        'graphite-text':   'rgb(var(--graphite-text-rgb, 26 37 48) / <alpha-value>)',
        'brass-accent':    'rgb(var(--brass-accent-rgb, 166 124 61) / <alpha-value>)',
        'brass':           'rgb(var(--brass-accent-rgb, 166 124 61) / <alpha-value>)',
        'signal-cyan':     'rgb(var(--signal-cyan-rgb, 76 184 196) / <alpha-value>)',
        'graphite-muted':  '#6C7785',
        'polished-brass':  '#C99A52',
        'steel-border':    '#30465C',
        'olive-success':   '#6E8B5C',
      },
      fontFamily: {
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
        heading: ['Space Grotesk', 'system-ui', 'sans-serif'],
        body:    ['Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '30': '7.5rem',
      },
      borderRadius: {
        DEFAULT: '2px',
        none: '0px',
        sm: '2px',
        md: '2px',
        lg: '2px',
        xl: '2px',
        '2xl': '2px',
        '3xl': '2px',
        full: '9999px',
      },
      boxShadow: {
        none: 'none',
        sm: 'none',
        DEFAULT: 'none',
        md: 'none',
        lg: 'none',
        xl: 'none',
        '2xl': 'none',
      },
      transitionTimingFunction: {
        entrance: 'cubic-bezier(0.16, 1, 0.3, 1)',
        exit: 'cubic-bezier(0.7, 0, 0.84, 0)',
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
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
        pulse:            'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
      },
    },
  },
  plugins: [],
}
