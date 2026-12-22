# Jellyfin automation

Playwright tests for a local Jellyfin server (tested version: 12.4.0).

## Run

1. Start Jellyfin and finish its setup wizard.
2. Copy `.env.example` to `.env`.
3. Install: `npm install`, then `npx playwright install chromium`
4. Run: `npm test`

## Structure

| Folder | Purpose |
|---|---|
| `config/` | Reads and validates environment settings |
| `tests/api/` | API tests |
| `media/Movies/` | Generated sample videos for the Movies library |
