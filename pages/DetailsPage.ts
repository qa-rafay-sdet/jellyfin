import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class DetailsPage extends BasePage {
  readonly playButton: Locator;
  // The year has no role or label, and the title also contains it,
  // so read it from its own field in the info row under the title.
  readonly year: Locator;

  constructor(page: Page) {
    super(page);
    this.playButton = this.main.getByRole('button', { name: 'Play', exact: true }).first();
    this.year = this.main.locator('.itemMiscInfo-primary .mediaInfoItem').first();
  }

  title(name: string): Locator {
    return this.main.getByRole('heading', { level: 1, name, exact: true });
  }
}
