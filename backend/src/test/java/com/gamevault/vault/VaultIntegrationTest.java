package com.gamevault.vault;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gamevault.games.GameSearchResult;
import com.gamevault.igdb.IgdbSearchService;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class VaultIntegrationTest {
    private static EmbeddedPostgres postgres;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) throws IOException {
        postgres = EmbeddedPostgres.start();
        registry.add("spring.datasource.url", () -> postgres.getJdbcUrl("postgres", "postgres"));
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("spring.datasource.password", () -> "");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
    }

    @AfterAll
    static void stopDatabase() throws IOException {
        if (postgres != null) postgres.close();
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @MockitoBean IgdbSearchService catalog;

    @Test
    void registrationLoginLogoutAndCsrf() throws Exception {
        mvc.perform(get("/api/collection")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content(credentials("blocked@example.com", "long enough password"))).andExpect(status().isForbidden());
        var session = register("Owner@Example.com");
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("owner@example.com"));
        var dbHash = jdbc.queryForObject("select password_hash from accounts where email = ?", String.class, "owner@example.com");
        assertNotNull(dbHash);
        assertNotEquals("long enough password", dbHash);
        mvc.perform(protect(post("/api/auth/register"), new MockHttpSession())
                .content(credentials("owner@example.com", "long enough password"))).andExpect(status().isConflict());
        mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isForbidden());
        mvc.perform(protect(post("/api/auth/logout"), session)).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(protect(post("/api/auth/login"), new MockHttpSession())
                .content(credentials("owner@example.com", "incorrect password"))).andExpect(status().isUnauthorized());
        mvc.perform(protect(post("/api/auth/login"), new MockHttpSession())
                .content(credentials("OWNER@example.com", "long enough password"))).andExpect(status().isOk());
    }

    @Test
    void copiesAreOwnedIndividuallyAndValuationTracksChanges() throws Exception {
        when(catalog.detail(99L)).thenReturn(Optional.of(new GameSearchResult(99, "Test Quest", List.of("PC", "Switch"),
                "https://images.igdb.com/quest.jpg", 1L, List.of("Adventure"), "Test fixture.")));
        var owner = register("collector@example.com");
        var outsider = register("another@example.com");
        String first = copy("PC", "25.00", "50.00");
        String second = copy("Switch", "40.00", "35.00");
        long id = id(mvc.perform(protect(post("/api/collection"), owner).content(first))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.priceSource").value("MANUAL")).andReturn());
        mvc.perform(protect(post("/api/collection"), owner).content(second)).andExpect(status().isCreated());
        assertEquals(1, jdbc.queryForObject("select count(*) from games where external_id = 99", Integer.class));
        String path = "/api/collection/" + id;
        mvc.perform(get(path).session(outsider)).andExpect(status().isNotFound());
        mvc.perform(get(path + "/prices").session(outsider)).andExpect(status().isNotFound());
        mvc.perform(protect(put(path), outsider).content(first)).andExpect(status().isNotFound());
        mvc.perform(protect(delete(path), outsider)).andExpect(status().isNotFound());
        mvc.perform(get("/api/collection").session(owner).param("sort", "title").param("q", "Quest").param("size", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(2)).andExpect(jsonPath("$.pages").value(2));
        mvc.perform(get("/api/collection").session(owner).param("sort", "value").param("platform", "PC"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].entry.id").value(id));
        mvc.perform(get("/api/collection").session(owner).param("q", "%"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(0));
        mvc.perform(get("/api/dashboard").session(owner)).andExpect(status().isOk())
                .andExpect(jsonPath("$.owned").value(2)).andExpect(jsonPath("$.invested").value(65))
                .andExpect(jsonPath("$.marketValue").value(85)).andExpect(jsonPath("$.gain").value(20))
                .andExpect(jsonPath("$.percentage").value(30.77)).andExpect(jsonPath("$.genres.Adventure").value(2))
                .andExpect(jsonPath("$.history.length()").value(2));
        mvc.perform(protect(put(path), owner).content(copy("PC", "25.00", "60.00"))).andExpect(status().isOk());
        mvc.perform(get(path + "/prices").session(owner)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].marketValue").value(50)).andExpect(jsonPath("$[1].marketValue").value(60));
        mvc.perform(protect(post(path + "/prices"), owner).content("{\"provider\":\"DEMO\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.priceSource").value("DEMO"));
        mvc.perform(get("/api/dashboard").session(owner)).andExpect(status().isOk())
                .andExpect(jsonPath("$.marketValue").value(35)).andExpect(jsonPath("$.demoCount").value(1));
        mvc.perform(protect(delete(path), owner)).andExpect(status().isNoContent());
        mvc.perform(get(path).session(owner)).andExpect(status().isNotFound());
        mvc.perform(get("/api/dashboard").session(owner)).andExpect(status().isOk())
                .andExpect(jsonPath("$.owned").value(1)).andExpect(jsonPath("$.history.length()").value(5));
    }

    @Test
    void validatesInputAndMovesWishlistEntryAtomically() throws Exception {
        var owner = register("wish@example.com");
        var outsider = register("other-wish@example.com");
        String entry = """
                {"title":"Homebrew","platform":"PC","edition":"Deluxe","notes":"Look for the soundtrack"}
                """;
        String wish = "{\"entry\":" + entry + ",\"priority\":\"HIGH\",\"targetPrice\":29.99}";
        long id = id(mvc.perform(protect(post("/api/wishlist"), owner).content(wish))
                .andExpect(status().isCreated()).andReturn());
        String path = "/api/wishlist/" + id;
        mvc.perform(protect(put(path), owner).content(wish.replace("29.99", "19.99")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.targetPrice").value(19.99));
        mvc.perform(protect(delete(path), outsider)).andExpect(status().isNotFound());
        String copy = """
                {"entry":%s,"format":"DIGITAL","condition":"GOOD","completeness":"LOOSE",
                "completion":"PLAYING","purchasePrice":20.00}
                """.formatted(entry);
        mvc.perform(protect(post(path + "/move"), outsider).content(copy)).andExpect(status().isNotFound());
        mvc.perform(protect(post(path + "/move"), owner).content(copy.replace("20.00", "-20.00")))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/wishlist").session(owner)).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1));
        mvc.perform(protect(post(path + "/move"), owner).content(copy)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.condition").value("NOT_APPLICABLE"));
        mvc.perform(protect(post(path + "/move"), owner).content(copy)).andExpect(status().isNotFound());
        mvc.perform(get("/api/wishlist").session(owner)).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0));
        mvc.perform(get("/api/dashboard").session(owner)).andExpect(status().isOk())
                .andExpect(jsonPath("$.playing[0].entry.title").value("Homebrew"));
    }

    private MockHttpServletRequestBuilder protect(MockHttpServletRequestBuilder request, MockHttpSession session) throws Exception {
        var token = mvc.perform(get("/api/auth/csrf").session(session)).andExpect(status().isOk()).andReturn();
        var body = json.readTree(token.getResponse().getContentAsString());
        return request.session(session).header(body.get("headerName").asText(), body.get("token").asText())
                .contentType(MediaType.APPLICATION_JSON);
    }

    private MockHttpSession register(String email) throws Exception {
        var session = new MockHttpSession();
        String previous = session.getId();
        var result = mvc.perform(protect(post("/api/auth/register"), session)
                .content(credentials(email, "long enough password"))).andExpect(status().isCreated()).andReturn();
        var authenticated = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(authenticated);
        assertNotEquals(previous, authenticated.getId());
        return authenticated;
    }

    private long id(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString()).path("entry").path("id").asLong();
    }

    private static String credentials(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private static String copy(String platform, String cost, String value) {
        return """
                {"entry":{"externalId":99,"platform":"%s","edition":"Standard"},
                 "format":"PHYSICAL","condition":"GOOD","completeness":"COMPLETE_IN_BOX",
                 "purchasePrice":%s,"marketValue":%s,"completion":"NOT_STARTED"}
                """.formatted(platform, cost, value);
    }
}
