import { test, expect } from '../fixtures';
import { UserSchema } from '../../api/schemas';
import { env } from '../../config/env';
import { uniqueName, unknownId } from '../../test-data/ids';

test.describe('API users', () => {
  test('JF-15 current user is the admin from .env', async ({ admin }) => {
    const response = await admin.api.me();
    expect(response.status()).toBe(200);

    const me = UserSchema.parse(await response.json());
    expect(me.Name).toBe(env.username);
    expect(me.Policy.IsAdministrator).toBe(true);
  });

  test('JF-16 admin can create and delete a user', async ({ admin }) => {
    const name = uniqueName('jf_test');

    const created = await admin.api.createUser(name, 'Test!pass123');
    expect(created.status()).toBe(200);
    const user = UserSchema.parse(await created.json());
    expect(user.Name).toBe(name);
    expect(user.Policy.IsAdministrator).toBe(false);

    try {
      const listed = UserSchema.array().parse(await (await admin.api.users()).json());
      expect(listed.map((u) => u.Name)).toContain(name);
    } finally {
      // Delete inside finally so a failed check above doesn't leave the user behind.
      const deleted = await admin.api.deleteUser(user.Id);
      expect(deleted.status()).toBe(204);
    }

    const after = UserSchema.array().parse(await (await admin.api.users()).json());
    expect(after.map((u) => u.Name)).not.toContain(name);
    expect((await admin.api.deleteUser(user.Id)).status()).toBe(404);
  });

  test('JF-17 duplicate username is rejected', async ({ admin, tempUser }) => {
    const response = await admin.api.createUser(tempUser.user.Name, 'Another!pass1');
    expect(response.status()).toBe(400);
  });

  test('JF-18 non-admin cannot create users', async ({ tempUser }) => {
    const response = await tempUser.api.createUser(uniqueName('jf_test'), 'Test!pass123');
    expect(response.status()).toBe(403);
  });

  // Non-admins can list every user (Jellyfin shows them on the login screen),
  // so check what they can change, not what they can see. The target is a
  // throwaway user, never the real admin.
  test('JF-19 non-admin cannot delete another user', async ({ admin, tempUser }) => {
    const created = await admin.api.createUser(uniqueName('jf_test'), 'Test!pass123');
    const target = UserSchema.parse(await created.json());

    try {
      const response = await tempUser.api.deleteUser(target.Id);
      expect(response.status()).toBe(403);
      expect((await admin.api.user(target.Id)).status()).toBe(200);
    } finally {
      await admin.api.deleteUser(target.Id);
    }
  });

  test('JF-20 unknown user ID returns 404', async ({ admin }) => {
    const response = await admin.api.user(unknownId());
    expect(response.status()).toBe(404);
  });

  test('JF-21 deleted user loses access', async ({ admin, tempUser }) => {
    expect((await tempUser.api.me()).status()).toBe(200);

    await admin.api.deleteUser(tempUser.user.Id);

    expect((await tempUser.api.me()).status()).toBe(401);
  });
});
