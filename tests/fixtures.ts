import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { LibraryPage } from '../pages/LibraryPage';
import { SearchPage } from '../pages/SearchPage';
import { DetailsPage } from '../pages/DetailsPage';

type Pages = {
  loginPage: LoginPage;
  libraryPage: LibraryPage;
  searchPage: SearchPage;
  detailsPage: DetailsPage;
};

// Tests ask for the page objects they need, e.g. async ({ libraryPage }) => ...
export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  libraryPage: async ({ page }, use) => use(new LibraryPage(page)),
  searchPage: async ({ page }, use) => use(new SearchPage(page)),
  detailsPage: async ({ page }, use) => use(new DetailsPage(page)),
});

export { expect } from '@playwright/test';
