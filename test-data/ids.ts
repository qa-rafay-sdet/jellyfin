import { randomUUID } from 'node:crypto';

// A well-formed Jellyfin ID that matches nothing. Don't use all zeros:
// Jellyfin treats that as "empty" and returns the root "Media Folders" item.
export function unknownId(): string {
  return randomUUID().replace(/-/g, '');
}

// A unique name, so parallel runs never collide.
export function uniqueName(prefix: string): string {
  return `${prefix}_${Date.now()}_${randomUUID().slice(0, 6)}`;
}
