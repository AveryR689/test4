import { lineInChangedSet } from "../parse/diff-map.js";

export function allLinesInSource(source: string): Set<number> {
  const lines = new Set<number>();
  const count = source.split("\n").length;
  for (let i = 1; i <= count; i++) lines.add(i);
  return lines;
}

export function touchesChangedLine(
  line: number,
  changedLines: Set<number>,
): boolean {
  return lineInChangedSet(line, changedLines);
}

export function lineMatchesAt(
  source: string,
  lineNum: number,
  re: RegExp,
): RegExpMatchArray | null {
  const line = source.split("\n")[lineNum - 1] ?? "";
  return line.match(re);
}
