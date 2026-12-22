import { test, expect } from '../fixtures';
import { ItemSchema, ItemsResultSchema } from '../../api/schemas';
import { movies } from '../../test-data/movies';
import { unknownId } from '../../test-data/ids';

test.describe('API items', () => {
  test('JF-22 movie list matches the sample movies', async ({ admin }) => {
    const response = await admin.api.movies(admin.user.Id);
    expect(response.status()).toBe(200);

    const body = ItemsResultSchema.parse(await response.json());
    expect(body.TotalRecordCount).toBe(movies.length);

    const actual = body.Items.map((i) => ({ title: i.Name, year: i.ProductionYear }));
    const expected = movies.map((m) => ({ title: m.title, year: m.year }));
    expect(actual).toEqual(expect.arrayContaining(expected));
    expect(actual).toHaveLength(expected.length);
  });

  test('JF-23 search term filters the movie list', async ({ admin }) => {
    const response = await admin.api.movies(admin.user.Id, 'two');
    const body = ItemsResultSchema.parse(await response.json());

    expect(body.Items.map((i) => i.Name)).toEqual(['Test Movie Two (2023)']);
  });

  test('JF-24 item by ID returns that movie', async ({ admin }) => {
    const list = ItemsResultSchema.parse(await (await admin.api.movies(admin.user.Id)).json());
    const first = list.Items[0];

    const response = await admin.api.item(first.Id, admin.user.Id);
    expect(response.status()).toBe(200);

    const item = ItemSchema.parse(await response.json());
    expect(item).toMatchObject({ Id: first.Id, Name: first.Name, Type: 'Movie' });
  });

  test('JF-25 unknown item ID returns 404', async ({ admin }) => {
    const response = await admin.api.item(unknownId(), admin.user.Id);
    expect(response.status()).toBe(404);
  });

  test('JF-26 malformed item ID returns 400', async ({ admin }) => {
    const response = await admin.api.item('not-a-valid-id', admin.user.Id);
    expect(response.status()).toBe(400);
  });

  test('JF-27 new non-admin user can see the movie library', async ({ tempUser }) => {
    const response = await tempUser.api.movies(tempUser.user.Id);
    const body = ItemsResultSchema.parse(await response.json());

    expect(body.TotalRecordCount).toBe(movies.length);
  });
});
