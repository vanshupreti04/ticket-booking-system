/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#EDF0F6',
        card: '#FFFFFF',
        ink: { DEFAULT: '#14213D', soft: '#4A5675', faint: '#8A94AD' },
        line: '#D5DBE8',
        brand: { DEFAULT: '#3B38E8', dark: '#2926C0', tint: '#E6E6FD' },
        stamp: { DEFAULT: '#D7263D', tint: '#FCE8EB' },
        ok: { DEFAULT: '#14805A', tint: '#DDF3EA' },
        warn: { DEFAULT: '#B26A00', tint: '#FFF0D6' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'Georgia', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
