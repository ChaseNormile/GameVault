# Implementation plan

- [x] Inventory the React shell, IGDB integration, Spring configuration, existing tests, and PostgreSQL Compose service.
- [x] Establish the backend modules, Flyway schema, session authentication, and ownership-scoped repository queries.
- [x] Implement individual copies, wishlist transfers, pricing sources, price history, and transactional valuation snapshots.
- [x] Extend IGDB discovery and connect the responsive React workspace to the backend.
- [x] Add Dockerfiles, Compose health checks, and CI build, test, and smoke-test steps.
- [x] Run the Java, Vitest, and desktop and mobile Playwright suites. Verify the packaged backend against live IGDB and confirm data survives an application and database restart.
- [x] Document setup, architecture, pricing-provider extension, and a codebase study guide. Review the final changes and confirm local environment files remain ignored.
- [ ] Run the container build and smoke test in a Docker-enabled environment. Compose configuration validation passed locally. The Docker Desktop engine was unavailable here, and CI includes the container smoke test.
