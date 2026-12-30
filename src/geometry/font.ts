import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import fontJson from "three/examples/fonts/helvetiker_bold.typeface.json";
export const bundledFont = new FontLoader().parse(fontJson);
export const printableText = (text: string) => text.replaceAll("’", "'");
export function unsupportedGlyphs(text: string) {
  const glyphs = (bundledFont.data as { glyphs: Record<string, unknown> })
    .glyphs;
  return [
    ...new Set(
      [...printableText(text)].filter((char) => char !== "\n" && !glyphs[char]),
    ),
  ];
}
export function measureTextWidth(text: string, fontSize: number) {
  const shapes = bundledFont.generateShapes(printableText(text), fontSize);
  let min = Infinity,
    max = -Infinity;
  for (const shape of shapes) {
    const { shape: outline, holes } = shape.extractPoints(8);
    for (const contour of [outline, ...holes])
      for (const point of contour) {
        const x = Math.fround(point.x);
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
  }
  return Number.isFinite(min) ? max - min : 0;
}
