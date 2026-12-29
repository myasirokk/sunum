import {
  layerSchema,
  type Layer,
  type Slide,
  type SlideInput,
  type LegacySlide,
  type Background,
} from "@/types/slide";

export const W = 1280,
  H = 720;
export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
export const names = {
  text: "Metin",
  shape: "Şekil",
  image: "Görsel",
  logo: "Logo",
  scene: "Sahne",
};
export const label = (l: Layer) =>
  l.role === "title"
    ? "Başlık"
    : l.role === "bullets"
      ? "Maddeler"
      : l.role === "accent"
        ? "Vurgu"
        : l.text?.slice(0, 24) || names[l.type];
export const defaultBackground: Background = {
  type: "landscape",
  color: "#102339",
  end: "#7040cb",
};
export function backdrop(b: Background) {
  return b.type === "black"
    ? "#000000"
    : b.type === "gradient"
      ? "linear-gradient(135deg," + b.color + "," + b.end + ")"
      : b.color;
}
export const source = (s: Slide, l: Layer) =>
  l.role === "image" ? s.imageUrl : l.role === "logo" ? s.logoUrl : l.src;
export const textOf = (l: Layer) =>
  l.role === "bullets"
    ? (l.text || "")
        .split("\n")
        .filter(Boolean)
        .map((t) => "•  " + t)
        .join("\n")
    : l.text || "";
export function makeLayer(
  type: Layer["type"],
  patch: Partial<Layer> = {},
): Layer {
  const base = { x: 400, y: 285, w: 480, h: 150 };
  const defaults: Record<Layer["type"], Partial<Layer>> = {
    text: { text: "Yeni metin", bold: true, size: 46 },
    shape: { x: 480, w: 320, color: "#f59f58" },
    logo: { x: 990, y: 45, w: 225, h: 88 },
    image: { x: 660, y: 150, w: 540, h: 390, fit: "cover" },
    scene: { x: 0, y: 0, w: W, h: H, motion: "snow" },
  };
  return layerSchema.parse({
    ...base,
    rotation: 0,
    opacity: 1,
    zIndex: 0,
    locked: false,
    motion: "none",
    ...defaults[type],
    ...patch,
    type,
    id: patch.id ?? crypto.randomUUID(),
  });
}
export const ordered = (layers: Layer[]) =>
  layers.map((l, zIndex) => (l.zIndex === zIndex ? l : { ...l, zIndex }));
export function migrateSlide(v: SlideInput): Slide {
  const background = v.background ?? { ...defaultBackground };
  if (v.layers)
    return {
      ...v,
      background,
      layers: ordered([...v.layers].sort((a, b) => a.zIndex - b.zIndex)),
    };
  const layers: Layer[] = [];
  const titleSize = v.title.length > 48 ? 46 : v.title.length > 26 ? 60 : 76;
  const titleHeight =
    Math.ceil(v.title.length / Math.floor(815 / (titleSize * 0.55))) *
      titleSize *
      1.17 +
    10;
  const bodySize =
    v.bullets.join("").length > 300
      ? 18
      : v.bullets.join("").length > 160
        ? 22
        : 26;
  const bodyHeight = Math.max(
    46,
    v.bullets.reduce(
      (sum, b) =>
        sum +
        Math.ceil(b.length / Math.floor(780 / (bodySize * 0.56))) *
          bodySize *
          1.35,
      0,
    ) + 12,
  );
  const top = Math.max(
    72,
    Math.round(
      (v.layout === "bottom" ? 630 : 360) -
        (titleHeight + bodyHeight + 20) * (v.layout === "bottom" ? 1 : 0.5),
    ),
  );
  if (v.imageUrl)
    layers.push(
      makeLayer("image", {
        id: "image",
        role: "image",
        x: 0,
        y: 0,
        w: W,
        h: H,
      }),
    );
  layers.push(
    makeLayer("shape", {
      id: "accent",
      role: "accent",
      x: 90,
      y: top - 26,
      w: 64,
      h: 6,
      color: "#fdba74",
    }),
  );
  layers.push(
    makeLayer("text", {
      id: "title",
      role: "title",
      x: 90,
      y: top,
      w: 866,
      h: titleHeight,
      text: v.title,
      size: titleSize,
    }),
  );
  if (v.bullets.length)
    layers.push(
      makeLayer("text", {
        id: "bullets",
        role: "bullets",
        x: 90,
        y: top + titleHeight + 18,
        w: 875,
        h: bodyHeight,
        text: v.bullets.join("\n"),
        size: bodySize,
        bold: false,
      }),
    );
  if (v.logoUrl) layers.push(makeLayer("logo", { id: "logo", role: "logo" }));
  return { ...v, background, layers: ordered(layers) };
}

export function syncSlide(s: Slide, layers: Layer[]): Slide {
  const find = (role: Layer["role"]) => layers.find((l) => l.role === role);
  const title = find("title"),
    bullets = find("bullets");
  return {
    ...s,
    layers: ordered(layers),
    title: (title?.text?.trim() || "Başlıksız").slice(0, 90),
    bullets: (bullets?.text ?? "")
      .split("\n")
      .map((b) => b.trim().slice(0, 110))
      .filter(Boolean)
      .slice(0, 5),
    imageUrl: find("image") ? s.imageUrl : undefined,
    credit: s.credit,
    logoUrl: find("logo") ? s.logoUrl : undefined,
  };
}
export function updateLayer(
  s: Slide,
  id: string,
  patch: Partial<Layer>,
): Slide {
  const current = s.layers.find((l) => l.id === id);
  if (!current) return s;
  if (current.locked && patch.locked !== false) return s;
  const next = layerSchema.parse({
    ...current,
    ...(current.locked ? { locked: false } : patch),
    id,
    type: current.type,
    role: current.role,
  });
  return syncSlide(
    s,
    s.layers.map((l) => (l === current ? next : l)),
  );
}
export function addLayer(s: Slide, l: Layer) {
  return syncSlide(s, [...s.layers, l]);
}
export function reorder(
  s: Slide,
  id: string,
  move: "up" | "down" | "front" | "back" | "delete",
) {
  const layers = s.layers.slice();
  const i = layers.findIndex((l) => l.id === id);
  if (i < 0 || layers[i].locked) return s;
  const [l] = layers.splice(i, 1);
  if (move !== "delete")
    layers.splice(
      move === "front"
        ? layers.length
        : move === "back"
          ? 0
          : Math.max(0, i + (move === "up" ? 1 : -1)),
      0,
      l,
    );
  return syncSlide(
    move === "delete" && l.role === "image" ? { ...s, credit: undefined } : s,
    layers,
  );
}
export function copyAcross(slides: Slide[], index: number, id: string) {
  const s = slides[index],
    l = s.layers.find((t) => t.id === id);
  if (!l || l.locked) return slides;
  return slides.map((v, i) => {
    if (i === index) return v;
    const copy = makeLayer(l.type, {
      ...l,
      id: crypto.randomUUID(),
      role: undefined,
      text: l.role === "bullets" ? textOf(l) : l.text,
      src: source(s, l),
      credit: l.role === "image" ? s.credit : l.credit,
    });
    return addLayer(v, copy);
  });
}

export function attach(
  s: Slide,
  type: "image" | "logo",
  url: string,
  id?: string,
  credit?: Slide["credit"],
) {
  const selected = s.layers.find((l) => l.id === id && l.type === type);
  if (selected?.locked) return s;
  const key = type === "logo" ? "logoUrl" : "imageUrl";
  if (selected && !selected.role)
    return updateLayer(s, selected.id, { src: url, credit });
  if (!selected && s.layers.some((l) => l.role === type))
    return addLayer(s, makeLayer(type, { src: url, credit }));
  const next = { ...s, [key]: url, ...(type === "image" ? { credit } : {}) };
  if (selected) return next;
  const layer = makeLayer(type, {
    role: type,
    ...(type === "image" ? { x: 0, y: 0, w: W, h: H } : {}),
  });
  return syncSlide(
    next,
    type === "image" ? [layer, ...s.layers] : [...s.layers, layer],
  );
}

// Merge v3 agent deltas into existing bindings, never reconstruct unrelated layers.
export function mergeAgent(
  s: Slide,
  previous: LegacySlide,
  reply: LegacySlide,
): Slide {
  let result: Slide = {
    ...s,
    theme: reply.theme,
    animation: reply.animation,
    overlay: reply.overlay,
    layout: reply.layout,
  };
  for (const role of ["title", "bullets"] as const) {
    if (JSON.stringify(reply[role]) === JSON.stringify(previous[role]))
      continue;
    const text = role === "title" ? reply.title : reply.bullets.join("\n");
    const l = result.layers.find((l) => l.role === role);
    if (l) result = updateLayer(result, l.id, { text });
    else if (text) result = addLayer(result, makeLayer("text", { text, role }));
  }
  for (const type of ["image", "logo"] as const) {
    const key = type === "image" ? "imageUrl" : "logoUrl";
    const url = reply[key];
    if (url && url !== previous[key])
      result = attach(
        result,
        type,
        url,
        result.layers.find((l) => l.role === type)?.id,
        type === "image" ? reply.credit : undefined,
      );
  }
  return result;
}
