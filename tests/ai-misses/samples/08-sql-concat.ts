/**
 * AI miss #08 — SQL injection via string concat.
 */
export function findUser(db: { query: (sql: string) => unknown }, userId: string) {
  const sql = "SELECT * FROM users WHERE id = " + userId; // BUG: R7
  return db.query(sql);
}
