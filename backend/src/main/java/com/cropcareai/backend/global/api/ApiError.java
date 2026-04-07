package com.cropcareai.backend.global.api;

public record ApiError(
        String code,
        String message
) {
}

