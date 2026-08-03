/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/renderer/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        arix: {
          bg: '#050507',
          surface: 'rgba(14, 14, 18, 0.7)',
          elevated: 'rgba(22, 22, 28, 0.95)',
          hover: 'rgba(255, 0, 60, 0.08)',
          accent: '#ff003c',
          text: {
            primary: '#ffffff',
            secondary: 'rgba(255, 255, 255, 0.6)',
          },
          border: 'rgba(255, 255, 255, 0.04)',
          borderHover: 'rgba(255, 0, 60, 0.35)',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          "'SF Pro Display'",
          "'SF Pro Icons'",
          "'Helvetica Neue'",
          "'Segoe UI'",
          'sans-serif',
        ],
        mono: [
          "'SF Mono'",
          "'Fira Code'",
          "'Cascadia Code'",
          "'JetBrains Mono'",
          "'Consolas'",
          "'Monaco'",
          "'Liberation Mono'",
          'monospace',
        ],
      },
      borderRadius: {
        DEFAULT: '12px',
        sm: '8px',
        lg: '16px',
      },
      boxShadow: {
        sm: '0 2px 8px rgba(0, 0, 0, 0.15)',
        md: '0 6px 16px rgba(0, 0, 0, 0.2)',
        lg: '0 12px 32px rgba(0, 0, 0, 0.3)',
        xl: '0 20px 48px rgba(0, 0, 0, 0.4)',
      },
      transitionDuration: {
        DEFAULT: '200ms',
        fast: '100ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
}