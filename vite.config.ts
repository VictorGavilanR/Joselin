import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const STYLES = fileURLToPath(new URL('./src/index.css', import.meta.url))

/**
 * `--palette-background` of the light (`:root`) and dark (`.dark`) blocks of
 * `src/index.css`, the single source of the theme colors. Fails the build when
 * a value is missing or not a plain hex color.
 */
function readPaletteBackgrounds() {
  const css = readFileSync(STYLES, 'utf8')
  const read = (selector: string) => {
    for (const block of css.matchAll(new RegExp(`(?:^|\\n)${selector}\\s*\\{([^}]*)\\}`, 'g'))) {
      const value = block[1].match(/--palette-background:\s*(#[0-9a-fA-F]{3,8})\s*;/)?.[1]
      if (value) return value
    }
    throw new Error(`--palette-background (plain hex) not found in the ${selector} block of src/index.css`)
  }
  return { light: read(':root'), dark: read('\\.dark') }
}

/** Fills the `%THEME_COLOR_LIGHT%` and `%THEME_COLOR_DARK%` placeholders of `index.html`. */
function paletteThemeColor(): Plugin {
  return {
    name: 'joselin-palette-theme-color',
    configureServer(server) {
      server.watcher.add(STYLES)
    },
    transformIndexHtml(html) {
      const { light, dark } = readPaletteBackgrounds()
      const result = html
        .replaceAll('%THEME_COLOR_LIGHT%', light)
        .replaceAll('%THEME_COLOR_DARK%', dark)
      if (result.includes('%THEME_COLOR_')) throw new Error('Unknown theme color placeholder in index.html')
      return result
    },
  }
}

// Read once per config load: restart the dev server to see a new value in the manifest.
const palette = readPaletteBackgrounds()

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    paletteThemeColor(),
    VitePWA({
      workbox: {
        // Fonts are precached too, so they are there offline.
        globPatterns: ['**/*.{js,css,html,woff2}'],
      },
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Joselin',
        short_name: 'Joselin',
        lang: 'es',
        display: 'standalone',
        start_url: '/',
        // The light `--palette-background`, like the theme-color metas.
        theme_color: palette.light,
        // The splash matches the icons' background (see joselin-logo-assets).
        background_color: palette.light,
        // The coral "J" of the logo on the light background.
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
})
