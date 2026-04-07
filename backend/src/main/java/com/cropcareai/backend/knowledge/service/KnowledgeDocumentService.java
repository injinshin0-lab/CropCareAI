package com.cropcareai.backend.knowledge.service;

import com.cropcareai.backend.ai.client.AiServiceClient;
import com.cropcareai.backend.ai.dto.AiServiceDtos;
import com.cropcareai.backend.global.config.AppProperties;
import com.cropcareai.backend.global.exception.AppException;
import com.cropcareai.backend.knowledge.dto.KnowledgeDocumentDtos;
import com.cropcareai.backend.knowledge.mapper.KnowledgeDocumentMapper;
import com.cropcareai.backend.knowledge.model.KnowledgeDocument;
import jakarta.annotation.PostConstruct;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class KnowledgeDocumentService {
    private static final Pattern MULTI_SPACE = Pattern.compile("\\s+");
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NORMAL).build();

    private final KnowledgeDocumentMapper knowledgeDocumentMapper;
    private final AppProperties properties;
    private final AiServiceClient aiServiceClient;

    public KnowledgeDocumentService(
            KnowledgeDocumentMapper knowledgeDocumentMapper,
            AppProperties properties,
            AiServiceClient aiServiceClient
    ) {
        this.knowledgeDocumentMapper = knowledgeDocumentMapper;
        this.properties = properties;
        this.aiServiceClient = aiServiceClient;
    }

    @PostConstruct
    void seed() {
        if (knowledgeDocumentMapper.findAll().isEmpty()) {
            create(new KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest(
                    "토마토",
                    "잎마름병",
                    "토마토 잎마름병 안내",
                    "초기 구조 확인을 위한 예시 지식 문서입니다.",
                    "MANUAL",
                    "seed/manual",
                    "토마토 잎마름병에 대한 기본 참고 문서"
            ));
        }
    }

    public List<KnowledgeDocumentDtos.KnowledgeDocumentResponse> findAll() {
        return knowledgeDocumentMapper.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    public KnowledgeDocumentDtos.KnowledgeDocumentResponse findById(Long id) {
        return toResponse(getDocument(id));
    }

    public KnowledgeDocumentDtos.KnowledgeDocumentResponse create(KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest request) {
        LocalDateTime now = LocalDateTime.now();
        KnowledgeDocument document = KnowledgeDocument.builder()
                .cropName(request.cropName())
                .diseaseName(request.diseaseName())
                .title(request.title())
                .content(request.content())
                .sourceType(request.sourceType())
                .sourcePath(request.sourcePath())
                .contentSummary(request.contentSummary())
                .createdAt(now)
                .updatedAt(now)
                .build();
        knowledgeDocumentMapper.insert(document);
        return toResponse(document);
    }

    public KnowledgeDocumentDtos.KnowledgeImportPreviewResponse previewImport(KnowledgeDocumentDtos.KnowledgeImportPreviewRequest request) {
        NormalizedDocument normalizedDocument = normalizeImportedDocument(request);

        KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest suggestedDocument =
                new KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest(
                        normalizedDocument.cropName(),
                        normalizedDocument.diseaseName(),
                        normalizedDocument.title(),
                        normalizedDocument.content(),
                        request.sourceType().trim(),
                        request.sourcePath().trim(),
                        normalizedDocument.summary()
                );

        return new KnowledgeDocumentDtos.KnowledgeImportPreviewResponse(
                suggestedDocument,
                findDuplicateCandidates(suggestedDocument),
                buildWarnings(suggestedDocument, normalizedDocument.warnings())
        );
    }

    public KnowledgeDocumentDtos.KnowledgeImportPreviewResponse previewImportFromUrl(KnowledgeDocumentDtos.UrlImportPreviewRequest request) {
        try {
            HttpRequest httpRequest = HttpRequest.newBuilder(URI.create(request.url().trim()))
                    .header("User-Agent", "CropCareAI Knowledge Importer")
                    .GET()
                    .build();
            HttpResponse<String> response = HTTP_CLIENT.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                throw new AppException("KNOWLEDGE_IMPORT_URL_FAILED", "URL 문서를 불러오지 못했습니다.", HttpStatus.BAD_REQUEST);
            }

            Document document = Jsoup.parse(response.body(), request.url());
            document.select("script, style, noscript").remove();
            String title = defaultIfBlank(request.title(), document.title().isBlank() ? "외부 문서" : document.title());
            String bodyText = normalizeImportedContent(document.body().text());

            return previewImport(new KnowledgeDocumentDtos.KnowledgeImportPreviewRequest(
                    title,
                    bodyText,
                    "WEB",
                    request.url().trim(),
                    request.cropName(),
                    request.diseaseName()
            ));
        } catch (IllegalArgumentException exception) {
            throw new AppException("KNOWLEDGE_IMPORT_URL_INVALID", "올바른 URL 형식이 아닙니다.", HttpStatus.BAD_REQUEST);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new AppException("KNOWLEDGE_IMPORT_URL_FAILED", "URL 문서를 읽는 중 문제가 발생했습니다.", HttpStatus.BAD_REQUEST);
        } catch (IOException exception) {
            throw new AppException("KNOWLEDGE_IMPORT_URL_FAILED", "URL 문서를 읽는 중 문제가 발생했습니다.", HttpStatus.BAD_REQUEST);
        }
    }

    public KnowledgeDocumentDtos.KnowledgeImportPreviewResponse previewImportFromPdf(
            MultipartFile file,
            String title,
            String cropName,
            String diseaseName
    ) {
        if (file == null || file.isEmpty()) {
            throw new AppException("KNOWLEDGE_IMPORT_PDF_REQUIRED", "PDF 파일을 선택해 주세요.", HttpStatus.BAD_REQUEST);
        }

        String originalFilename = file.getOriginalFilename() == null ? "uploaded-document.pdf" : file.getOriginalFilename();
        if (!originalFilename.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new AppException("KNOWLEDGE_IMPORT_PDF_INVALID", "PDF 파일만 업로드할 수 있습니다.", HttpStatus.BAD_REQUEST);
        }

        try (PDDocument document = Loader.loadPDF(file.getBytes())) {
            String extractedText = new PDFTextStripper().getText(document);
            String normalizedExtractedText = normalizeImportedContent(extractedText);
            if (normalizedExtractedText.isBlank()) {
                normalizedExtractedText = normalizeImportedContent(runOcrOnPdf(document));
            }
            if (normalizedExtractedText.isBlank()) {
                throw new AppException(
                        "KNOWLEDGE_IMPORT_PDF_EMPTY",
                        "PDF에서 읽을 수 있는 텍스트를 찾지 못했습니다. 스캔본 또는 이미지형 PDF라면 OCR 품질을 확인해 주세요.",
                        HttpStatus.BAD_REQUEST
                );
            }
            return previewImport(new KnowledgeDocumentDtos.KnowledgeImportPreviewRequest(
                    defaultIfBlank(title, originalFilename.replaceFirst("(?i)\\.pdf$", "")),
                    normalizedExtractedText,
                    "PDF",
                    originalFilename,
                    cropName,
                    diseaseName
            ));
        } catch (IOException exception) {
            throw new AppException("KNOWLEDGE_IMPORT_PDF_FAILED", "PDF에서 텍스트를 추출하지 못했습니다.", HttpStatus.BAD_REQUEST);
        }
    }

    private String runOcrOnPdf(PDDocument document) {
        if (!properties.ocr().enabled()) {
            throw new AppException(
                    "KNOWLEDGE_IMPORT_OCR_DISABLED",
                    "이 PDF는 텍스트 레이어가 없어 OCR이 필요합니다. APP_OCR_ENABLED 설정을 확인해 주세요.",
                    HttpStatus.BAD_REQUEST
            );
        }

        PDFRenderer renderer = new PDFRenderer(document);
        List<String> pageTexts = new ArrayList<>();

        for (int pageIndex = 0; pageIndex < document.getNumberOfPages(); pageIndex++) {
            try {
                BufferedImage pageImage = renderer.renderImageWithDPI(pageIndex, properties.ocr().renderDpi(), ImageType.RGB);
                pageTexts.add(runTesseract(pageImage));
            } catch (IOException exception) {
                throw new AppException(
                        "KNOWLEDGE_IMPORT_OCR_FAILED",
                        "PDF 페이지를 OCR용 이미지로 변환하지 못했습니다.",
                        HttpStatus.BAD_REQUEST
                );
            }
        }

        return String.join("\n\n", pageTexts);
    }

    private String runTesseract(BufferedImage image) {
        Path tempImagePath = null;
        try {
            tempImagePath = Files.createTempFile("cropcare-ocr-", ".png");
            ImageIO.write(image, "png", tempImagePath.toFile());

            ProcessBuilder processBuilder = new ProcessBuilder(
                    resolveExecutablePath(properties.ocr().command()),
                    tempImagePath.toAbsolutePath().toString(),
                    "stdout",
                    "-l",
                    properties.ocr().language()
            );
            if (properties.ocr().tessdataDir() != null && !properties.ocr().tessdataDir().isBlank()) {
                processBuilder.command().add("--tessdata-dir");
                processBuilder.command().add(resolveConfiguredPath(properties.ocr().tessdataDir()).toString());
            }
            processBuilder.command().add("--dpi");
            processBuilder.command().add(String.valueOf(properties.ocr().renderDpi()));
            processBuilder.redirectErrorStream(true);
            Process process = processBuilder.start();
            String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            int exitCode = process.waitFor();
            if (exitCode != 0) {
                throw new AppException(
                        "KNOWLEDGE_IMPORT_OCR_FAILED",
                        "OCR 실행에 실패했습니다. Tesseract 설치와 언어 데이터 구성을 확인해 주세요.",
                        HttpStatus.BAD_REQUEST
                );
            }
            return output;
        } catch (IOException exception) {
            throw new AppException(
                    "KNOWLEDGE_IMPORT_OCR_MISSING",
                    "OCR 실행 파일을 찾지 못했습니다. Tesseract 설치 경로와 APP_OCR_COMMAND 설정을 확인해 주세요.",
                    HttpStatus.BAD_REQUEST
            );
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new AppException(
                    "KNOWLEDGE_IMPORT_OCR_INTERRUPTED",
                    "OCR 실행이 중단되었습니다.",
                    HttpStatus.BAD_REQUEST
            );
        } finally {
            if (tempImagePath != null) {
                try {
                    Files.deleteIfExists(tempImagePath);
                } catch (IOException ignored) {
                }
            }
        }
    }

    private String resolveExecutablePath(String configuredCommand) {
        Path resolved = resolveConfiguredPath(configuredCommand);
        return resolved.toString();
    }

    private Path resolveConfiguredPath(String configuredPath) {
        Path candidate = Path.of(configuredPath);
        if (candidate.isAbsolute()) {
            return candidate.normalize();
        }

        Path fromWorkingDirectory = candidate.toAbsolutePath().normalize();
        if (Files.exists(fromWorkingDirectory)) {
            return fromWorkingDirectory;
        }

        Path fromParentDirectory = Path.of("").toAbsolutePath().normalize().getParent();
        if (fromParentDirectory != null) {
            Path parentCandidate = fromParentDirectory.resolve(configuredPath).normalize();
            if (Files.exists(parentCandidate)) {
                return parentCandidate;
            }
        }

        return fromWorkingDirectory;
    }

    public KnowledgeDocumentDtos.KnowledgeDocumentResponse update(Long id, KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest request) {
        KnowledgeDocument document = getDocument(id);
        document.setCropName(request.cropName());
        document.setDiseaseName(request.diseaseName());
        document.setTitle(request.title());
        document.setContent(request.content());
        document.setSourceType(request.sourceType());
        document.setSourcePath(request.sourcePath());
        document.setContentSummary(request.contentSummary());
        document.setUpdatedAt(LocalDateTime.now());
        knowledgeDocumentMapper.update(document);
        return toResponse(document);
    }

    public void delete(Long id) {
        if (knowledgeDocumentMapper.deleteById(id) == 0) {
            throw new AppException("KNOWLEDGE_DOC_NOT_FOUND", "지식 문서를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
    }

    private KnowledgeDocument getDocument(Long id) {
        KnowledgeDocument document = knowledgeDocumentMapper.findById(id);
        if (document == null) {
            throw new AppException("KNOWLEDGE_DOC_NOT_FOUND", "지식 문서를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        return document;
    }

    private List<KnowledgeDocumentDtos.DuplicateKnowledgeDocumentResponse> findDuplicateCandidates(
            KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest suggestedDocument
    ) {
        String targetTitle = normalizeTextBlock(suggestedDocument.title()).toLowerCase(Locale.ROOT);
        String targetSourcePath = normalizeTextBlock(suggestedDocument.sourcePath()).toLowerCase(Locale.ROOT);
        String targetContent = normalizeTextBlock(suggestedDocument.content()).toLowerCase(Locale.ROOT);

        return knowledgeDocumentMapper.findAll().stream()
                .map(existing -> {
                    String existingTitle = normalizeTextBlock(existing.getTitle()).toLowerCase(Locale.ROOT);
                    String existingSourcePath = normalizeTextBlock(existing.getSourcePath()).toLowerCase(Locale.ROOT);
                    String existingContent = normalizeTextBlock(existing.getContent()).toLowerCase(Locale.ROOT);

                    String duplicateReason = null;
                    double similarityScore = 0.0;

                    if (!targetSourcePath.isBlank() && targetSourcePath.equals(existingSourcePath)) {
                        duplicateReason = "동일한 출처 경로";
                        similarityScore = 1.0;
                    } else if (!targetTitle.isBlank() && targetTitle.equals(existingTitle)) {
                        duplicateReason = "동일한 문서 제목";
                        similarityScore = 0.95;
                    } else {
                        double titleSimilarity = similarityRatio(targetTitle, existingTitle);
                        double contentSimilarity = similarityRatio(targetContent, existingContent);
                        similarityScore = Math.max(titleSimilarity, contentSimilarity);

                        if (titleSimilarity >= 0.82 && contentSimilarity >= 0.65) {
                            duplicateReason = "제목과 본문이 유사한 문서";
                        } else if (titleSimilarity >= 0.88) {
                            duplicateReason = "제목이 매우 유사한 문서";
                        } else if (contentSimilarity >= 0.72) {
                            duplicateReason = "본문이 유사한 문서";
                        }
                    }

                    if (duplicateReason == null) {
                        return null;
                    }

                    return new KnowledgeDocumentDtos.DuplicateKnowledgeDocumentResponse(
                            existing.getId(),
                            localizeTitle(existing.getTitle()),
                            existing.getCropName(),
                            existing.getDiseaseName(),
                            existing.getSourcePath(),
                            duplicateReason,
                            Math.round(similarityScore * 100.0) / 100.0
                    );
                })
                .filter(candidate -> candidate != null)
                .sorted((left, right) -> Double.compare(right.similarityScore(), left.similarityScore()))
                .limit(5)
                .toList();
    }

    private List<String> buildWarnings(KnowledgeDocumentDtos.UpsertKnowledgeDocumentRequest suggestedDocument, List<String> inheritedWarnings) {
        List<String> warnings = new ArrayList<>(inheritedWarnings);

        if ("미분류 작물".equals(suggestedDocument.cropName())) {
            warnings.add("작물명을 자동으로 분류하지 못했습니다. 오른쪽 폼에서 직접 확인해 주세요.");
        }
        if ("미분류 질병".equals(suggestedDocument.diseaseName())) {
            warnings.add("질병명을 자동으로 분류하지 못했습니다. 오른쪽 폼에서 직접 확인해 주세요.");
        }
        if (suggestedDocument.content().length() < 120) {
            warnings.add("본문 길이가 짧아 상담 참고 문서로는 정보가 부족할 수 있습니다.");
        }
        if (suggestedDocument.contentSummary() == null || suggestedDocument.contentSummary().isBlank()) {
            warnings.add("문서 요약이 비어 있습니다. 검수 품질을 위해 짧은 요약도 함께 확인해 주세요.");
        }

        return warnings;
    }

    private NormalizedDocument normalizeImportedDocument(KnowledgeDocumentDtos.KnowledgeImportPreviewRequest request) {
        String normalizedContent = normalizeImportedContent(request.rawContent());
        String suggestedTitle = request.title().trim();
        String suggestedCropName = defaultIfBlank(request.cropName(), inferCropName(request.title(), normalizedContent));
        String suggestedDiseaseName = defaultIfBlank(request.diseaseName(), inferDiseaseName(request.title(), normalizedContent));
        String suggestedSummary = summarize(normalizedContent);
        List<String> warnings = new ArrayList<>();

        try {
            AiServiceDtos.DocumentNormalizationResponse response = aiServiceClient.normalizeDocument(
                    request.title().trim(),
                    request.rawContent(),
                    request.sourceType().trim(),
                    request.sourcePath().trim(),
                    request.cropName(),
                    request.diseaseName()
            );

            if (response != null && response.cleanedContent() != null && !response.cleanedContent().isBlank()) {
                normalizedContent = normalizeImportedContent(response.cleanedContent());
                suggestedTitle = defaultIfBlank(response.title(), suggestedTitle);
                suggestedCropName = defaultIfBlank(response.cropName(), suggestedCropName);
                suggestedDiseaseName = defaultIfBlank(response.diseaseName(), suggestedDiseaseName);
                suggestedSummary = defaultIfBlank(response.contentSummary(), suggestedSummary);
                if (response.warnings() != null) {
                    warnings.addAll(response.warnings().stream().filter(warning -> warning != null && !warning.isBlank()).toList());
                }
                warnings.add("OpenAI 기반 문서 정리 결과를 반영했습니다.");
            }
        } catch (Exception exception) {
            warnings.add("OpenAI 문서 정리가 실패해 규칙 기반 정리 결과를 사용했습니다.");
        }

        return new NormalizedDocument(
                suggestedTitle,
                normalizedContent,
                suggestedSummary,
                suggestedCropName,
                suggestedDiseaseName,
                warnings
        );
    }

    private record NormalizedDocument(
            String title,
            String content,
            String summary,
            String cropName,
            String diseaseName,
            List<String> warnings
    ) {
    }

    private KnowledgeDocumentDtos.KnowledgeDocumentResponse toResponse(KnowledgeDocument document) {
        return new KnowledgeDocumentDtos.KnowledgeDocumentResponse(
                document.getId(),
                document.getCropName(),
                document.getDiseaseName(),
                localizeTitle(document.getTitle()),
                localizeContent(document.getContent()),
                document.getSourceType(),
                document.getSourcePath(),
                localizeContentSummary(document.getContentSummary()),
                document.getCreatedAt(),
                document.getUpdatedAt()
        );
    }

    private String localizeTitle(String title) {
        if (title == null) {
            return "";
        }

        return switch (title) {
            case "Tomato Leaf Blight Guide" -> "토마토 잎마름병 안내";
            case "Tomato Early Blight Guide" -> "토마토 겹무늬병 안내";
            case "Tomato Septoria Leaf Spot Guide" -> "토마토 점무늬병 안내";
            case "Humidity Management Notes" -> "습도 관리 메모";
            default -> title;
        };
    }

    private String localizeContentSummary(String contentSummary) {
        if (contentSummary == null) {
            return null;
        }

        return switch (contentSummary) {
            case "Foundational knowledge for tomato leaf blight" -> "토마토 잎마름병에 대한 기본 참고 문서";
            case "Early blight often shows concentric brown lesions." -> "겹무늬병은 갈색 동심원 무늬 반점이 나타나는 경우가 많습니다.";
            case "Septoria leaf spot causes many small round spots." -> "점무늬병은 작은 둥근 반점이 많이 생기는 경향이 있습니다.";
            default -> contentSummary;
        };
    }

    private String localizeContent(String content) {
        if (content == null) {
            return "";
        }

        return switch (content) {
            case "Mock knowledge content for early scaffold." -> """
                    토마토 잎마름병은 습도가 높고 잎 표면에 수분이 오래 머무는 환경에서 발생 위험이 커집니다.
                    병든 잎을 가능한 한 빨리 제거하고, 통풍이 되도록 하엽과 지제부를 정리하는 것이 좋습니다.
                    관수는 아침 시간대로 맞추어 잎이 오래 젖어 있지 않게 관리하는 편이 좋습니다.
                    """;
            case "Early blight causes concentric brown lesions and spreads from lower leaves." -> """
                    겹무늬병은 아래쪽 잎에서 시작해 갈색의 동심원 무늬 반점이 나타나는 경우가 많습니다.
                    병든 잎과 주변 잔재물을 정리하고, 과습을 줄이며 통풍을 확보하는 것이 중요합니다.
                    초기 증상이 보이면 등록된 방제제를 검토하고 증상 확산 속도도 함께 관찰하는 것이 좋습니다.
                    """;
            case "Septoria leaf spot causes many small round spots and often needs sanitation and humidity control." -> """
                    점무늬병은 작은 둥근 반점이 다수 생기는 형태로 진행되는 경우가 많습니다.
                    병든 잎과 주변 잔재물을 빠르게 제거하고, 잎이 오래 젖지 않도록 습도와 통풍을 관리하는 것이 중요합니다.
                    발병 초기부터 방제를 시작하고, 하엽부터 증상 범위를 확인하는 것이 좋습니다.
                    """;
            default -> content;
        };
    }

    private String inferCropName(String title, String content) {
        String haystack = (title + "\n" + content).toLowerCase(Locale.ROOT);
        if (haystack.contains("tomato") || haystack.contains("토마토")) {
            return "토마토";
        }
        if (haystack.contains("pepper") || haystack.contains("고추")) {
            return "고추";
        }
        if (haystack.contains("strawberry") || haystack.contains("딸기")) {
            return "딸기";
        }
        if (haystack.contains("apple") || haystack.contains("사과")) {
            return "사과";
        }
        return "미분류 작물";
    }

    private String inferDiseaseName(String title, String content) {
        String haystack = (title + "\n" + content).toLowerCase(Locale.ROOT);
        if (haystack.contains("early blight") || haystack.contains("겹무늬병")) {
            return "겹무늬병";
        }
        if (haystack.contains("leaf blight") || haystack.contains("잎마름병")) {
            return "잎마름병";
        }
        if (haystack.contains("septoria leaf spot") || haystack.contains("점무늬병")) {
            return "점무늬병";
        }
        if (haystack.contains("powdery mildew") || haystack.contains("흰가루병")) {
            return "흰가루병";
        }
        if (haystack.contains("bacterial spot") || haystack.contains("세균성 점무늬병")) {
            return "세균성 점무늬병";
        }
        if (haystack.contains("yellow leaf curl virus") || haystack.contains("황화잎말림바이러스병")) {
            return "황화잎말림바이러스병";
        }
        return "미분류 질병";
    }

    private String summarize(String content) {
        String normalized = normalizeImportedContent(content);
        if (normalized.isBlank()) {
            return "";
        }

        String singleLine = normalized.replace("\n", " ");
        String[] sentences = singleLine.split("(?<=[.!?다요])\\s+");
        StringBuilder summary = new StringBuilder();

        for (String sentence : sentences) {
            String trimmedSentence = sentence.trim();
            if (trimmedSentence.isBlank()) {
                continue;
            }

            if (summary.length() > 0) {
                summary.append(' ');
            }
            summary.append(trimmedSentence);

            if (summary.length() >= 180 || summary.toString().split("\\s+").length >= 40) {
                break;
            }
        }

        String result = summary.toString().trim();
        if (result.isBlank()) {
            result = singleLine.length() <= 220 ? singleLine : singleLine.substring(0, 220).trim() + "...";
        }

        if (result.length() > 220) {
            return result.substring(0, 220).trim() + "...";
        }
        return result;
    }

    private String defaultIfBlank(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private String normalizeImportedContent(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }

        String normalizedNewlines = value
                .replace("\r\n", "\n")
                .replace('\r', '\n');

        List<String> paragraphs = new ArrayList<>();
        StringBuilder currentParagraph = new StringBuilder();

        for (String rawLine : normalizedNewlines.split("\n")) {
            String cleanedLine = normalizeTextBlock(rawLine);
            if (cleanedLine.isBlank()) {
                flushParagraph(paragraphs, currentParagraph);
                continue;
            }

            if (currentParagraph.length() > 0) {
                currentParagraph.append(' ');
            }
            currentParagraph.append(cleanedLine);
        }

        flushParagraph(paragraphs, currentParagraph);
        return String.join("\n\n", paragraphs).trim();
    }

    private void flushParagraph(List<String> paragraphs, StringBuilder currentParagraph) {
        if (currentParagraph.length() == 0) {
            return;
        }

        paragraphs.add(currentParagraph.toString().trim());
        currentParagraph.setLength(0);
    }

    private String normalizeTextBlock(String value) {
        return MULTI_SPACE.matcher(value == null ? "" : value.trim()).replaceAll(" ").trim();
    }

    private double similarityRatio(String left, String right) {
        if (left.isBlank() || right.isBlank()) {
            return 0.0;
        }

        int maxLength = Math.max(left.length(), right.length());
        int distance = levenshteinDistance(left, right);
        return 1.0 - ((double) distance / maxLength);
    }

    private int levenshteinDistance(String left, String right) {
        int[] costs = new int[right.length() + 1];
        for (int j = 0; j <= right.length(); j++) {
            costs[j] = j;
        }
        for (int i = 1; i <= left.length(); i++) {
            costs[0] = i;
            int northwest = i - 1;
            for (int j = 1; j <= right.length(); j++) {
                int north = costs[j];
                int candidate = left.charAt(i - 1) == right.charAt(j - 1)
                        ? northwest
                        : Math.min(Math.min(costs[j - 1], north), northwest) + 1;
                northwest = north;
                costs[j] = candidate;
            }
        }
        return costs[right.length()];
    }
}
