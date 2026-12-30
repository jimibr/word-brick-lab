import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  BrickDefinition,
  GeometrySettings,
  Locale,
} from "../domain/types";
import { BODY_HEIGHT } from "../geometry/dimensions";
import { GEOMETRY_TIMEOUT_MS } from "../domain/limits";
import { selectPreviewBricks } from "../geometry/preview";
import type {
  PreviewModel,
  PreviewResponse,
} from "../workers/preview-protocol";
function Controls({ extent, single }: { extent: number; single: boolean }) {
  const { camera, gl } = useThree();
  const ref = useRef<OrbitControls | null>(null);
  useFrame(() => ref.current?.update());
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    ref.current = controls;
    controls.enableDamping = true;
    controls.minDistance = 15;
    controls.maxDistance = Math.max(250, extent * 4);
    controls.enablePan = false;
    const zoom = single ? 0.82 : 1;
    camera.position.set(
      extent * 0.85 * zoom,
      extent * 1.35 * zoom,
      extent * 1.45 * zoom,
    );
    controls.target.set(0, 0, 0);
    controls.update();
    return () => {
      ref.current = null;
      controls.dispose();
    };
  }, [camera, gl, extent, single]);
  return null;
}
function Model({
  brick,
  model,
  x,
  z,
}: {
  brick: BrickDefinition;
  model: PreviewModel;
  x: number;
  z: number;
}) {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[x, -BODY_HEIGHT / 2, z]}>
      <mesh castShadow>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[model.body.positions, 3]}
          />
          <bufferAttribute
            attach="attributes-normal"
            args={[model.body.normals, 3]}
          />
        </bufferGeometry>
        <meshStandardMaterial color={brick.bodyColor} roughness={0.5} />
      </mesh>
      <mesh castShadow>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[model.text.positions, 3]}
          />
          <bufferAttribute
            attach="attributes-normal"
            args={[model.text.normals, 3]}
          />
        </bufferGeometry>
        <meshStandardMaterial color={brick.textColor} roughness={0.4} />
      </mesh>
    </group>
  );
}
export function BrickPreview({
  brick,
  bricks,
  settings,
  locale = "en",
}: {
  brick?: BrickDefinition;
  bricks?: BrickDefinition[];
  settings: GeometrySettings;
  locale?: Locale;
}) {
  const preview = useMemo(
    () => selectPreviewBricks(bricks ?? (brick ? [brick] : [])),
    [brick, bricks],
  );
  const items = useMemo(() => {
    const source = preview.bricks;
    const rows: { brick: BrickDefinition; x: number; z: number }[][] = [[]];
    let width = 0;
    source.forEach((b) => {
      if (width && width + b.lengthMm! + 5 > 140) {
        rows.push([]);
        width = 0;
      }
      rows[rows.length - 1]!.push({
        brick: b,
        x: width + b.lengthMm! / 2,
        z: 0,
      });
      width += b.lengthMm! + 5;
    });
    return rows.flatMap((row, i) => {
      const last = row[row.length - 1];
      const half = last ? (last.x + last.brick.lengthMm! / 2) / 2 : 0;
      return row.map((item) => ({
        ...item,
        x: item.x - half,
        z: (i - (rows.length - 1) / 2) * 24,
      }));
    });
  }, [preview]);
  const [result, setResult] = useState<{
    items: typeof items;
    settings: GeometrySettings;
    response: PreviewResponse;
  }>();
  useEffect(() => {
    if (!items.length) return;
    let worker: Worker | undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (response: PreviewResponse) => {
      if (cancelled) return;
      cancelled = true;
      clearTimeout(timer);
      worker?.terminate();
      setResult({ items, settings, response });
    };
    try {
      worker = new Worker(
        new URL("../workers/preview.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.onmessage = ({ data }: MessageEvent<PreviewResponse>) =>
        finish(data);
      worker.onerror = (event) => {
        event.preventDefault();
        finish({ error: "Preview failed" });
      };
      worker.onmessageerror = () => finish({ error: "Preview failed" });
      timer = setTimeout(
        () => finish({ error: "Preview timed out" }),
        GEOMETRY_TIMEOUT_MS,
      );
      worker.postMessage({ bricks: items.map((item) => item.brick), settings });
    } catch {
      timer = setTimeout(() => finish({ error: "Preview unavailable" }), 0);
    }
    return () => {
      cancelled = true;
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [items, settings]);
  const response =
    result?.items === items && result.settings === settings
      ? result.response
      : undefined;
  const models = response && "models" in response ? response.models : undefined;
  const extent = Math.max(
    bricks ? 55 : 24,
    ...items.map(
      (i) =>
        Math.max(Math.abs(i.x) + i.brick.lengthMm! / 2, Math.abs(i.z) + 12) * 2,
    ),
  );
  if (!items.length)
    return (
      <div className="empty-preview">
        {locale === "cs"
          ? "Napište větu nebo vyberte sadu. Zde se objeví vaše kostky."
          : "Write a sentence or choose a set to see your bricks."}
      </div>
    );
  return (
    <div
      className="canvas-wrap"
      data-ready={!!models}
      data-preview-count={items.length}
      role="img"
      aria-label={
        locale === "cs"
          ? "Interaktivní 3D náhled kostek"
          : "Interactive 3D brick preview"
      }
    >
      {models && (
        <Canvas
          style={{ height: "calc(100% - 32px)" }}
          shadows
          camera={{ position: [45, 55, 65], fov: 38, far: 5000 }}
          gl={{ antialias: true }}
        >
          <color attach="background" args={["#eee8fb"]} />
          <hemisphereLight args={["#ffffff", "#9284a6", 1.8]} />
          <directionalLight position={[30, 70, 40]} intensity={2.3} />
          {items.map((item, index) => (
            <Model key={item.brick.id} {...item} model={models[index]!} />
          ))}
          <Controls extent={extent} single={!bricks} />
        </Canvas>
      )}
      {!response && (
        <div className="scene-loading" role="status">
          {locale === "cs" ? "Připravuji 3D náhled…" : "Preparing 3D preview…"}
        </div>
      )}
      {response && "error" in response && (
        <div className="scene-loading" role="alert">
          {locale === "cs"
            ? "3D náhled se nepodařilo připravit. Zkuste menší sadu."
            : "Could not prepare the 3D preview. Try a smaller set."}
        </div>
      )}
      <div className="view-hint">
        {preview.total > items.length && (
          <span>
            {locale === "cs"
              ? `Náhled ${items.length} z ${preview.total} kostek. `
              : `Previewing ${items.length} of ${preview.total} bricks. `}
          </span>
        )}
        {locale === "cs"
          ? "Tažením otáčejte · kolečkem přibližujte"
          : "Drag to rotate · scroll to zoom"}
      </div>
    </div>
  );
}
