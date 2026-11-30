package com.gamevault.account;

import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;

public final class VaultUser extends User {
    private final long id;

    VaultUser(long id, String email, String passwordHash) {
        super(email, passwordHash, AuthorityUtils.createAuthorityList("ROLE_USER"));
        this.id = id;
    }

    public long id() { return id; }
}
