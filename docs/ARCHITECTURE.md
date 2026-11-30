# GameVault architecture

GameVault is a modular Spring Boot application with a React client. PostgreSQL holds accounts, catalogs referenced by saved entries, and personal data. The browser uses the same API during development and when served by Nginx.

## Request flow

1. React Router selects a screen. The shared API client sends requests with credentials and applies timeouts. Search inputs debounce, and changing routes aborts pending reads.
2. Vite or Nginx proxies `/api` to Spring Boot. Direct requests from the configured local frontend origin are also supported.
3. Spring Security authenticates the session, checks CSRF for writes, and applies short-lived per-IP limits to catalog and account requests.
4. Controllers validate request DTOs and pass the authenticated principal’s account ID to services. The global exception handler returns predictable validation and domain errors. The search controller keeps its existing error format.
5. Services enforce ownership, compose operations, and define transaction boundaries. Spring Data repositories execute parameterized JPA queries. Response mappers convert entities into DTOs while the transaction is open.
6. Flyway manages schema changes. Hibernate validates mappings at startup. A failed mutation rolls back domain writes and any corresponding valuation changes.

## Authentication and authorization

Registration normalizes the email and uses the unique database constraint to handle duplicate requests. The PBKDF2 encoder stores a salted hash. The authentication manager verifies credentials, and the controller rotates the HTTP session ID and CSRF token on sign-in. The browser keeps the HttpOnly session cookie and retrieves the current user through `/api/auth/me` on startup. Logout invalidates the session on the server. The token endpoint exposes a masked token and session-bound validation protects mutations, including login, registration, and logout.

The principal carries the account’s database ID. List queries filter by owner. Individual reads, edits, deletes, quotes, and wishlist transfers use the entry ID and owner ID together. This gives equivalent 404 responses for missing and foreign entries. Credentials and persistence models stay out of the response DTOs.

The database outlives web sessions. Backend restarts clear in-memory authentication, throttling counters, and catalog caches. Cookie lifetime and idle timeout are each seven days. For a multi-instance deployment, use shared session storage and enforce rate limits at a trusted proxy.

## Catalog integration

`IgdbSearchService` sends a bounded, escaped query using the existing HTTP client. `TwitchTokenProvider` serializes token refresh, refreshes early, and invalidates a rejected token so the game request can retry once. Connections and reads have timeouts. Upstream status and failure type can be logged without recording requests, tokens, or response bodies.

Catalog results use a bounded ten-minute cache. A search result can supply its own game detail from cache. When the user first saves a catalog game, the server resolves the external ID and imports only the title, cover URL, and genre information needed by the library. The PostgreSQL primary key and conflict-safe insert prevent duplicates when users import the same game concurrently. User-created games use a custom title on their own entries.

## Pricing and valuation

Each copy holds a nullable purchase price and estimate. Zero is a valid amount. A manual estimate is stored as `MANUAL`. Selecting the demonstration provider generates a deterministic simulated amount based on the title, platform, edition, condition, and completeness. The source stays visible on the copy and in price history. Changing the description used by a provider clears its previous amount unless the user submits a different manual amount.

Collection value sums known manual and authorized-provider estimates. Invested capital sums all known purchase costs. Profit or loss compares only copies with both a known cost and an eligible estimate. Percentage change is profit or loss divided by the cost of that same set. A zero denominator produces an unavailable percentage. Demo estimates are excluded, and the dashboard reports the number of valued and comparable copies.

The write service locks the account row before changing personal entries. The collection mutation, optional price-history record, and portfolio snapshot share one transaction. This serializes competing mutations for the same account and preserves a consistent snapshot. A wishlist transfer creates the copy and deletes the wish in that transaction. Portfolio snapshots survive copy deletion, while the removed copy’s own price history cascades with it.

### Adding an authorized provider

Implement `PricingProvider` as a Spring component with a stable ID, a label, and an estimate method. Obtain provider credentials through backend environment variables. Map the copy’s external ID, title, platform, edition, format, condition, and completeness to the provider’s edition-specific product and grade. Return an empty estimate when the match is ambiguous or unavailable. Convert the quoted value to USD before returning it, use bounded timeouts, and cover matching and error handling with HTTP fixtures. The provider list picks up the new bean automatically. The service stores its ID with each quote, validates its amount, and records a snapshot.

The current extension point runs synchronously inside the write transaction. A live adapter with slower network calls should obtain the quote outside the account lock, then revalidate the copy against the quoted description before committing it.

## Database relationships

- `accounts` has many `collection_items`, `wishlist_items`, and `collection_valuations`.
- `games` has a single row per referenced IGDB title. Many owners and copies can reference the same row.
- A saved entry references a catalog game or stores a custom title. PostgreSQL checks that exactly one is present.
- Platform and edition are copy-specific labels. This supports user-entered labels and special editions without maintaining a second external catalog taxonomy. Genre tags are the metadata snapshot from IGDB.
- Each collection item can have many price history records. Portfolio snapshots have no dependency on the continued existence of a particular copy.
- Indexed owner and time columns support scoped, recent-first queries. Decimal columns store money without binary floating-point rounding.

## Verification and tradeoffs

The existing MockMvc and mock HTTP-server tests exercise the external request format and safe error handling without live credentials. Service unit tests verify valuation rules. Full-stack controller tests apply Flyway to temporary PostgreSQL and exercise the real repositories, registration, session rotation, CSRF, ownership, collection CRUD, and wishlist transfers. Vitest covers the forms, API errors, and discovery filters. Playwright runs the browser against real HTTP and the database with a controlled catalog, on desktop and a mobile viewport. CI separately starts the Compose stack and checks readiness through Nginx.

The modular monolith keeps transactions and deployment straightforward. History records capture user changes when they happen. Scheduled market revaluation, large-library aggregation, and cross-instance session durability are natural future extensions.
