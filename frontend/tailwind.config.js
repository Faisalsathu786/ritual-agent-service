/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ritual: {
          50:  '#f0f0ff',
          100: '#e0e0ff',
          200: '#c4c4ff',
          300: '#9d9dff',
          400: '#7b7bff',
          500: '#6b6bff',
          600: '#5151e5',
          700: '#4040c0',
          800: '#3535a0',
          900: '#1a1a2e',
          950: '#0d0d1a',
        },
        accent: {
          green: '#00a88b',
          gold:  '#ffe098',
          red:   '#f85149',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(12px)' },
                   '100%': { opacity: '1', transform: 'translateY(0)' } },
      }
    }
  },
  plugins: []
};
