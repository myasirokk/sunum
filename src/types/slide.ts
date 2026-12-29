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
export const slideSchema = content.extend({
  aspectRatio: z.literal("16:9"),
  logoUrl: mediaUrl("logoUrl").optional(),
  imageUrl: mediaUrl("imageUrl").optional(),
  credit: z.object({ label: z.string().max(240), url: https }).optional(),
  animation,
  ...styleFields,
});
export type Slide = z.infer<typeof slideSchema>;
export const deckSchema = z
  .object({
    slides: z.array(slideSchema).min(1).max(12),
    index: z.number().int().nonnegative(),
  })
  .refine((v) => v.index < v.slides.length);
export const requestSchema = deckSchema.safeExtend({
  prompt: z.string().trim().min(1).max(1800),
});
export type AgentRequest = z.infer<typeof requestSchema>;
