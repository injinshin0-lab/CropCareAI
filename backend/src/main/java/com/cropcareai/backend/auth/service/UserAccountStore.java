package com.cropcareai.backend.auth.service;

import com.cropcareai.backend.auth.model.UserAccount;
import com.cropcareai.backend.auth.mapper.UserMapper;
import com.cropcareai.backend.global.config.AppProperties;
import jakarta.annotation.PostConstruct;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;

@Component
public class UserAccountStore {

    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    public UserAccountStore(UserMapper userMapper, PasswordEncoder passwordEncoder, AppProperties properties) {
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @PostConstruct
    void seed() {
        seedAccount(properties.seed().user(), "ROLE_USER");
        seedAccount(properties.seed().admin(), "ROLE_ADMIN");
    }

    public UserAccount save(String email, String rawPassword, String nickname, String role) {
        LocalDateTime now = LocalDateTime.now();
        UserAccount user = UserAccount.builder()
                .email(normalizeEmail(email))
                .password(passwordEncoder.encode(rawPassword))
                .nickname(normalizeNickname(nickname))
                .role(role)
                .createdAt(now)
                .updatedAt(now)
                .build();
        userMapper.insert(user);
        return user;
    }

    public UserAccount findByEmail(String email) {
        return userMapper.findByEmail(normalizeEmail(email));
    }

    public UserAccount findById(Long id) {
        return userMapper.findById(id);
    }

    public UserAccount update(UserAccount user) {
        user.setEmail(normalizeEmail(user.getEmail()));
        user.setNickname(normalizeNickname(user.getNickname()));
        userMapper.update(user);
        return userMapper.findById(user.getId());
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase();
    }

    private String normalizeNickname(String nickname) {
        return nickname == null ? null : nickname.trim();
    }

    private void seedAccount(AppProperties.Seed.Account account, String role) {
        if (account == null || !account.enabled()) {
            return;
        }

        if (!StringUtils.hasText(account.email()) || !StringUtils.hasText(account.password())) {
            return;
        }

        String email = normalizeEmail(account.email());
        if (userMapper.countByEmail(email) > 0) {
            return;
        }

        String fallbackNickname = "ROLE_ADMIN".equals(role) ? "관리자" : "일반 사용자";
        save(email, account.password(), normalizeNickname(
                StringUtils.hasText(account.nickname()) ? account.nickname() : fallbackNickname
        ), role);
    }
}
