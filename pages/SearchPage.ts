import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class SearchPage extends BasePage {
  readonly searchBox: Locator;

  constructor(page: Page) {
    super(page);
    this.searchBox = this.main.getByPlaceholder('Search');
  }

  noResults(query: string): Locator {
    return this.main.getByText(`Sorry! No results found for "${query}"`);
  }

  async goto() {
    await this.page.goto('/');
    await this.header.getByRole('link', { name: 'Search' }).click();
    await this.searchBox.waitFor();
  }

  async search(query: string) {
    await this.searchBox.fill(query);
    await this.page.waitForURL(new RegExp(`query=${encodeURIComponent(query)}`));
  }
}
