import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: {
          950: '#070D18',
          900: '#0B1220',
          850: '#0E1728',
          800: '#101A2E',
          700: '#131F35',
          600: '#1B2B47',
        },
        gold: {
          DEFAULT: '#E6C16E',
          100: '#FBF3DF',
          200: '#F3DCA4',
          300: '#EDD18F',
          400: '#E6C16E',
          500: '#D5AD57',
          600: '#B48A3C',
        },
        ice: {
          DEFAULT: '#8FD3FF',
          100: '#E1F4FF',
          200: '#BCE7FF',
          300: '#A5DDFF',
          400: '#8FD3FF',
          500: '#68BDEB',
          600: '#3D96C8',
        },
        snow: '#F4F7FC',
        silver: '#A3B3CC',
        cranberry: {
          DEFAULT: '#B8324A',
          400: '#D8546B',
          500: '#B8324A',
          600: '#92243A',
        },
      },
      fontFamily: {
        display: ['Cinzel', 'Cormorant Garamond', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 24px 70px -28px rgba(2, 8, 23, 0.9), inset 0 1px 0 rgba(255,255,255,0.08)',
        gold: '0 10px 34px -10px rgba(230, 193, 110, 0.55)',
        'gold-sm': '0 6px 22px -8px rgba(230, 193, 110, 0.5)',
        ice: '0 0 36px -8px rgba(143, 211, 255, 0.45)',
        lift: '0 30px 70px -24px rgba(2, 8, 23, 0.95)',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #F3DCA4 0%, #E6C16E 45%, #C99D4C 100%)',
        'ice-gradient': 'linear-gradient(135deg, #E1F4FF 0%, #8FD3FF 50%, #5AA9DB 100%)',
        'midnight-radial':
          'radial-gradient(ellipse 85% 60% at 50% -5%, #1B2F52 0%, #101A2E 38%, #0B1220 68%, #070D18 100%)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0) rotate(-1.5deg)' },
          '50%': { transform: 'translateY(-16px) rotate(1.5deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        flicker: {
          '0%, 100%': { transform: 'scale(1) rotate(-1deg)', opacity: '1' },
          '25%': { transform: 'scale(1.06, 0.94) rotate(2deg)', opacity: '0.92' },
          '60%': { transform: 'scale(0.95, 1.08) rotate(-2deg)', opacity: '0.96' },
        },
        'spin-slow': {
          to: { transform: 'rotate(360deg)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        twinkle: {
          '0%, 100%': { opacity: '0.25', transform: 'scale(0.85)' },
          '50%': { opacity: '1', transform: 'scale(1.1)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float-slow 9s ease-in-out infinite',
        shimmer: 'shimmer 1.8s linear infinite',
        'pulse-soft': 'pulse-soft 4s ease-in-out infinite',
        flicker: 'flicker 2.4s ease-in-out infinite',
        'spin-slow': 'spin-slow 60s linear infinite',
        'fade-up': 'fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        twinkle: 'twinkle 3.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
