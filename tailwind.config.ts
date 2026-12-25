import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070B1A',
          900: '#0B1026',
          800: '#121938',
          700: '#1B2550',
          600: '#27346B',
        },
        brand: {
          400: '#B784FF',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 8px 28px -6px rgba(124, 58, 237, 0.45)',
      },
    },
  },
  plugins: [],
};

export default config;
