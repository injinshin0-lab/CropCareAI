package com.cropcareai.backend.global.security;

import com.cropcareai.backend.auth.model.UserAccount;
import com.cropcareai.backend.auth.service.UserAccountStore;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AppUserDetailsService implements UserDetailsService {

    private final UserAccountStore userAccountStore;

    public AppUserDetailsService(UserAccountStore userAccountStore) {
        this.userAccountStore = userAccountStore;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        UserAccount user;

        if (username.contains("@")) {
            user = userAccountStore.findByEmail(username);
        } else {
            try {
                user = userAccountStore.findById(Long.parseLong(username));
            } catch (NumberFormatException exception) {
                throw new UsernameNotFoundException("User not found.", exception);
            }
        }

        if (user == null) {
            throw new UsernameNotFoundException("User not found.");
        }

        return new User(user.getEmail(), user.getPassword(), List.of(new SimpleGrantedAuthority(user.getRole())));
    }
}
