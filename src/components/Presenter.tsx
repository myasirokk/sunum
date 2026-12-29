"use client";
import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import type { Slide } from "@/types/slide";
import SlideCanvas from "./SlideCanvas";

type Props = {
  slides: Slide[];
  index: number;
  select: Dispatch<SetStateAction<number>>;
  disabled: boolean;
};

export default function Presenter({ slides, index, select, disabled }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const ownsFullscreen = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function reveal() {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.classList.remove("idle");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => dialog.classList.add("idle"), 2600);
  }
  useEffect(() => {
    function changed() {
      if (ownsFullscreen.current && !document.fullscreenElement) {
        ownsFullscreen.current = false;
        ref.current?.close();
      }
    }
    document.addEventListener("fullscreenchange", changed);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      clearTimeout(timer.current);
    };
  }, []);
  function start() {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    reveal();
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      ownsFullscreen.current = true;
      document.documentElement.requestFullscreen().catch(() => {
        ownsFullscreen.current = false;
      });
    }
  }
  function stop() {
    clearTimeout(timer.current);
    if (ownsFullscreen.current && document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
    ownsFullscreen.current = false;
  }
  function move(delta: number) {
    select((current) =>
      Math.max(0, Math.min(slides.length - 1, current + delta)),
    );
  }
  // A focused arrow becomes disabled at either end. Listen at the document
  // level only while this modal is open so navigation keeps working.
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (!ref.current?.open || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        ref.current.close();
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        move(e.key === "ArrowRight" ? 1 : -1);
      } else if (e.key === "Tab") reveal();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  });
  return (
    <>
      <button
        disabled={disabled}
        onClick={start}
        className="bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700 flex items-center gap-2"
      >
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
          <path fill="currentColor" d="M3 1.5L14 8 3 14.5Z" />
        </svg>
        Sunumu başlat
      </button>
      <dialog
        ref={ref}
        className="presenter"
        aria-label="Sunum modu"
        onClose={stop}
        onPointerMove={reveal}
        onPointerDown={reveal}
      >
        <div className="show-frame" aria-live="polite">
          <SlideCanvas key={index} slide={slides[index]} index={index} />
        </div>
        <nav className="show-controls" aria-label="Sunum denetimleri">
          <button
            aria-label="Önceki"
            disabled={!index}
            onClick={() => move(-1)}
          >
            ←
          </button>
          <span>
            {index + 1} / {slides.length}
          </span>
          <button
            aria-label="Sonraki"
            disabled={index === slides.length - 1}
            onClick={() => move(1)}
          >
            →
          </button>
          <button onClick={() => ref.current?.close()}>Çık · Esc</button>
        </nav>
      </dialog>
    </>
  );
}
