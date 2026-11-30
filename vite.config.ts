import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Many visitors are on iPhones that lag a few iOS releases behind. Tailwind v4 emits oklch()/color-mix()
// and other newer CSS that older Safari drops, so the output is lowered (with fallbacks) for Safari 15+.
const legacyBrowsers = ['es2020', 'safari15', 'ios15', 'chrome100', 'edge100', 'firefox100']

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: legacyBrowsers,
    cssTarget: legacyBrowsers,
  },
})
