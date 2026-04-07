# AI 서비스

## 실행

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

실행 후 `http://localhost:8000/docs`에서 API를 확인하고 테스트할 수 있습니다.

## 환경 변수

`.env.example`을 `ai-service/.env`로 복사한 뒤 로컬 값을 채워 사용합니다.
GitHub에는 `.env.example`만 올리고, `ai-service/.env`는 비공개로 유지합니다.

```env
APP_NAME=CropCare AI Service
API_PREFIX=/api/v1
RAG_MODE=mock
CLASSIFIER_MODE=mock
CLASSIFIER_MODEL_PATH=
CLASSIFIER_LABELS_PATH=
CLASSIFIER_DEVICE=cpu
CLASSIFIER_SCRIPTED=false
CLASSIFIER_HF_MODEL_ID=
LLM_MODE=mock
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini
OPENAI_BASE_URL=
```

- `LLM_MODE=openai`로 실행하려면 아래 항목이 필요합니다.
  - `OPENAI_API_KEY`
  - `OPENAI_MODEL`
  - `OPENAI_BASE_URL`는 프록시/호환 엔드포인트를 쓸 때만 선택적으로 설정합니다.

## API

- `POST /api/v1/predict`
  - `multipart/form-data`
  - 필드:
    - `crop_name`: 작물명
    - `file`: 업로드 이미지
- `POST /api/v1/chat`
  - `session_id`, `diagnosis_id`, `message`를 포함한 JSON body
- `POST /api/v1/document-processing/normalize`
  - 문서 가져오기 preview용 정리/요약 엔드포인트
  - 로컬 추출 텍스트를 받아 제목, 정리된 본문, 요약, 작물명, 질병명을 정규화

로컬 통합 시 backend는 `AI_SERVICE_BASE_URL=http://localhost:8000`을 통해 이 엔드포인트들을 호출합니다.

## 구조

- `app/api/routes`
  - FastAPI 라우트 핸들러만 포함
- `app/services/predict_service.py`
  - 예측 오케스트레이션 레이어
- `app/services/classifier_service.py`
  - 추후 실제 모델 추론을 붙일 이미지 분류 경계
  - `MockClassifierBackend`, `PyTorchClassifierBackend`, `TensorFlowClassifierBackend` 포함
- `app/services/image_preprocessor.py`
  - 모델 기반 추론용 이미지 디코드/전처리 경계
- `app/services/chat_service.py`
  - 챗 오케스트레이션 레이어
- `app/services/retriever_service.py`
  - 추후 확장할 RAG retriever 경계
- `app/services/generator_service.py`
  - generator 오케스트레이션과 프롬프트 구성
- `app/services/llm_adapter.py`
  - `mock`와 `openai`용 LLM adapter 경계

현재 구현은 mock prediction과 chat 결과도 지원하지만, 서비스 경계를 분리해 두어서 나중에 실제 이미지 분류 모델과 RAG 파이프라인을 라우트 변경 없이 붙일 수 있습니다.

## 문서 수집 자동화

문서 기반 상담 품질을 높이기 위해 1차 ingestion 스크립트를 함께 제공합니다.

흐름:

1. 외부 웹 문서, PDF, 또는 텍스트 원문을 manifest에 등록
2. `collect_knowledge_docs.py`로 정제된 JSON 생성
3. `build_knowledge_import_sql.py`로 backend import SQL 생성
4. 생성된 SQL을 검토한 뒤 MySQL에 반영하거나, 관리자 문서 화면에서 내용을 검수

예시:

```bash
python ai-service/scripts/collect_knowledge_docs.py
python ai-service/scripts/build_knowledge_import_sql.py
```

기본 입력/출력 경로:

- manifest: `ai-service/data/knowledge-ingestion/manifest.example.json`
- 로컬 테스트용 manifest: `ai-service/data/knowledge-ingestion/manifest.local-example.json`
- normalized JSON: `ai-service/data/knowledge-ingestion/normalized/`
- 생성 SQL: `backend/sql/generated/knowledge-documents-import.sql`

지원하는 source type:

- `WEB`
- `PDF`
- `TEXT`

이 1차 버전은 `knowledge_document` 테이블과 현재 관리자 검수 흐름을 유지하면서, 추후 chunking/embedding/vector search로 확장할 수 있는 시작점입니다.

## 현재 모드 요약

| 기능 | 현재 상태 | 전환 방식 |
| --- | --- | --- |
| `/api/v1/predict` 라우트 | 실제 API | FastAPI 라우트가 활성화되어 있고 backend가 호출함 |
| 분류 결과 생성 | 실제 또는 fallback | `CLASSIFIER_MODE=pytorch` + `CLASSIFIER_HF_MODEL_ID`면 무료 Hugging Face 모델 사용, 실패 시 mock fallback |
| PyTorch 분류 경로 | 활성화 | `CLASSIFIER_MODE=pytorch`와 `CLASSIFIER_HF_MODEL_ID` 또는 로컬 모델 파일로 전환 |
| Retriever | 규칙 기반 | 진단/질문 문맥에서 knowledge docs를 필터링하고 점수화 |
| Retriever snippet 선택 | chunk 기반 | 가장 관련 높은 본문 chunk를 참고 스니펫으로 사용 |
| Generator | OpenAI 또는 fallback | `LLM_MODE=openai`면 OpenAI 사용, 아니면 mock/rule-based |
| Fallback 동작 | 활성화 | OpenAI 또는 모델 실패 시 안전한 로컬 fallback 응답 사용 |
| 문서 정리 | OpenAI 하이브리드 또는 fallback | import preview에서 로컬 추출 뒤 OpenAI 정리/요약, 실패 시 규칙 기반 fallback |

## 분류기 확장 메모

- `ImageClassifierService`는 `CLASSIFIER_MODE`에 따라 classifier backend를 선택합니다.
- `MockClassifierBackend`는 현재 동작하는 placeholder입니다.
- `PyTorchClassifierBackend`, `TensorFlowClassifierBackend`는 추후 모델 로드 지점을 표시합니다.
- 실제 모델 연동 시 주로 교체할 부분:
  - `app/services/classifier_service.py`의 모델 로딩
  - `app/services/predict_service.py`의 전처리/오케스트레이션

`CLASSIFIER_MODE=pytorch`일 때:
- `CLASSIFIER_MODEL_PATH`는 모델 파일 경로입니다.
- `CLASSIFIER_HF_MODEL_ID`는 `wellCh4n/tomato-leaf-disease-classification-resnet50` 같은 Hugging Face 이미지 분류 모델 ID를 넣을 수 있습니다.
- `CLASSIFIER_SCRIPTED=true`이면 `torch.jit.load(...)`를 사용합니다.
- `CLASSIFIER_SCRIPTED=false`이면 `torch.load(...)`를 사용합니다.
- `CLASSIFIER_LABELS_PATH`는 줄바꿈 기반 labels 파일 경로를 넣을 수 있습니다.
- `CLASSIFIER_HF_MODEL_ID`가 설정되어 있으면 `transformers`로 processor/model을 로드하고, 가능하면 모델 config에서 label도 함께 읽습니다.
- PyTorch 모드가 런타임에 실패하면 `MockClassifierBackend`로 fallback합니다.

현재 로컬 예시로는 무료 토마토 질병 분류 모델 `wellCh4n/tomato-leaf-disease-classification-resnet50`를 연결할 수 있습니다.

## OpenAI 테스트

1. `.env`에 아래 값을 설정합니다.
   - `LLM_MODE=openai`
   - `OPENAI_API_KEY=...`
   - `OPENAI_MODEL=gpt-4.1-mini`
2. 서버 실행 후 `http://localhost:8000/docs`로 이동합니다.
3. `POST /api/v1/chat`에서 `crop_name`, `predicted_disease`, `message`, `knowledge_documents`를 넣고 호출합니다.
4. OpenAI 호출이 실패하면 기존 rule-based 답변으로 자동 fallback 됩니다.
