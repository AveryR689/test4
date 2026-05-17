import { appendFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export type AnnotationLabel = "noise";

export interface Annotation {
  findingId: string;
  label: AnnotationLabel;
  createdAt: string;
  note?: string;
}

const ANNOTATIONS_DIR = ".flow-sentinel";
const ANNOTATIONS_FILE = "annotations.jsonl";

function annotationsPath(cwd: string): string {
  return join(cwd, ANNOTATIONS_DIR, ANNOTATIONS_FILE);
}

export async function loadAnnotations(cwd: string): Promise<Annotation[]> {
  try {
    const raw = await readFile(annotationsPath(cwd), "utf8");
    const lines = raw.split("\n").filter((l) => l.trim());
    return lines.map((line) => JSON.parse(line) as Annotation);
  } catch {
    return [];
  }
}

export async function addAnnotation(
  cwd: string,
  annotation: Omit<Annotation, "createdAt"> & { createdAt?: string },
): Promise<void> {
  const dir = join(cwd, ANNOTATIONS_DIR);
  await mkdir(dir, { recursive: true });
  const entry: Annotation = {
    ...annotation,
    createdAt: annotation.createdAt ?? new Date().toISOString(),
  };
  await appendFile(
    annotationsPath(cwd),
    `${JSON.stringify(entry)}\n`,
    "utf8",
  );
}

export function noiseFindingIds(annotations: Annotation[]): Set<string> {
  const ids = new Set<string>();
  for (const a of annotations) {
    if (a.label === "noise") ids.add(a.findingId);
  }
  return ids;
}

export function filterNoiseFindings<T extends { id: string }>(
  items: T[],
  noiseIds: Set<string>,
): T[] {
  if (noiseIds.size === 0) return items;
  return items.filter((f) => !noiseIds.has(f.id));
}
