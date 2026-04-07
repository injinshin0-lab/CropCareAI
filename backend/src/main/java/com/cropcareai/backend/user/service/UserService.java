package com.cropcareai.backend.user.service;

import com.cropcareai.backend.auth.model.UserAccount;
import com.cropcareai.backend.auth.service.UserAccountStore;
import com.cropcareai.backend.global.exception.AppException;
import com.cropcareai.backend.user.dto.UserDtos;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class UserService {

    private final UserAccountStore userAccountStore;

    public UserService(UserAccountStore userAccountStore) {
        this.userAccountStore = userAccountStore;
    }

    public UserDtos.UserResponse getMe(String email) {
        return toResponse(findByEmail(email));
    }

    public UserDtos.UserResponse updateMe(String email, UserDtos.UpdateMeRequest request) {
        UserAccount user = findByEmail(email);
        user.setNickname(request.nickname());
        user.setUpdatedAt(LocalDateTime.now());
        user = userAccountStore.update(user);
        return toResponse(user);
    }

    private UserAccount findByEmail(String email) {
        UserAccount user = userAccountStore.findByEmail(email);
        if (user == null) {
            throw new AppException("USER_NOT_FOUND", "사용자 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        return user;
    }

    private UserDtos.UserResponse toResponse(UserAccount user) {
        return new UserDtos.UserResponse(user.getId(), user.getEmail(), user.getNickname(), user.getRole());
    }
}
