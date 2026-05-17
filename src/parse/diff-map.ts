import type { File } from "parse-diff";

export interface ChangedLineRange {
  filePath: string;
  /** 1-based inclusive line numbers in the working-tree file */
  changedLines: Set<number>;
}

export function extractChangedLines(file: File): ChangedLineRange | null {
  const filePath = file.to ?? file.from;
  if (file.deleted || !filePath) return null;

  const changedLines = new Set<number>();

  for (const chunk of file.chunks) {
    for (const change of chunk.changes) {
      if (change.type === "add") {
        changedLines.add(change.ln);
      } else if (change.type === "normal") {
        changedLines.add(change.ln2);
      }
    }
  }

  return { filePath, changedLines };
}

export function lineInChangedSet(
  line: number,
  changed: Set<number>,
): boolean {
  if (changed.size === 0) return true;
  return changed.has(line);
}

export function nodeTouchesChangedLines(
  startLine: number,
  endLine: number,
  changed: Set<number>,
): boolean {
  if (changed.size === 0) return true;
  for (let line = startLine; line <= endLine; line++) {
    if (changed.has(line)) return true;
  }
  return false;
}
