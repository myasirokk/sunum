"use client";
import { apiUrl } from "@/lib/api-url";
import { useState, useRef, useEffect } from "react";
import Presenter from "@/components/Presenter";
import DeckTools from "@/components/DeckTools";
import SlideCanvas from "@/components/SlideCanvas";
import SlideInspector from "@/components/SlideInspector";
import { deckSchema, type Slide } from "@/types/slide";

const initial: Slide[] = [
  {
    title: "Enerjinin geleceği",
    bullets: ["Güneşten şebekeye uzanan yolculuk"],
    animation: "clouds",
    aspectRatio: "16:9",
  },
  {
    title: "Güneşten elektrik üretimi",
    bullets: [
      "Paneller ışığı doğru akıma dönüştürür.",
      "İnvertör, şebeke için alternatif akım üretir.",
    ],
    animation: "fade",
    aspectRatio: "16:9",
  },
  {
    title: "Depolama neden önemli?",
    bullets: [
      "Gündüz üretilen fazla enerji bataryalarda saklanır.",
      "Akşam talep arttığında depolanan enerji kullanılır.",
    ],
    animation: "none",
    aspectRatio: "16:9",
  },
];

const storageKey = "ai-presentation-studio:deck:v3";
const legacyKey = "ai-presentation-studio:deck:v2";
const welcome = [
  {
    who: "Stüdyo",
    text: "Bir konu ve slayt sayısı yaz. Belirli bir slaytı da düzenleyebilirsin. Örneğin “2. sayfaya kar ekle”.",
  },
];
function clean(slide: Slide): Slide {
  return {
    ...slide,
    title: slide.title.trim() || "Başlıksız",
    bullets: slide.bullets.map((b) => b.trim()).filter(Boolean),
  };
}
function remote(slide: Slide): Slide {
  const { imageUrl, logoUrl } = slide;
  return {
    ...clean(slide),
    imageUrl: imageUrl?.startsWith("data:") ? undefined : imageUrl,
    logoUrl: logoUrl?.startsWith("data:") ? undefined : logoUrl,
  };
}
export default function Home() {
  const [slides, setSlides] = useState(initial);
  const [index, select] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);

  const [chat, setChat] = useState(welcome);
  const [ready, setReady] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [save, setSave] = useState("Yükleniyor…");
  const [working, setWorking] = useState(false);
  const locked = working || busy || uploading || !ready;
  const migrating = useRef<string | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      const current = localStorage.getItem(storageKey);
      const raw = current ?? localStorage.getItem(legacyKey);
      if (raw) {
        const data = deckSchema.parse(JSON.parse(raw));
        if (!current) migrating.current = raw;
        setSlides(data.slides);
        select(data.index);
      }
    } catch {
      setChat([
        ...welcome,
        { who: "Stüdyo", text: "Yerel kayıt okunamadı. Örnek sunum açıldı." },
      ]);
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ slides: slides.map(clean), index }),
      );
      if (
        migrating.current &&
        localStorage.getItem(legacyKey) === migrating.current
      ) {
        localStorage.removeItem(legacyKey);
        migrating.current = null;
      }
      setSave("Cihaza kaydedildi");
    } catch (error) {
      const quota =
        error instanceof DOMException &&
        (error.name === "QuotaExceededError" ||
          error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
          error.code === 22);
      setSave(
        quota
          ? "Kaydedilemedi. Tarayıcı depolama kotası doldu. Sayfayı kapatmadan JSON indir ile yedek alın."
          : "Kaydedilemedi. Tarayıcı depolamaya izin vermiyor. JSON indir ile yedek alın.",
      );
    }
  }, [ready, slides, index]);
  useEffect(() => {
    const bar = strip.current;
    const item = bar?.children[index] as HTMLElement | undefined;
    if (!bar || !item) return;
    const observer = new ResizeObserver(() => {
      bar.scrollLeft =
        item.offsetLeft - (bar.clientWidth - item.offsetWidth) / 2;
    });
    observer.observe(bar);
    return () => observer.disconnect();
  }, [index, slides.length]);
  function reset() {
    if (locked || !window.confirm("Mevcut sunum ve sohbet silinsin mi?"))
      return;
    setSlides([
      {
        title: "Yeni sunum",
        bullets: [],
        animation: "none",
        aspectRatio: "16:9",
      },
    ]);
    select(0);
    setChat(welcome);
    setPrompt("");
  }
  function edit(patch: Partial<Slide>) {
    setSlides((prev) =>
      prev.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    );
  }
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chat, busy]);
  async function send(command: string) {
    if (locked || !command.trim()) return;
    setBusy(true);
    setPrompt("");
    setChat((c) => [...c, { who: "Sen", text: command }]);
    try {
      const r = await fetch(apiUrl("/api/agent"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slides: slides.map(remote),
          index,
          prompt: command,
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        setChat((c) => [
          ...c,
          { who: "Stüdyo", text: data.error || "Komut uygulanamadı." },
        ]);
        setPrompt(command);
        return;
      }
      const deck = deckSchema.parse(data);
      // Uploaded images remain in this browser across text-only edits.
      setSlides(
        deck.slides.map((s, i) =>
          data.replaced
            ? s
            : {
                ...s,
                imageUrl: s.imageUrl ?? slides[i]?.imageUrl,
                logoUrl: s.logoUrl ?? slides[i]?.logoUrl,
              },
        ),
      );
      select(deck.index);
      setChat((c) => [
        ...c,
        {
          who: data.provider === "mock" ? "Yerel demo" : "Gemini",
          text: data.message,
        },
      ]);
    } catch {
      setChat((c) => [
        ...c,
        { who: "Stüdyo", text: "Komut uygulanamadı. Tekrar deneyin." },
      ]);
      setPrompt(command);
    } finally {
      setBusy(false);
    }
  }
  const slide = slides[index];
  const deck = slides.map(clean);
  return (
    <main className="flex min-h-dvh flex-col xl:h-dvh">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-6 py-4 font-bold tracking-tight">
        <span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-xl text-white">
          ✦
        </span>
        <span className="mr-auto">AI Presentation Studio</span>
        <span
          role={save.includes("Kaydedilemedi") ? "alert" : "status"}
          className={
            "text-xs font-normal tracking-normal " +
            (save.includes("Kaydedilemedi")
              ? "max-w-sm rounded-md p-2 text-rose-800 bg-rose-50"
              : "text-slate-500")
          }
        >
          {save}
        </span>
        <DeckTools
          slides={deck}
          index={index}
          disabled={locked}
          onWorking={setWorking}
          restore={(restored, active) => {
            setSlides(restored);
            select(active);
            setChat(welcome);
            setPrompt("");
          }}
        />
        <button onClick={reset} disabled={locked}>
          ＋ Yeni sunum / Sıfırla
        </button>
        <Presenter
          slides={deck}
          index={index}
          select={select}
          disabled={locked}
        />
      </header>
      <div className="grid min-h-0 flex-1 md:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_280px] xl:grid-rows-[minmax(0,1fr)]">
        <aside className="order-3 flex h-[500px] flex-col gap-4 border-r border-slate-200 bg-white p-5 md:order-1 md:row-span-2 md:h-auto md:max-h-dvh xl:row-span-1 xl:max-h-none">
          <h2 className="font-semibold">Sunum asistanı</h2>
          <div
            ref={log}
            role="log"
            className="min-h-0 flex-1 space-y-4 overflow-auto text-sm"
          >
            {chat.map(({ who, text }, i) => (
              <div key={i} className={who === "Sen" ? "ml-6" : "mr-4"}>
                <b className="text-xs text-slate-500">{who}</b>
                <p
                  className={
                    "mt-1 rounded-xl p-3 leading-relaxed wrap-anywhere " +
                    (who === "Sen"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100")
                  }
                >
                  {text}
                </p>
              </div>
            ))}
            {busy && <p>Hazırlanıyor…</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {["Kar ekle", "Bulut ekle", "Fade", "Efekti kaldır"].map((s) => (
              <button key={s} disabled={locked} onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
          <form
            className="rounded-2xl border border-slate-300 p-3 focus-within:border-indigo-500"
            onSubmit={(e) => {
              e.preventDefault();
              send(prompt);
            }}
          >
            <textarea
              aria-label="Komut"
              className="w-full resize-none text-sm outline-none"
              placeholder="Örn. İklim hakkında 5 slayt hazırla"
              maxLength={1800}
              disabled={locked}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send(prompt);
                }
              }}
            />
            <button
              className="ml-auto block border-none bg-indigo-600 text-white"
              disabled={locked || !prompt.trim()}
            >
              Gönder ↑
            </button>
          </form>
        </aside>
        <section className="order-1 grid min-w-0 place-items-center overflow-auto p-4 md:order-2 lg:p-7">
          <div className="w-full max-w-[min(1100px,115dvh)] min-w-0">
            <div className="mb-4 flex justify-between text-sm font-semibold">
              <span>Canlı önizleme</span>
              <span className="text-slate-500">16:9</span>
            </div>
            <SlideCanvas
              key={index + "-" + (slide.overlay ?? slide.animation)}
              slide={clean(slide)}
              index={index}
            />
            {slide.credit && (
              <a
                target="_blank"
                rel="noreferrer"
                className="text-xs underline"
                href={slide.credit.url}
              >
                {slide.credit.label} ↗
              </a>
            )}
            <nav className="my-5 flex items-center justify-center gap-4 text-sm">
              <button
                aria-label="Önceki slayt"
                disabled={locked || !index}
                onClick={() => select(index - 1)}
              >
                ←
              </button>
              {index + 1} / {slides.length}
              <button
                aria-label="Sonraki slayt"
                disabled={locked || index === slides.length - 1}
                onClick={() => select(index + 1)}
              >
                →
              </button>
            </nav>
            <div
              ref={strip}
              className="film relative flex gap-3 overflow-x-auto py-2"
            >
              {slides.map((s, i) => (
                <button
                  key={i}
                  aria-current={i === index}
                  disabled={locked}
                  className="w-32 shrink-0 truncate text-xs text-left p-1.5 aria-current:border-indigo-500 aria-current:bg-white aria-current:text-indigo-700 aria-current:ring-1 aria-current:ring-inset aria-current:ring-indigo-500"
                  onClick={() => select(i)}
                >
                  <span className="mb-1 flex aspect-video items-center overflow-hidden rounded-md bg-linear-to-br from-slate-900 via-slate-700 to-orange-300 text-[9px] font-semibold text-white relative">
                    {s.imageUrl && (
                      <img
                        alt=""
                        className="absolute inset-0 size-full object-cover opacity-65"
                        referrerPolicy="no-referrer"
                        key={s.imageUrl}
                        src={s.imageUrl}
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                      />
                    )}
                    <span className="relative whitespace-normal line-clamp-2 px-2 drop-shadow-lg">
                      {s.title}
                    </span>
                  </span>
                  {i + 1} · {s.title || "Başlıksız"}
                </button>
              ))}
            </div>
          </div>
        </section>
        <div className="order-2 md:order-3 min-w-0 xl:grid xl:min-h-0">
          <SlideInspector
            key={index}
            slide={slide}
            index={index}
            disabled={locked}
            onChange={edit}
            onUploading={setUploading}
          />
        </div>
      </div>
    </main>
  );
}
