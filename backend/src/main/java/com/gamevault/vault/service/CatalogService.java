package com.gamevault.vault.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gamevault.igdb.IgdbException;
import com.gamevault.igdb.IgdbSearchService;
import com.gamevault.vault.model.Game;
import com.gamevault.vault.repository.GameRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CatalogService {
    private final GameRepository games;
    private final IgdbSearchService catalog;
    private final ObjectMapper json;

    public CatalogService(GameRepository games, IgdbSearchService catalog, ObjectMapper json) {
        this.games = games;
        this.catalog = catalog;
        this.json = json;
    }

    public Game resolve(Long externalId) {
        if (externalId == null) return null;
        return games.findById(externalId).orElseGet(() -> importGame(externalId));
    }

    private Game importGame(long id) {
        try {
            var game = catalog.detail(id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Catalog game not found."));
            String cover = game.coverUrl();
            if (cover != null && (!cover.startsWith("https://images.igdb.com/") || cover.length() > 512)) {
                cover = null;
            }
            String title = game.name();
            if (title.length() > 255) title = title.substring(0, title.offsetByCodePoints(0,
                    Math.min(255, title.codePointCount(0, title.length()))));
            games.insertIfMissing(id, title, cover, json.writeValueAsString(game.genres()));
            return games.findById(id).orElseThrow();
        } catch (IgdbException unavailable) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, unavailable.getMessage());
        } catch (JsonProcessingException failure) {
            throw new IllegalStateException("Could not serialize catalog genres", failure);
        }
    }
}
