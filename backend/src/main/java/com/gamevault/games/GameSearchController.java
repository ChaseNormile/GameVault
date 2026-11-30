package com.gamevault.games;

import com.gamevault.igdb.IgdbSearchService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class GameSearchController {
    private final IgdbSearchService searchService;

    public GameSearchController(IgdbSearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping("/api/games/search")
    public List<GameSearchResult> search(@RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page) {
        String term = q.strip();
        if (term.isEmpty() || term.length() > 200 || term.codePoints().anyMatch(Character::isISOControl)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "q must contain 1–200 characters and no control characters.");
        }
        if (page < 0 || page > 99) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "page must be between 0 and 99.");
        }
        return searchService.search(term, page);
    }

    @GetMapping("/api/games/{id}")
    public GameSearchResult detail(@PathVariable long id) {
        if (id <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid game ID.");
        return searchService.detail(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Game not found."));
    }
}
