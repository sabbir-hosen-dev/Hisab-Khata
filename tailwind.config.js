/** @type {import('tailwindcss').Config} */
const c = (n) => `rgb(var(--brand-${n}) / <alpha-value>)`
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { brand: { 50: c(50), 100: c(100), 500: c(500), 600: c(600), 700: c(700), 900: c(900) } },
      fontFamily: { sans: ['"Hind Siliguri"', 'Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
