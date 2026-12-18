import fs from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/lib/env";
import type {
  CallSession,
  CandidateProfile,
  HrScreeningReport,
} from "@/types/candidate";

export interface StoreSchema {
  candidates: CandidateProfile[];
  sessions: CallSession[];
  reports: HrScreeningReport[];
}

const EMPTY_STORE: StoreSchema = {
  candidates: [],
  sessions: [],
  reports: [],
};

/**
 * Lightweight JSON-file persistence layer.
 * Uses a serialized write queue so concurrent webhook/API mutations stay consistent.
 * Swap this repository implementation for Postgres/Prisma in production.
 */
class JsonStoreRepository {
  private writeQueue: Promise<void> = Promise.resolve();

  private get filePath(): string {
    return getEnv().dataStorePath;
  }

  async read(): Promise<StoreSchema> {
    try {
      const raw = await fs.readFile(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as Partial<StoreSchema>;
      return {
        candidates: parsed.candidates ?? [],
        sessions: parsed.sessions ?? [],
        reports: parsed.reports ?? [],
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return structuredClone(EMPTY_STORE);
      }
      throw err;
    }
  }

  async mutate<T>(updater: (store: StoreSchema) => T | Promise<T>): Promise<T> {
    let result!: T;
    this.writeQueue = this.writeQueue.then(async () => {
      const store = await this.read();
      result = await updater(store);
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      await fs.writeFile(tmpPath, JSON.stringify(store, null, 2), "utf-8");
      await fs.rename(tmpPath, this.filePath);
    });
    await this.writeQueue;
    return result;
  }
}

export const jsonStore = new JsonStoreRepository();
