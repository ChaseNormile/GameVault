# Study guide and interview questions

## Study order

1. Run the application and add a catalog game as two different copies. Add a manual value, change its play status, and move a wish into the collection.
2. Read [Architecture](ARCHITECTURE.md) and [the Flyway migration](../backend/src/main/resources/db/migration/V1__vault.sql). Trace the relationships and constraints.
3. Follow [the browser API client](../frontend/src/api.ts) to [the security filter chain](../backend/src/main/java/com/gamevault/security/SecurityConfig.java) and [the account controller](../backend/src/main/java/com/gamevault/account/AuthController.java).
4. Read [the vault controller](../backend/src/main/java/com/gamevault/vault/controller/VaultController.java), [the vault service](../backend/src/main/java/com/gamevault/vault/service/VaultService.java), and [the collection repository](../backend/src/main/java/com/gamevault/vault/repository/CollectionRepository.java).
5. Follow the catalog from [the IGDB client](../backend/src/main/java/com/gamevault/igdb/IgdbSearchService.java) to [catalog persistence](../backend/src/main/java/com/gamevault/vault/service/CatalogService.java), and follow totals from [the valuation service](../backend/src/main/java/com/gamevault/vault/service/ValuationService.java) to [the dashboard](../frontend/src/pages/Dashboard.tsx).
6. Read [the database integration tests](../backend/src/test/java/com/gamevault/vault/VaultIntegrationTest.java), [the browser workflow](../frontend/e2e/vault.spec.ts), and [the CI workflow](../.github/workflows/ci.yml).

## Twenty interview questions

1. What happens between submitting the registration form and receiving an authenticated session cookie?
2. Where does GameVault hash passwords, and how does the database handle concurrent registrations for the same normalized email?
3. Why does sign-in rotate the session ID and invalidate the previous CSRF token?
4. How does the React API client obtain and send the CSRF token?
5. How does GameVault prevent a signed-in user from reading, editing, or deleting someone else’s entry?
6. How does the schema represent multiple copies of one IGDB game without duplicating catalog metadata?
7. How does a custom entry satisfy the game identity invariant enforced in PostgreSQL?
8. How are collection search, pagination, and ordering delegated to the database?
9. How do the search cache and Twitch token cache serve different purposes?
10. What happens when IGDB rejects a token, times out, or returns invalid JSON?
11. How does the React search UI handle debouncing, cancellation, and stale results?
12. Which invariants must hold when moving a wishlist entry into the collection?
13. Why does the write service lock the account row before modifying entries?
14. How would you implement a live pricing provider that correctly distinguishes editions, conditions, and completeness?
15. How do you distinguish purchase cost, estimated value, and profit or loss when a value is unknown?
16. How are demonstration estimates distinguished in storage, UI, and portfolio metrics?
17. Why do portfolio snapshots survive copy deletion while that copy’s price points are removed?
18. How do Flyway and Hibernate split responsibility for database schema changes?
19. What do the mock IGDB tests, PostgreSQL integration tests, and Playwright tests each verify?
20. What would need to change to run multiple backend replicas while keeping authentication and rate limits consistent?
