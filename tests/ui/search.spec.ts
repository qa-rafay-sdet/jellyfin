import { test, expect } from '../fixtures';

test.describe('Search', () => {
  test.beforeEach(async ({ searchPage }) => {
    await searchPage.goto();
  });

  // The page lists every movie as a suggestion before typing,
  // so check the exact result list to prove search filters.
  test('JF-06 search returns only the matching movie', async ({ searchPage }) => {
    await searchPage.search('Two');

    await expect.poll(() => searchPage.movieTitles()).toEqual(['Test Movie Two (2023)']);
  });

  test('JF-07 search is not case sensitive', async ({ searchPage }) => {
    await searchPage.search('three');

    await expect.poll(() => searchPage.movieTitles()).toEqual(['Test Movie Three (2022)']);
  });

  test('JF-08 search with no match shows a no results message', async ({ searchPage }) => {
    await searchPage.search('zzznomatch');

    await expect(searchPage.noResults('zzznomatch')).toBeVisible();
    await expect.poll(() => searchPage.movieTitles()).toEqual([]);
  });

  test('JF-09 clicking a result opens its details page', async ({ searchPage, detailsPage }) => {
    await searchPage.search('Two');
    await searchPage.openMovie('Test Movie Two (2023)');

    await expect(detailsPage.title('Test Movie Two (2023)')).toBeVisible();
  });
});
