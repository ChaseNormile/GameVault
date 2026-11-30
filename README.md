# GameVault

GameVault is a private library for physical and digital video game collections. Track individual editions, record what you paid, plan purchases on a wishlist, and see how your collection and its estimated value change over time.

## Features

- Browse IGDB by title, filter each result page by platform or genre, and open game details with artwork and release dates.
- Own multiple copies of the same title. Record platform, edition, format, condition, completeness, purchase information, rating, play status, and notes.
- Search, filter, or sort your collection in a grid or table. Add an entry manually when a game is missing from the catalog.
- Set wishlist priorities and target prices. Move a wishlist entry into your collection in a single transaction.
- Track manual and provider estimates, per-copy price changes, portfolio snapshots, and platform, genre, and completion breakdowns.
- Register, sign in, and sign out. Each account has its own collection and wishlist.

## Stack and architecture

React, TypeScript, Vite, Tailwind CSS, React Router, and Recharts run in the browser. Java 21, Spring Boot, Spring Security, Spring Data JPA, Flyway, and PostgreSQL make up the backend. Docker Compose starts the full stack, and GitHub Actions builds and tests it.

```mermaid
flowchart LR
    Browser["React and React Router"] -->|Same-origin HTTP| Proxy["Nginx or Vite dev proxy"]
    Proxy -->|JSON /api| Security["Spring Security"]
    Security --> Controllers["REST controllers and DTOs"]
    Controllers --> Services["Account, catalog, vault, valuation services"]
    Services --> Repositories["Spring Data JPA"]
    Repositories --> PostgreSQL[("PostgreSQL")]
    Flyway["Flyway migrations"] --> PostgreSQL
    Services --> IGDB["IGDB and Twitch OAuth"]
    Services --> Pricing["Pricing provider interface"]
```

```mermaid
erDiagram
    ACCOUNTS ||--o{ COLLECTION_ITEMS : owns
    ACCOUNTS ||--o{ WISHLIST_ITEMS : owns
    ACCOUNTS ||--o{ COLLECTION_VALUATIONS : records
    GAMES o|--o{ COLLECTION_ITEMS : identifies
    GAMES o|--o{ WISHLIST_ITEMS : identifies
    COLLECTION_ITEMS ||--o{ PRICE_HISTORY : records
    ACCOUNTS {
        bigint id PK
        string email UK
        string password_hash
    }
    GAMES {
        bigint external_id PK
        string title
        jsonb genres
    }
    COLLECTION_ITEMS {
        bigint id PK
        bigint owner_id FK
        bigint game_id FK
        string platform
        string edition
        decimal purchase_price
        decimal market_value
    }
    WISHLIST_ITEMS {
        bigint id PK
        bigint owner_id FK
        bigint game_id FK
        string priority
        decimal target_price
    }
    PRICE_HISTORY {
        bigint id PK
        bigint item_id FK
        decimal market_value
        timestamp recorded_at
    }
    COLLECTION_VALUATIONS {
        bigint id PK
        bigint owner_id FK
        decimal market_value
        decimal invested
        timestamp recorded_at
    }
```

See [Architecture](docs/ARCHITECTURE.md) for request flows, pricing rules, and engineering tradeoffs.

## Run with Docker

Install Docker with Compose v2. If using Docker Desktop on WSL, enable integration for your distribution.

1. If you do not already have a root `.env`, copy `.env.example` to `.env`. Set `POSTGRES_PASSWORD` to a local password. Add your Twitch application credentials if you want live discovery.
2. From the repository root, run `docker compose up --build --wait`.
3. Open **http://localhost:5173** and create an account. The API is available locally on port **8080**, with [Swagger UI](http://localhost:8080/swagger-ui/index.html) and [OpenAPI JSON](http://localhost:8080/v3/api-docs).

Run `docker compose down` to stop the stack and keep the database. The named PostgreSQL volume survives restarts and container recreation. PostgreSQL initialization settings apply when the volume is first created. Updating the environment password later also requires updating the PostgreSQL role.

## Develop locally

Use Java 21 and Node.js 22.12 or newer. The Maven wrapper downloads the project Maven version.

```sh
# Terminal 1, from the project root
docker compose up -d --wait postgres

# Terminal 2, from the project root
cd backend
./mvnw spring-boot:run

# Terminal 3, from the project root
cd frontend
npm ci
npm run dev
```

On Windows Command Prompt, use `mvnw.cmd`. For an existing PostgreSQL installation, create the database and role and set the connection variables before starting Spring Boot. Flyway applies the schema at startup. Vite proxies `/api` to port 8080 by default.

### Environment variables

| Name | Scope | Default or purpose |
|---|---|---|
| `POSTGRES_PASSWORD` | Backend and Compose | Required database password. Use a simple local value if sharing a file between Compose and Java properties. |
| `POSTGRES_DB`, `POSTGRES_USER` | Backend and Compose | Both default to `gamevault`. |
| `POSTGRES_PORT` | Backend and Compose | Host port `5433`. Compose passes `5432` to the backend container. |
| `DB_HOST` | Backend | `localhost` for local development. Compose uses `postgres`. |
| `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET` | Backend only | Required for live discovery. Use credentials from a confidential Twitch application. |
| `FRONTEND_ORIGIN` | Backend | Allowed direct browser origin. Defaults to `http://localhost:5173`. |
| `SESSION_COOKIE_SECURE` | Backend | Defaults to `false` for local HTTP. Set to `true` behind HTTPS. |
| `BACKEND_PORT`, `FRONTEND_PORT` | Compose | Published host ports. Default to `8080` and `5173`. |
| `GAMEVAULT_PROXY_TARGET` | Vite server | Override the development proxy target when using a different backend port. |
| `VITE_API_BASE_URL` | Browser build | Empty uses same-origin requests. A local direct API URL is supported with matching CORS. |
| `LOG_FORMAT` | Backend | Optional Spring Boot console format. Set to `ecs` for structured JSON logs. |

The backend imports the root `.env` when launched from the repository root or `backend/`. Exported environment variables take precedence. Keep database and IGDB secrets out of version control and out of every `VITE_` variable. Discovery returns a recoverable error when the IGDB credentials are missing. Manual collection and wishlist entries still work. [IGDB account setup](https://api-docs.igdb.com/#account-creation).

## HTTP API

| Method and path | Purpose |
|---|---|
| `GET /api/health`, `GET /api/ready` | Liveness and database readiness |
| `GET /api/auth/csrf` | Issue the CSRF header name and token for the current cookie session |
| `POST /api/auth/register`, `POST /api/auth/login` | Submit JSON with `email` and `password` |
| `GET /api/auth/me`, `POST /api/auth/logout` | Read the signed-in profile or invalidate the session |
| `GET /api/games/search?q=Skyrim&page=0`, `GET /api/games/{id}` | Public IGDB discovery and details. Search returns up to 10 results per page. |
| `GET /api/collection`, `POST /api/collection` | List or create copies. List accepts `q`, `platform`, `completion`, `sort`, `page`, and `size`. |
| `GET /api/collection/platforms` | List owned platform labels |
| `GET`, `PUT`, `DELETE /api/collection/{id}` | Read, edit, or remove one owned copy |
| `GET`, `POST /api/collection/{id}/prices` | Read price history or save a quote by provider ID |
| `GET /api/pricing/providers` | List installed provider IDs and display labels |
| `GET`, `POST /api/wishlist` | List or add wishlist entries |
| `PUT`, `DELETE /api/wishlist/{id}` | Edit or remove one wishlist entry |
| `POST /api/wishlist/{id}/move` | Transfer the game into the collection using the copy form |
| `GET /api/dashboard` | Return totals, recent entries, breakdowns, and snapshots |

For writes, keep the session cookie and send the token from `GET /api/auth/csrf` in the returned header. Fetch a fresh token after successful login or registration. Collection and wishlist pages return `items`, `page`, `pages`, and `total`, with zero-based page indexes. Private reads require the session cookie. Requests for another account’s item receive a 404.

## Testing

```sh
cd backend
./mvnw clean verify

cd ../frontend
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Backend integration tests and Playwright start temporary PostgreSQL instances as the current user. Run these as a regular user because PostgreSQL disallows running as root. Install Chromium system dependencies with `npx playwright install --with-deps chromium` if required on your Linux host. Browser tests launch the test-only backend on 18080 and Vite on 15173, using a known game fixture. No IGDB credentials or Docker daemon are needed for these tests. CI additionally builds and smoke-tests the Docker images.

## Security and limitations

- Spring Security stores a salted PBKDF2 password hash. Sessions use HttpOnly cookies, change IDs on sign-in, and require CSRF tokens on writes. Use HTTPS and secure cookies for deployment.
- Services derive the account ID from the authenticated session and scope entry lookups to that account. PostgreSQL constraints and prepared statements enforce integrity. React escapes text values and the production proxy has a content security policy.
- Rate limits, catalog caching, and sessions live in the current backend process. Heavier deployments would need shared session state, a distributed or upstream rate limiter, and monitoring. A backend restart requires users to sign in again. Accounts, entries, and valuation history persist in PostgreSQL.
- Estimates are USD. The demonstration provider produces simulated values that are excluded from portfolio returns. An authorized live pricing provider can be added behind the interface. The shipped version includes manual estimates and the demonstration provider.
- Historical points are recorded on changes. The API returns the latest 180 points. Discovery filters apply to the current IGDB page, and pagination is bounded to 100 pages.
- Dashboard statistics currently load one account’s collection and aggregate it in Java. At larger collection sizes, push live aggregation into PostgreSQL and consider scheduled quote refresh, export, and longer history queries.
- Future account improvements include email verification, password reset, optional MFA, and profile management. A pricing adapter would need authorized access, verified product matching, and provider-specific cache and quote policies.
