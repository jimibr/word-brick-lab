import type { BrickDefinition } from "../domain/types";
import { MAX_PREVIEW_BRICKS } from "../domain/limits";

export function selectPreviewBricks(bricks: BrickDefinition[]) {
  const valid = bricks.filter((b) => b.lengthMm && !b.errors.length);
  return { bricks: valid.slice(0, MAX_PREVIEW_BRICKS), total: valid.length };
}
