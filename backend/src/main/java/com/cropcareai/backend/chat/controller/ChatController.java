package com.cropcareai.backend.chat.controller;

import com.cropcareai.backend.chat.dto.ChatDtos;
import com.cropcareai.backend.chat.service.ChatService;
import com.cropcareai.backend.global.api.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/chat-sessions")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ApiResponse<ChatDtos.ChatSessionResponse> createSession(Authentication authentication,
                                                                   @Valid @RequestBody ChatDtos.CreateSessionRequest request) {
        return ApiResponse.success(chatService.createSession(authentication.getName(), request));
    }

    @PostMapping("/{sessionId}/messages")
    public ApiResponse<ChatDtos.ChatMessageResponse> createMessage(Authentication authentication,
                                                                   @PathVariable Long sessionId,
                                                                   @Valid @RequestBody ChatDtos.CreateMessageRequest request) {
        return ApiResponse.success(chatService.createMessage(authentication.getName(), sessionId, request));
    }

    @GetMapping("/{sessionId}/messages")
    public ApiResponse<List<ChatDtos.ChatMessageResponse>> getMessages(Authentication authentication, @PathVariable Long sessionId) {
        return ApiResponse.success(chatService.getMessages(authentication.getName(), sessionId));
    }
}
