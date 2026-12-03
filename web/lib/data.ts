// Build-time data access for server components. The pipeline writes public/data/*.json;
// every page is pre-rendered from it, so this runs only during `next build`.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { z } from "zod";
import { type Dataset, DatasetSchemas } from "./schemas";

const DATA_DIR = join(process.cwd(), "public", "data");

type Key = keyof typeof DatasetSchemas;
const cache = new Map<Key, unknown>();

export function load<K extends Key>(key: K): z.infer<(typeof DatasetSchemas)[K]> {
  if (!cache.has(key)) {
    const raw: unknown = JSON.parse(readFileSync(join(DATA_DIR, `${key}.json`), "utf-8"));
    const parsed = DatasetSchemas[key].safeParse(raw);
    if (!parsed.success) {
      throw new Error(`public/data/${key}.json does not match the schema: ${parsed.error.message}`);
    }
    cache.set(key, parsed.data);
  }
  return cache.get(key) as z.infer<(typeof DatasetSchemas)[K]>;
}

export function dataset(): Dataset {
  return {
    years: load("years"),
    indicators: load("indicators"),
    terms: load("terms"),
    records: load("records"),
    reading: load("reading"),
    dinner: load("dinner"),
    meta: load("meta"),
  };
}
