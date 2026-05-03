/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        /** Swiss Grotesk-alike for UI chrome / labels */
        ui: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        /** Bitmap / ticker face for numeric readouts & microcopy */
        pixel: ['"Press Start 2P"', 'ui-monospace', 'monospace'],
      },
      colors: {
        /** Retro mainframe field + phosphor accent (also used inline) */
        quant: {
          field: '#E6E6E3',
          ink: '#000000',
          phosphor: '#39ff14',
        },
      },
    },
  },
  plugins: [],
}
