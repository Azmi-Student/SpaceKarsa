import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { getServerEnv } from "@/lib/env";

const DEFAULT_UPLOAD_DIR = "storage/uploads";

function resolveStoragePath(key: string): string {
  // Upload directory is runtime data outside the bundle, so skip file tracing.
  const root = path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    getServerEnv().UPLOAD_DIR ?? DEFAULT_UPLOAD_DIR,
  );
  const target = path.resolve(/*turbopackIgnore: true*/ root, key);

  if (!target.startsWith(root + path.sep)) {
    throw new Error("Invalid storage key");
  }

  return target;
}

export async function saveStoredFile(
  key: string,
  data: Uint8Array,
): Promise<void> {
  const target = resolveStoragePath(key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
}

export async function readStoredFile(key: string): Promise<Buffer> {
  return readFile(resolveStoragePath(key));
}

export async function deleteStoredFile(key: string): Promise<void> {
  await rm(resolveStoragePath(key), { force: true });
}

export async function deleteStoredDirectory(key: string): Promise<void> {
  await rm(resolveStoragePath(key), { recursive: true, force: true });
}
