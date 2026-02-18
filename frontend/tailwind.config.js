/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0b3d91', // Keep core brand color but can use darker shades
          50: '#f0f4ff',
          100: '#e0eaff',
          200: '#c7d9ff',
          600: '#0b3d91',
          700: '#09327a',
          800: '#072a66',
          900: '#0a2352',
        },
        gold: {
          DEFAULT: '#c5a059',
          50: '#f9f6e9',
          100: '#f1e8cc',
          500: '#c5a059',
          600: '#a88645',
        },
        gov: {
          bg: '#f8fafc', // Slate-50 for subtle premium feel
          card: '#ffffff',
          border: '#e2e8f0', // Slate-200
          text: '#1e293b', // Slate-800
          muted: '#64748b', // Slate-500
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      fontSize: {
        base: '16px',
      },
      boxShadow: {
        'soft': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
      }
    },
  },
  plugins: [],
};
