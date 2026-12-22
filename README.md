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
| `pages/` | Page objects for the web UI |
| `tests/api/` | API tests |
| `tests/ui/` | UI tests |
| `tests/auth.setup.ts` | Logs in once and saves the session to `.auth/` for UI tests |
| `media/Movies/` | Generated sample videos for the Movies library |

## Test cases

| ID | Test | Type |
|---|---|---|
| JF-00 | Server is up and setup is complete | API |
| JF-01 | Valid user can sign in | UI |
| JF-02 | Wrong password shows an error and stays on login | UI |
| JF-03 | Empty form is blocked by required username | UI |
