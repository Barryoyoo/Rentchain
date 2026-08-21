module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#1E3A2F',
          greenLight: '#2D5B45',
          greenMuted: '#EBF2EE',
          terracotta: '#C87A53',
          terracottaLight: '#E6A785',
          cream: '#FAF8F5',
          charcoal: '#121614',
          cardDark: '#1E2522',
          borderDark: '#2F3D37',
          borderLight: '#E5E7EB'
        }
      }
    },
  },
  plugins: [],
}

