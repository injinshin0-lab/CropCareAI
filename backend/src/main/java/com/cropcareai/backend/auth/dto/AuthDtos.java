package com.cropcareai.backend.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {
    public record SignupRequest(
            @Email @NotBlank String email,
            @NotBlank @Size(min = 2, max = 20) String nickname,
            @NotBlank @Size(min = 8, max = 100) String password
    ) {
    }

    public record LoginRequest(
            @Email @NotBlank String email,
            @NotBlank String password
    ) {
    }

    public record AuthUserResponse(
            Long id,
            String email,
            String nickname,
            String role
    ) {
    }

    public record AuthResponse(
            String accessToken,
            AuthUserResponse user
    ) {
    }
}

