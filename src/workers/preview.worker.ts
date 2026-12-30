/// <reference lib="webworker" />
import type { BufferGeometry } from "three";
import { MAX_PREVIEW_BRICKS, MAX_PREVIEW_BYTES } from "../domain/limits";
import {
  createBrickMeshes,
  disposeBrickMeshes,
  initializeGeometry,
} from "../geometry/createBrick";
import type {
  PreviewGeometry,
  PreviewRequest,
  PreviewResponse,
} from "./preview-protocol";

self.onmessage = async ({ data }: MessageEvent<PreviewRequest>) => {
  try {
    if (!data.bricks.length || data.bricks.length > MAX_PREVIEW_BRICKS)
      throw new RangeError("Too many preview bricks");
    await initializeGeometry();
    const transfer: Transferable[] = [];
    let bytes = 0;
    function serialize(geometry: BufferGeometry): PreviewGeometry {
      const positions = geometry.getAttribute("position").array as Float32Array;
      const normals = geometry.getAttribute("normal").array as Float32Array;
      bytes += positions.byteLength + normals.byteLength;
      if (bytes > MAX_PREVIEW_BYTES)
        throw new RangeError("Preview exceeds the safe size limit");
      transfer.push(
        positions.buffer as ArrayBuffer,
        normals.buffer as ArrayBuffer,
      );
      return { positions, normals };
    }
    const models = data.bricks.map((brick) => {
      const meshes = createBrickMeshes(brick, data.settings);
      try {
        return {
          id: brick.id,
          body: serialize(meshes.body),
          text: serialize(meshes.text),
        };
      } finally {
        disposeBrickMeshes(meshes);
      }
    });
    self.postMessage({ models } satisfies PreviewResponse, { transfer });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : "Preview failed",
    } satisfies PreviewResponse);
  }
};
