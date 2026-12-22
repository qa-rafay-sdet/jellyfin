import { test, expect } from '../fixtures';
import { movies, allTitles } from '../../test-data/movies';

test.describe('Movies library', () => {
  test('JF-04 library lists exactly the sample movies', async ({ libraryPage }) => {
    await libraryPage.goto();

    await expect.poll(() => libraryPage.movieTitles()).toEqual(allTitles);
  });

  for (const movie of movies) {
    test(`JF-05 details page shows title and year for ${movie.title}`, async ({
      libraryPage,
      detailsPage,
    }) => {
      await libraryPage.goto();
      await libraryPage.openMovie(movie.title);

      await expect(detailsPage.title(movie.title)).toBeVisible();
      await expect(detailsPage.year).toHaveText(String(movie.year));
      await expect(detailsPage.playButton).toBeVisible();
    });
  }
});
