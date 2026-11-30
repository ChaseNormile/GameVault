package com.gamevault.vault.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.List;

@MappedSuperclass
public abstract class VaultEntry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, updatable = false)
    private long ownerId;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "game_id")
    private Game game;
    private String customTitle;
    private String platform;
    private String edition;
    private String notes;
    @Column(updatable = false)
    private Instant createdAt;
    private Instant updatedAt;

    protected VaultEntry() {}

    protected VaultEntry(long ownerId, Instant createdAt) {
        this.ownerId = ownerId;
        this.createdAt = createdAt;
    }

    public void describe(Game game, String customTitle, String platform, String edition, String notes, Instant now) {
        this.game = game;
        this.customTitle = game == null ? customTitle.strip() : null;
        this.platform = platform.strip();
        this.edition = edition.strip();
        this.notes = notes == null ? "" : notes.strip();
        this.updatedAt = now;
    }

    protected void touch(Instant now) { this.updatedAt = now; }

    public Long getId() { return id; }
    public Long getExternalId() { return game == null ? null : game.getExternalId(); }
    public String getTitle() { return game == null ? customTitle : game.getTitle(); }
    public String getCoverUrl() { return game == null ? null : game.getCoverUrl(); }
    public List<String> getGenres() { return game == null ? List.of() : game.getGenres(); }
    public String getPlatform() { return platform; }
    public String getEdition() { return edition; }
    public String getNotes() { return notes; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
