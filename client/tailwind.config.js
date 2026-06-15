/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f4f6fe',
          100: '#ebedfe',
          200: '#d7dcfc',
          300: '#b8c0fa',
          400: '#939cf6',
          500: '#6d74f0', // Premium vibrant Indigo
          600: '#545be7',
          700: '#4248d2',
          800: '#373caf',
          900: '#31348c',
          950: '#1d1e54',
        },
        darkbg: '#0f172a', // Deep slate slate-900 background
        darkcard: '#1e293b', // slate-800 card background
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
        'glass-hover': '0 8px 32px 0 rgba(99, 115, 255, 0.15)',
      }
    },
  },
  plugins: [],
}
