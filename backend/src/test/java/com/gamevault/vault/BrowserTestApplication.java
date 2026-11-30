package com.gamevault.vault;

import com.gamevault.GameVaultApplication;
import com.gamevault.games.GameSearchResult;
import com.gamevault.igdb.IgdbSearchService;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.jdbc.JdbcConnectionDetails;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.web.client.RestClient;

/** Test-only launcher used by Playwright. Runs real HTTP, security and PostgreSQL. */
public class BrowserTestApplication {
    public static void main(String[] args) {
        SpringApplication.from(GameVaultApplication::main).with(Fixtures.class).run(args);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class Fixtures {
        private static final GameSearchResult EXAMPLE = new GameSearchResult(1701L, "Test Quest",
                List.of("PC", "Nintendo Switch"), null, 1704067200L, List.of("Adventure"),
                "A controlled game fixture for browser tests.");

        @Bean(destroyMethod = "close")
        EmbeddedPostgres postgres() throws IOException { return EmbeddedPostgres.start(); }

        @Bean
        JdbcConnectionDetails database(EmbeddedPostgres postgres) {
            return new JdbcConnectionDetails() {
                @Override public String getUsername() { return "postgres"; }
                @Override public String getPassword() { return ""; }
                @Override public String getJdbcUrl() { return postgres.getJdbcUrl("postgres", "postgres"); }
            };
        }

        @Bean @Primary
        IgdbSearchService catalogFixture() {
            return new IgdbSearchService(RestClient.create(), null, "") {
                @Override public List<GameSearchResult> search(String term, int page) {
                    return page == 0 && EXAMPLE.name().toLowerCase(Locale.ROOT).contains(term.toLowerCase(Locale.ROOT))
                            ? List.of(EXAMPLE) : List.of();
                }

                @Override public Optional<GameSearchResult> detail(long id) {
                    return id == EXAMPLE.id() ? Optional.of(EXAMPLE) : Optional.empty();
                }
            };
        }
    }
}
