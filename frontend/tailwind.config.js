/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0d1117',
          card: '#131920',
          sidebar: '#0a0d12',
        },
        border: {
          DEFAULT: '#1e2430',
        },
        text: {
          primary: '#e8eaf0',
          secondary: '#8b92a5',
          muted: '#444d5e',
        },
        accent: {
          blue: '#4f8ef7',
          green: '#4caf7d',
          amber: '#e09040',
          red: '#e05a5a',
          purple: '#c46fd4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
