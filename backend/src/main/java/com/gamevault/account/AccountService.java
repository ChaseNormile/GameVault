package com.gamevault.account;

import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountService implements UserDetailsService {
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;

    public AccountService(AccountRepository accounts, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.passwords = passwords;
    }

    static String normalize(String email) { return email.strip().toLowerCase(Locale.ROOT); }

    public void register(String email, String password) {
        if (accounts.register(normalize(email), passwords.encode(password)) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already uses that email.");
        }
    }

    @Override
    public UserDetails loadUserByUsername(String email) {
        return accounts.findByEmail(normalize(email))
                .map(account -> new VaultUser(account.getId(), account.getEmail(), account.passwordHash()))
                .orElseThrow(() -> new UsernameNotFoundException("Account not found"));
    }
}
