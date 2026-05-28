# 택배 인원 관리 (Delivery Staff)

개인용 PWA. 택배 기사와 사업장을 관리하고 일별 배정을 기록합니다.
**모든 데이터는 폰의 브라우저(IndexedDB)에 저장**되며 서버가 없습니다.

## 특징
- 📱 아이폰 모바일웹 + PWA (홈 화면 설치 가능)
- 💾 IndexedDB 로컬 저장 (오프라인 동작)
- 💰 영구 무료 (GitHub Pages 호스팅, 서버 없음)
- 🔒 개인 사용 전용 (로그인 없음)

## 기능
1. **기사 관리** — 이름, 연락처, 차량번호, 출근 가능 토글
2. **사업장 관리** — 이름, 주소, 필요 인원수
3. **일별 배정** — 사업장 탭 → 가용 기사 선택으로 할당
4. **백업/복원** — JSON 파일 export/import

## 개발

```bash
npm install
npm run dev       # 로컬 개발 (http://localhost:5173)
npm run build     # 프로덕션 빌드
npm run preview   # 빌드 결과 미리보기
```

## 배포 (GitHub Pages)

1. GitHub 새 저장소 `delivery-staff` 생성
2. 로컬 푸시:
   ```bash
   cd /Users/sikim/Projects/delivery-staff
   git init
   git add .
   git commit -m "initial commit"
   git branch -M main
   git remote add origin https://github.com/<username>/delivery-staff.git
   git push -u origin main
   ```
3. GitHub 저장소 → **Settings → Pages → Source**: "GitHub Actions" 선택
4. 첫 푸시 후 1-2분 안에 `https://<username>.github.io/delivery-staff/` 에서 사용 가능
5. 아이폰 Safari에서 위 주소 접속 → **공유 → 홈 화면에 추가**

## 데이터 백업
- 앱 안 **백업** 탭에서 JSON 파일로 다운로드
- 복원 시 현재 데이터는 모두 덮어쓰기됨
- ⚠️ Safari 캐시/사이트 데이터 삭제 시 사라질 수 있으니 주기적 백업 권장

## 스택
- Vite + React + TypeScript
- Tailwind CSS
- Dexie.js (IndexedDB) + dexie-react-hooks
- vite-plugin-pwa (Service Worker, Web App Manifest)
- react-router-dom (HashRouter — GitHub Pages 호환)
