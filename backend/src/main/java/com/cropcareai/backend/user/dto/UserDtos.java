package com.cropcareai.backend.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UserDtos {
    public record UpdateMeRequest(
            @NotBlank @Size(min = 2, max = 20) String nickname
    ) {
    }

    public record UserResponse(
            Long id,
            String email,
            String nickname,
            String role
    ) {
    }
}

