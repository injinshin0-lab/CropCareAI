package com.cropcareai.backend.diagnosis.service;

import com.cropcareai.backend.ai.client.AiServiceClient;
import com.cropcareai.backend.ai.dto.AiServiceDtos;
import com.cropcareai.backend.auth.model.UserAccount;
import com.cropcareai.backend.auth.service.UserAccountStore;
import com.cropcareai.backend.diagnosis.dto.DiagnosisDtos;
import com.cropcareai.backend.diagnosis.mapper.DiagnosisMapper;
import com.cropcareai.backend.diagnosis.model.DiagnosisHistory;
import com.cropcareai.backend.global.config.AppProperties;
import com.cropcareai.backend.global.exception.AppException;
import com.cropcareai.backend.global.util.JsonListMapper;
import com.cropcareai.backend.global.util.JsonValueMapper;
import com.fasterxml.jackson.core.type.TypeReference;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class DiagnosisService {
    private static final Logger log = LoggerFactory.getLogger(DiagnosisService.class);

    private final UserAccountStore userAccountStore;
    private final DiagnosisMapper diagnosisMapper;
    private final JsonListMapper jsonListMapper;
    private final JsonValueMapper jsonValueMapper;
    private final AppProperties properties;
    private final AiServiceClient aiServiceClient;
    private static final TypeReference<List<DiagnosisDtos.TopKCandidate>> TOP_K_TYPE = new TypeReference<>() {
    };

    public DiagnosisService(UserAccountStore userAccountStore,
                            DiagnosisMapper diagnosisMapper,
                            JsonListMapper jsonListMapper,
                            JsonValueMapper jsonValueMapper,
                            AppProperties properties,
                            AiServiceClient aiServiceClient) {
        this.userAccountStore = userAccountStore;
        this.diagnosisMapper = diagnosisMapper;
        this.jsonListMapper = jsonListMapper;
        this.jsonValueMapper = jsonValueMapper;
        this.properties = properties;
        this.aiServiceClient = aiServiceClient;
    }

    public DiagnosisDtos.DiagnosisResponse create(String email, String cropName, MultipartFile file) {
        UserAccount user = userAccountStore.findByEmail(email);
        if (user == null) {
            throw new AppException("USER_NOT_FOUND", "사용자 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        if (cropName == null || cropName.isBlank()) {
            throw new AppException("CROP_NAME_REQUIRED", "작물 이름은 필수입니다.", HttpStatus.BAD_REQUEST);
        }
        if (file == null || file.isEmpty()) {
            throw new AppException("IMAGE_REQUIRED", "이미지 파일은 필수입니다.", HttpStatus.BAD_REQUEST);
        }

        String normalizedCropName = cropName.trim();
        LocalDateTime now = LocalDateTime.now();
        DiagnosisPredictionResult predictionResult = predictDiagnosis(normalizedCropName, file);
        String storedImagePath = storeImage(file);
        DiagnosisHistory diagnosis = DiagnosisHistory.builder()
                .userId(user.getId())
                .imagePath(storedImagePath)
                .cropName(normalizedCropName)
                .predictedDisease(predictionResult.predictedDisease())
                .confidence(predictionResult.confidence())
                .topKJson(jsonValueMapper.write(predictionResult.topK()))
                .createdAt(now)
                .updatedAt(now)
                .build();
        diagnosisMapper.insert(diagnosis);
        return toResponse(diagnosis);
    }

    public DiagnosisDtos.DiagnosisResponse getById(String email, Long id) {
        UserAccount user = userAccountStore.findByEmail(email);
        DiagnosisHistory diagnosis = diagnosisMapper.findById(id);
        if (diagnosis == null) {
            throw new AppException("DIAGNOSIS_NOT_FOUND", "진단 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        if (user == null) {
            throw new AppException("USER_NOT_FOUND", "사용자 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        if (!diagnosis.getUserId().equals(user.getId()) && !"ROLE_ADMIN".equals(user.getRole())) {
            throw new AppException("DIAGNOSIS_FORBIDDEN", "이 진단 정보에 접근할 권한이 없습니다.", HttpStatus.FORBIDDEN);
        }
        return toResponse(diagnosis);
    }

    public List<DiagnosisDtos.DiagnosisResponse> getHistory(String email) {
        UserAccount user = userAccountStore.findByEmail(email);
        if (user == null) {
            throw new AppException("USER_NOT_FOUND", "사용자 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        return diagnosisMapper.findByUserId(user.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    public List<DiagnosisDtos.DiagnosisResponse> getAll() {
        return diagnosisMapper.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    private DiagnosisDtos.DiagnosisResponse toResponse(DiagnosisHistory diagnosis) {
        return new DiagnosisDtos.DiagnosisResponse(
                diagnosis.getId(),
                diagnosis.getUserId(),
                diagnosis.getImagePath(),
                diagnosis.getCropName(),
                diagnosis.getPredictedDisease(),
                diagnosis.getConfidence() == null ? 0.0 : diagnosis.getConfidence(),
                readTopK(diagnosis.getTopKJson()),
                diagnosis.getCreatedAt()
        );
    }

    private String storeImage(MultipartFile file) {
        try {
            String originalFilename = file.getOriginalFilename() == null ? "upload" : file.getOriginalFilename();
            String extension = extractExtension(originalFilename);
            String fileName = UUID.randomUUID() + extension;
            Path diagnosisDir = Path.of(properties.storage().uploadDir(), "diagnoses").toAbsolutePath().normalize();
            Files.createDirectories(diagnosisDir);
            Path target = diagnosisDir.resolve(fileName);
            file.transferTo(target);
            return "/uploads/diagnoses/" + fileName;
        } catch (IOException exception) {
            throw new AppException("IMAGE_UPLOAD_FAILED", "업로드한 이미지를 저장하지 못했습니다.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private String extractExtension(String fileName) {
        int index = fileName.lastIndexOf('.');
        if (index < 0) {
            return ".jpg";
        }
        return fileName.substring(index).toLowerCase(Locale.ROOT);
    }

    private DiagnosisPredictionResult predictDiagnosis(String cropName, MultipartFile file) {
        try {
            AiServiceDtos.PredictResponse response = aiServiceClient.predict(cropName, file);
            if (response != null && response.predictedDisease() != null && response.topK() != null && !response.topK().isEmpty()) {
                List<DiagnosisDtos.TopKCandidate> normalizedTopK = response.topK().stream()
                        .filter(candidate -> candidate.label() != null && !candidate.label().isBlank())
                        .map(candidate -> new DiagnosisDtos.TopKCandidate(
                                candidate.label(),
                                candidate.confidence() == null ? 0.0 : candidate.confidence()
                        ))
                        .toList();
                if (!normalizedTopK.isEmpty()) {
                    return new DiagnosisPredictionResult(
                            response.predictedDisease(),
                            response.confidence() == null ? 0.0 : response.confidence(),
                            normalizedTopK
                    );
                }
            }
        } catch (IOException | RestClientException exception) {
            log.warn(
                    "Falling back to backend diagnosis mock cropName={} filename={} reason={}",
                    cropName,
                    file.getOriginalFilename(),
                    exception.getMessage()
            );
        }

        return generateMockResult(cropName, file.getOriginalFilename());
    }

    private DiagnosisPredictionResult generateMockResult(String cropName, String originalFilename) {
        List<DiagnosisDtos.TopKCandidate> tomatoResults = List.of(
                new DiagnosisDtos.TopKCandidate("잎마름병", 0.84),
                new DiagnosisDtos.TopKCandidate("흰가루병", 0.10),
                new DiagnosisDtos.TopKCandidate("세균성 점무늬병", 0.06)
        );
        List<DiagnosisDtos.TopKCandidate> pepperResults = List.of(
                new DiagnosisDtos.TopKCandidate("흰가루병", 0.79),
                new DiagnosisDtos.TopKCandidate("탄저병", 0.14),
                new DiagnosisDtos.TopKCandidate("잎말림병", 0.07)
        );
        List<DiagnosisDtos.TopKCandidate> cucumberResults = List.of(
                new DiagnosisDtos.TopKCandidate("노균병", 0.81),
                new DiagnosisDtos.TopKCandidate("점각반점병", 0.12),
                new DiagnosisDtos.TopKCandidate("탄저병", 0.07)
        );

        String lowerCrop = cropName.toLowerCase(Locale.ROOT);
        List<DiagnosisDtos.TopKCandidate> topK = tomatoResults;
        if (lowerCrop.contains("pepper") || cropName.contains("고추")) {
            topK = pepperResults;
        } else if (lowerCrop.contains("cucumber") || cropName.contains("오이")) {
            topK = cucumberResults;
        }

        int signal = Math.abs((cropName + ":" + originalFilename).hashCode());
        double adjustedConfidence = 0.71 + ((signal % 18) / 100.0);
        List<DiagnosisDtos.TopKCandidate> adjustedTopK = List.of(
                new DiagnosisDtos.TopKCandidate(topK.get(0).label(), adjustedConfidence),
                new DiagnosisDtos.TopKCandidate(topK.get(1).label(), topK.get(1).confidence()),
                new DiagnosisDtos.TopKCandidate(topK.get(2).label(), topK.get(2).confidence())
        );
        return new DiagnosisPredictionResult(adjustedTopK.get(0).label(), adjustedTopK.get(0).confidence(), adjustedTopK);
    }

    private List<DiagnosisDtos.TopKCandidate> readTopK(String json) {
        List<DiagnosisDtos.TopKCandidate> typedTopK = jsonValueMapper.tryRead(json, TOP_K_TYPE, List.of());
        if (!typedTopK.isEmpty()) {
            return typedTopK;
        }

        return jsonListMapper.read(json).stream()
                .map(label -> new DiagnosisDtos.TopKCandidate(label, 0.0))
                .toList();
    }

    private record DiagnosisPredictionResult(String predictedDisease, double confidence, List<DiagnosisDtos.TopKCandidate> topK) {
    }
}
