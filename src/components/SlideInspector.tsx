"use client";
import { useState } from "react";
import { apiUrl } from "@/lib/api-url";
import {
  animation,
  mediaUrl,
  maxUpload,
  type Layer,
  type Slide,
} from "@/types/slide";
import { label, clamp, makeLayer, names } from "@/lib/layers";
import type { Action } from "@/lib/editor";

type Props = {
  slide: Slide;
  index: number;
  id: string;
  disabled: boolean;
  onSelect: (id: string) => void;
  act: (a: Action, group?: string) => void;
  onUploading: (v: boolean) => void;
};
export default function SlideInspector({
  slide,
  index,
  id,
  disabled,
  onSelect,
  act,
  onUploading,
}: Props) {
  const [error, setError] = useState("");
  const layer = slide.layers.find((l) => l.id === id);
  const bg = slide.background;
  const edit = (patch: Partial<Layer>, group?: string) =>
    act({ op: "edit", id, patch }, group);
  const background = (patch: Partial<Slide["background"]>) =>
    act({ op: "slide", patch: { background: { ...bg, ...patch } } });
  async function upload(type: "logo" | "image", file: File) {
    setError("");
    if (
      file.size > maxUpload ||
      file.size === 0 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setError("5 MB veya daha küçük PNG, JPG ya da WebP seçin.");
      return;
    }
    onUploading(true);
    const field = type === "logo" ? "logoUrl" : "imageUrl";
    const body = new FormData();
    body.append("file", file);
    body.append("field", field);
    try {
      const r = await fetch(apiUrl("/api/upload"), { method: "POST", body });
      if (r.status === 413) {
        setError("Daha küçük bir dosya seçin.");
        return;
      }
      const data = await r.json();
      if (!r.ok) {
        setError(data.error || "Yükleme başarısız.");
        return;
      }
      act({ op: "attach", type, url: mediaUrl(field).parse(data.url) });
    } catch {
      setError("Yükleme başarısız.");
    } finally {
      onUploading(false);
    }
  }
  return (
    <aside className="inspector border-l border-slate-200 bg-white p-4 xl:overflow-y-auto">
      <fieldset disabled={disabled} className="space-y-3 min-w-0">
        <h2 className="flex justify-between font-semibold">
          Katmanlar <small>Slayt {index + 1}</small>
        </h2>
        <div className="flex gap-1 flex-wrap">
          {(["text", "shape", "scene"] as const).map((type, i) => (
            <button
              key={type}
              onClick={() => act({ op: "add", layer: makeLayer(type) })}
            >
              + {["Metin", "Şekil", "Sahne"][i]}
            </button>
          ))}
          {(["title", "bullets"] as const).map((role) =>
            slide.layers.some((l) => l.role === role) ? null : (
              <button
                key={role}
                onClick={() =>
                  act({
                    op: "add",
                    layer: makeLayer("text", {
                      role,
                      text: role === "title" ? "Başlık" : "İlk madde",
                      x: 90,
                      y: role === "title" ? 180 : 440,
                      w: 840,
                      h: 180,
                      size: role === "title" ? 66 : 30,
                      bold: role === "title",
                    }),
                  })
                }
              >
                + {role === "title" ? "Başlık" : "Maddeler"}
              </button>
            ),
          )}
          {(["image", "logo"] as const).map((type) => {
            const name = type === "image" ? "Fotoğraf" : "Logo";
            return (
              <label className="file-button" key={type}>
                {layer?.type === type ? name + " değiştir" : "+ " + name}
                <input
                  className="sr-only"
                  aria-label={name + " yükle"}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={layer?.type === type && layer.locked}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void upload(type, file);
                  }}
                />
              </label>
            );
          })}
        </div>
        {error && (
          <p role="alert" className="text-red-700 text-xs">
            {error}
          </p>
        )}
        <div className="layer-list">
          {[...slide.layers].reverse().map((l) => (
            <button
              key={l.id}
              aria-pressed={l.id === id}
              onClick={() => onSelect(l.id === id ? "" : l.id)}
            >
              <span>{l.zIndex + 1}</span>
              <span className="truncate">{label(l)}</span>
              <span>{l.locked ? "Kilitli" : names[l.type]}</span>
            </button>
          ))}
        </div>
        {layer && (
          <>
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm truncate">{label(layer)}</strong>
              <button
                className="shrink-0"
                onClick={() => edit({ locked: !layer.locked })}
              >
                {layer.locked ? "Kilidi aç" : "Kilitle"}
              </button>
            </div>
            <fieldset disabled={layer.locked} className="space-y-3 min-w-0">
              {layer.type === "text" && (
                <>
                  <label>
                    {layer.role === "title"
                      ? "Başlık"
                      : layer.role === "bullets"
                        ? "Maddeler"
                        : "Metin"}
                    <textarea
                      rows={3}
                      maxLength={20000}
                      value={layer.text ?? ""}
                      onChange={(e) => edit({ text: e.target.value }, "text")}
                    />
                  </label>
                  <div className="grid grid-cols-3 gap-2 items-end">
                    <label>
                      Punto
                      <input
                        type="number"
                        min="6"
                        max="300"
                        key={id + layer.size}
                        defaultValue={layer.size}
                        onBlur={(e) =>
                          edit({ size: clamp(+e.target.value, 6, 300) })
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.currentTarget.blur();
                        }}
                      />
                    </label>
                    <button
                      aria-pressed={layer.bold}
                      onClick={() => edit({ bold: !layer.bold })}
                    >
                      Kalın
                    </button>
                    <select
                      aria-label="Hizalama"
                      value={layer.align}
                      onChange={(e) =>
                        edit({ align: e.target.value as Layer["align"] })
                      }
                    >
                      <option value="left">Sol</option>
                      <option value="center">Orta</option>
                      <option value="right">Sağ</option>
                    </select>
                  </div>
                </>
              )}
              <div className="grid grid-cols-3 gap-2">
                {(["x", "y", "w", "h", "rotation", "opacity"] as const).map(
                  (key, i) => {
                    const min = [-2560, -1440, 4, 4, -360, 0][i],
                      max = [2560, 1440, 2560, 1440, 360, 100][i];
                    const div = key === "opacity" ? 100 : 1;
                    const value = Math.round(layer[key] * div * 10) / 10;
                    return (
                      <label key={id + key + value}>
                        {
                          [
                            "X",
                            "Y",
                            "Genişlik",
                            "Yükseklik",
                            "Açı °",
                            "Opaklık %",
                          ][i]
                        }
                        <input
                          type="number"
                          min={min}
                          max={max}
                          step="any"
                          defaultValue={value}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") e.currentTarget.blur();
                          }}
                          onBlur={(e) => {
                            const n = clamp(
                              e.target.value === ""
                                ? value
                                : Number(e.target.value),
                              min,
                              max,
                            );
                            e.target.value = String(n);
                            if (n !== value) edit({ [key]: n / div });
                          }}
                        />
                      </label>
                    );
                  },
                )}
              </div>
              <div className="flex items-end gap-2">
                {["shape", "text"].includes(layer.type) && (
                  <label>
                    Renk
                    <input
                      type="color"
                      value={layer.color}
                      onChange={(e) => edit({ color: e.target.value }, "color")}
                    />
                  </label>
                )}
                {layer.type === "shape" && (
                  <label>
                    Biçim
                    <select
                      value={layer.shape}
                      onChange={(e) =>
                        edit({ shape: e.target.value as Layer["shape"] })
                      }
                    >
                      <option value="rect">Dikdörtgen</option>
                      <option value="ellipse">Elips</option>
                    </select>
                  </label>
                )}
                {(layer.type === "image" || layer.type === "logo") && (
                  <label>
                    Görsel
                    <select
                      value={layer.fit}
                      onChange={(e) =>
                        edit({ fit: e.target.value as Layer["fit"] })
                      }
                    >
                      <option value="contain">Sığdır</option>
                      <option value="cover">Doldur</option>
                    </select>
                  </label>
                )}
                <label className="flex-1">
                  Hareket
                  <select
                    value={layer.motion}
                    onChange={(e) =>
                      edit({ motion: animation.parse(e.target.value) })
                    }
                  >
                    {effects}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    "up",
                    "down",
                    "front",
                    "back",
                    "duplicate",
                    "delete",
                    "copy",
                  ] as const
                ).map((op, i) => (
                  <button key={op} onClick={() => act({ op, id })}>
                    {
                      [
                        "↑ Öne",
                        "↓ Arkaya",
                        "En öne",
                        "En arkaya",
                        "Çoğalt",
                        "Sil",
                        "Tüm sayfalara kopyala",
                      ][i]
                    }
                  </button>
                ))}
              </div>
            </fieldset>
          </>
        )}
        <div className="border-t border-slate-200 pt-3 grid grid-cols-2 gap-2">
          <label>
            Arka plan
            <select
              value={bg.type}
              onChange={(e) =>
                background({ type: e.target.value as typeof bg.type })
              }
            >
              <option value="landscape">Manzara</option>
              <option value="black">Siyah sahne</option>
              <option value="color">Düz renk</option>
              <option value="gradient">Gradyan</option>
            </select>
          </label>
          <label>
            Animasyon
            <select
              aria-label="Animasyon"
              value={slide.overlay ?? slide.animation}
              onChange={(e) =>
                act({
                  op: "slide",
                  patch: {
                    animation: animation.parse(e.target.value),
                    overlay: undefined,
                  },
                })
              }
            >
              {effects}
            </select>
          </label>
          {["color", "gradient"].includes(bg.type) && (
            <label>
              Zemin
              <input
                type="color"
                value={bg.color}
                onChange={(e) => background({ color: e.target.value })}
              />
            </label>
          )}
          {bg.type === "gradient" && (
            <label>
              Bitiş
              <input
                type="color"
                value={bg.end}
                onChange={(e) => background({ end: e.target.value })}
              />
            </label>
          )}
          <label>
            Tema
            <select
              value={slide.theme ?? "ocean"}
              onChange={(e) =>
                act({ op: "slide", patch: { theme: e.target.value } })
              }
            >
              <option value="ocean">Deniz</option>
              <option value="plum">Mürdüm</option>
            </select>
          </label>
          <label>
            Yerleşim
            <select
              value={slide.layout ?? "center"}
              onChange={(e) => {
                const layout = e.target.value;
                const targets = slide.layers.filter(
                  (l) =>
                    ["title", "bullets", "accent"].includes(l.role ?? "") &&
                    !l.locked,
                );
                const bottom = Math.max(...targets.map((l) => l.y + l.h)),
                  top = Math.min(...targets.map((l) => l.y));
                const delta =
                  layout === "center" ? 360 - (bottom + top) / 2 : 640 - bottom;
                act({
                  op: "slide",
                  patch: {
                    layout,
                    layers: slide.layers.map((l) =>
                      targets.includes(l)
                        ? { ...l, y: clamp(l.y + delta, -1440, 1440) }
                        : l,
                    ),
                  },
                });
              }}
            >
              <option value="center">Orta</option>
              <option value="bottom">Alt</option>
            </select>
          </label>
        </div>
      </fieldset>
    </aside>
  );
}
const effects = (
  <>
    <option value="none">Yok</option>
    <option value="snow">Kar</option>
    <option value="clouds">Bulut</option>
    <option value="fade">Belirme</option>
  </>
);
