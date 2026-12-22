import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { LibraryPage } from '../pages/LibraryPage';
import { SearchPage } from '../pages/SearchPage';
import { DetailsPage } from '../pages/DetailsPage';
import { JellyfinApi } from '../api/JellyfinApi';
import { UserSchema, type User } from '../api/schemas';
import { env } from '../config/env';
import { uniqueName } from '../test-data/ids';

type Session = { api: JellyfinApi; user: User };
type TempUser = Session & { password: string };

type TestFixtures = {
  loginPage: LoginPage;
  libraryPage: LibraryPage;
  searchPage: SearchPage;
  detailsPage: DetailsPage;
  anonApi: JellyfinApi;
  tempUser: TempUser;
};

type WorkerFixtures = {
  admin: Session;
};

// Tests ask for what they need, e.g. async ({ libraryPage }) => ... or async ({ admin }) => ...
export const test = base.extend<TestFixtures, WorkerFixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  libraryPage: async ({ page }, use) => use(new LibraryPage(page)),
  searchPage: async ({ page }, use) => use(new SearchPage(page)),
  detailsPage: async ({ page }, use) => use(new DetailsPage(page)),

  // The admin from .env, logged in once per worker and shared by its tests.
  admin: [
    async ({ playwright }, use, workerInfo) => {
      const request = await playwright.request.newContext({ baseURL: env.baseUrl });
      const session = await JellyfinApi.loginAs(
        request,
        `jf-tests-admin-w${workerInfo.workerIndex}`,
        env.username,
        env.password,
      );
      await use(session);
      await request.dispose();
    },
    { scope: 'worker' },
  ],

  // A client with no token, for testing what anonymous callers get.
  anonApi: async ({ request }, use) => use(new JellyfinApi(request, 'jf-tests-anon')),

  // A throwaway non-admin user. Deleted after the test, even if the test fails.
  tempUser: async ({ admin, request }, use) => {
    const name = uniqueName('jf_test');
    const password = uniqueName('pw');
    const created = await admin.api.createUser(name, password);
    if (!created.ok()) throw new Error(`Could not create ${name}: ${created.status()}`);
    const { Id } = UserSchema.parse(await created.json());

    const session = await JellyfinApi.loginAs(request, `jf-tests-${name}`, name, password);
    await use({ ...session, password });

    // 404 is fine: the test may have deleted the user itself.
    const deleted = await admin.api.deleteUser(Id);
    if (![204, 404].includes(deleted.status())) {
      throw new Error(`Cleanup failed for ${name}: ${deleted.status()}`);
    }
  },
});

export { expect } from '@playwright/test';
