import PptxGenJS from "pptxgenjs";
import type { Slide } from "@/types/slide";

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
async function background(
  slide: Slide,
  stage: Element | null,
  photo: HTMLImageElement | null,
) {
  const ctx = surface(W, H);
  let image = photo;
  const svg = stage?.querySelector("svg")?.cloneNode(true);
  if (!image && svg instanceof SVGElement) {
    svg.setAttribute("width", String(W));
    svg.setAttribute("height", String(H));
    image = await readImage(
      "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(svg)),
    );
  }
  if (image) {
    const scale = Math.max(W / image.naturalWidth, H / image.naturalHeight);
    const w = image.naturalWidth * scale,
      h = image.naturalHeight * scale;
    ctx.drawImage(image, (W - w) / 2, (H - h) / 2, w, h);
  } else {
    ctx.fillStyle = "#17364b";
    ctx.fillRect(0, 0, W, H);
  }
  const effect = slide.overlay ?? slide.animation;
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
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  const plum = slide.theme === "plum";
  grad.addColorStop(0, plum ? "#220e33" : "#041623");
  grad.addColorStop(0.5, plum ? "#320f3ddb" : "#091b2ed9");
  grad.addColorStop(1, "#00000000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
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
  return ctx.canvas.toDataURL("image/jpeg", 0.93);
}

export async function exportPowerPoint(slides: Slide[], root: HTMLElement) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "AI Presentation Studio";
  pptx.title = slides[0]?.title || "Sunum";
  const missed: number[] = [];
  for (const [index, s] of slides.entries()) {
    const slide = pptx.addSlide();
    const stage = root.children.item(index);
    const [photo, logo] = await Promise.all([
      s.imageUrl ? readImage(s.imageUrl) : null,
      s.logoUrl ? readImage(s.logoUrl) : null,
    ]);
    if ((s.imageUrl && !photo) || (s.logoUrl && !logo)) missed.push(index + 1);
    slide.addImage({
      data: await background(s, stage, photo),
      x: 0,
      y: 0,
      w: W / px,
      h: H / px,
      altText: "Arka plan",
    });
    if (logo) {
      const scale = Math.min(
        (W * 0.2) / logo.naturalWidth,
        (H * 0.1) / logo.naturalHeight,
      );
      const w = logo.naturalWidth * scale,
        h = logo.naturalHeight * scale;
      const logoCanvas = surface(Math.ceil(w * 3), Math.ceil(h * 3));
      logoCanvas.drawImage(
        logo,
        0,
        0,
        logoCanvas.canvas.width,
        logoCanvas.canvas.height,
      );
      slide.addImage({
        data: logoCanvas.canvas.toDataURL("image/png"),
        x: (W * 0.95 - w) / px,
        y: (H * 0.07) / px,
        w: w / px,
        h: h / px,
        altText: "Logo",
      });
    }
    // Measure the print sheet to retain the selected layout while keeping text editable.
    const heading = stage?.querySelector("h1");
    if (!stage || !heading) {
      slide.addText(s.title, {
        x: 0.94,
        y: 1.4,
        w: 9,
        h: 1.8,
        fontFace: "Arial",
        fontSize: 34,
        bold: true,
        color: "FFFFFF",
        fit: "shrink",
      });
      if (s.bullets.length)
        slide.addText(s.bullets.map((b) => "•  " + b).join("\n"), {
          x: 0.94,
          y: 3.4,
          w: 9,
          h: 3.4,
          fontFace: "Arial",
          fontSize: 18,
          color: "FFFFFF",
          valign: "top",
          fit: "shrink",
        });
      continue;
    }
    const origin = stage.getBoundingClientRect();
    const box = (node: Element) => {
      const r = node.getBoundingClientRect();
      return {
        x: (r.left - origin.left) / px,
        y: (r.top - origin.top) / px,
        w: r.width / px,
        h: r.height / px,
      };
    };
    const accent = heading.previousElementSibling;
    if (accent?.hasAttribute("data-accent"))
      slide.addShape(pptx.ShapeType.rect, {
        ...box(accent),
        fill: { color: "FDBA74" },
        line: { transparency: 100 },
      });
    for (const el of stage.querySelectorAll("h1,li,small,.source-link")) {
      const title = el.tagName === "H1",
        credit = el.tagName === "A",
        bullet = el.tagName === "LI";
      const text = bullet
        ? "•  " + el.textContent?.slice(1)
        : el.textContent || "";
      const fontSize = parseFloat(getComputedStyle(el).fontSize) * 0.72;
      const rect = box(el);
      slide.addText(text, {
        ...rect,
        w: rect.w + 0.14,
        margin: 0,
        fontFace: "Arial",
        fontSize,
        bold: title,
        color: "FFFFFF",
        valign: "middle",
        fit: "shrink",
        paraSpaceAfter: 0,
        ...(credit && s.credit ? { hyperlink: { url: s.credit.url } } : {}),
      });
    }
  }
  await pptx.writeFile({ fileName: "sunum.pptx", compression: true });
  return missed;
}
