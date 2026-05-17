import { describe, expect, it } from "vitest";
import {
  collectStatements,
  getFunctionBodies,
  isTerminatorStatement,
} from "../src/cfg/builder.js";
import { parseSource } from "../src/parse/treesitter.js";

describe("CFG spike", () => {
  it("linearizes try/finally with return and finds terminator", () => {
    const source = `
function spike(x: number) {
  try {
    if (x < 0) return -1;
    return x;
  } finally {
    cleanup();
  }
}
`;
    const root = parseSource(source, "spike.ts");
    const bodies = getFunctionBodies(root);
    expect(bodies.length).toBeGreaterThan(0);

    const outer = bodies[0]!;
    const stmts = collectStatements(outer);
    expect(stmts.some((s) => s.node.type === "try_statement")).toBe(true);

    const tryNode = stmts.find((s) => s.node.type === "try_statement")!.node;
    const tryBody = tryNode.childForFieldName("body");
    expect(tryBody).toBeTruthy();
    const tryStmts = collectStatements(tryBody!);
    const returns = tryStmts.filter((s) => s.node.type === "return_statement");
    expect(returns.length).toBeGreaterThanOrEqual(1);
    expect(isTerminatorStatement(returns[0]!.node)).toBe(true);
  });
});
