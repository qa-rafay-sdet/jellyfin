import { test, expect } from '../fixtures';
import { AuthResultSchema } from '../../api/schemas';
import { env } from '../../config/env';

test.describe('API authentication', () => {
  test('JF-10 valid login returns a token and the user', async ({ anonApi }) => {
    const response = await anonApi.login(env.username, env.password);
    expect(response.status()).toBe(200);

    const body = AuthResultSchema.parse(await response.json());
    expect(body.User.Name).toBe(env.username);
  });

  test('JF-11 wrong password is rejected with 401', async ({ anonApi }) => {
    const response = await anonApi.login(env.username, 'wrong-password-123');
    expect(response.status()).toBe(401);
  });

  test('JF-12 unknown username is rejected with 401', async ({ anonApi }) => {
    const response = await anonApi.login('no_such_user_xyz', 'whatever');
    expect(response.status()).toBe(401);
  });

  test('JF-13 request without a token is rejected with 401', async ({ anonApi }) => {
    const response = await anonApi.me();
    expect(response.status()).toBe(401);
  });

  test('JF-14 request with an invalid token is rejected with 401', async ({ anonApi }) => {
    const response = await anonApi.withToken('not-a-real-token').me();
    expect(response.status()).toBe(401);
  });
});
