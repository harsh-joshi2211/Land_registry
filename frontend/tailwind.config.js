/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0b3d91',
          50: '#eef3ff',
          100: '#d9e4ff',
          200: '#bdd0ff',
          600: '#0b3d91',
          700: '#082f73',
          800: '#062255',
          900: '#041637',
        },
        gov: {
          bg: '#f5f5f5',
          card: '#ffffff',
          border: '#d1d5db',
          text: '#1f2937',
          muted: '#6b7280',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        base: '16px',
      },
    },
  },
  plugins: [],
};
