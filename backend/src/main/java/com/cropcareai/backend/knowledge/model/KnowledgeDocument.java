package com.cropcareai.backend.knowledge.model;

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
public class KnowledgeDocument {
    private Long id;
    private String cropName;
    private String diseaseName;
    private String title;
    private String content;
    private String sourceType;
    private String sourcePath;
    private String contentSummary;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
