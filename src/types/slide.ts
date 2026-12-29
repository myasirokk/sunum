import { z } from "zod";

export const animation = z.enum(["none", "snow", "clouds", "fade"]);
export const content = z.object({
  title: z.string().trim().min(1).max(90),
  bullets: z.array(z.string().trim().min(1).max(110)).max(5),
});
export const https = z.url({ protocol: /^https$/ }).max(2048);
export const maxUpload = 5 * 1024 * 1024;
export const mediaBudget = { logoUrl: 48 * 1024, imageUrl: 180 * 1024 };
export const mediaUrl = (field: keyof typeof mediaBudget) =>
  z.union([
    z
      .string()
      .max(23 + Math.ceil(mediaBudget[field] / 3) * 4)
      .regex(/^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+={0,2}$/),
    https,
  ]);
export const styleFields = {
  theme: z.string().trim().min(1).max(60).optional(),
  layout: z.string().trim().min(1).max(60).optional(),
  overlay: animation.optional(),
};
export const legacySchema = content.extend({
  aspectRatio: z.literal("16:9"),
  logoUrl: mediaUrl("logoUrl").optional(),
  imageUrl: mediaUrl("imageUrl").optional(),
  credit: z.object({ label: z.string().max(240), url: https }).optional(),
  animation,
  ...styleFields,
});
export const color = z.string().regex(/^#[0-9a-f]{6}$/i);
export const backgroundSchema = z.object({
  type: z.enum(["landscape", "color", "gradient", "black"]),
  color,
  end: color,
});
export const layerType = z.enum(["text", "image", "logo", "shape", "scene"]);
export const layerSchema = z.object({
  id: z.string().min(1).max(120),
  type: layerType,
  role: z.enum(["title", "bullets", "image", "logo", "accent"]).optional(),
  x: z.number().min(-2560).max(2560),
  y: z.number().min(-1440).max(1440),
  w: z.number().min(4).max(2560),
  h: z.number().min(4).max(1440),
  rotation: z.number().min(-360).max(360),
  opacity: z.number().min(0).max(1),
  zIndex: z.number().int(),
  locked: z.boolean(),
  motion: animation,
  text: z.string().max(20000).optional(),
  src: mediaUrl("imageUrl").optional(),
  color: color.default("#ffffff"),
  size: z.number().min(6).max(300).default(40),
  bold: z.boolean().default(false),
  align: z.enum(["left", "center", "right"]).default("left"),
  shape: z.enum(["rect", "ellipse"]).default("rect"),
  fit: z.enum(["contain", "cover"]).default("contain"),
  credit: legacySchema.shape.credit,
});
export type Layer = z.infer<typeof layerSchema>;
export type Background = z.infer<typeof backgroundSchema>;
export type LegacySlide = z.infer<typeof legacySchema>;
// Optional only at the persistence boundary. The editor always receives Slide.
export const slideSchema = legacySchema.extend({
  background: backgroundSchema.optional(),
  layers: z
    .array(layerSchema)
    .refine((ls) => {
      const roles = ls.flatMap((l) => (l.role ? [l.role] : []));
      return (
        new Set(ls.map((l) => l.id)).size === ls.length &&
        new Set(roles).size === roles.length &&
        ls.every(
          (l) =>
            !l.role ||
            l.type ===
              (
                {
                  title: "text",
                  bullets: "text",
                  image: "image",
                  logo: "logo",
                  accent: "shape",
                } as const
              )[l.role],
        )
      );
    })
    .optional(),
});
export type SlideInput = z.infer<typeof slideSchema>;
export type Slide = LegacySlide & { background: Background; layers: Layer[] };
export const deckSchema = z
  .object({
    slides: z.array(slideSchema).min(1).max(12),
    index: z.number().int().nonnegative(),
  })
  .refine((v) => v.index < v.slides.length);
// The model can request properties, never markup, local media or executable code.
export const canvasTool = z.object({
  slide: z.number().int().min(1).max(12).optional(),
  id: z.string().min(1).max(120).optional(),
  op: z.enum([
    "edit",
    "add",
    "copy",
    "duplicate",
    "delete",
    "front",
    "back",
    "up",
    "down",
    "background",
  ]),
  type: z.enum(["shape", "scene", "text"]).optional(),
  patch: layerSchema
    .omit({
      id: true,
      type: true,
      role: true,
      src: true,
      credit: true,
      zIndex: true,
    })
    .extend({
      color,
      size: layerSchema.shape.size.removeDefault(),
      bold: z.boolean(),
      align: layerSchema.shape.align.removeDefault(),
      shape: layerSchema.shape.shape.removeDefault(),
      fit: layerSchema.shape.fit.removeDefault(),
    })
    .partial()
    .optional(),
  background: backgroundSchema.optional(),
});
export type CanvasTool = z.infer<typeof canvasTool>;
const viewLayer = layerSchema
  .omit({ src: true, credit: true })
  .extend({ text: z.string().max(180).optional() });
export const requestSchema = z
  .object({
    selected: z.string().max(120).optional(),
    canvas: z
      .array(
        z.object({ background: backgroundSchema, layers: z.array(viewLayer) }),
      )
      .max(12)
      .optional(),
    slides: z.array(legacySchema).min(1).max(12),
    index: z.number().int().nonnegative(),
    prompt: z.string().trim().min(1).max(1800),
  })
  .refine((v) => v.index < v.slides.length);
export type AgentRequest = z.infer<typeof requestSchema>;
