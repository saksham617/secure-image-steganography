/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: 'var(--color-background)',
        surface: 'var(--color-surface)',
        textMain: 'var(--color-text-main)',
        textMuted: 'var(--color-text-muted)',
        border: 'var(--color-border)',
        borderHover: 'var(--color-border-hover)',
        glassBg: 'var(--color-glass-bg)',
        glassHover: 'var(--color-glass-hover)',
        primary: 'var(--color-primary)',
        secondary: 'var(--color-secondary)',
        danger: '#FF3366',
        success: '#00FF66'
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-glow': 'conic-gradient(from 180deg at 50% 50%, #8A2BE233 0deg, #00F0FF33 180deg, #8A2BE233 360deg)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      }
    },
  },
  plugins: [],
}
