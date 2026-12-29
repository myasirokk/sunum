import { z } from "zod";
import { https } from "@/types/slide";

const photo = z.object({
  imageUrl: https,
  credit: z.object({ label: z.string().max(240), url: https }),
});
async function get(url: string, headers: Record<string, string> = {}) {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(4000),
    cache: "no-store",
  });
  if (!response.ok) throw Error("Media unavailable");
  return response.json();
}

export async function searchMedia(query: string) {
  const q = encodeURIComponent(query);
  const key = process.env.UNSPLASH_ACCESS_KEY;
  const providers = [
    async () => {
      if (!key) return;
      const data = await get(
        "https://api.unsplash.com/search/photos?orientation=landscape&per_page=1&query=" +
          q,
        { Authorization: "Client-ID " + key },
      );
      const item = data.results[0];
      const url = new URL(item.user.links.html);
      url.searchParams.set("utm_source", "ai_presentation_studio");
      url.searchParams.set("utm_medium", "referral");
      return {
        imageUrl: item.urls.regular,
        credit: { label: item.user.name + " · Unsplash", url: url.href },
      };
    },
    async () => {
      const data = await get(
        "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url%7Cmime&iiurlwidth=1400&gsrsearch=" +
          q,
        { "User-Agent": "PresentationStudio/1.0 (Next.js media search)" },
      );
      for (const page of data.query.pages) {
        const info = page.imageinfo?.[0];
        if (/^image\/(jpeg|png|webp)$/.test(info?.mime))
          return {
            imageUrl: info.thumburl || info.url,
            credit: {
              label: "Wikimedia Commons · Kaynak ve lisans",
              url: info.descriptionurl,
            },
          };
      }
    },
    async () => {
      const data = await get(
        "https://api.openverse.org/v1/images/?mature=false&page_size=1&q=" + q,
      );
      const item = data.results[0];
      return {
        imageUrl: item.url,
        credit: {
          label: [item.creator, item.license, "Openverse"]
            .filter(Boolean)
            .join(" · "),
          url: item.foreign_landing_url,
        },
      };
    },
  ];
  for (const provider of providers) {
    try {
      const result = photo.safeParse(await provider());
      if (result.success) return result.data;
    } catch {
      /* Skip unavailable sources without exposing API errors. */
    }
  }
  return null;
}
