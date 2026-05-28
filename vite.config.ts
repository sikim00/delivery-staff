import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages 배포 시: https://<username>.github.io/delivery-staff/ 경로로 서빙
// repo 이름을 다르게 쓸 경우 BASE_PATH만 바꾸면 됨.
// scope/start_url을 base와 일치시켜야 PWA 홈 아이콘 클릭 시 정확한 경로로 진입 (그러지 않으면 루트 404).
const BASE_PATH = process.env.GITHUB_PAGES === 'true' ? '/delivery-staff/' : '/'

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '택배 인원 관리',
        short_name: '인원관리',
        description: '택배 기사 사업장 배정 관리',
        theme_color: '#0ea5e9',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        scope: BASE_PATH,
        start_url: BASE_PATH,
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
