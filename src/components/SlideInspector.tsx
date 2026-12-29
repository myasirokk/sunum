"use client";
import { apiUrl } from "@/lib/api-url";
import { useState } from "react";
import { maxUpload, mediaUrl, animation, type Slide } from "@/types/slide";

type Props = {
  slide: Slide;
  index: number;
  disabled: boolean;
  onChange: (patch: Partial<Slide>) => void;
  onUploading: (value: boolean) => void;
};

export default function SlideInspector({
  slide,
  index,
  disabled,
  onChange,
  onUploading,
}: Props) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  async function upload(field: "imageUrl" | "logoUrl", file: File) {
    if (disabled) return;
    setError("");
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > maxUpload ||
      !file.size
    ) {
      setError("En fazla 5 MB boyutunda PNG, JPG veya WebP seçin.");
      return;
    }
    const body = new FormData();
    body.append("file", file);
    body.append("field", field);
    onUploading(true);
    setPending(field);
    try {
      const res = await fetch(apiUrl("/api/upload"), { method: "POST", body });
      if (res.status === 413) {
        setError(
          "Yükleme boyut sınırı aşıldı. 4 MB veya daha küçük bir görsel deneyin.",
        );
        return;
      }
      const result = await res.json();
      if (!res.ok) {
        setError(result.error || "Yüklenemedi.");
        return;
      }
      const url = mediaUrl(field).parse(result.url);
      onChange(
        field === "imageUrl"
          ? { imageUrl: url, credit: undefined }
          : { logoUrl: url },
      );
    } catch {
      setError("Yükleme başarısız. Tekrar deneyin.");
    } finally {
      setPending("");
      onUploading(false);
    }
  }
  return (
    <aside className="inspector bg-white p-5 border-slate-200 border-t xl:border-t-0 xl:border-l xl:overflow-y-auto">
      <h2 className="mb-5 flex items-center justify-between font-semibold">
        Slaytı düzenle{" "}
        <span className="text-xs text-indigo-700 bg-indigo-50 rounded-md px-2 py-1">
          {index + 1}. slayt
        </span>
      </h2>
      <fieldset disabled={disabled} className="min-w-0 space-y-4">
        <label>
          Başlık
          <textarea
            aria-label="Başlık"
            rows={2}
            maxLength={90}
            value={slide.title}
            placeholder="Başlıksız"
            onChange={(e) =>
              onChange({ title: e.target.value.replace(/\n/g, " ") })
            }
            onBlur={() =>
              onChange({ title: slide.title.trim() || "Başlıksız" })
            }
          />
        </label>
        <label>
          Maddeler
          <textarea
            aria-label="Maddeler"
            rows={5}
            placeholder="Her satıra bir madde"
            value={slide.bullets.join("\n")}
            onChange={(e) =>
              onChange({
                bullets: e.target.value
                  .split("\n")
                  .slice(0, 5)
                  .map((s) => s.slice(0, 110)),
              })
            }
          />
          <small>5 satır · Her satır en fazla 110 karakter</small>
        </label>
        <label>
          Animasyon
          <select
            aria-label="Animasyon"
            value={slide.overlay ?? slide.animation}
            onChange={(e) =>
              onChange({
                animation: animation.parse(e.target.value),
                overlay: undefined,
              })
            }
          >
            <option value="none">Yok</option>
            <option value="snow">Kar</option>
            <option value="clouds">Bulutlar</option>
            <option value="fade">Belirme</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label>
            Tema
            <select
              value={slide.theme ?? "ocean"}
              onChange={(e) => onChange({ theme: e.target.value })}
            >
              <option value="ocean">Deniz</option>
              <option value="plum">Mürdüm</option>
            </select>
          </label>
          <label>
            Yerleşim
            <select
              value={slide.layout ?? "center"}
              onChange={(e) => onChange({ layout: e.target.value })}
            >
              <option value="center">Orta</option>
              <option value="bottom">Alt</option>
            </select>
          </label>
        </div>
        <div className="space-y-2 pt-4 border-t border-slate-200">
          {(["imageUrl", "logoUrl"] as const).map((field) => {
            const name = field === "imageUrl" ? "Fotoğraf" : "Logo";
            return (
              <div key={field} className="flex items-center gap-2">
                <label className="relative flex-1 cursor-pointer rounded-lg border border-dashed border-indigo-300 bg-indigo-50/60 p-3 text-center text-indigo-700 focus-within:ring-2">
                  {pending === field
                    ? "Yükleniyor…"
                    : name + (slide[field] ? " değiştir" : " yükle")}
                  <input
                    type="file"
                    className="sr-only"
                    aria-label={name + " yükle"}
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void upload(field, file);
                    }}
                  />
                </label>
                {slide[field] && (
                  <button
                    aria-label={name + " kaldır"}
                    onClick={() =>
                      onChange(
                        field === "imageUrl"
                          ? { imageUrl: undefined, credit: undefined }
                          : { logoUrl: undefined },
                      )
                    }
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
          <small>PNG, JPG, WebP · En fazla 5 MB</small>
          {error && (
            <p className="text-rose-700 text-sm" role="alert">
              {error}
            </p>
          )}
        </div>
      </fieldset>
    </aside>
  );
}
