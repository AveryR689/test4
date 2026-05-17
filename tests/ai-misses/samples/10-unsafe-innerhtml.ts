/**
 * AI miss #10 — XSS via innerHTML (R9).
 */
export function renderUserBio(container: HTMLElement, bio: string): void {
  container.innerHTML = bio; // BUG: R9
}
