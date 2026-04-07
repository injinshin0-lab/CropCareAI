# CropCare AI

CropCare AI는 작물 이미지를 분석하고, 진단 결과를 바탕으로 AI 상담과 참고 문서를 함께 제공하는 농업 진단 플랫폼입니다.  
사용자는 이미지를 업로드해 질병 후보를 확인하고, 이어서 문서 기반 AI 상담으로 증상 해석과 대응 방법을 이어서 확인할 수 있습니다.

## 프로젝트 구성

- `frontend`: React + TypeScript + Vite 기반 사용자/관리자 웹 애플리케이션
- `backend`: JWT 인증, 역할 기반 접근 제어, MyBatis, MySQL, ai-service 연동을 담당하는 Spring Boot API
- `ai-service`: `/api/v1/predict` 이미지 분류와 `/api/v1/chat` 상담 엔진을 제공하는 FastAPI 서비스

## 폴더 구조

```text
CropCareAI/
├─ frontend/
│  ├─ src/features
│  ├─ src/pages
│  ├─ src/router
│  ├─ src/shared
│  └─ src/store
├─ backend/
│  ├─ src/main/java/com/cropcareai/backend/admin
│  ├─ src/main/java/com/cropcareai/backend/auth
│  ├─ src/main/java/com/cropcareai/backend/chat
│  ├─ src/main/java/com/cropcareai/backend/diagnosis
│  ├─ src/main/java/com/cropcareai/backend/global
│  ├─ src/main/java/com/cropcareai/backend/knowledge
│  ├─ src/main/java/com/cropcareai/backend/user
│  └─ src/main/resources/mappers
├─ ai-service/
│  ├─ app/api
│  ├─ app/core
│  ├─ app/schemas
│  └─ app/services
└─ README.md
```

## 핵심 기능

- 회원가입, 로그인, 내 정보 조회
- 이미지 업로드 기반 질병 진단 생성 및 진단 이력 조회
- `top_k(label + confidence)` 기반 진단 결과 표시
- 진단 결과와 연결된 AI 상담
- 참고 문서 목록, 근거 스니펫, 문서 상세 페이지 제공
- 관리자용 지식 문서 CRUD
- 관리자용 문서 가져오기 미리보기, URL/PDF/OCR/OpenAI 정리 흐름, 중복 감지, 자동 추천
- OpenAI 실패 시 fallback, classifier 실패 시 fallback이 있는 안정적인 로컬 개발 흐름
- 공통 버튼/링크 UI 분리, env 기반 로컬 시드 계정과 비밀값 관리

## 현재 구현 상태

| 영역 | 현재 상태 | 설명 |
| --- | --- | --- |
| 프론트 인증 흐름 | 실제 구현 | 로그인, 회원가입, 토큰 저장, `/auth/me` 복구까지 연결됨 |
| 백엔드 인증/JWT | 실제 구현 | Spring Security + JWT + MyBatis + MySQL |
| 관리자 지식 문서 CRUD | 실제 구현 | 관리자 전용 CRUD와 프론트 화면이 연결됨 |
| 진단 업로드/저장/이력 | 실제 구현 | 이미지 업로드, DB 저장, 결과/이력 조회 동작 |
| 진단 분류 추론 | 실제 구현 또는 fallback | 현재 로컬 `.env` 기준 무료 Hugging Face 토마토 모델 추론, 실패 시 mock fallback |
| 챗 세션/메시지 저장 | 실제 구현 | 세션과 메시지 영속화 동작 |
| 검색기 흐름 | 규칙 기반 + 질문 의도 반영 | 작물, 현재 진단, 질문 속 질병명을 함께 사용해 문서 검색 |
| 챗 생성 | 실제 OpenAI 또는 fallback | `LLM_MODE=openai`면 OpenAI 사용, 실패 시 규칙 기반 답변으로 fallback |
| 참고 문서 계약 | 실제 구현 | 링크, 매칭 기준, 관련도를 포함한 `reference_docs`가 frontend까지 전달됨 |

## 사용자 흐름

1. 사용자가 로그인합니다.
2. 작물 이미지를 업로드해 진단을 생성합니다.
3. 진단 결과 화면에서 예측 질병, 신뢰도, 상위 후보를 확인합니다.
4. 같은 화면에서 AI 상담을 이어가며 대응 방법과 추가 설명을 받습니다.
5. AI 답변에 연결된 참고 문서를 열어 근거 내용을 직접 확인합니다.
6. 관리자는 `/admin/docs`에서 지식 문서를 등록/수정/삭제합니다.
7. 관리자는 `/admin/docs/import`에서 외부 자료 초안을 검토하고 중복 여부를 확인한 뒤 문서로 저장할 수 있습니다.

## 로컬 실행

### 1. Frontend

```bash
cd frontend
npm install
npm run dev
```

필요하면 `.env.example`을 참고해 `.env`를 만듭니다.

### 2. AI Service

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

실행 후 `http://localhost:8000/docs`에서 AI API를 확인할 수 있습니다.

### 3. Backend

```bash
cd backend
mvnw.cmd spring-boot:run
```

백엔드는 기본적으로 `local` 프로필로 실행되며, MySQL과 시드 계정 설정은 `backend/.env`에서 읽습니다.
즉 GitHub에는 `.env.example`만 공유하고, 실제 이메일·비밀번호·시크릿 값은 로컬 `.env`에만 둘 수 있습니다.

## 환경 파일

- `frontend/.env.example`
- `backend/.env.example`
- `ai-service/.env.example`

세 프로젝트 모두 `.env`는 로컬 전용, `.env.example`은 GitHub 공유용 예시 파일로 맞춰 두었습니다.

## 아키텍처 메모

- Frontend는 backend와만 통신합니다.
- Backend는 `AI_SERVICE_BASE_URL`을 통해 ai-service와 통신하며, 로컬 기본값은 `http://127.0.0.1:8000` 기준으로 맞춰 두는 것이 좋습니다.
- 진단 이미지는 backend 업로드 디렉터리에 저장되고 `/uploads/**`로 노출됩니다.
- 챗 참고 문서는 관리자 `knowledge_document`를 우선 사용하며, frontend에서는 클릭 가능한 문서 링크로 표시됩니다.
- AI 상담은 현재 진단 결과와 사용자가 질문에서 따로 언급한 질병을 구분해서 문서를 검색하고 답변합니다.
- 외부 자료 수집은 `ai-service/scripts`에서 정제 JSON과 import SQL을 생성하고, 이후 backend의 관리자 문서 검수 흐름으로 이어질 수 있습니다.
- 관리자 화면의 `문서 가져오기`는 URL, PDF, 직접 입력을 한 흐름으로 통합했고, PDF는 OCR fallback까지 지원합니다.
- 문서 import preview는 로컬 추출 뒤 OpenAI로 정리/요약하는 하이브리드 방식을 사용하고, 실패하면 규칙 기반 fallback으로 내려갑니다.

## 문서 수집 자동화

현재 프로젝트에는 1차 ingestion 파이프라인이 포함되어 있습니다.

```bash
python ai-service/scripts/collect_knowledge_docs.py
python ai-service/scripts/build_knowledge_import_sql.py
```

이 파이프라인은 아래 순서로 동작합니다.

1. 웹/PDF/텍스트 원문을 manifest에 등록
2. 원문 텍스트를 추출하고 작물명/질병명을 최대한 정규화
3. `knowledge_document`에 맞는 정제 JSON 생성
4. MySQL import용 SQL 생성

기본 경로:

- manifest: `ai-service/data/knowledge-ingestion/manifest.example.json`
- 정제 JSON: `ai-service/data/knowledge-ingestion/normalized/`
- import SQL: `backend/sql/generated/knowledge-documents-import.sql`

이 구조는 지금의 관리자 문서 CRUD를 그대로 유지하면서도, 나중에 chunking, embedding, vector retrieval로 확장하기 좋은 발판입니다.

## 다음 확장: 벡터 검색 RAG 설계안

현재 챗 검색은 `crop_name`, `predicted_disease`, 질문 키워드, chunk 선택을 조합한 규칙 기반 검색입니다.
다음 단계에서는 아래 구조로 벡터 검색 RAG를 붙이는 것이 가장 자연스럽습니다.

### 권장 흐름

1. `knowledge_document` 본문을 chunk 단위로 분리
2. 각 chunk마다 embedding 생성
3. `crop_name`, `disease_name`, `document_id`, `chunk_text`와 함께 저장
4. 질문이 들어오면 질문도 embedding으로 변환
5. 먼저 규칙 기반 필터로 작물/질병 범위를 줄임
6. 그 안에서 벡터 유사도 검색으로 상위 chunk 검색
7. 검색된 chunk를 `reference_docs`와 OpenAI prompt context로 사용

### 현재 코드 기준으로 붙일 위치

- `ai-service/app/services/retriever_service.py`
  - 현재 rule-based retrieval을 hybrid retrieval로 확장
- `ai-service/app/services/chat_service.py`
  - retrieval mode를 `rule`, `vector`, `hybrid`로 분기
- `backend/knowledge_document`
  - 문서 저장 후 chunking/embedding 생성 작업 트리거
- `ai-service/scripts`
  - 기존 ingestion 스크립트에 chunking/embedding 생성 단계 추가

### 추천 방식

가장 추천하는 방향은 `규칙 기반 + 벡터 검색` 하이브리드입니다.

- 규칙 기반 장점
  - 작물명, 질병명 같은 명시적 필터에 강함
- 벡터 검색 장점
  - 표현이 달라도 의미가 비슷한 문서를 잘 찾음

즉, 먼저 작물/질병으로 범위를 좁히고 그 안에서 벡터 검색을 하는 방식이 현재 프로젝트와 가장 잘 맞습니다.

## 임베딩 / 벡터 DB 후보 비교

### 임베딩 모델 후보

| 후보 | 장점 | 단점 | 추천도 |
| --- | --- | --- | --- |
| OpenAI embedding API | 품질이 좋고 시작이 빠름 | 호출 비용과 외부 의존성 존재 | 빠른 데모용 추천 |
| `sentence-transformers` 로컬 모델 | 무료, 로컬 실행 가능 | 품질/속도 튜닝 필요 | 포트폴리오용 추천 |
| Hugging Face 다국어 embedding 모델 | 한국어 포함 대응 가능 | 모델 선택과 평가 필요 | 한국어 문서용 추천 |

### 벡터 저장소 후보

| 후보 | 장점 | 단점 | 추천도 |
| --- | --- | --- | --- |
| FAISS | 가볍고 빠름, 로컬 실험 쉬움 | 메타데이터/운영 기능이 약함 | 로컬 프로토타입 추천 |
| Chroma | Python 친화적, 시작이 쉬움 | 대규모 운영보다는 초기 구축에 적합 | 현재 프로젝트에 가장 무난 |
| Qdrant | 메타데이터 필터링 강함, 운영형에 좋음 | 별도 서버 운영 필요 | 배포 확장 시 추천 |
| pgvector | PostgreSQL과 함께 쓰기 좋음 | MySQL 기반 현재 구조와는 결이 다름 | DB 스택 변경 시 고려 |

### 지금 프로젝트에 가장 현실적인 선택

- 임베딩: 로컬 `sentence-transformers` 또는 OpenAI embedding
- 벡터 저장소: Chroma

이 조합이 좋은 이유:

- 현재 `ai-service`가 Python/FastAPI 기반이라 연결이 쉽고
- 로컬 개발과 포트폴리오 데모 둘 다 무난하며
- 나중에 Qdrant 같은 운영형 저장소로 옮기기도 어렵지 않습니다.

## 로컬 점검 시나리오

1. `.env.example`를 바탕으로 각 프로젝트의 `.env`를 채웁니다.
2. 일반 사용자 시드 계정으로 로그인해 `/diagnosis`에서 진단을 생성합니다.
3. 저장된 결과 페이지에서 챗 메시지를 보내고 참고 문서 링크를 확인합니다.
4. 관리자 시드 계정으로 로그인해 `/admin/docs`와 `/admin/docs/import`에서 문서를 검수/저장합니다.
5. 진단 작물/질병과 맞는 문서를 추가한 뒤 챗 참고 문서 영역에 다시 노출되는지 확인합니다.

## 최근 정리한 것

- frontend / backend / ai-service 계약을 `top_k`, `reference_docs` 구조 기준으로 통일
- 관리자 문서 가져오기 흐름을 URL, PDF, 직접 입력으로 통합
- PDF 텍스트 추출에 OCR fallback 추가
- 문서 import preview에 OpenAI 정리/요약 단계 추가
- 프론트 공통 버튼 컴포넌트 추가 및 반복 버튼 스타일 일부 통합
- 시드 계정과 비밀값을 `.env` 중심으로 이동하고 `.env.example`은 안전한 예시값으로 정리
