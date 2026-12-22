import type { Locator, Page } from '@playwright/test';

// Shared parts of every logged-in page: the top bar and movie cards.
export abstract class BasePage {
  readonly header: Locator;
  readonly main: Locator;

  constructor(protected readonly page: Page) {
    this.header = page.getByRole('banner');
    this.main = page.getByRole('main');
  }

  movieLink(title: string): Locator {
    return this.main.getByRole('link', { name: title, exact: true }).first();
  }

  // Each card has two links (poster and title), so return each title once, sorted.
  async movieTitles(): Promise<string[]> {
    const names = await this.main.locator('a[href*="#/details"]').evaluateAll((links) =>
      links.map((a) => a.textContent?.trim() || a.getAttribute('title') || ''),
    );
    return [...new Set(names.filter(Boolean))].sort();
  }

  // Click the title text, not the poster: hovering the poster shows a Play
  // button over it that would catch the click.
  async openMovie(title: string) {
    await this.main.getByRole('link', { name: title, exact: true }).last().click();
  }
}
