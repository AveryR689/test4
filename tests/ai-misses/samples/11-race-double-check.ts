/**
 * AI miss #11 — TOCTOU / check-then-act without lock (R11).
 */
let balance = 100;

export async function withdraw(amount: number): Promise<boolean> {
  if (balance >= amount) {
    await new Promise((r) => setTimeout(r, 10));
    balance -= amount; // BUG: race — two concurrent withdraws can overdraw
    return true;
  }
  return false;
}
