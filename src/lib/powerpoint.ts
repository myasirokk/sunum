import PptxGenJS from "pptxgenjs";
import type { Slide, Layer } from "@/types/slide";
import { source, textOf } from "./layers";

const W = 1280,
  H = 720;
const px = 96;
function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  return ctx;
}
function readImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.referrerPolicy = "no-referrer";
    if (url.startsWith("https:")) image.crossOrigin = "anonymous";
    const timeout = setTimeout(() => {
      image.src = "";
      resolve(null);
    }, 6000);
    image.onload = () => {
      clearTimeout(timeout);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timeout);
      resolve(null);
    };
    image.src = url;
  });
}
async function landscape(stage: Element | null) {
  const svg = stage?.querySelector("svg")?.cloneNode(true);
  if (!(svg instanceof SVGElement)) return null;
  svg.setAttribute("width", String(W));
  svg.setAttribute("height", String(H));
  return readImage(
    "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg)),
  );
}
function shade(ctx: CanvasRenderingContext2D, slide: Slide) {
  const grad = ctx.createLinearGradient(0, 0, ctx.canvas.width, 0);
  const plum = slide.theme === "plum";
  grad.addColorStop(0, plum ? "#220e33" : "#041623");
  grad.addColorStop(0.5, plum ? "#320f3ddb" : "#091b2ed9");
  grad.addColorStop(1, "#00000000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
function weather(ctx: CanvasRenderingContext2D, effect: Layer["motion"]) {
  ctx.save();
  ctx.scale(ctx.canvas.width / W, ctx.canvas.height / H);
  if (effect === "clouds") {
    for (const [x, y] of [
      [1060, 160],
      [830, 233],
      [700, 104],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(5, 1);
      const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 55);
      cloud.addColorStop(0, "#ffffffb3");
      cloud.addColorStop(1, "#ffffff00");
      ctx.fillStyle = cloud;
      ctx.fillRect(-55, -55, 110, 110);
      ctx.restore();
    }
  }
  if (effect === "snow") {
    ctx.fillStyle = "#ffffffcd";
    for (let i = 1; i <= 85; i++) {
      ctx.beginPath();
      ctx.arc(
        (i * 479) % W,
        (i * i * 53) % H,
        1 + (i % 4) * 0.55,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.restore();
}
function visual(l: Layer, img: HTMLImageElement, s: Slide) {
  const ctx = surface(
    Math.max(1, Math.round(l.w)),
    Math.max(1, Math.round(l.h)),
  );
  const ratio = (l.fit === "cover" ? Math.max : Math.min)(
    l.w / img.naturalWidth,
    l.h / img.naturalHeight,
  );
  const w = img.naturalWidth * ratio,
    h = img.naturalHeight * ratio;
  ctx.drawImage(img, (l.w - w) / 2, (l.h - h) / 2, w, h);
  if (l.role === "image") shade(ctx, s);
  return ctx.canvas.toDataURL("image/png");
}
export async function exportPowerPoint(slides: Slide[], root: HTMLElement) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "AI Presentation Studio";
  pptx.title = slides[0]?.title || "Sunum";
  const missed = new Set<number>();
  for (const [index, s] of slides.entries()) {
    const slide = pptx.addSlide();
    const scene = await landscape(root.children.item(index));
    const bg = s.background;
    const ctx = surface(W, H);
    ctx.fillStyle = bg.type === "black" ? "#000000" : bg.color;
    if (bg.type === "gradient") {
      const g = ctx.createLinearGradient(140, -140, 1140, 860);
      g.addColorStop(0, bg.color);
      g.addColorStop(1, bg.end);
      ctx.fillStyle = g;
    }
    ctx.fillRect(0, 0, W, H);
    if (bg.type === "landscape" && scene) {
      ctx.drawImage(scene, 0, 0, W, H);
      shade(ctx, s);
    }
    slide.addImage({
      data: ctx.canvas.toDataURL("image/jpeg", 0.94),
      x: 0,
      y: 0,
      w: W / px,
      h: H / px,
    });
    const overlay = (
      motion: Layer["motion"],
      box: {
        x: number;
        y: number;
        w: number;
        h: number;
        transparency?: number;
      },
    ) => {
      if (motion !== "snow" && motion !== "clouds") return;
      const top = surface(W, H);
      weather(top, motion);
      slide.addImage({ ...box, data: top.canvas.toDataURL("image/png") });
    };
    for (const l of s.layers) {
      const transparency = Math.round((1 - l.opacity) * 100);
      const box = {
        x: l.x / px,
        y: l.y / px,
        w: l.w / px,
        h: l.h / px,
        rotate: (l.rotation + 360) % 360,
      };
      const color = l.color.slice(1);
      if (l.type === "text") {
        slide.addText(textOf(l), {
          ...box,
          fontFace: "Arial",
          fontSize: l.size * 0.73,
          color,
          transparency,
          margin: 0,
          bold: l.bold,
          align: l.align,
          valign: "top",
          paraSpaceAfter: 0,
          fit: "shrink",
        });
      } else if (l.type === "shape") {
        slide.addShape(
          l.shape === "ellipse" ? pptx.ShapeType.ellipse : pptx.ShapeType.rect,
          {
            ...box,
            fill: { color, transparency },
            line: { transparency: 100 },
          },
        );
      } else {
        const url = source(s, l);
        const image =
          l.type === "scene" ? scene : url ? await readImage(url) : null;
        if (image)
          slide.addImage({ ...box, data: visual(l, image, s), transparency });
        else missed.add(index + 1);
      }
      overlay(l.motion, { ...box, transparency });
    }
    overlay(s.overlay ?? s.animation, { x: 0, y: 0, w: W / px, h: H / px });
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: 12.4,
      y: 6.88,
      w: 0.6,
      h: 0.3,
      color: "FFFFFF",
      margin: 0,
      fontSize: 12,
    });
    const credits = [s.credit, ...s.layers.map((l) => l.credit)].filter(
      (c) => !!c,
    );
    if (credits.length)
      slide.addText(
        credits.map((c) => ({
          text: c.label + "  ",
          options: { hyperlink: { url: c.url } },
        })),
        {
          x: 0.93,
          y: 7.15,
          w: 11,
          h: 0.22,
          color: "FFFFFF",
          fontSize: 9,
          fit: "shrink",
        },
      );
  }
  await pptx.writeFile({ fileName: "sunum.pptx", compression: true });
  return [...missed];
}
