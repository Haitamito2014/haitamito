import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "./env";

/** Remplaçable par un adaptateur S3 : garder ces trois méthodes. */
export interface Storage {
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
}

const KEY = /^[0-9a-f-]{36}\/[a-z0-9]{24}\.(webp|mp3)$/;
export const isStorageKey = (key: string) => KEY.test(key);

class DiskStorage implements Storage {
  private file(key: string) {
    if (!isStorageKey(key)) throw new Error("Clé de fichier invalide");
    return path.join(/* turbopackIgnore: true */ path.resolve(env.storageDir), key);
  }
  async put(key: string, data: Buffer) {
    const file = this.file(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data);
  }
  async get(key: string) {
    try {
      return await readFile(this.file(key));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  }
  async delete(key: string) {
    await rm(this.file(key), { force: true });
  }
}

export const storage: Storage = new DiskStorage();
