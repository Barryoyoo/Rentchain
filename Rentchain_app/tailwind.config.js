module.exports = {
  darkMode: 'class',
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#10B981', // Vibrant Emerald for high visibility in dark mode
          greenDark: '#059669',
          greenDeep: '#1E3A2F',
          greenLight: '#34D399',
          greenMuted: '#10B98120',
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
