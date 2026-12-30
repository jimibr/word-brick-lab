import { describe, expect, it } from "vitest";
import {
  MAX_BRICK_TEXT,
  MAX_EXPORT_BYTES,
  MAX_PLATE_STL_BYTES,
  MAX_PREVIEW_BRICKS,
} from "../domain/limits";
import { emptyProject, fromKit, refresh, sentence } from "../domain/project";
import { assertPrintableBrick, ExportBudget, stlBytes } from "./budget";
import { selectPreviewBricks } from "./preview";

describe("geometry resource limits", () => {
  it("counts identical STL copies toward the aggregate export budget", () => {
    const budget = new ExportBudget(300);
    budget.reserve(100, 3);
    expect(() => budget.reserve(1)).toThrow(/safe size limit/);
    expect(() => new ExportBudget().reserve(MAX_EXPORT_BYTES, 2)).toThrow(
      /safe size limit/,
    );
  });
  it("rejects oversized plates before cloning and merging their geometry", () => {
    const triangles = Math.floor((MAX_PLATE_STL_BYTES - 84) / 50);
    expect(() => new ExportBudget().reservePlate(triangles)).not.toThrow();
    expect(() => new ExportBudget().reservePlate(triangles + 1)).toThrow(
      /Print plate/,
    );
  });
  it("rejects unsafe byte counts and accepts the STL header and triangle sizes", () => {
    expect(stlBytes(2)).toBe(184);
    expect(() => stlBytes(Number.MAX_SAFE_INTEGER)).toThrow();
    expect(() => new ExportBudget().reserve(NaN)).toThrow();
    expect(() => new ExportBudget().reserve(1, -1)).toThrow();
  });
  it("rejects giant tokens before generating their outlines", () => {
    const project = emptyProject();
    const token = "W".repeat(MAX_BRICK_TEXT + 1);
    const derived = refresh({
      ...project,
      sentences: [sentence(token, project)],
    });
    expect(derived.bricks[0]).toMatchObject({
      studs: null,
      lengthMm: null,
      errors: ["Text is too long for a brick"],
    });
    expect(() =>
      assertPrintableBrick({ ...fromKit("to-be").bricks[0]!, text: token }),
    ).toThrow();
  });
  it("bounds preview size without removing bricks from the project", () => {
    const sample = fromKit("to-be").bricks.find((b) => b.studs)!;
    const bricks = Array.from({ length: 60 }, (_, i) => ({
      ...sample,
      id: `brick-${i}`,
    }));
    const preview = selectPreviewBricks([
      { ...sample, errors: ["invalid"] },
      ...bricks,
    ]);
    expect(preview.total).toBe(60);
    expect(preview.bricks).toEqual(bricks.slice(0, MAX_PREVIEW_BRICKS));
    expect(bricks).toHaveLength(60);
  });
});
