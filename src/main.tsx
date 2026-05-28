import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import './index.css'
import App from './App'
import Assign from './pages/Assign'
import Drivers from './pages/Drivers'
import Worksites from './pages/Worksites'
import Backup from './pages/Backup'

// dev: 이전 빌드에서 등록됐을 수 있는 ServiceWorker / CacheStorage를 정리.
// 프로덕션에선 vite-plugin-pwa가 자체 갱신 처리.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((r) => r.unregister())
  })
  if ('caches' in self) {
    caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)))
  }
}

// Persistent Storage 권한 요청 — iOS Safari 17+/Chromium에서 IndexedDB의
// 자동 eviction(저장공간 압박 시 자동 정리)을 방지. 명시적 삭제(앱 제거/Safari 데이터 삭제)에는 영향 없음.
if (typeof navigator !== 'undefined' && 'storage' in navigator && 'persist' in navigator.storage) {
  navigator.storage
    .persist()
    .then((granted) => console.log('[delivery-staff] persistent storage:', granted))
    .catch(() => {})
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<App />}>
          <Route index element={<Navigate to="/assign" replace />} />
          <Route path="assign" element={<Assign />} />
          <Route path="drivers" element={<Drivers />} />
          <Route path="worksites" element={<Worksites />} />
          <Route path="backup" element={<Backup />} />
        </Route>
      </Routes>
    </HashRouter>
  </StrictMode>,
)
