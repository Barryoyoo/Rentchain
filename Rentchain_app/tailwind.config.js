module.exports = {
  darkMode: 'class',
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#1E3A2F',
          dark: '#163127',
          light: '#2D5A47',
          accent: '#A3C9B6',
          muted: 'rgba(30, 58, 47, 0.15)',
        },
        brand: {
          green: '#1E3A2F',
          greenDark: '#163127',
          greenDeep: '#12251E',
          greenLight: '#2D5A47',
          greenMuted: 'rgba(30, 58, 47, 0.15)',
          terracotta: '#C87A53',
          terracottaLight: '#E6A785',
          cream: '#FAF8F5',
          charcoal: '#121614',
          cardDark: '#141A17',
          borderDark: '#222E27',
          borderLight: '#E2E8E4'
        }
      }
    },
  },
  plugins: [],
}
