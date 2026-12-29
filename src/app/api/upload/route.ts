import sharp from "sharp";
import {
  boundedBody,
  rateLimit,
  withMobileCors,
  mobileOptions,
} from "@/lib/http";
import { maxUpload, mediaBudget } from "@/types/slide";

export const runtime = "nodejs";
function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export const OPTIONS = mobileOptions;
export async function POST(req: Request) {
  return withMobileCors(req, await handle(req));
}
async function handle(req: Request) {
  const blocked = await rateLimit(req, "upload", 30);
  if (blocked) return blocked;
  const type = req.headers.get("content-type") || "";
  if (!/^multipart\/form-data;/i.test(type))
    return fail("Form verisi bekleniyor.", 415);
  try {
    const bytes = await boundedBody(req, maxUpload + 16384);
    if (!bytes) return fail("Dosya en fazla 5 MB olabilir.", 413);
    const form = await new Response(bytes, {
      headers: { "content-type": type },
    }).formData();
    const file = form.get("file");
    const field = form.get("field") ?? "imageUrl";
    if (field !== "logoUrl" && field !== "imageUrl")
      return fail("Geçersiz alan.");
    if (
      !(file instanceof File) ||
      !file.size ||
      form.getAll("file").length !== 1
    )
      return fail("Tek görsel seçin.");
    if (file.size > maxUpload)
      return fail("Dosya en fazla 5 MB olabilir.", 413);
    const data = Buffer.from(await file.arrayBuffer());
    // Check magic bytes before invoking a decoder, especially for vector input.
    const format = data
      .subarray(0, 8)
      .equals(Buffer.from("89504e470d0a1a0a", "hex"))
      ? "png"
      : data.subarray(0, 3).toString("hex") === "ffd8ff"
        ? "jpeg"
        : data.toString("ascii", 0, 4) === "RIFF" &&
            data.toString("ascii", 8, 12) === "WEBP"
          ? "webp"
          : null;
    if (!format || file.type !== "image/" + format)
      return fail("Geçerli bir PNG, JPG veya WebP seçin.", 415);
    const photo = sharp(data, {
      limitInputPixels: 25000000,
      failOn: "warning",
    });
    const info = await photo.metadata();
    if (info.format !== format || (info.pages ?? 1) > 1)
      return fail("Yalnızca sabit görseller desteklenir.", 415);
    // Re-encode one frame, discarding original metadata and file name.
    let previousSize = Infinity;
    for (const width of field === "logoUrl"
      ? [600, 384, 224, 128]
      : [1920, 1440, 1024, 720, 480, 320]) {
      const size = Math.min(width, Math.max(info.width, info.height));
      if (size === previousSize) continue;
      previousSize = size;
      const { data: pixels, info: frame } = await photo
        .clone()
        .rotate()
        .resize(width, width, { fit: "inside", withoutEnlargement: true })
        .raw()
        .toBuffer({ resolveWithObject: true });
      for (const quality of [82, 68, 55]) {
        const output = await sharp(pixels, { raw: frame })
          .webp({ quality })
          .toBuffer();
        if (output.length <= mediaBudget[field]) {
          return Response.json(
            { url: "data:image/webp;base64," + output.toString("base64") },
            { headers: { "Cache-Control": "no-store" } },
          );
        }
      }
    }
    return fail("Daha küçük bir görsel seçin.", 413);
  } catch {
    return fail("Görsel okunamadı. En fazla 25 megapiksel kullanın.", 422);
  }
}
