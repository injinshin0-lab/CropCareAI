# 프론트엔드

## 기술 스택

- React
- TypeScript
- Vite
- React Router
- Tailwind CSS
- Zustand
- Axios

## 실행

```bash
npm install
npm run dev
```

기본 개발 서버: `http://localhost:5173`

필요하면 `frontend/.env.example`을 `frontend/.env`로 복사해 사용합니다.
GitHub에는 `.env.example`만 올리고, `frontend/.env`는 로컬에만 둡니다.

```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

## 현재 연결된 흐름

- 인증
  - `POST /api/v1/auth/signup`
  - `POST /api/v1/auth/login`
  - `GET /api/v1/auth/me`
- 진단
  - `/diagnosis`
  - `/diagnosis/:id`
  - `/history`
- 챗
  - `POST /api/v1/chat-sessions`
  - `POST /api/v1/chat-sessions/{sessionId}/messages`
  - `GET /api/v1/chat-sessions/{sessionId}/messages`
- 관리자 문서
  - `/admin/docs`
  - `/admin/docs/import`
  - `/admin/docs/:id/edit`

현재 프론트는 백엔드와만 통신하고, JWT 토큰과 사용자 정보는 auth store에서 유지합니다.
저장된 세션이 있으면 앱 시작 시 `/auth/me`로 다시 사용자 정보를 맞춥니다.

## UI 메모

- 진단 결과는 `top_k(label + confidence)` 구조를 그대로 표시합니다.
- 챗 패널은 구조화된 `reference_docs`를 받아 근거 문서, 관련도, 링크를 함께 보여줍니다.
- 관리자 문서 흐름은 `문서 가져오기 -> 미리보기/검수 -> 저장`으로 통합되어 있습니다.
- 예전 `직접 등록`은 별도 메뉴가 아니라 `문서 가져오기` 안의 `직접 입력` 방식으로 합쳐졌습니다.

## 공통 파일

주로 수정하는 설정/공통 파일:

- `vite.config.ts`
- `tailwind.config.ts`
- `postcss.config.cjs`
- `tsconfig.json`
- `tsconfig.app.json`
- `tsconfig.node.json`
- `.env.example`
- `.env`

공통 UI 재사용 파일:

- `src/shared/ui/Button.tsx`
- `src/shared/ui/ActionLink.tsx`
- `src/shared/ui/FormField.tsx`
- `src/shared/ui/PageCard.tsx`

생성 파일:

- `vite.config.js`
- `vite.config.d.ts`
- `*.tsbuildinfo`

이 생성 파일들은 Git에서 제외해도 되고, 다시 빌드하면 재생성됩니다.
