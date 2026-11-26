/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,html}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        obsidian: {
          950: '#06090B',
          900: '#080C0E',
          850: '#0B1014',
          800: '#0D1317',
          700: '#131C22',
        },
        emerald: {
          450: '#22C58B',
        },
      },
      boxShadow: {
        'emerald-glow': '0 0 35px -5px rgba(16, 185, 129, 0.25)',
        'emerald-subtle': '0 0 20px -6px rgba(16, 185, 129, 0.15)',
      },
    },
  },
  plugins: [],
};
