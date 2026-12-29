import { requestSchema } from "@/types/slide";
import { runAgent } from "@/lib/agent";
import {
  boundedBody,
  rateLimit,
  withMobileCors,
  mobileOptions,
} from "@/lib/http";

export const OPTIONS = mobileOptions;
export async function POST(req: Request) {
  return withMobileCors(req, await handle(req));
}
async function handle(req: Request) {
  const blocked = await rateLimit(req, "agent", 20);
  if (blocked) return blocked;
  if (!req.headers.get("content-type")?.includes("application/json"))
    return Response.json({ error: "JSON bekleniyor." }, { status: 415 });
  const raw = await boundedBody(req, 4 * 1024 * 1024).catch(() => null);
  if (!raw)
    return Response.json({ error: "İstek çok büyük." }, { status: 413 });
  const input = requestSchema.safeParse(
    await new Response(raw).json().catch(() => null),
  );
  if (!input.success)
    return Response.json(
      { error: "Komut veya slayt geçersiz." },
      { status: 400 },
    );
  try {
    return Response.json(await runAgent(input.data));
  } catch {
    return Response.json({ error: "Komut uygulanamadı." }, { status: 500 });
  }
}
