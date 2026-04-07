package com.cropcareai.backend.diagnosis.controller;

import com.cropcareai.backend.diagnosis.dto.DiagnosisDtos;
import com.cropcareai.backend.diagnosis.service.DiagnosisService;
import com.cropcareai.backend.global.api.ApiResponse;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/diagnoses")
public class DiagnosisController {

    private final DiagnosisService diagnosisService;

    public DiagnosisController(DiagnosisService diagnosisService) {
        this.diagnosisService = diagnosisService;
    }

    @PostMapping
    public ApiResponse<DiagnosisDtos.DiagnosisResponse> create(Authentication authentication,
                                                              @RequestParam("cropName") String cropName,
                                                              @RequestParam("file") MultipartFile file) {
        return ApiResponse.success(diagnosisService.create(authentication.getName(), cropName, file));
    }

    @GetMapping("/{id}")
    public ApiResponse<DiagnosisDtos.DiagnosisResponse> getById(Authentication authentication, @PathVariable Long id) {
        return ApiResponse.success(diagnosisService.getById(authentication.getName(), id));
    }

    @GetMapping("/history")
    public ApiResponse<List<DiagnosisDtos.DiagnosisResponse>> history(Authentication authentication) {
        return ApiResponse.success(diagnosisService.getHistory(authentication.getName()));
    }
}
