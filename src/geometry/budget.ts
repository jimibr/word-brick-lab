import {
  MAX_BRICK_TEXT,
  MAX_EXPORT_BYTES,
  MAX_PLATE_STL_BYTES,
} from "../domain/limits";
import type { BrickDefinition } from "../domain/types";

export function assertPrintableBrick(brick: BrickDefinition) {
  if (
    !brick.text ||
    brick.text.length > MAX_BRICK_TEXT ||
    !Number.isInteger(brick.studs) ||
    brick.studs! < 2 ||
    brick.studs! > 16 ||
    brick.widthMm !== 15.8 ||
    brick.lengthMm !== 8 * brick.studs! - 0.2 ||
    brick.errors.length
  )
    throw new RangeError("Invalid or oversized brick");
}

export function stlBytes(triangles: number) {
  if (
    !Number.isSafeInteger(triangles) ||
    triangles < 0 ||
    triangles > (Number.MAX_SAFE_INTEGER - 84) / 50
  ) {
    throw new RangeError("Invalid triangle count");
  }
  return 84 + 50 * triangles;
}

export class ExportBudget {
  private bytes = 0;
  constructor(private readonly maxBytes = MAX_EXPORT_BYTES) {}

  reserve(bytes: number, copies = 1) {
    if (
      !Number.isSafeInteger(bytes) ||
      bytes < 0 ||
      !Number.isSafeInteger(copies) ||
      copies < 0 ||
      bytes * copies > this.maxBytes - this.bytes
    ) {
      throw new RangeError(
        "Export exceeds the safe size limit. Split the set into smaller projects.",
      );
    }
    this.bytes += bytes * copies;
  }

  reservePlate(triangles: number) {
    const bytes = stlBytes(triangles);
    if (bytes > MAX_PLATE_STL_BYTES)
      throw new RangeError(
        "Print plate exceeds the safe size limit. Use a smaller print bed or split the set.",
      );
    this.reserve(bytes);
  }
}
