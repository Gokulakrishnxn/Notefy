import type { EnvFile } from "@server/models";

/**
 * Presents an env file without its content, which has to be requested on its own.
 *
 * @param envFile the env file.
 * @returns the public attributes.
 */
export default function presentEnvFile(envFile: EnvFile) {
  return {
    id: envFile.id,
    name: envFile.name,
    environment: envFile.environment,
    collectionId: envFile.collectionId,
    createdAt: envFile.createdAt,
    updatedAt: envFile.updatedAt,
  };
}
