/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#fcf6fc',
          100: '#f7ebf8',
          200: '#f0d7f2',
          500: '#bf5db3',
          600: '#a34597',
          700: '#84347b',
          800: '#692a62',
          950: '#260624',
        },
        dark: {
          900: '#0F121D',
          950: '#060813',
          800: '#1A1E2E',
          700: '#282F48',
        }
      }
    },
  },
  plugins: [],
}
