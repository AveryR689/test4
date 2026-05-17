import Parser from "tree-sitter";
import TypeScript from "tree-sitter-typescript";
import { ParseError } from "../errors.js";

const parser = new Parser();
parser.setLanguage(TypeScript.typescript);

export type SyntaxNode = Parser.SyntaxNode;

export function isAnalyzablePath(filePath: string): boolean {
  return /\.(tsx?|jsx?)$/i.test(filePath);
}

export function parseSource(source: string, filePath: string): SyntaxNode {
  try {
    const tree = parser.parse(source);
    if (tree.rootNode.hasError) {
      throw new ParseError(filePath, "syntax tree contains errors");
    }
    return tree.rootNode;
  } catch (err) {
    if (err instanceof ParseError) throw err;
    throw new ParseError(
      filePath,
      err instanceof Error ? err.message : String(err),
    );
  }
}
