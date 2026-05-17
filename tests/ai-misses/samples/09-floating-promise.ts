/**
 * AI miss #09 — fetch without await in async function.
 */
export async function notifyAll(urls: string[]): Promise<void> {
  for (const url of urls) {
    fetch(url); // BUG: R8 — floating promise
  }
}
