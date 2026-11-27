import { integrations } from "./env";

/**
 * Server-only helper checking whether Cloudinary storage credentials are configured.
 */
export function isCloudinaryConfigured(): boolean {
  return integrations().storage;
}
