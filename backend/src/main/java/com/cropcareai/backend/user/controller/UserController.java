package com.cropcareai.backend.user.controller;

import com.cropcareai.backend.global.api.ApiResponse;
import com.cropcareai.backend.user.dto.UserDtos;
import com.cropcareai.backend.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ApiResponse<UserDtos.UserResponse> me(Authentication authentication) {
        return ApiResponse.success(userService.getMe(authentication.getName()));
    }

    @PatchMapping("/me")
    public ApiResponse<UserDtos.UserResponse> updateMe(Authentication authentication,
                                                      @Valid @RequestBody UserDtos.UpdateMeRequest request) {
        return ApiResponse.success(userService.updateMe(authentication.getName(), request));
    }
}
