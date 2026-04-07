package com.cropcareai.backend.global.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String apiPrefix,
        Security security,
        AiService aiService,
        Cors cors,
        Storage storage,
        Ocr ocr,
        Seed seed
) {
    public record Security(String jwtSecret, long jwtExpirationMs) {
    }

    public record AiService(String baseUrl) {
    }

    public record Cors(String allowedOrigins) {
    }

    public record Storage(String uploadDir) {
    }

    public record Ocr(boolean enabled, String command, String language, int renderDpi, String tessdataDir) {
    }

    public record Seed(Account user, Account admin) {
        public record Account(boolean enabled, String email, String password, String nickname) {
        }
    }
}
