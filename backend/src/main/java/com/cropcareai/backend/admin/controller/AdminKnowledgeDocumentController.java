package com.cropcareai.backend.admin.controller;

import com.cropcareai.backend.global.api.ApiResponse;
import com.cropcareai.backend.knowledge.dto.KnowledgeDocumentDtos;
import com.cropcareai.backend.knowledge.service.KnowledgeDocumentService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/knowledge-docs")
public class AdminKnowledgeDocumentController {

    private final KnowledgeDocumentService knowledgeDocumentService;

    public AdminKnowledgeDocumentController(KnowledgeDocumentService knowledgeDocumentService) {
        this.knowledgeDocumentService = knowledgeDocumentService;
    }

    @GetMapping
    public ApiResponse<List<KnowledgeDocumentDtos.KnowledgeDocumentResponse>> findAll() {
        return ApiResponse.success(knowledgeDocumentService.findAll());
    }

    @PostMapping
    public ApiResponse<KnowledgeDocumentDtos.KnowledgeDocumentResponse> create(
            @Valid @RequestBody KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest request) {
        return ApiResponse.success(knowledgeDocumentService.create(request));
    }

    @PostMapping("/import/preview")
    public ApiResponse<KnowledgeDocumentDtos.KnowledgeImportPreviewResponse> previewImport(
            @Valid @RequestBody KnowledgeDocumentDtos.KnowledgeImportPreviewRequest request) {
        return ApiResponse.success(knowledgeDocumentService.previewImport(request));
    }

    @PostMapping("/import/from-url")
    public ApiResponse<KnowledgeDocumentDtos.KnowledgeImportPreviewResponse> previewImportFromUrl(
            @Valid @RequestBody KnowledgeDocumentDtos.UrlImportPreviewRequest request) {
        return ApiResponse.success(knowledgeDocumentService.previewImportFromUrl(request));
    }

    @PostMapping("/import/from-pdf")
    public ApiResponse<KnowledgeDocumentDtos.KnowledgeImportPreviewResponse> previewImportFromPdf(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "cropName", required = false) String cropName,
            @RequestParam(value = "diseaseName", required = false) String diseaseName
    ) {
        return ApiResponse.success(knowledgeDocumentService.previewImportFromPdf(file, title, cropName, diseaseName));
    }

    @GetMapping("/{id}")
    public ApiResponse<KnowledgeDocumentDtos.KnowledgeDocumentResponse> findById(@PathVariable Long id) {
        return ApiResponse.success(knowledgeDocumentService.findById(id));
    }

    @PutMapping("/{id}")
    public ApiResponse<KnowledgeDocumentDtos.KnowledgeDocumentResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest request) {
        return ApiResponse.success(knowledgeDocumentService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        knowledgeDocumentService.delete(id);
        return ApiResponse.success(null);
    }
}
