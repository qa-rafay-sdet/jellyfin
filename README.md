# Jellyfin automation

[![Tests](https://github.com/qa-rafay-sdet/jellyfin/actions/workflows/tests.yml/badge.svg)](https://github.com/qa-rafay-sdet/jellyfin/actions/workflows/tests.yml)

Playwright tests for a local Jellyfin server (tested version: 12.4.0).

## Run

1. Start Jellyfin and finish its setup wizard.
2. Copy `.env.example` to `.env` and fill in a real Jellyfin user.
3. Install: `npm install`, then `npx playwright install chromium`
4. Run: `npm test`

| Script | What it does |
|---|---|
| `npm test` | Runs every test |
| `npm run test:api` | API tests only (no browser login) |
| `npm run test:ui` | UI tests, after logging in once and saving the session |
| `npm run typecheck` | Checks TypeScript types |
| `npm run report` | Opens the last HTML report |
| `npm run seed` | Sets up a fresh Jellyfin: wizard, admin and Movies library (used by CI) |

## CI

Every push to `master` and every pull request runs [.github/workflows/tests.yml](.github/workflows/tests.yml) on GitHub Actions:

1. Starts a fresh Jellyfin in Docker (pinned image) with `media/` mounted.
2. `npm run seed` finishes the setup wizard through the API, creates an admin with a random password made for that run, and adds the Movies library.
3. Type checks and runs all tests.
4. Uploads the HTML report (and traces when a test fails) for 7 days.

No secrets are needed: the server and its password exist only for that run.

## Structure

| Folder | Purpose |
|---|---|
| `api/` | API client (`JellyfinApi`) and response schemas (`zod`) |
| `scripts/` | `seed-jellyfin.mts`, which prepares a fresh server for the tests |
| `.github/workflows/` | The CI workflow |
| `config/` | Reads and validates environment settings, and shared paths |
| `pages/` | Page objects for the web UI. `BasePage` holds the shared top bar and movie card helpers |
| `tests/api/` | API tests |
| `tests/ui/` | UI tests |
| `tests/fixtures.ts` | Gives tests page objects and API sessions, e.g. `async ({ libraryPage }) => ...` or `async ({ admin }) => ...` |
| `test-data/` | Expected data for the sample movies, and helpers for unique names and IDs |
| `tests/auth.setup.ts` | Logs in once and saves the session to `.auth/` for UI tests |
| `media/Movies/` | Generated sample videos for the Movies library |

## Test cases

| ID | Test | Type |
|---|---|---|
| JF-00 | Server is up and setup is complete | API |
| JF-01 | Valid user can sign in | UI |
| JF-02 | Wrong password shows an error and stays on login | UI |
| JF-03 | Empty form is blocked by required username | UI |
| JF-04 | Library lists exactly the sample movies | UI |
| JF-05 | Details page shows title, year and Play for each movie | UI |
| JF-06 | Search returns only the matching movie | UI |
| JF-07 | Search is not case sensitive | UI |
| JF-08 | Search with no match shows a no results message | UI |
| JF-09 | Clicking a search result opens its details page | UI |
| JF-10 | Valid login returns a token and the user | API |
| JF-11 | Wrong password is rejected with 401 | API |
| JF-12 | Unknown username is rejected with 401 | API |
| JF-13 | Request without a token is rejected with 401 | API |
| JF-14 | Request with an invalid token is rejected with 401 | API |
| JF-15 | Current user is the admin from .env | API |
| JF-16 | Admin can create and delete a user | API |
| JF-17 | Duplicate username is rejected | API |
| JF-18 | Non-admin cannot create users | API |
| JF-19 | Non-admin cannot delete another user | API |
| JF-20 | Unknown user ID returns 404 | API |
| JF-21 | Deleted user loses access | API |
| JF-22 | Movie list matches the sample movies | API |
| JF-23 | Search term filters the movie list | API |
| JF-24 | Item by ID returns that movie | API |
| JF-25 | Unknown item ID returns 404 | API |
| JF-26 | Malformed item ID returns 400 | API |
| JF-27 | New non-admin user can see the movie library | API |

## API fixtures

| Fixture | What you get |
|---|---|
| `admin` | The admin from `.env`, logged in once per worker |
| `anonApi` | A client with no token |
| `tempUser` | A new non-admin user, logged in. Deleted after the test, even if it fails |

## Writing tests

- Import `test` and `expect` from `tests/fixtures`, not from `@playwright/test`.
- Find elements by role, label or text. Use CSS only when nothing else exists, and add a comment saying why.
- Never use fixed waits (`waitForTimeout`). Use `expect` checks, which wait on their own.
- Navigate by clicking names, not by hard-coded item IDs: Jellyfin can change IDs on a rescan.
- Tests run in parallel and share one server. Use `uniqueName()` for anything you create, and never assert on the whole user list.
- Point permission tests at throwaway users, never at the real admin account.
- For an ID that matches nothing, use `unknownId()`. All zeros means "root" to Jellyfin and returns 200.
- Check response shapes with the schemas in `api/schemas.ts`.
