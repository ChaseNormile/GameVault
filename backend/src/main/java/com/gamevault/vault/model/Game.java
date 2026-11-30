package com.gamevault.vault.model;

import jakarta.persistence.*;
import java.util.List;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Immutable
@Table(name = "games")
public class Game {
    @Id private Long externalId;
    private String title;
    private String coverUrl;
    @JdbcTypeCode(SqlTypes.JSON) private List<String> genres;

    public Long getExternalId() { return externalId; }
    public String getTitle() { return title; }
    public String getCoverUrl() { return coverUrl; }
    public List<String> getGenres() { return genres; }
}
