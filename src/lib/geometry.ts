import { clamp, W, H } from "./layers";
import type { Layer } from "@/types/slide";

export const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
export type Grip = (typeof handles)[number] | "move" | "rotate";
type Point = { x: number; y: number };
export type Gesture = { start: Point; layer: Layer; grip: Grip; pid: number };
export type Guides = { x?: number; y?: number };
const rotate = (x: number, y: number, a: number) => ({
  x: x * Math.cos(a) - y * Math.sin(a),
  y: x * Math.sin(a) + y * Math.cos(a),
});
function anchors(l: Layer, key: "x" | "y") {
  const a = (l.rotation * Math.PI) / 180;
  const center = l[key] + (key === "x" ? l.w : l.h) / 2;
  const side =
    (Math.abs(Math.cos(a)) * (key === "x" ? l.w : l.h) +
      Math.abs(Math.sin(a)) * (key === "x" ? l.h : l.w)) /
    2;
  return [center - side, center, center + side];
}
export function transform(
  g: Gesture,
  point: Point,
  others: Layer[],
  threshold: number,
  shift: boolean,
) {
  const { layer: l, grip, start } = g;
  const dx = point.x - start.x,
    dy = point.y - start.y,
    a = (l.rotation * Math.PI) / 180;
  const cx = l.x + l.w / 2,
    cy = l.y + l.h / 2;
  const guides: Guides = {};
  const next = { ...l };
  if (grip === "rotate") {
    const angle = (p: Point) => Math.atan2(p.y - cy, p.x - cx);
    const deg = l.rotation + ((angle(point) - angle(start)) * 180) / Math.PI;
    next.rotation = (shift ? Math.round(deg / 15) * 15 : Math.round(deg)) % 360;
  } else if (grip === "move") {
    next.x += dx;
    next.y += dy;
    for (const key of ["x", "y"] as const) {
      const extent = key === "x" ? W : H;
      const targets = [
        0,
        extent / 2,
        extent,
        ...others.filter((o) => o.id !== l.id).flatMap((o) => anchors(o, key)),
      ];
      let min = threshold,
        delta = 0;
      for (const v of anchors(next, key))
        for (const t of targets) {
          if (Math.abs(t - v) < min) {
            min = Math.abs(t - v);
            delta = t - v;
            guides[key] = t;
          }
        }
      next[key] += delta;
    }
  } else {
    // Work in the initial local axes to keep the opposite corner stationary.
    const du = rotate(dx, dy, -a);
    const sx = grip.includes("e") ? 1 : grip.includes("w") ? -1 : 0;
    const sy = grip.includes("s") ? 1 : grip.includes("n") ? -1 : 0;
    next.w = clamp(l.w + sx * du.x, 4, W * 2);
    next.h = clamp(l.h + sy * du.y, 4, H * 2);
    const offset = rotate(
      (sx * (next.w - l.w)) / 2,
      (sy * (next.h - l.h)) / 2,
      a,
    );
    next.x = cx + offset.x - next.w / 2;
    next.y = cy + offset.y - next.h / 2;
  }
  next.x = clamp(next.x, -next.w + 4, W - 4);
  next.y = clamp(next.y, -next.h + 4, H - 4);
  return { next, guides };
}
