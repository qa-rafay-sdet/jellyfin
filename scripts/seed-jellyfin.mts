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
  const send = () =>
    fetch(baseUrl + path, {
      method: init.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: auth },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  // 503 means the server is still starting: wait and retry for up to a minute.
  let response = await send();
  for (let tries = 0; response.status === 503 && tries < 30; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    response = await send();
  }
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

// What the server sees, added to the error when the scan doesn't finish.
async function diagnose(token: string, movieCount: number): Promise<string> {
  const folders: { Name: string; Locations: string[] }[] = await call('/Library/VirtualFolders', { token });
  const tasks: { Name: string; State: string; LastExecutionResult?: { Status: string; ErrorMessage?: string } }[] =
    await call('/ScheduledTasks', { token });
  const scan = tasks.find((t) => t.Name === 'Scan Media Library');
  return [
    `Movies found: ${movieCount}`,
    `Libraries: ${JSON.stringify(folders.map((f) => ({ name: f.Name, locations: f.Locations })))}`,
    `Scan task: ${JSON.stringify(scan ? { state: scan.State, last: scan.LastExecutionResult } : 'not found')}`,
  ].join('\n');
}

async function main() {
  // /System/Info/Public can answer before startup is done, so wait for /health.
  await waitFor('the server to be healthy', 180, async () => {
    const response = await fetch(baseUrl + '/health');
    return (await response.text()).trim() === 'Healthy' ? true : undefined;
  });
  const info = await call('/System/Info/Public');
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

  let polls = 0;
  let lastCount = 0;
  const count = await waitFor(`${expectedMovies} movies to be scanned`, 180, async () => {
    const items = await call(`/Items?userId=${userId}&Recursive=true&IncludeItemTypes=Movie`, { token });
    lastCount = items.TotalRecordCount;
    // If nothing has shown up after ~30s, start a full library scan.
    if (++polls === 15 && lastCount === 0) {
      console.log('No movies yet, starting a library scan');
      await call('/Library/Refresh', { method: 'POST', token });
    }
    return lastCount >= expectedMovies ? lastCount : undefined;
  }).catch(async (error) => {
    throw new Error(`${error.message}\n${await diagnose(token, lastCount)}`);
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
