# Jellyfin automation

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

## Structure

| Folder | Purpose |
|---|---|
| `config/` | Reads and validates environment settings |
| `pages/` | Page objects for the web UI. `BasePage` holds the shared top bar and movie card helpers |
| `tests/api/` | API tests |
| `tests/ui/` | UI tests |
| `tests/fixtures.ts` | Gives tests their page objects, e.g. `async ({ libraryPage }) => ...` |
| `test-data/` | Expected data for the sample movies |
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

## Writing tests

- Import `test` and `expect` from `tests/fixtures`, not from `@playwright/test`.
- Find elements by role, label or text. Use CSS only when nothing else exists, and add a comment saying why.
- Never use fixed waits (`waitForTimeout`). Use `expect` checks, which wait on their own.
- Navigate by clicking names, not by hard-coded item IDs: Jellyfin can change IDs on a rescan.
