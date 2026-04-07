package com.cropcareai.backend.knowledge.dto;

import jakarta.validation.constraints.NotBlank;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

public class KnowledgeDocumentDtos {
    public record UpsertKnowledgeDocumentRequest(
            @NotBlank String cropName,
            @NotBlank String diseaseName,
            @NotBlank String title,
            @NotBlank String content,
            @NotBlank String sourceType,
            @NotBlank String sourcePath,
            String contentSummary
    ) {
    }

    public record KnowledgeDocumentResponse(
            Long id,
            String cropName,
            String diseaseName,
            String title,
            String content,
            String sourceType,
            String sourcePath,
            String contentSummary,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
    }

    public record KnowledgeImportPreviewRequest(
            @NotBlank String title,
            @NotBlank String rawContent,
            @NotBlank String sourceType,
            @NotBlank String sourcePath,
            String cropName,
            String diseaseName
    ) {
    }

    public record DuplicateKnowledgeDocumentResponse(
            Long id,
            String title,
            String cropName,
            String diseaseName,
            String sourcePath,
            String duplicateReason,
            double similarityScore
    ) {
    }

    public record KnowledgeImportPreviewResponse(
            UpsertKnowledgeDocumentRequest suggestedDocument,
            List<DuplicateKnowledgeDocumentResponse> duplicateCandidates,
            List<String> warnings
    ) {
    }

    public record UrlImportPreviewRequest(
            @NotBlank String url,
            String title,
            String cropName,
            String diseaseName
    ) {
    }

    public record PdfImportPreviewRequest(
            MultipartFile file,
            String title,
            String cropName,
            String diseaseName
    ) {
    }
}
