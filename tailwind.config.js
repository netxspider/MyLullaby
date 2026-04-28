/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#141124',
        primary: '#FF6B6B',
        secondary: '#FE9090',
        accent: '#4ECDC4',
      },
      fontFamily: {
        sans: ['"Nunito"', 'sans-serif'],
        display: ['"Quicksand"', 'sans-serif'],
      },
      backgroundImage: {
        'glass-gradient': 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
        'soft-glow': 'radial-gradient(circle at center, rgba(255, 107, 107, 0.25) 0%, rgba(20, 17, 36, 0) 70%)',
      }
    },
  },
  plugins: [],
}

