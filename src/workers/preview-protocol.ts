import type { BrickDefinition, GeometrySettings } from "../domain/types";

export type PreviewRequest = {
  bricks: BrickDefinition[];
  settings: GeometrySettings;
};
export type PreviewGeometry = {
  positions: Float32Array;
  normals: Float32Array;
};
export type PreviewModel = {
  id: string;
  body: PreviewGeometry;
  text: PreviewGeometry;
};
export type PreviewResponse = { models: PreviewModel[] } | { error: string };
