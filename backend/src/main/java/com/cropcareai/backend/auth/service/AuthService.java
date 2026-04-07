package com.cropcareai.backend.auth.service;

import com.cropcareai.backend.auth.dto.AuthDtos;
import com.cropcareai.backend.auth.model.UserAccount;
import com.cropcareai.backend.global.exception.AppException;
import com.cropcareai.backend.global.security.JwtTokenProvider;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserAccountStore userAccountStore;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(UserAccountStore userAccountStore,
                       AuthenticationManager authenticationManager,
                       JwtTokenProvider jwtTokenProvider) {
        this.userAccountStore = userAccountStore;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    public AuthDtos.AuthResponse signup(AuthDtos.SignupRequest request) {
        String email = normalizeEmail(request.email());

        if (userAccountStore.findByEmail(email) != null) {
            throw new AppException("EMAIL_ALREADY_EXISTS", "이미 사용 중인 이메일입니다.", HttpStatus.CONFLICT);
        }

        UserAccount user = userAccountStore.save(email, request.password(), request.nickname(), "ROLE_USER");
        return new AuthDtos.AuthResponse(jwtTokenProvider.generateToken(user), toAuthUser(user));
    }

    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        String email = normalizeEmail(request.email());

        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.password()));
        UserAccount user = userAccountStore.findByEmail(email);

        if (user == null) {
            throw new AppException("USER_NOT_FOUND", "사용자 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }

        return new AuthDtos.AuthResponse(jwtTokenProvider.generateToken(user), toAuthUser(user));
    }

    public AuthDtos.AuthUserResponse getMe(String email) {
        UserAccount user = userAccountStore.findByEmail(email);
        if (user == null) {
            throw new AppException("USER_NOT_FOUND", "사용자 정보를 찾을 수 없습니다.", HttpStatus.NOT_FOUND);
        }
        return toAuthUser(user);
    }

    public AuthDtos.AuthUserResponse toAuthUser(UserAccount user) {
        return new AuthDtos.AuthUserResponse(user.getId(), user.getEmail(), user.getNickname(), user.getRole());
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }
}
