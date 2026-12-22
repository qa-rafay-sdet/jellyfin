// Prepares a fresh Jellyfin server for the tests: finishes the setup wizard,
// creates the admin from JF_USERNAME / JF_PASSWORD, adds the Movies library and
// waits until the sample movies are scanned. Safe to run twice: finished steps
// are skipped. Used by CI; runs with plain `node` (no build step).
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const baseUrl = need('JF_BASE_URL');
const username = need('JF_USERNAME');
const password = need('JF_PASSWORD');
const mediaPath = process.env.JF_MEDIA_PATH ?? '/media/Movies';
const expectedMovies = Number(process.env.JF_EXPECTED_MOVIES ?? 3);

const client = 'MediaBrowser Client="jellyfin-automation", Device="ci", DeviceId="jf-seed", Version="1.0.0"';

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

async function call(path: string, init: { method?: string; body?: unknown; token?: string } = {}) {
  const auth = init.token ? `${client}, Token="${init.token}"` : client;
  const response = await fetch(baseUrl + path, {
    method: init.method ?? 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: auth },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) {
    throw new Error(`${init.method ?? 'GET'} ${path} failed: ${response.status} ${await response.text()}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : undefined;
}

async function waitFor<T>(what: string, seconds: number, check: () => Promise<T | undefined>): Promise<T> {
  const deadline = Date.now() + seconds * 1000;
  let lastError: unknown;
  while (Date.now() < deadline) {
    try {
      const result = await check();
      if (result !== undefined) return result;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error(`Timed out after ${seconds}s waiting for ${what}. Last error: ${lastError}`);
}

async function main() {
  const info = await waitFor('the server to start', 180, () => call('/System/Info/Public'));
  console.log(`Jellyfin ${info.Version} is up`);

  if (!info.StartupWizardCompleted) {
    console.log('Running the setup wizard');
    await call('/Startup/Configuration', {
      method: 'POST',
      body: { UICulture: 'en-US', MetadataCountryCode: 'US', PreferredMetadataLanguage: 'en' },
    });
    await call('/Startup/User'); // makes the server create its first user
    await call('/Startup/User', { method: 'POST', body: { Name: username, Password: password } });
    await call('/Startup/RemoteAccess', {
      method: 'POST',
      body: { EnableRemoteAccess: true, EnableAutomaticPortMapping: false },
    });
    await call('/Startup/Complete', { method: 'POST' });
  } else {
    console.log('Setup wizard already done, skipping');
  }

  const auth = await waitFor('admin login', 60, () =>
    call('/Users/AuthenticateByName', { method: 'POST', body: { Username: username, Pw: password } }),
  );
  const token: string = auth.AccessToken;
  const userId: string = auth.User.Id;

  const libraries: { Name: string }[] = await call('/Library/VirtualFolders', { token });
  if (!libraries.some((l) => l.Name === 'Movies')) {
    console.log(`Adding the Movies library at ${mediaPath}`);
    await call('/Library/VirtualFolders?name=Movies&collectionType=movies&refreshLibrary=true', {
      method: 'POST',
      token,
      body: { LibraryOptions: { PathInfos: [{ Path: mediaPath }] } },
    });
  } else {
    console.log('Movies library already exists, skipping');
  }

  const count = await waitFor(`${expectedMovies} movies to be scanned`, 180, async () => {
    const items = await call(
      `/Items?userId=${userId}&Recursive=true&IncludeItemTypes=Movie`,
      { token },
    );
    return items.TotalRecordCount >= expectedMovies ? items.TotalRecordCount : undefined;
  });
  console.log(`Ready: ${count} movies in the library`);
}

main().catch((error) => {
  console.error(error);
  // On GitHub Actions, also show the error on the run summary page.
  if (process.env.GITHUB_ACTIONS) {
    const message = String(error instanceof Error ? error.message : error).replace(/\r?\n/g, "%0A");
    console.log(`::error title=Jellyfin setup failed::${message}`);
  }
  process.exit(1);
});
