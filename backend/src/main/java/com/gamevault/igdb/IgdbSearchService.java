package com.gamevault.igdb;

import com.gamevault.games.GameSearchResult;
import com.github.benmanes.caffeine.cache.*;
import java.time.Duration;
import java.util.Optional;
import java.util.Arrays;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@Service
public class IgdbSearchService {
    private static final Logger LOG = LoggerFactory.getLogger(IgdbSearchService.class);
    private static final String FIELDS = "fields id,name,platforms.name,cover.url,first_release_date,genres.name,summary;";
    private final Cache<String, List<GameSearchResult>> catalog = Caffeine.newBuilder()
            .maximumSize(2_000).expireAfterWrite(Duration.ofMinutes(10)).build();
    private final RestClient http;
    private final TwitchTokenProvider tokens;
    private final String clientId;

    public IgdbSearchService(RestClient http, TwitchTokenProvider tokens,
            @Value("${igdb.client-id}") String clientId) {
        this.http = http;
        this.tokens = tokens;
        this.clientId = clientId;
    }

    public List<GameSearchResult> search(String term) {
        return search(term, 0);
    }

    public List<GameSearchResult> search(String term, int page) {
        // Escape backslashes before quotes so input remains inside one string literal.
        String escaped = term.replace("\\", "\\\\").replace("\"", "\\\"");
        String query = FIELDS + " limit 10; search \"" + escaped + "\";"
                + (page == 0 ? "" : " offset " + (page * 10) + ";");
        List<GameSearchResult> results = catalog.get(query, this::load);
        results.forEach(game -> catalog.asMap().putIfAbsent(detailQuery(game.id()), List.of(game)));
        return results;
    }

    public Optional<GameSearchResult> detail(long id) {
        return catalog.get(detailQuery(id), this::load).stream().findFirst();
    }

    private String detailQuery(long id) {
        return FIELDS + " where id = " + id + "; limit 1;";
    }

    private List<GameSearchResult> load(String query) {
        String token = tokens.getAccessToken();
        try {
            return request(query, token);
        } catch (RestClientResponseException ex) {
            if (ex.getStatusCode() != HttpStatus.UNAUTHORIZED) throw unavailable(ex);
            LOG.atInfo().addKeyValue("upstreamStatus", 401).log("IGDB rejected a cached access token");
            tokens.invalidate(token);
        } catch (RestClientException ex) {
            throw unavailable(ex);
        }
        // A revoked token may fail before its expiry. Refresh and retry only once.
        try {
            return request(query, tokens.getAccessToken());
        } catch (RestClientException ex) {
            throw unavailable(ex);
        }
    }

    private IgdbException unavailable(RestClientException failure) {
        var event = LOG.atWarn().addKeyValue("failureType", failure.getClass().getSimpleName());
        if (failure instanceof RestClientResponseException response) {
            event.addKeyValue("upstreamStatus", response.getStatusCode().value());
        }
        event.log("IGDB request failed");
        return new IgdbException();
    }

    private List<GameSearchResult> request(String query, String token) {
        IgdbGame[] games = http.post().uri("https://api.igdb.com/v4/games")
                .header("Client-ID", clientId)
                .headers(headers -> headers.setBearerAuth(token))
                .contentType(MediaType.TEXT_PLAIN).accept(MediaType.APPLICATION_JSON)
                .body(query).retrieve().body(IgdbGame[].class);
        if (games == null || Arrays.stream(games).anyMatch(game -> game == null || game.name() == null || game.id() <= 0)) {
            throw new IgdbException();
        }
        return Arrays.stream(games).map(IgdbGame::toResult).toList();
    }
}
