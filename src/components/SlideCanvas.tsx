"use client";
import {
  useState,
  useRef,
  useId,
  useLayoutEffect,
  type CSSProperties,
  type PointerEvent,
} from "react";
import type { Slide, Layer } from "@/types/slide";
import { W, H, backdrop, source, textOf } from "@/lib/layers";
import {
  transform,
  handles,
  type Gesture,
  type Grip,
  type Guides,
} from "@/lib/geometry";

function Landscape() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 900"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="#164b60" />
          <stop offset=".55" stopColor="#f7b37d" />
          <stop offset="1" stopColor="#e67448" />
        </linearGradient>
        <radialGradient id={id + "glow"}>
          <stop stopColor="#ffdb91" stopOpacity=".95" />
          <stop offset="1" stopColor="#fd865b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill={"url(#" + id + "sky)"} />
      <circle cx="1190" cy="394" r="505" fill={"url(#" + id + "glow)"} />
      <circle cx="1190" cy="394" r="133" fill="#fff1c4" />
      <path
        fill="#ae655a"
        d="M0 590 L810 460 873 482 980 427 1090 493 1160 476 1250 510 1440 403 1600 462 V900H0Z"
      />
      <path
        fill="#71485a"
        d="M0 550L660 450 840 512 912 505 1090 570 1220 522 1280 536 1520 415 1600 392V900H0Z"
      />
      <path
        fill="#343955"
        d="M0 360L590 445 750 537 840 550 1050 638 1160 614 1320 585 1420 533 1510 508 1600 445V900H0Z"
      />
      <path
        fill="#142b42"
        d="M0 485L640 533 775 610 860 612 930 660 1180 742 1260 715 1380 696 1600 566V900H0Z"
      />
      <path
        fill="#071d2c"
        d="M0 630L580 620 904 733 970 741 1120 810 1260 785 1600 690V900H0Z"
      />
    </svg>
  );
}

function TextBox({ layer }: { layer: Layer }) {
  const ref = useRef<HTMLDivElement>(null);
  const text = textOf(layer);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    function fit() {
      if (!el || !el.clientWidth || !el.clientHeight) return;
      el.style.fontSize = "100%";
      if (
        el.scrollHeight <= el.clientHeight + 1 &&
        el.scrollWidth <= el.clientWidth + 1
      )
        return;
      let lo = 1,
        hi = 100;
      for (let pass = 0; pass < 7; pass++) {
        const mid = (lo + hi) / 2;
        el.style.fontSize = mid + "%";
        if (
          el.scrollHeight > el.clientHeight + 1 ||
          el.scrollWidth > el.clientWidth + 1
        )
          hi = mid;
        else lo = mid;
      }
      el.style.fontSize = lo + "%";
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, layer.size, layer.bold, layer.w, layer.h]);
  return (
    <div ref={ref} className="size-full">
      {layer.role === "title" ? <h1>{text}</h1> : text}
    </div>
  );
}

function Weather({ effect }: { effect: Layer["motion"] }) {
  if (effect === "clouds")
    return (
      <div className="clouds absolute inset-0 overflow-hidden" aria-hidden>
        <i />
        <i />
        <i />
      </div>
    );
  if (effect !== "snow") return null;
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {Array.from({ length: 85 }, (_, i) => (
        <i
          key={i}
          className="flake"
          style={{
            left: ((i * 37) % 101) + "%",
            width: 0.14 + (i % 4) * 0.09 + "cqw",
            animationDuration: 5 + (i % 7) + "s",
            animationDelay: -(i * 1.27) + "s",
          }}
        />
      ))}
    </div>
  );
}
function position(l: Layer): CSSProperties {
  return {
    position: "absolute",
    left: (l.x / W) * 100 + "%",
    top: (l.y / H) * 100 + "%",
    width: (l.w / W) * 100 + "%",
    height: (l.h / H) * 100 + "%",
    transform: "rotate(" + l.rotation + "deg)",
  };
}
type Props = {
  slide: Slide;
  index: number;
  selected?: string;
  onSelect?: (id: string) => void;
  onEdit?: (id: string, patch: Partial<Layer>) => void;
  mini?: boolean;
};
export default function SlideCanvas({
  slide,
  index,
  selected,
  onSelect,
  onEdit,
  mini,
}: Props) {
  const root = useRef<HTMLElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [preview, setPreview] = useState<Layer>();
  const [guides, setGuides] = useState<Guides>({});
  const [editing, setEditing] = useState("");
  const [draft, setDraft] = useState("");
  const active = preview ?? slide.layers.find((l) => l.id === selected);
  const effect = slide.overlay ?? slide.animation;
  const shade =
    slide.theme === "plum"
      ? "linear-gradient(90deg,#220e33,#320f3ddb,transparent)"
      : "linear-gradient(90deg,#041623,#091b2ed9,transparent)";
  function point(e: PointerEvent) {
    const r = root.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * W) / r.width,
      y: ((e.clientY - r.top) * H) / r.height,
    };
  }
  function begin(e: PointerEvent, l: Layer, grip: Grip) {
    if (!onEdit || !e.isPrimary || e.button !== 0 || editing === l.id) return;
    e.stopPropagation();
    onSelect?.(l.id);
    if (l.locked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { start: point(e), layer: l, grip, pid: e.pointerId };
  }
  function move(e: PointerEvent) {
    const g = gesture.current;
    if (!g || e.pointerId !== g.pid) return;
    const p = point(e);
    if (!preview && Math.hypot(g.start.x - p.x, g.start.y - p.y) < 2) return;
    const result = transform(
      g,
      p,
      slide.layers,
      e.altKey ? 0 : (6 * W) / root.current!.clientWidth,
      e.shiftKey,
    );
    setPreview(result.next);
    setGuides(result.guides);
  }
  function end(e: PointerEvent, commit: boolean) {
    if (gesture.current?.pid !== e.pointerId) return;
    if (commit && preview) onEdit?.(preview.id, preview);
    gesture.current = null;
    setPreview(undefined);
    setGuides({});
  }
  function openText(l: Layer) {
    if (!onEdit || l.locked || l.type !== "text") return;
    setDraft(l.text || "");
    setEditing(l.id);
  }
  return (
    <article
      ref={root}
      aria-label={slide.title}
      className={
        "stage relative aspect-video w-full rounded-xl shadow-xl text-white " +
        (onEdit ? "editable " : "") +
        (mini ? "mini" : "")
      }
      style={{ background: backdrop(slide.background) }}
      onPointerDown={() => onSelect?.("")}
      onPointerMove={move}
      onPointerUp={(e) => end(e, true)}
      onPointerCancel={(e) => end(e, false)}
      onLostPointerCapture={(e) => end(e, false)}
    >
      <div
        className="artboard absolute inset-0 overflow-hidden"
        style={{ borderRadius: "inherit", isolation: "isolate" }}
      >
        {slide.background.type === "landscape" && (
          <>
            <Landscape />
            <div className="absolute inset-0" style={{ background: shade }} />
          </>
        )}
        {slide.layers.map((original) => {
          const l = original.id === preview?.id ? preview : original;
          const src = source(slide, l);
          const typing = editing === l.id && !!onEdit;
          const style: CSSProperties = {
            ...position(l),
            color: l.color,
            opacity: l.opacity,
            zIndex: l.zIndex,
            fontSize: (l.size / W) * 100 + "cqw",
            fontWeight: l.bold ? 700 : 400,
            textAlign: l.align,
            pointerEvents: !onEdit || l.locked ? "none" : "auto",
          };
          return (
            <div
              key={l.id}
              data-layer={l.id}
              data-kind={l.type}
              className="layer"
              style={style}
              onPointerDown={(e) => begin(e, l, "move")}
              onDoubleClick={() => openText(l)}
            >
              {typing ? (
                <textarea
                  aria-label="Yerinde metin"
                  autoFocus
                  className="inline-editor"
                  value={draft}
                  maxLength={20000}
                  onChange={(e) => setDraft(e.target.value)}
                  onPointerDown={(e) => e.stopPropagation()}
                  onBlur={() => {
                    if (editing === l.id && draft !== l.text)
                      onEdit?.(l.id, { text: draft });
                    setEditing("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setEditing("");
                    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                      e.currentTarget.blur();
                  }}
                />
              ) : (
                <div
                  className={
                    "layer-content " +
                    (l.motion === "fade" ||
                    (effect === "fade" && l.type === "text")
                      ? "fade"
                      : "")
                  }
                >
                  {l.type === "text" && <TextBox layer={l} />}
                  {l.type === "shape" && (
                    <div
                      data-accent={l.role === "accent" ? "" : undefined}
                      className="size-full"
                      style={{
                        background: l.color,
                        borderRadius: l.shape === "ellipse" ? "50%" : 0,
                      }}
                    />
                  )}
                  {src && (
                    <>
                      <img
                        key={src}
                        src={src}
                        alt={l.type === "logo" ? "Logo" : ""}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="size-full"
                        style={{ objectFit: l.fit }}
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                      />
                      {l.role === "image" && (
                        <div
                          className="absolute inset-0"
                          style={{ background: shade }}
                        />
                      )}
                    </>
                  )}
                  {l.type === "scene" && <Landscape />}
                  {!mini && <Weather effect={l.motion} />}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!mini && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[inherit]">
          <Weather effect={effect} />
        </div>
      )}
      {!mini && (
        <small className="absolute bottom-[5%] right-[5%] pointer-events-none text-[1.4cqw]">
          {String(index + 1).padStart(2, "0")}
        </small>
      )}
      {!mini && (
        <div className="source-link absolute bottom-[1%] left-[7%] max-w-[80%] truncate text-[1cqw]">
          {[slide.credit, ...slide.layers.map((l) => l.credit)].map(
            (c, i) =>
              c && (
                <a key={i} href={c.url} target="_blank" rel="noreferrer">
                  {c.label} ↗{" "}
                </a>
              ),
          )}
        </div>
      )}
      {onEdit && active && !active.locked && !editing && (
        <div className="selection" style={position(active)}>
          {handles.map((g) => (
            <button
              key={g}
              aria-label={"Boyut " + g}
              className="grip"
              data-handle={g}
              style={{
                cursor: g + "-resize",
                left: g.includes("w") ? 0 : g.includes("e") ? "100%" : "50%",
                top: g.includes("n") ? 0 : g.includes("s") ? "100%" : "50%",
              }}
              onPointerDown={(e) => begin(e, active, g)}
            />
          ))}
          <button
            aria-label="Döndür"
            className="grip rotate-grip"
            onPointerDown={(e) => begin(e, active, "rotate")}
          >
            ↻
          </button>
        </div>
      )}
      {guides.x !== undefined && (
        <i
          className="guide"
          style={{ left: (guides.x / W) * 100 + "%", width: 1, height: "100%" }}
        />
      )}
      {guides.y !== undefined && (
        <i
          className="guide"
          style={{ top: (guides.y / H) * 100 + "%", height: 1, width: "100%" }}
        />
      )}
    </article>
  );
}
