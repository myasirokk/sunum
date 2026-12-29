"use client";
import { migrateSlide } from "@/lib/layers";
import { useRef, useState } from "react";
import { deckSchema, type Slide } from "@/types/slide";
import SlideCanvas from "./SlideCanvas";

type Props = {
  slides: Slide[];
  index: number;
  disabled: boolean;
  restore: (slides: Slide[], index: number) => void;
  onWorking: (value: boolean) => void;
};

export default function DeckTools({
  slides,
  index,
  disabled,
  restore,
  onWorking,
}: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const sheets = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState("");
  const [job, setJob] = useState("");
  function backup() {
    const blob = new Blob(
      [JSON.stringify({ version: 3, slides, index }, null, 2)],
      { type: "application/json" },
    );
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = "sunum.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 30000);
  }
  async function load(file: File) {
    onWorking(true);
    setNotice("");
    try {
      if (file.size > 128 * 1024 * 1024) throw Error();
      const raw = JSON.parse(await file.text());
      if (raw.version !== undefined && raw.version !== 3) throw Error();
      const deck = deckSchema.parse(raw);
      if (
        window.confirm("Geçerli sunum ve sohbet bu yedekle değiştirilsin mi?")
      )
        restore(deck.slides.map(migrateSlide), deck.index);
    } catch {
      setNotice(
        "Yedek açılamadı. En fazla 128 MB geçerli bir sunum JSON dosyası seçin.",
      );
    } finally {
      onWorking(false);
    }
  }
  async function output(mode: "pdf" | "pptx") {
    const root = sheets.current;
    if (!root) return;
    onWorking(true);
    setNotice("");
    setJob(mode);
    try {
      await document.fonts.ready;
      if (mode === "pdf") {
        const ready = Array.from(root.querySelectorAll("img"), (image) =>
          image.decode().catch(() => {}),
        );
        await Promise.race([
          Promise.all(ready),
          new Promise((resolve) => setTimeout(resolve, 8000)),
        ]);
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
        window.print();
      } else {
        const { exportPowerPoint } = await import("@/lib/powerpoint");
        const missed = await exportPowerPoint(slides, root);
        if (missed.length)
          setNotice(
            "PPTX dosyasına bazı görseller eklenemedi. Slaytlar " +
              missed.join(", ") +
              ". Görselleri cihazdan yükleyip yeniden deneyin.",
          );
      }
    } catch {
      setNotice("Dışa aktarma tamamlanamadı. Tekrar deneyin.");
    } finally {
      onWorking(false);
      setJob("");
    }
  }
  return (
    <>
      <div
        className="flex gap-1 flex-wrap"
        role="group"
        aria-label="Dosya işlemleri"
      >
        <button disabled={disabled} onClick={backup}>
          JSON indir
        </button>
        <button disabled={disabled} onClick={() => picker.current?.click()}>
          Geri yükle
        </button>
        <input
          type="file"
          ref={picker}
          hidden
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void load(file);
          }}
        />
        <button disabled={disabled} onClick={() => output("pdf")}>
          {job === "pdf" ? "Hazırlanıyor…" : "Yazdır / PDF"}
        </button>
        <button disabled={disabled} onClick={() => output("pptx")}>
          {job === "pptx" ? "Hazırlanıyor…" : "PPTX indir"}
        </button>
      </div>
      {notice && (
        <div
          className="fixed z-10 bottom-5 left-1/2 -translate-x-1/2 rounded-lg shadow-lg bg-slate-900 text-white p-3 text-sm font-normal flex items-center gap-3 w-[min(92vw,520px)]"
          role="alert"
        >
          {notice}
          <button
            className="ml-auto bg-transparent"
            aria-label="Kapat"
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}
      <div ref={sheets} className="print-deck" inert aria-hidden>
        {slides.map((slide, i) => (
          <SlideCanvas key={i} slide={slide} index={i} />
        ))}
      </div>
    </>
  );
}
