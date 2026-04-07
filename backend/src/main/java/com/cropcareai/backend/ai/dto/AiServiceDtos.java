package com.cropcareai.backend.ai.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public class AiServiceDtos {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record PredictResponse(
            @JsonProperty("predicted_disease") String predictedDisease,
            Double confidence,
            @JsonProperty("top_k") List<PredictCandidate> topK,
            String summary,
            @JsonProperty("model_version") String modelVersion
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record PredictCandidate(
            String label,
            Double confidence
    ) {
    }

    public record ChatRequest(
            @JsonProperty("session_id") String sessionId,
            @JsonProperty("diagnosis_id") String diagnosisId,
            @JsonProperty("crop_name") String cropName,
            @JsonProperty("predicted_disease") String predictedDisease,
            String message,
            @JsonProperty("knowledge_documents") List<KnowledgeDocument> knowledgeDocuments
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ChatResponse(
            String answer,
            @JsonProperty("reference_docs") List<ReferenceDocument> referenceDocs,
            @JsonProperty("retrieval_mode") String retrievalMode,
            @JsonProperty("generator_mode") String generatorMode
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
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

    public record KnowledgeDocument(
            @JsonProperty("document_id") String documentId,
            @JsonProperty("crop_name") String cropName,
            @JsonProperty("disease_name") String diseaseName,
            String title,
            String content,
            @JsonProperty("content_summary") String contentSummary,
            @JsonProperty("source_type") String sourceType,
            @JsonProperty("source_path") String sourcePath
    ) {
    }

    public record DocumentNormalizationRequest(
            String title,
            @JsonProperty("raw_content") String rawContent,
            @JsonProperty("source_type") String sourceType,
            @JsonProperty("source_path") String sourcePath,
            @JsonProperty("crop_name") String cropName,
            @JsonProperty("disease_name") String diseaseName
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record DocumentNormalizationResponse(
            String title,
            @JsonProperty("cleaned_content") String cleanedContent,
            @JsonProperty("content_summary") String contentSummary,
            @JsonProperty("crop_name") String cropName,
            @JsonProperty("disease_name") String diseaseName,
            List<String> warnings,
            @JsonProperty("normalization_mode") String normalizationMode
    ) {
    }
}
