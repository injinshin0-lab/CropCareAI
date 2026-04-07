package com.cropcareai.backend.chat.model;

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
public class ChatMessage {
    private Long id;
    private Long sessionId;
    private String role;
    private String content;
    private String referenceDocsJson;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
