package com.cropcareai.backend.diagnosis.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;
import java.util.List;

public class DiagnosisDtos {
    public record CreateDiagnosisRequest(
            String imagePath,
            String cropName
    ) {
    }

    public record DiagnosisResponse(
            Long id,
            Long userId,
            String imagePath,
            String cropName,
            String predictedDisease,
            double confidence,
            @JsonProperty("top_k") List<TopKCandidate> topK,
            LocalDateTime createdAt
    ) {
    }

    public record TopKCandidate(
            String label,
            double confidence
    ) {
    }
}
