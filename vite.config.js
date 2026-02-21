import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg', 'sounds/*.mp3', 'images/*.png'],
      manifest: {
        name: 'Finger Beats AI Drum Kit',
        short_name: 'FingerBeats',
        description: 'AI-powered drum kit using hand gestures',
        theme_color: '#283149',
        background_color: '#283149',
        display: 'standalone',
        icons: [
          {
            src: 'images/tom3.png', // Using tom3 as the app icon as requested
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'images/tom3.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
})