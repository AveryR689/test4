/**
 * AI miss #06 — Node sync FS inside async handler.
 */
import { readFileSync } from "node:fs";

export async function loadConfig(path: string): Promise<string> {
  return readFileSync(path, "utf8"); // BUG: R5 — blocks event loop
}
