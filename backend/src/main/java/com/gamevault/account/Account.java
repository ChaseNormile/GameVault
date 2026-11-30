package com.gamevault.account;

import jakarta.persistence.*;

@Entity
@Table(name = "accounts")
public class Account {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true)
    private String email;
    @Column(nullable = false)
    private String passwordHash;

    protected Account() {}

    public Long getId() { return id; }
    public String getEmail() { return email; }
    String passwordHash() { return passwordHash; }
}
