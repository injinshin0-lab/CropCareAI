package com.cropcareai.backend.chat.service;

import com.cropcareai.backend.ai.client.AiServiceClient;
import com.cropcareai.backend.ai.dto.AiServiceDtos;
import com.cropcareai.backend.auth.model.UserAccount;
import com.cropcareai.backend.auth.service.UserAccountStore;
import com.cropcareai.backend.chat.dto.ChatDtos;
import com.cropcareai.backend.chat.mapper.ChatMapper;
import com.cropcareai.backend.chat.model.ChatMessage;
import com.cropcareai.backend.chat.model.ChatSession;
import com.cropcareai.backend.diagnosis.model.DiagnosisHistory;
import com.cropcareai.backend.diagnosis.mapper.DiagnosisMapper;
import com.cropcareai.backend.global.exception.AppException;
import com.cropcareai.backend.global.util.JsonListMapper;
import com.cropcareai.backend.global.util.JsonValueMapper;
import com.cropcareai.backend.knowledge.mapper.KnowledgeDocumentMapper;
import com.fasterxml.jackson.core.type.TypeReference;
import org.springframework.http.HttpStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ChatService {
    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    private final UserAccountStore userAccountStore;
    private final DiagnosisMapper diagnosisMapper;
    private final ChatMapper chatMapper;
    private final JsonListMapper jsonListMapper;
    private final JsonValueMapper jsonValueMapper;
    private final KnowledgeDocumentMapper knowledgeDocumentMapper;
    private final AiServiceClient aiServiceClient;
    private static final TypeReference<List<ChatDtos.ReferenceDocument>> REFERENCE_DOC_LIST_TYPE = new TypeReference<>() {
    };

    public ChatService(UserAccountStore userAccountStore,
                       DiagnosisMapper diagnosisMapper,
                       ChatMapper chatMapper,
                       JsonListMapper jsonListMapper,
                       JsonValueMapper jsonValueMapper,
                       KnowledgeDocumentMapper knowledgeDocumentMapper,
                       AiServiceClient aiServiceClient) {
        this.userAccountStore = userAccountStore;
        this.diagnosisMapper = diagnosisMapper;
        this.chatMapper = chatMapper;
        this.jsonListMapper = jsonListMapper;
        this.jsonValueMapper = jsonValueMapper;
        this.knowledgeDocumentMapper = knowledgeDocumentMapper;
        this.aiServiceClient = aiServiceClient;
    }

    public ChatDtos.ChatSessionResponse createSession(String email, ChatDtos.CreateSessionRequest request) {
        UserAccount user = userAccountStore.findByEmail(email);
        if (user == null) {
            throw new AppException("USER_NOT_FOUND", "사용자 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        var diagnosis = diagnosisMapper.findById(request.diagnosisId());
        if (diagnosis == null) {
            throw new AppException("DIAGNOSIS_NOT_FOUND", "진단 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        if (!diagnosis.getUserId().equals(user.getId()) && !"ROLE_ADMIN".equals(user.getRole())) {
            throw new AppException("DIAGNOSIS_FORBIDDEN", "이 진단 정보에 접근할 권한이 없습니다.", HttpStatus.FORBIDDEN);
        }

        ChatSession existingSession = chatMapper.findSessionByUserIdAndDiagnosisId(user.getId(), request.diagnosisId());
        if (existingSession != null) {
            return toSessionResponse(existingSession);
        }

        LocalDateTime now = LocalDateTime.now();
        ChatSession session = ChatSession.builder()
                .userId(user.getId())
                .diagnosisId(request.diagnosisId())
                .createdAt(now)
                .updatedAt(now)
                .build();
        chatMapper.insertSession(session);
        return toSessionResponse(session);
    }

    public ChatDtos.ChatMessageResponse createMessage(String email, Long sessionId, ChatDtos.CreateMessageRequest request) {
        ChatSession session = getAuthorizedSession(email, sessionId);
        DiagnosisHistory diagnosis = getDiagnosis(session.getDiagnosisId());
        LocalDateTime now = LocalDateTime.now();

        chatMapper.insertMessage(ChatMessage.builder()
                .sessionId(sessionId)
                .role("USER")
                .content(request.content())
                .referenceDocsJson(jsonValueMapper.write(List.of()))
                .createdAt(now)
                .updatedAt(now)
                .build());

        List<AiServiceDtos.KnowledgeDocument> knowledgeDocuments = knowledgeDocumentMapper.findAll().stream()
                .map(document -> new AiServiceDtos.KnowledgeDocument(
                        String.valueOf(document.getId()),
                        document.getCropName(),
                        document.getDiseaseName(),
                        document.getTitle(),
                        document.getContent(),
                        document.getContentSummary() == null ? "" : document.getContentSummary(),
                        document.getSourceType() == null ? "" : document.getSourceType(),
                        document.getSourcePath() == null ? "" : document.getSourcePath()
                ))
                .toList();

        AiServiceDtos.ChatResponse aiResponse = requestAiAnswer(sessionId, diagnosis, knowledgeDocuments, request.content());
        List<ChatDtos.ReferenceDocument> referenceDocuments = aiResponse != null
                ? mapReferenceDocuments(aiResponse.referenceDocs())
                : resolveFallbackReferenceDocuments(diagnosis);
        String answer = aiResponse != null && aiResponse.answer() != null && !aiResponse.answer().isBlank()
                ? aiResponse.answer()
                : buildFallbackAnswer(diagnosis, request.content(), referenceDocuments);
        ChatMessage assistantMessage = ChatMessage.builder()
                .sessionId(sessionId)
                .role("ASSISTANT")
                .content(answer)
                .referenceDocsJson(jsonValueMapper.write(referenceDocuments))
                .createdAt(now)
                .updatedAt(now)
                .build();
        chatMapper.insertMessage(assistantMessage);

        return toMessageResponse(assistantMessage);
    }

    public List<ChatDtos.ChatMessageResponse> getMessages(String email, Long sessionId) {
        getAuthorizedSession(email, sessionId);
        return chatMapper.findMessagesBySessionId(sessionId).stream()
                .map(this::toMessageResponse)
                .toList();
    }

    private ChatSession getSession(Long sessionId) {
        ChatSession session = chatMapper.findSessionById(sessionId);
        if (session == null) {
            throw new AppException("CHAT_SESSION_NOT_FOUND", "챗 세션을 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        return session;
    }

    private DiagnosisHistory getDiagnosis(Long diagnosisId) {
        DiagnosisHistory diagnosis = diagnosisMapper.findById(diagnosisId);
        if (diagnosis == null) {
            throw new AppException("DIAGNOSIS_NOT_FOUND", "진단 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        return diagnosis;
    }

    private ChatSession getAuthorizedSession(String email, Long sessionId) {
        UserAccount user = userAccountStore.findByEmail(email);
        if (user == null) {
            throw new AppException("USER_NOT_FOUND", "사용자 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }

        ChatSession session = getSession(sessionId);
        if (!session.getUserId().equals(user.getId()) && !"ROLE_ADMIN".equals(user.getRole())) {
            throw new AppException("CHAT_SESSION_FORBIDDEN", "이 챗 세션에 접근할 권한이 없습니다.", HttpStatus.FORBIDDEN);
        }
        return session;
    }

    private ChatDtos.ChatSessionResponse toSessionResponse(ChatSession session) {
        return new ChatDtos.ChatSessionResponse(session.getId(), session.getUserId(), session.getDiagnosisId(), session.getCreatedAt());
    }

    private ChatDtos.ChatMessageResponse toMessageResponse(ChatMessage message) {
        return new ChatDtos.ChatMessageResponse(
                message.getId(),
                message.getSessionId(),
                message.getRole(),
                message.getContent(),
                readReferenceDocs(message.getReferenceDocsJson()),
                message.getCreatedAt()
        );
    }

    private String buildFallbackAnswer(
            DiagnosisHistory diagnosis,
            String message,
            List<ChatDtos.ReferenceDocument> referenceDocuments
    ) {
        String referenceTitles = referenceDocuments.stream()
                .map(ChatDtos.ReferenceDocument::title)
                .reduce((left, right) -> left + ", " + right)
                .orElse("참고 문서 없음");
        return diagnosis.getCropName() + " 작물에서 "
                + formatDiseaseLabel(diagnosis.getPredictedDisease())
                + "이(가) 의심되는 상황입니다. 질문 내용은 \"" + message + "\" 입니다. "
                + "우선 병든 잎과 주변 환경을 함께 확인하고, 통풍과 관수 시기, 최근 증상 변화 여부를 점검해 주세요. "
                + "참고 문서: " + referenceTitles + ".";
    }

    private List<ChatDtos.ReferenceDocument> resolveFallbackReferenceDocuments(DiagnosisHistory diagnosis) {
        List<ChatDtos.ReferenceDocument> managedDocuments = knowledgeDocumentMapper
                .findRelevant(diagnosis.getCropName(), diagnosis.getPredictedDisease(), 3)
                .stream()
                .map(document -> new ChatDtos.ReferenceDocument(
                        String.valueOf(document.getId()),
                        localizeTitle(document.getTitle()),
                        localizeSnippet(document.getContentSummary() == null || document.getContentSummary().isBlank()
                                ? document.getContent()
                                : document.getContentSummary()),
                        localizeSource(document.getSourcePath()),
                        buildKnowledgeDocumentUrl(document.getId()),
                        "현재 진단 결과 기준",
                        1.0
                ))
                .toList();

        if (!managedDocuments.isEmpty()) {
            return managedDocuments;
        }

        return List.of(
                new ChatDtos.ReferenceDocument("mock-doc-1", "토마토 잎마름병 안내", "습도와 잎 표면의 수분이 많아지면 병 발생 위험이 높아집니다.", "mock", "", "일반 참고", 0.35),
                new ChatDtos.ReferenceDocument("mock-doc-2", "습도 관리 메모", "가능하면 아침에 관수하고, 수관 내부 통풍을 확보해 주세요.", "mock", "", "질문 문맥 기준", 0.28)
        );
    }

    private AiServiceDtos.ChatResponse requestAiAnswer(
            Long sessionId,
            DiagnosisHistory diagnosis,
            List<AiServiceDtos.KnowledgeDocument> knowledgeDocuments,
            String message
    ) {
        try {
            return aiServiceClient.chat(
                    sessionId,
                    diagnosis.getId(),
                    diagnosis.getCropName(),
                    diagnosis.getPredictedDisease(),
                    knowledgeDocuments,
                    message
            );
        } catch (RestClientException exception) {
            log.warn(
                    "Falling back to backend chat response sessionId={} diagnosisId={} reason={}",
                    sessionId,
                    diagnosis.getId(),
                    exception.getMessage()
            );
            return null;
        }
    }

    private List<ChatDtos.ReferenceDocument> mapReferenceDocuments(List<AiServiceDtos.ReferenceDocument> referenceDocuments) {
        if (referenceDocuments == null || referenceDocuments.isEmpty()) {
            return List.of();
        }

        return referenceDocuments.stream()
                .map(this::normalizeReferenceDocument)
                .toList();
    }

    private List<ChatDtos.ReferenceDocument> readReferenceDocs(String json) {
        List<ChatDtos.ReferenceDocument> typedDocs = jsonValueMapper.tryRead(json, REFERENCE_DOC_LIST_TYPE, List.of());
        if (!typedDocs.isEmpty()) {
            return typedDocs.stream()
                    .map(this::normalizeReferenceDocument)
                    .toList();
        }

        List<String> legacyDocs = jsonListMapper.read(json);
        if (legacyDocs.isEmpty()) {
            return List.of();
        }

        return legacyDocs.stream()
                .map(title -> new ChatDtos.ReferenceDocument(title, localizeTitle(title), "", localizeSource("legacy"), "", "기존 문서", 0.0))
                .toList();
    }

    private String localizeTitle(String title) {
        if (title == null) {
            return "";
        }

        return switch (title) {
            case "Tomato Leaf Blight Guide" -> "토마토 잎마름병 안내";
            case "Humidity Management Notes" -> "습도 관리 메모";
            case "Tomato Disease Prevention" -> "토마토 병해 예방 가이드";
            case "General Crop Care Guide" -> "작물 기본 관리 안내";
            default -> title;
        };
    }

    private String localizeSnippet(String snippet) {
        if (snippet == null) {
            return "";
        }

        return switch (snippet) {
            case "Blight risk rises with humidity and leaf wetness." -> "습도와 잎 표면의 수분이 많아지면 병 발생 위험이 높아집니다.";
            case "Favor morning irrigation and canopy ventilation." -> "가능하면 아침에 관수하고 수관 내부 통풍을 확보해 주세요.";
            case "Mock knowledge content for early scaffold." -> "초기 구조 확인을 위한 예시 지식 문서입니다.";
            case "Foundational knowledge for tomato leaf blight" -> "토마토 잎마름병에 대한 기본 참고 문서";
            default -> snippet;
        };
    }

    private String localizeSource(String source) {
        if (source == null || source.isBlank()) {
            return "참고 문서";
        }

        return switch (source) {
            case "MANUAL" -> "수동 등록";
            case "mock" -> "예시 문서";
            case "legacy" -> "기존 문서";
            case "seed/manual" -> "기본 제공 문서";
            default -> source;
        };
    }

    private String localizeMatchedBy(String matchedBy) {
        if (matchedBy == null || matchedBy.isBlank()) {
            return "일반 참고";
        }
        return switch (matchedBy) {
            case "질문에서 언급한 질병 기준", "question_disease" -> "질문에서 언급한 질병 기준";
            case "현재 진단 결과 기준", "current_diagnosis" -> "현재 진단 결과 기준";
            case "질문 문맥 기준", "keyword_context" -> "질문 문맥 기준";
            case "기존 문서", "legacy" -> "기존 문서";
            default -> matchedBy;
        };
    }

    private String resolveSourceUrl(String documentId, String sourceUrl) {
        if (sourceUrl != null && !sourceUrl.isBlank()) {
            return sourceUrl;
        }
        if (documentId != null && documentId.matches("\\d+")) {
            return buildKnowledgeDocumentUrl(Long.parseLong(documentId));
        }
        return "";
    }

    private String buildKnowledgeDocumentUrl(Long documentId) {
        return "/knowledge-docs/" + documentId;
    }

    private String formatDiseaseLabel(String label) {
        if (label == null || label.isBlank()) {
            return "";
        }

        return switch (label.toLowerCase()) {
            case "leaf blight", "잎마름병" -> "잎마름병(Leaf Blight)";
            case "powdery mildew", "흰가루병" -> "흰가루병(Powdery Mildew)";
            case "bacterial spot", "세균성 점무늬병" -> "세균성 점무늬병(Bacterial Spot)";
            case "anthracnose", "탄저병" -> "탄저병(Anthracnose)";
            case "leaf curl", "잎말림병" -> "잎말림병(Leaf Curl)";
            case "downy mildew", "노균병" -> "노균병(Downy Mildew)";
            case "angular leaf spot", "점각반점병" -> "점각반점병(Angular Leaf Spot)";
            case "a tomato leaf with bacterial spot" -> "토마토 세균성 점무늬병(Bacterial Spot)";
            case "a tomato leaf with early blight" -> "토마토 겹무늬병(Early Blight)";
            case "a tomato leaf with late blight" -> "토마토 잎마름병(Late Blight)";
            case "a tomato leaf with leaf mold" -> "토마토 잎곰팡이병(Leaf Mold)";
            case "a tomato leaf with septoria leaf spot" -> "토마토 점무늬병(Septoria Leaf Spot)";
            case "a tomato leaf with two-spotted spider mite" -> "토마토 응애 피해(Two-Spotted Spider Mite)";
            case "a tomato leaf with target spot" -> "토마토 표적무늬병(Target Spot)";
            case "a tomato leaf with tomato mosaic virus" -> "토마토 모자이크바이러스병(Tomato Mosaic Virus)";
            case "a tomato leaf with tomato yellow leaf curl virus" -> "토마토 황화잎말림바이러스병(Tomato Yellow Leaf Curl Virus)";
            case "a healthy tomato leaf" -> "건강한 토마토 잎(Healthy)";
            default -> label;
        };
    }

    private ChatDtos.ReferenceDocument normalizeReferenceDocument(ChatDtos.ReferenceDocument document) {
        return new ChatDtos.ReferenceDocument(
                document.documentId() == null ? "" : document.documentId(),
                localizeTitle(document.title() == null ? "" : document.title()),
                localizeSnippet(document.snippet() == null ? "" : document.snippet()),
                localizeSource(document.source() == null ? "" : document.source()),
                resolveSourceUrl(document.documentId(), document.sourceUrl()),
                localizeMatchedBy(document.matchedBy()),
                document.relevanceScore() == null ? 0.0 : document.relevanceScore()
        );
    }

    private ChatDtos.ReferenceDocument normalizeReferenceDocument(AiServiceDtos.ReferenceDocument document) {
        return new ChatDtos.ReferenceDocument(
                document.documentId() == null ? "" : document.documentId(),
                localizeTitle(document.title() == null ? "" : document.title()),
                localizeSnippet(document.snippet() == null ? "" : document.snippet()),
                localizeSource(document.source() == null ? "" : document.source()),
                resolveSourceUrl(document.documentId(), document.sourceUrl()),
                localizeMatchedBy(document.matchedBy()),
                document.relevanceScore() == null ? 0.0 : document.relevanceScore()
        );
    }
}
