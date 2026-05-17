import { addAnnotation } from "../annotate/store.js";
import { FlowSentinelError } from "../errors.js";

export interface AnnotateCommandOptions {
  cwd: string;
  findingId: string;
  label: string;
  note?: string;
}

export async function runAnnotateCommand(
  options: AnnotateCommandOptions,
): Promise<number> {
  if (options.label !== "noise") {
    throw new FlowSentinelError(
      "INVALID_LABEL",
      `unknown label "${options.label}"; supported: noise`,
    );
  }

  if (!/^[a-f0-9]{16}$/i.test(options.findingId)) {
    throw new FlowSentinelError(
      "INVALID_FINDING_ID",
      `finding id must be a 16-char hex hash, got "${options.findingId}"`,
    );
  }

  await addAnnotation(options.cwd, {
    findingId: options.findingId,
    label: "noise",
    note: options.note,
  });

  console.log(`annotated ${options.findingId} as noise`);
  return 0;
}
