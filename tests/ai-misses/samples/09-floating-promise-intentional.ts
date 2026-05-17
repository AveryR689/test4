/**
 * Intentional fire-and-forget — should NOT trigger R8 with void or comment.
 */
export async function sendBeacon(urls: string[]): Promise<void> {
  for (const url of urls) {
    void fetch(url); // intentional fire-and-forget
  }
}
