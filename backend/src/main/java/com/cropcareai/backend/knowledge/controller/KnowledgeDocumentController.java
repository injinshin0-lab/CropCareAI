package com.cropcareai.backend.knowledge.controller;

import com.cropcareai.backend.global.api.ApiResponse;
import com.cropcareai.backend.knowledge.dto.KnowledgeDocumentDtos;
import com.cropcareai.backend.knowledge.service.KnowledgeDocumentService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/knowledge-docs")
public class KnowledgeDocumentController {

    private final KnowledgeDocumentService knowledgeDocumentService;

    public KnowledgeDocumentController(KnowledgeDocumentService knowledgeDocumentService) {
        this.knowledgeDocumentService = knowledgeDocumentService;
    }

    @GetMapping("/{id}")
    public ApiResponse<KnowledgeDocumentDtos.KnowledgeDocumentResponse> findById(@PathVariable Long id) {
        return ApiResponse.success(knowledgeDocumentService.findById(id));
    }
}
