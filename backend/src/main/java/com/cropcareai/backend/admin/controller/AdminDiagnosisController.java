package com.cropcareai.backend.admin.controller;

import com.cropcareai.backend.diagnosis.dto.DiagnosisDtos;
import com.cropcareai.backend.diagnosis.service.DiagnosisService;
import com.cropcareai.backend.global.api.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/diagnoses")
public class AdminDiagnosisController {

    private final DiagnosisService diagnosisService;

    public AdminDiagnosisController(DiagnosisService diagnosisService) {
        this.diagnosisService = diagnosisService;
    }

    @GetMapping
    public ApiResponse<List<DiagnosisDtos.DiagnosisResponse>> findAll() {
        return ApiResponse.success(diagnosisService.getAll());
    }
}

