import {
  W,
  H,
  makeLayer,
  addLayer,
  updateLayer,
  reorder,
  copyAcross,
  clamp,
  attach,
  textOf,
} from "./layers";
import type { Layer, Slide, CanvasTool } from "@/types/slide";

export type Frame = { slides: Slide[]; index: number; id: string };
export type Action =
  | { op: "add"; layer: Layer }
  | { op: "edit"; id: string; patch: Partial<Layer> }
  | {
      op: "up" | "down" | "front" | "back" | "delete" | "copy" | "duplicate";
      id: string;
    }
  | { op: "slide"; patch: Partial<Slide> }
  | { op: "attach"; type: "logo" | "image"; url: string };
export function apply(frame: Frame, action: Action): Frame {
  const { slides, index } = frame;
  let id = frame.id;
  const s = slides[index];
  let next = s;
  switch (action.op) {
    case "slide":
      next = { ...s, ...action.patch };
      break;
    case "attach": {
      next = attach(s, action.type, action.url, id);
      id =
        next.layers.find((l) => !s.layers.some((o) => o.id === l.id))?.id ?? id;
      break;
    }
    case "add":
      next = addLayer(s, action.layer);
      id = action.layer.id;
      break;
    case "edit":
      next = updateLayer(s, action.id, action.patch);
      id = action.id;
      break;
    case "copy":
      return { ...frame, slides: copyAcross(slides, index, action.id) };
    case "duplicate": {
      const l = s.layers.find((l) => l.id === action.id);
      if (!l || l.locked) return frame;
      const src =
        l.role === "image" ? s.imageUrl : l.role === "logo" ? s.logoUrl : l.src;
      return apply(frame, {
        op: "add",
        layer: makeLayer(l.type, {
          ...l,
          id: crypto.randomUUID(),
          role: undefined,
          text: l.role === "bullets" ? textOf(l) : l.text,
          src,
          credit: l.role === "image" ? s.credit : l.credit,
          x: Math.min(l.x + 24, W - 20),
          y: Math.min(l.y + 24, H - 20),
        }),
      });
    }
    default:
      next = reorder(s, action.id, action.op);
      id = action.op === "delete" ? "" : action.id;
  }
  return next === s
    ? frame
    : { slides: slides.map((v, i) => (i === index ? next : v)), index, id };
}
const lower = (s: string) => s.toLocaleLowerCase("tr-TR");
export function command(frame: Frame, input: string): Frame | null {
  let current = frame;
  for (const sentence of input
    .split(/[;\n]+/)
    .map((t) => t.trim())
    .filter(Boolean)) {
    const target = sentence.match(
      /^(\d+)\.?\s*(?:slayta|slaytta|sayfaya|sayfada)\s+/iu,
    );
    const index = target ? +target[1] - 1 : current.index;
    const s = current.slides[index];
    if (!s) return null;
    const raw = sentence.slice(target?.[0].length || 0);
    const cmd = lower(raw),
      bg = s.background;
    const named = cmd.match(/^(?:katman\s+(\d+)|([\wçğıöşü]+))\s+/u);
    const name = named?.[2];
    const role = name?.startsWith("başlı")
      ? "title"
      : name?.startsWith("madde")
        ? "bullets"
        : name?.startsWith("logo")
          ? "logo"
          : name?.startsWith("görsel")
            ? "image"
            : null;
    const active = named?.[1]
      ? s.layers[+named[1] - 1]
      : role
        ? s.layers.find((l) => l.role === role)
        : s.layers.find((l) => l.id === current.id);
    const base = { ...current, index, id: active?.id || "" };
    const arg = cmd.replace(
      /^(?:seçili(?: katmanı)?|katman\s+\d+|başlı[kğ]ı?|maddeler[i]?|logoyu|logo|görseli?)\s+/u,
      "",
    );
    const numbers = arg.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    const [x, y] = numbers;
    const hex = cmd.match(/#[\da-f]{6}/g);
    const add = raw.match(/^metin ekle\s*:?\s*(.*)/iu);
    if (add)
      current = apply(base, {
        op: "add",
        layer: makeLayer("text", {
          text: (add[1] || "Yeni metin").slice(0, 20000),
        }),
      });
    else if (/^(?:şekil|daire|dikdörtgen|sahne) ekle/.test(cmd))
      current = apply(base, {
        op: "add",
        layer: makeLayer(cmd.startsWith("sahne") ? "scene" : "shape", {
          shape: cmd.startsWith("daire") ? "ellipse" : "rect",
          color: hex?.[0] || "#fb923c",
        }),
      });
    else if (
      /^(?:arka plan|zemin|siyah sahne)/.test(cmd) &&
      (/siyah|manzara/.test(cmd) || hex)
    ) {
      current = apply(base, {
        op: "slide",
        patch: {
          background: {
            type: cmd.includes("siyah")
              ? "black"
              : cmd.includes("manzara")
                ? "landscape"
                : hex?.[1]
                  ? "gradient"
                  : "color",
            color: hex?.[0] ?? bg.color,
            end: hex?.[1] ?? bg.end,
          },
        },
      });
    } else {
      if (!active) return null;
      const id = active.id;
      const op = {
        "öne getir": "front",
        "arkaya gönder": "back",
        "bir öne": "up",
        "bir arkaya": "down",
        sil: "delete",
        çoğalt: "duplicate",
        "tüm sayfalara kopyala": "copy",
        "tüm slaytlara kopyala": "copy",
      } as const;
      let patch: Partial<Layer>;
      if (Object.hasOwn(op, arg)) {
        current = apply(base, { op: op[arg as keyof typeof op], id });
        continue;
      }
      if (arg === "kilitle" || arg === "kilidi aç")
        patch = { locked: arg === "kilitle" };
      else if (arg === "ortala")
        patch = { x: (W - active.w) / 2, y: (H - active.h) / 2 };
      else if (/^(?:renk|rengi) /.test(arg) && hex) patch = { color: hex[0] };
      else if (arg === "kalın" || arg === "normal")
        patch = { bold: arg === "kalın" };
      else if (
        arg === "sola hizala" ||
        arg === "sağa hizala" ||
        arg === "ortaya hizala"
      )
        patch = {
          align: arg.startsWith("sol")
            ? "left"
            : arg.startsWith("sağ")
              ? "right"
              : "center",
        };
      else if (/^hareket /.test(arg))
        patch = {
          motion: arg.includes("kar")
            ? "snow"
            : arg.includes("bulut")
              ? "clouds"
              : arg.includes("fade")
                ? "fade"
                : "none",
        };
      else if (/^metin\s*:/.test(arg) && active.type === "text")
        patch = { text: raw.slice(raw.indexOf(":") + 1).trim() };
      else if (x === undefined) return null;
      else if (arg.includes("döndür") || arg.startsWith("açı"))
        patch = { rotation: x % 360 };
      else if (arg.startsWith("boyut") && y !== undefined)
        patch = { w: clamp(x, 4, 2560), h: clamp(y, 4, 1440) };
      else if (/^(taşı|konum)/.test(arg) && y !== undefined)
        patch = {
          x: clamp(x, -active.w + 4, W - 4),
          y: clamp(y, -active.h + 4, H - 4),
        };
      else if (arg.includes("opaklık"))
        patch = { opacity: clamp(x / 100, 0, 1) };
      else if (arg.includes("punto")) patch = { size: clamp(x, 6, 300) };
      else if (/sağa|sola|aşağı|yukarı/.test(arg))
        patch = {
          x: clamp(
            active.x +
              (arg.includes("sağa") ? x : arg.includes("sola") ? -x : 0),
            4 - active.w,
            W - 4,
          ),
          y: clamp(
            active.y +
              (arg.includes("aşağı") ? x : arg.includes("yukarı") ? -x : 0),
            4 - active.h,
            H - 4,
          ),
        };
      else return null;
      current = apply(base, { op: "edit", id, patch });
    }
  }
  return current;
}

export function applyTool(f: Frame, t: CanvasTool): Frame {
  const index = t.slide === undefined ? f.index : t.slide - 1;
  const s = f.slides[index];
  if (!s) return f;
  const id = t.id ?? (index === f.index ? f.id : "");
  const base = { ...f, index, id };
  if (t.op === "background")
    return t.background
      ? apply(base, { op: "slide", patch: { background: t.background } })
      : f;
  if (t.op === "add")
    return t.type
      ? apply(base, { op: "add", layer: makeLayer(t.type, t.patch) })
      : f;
  const l = s.layers.find((l) => l.id === id);
  if (!l || (l.locked && !(t.op === "edit" && t.patch?.locked === false)))
    return f;
  if (t.op === "edit")
    return t.patch ? apply(base, { op: "edit", id, patch: t.patch }) : f;
  return apply(base, { op: t.op, id });
}
