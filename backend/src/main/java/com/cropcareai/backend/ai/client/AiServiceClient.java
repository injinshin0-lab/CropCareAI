package com.cropcareai.backend.ai.client;

import com.cropcareai.backend.ai.dto.AiServiceDtos;
import com.cropcareai.backend.global.config.AppProperties;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.net.http.HttpClient;
import java.util.List;

@Component
public class AiServiceClient {
    private static final Logger log = LoggerFactory.getLogger(AiServiceClient.class);

    private final RestClient restClient;

    public AiServiceClient(AppProperties properties) {
        HttpClient httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .build();
        this.restClient = RestClient.builder()
                .baseUrl(properties.aiService().baseUrl())
                .requestFactory(new JdkClientHttpRequestFactory(httpClient))
                .build();
    }

    public AiServiceDtos.PredictResponse predict(String cropName, MultipartFile file) throws IOException {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("crop_name", cropName);
        body.add("file", new NamedByteArrayResource(
                file.getBytes(),
                file.getOriginalFilename() == null ? "uploaded-image" : file.getOriginalFilename()
        ));

        log.info("Calling ai-service /predict cropName={} filename={} contentType={}",
                cropName,
                file.getOriginalFilename(),
                file.getContentType());

        try {
            return restClient.post()
                    .uri("/api/v1/predict")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(AiServiceDtos.PredictResponse.class);
        } catch (RestClientResponseException exception) {
            log.warn("ai-service /predict failed status={} body={}",
                    exception.getStatusCode(),
                    exception.getResponseBodyAsString());
            throw exception;
        }
    }

    public AiServiceDtos.ChatResponse chat(
            Long sessionId,
            Long diagnosisId,
            String cropName,
            String predictedDisease,
            List<AiServiceDtos.KnowledgeDocument> knowledgeDocuments,
            String message
    ) {
        AiServiceDtos.ChatRequest request = new AiServiceDtos.ChatRequest(
                String.valueOf(sessionId),
                String.valueOf(diagnosisId),
                cropName,
                predictedDisease,
                message,
                knowledgeDocuments
        );

        log.info("Calling ai-service /chat sessionId={} diagnosisId={} cropName={} predictedDisease={} knowledgeDocuments={}",
                sessionId,
                diagnosisId,
                cropName,
                predictedDisease,
                knowledgeDocuments.size());

        try {
            return restClient.post()
                    .uri("/api/v1/chat")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(AiServiceDtos.ChatResponse.class);
        } catch (RestClientResponseException exception) {
            log.warn("ai-service /chat failed status={} body={}",
                    exception.getStatusCode(),
                    exception.getResponseBodyAsString());
            throw exception;
        }
    }

    public AiServiceDtos.DocumentNormalizationResponse normalizeDocument(
            String title,
            String rawContent,
            String sourceType,
            String sourcePath,
            String cropName,
            String diseaseName
    ) {
        AiServiceDtos.DocumentNormalizationRequest request = new AiServiceDtos.DocumentNormalizationRequest(
                title == null ? "" : title,
                rawContent == null ? "" : rawContent,
                sourceType == null ? "MANUAL" : sourceType,
                sourcePath == null ? "" : sourcePath,
                cropName == null ? "" : cropName,
                diseaseName == null ? "" : diseaseName
        );

        log.info(
                "Calling ai-service /document-processing/normalize title={} sourceType={} sourcePath={} rawChars={}",
                title,
                sourceType,
                sourcePath,
                rawContent == null ? 0 : rawContent.length()
        );

        try {
            return restClient.post()
                    .uri("/api/v1/document-processing/normalize")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(AiServiceDtos.DocumentNormalizationResponse.class);
        } catch (RestClientResponseException exception) {
            log.warn(
                    "ai-service /document-processing/normalize failed status={} body={}",
                    exception.getStatusCode(),
                    exception.getResponseBodyAsString()
            );
            throw exception;
        }
    }

    private static final class NamedByteArrayResource extends ByteArrayResource {
        private final String filename;

        private NamedByteArrayResource(byte[] byteArray, String filename) {
            super(byteArray);
            this.filename = filename;
        }

        @Override
        public String getFilename() {
            return filename;
        }
    }
}
