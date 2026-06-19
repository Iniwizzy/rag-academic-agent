/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        claude: {
          bg: '#1f1e1d',
          panel: '#262624',
          border: '#3d3a37',
          accent: '#cc785c',
          accentHover: '#b86a50',
          user: '#2f2c2a',
          text: '#e8e6e3',
          muted: '#a8a39d',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
