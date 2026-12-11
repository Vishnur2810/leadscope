/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // LeadScope design tokens
        ink: { DEFAULT: '#0F1B2D', 800: '#16263D', 700: '#1F3350', 600: '#2C4466' },
        paper: '#F5F6F8',
        line: { DEFAULT: '#E2E5EA', strong: '#CDD2DA' },
        fg: { DEFAULT: '#152033', muted: '#525D6E', faint: '#626B7C' },
        brand: { DEFAULT: '#0B6E69', hover: '#095A56', soft: '#E3F1EF', ink: '#074A47' },
        ok: { DEFAULT: '#1F7A4D', soft: '#E4F3EA' },
        warn: { DEFAULT: '#A15C07', soft: '#FDF1DE' },
        bad: { DEFAULT: '#B42318', soft: '#FDECEA' },
        info: { DEFAULT: '#2457A6', soft: '#E7EEF9' },
        violet: { DEFAULT: '#6B4FA8', soft: '#EFEAF8' },
      },
      boxShadow: {
        panel: '0 1px 2px rgba(15,27,45,0.04)',
        pop: '0 12px 32px -8px rgba(15,27,45,0.25)',
      },
    },
  },
  plugins: [],
};
