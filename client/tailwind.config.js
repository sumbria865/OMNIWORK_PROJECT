/** @type {import('tailwindcss').Config} */

// Theme-aware colour: the channel triplet lives in a CSS variable (see index.css)
// so the same utility (e.g. text-gray-400, text-green-400) resolves to a
// readable shade in both light and dark mode, and opacity modifiers still work.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: v('brand-300'),
          400: v('brand-400'),
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
        },
        gray: {
          100: v('gray-100'),
          200: v('gray-200'),
          300: v('gray-300'),
          400: v('gray-400'),
          500: v('gray-500'),
          600: v('gray-600'),
          700: v('gray-700'),
        },
        green:  { 300: v('green-300'),  400: v('green-400')  },
        red:    { 300: v('red-300'),    400: v('red-400')    },
        yellow: { 300: v('yellow-300'), 400: v('yellow-400') },
        blue:   { 300: v('blue-300'),   400: v('blue-400')   },
        orange: { 400: v('orange-400') },
        purple: { 400: v('purple-400') },
        teal:   { 400: v('teal-400')   },
        surface: {
          DEFAULT: 'var(--surface)',
          hover:   'var(--surface-hover)',
          border:  'var(--surface-border)',
          muted:   'var(--surface-muted)',
        }
      },
      boxShadow: {
        card: '0 8px 24px rgba(0, 0, 0, 0.18)',
      },
      keyframes: {
        'fade-in':  { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        'fade-in':  'fade-in 0.2s ease-out',
        'slide-up': 'slide-up 0.25s ease-out',
      },
    },
  },
  plugins: [],
}
