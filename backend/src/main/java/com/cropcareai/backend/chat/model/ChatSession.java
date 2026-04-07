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
public class ChatSession {
    private Long id;
    private Long userId;
    private Long diagnosisId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
