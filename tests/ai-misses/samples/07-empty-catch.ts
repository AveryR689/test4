/**
 * AI miss #07 — Errors swallowed silently.
 */
export async function saveReport(data: unknown): Promise<void> {
  try {
    await fetch("/api/report", {
      method: "POST",
      body: JSON.stringify(data),
    });
  } catch (e) {
    // BUG: R6 — empty catch
  }
}
