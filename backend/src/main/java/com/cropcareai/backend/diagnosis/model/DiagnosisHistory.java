package com.cropcareai.backend.diagnosis.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiagnosisHistory {
    private Long id;
    private Long userId;
    private String imagePath;
    private String cropName;
    private String predictedDisease;
    private Double confidence;
    private String topKJson;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
