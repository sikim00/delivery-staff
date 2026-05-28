# 택배 인원 관리 PWA

## 한줄 요약
개인용 1인 관리자 / 아이폰 모바일웹 / 영구 무료 / 서버 없음 / 데이터는 폰 IndexedDB

## 사용자 컨텍스트
- 사용자 본인 1명만 사용 (관리자=사용자)
- 아이폰 Safari에서 PWA로 설치하여 사용
- 유지비는 0원이어야 함 (GitHub Pages 무료 호스팅)
- 데이터 동기화/공유 불필요 (혼자 폰에 저장)

## 절대 추가하지 말 것 (요구사항이 뒤집힐 때만 재고)
- ❌ 백엔드 서버 / API
- ❌ 로그인/인증 시스템
- ❌ 외부 데이터베이스 (Postgres, MySQL 등)
- ❌ 유료 SaaS 의존성
- ❌ 회원/계정 개념

## 스택
- Vite 8 + React 19 + TypeScript
- Tailwind CSS v3
- **Dexie.js 4** + dexie-react-hooks (IndexedDB)
- **react-router-dom v7 (HashRouter)** — GitHub Pages 호환 (BrowserRouter 사용 금지)
- vite-plugin-pwa (Service Worker + manifest)

## 데이터 모델 (`src/db.ts`)
- `Driver`: id, name, phone?, vehicleNumber?, isAvailable, memo?, createdAt
- `Worksite`: id, name, address?, contactPhone?, requiredCount, memo?, createdAt
- `Assignment`: id, date(YYYY-MM-DD), driverId, worksiteId, createdAt
- 스키마 변경 시: `db.version(N).stores({...}).upgrade(...)` 추가, 기존 version() 수정 금지

## 페이지 구조
- `src/App.tsx` — 하단 탭 레이아웃
- `src/pages/Assign.tsx` — 일별 배정 (메인 화면, `/assign`)
- `src/pages/Drivers.tsx` — 기사 CRUD
- `src/pages/Worksites.tsx` — 사업장 CRUD
- `src/pages/Backup.tsx` — JSON export/import

## 배포 흐름
- main 브랜치 push → `.github/workflows/deploy.yml` 자동 실행 → GitHub Pages 갱신
- base path는 `GITHUB_PAGES=true` env로 `/delivery-staff/` 적용 (vite.config.ts)
- GitHub 저장소 이름이 `delivery-staff`가 아니면 vite.config.ts base 값 수정 필요

## 개발 명령
```bash
npm run dev       # 폰 테스트: --host 옵션 켜져있어 같은 Wi-Fi에서 접근 가능
npm run build     # tsc + vite build
npm run preview   # 빌드 결과 미리보기
```

## 작업 시 주의사항
- iOS Safari 입력 줌 방지를 위해 input/button font-size 16px 이상 (index.css)
- `paddingBottom: env(safe-area-inset-bottom)` 필수 (홈 인디케이터 영역)
- Tap 영역 최소 44x44px (iOS HIG)
- 데이터 mutation은 모두 db.ts Dexie 트랜잭션으로
- DOM 직접 조작 금지 (React 상태로만)

## 알려진 한계
- Safari "사이트 데이터 삭제" 시 IndexedDB 날아감 → 백업 탭에서 주기적 JSON export 권장
- PWA가 iOS에서 백그라운드 푸시 알림 미지원 (이는 iOS 제약)

## 관련 메모리 (다른 프로젝트)
- 사용자는 `/Users/sikim/Downloads/camping-rust 2` 캠핑 예약 백엔드 프로젝트도 운영 중 (Rust + DynamoDB)
- 한국어 우선 응답, 코드 변경 전 사용자 확인 필요 (기존 사용자 선호)
