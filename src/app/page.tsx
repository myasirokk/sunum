"use client";
import { apiUrl } from "@/lib/api-url";
import { useState, useRef, useEffect } from "react";
import Presenter from "@/components/Presenter";
import DeckTools from "@/components/DeckTools";
import SlideCanvas from "@/components/SlideCanvas";
import SlideInspector from "@/components/SlideInspector";
import {
  apply,
  applyTool,
  command as runCommand,
  type Frame,
  type Action,
} from "@/lib/editor";
import { migrateSlide, mergeAgent, clamp } from "@/lib/layers";
import {
  deckSchema,
  canvasTool,
  type Slide,
  type LegacySlide,
} from "@/types/slide";

const initial: LegacySlide[] = [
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
    text: "Bir sunum iste ya da tuvalde bir öğe seç. “Sağa 60”, “30 derece döndür” veya “metin ekle: Gelecek” yazabilirsin.",
  },
];
function remote(s: Slide): LegacySlide {
  const {
    title,
    bullets,
    animation,
    overlay,
    aspectRatio,
    layout,
    theme,
    logoUrl,
    imageUrl,
    credit,
  } = s;
  return {
    title,
    bullets,
    animation,
    overlay,
    aspectRatio,
    layout,
    theme,
    credit,
    imageUrl: imageUrl?.startsWith("data:") ? undefined : imageUrl,
    logoUrl: logoUrl?.startsWith("data:") ? undefined : logoUrl,
  };
}
export default function Home() {
  const [frame, setFrame] = useState<Frame>(() => ({
    slides: initial.map(migrateSlide),
    index: 0,
    id: "",
  }));
  const latest = useRef(frame);
  const { slides, index, id } = frame;
  const past = useRef<Frame[]>([]),
    future = useRef<Frame[]>([]);
  const group = useRef({ name: "", time: 0 });
  function show(next: Frame) {
    latest.current = next;
    setFrame(next);
  }
  function commit(next: Frame, key = "") {
    const old = latest.current;
    if (next === old) return;
    const now = Date.now();
    if (!key || key !== group.current.name || now - group.current.time > 750) {
      past.current = [...past.current.slice(-79), old];
    }
    group.current = { name: key, time: now };
    future.current = [];
    show(next);
  }
  function act(action: Action, key?: string) {
    const f = latest.current;
    commit(apply(f, action), key ? [f.index, f.id, key].join("/") : undefined);
  }
  function history(redo = false) {
    const from = redo ? future : past,
      to = redo ? past : future;
    const next = from.current.pop();
    if (next) {
      to.current.push(latest.current);
      group.current.name = "";
      show(next);
    }
  }
  function select(value: number | ((n: number) => number)) {
    const f = latest.current;
    group.current.name = "";
    show({
      ...f,
      index: typeof value === "number" ? value : value(f.index),
      id: "",
    });
  }
  function choose(id: string) {
    show({ ...latest.current, id });
  }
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
        show({
          slides: data.slides.map(migrateSlide),
          index: data.index,
          id: "",
        });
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
        JSON.stringify({ version: 3, slides, index }),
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
    commit({
      slides: [
        migrateSlide({
          title: "Yeni sunum",
          bullets: [],
          animation: "none",
          aspectRatio: "16:9",
        }),
      ],
      index: 0,
      id: "",
    });
    setChat(welcome);
    setPrompt("");
  }
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (
        locked ||
        document.querySelector("dialog[open]") ||
        (e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable=true]"))
      )
        return;
      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && (key === "z" || key === "y")) {
        e.preventDefault();
        history(key === "y" || e.shiftKey);
        return;
      }
      if (key === "escape") {
        choose("");
        return;
      }
      const l = slides[index].layers.find((l) => l.id === id);
      if (!l || l.locked) return;
      if (key === "delete" || key === "backspace") {
        e.preventDefault();
        act({ op: "delete", id });
      }
      if ((e.ctrlKey || e.metaKey) && key === "d") {
        e.preventDefault();
        act({ op: "duplicate", id });
      }
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        e.preventDefault();
        const d = e.shiftKey ? 10 : 1;
        act(
          {
            op: "edit",
            id,
            patch: {
              x: clamp(
                l.x + (key === "arrowright" ? d : key === "arrowleft" ? -d : 0),
                4 - l.w,
                1276,
              ),
              y: clamp(
                l.y + (key === "arrowdown" ? d : key === "arrowup" ? -d : 0),
                4 - l.h,
                716,
              ),
            },
          },
          "keys",
        );
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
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
      if (
        ["geri al", "yinele", "ileri al"].includes(
          command.trim().toLocaleLowerCase("tr-TR"),
        )
      ) {
        history(command.trim().toLocaleLowerCase("tr-TR") !== "geri al");
        return;
      }
      const local = runCommand(latest.current, command);
      if (local) {
        const changed = local.slides !== latest.current.slides;
        if (changed) commit(local);
        setChat((c) => [
          ...c,
          {
            who: "Tuval",
            text: changed
              ? "Katman düzeni güncellendi."
              : "Değişiklik yapılmadı. Katman kilidini kontrol edin.",
          },
        ]);
        return;
      }
      const r = await fetch(apiUrl("/api/agent"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slides: slides.map(remote),
          selected: id,
          canvas: slides.map((s) => ({
            background: s.background,
            layers: s.layers.map(({ src, credit, text, ...rest }) => ({
              ...rest,
              text: text?.slice(0, 180),
            })),
          })),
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
      let output: Frame = {
        slides: deck.slides.map((reply, i) =>
          data.replaced || !slides[i]
            ? migrateSlide(reply)
            : mergeAgent(slides[i], remote(slides[i]), reply),
        ),
        index: deck.index,
        id: data.replaced || deck.index !== index ? "" : id,
      };
      let applied = 0;
      for (const tool of canvasTool.array().parse(data.edits ?? [])) {
        const next = applyTool(output, tool);
        if (next.slides !== output.slides) applied++;
        output = next;
      }
      if (data.edits?.length)
        data.message = applied
          ? applied + " katman işlemi uygulandı."
          : "Hedef katman kilitli veya bulunamadı.";
      commit(output);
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
  const deck = slides;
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
            commit({ slides: restored, index: active, id: "" });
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
            <div className="mb-6 flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="mr-auto">Tuval · 16:9</span>
              <button
                disabled={locked || !past.current.length}
                onClick={() => history()}
              >
                ↶ Geri al
              </button>
              <button
                disabled={locked || !future.current.length}
                onClick={() => history(true)}
              >
                ↷ Yinele
              </button>
              <button
                disabled={locked || slides.length >= 12}
                onClick={() => {
                  const next = slides.slice();
                  next.splice(
                    index + 1,
                    0,
                    migrateSlide({
                      title: "Yeni slayt",
                      bullets: [],
                      animation: "none",
                      aspectRatio: "16:9",
                    }),
                  );
                  commit({ slides: next, index: index + 1, id: "" });
                }}
              >
                + Slayt
              </button>
            </div>
            <SlideCanvas
              key={index + "-" + (slide.overlay ?? slide.animation)}
              slide={slide}
              selected={id}
              onSelect={locked ? undefined : choose}
              onEdit={
                locked
                  ? undefined
                  : (id, patch) => act({ op: "edit", id, patch })
              }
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
                  <div className="mb-1 pointer-events-none" aria-hidden>
                    <SlideCanvas slide={s} index={i} mini />
                  </div>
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
            id={id}
            onSelect={choose}
            act={act}
            onUploading={setUploading}
          />
        </div>
      </div>
    </main>
  );
}
