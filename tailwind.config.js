/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { accent: v('accent'), accent2: v('accent2'), bg: v('bg'), fg: v('fg'), muted: v('muted'), card: v('card'), line: v('line') },
      fontFamily: { display: ['Orbitron', 'Rajdhani', 'system-ui', 'sans-serif'], sans: ['Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { neon: '0 0 0 1px rgb(var(--accent) / .35), 0 0 24px -4px rgb(var(--accent) / .45)' },
      keyframes: { pulseGlow: { '0%,100%': { opacity: .6 }, '50%': { opacity: 1 } }, fadeUp: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } } },
      animation: { glow: 'pulseGlow 2.4s ease-in-out infinite', fadeUp: 'fadeUp .35s ease-out both' },
    },
  },
  plugins: [],
}
