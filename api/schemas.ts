import { z } from 'zod';

// Shapes of the Jellyfin responses the tests rely on. Extra fields are allowed,
// so a new field in a Jellyfin update won't break tests; a missing or wrongly
// typed field will.
const jellyfinId = z.string().regex(/^[0-9a-f]{32}$/, 'expected a 32-character Jellyfin ID');

export const UserSchema = z.object({
  Name: z.string().min(1),
  Id: jellyfinId,
  ServerId: z.string().min(1),
  HasPassword: z.boolean(),
  Policy: z.object({
    IsAdministrator: z.boolean(),
    IsDisabled: z.boolean(),
  }),
});

export const AuthResultSchema = z.object({
  User: UserSchema,
  AccessToken: z.string().min(1),
  ServerId: z.string().min(1),
});

export const ItemSchema = z.object({
  Name: z.string().min(1),
  Id: jellyfinId,
  Type: z.string(),
  ProductionYear: z.number().int().optional(),
  RunTimeTicks: z.number().int().positive().optional(),
});

export const ItemsResultSchema = z.object({
  Items: z.array(ItemSchema),
  TotalRecordCount: z.number().int().nonnegative(),
  StartIndex: z.number().int().nonnegative(),
});

export type User = z.infer<typeof UserSchema>;
export type Item = z.infer<typeof ItemSchema>;
