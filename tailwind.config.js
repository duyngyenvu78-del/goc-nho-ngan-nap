/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Nunito', 'Quicksand', 'ui-rounded', 'system-ui', 'sans-serif'] },
      colors: {
        bg: 'var(--bg)', card: 'var(--card)', ink: 'var(--ink)', muted: 'var(--muted)',
        avocado: 'var(--avocado)', peach: 'var(--peach)',
      },
    },
  },
  plugins: [],
}
