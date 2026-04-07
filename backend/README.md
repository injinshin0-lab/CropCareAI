# 백엔드

## 실행

```bash
mvn spring-boot:run
```

이 Windows 환경에서 `mvn`이 PATH에 없으면 아래처럼 실행할 수 있습니다.

```bash
.\mvnw.cmd spring-boot:run
```

기본 프로필은 `local`이며 로컬 MySQL 인스턴스를 사용합니다.

## 로컬 MySQL

`.env.example`을 `backend/.env`로 복사한 뒤 실제 로컬 값을 넣어 사용합니다.
GitHub에는 `.env.example`만 올리고, `backend/.env`는 비공개로 유지합니다.

예시 값:

```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DB=cropcare
MYSQL_USER=your_mysql_user
MYSQL_PASSWORD=your_mysql_password
MYSQL_POOL_SIZE=10
JWT_SECRET=replace-with-a-long-random-jwt-secret
JWT_EXPIRATION_MS=86400000
AI_SERVICE_BASE_URL=http://127.0.0.1:8000
APP_CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
APP_UPLOAD_DIR=backend/uploads
APP_OCR_ENABLED=true
APP_OCR_COMMAND=tesseract
APP_OCR_LANGUAGE=kor+eng
APP_OCR_RENDER_DPI=240
APP_OCR_TESSDATA_DIR=tools/tessdata
APP_SEED_USER_ENABLED=true
APP_SEED_USER_EMAIL=demo-user@example.com
APP_SEED_USER_PASSWORD=replace-with-a-demo-user-password
APP_SEED_USER_NICKNAME=일반 사용자
APP_SEED_ADMIN_ENABLED=true
APP_SEED_ADMIN_EMAIL=demo-admin@example.com
APP_SEED_ADMIN_PASSWORD=replace-with-a-demo-admin-password
APP_SEED_ADMIN_NICKNAME=관리자
```

`application.yml`에는 공통 기본값과 `local` 프로필 활성화 설정이 들어 있습니다.
`application-local.yml`에는 로컬 MySQL datasource와 SQL 초기화 설정이 들어 있습니다.

로컬 프로필에서는 시작 시 `schema.sql`이 자동 적용됩니다.

## MySQL 초기 설정

백엔드를 실행하기 전에 로컬 MySQL bootstrap 스크립트를 먼저 실행합니다.

```sql
SOURCE backend/sql/mysql-local-setup.sql;
```

이 스크립트는 아래를 준비합니다.

- database: `cropcare`
- user: your local MySQL user
- password: your local MySQL password

## 시드 계정

로컬 시드 계정은 코드에 하드코딩하지 않고 `backend/.env`에서 읽습니다.

- `APP_SEED_USER_*`
- `APP_SEED_ADMIN_*`

email/password가 비어 있으면 해당 계정은 시드하지 않습니다.
즉, 포트폴리오나 GitHub 공개 저장소에는 예시 값만 두고 실제 로컬 비밀번호는 `.env`에만 둘 수 있습니다.

## 인증 API

- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`

회원가입은 기본적으로 `ROLE_USER` 계정을 생성합니다.
관리자 계정은 `ROLE_ADMIN`으로 구분합니다.
비밀번호는 BCrypt로 저장하며, 인증은 `Authorization: Bearer <token>` 형식의 JWT access token을 사용합니다.

## 관리자 지식 문서 API

- `GET /api/v1/admin/knowledge-docs`
- `POST /api/v1/admin/knowledge-docs`
- `POST /api/v1/admin/knowledge-docs/import/preview`
- `GET /api/v1/admin/knowledge-docs/{id}`
- `PUT /api/v1/admin/knowledge-docs/{id}`
- `DELETE /api/v1/admin/knowledge-docs/{id}`

이 엔드포인트들은 `/api/v1/admin/**` 보안 규칙으로 보호되며 `ROLE_ADMIN` 토큰이 필요합니다.

`POST /api/v1/admin/knowledge-docs/import/preview`는 원문 텍스트와 출처 정보를 받아:

- 작물명 자동 추천
- 질병명 자동 추천
- 요약 생성
- 기존 문서 중복 후보 탐지

를 먼저 수행한 뒤, 관리자 화면에서 검수할 초안을 반환합니다.

추가로 아래 엔드포인트도 사용할 수 있습니다.

- `POST /api/v1/admin/knowledge-docs/import/from-url`
- `POST /api/v1/admin/knowledge-docs/import/from-pdf`

관리자 화면의 `/admin/docs/import`에서 URL 자동 수집과 PDF 텍스트 추출을 같은 preview 흐름으로 바로 사용할 수 있습니다.

스캔본 PDF나 이미지형 PDF를 읽으려면 OCR이 필요합니다.
현재 backend는 Tesseract CLI가 설치되어 있으면 PDF 텍스트 추출 실패 후 OCR fallback을 자동 시도합니다.

Windows 예시:

1. Tesseract OCR 설치
2. `kor`, `eng` 언어 데이터 설치
3. 필요하면 `APP_OCR_COMMAND`에 실행 파일 경로 지정

주의:

- `.env`에서 Windows 절대경로를 넣을 때는 `C:/Program Files/...`처럼 슬래시(`/`)를 쓰는 편이 안전합니다.
- 백슬래시(`\`)는 properties 해석 과정에서 이스케이프 문제를 만들 수 있습니다.

## 지식 문서 API

- `GET /api/v1/knowledge-docs/{id}`

이 엔드포인트는 로그인한 사용자가 챗 패널에서 참고 문서를 열어볼 수 있도록 제공합니다.

## 문서 가져오기 흐름

지식 문서를 수동 등록만 하지 않고 외부 자료에서 가져오고 싶다면, `ai-service/scripts`의 ingestion 스크립트를 사용할 수 있습니다.

기본 흐름:

1. `ai-service/data/knowledge-ingestion/manifest.example.json`에 웹/PDF/텍스트 원문 등록
2. `python ai-service/scripts/collect_knowledge_docs.py` 실행
3. `python ai-service/scripts/build_knowledge_import_sql.py` 실행
4. 생성된 `backend/sql/generated/knowledge-documents-import.sql`을 검토 후 MySQL에 반영

이 방식은 현재 `knowledge_document` 스키마를 그대로 유지하면서도, 관리자 화면에서 후속 검수와 수정을 이어가기 좋은 형태입니다.

## 진단 API

- `POST /api/v1/diagnoses`
- `GET /api/v1/diagnoses/{id}`
- `GET /api/v1/diagnoses/history`

`POST /api/v1/diagnoses`는 아래 multipart form data를 받습니다.

- `cropName`
- `file`

업로드 이미지는 로컬 업로드 디렉터리에 저장되고, 가능하면 FastAPI ai-service에서 진단 결과를 가져옵니다. ai-service가 일시적으로 불안정하면 backend mock fallback으로 로컬 흐름을 이어갑니다.

## 챗 API

- `POST /api/v1/chat-sessions`
- `POST /api/v1/chat-sessions/{sessionId}/messages`
- `GET /api/v1/chat-sessions/{sessionId}/messages`

챗 세션은 진단 결과와 연결됩니다. 응답은 공통 backend envelope을 사용하고, frontend가 채팅과 함께 참고 문서 패널을 렌더링할 수 있도록 구조화된 참고 문서를 포함합니다.
각 `reference_docs` 항목은 문서 링크, 매칭 기준, 관련도 점수를 포함할 수 있어 UI에서 근거 설명을 함께 보여줄 수 있습니다.

`AI_SERVICE_BASE_URL`이 설정되어 있으면 진단 생성 시 `POST /api/v1/predict`, 챗 메시지 전송 시 `POST /api/v1/chat`을 FastAPI 서비스로 호출합니다. AI 서비스가 일시적으로 불안정하면 backend가 로컬 mock 응답으로 fallback합니다.

## 프론트엔드 연결

프론트 기본 API base URL은 `http://localhost:8080/api/v1`입니다.
backend는 기본적으로 CORS로 `http://localhost:5173`, `http://127.0.0.1:5173`을 허용합니다.

## 현재 연동 상태

| 흐름 | 현재 상태 | 설명 |
| --- | --- | --- |
| `/api/v1/auth/*` | 실제 구현 | JWT 인증이 완전히 연결됨 |
| `/api/v1/diagnoses` | ai-service 연동 실제 구현 | 업로드/저장/이력은 실제, 분류 결과는 ai-service 모드에 따라 달라짐 |
| `/api/v1/chat-sessions/*` | ai-service 연동 실제 구현 | 세션/메시지 저장은 실제, 답변 생성은 ai-service 모드에 따라 달라짐 |
| ai-service 진단 fallback | 활성화 | ai-service `/predict` 실패 시에만 backend fallback |
| ai-service 챗 fallback | 활성화 | ai-service `/chat` 실패 시에만 backend fallback |

## 연동 메모

- Backend는 `AI_SERVICE_BASE_URL`로 ai-service를 호출합니다.
- 관리자 문서 가져오기는 URL, PDF, OCR, OpenAI 정리/요약 흐름을 한 preview로 묶어 둔 상태입니다.
- OCR이 필요한 스캔 PDF는 시간이 조금 더 걸릴 수 있으므로 프론트 import 요청 타임아웃을 길게 잡아 두었습니다.
