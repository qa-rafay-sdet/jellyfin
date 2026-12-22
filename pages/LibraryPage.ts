import { BasePage } from './BasePage';

export class LibraryPage extends BasePage {
  async goto() {
    await this.page.goto('/');
    await this.header.getByRole('link', { name: 'Movies', exact: true }).click();
    await this.page.waitForURL(/#\/movies/);
  }
}
