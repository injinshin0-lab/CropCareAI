package com.cropcareai.backend.chat.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;

public class ChatDtos {
    public record CreateSessionRequest(@NotNull Long diagnosisId) {
    }

    public record CreateMessageRequest(@NotBlank String content) {
    }

    public record ChatSessionResponse(
            Long id,
            Long userId,
            Long diagnosisId,
            LocalDateTime createdAt
    ) {
    }

    public record ChatMessageResponse(
            Long id,
            Long sessionId,
            String role,
            String content,
            @JsonProperty("reference_docs") List<ReferenceDocument> referenceDocs,
            LocalDateTime createdAt
    ) {
    }

    public record ReferenceDocument(
            @JsonProperty("document_id") String documentId,
            String title,
            String snippet,
            String source,
            @JsonProperty("source_url") String sourceUrl,
            @JsonProperty("matched_by") String matchedBy,
            @JsonProperty("relevance_score") Double relevanceScore
    ) {
    }
}
