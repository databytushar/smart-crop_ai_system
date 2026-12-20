/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#4ADE80',
          500: '#22C55E',
          600: '#16A34A',
          700: '#15803D',
          800: '#0F4C2E',
          900: '#0B3D2E',
          950: '#05261A',
        },
        leaf: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(5, 38, 26, 0.06), 0 1px 4px -1px rgba(5, 38, 26, 0.04)',
        elevated: '0 12px 36px -8px rgba(5, 38, 26, 0.12), 0 4px 12px -4px rgba(5, 38, 26, 0.06)',
        glow: '0 0 0 1px rgba(22, 163, 74, 0.15), 0 8px 28px -6px rgba(22, 163, 74, 0.28)',
      },
      animation: {
        'fade-up': 'fadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'fade-in': 'fadeIn 0.35s ease-out forwards',
        'scan-line': 'scanLine 2.1s ease-in-out infinite',
        float: 'floatSlow 6s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scanLine: {
          '0%': { top: '4%', opacity: '0.2' },
          '50%': { top: '88%', opacity: '1' },
          '100%': { top: '4%', opacity: '0.2' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
}
